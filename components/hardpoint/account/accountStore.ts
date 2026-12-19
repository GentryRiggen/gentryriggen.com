"use client";

import { useSyncExternalStore } from "react";
import { hasOwn } from "@/lib/game-kit/compat";
import {
  type CloudSave,
  type Kept,
  newWriteId,
  readCloud,
  withWrite,
  writeCloud,
} from "@/lib/hardpoint/account/cloud";
import {
  decide,
  isSameSave,
  isUntouched,
  readText,
  withMyChoices,
} from "@/lib/hardpoint/account/decide";
import type { CloudGame } from "@/lib/account/cloudGame";
import { backUp, readOwner, writeOwner } from "@/lib/account/deviceSave";
import { DUELS_KEY } from "@/lib/hardpoint/duel/record";
import { SAVE_KEY } from "@/lib/hardpoint/save";
import { ACCOUNT_KEY } from "@/lib/hardpoint/account/keys";
import type { LinkRequest, SendResult } from "@/lib/account/link";
import type { StoredSession } from "@/lib/account/keys";
import { INVITE_KEY, LAST_MILESTONE } from "@/lib/hardpoint/account/invite";
import { keepCopy } from "@/lib/hardpoint/save";
import { hardpointNow } from "@/lib/hardpoint/seasons/clock";
import { type AuthSession, dropCachedToken } from "@/lib/leaderboard/auth";
import { PLAYER_AUTH_KEY } from "@/lib/account/keys";
import type { ClientDeps } from "@/lib/leaderboard/client";
import {
  accountDeps,
  askForLink as askSiteForLink,
  checkRequest as checkSiteRequest,
  currentAccount as currentSite,
  deleteAccount as deleteSiteAccount,
  dropRequest as dropSiteRequest,
  getPlayerSession,
  isAccountOnline,
  loadAccount as loadSite,
  onSessionChange,
  pasteLink as pasteSiteLink,
  resetAccountState,
  setAccountDeps as setSiteDeps,
  signInHere as signInSiteHere,
  signOut as signOutSite,
} from "@/components/account/accountStore";
import {
  adoptDuels,
  duelsToKeep,
  leaveDeckBehind,
  loadDuels,
  moveDeckOut,
  noteDeckUp,
} from "../duel/duelStore";

/**
 * Hardpoint's game and the site's account (components/account/accountStore,
 * the one sign-in every game shares): keeping the game here and the game
 * online the same. All of it is optional: signed out, offline or in dev, the
 * game never notices. Design:
 * docs/superpowers/specs/2026-12-16-hardpoint-accounts-design.md.
 */

/** Who is signed in and what the account was last known to hold. */
export interface Account {
  uid: string;
  email: string;
  /** The revision this device last had in common with the account. */
  rev: number;
  base: Kept | null;
  /** The account's list of writes at `rev` (`CloudSave.wrote`). */
  wrote: string;
  /**
   * The last write sent and not yet heard about. If the account lists its
   * id, it arrived, and only the answer was lost.
   */
  sent: (Kept & { rev: number; id: string }) | null;
  /** When the game was last the same here and online. */
  savedAt: number | null;
  /** Being deleted: the game online is gone and must not go up again. */
  isLeaving: boolean;
  /** Started over here, and not yet online (see `Common`). */
  hasStartedOver: boolean;
  /** The save here was found damaged, and it isn't settled yet. */
  isDamaged: boolean;
}

export type SyncStatus =
  | "idle"
  | "saving"
  | "saved"
  | "offline"
  | "update"
  | "conflict"
  /**
   * The game here is another account's (it last synced with that one) and
   * this account has none: left alone, never put up, until the player says
   * it's theirs on /account.
   */
  | "elsewhere";

/** Hardpoint's keys, for a copy set aside as another player's (`backUp`). */
const HARDPOINT_KEYS = {
  slug: "hardpoint",
  build: 0,
  keys: [SAVE_KEY, DUELS_KEY],
} as unknown as CloudGame;

export interface Conflict {
  mine: Kept;
  theirs: CloudSave;
}

export interface AccountState {
  isReady: boolean;
  account: Account | null;
  status: SyncStatus;
  /** A link asked for and not opened yet. */
  request: LinkRequest | null;
  /** The link picked up didn't work. */
  isLinkBad: boolean;
  conflict: Conflict | null;
  /** "Decide later": not asked again until the game is next opened. */
  isPutOff: boolean;
  /** The last pick couldn't be carried out; nothing was lost. */
  isPickStuck: boolean;
  /** The milestone of the last invitation shown. */
  invited: number;
  /** Signed out by the account itself (deleted, or ended elsewhere). */
  isEnded: boolean;
  /** Bumped when the account's game replaced this device's. */
  adoptions: number;
  /** Just signed in, and the account's game hasn't been looked for yet. */
  isLooking: boolean;
}

export type AccountDeps = ClientDeps;

const INITIAL: AccountState = {
  isReady: false,
  account: null,
  status: "idle",
  request: null,
  isLinkBad: false,
  conflict: null,
  isPutOff: false,
  isPickStuck: false,
  invited: 0,
  isEnded: false,
  adoptions: 0,
  isLooking: false,
};

/** The game on this device, as the playing tab has it. */
export interface Device {
  /** Null while this tab may not speak for the device. */
  read: () => Kept | null;
  adopt: (kept: Kept) => boolean;
  /** The save was found damaged when it was loaded (says so once). */
  wasDamaged?: () => boolean;
}

let state = INITIAL;
let device: Device | null = null;
let isListening = false;
/** One thing at a time with the account, in order. */
let line: Promise<unknown> = Promise.resolve();
/** The uid a sign-in is being taken up for, while it is. */
let adopting: string | null = null;
/** The account hasn't been looked at since the game was last opened. */
let isLookOwed = false;
const listeners = new Set<() => void>();

function set(patch: Partial<AccountState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function readKey(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(key: string, value: string | null): boolean {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function parseKept(v: unknown): Kept | null {
  if (typeof v !== "object" || v === null) return null;
  const { save, duels } = v as Record<string, unknown>;
  return typeof save === "string" && typeof duels === "string"
    ? { save, duels }
    : null;
}

const isRev = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;

/** Whatever was stored; null unless it says who. */
export function parseAccount(raw: string | null): Account | null {
  try {
    const v: unknown = JSON.parse(raw ?? "null");
    if (typeof v !== "object" || v === null) return null;
    const of = (key: string): unknown =>
      hasOwn(v, key) ? (v as Record<string, unknown>)[key] : undefined;
    const uid = of("uid");
    const email = of("email");
    if (typeof uid !== "string" || !uid || typeof email !== "string")
      return null;
    const rev = of("rev");
    const base = parseKept(of("base"));
    const sent = of("sent");
    const sentKept = parseKept(sent);
    const { rev: sentRev, id: sentId } = (sent ?? {}) as Record<
      string,
      unknown
    >;
    const wrote = of("wrote");
    const savedAt = of("savedAt");
    return {
      uid,
      email,
      rev: isRev(rev) && base ? rev : 0,
      base,
      wrote: typeof wrote === "string" ? wrote : "",
      sent:
        sentKept && isRev(sentRev) && typeof sentId === "string" && sentId
          ? { ...sentKept, rev: sentRev, id: sentId }
          : null,
      savedAt: typeof savedAt === "number" ? savedAt : null,
      isLeaving: of("isLeaving") === true,
      hasStartedOver: of("hasStartedOver") === true,
      isDamaged: of("isDamaged") === true,
    };
  } catch {
    return null;
  }
}

const isOnline = isAccountOnline;
const online = accountDeps;

/**
 * Reads what storage holds: as a page opens, and when another tab writes.
 * The site's sign-in says who is signed in; Hardpoint's record says what the
 * account was last known to hold.
 */
export function loadAccount(): void {
  loadSite();
  set({ isReady: true, invited: Number(readKey(INVITE_KEY)) || 0 });
  hearSite();
  if (isListening) return;
  isListening = true;
  onSessionChange(() => hearSite());
  window.addEventListener("storage", ({ key }) => {
    if (key === null || key === ACCOUNT_KEY) hearSite();
  });
}

/**
 * The site's account changed (here, in another tab or another game): take
 * up a new sign-in, or let go of one that ended.
 */
function hearSite(): void {
  const site = currentSite();
  const { session } = site;
  const record = parseAccount(readKey(ACCOUNT_KEY));
  const isSame = session !== null && record?.uid === session.uid;
  set({
    request: site.request,
    isLinkBad: site.isLinkBad,
    ...(site.isEnded ? { isEnded: true } : {}),
  });
  if (!session) {
    if (state.account || record) forget({ isEnded: site.isEnded });
    return;
  }
  if (isSame && record) {
    const account = {
      ...record,
      email: session.email,
      isLeaving: record.isLeaving || session.isLeaving,
    };
    const isNew = state.account?.uid !== account.uid;
    set({
      account,
      isEnded: false,
      ...(isNew
        ? {
            status: "idle",
            conflict: null,
            isPutOff: false,
            isPickStuck: false,
          }
        : {}),
    });
    return;
  }
  if (adopting === session.uid) return;
  adopting = session.uid;
  // In line, so a look at the account waits for it.
  line = line
    .then(() => adoptSignIn(session, record))
    .catch(() => undefined)
    .then(() => {
      if (adopting === session.uid) adopting = null;
    });
}

/**
 * Takes up a sign-in made anywhere on the site. A shared deck of this
 * device's anonymous account comes down first; one of another player's is
 * left to them.
 */
async function adoptSignIn(
  session: StoredSession,
  old: Account | null
): Promise<void> {
  set({ isLooking: true });
  if (old === null) await moveDeckOut();
  else {
    loadDuels();
    leaveDeckBehind();
  }
  if (currentSite().session?.uid !== session.uid) return;
  // Synced by a build from before whose-game marks: the record says whose.
  if (old?.base && readOwner("hardpoint") === null)
    writeOwner("hardpoint", old.uid);
  const account: Account = {
    uid: session.uid,
    email: session.email,
    rev: 0,
    base: null,
    wrote: "",
    sent: null,
    savedAt: null,
    isLeaving: session.isLeaving,
    hasStartedOver: false,
    isDamaged: false,
  };
  writeKey(ACCOUNT_KEY, JSON.stringify(account));
  set({
    account,
    isLinkBad: false,
    isEnded: false,
    status: "idle",
    conflict: null,
    isPutOff: false,
    isPickStuck: false,
  });
  // They know about signing in now, so signing out isn't met with a card.
  markInvited(LAST_MILESTONE);
  syncAccount("open");
}

/** The tab that plays says how to read and replace its game. */
export function setDevice(next: Device | null): void {
  device = next;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const currentAccount = (): AccountState => state;

export function useAccount(): AccountState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL
  );
}

/** An invitation was shown: not again for this milestone. */
export function markInvited(milestone: number): void {
  writeKey(INVITE_KEY, String(milestone));
  set({ invited: milestone });
}

// --- Signing in (the site's, in Hardpoint's words) ---

/** Emails a link. "offline" in dev and e2e too. */
export const askForLink = (typed: string): Promise<SendResult | "offline"> =>
  askSiteForLink(typed, "hardpoint");

/** Another email, or never mind. */
export const dropRequest = (): void => dropSiteRequest();

/** Taken up, whichever way the sign-in came. */
const settled = () => line.then(() => undefined);

/** Signs in on this very page with a link's code. */
export async function signInHere(
  email: string,
  code: string
): Promise<"ok" | "used" | "error"> {
  const result = await signInSiteHere(email, code);
  if (result === "ok") await whenAdopted();
  return result;
}

/** A sign-in just made has been taken up (the anonymous deck seen to). */
const whenAdopted = settled;

/** Has the link been opened somewhere? Then sign in with what it left. */
export async function checkRequest(): Promise<void> {
  const before = currentSite().session?.uid;
  await checkSiteRequest();
  if (currentSite().session?.uid !== before) await whenAdopted();
  set({ request: currentSite().request, isLinkBad: currentSite().isLinkBad });
}

/**
 * Signs in with the emailed link itself, pasted into the game: no browser
 * needed, so it always works in a home-screen app.
 */
export async function pasteLink(
  pasted: string
): Promise<"ok" | "noLink" | "used" | "error"> {
  const result = await pasteSiteLink(pasted);
  if (result === "ok") await whenAdopted();
  return result;
}

// --- Keeping both the same ---

function keep(patch: Partial<Account>): boolean {
  if (!state.account) return false;
  const account = { ...state.account, ...patch };
  const isKept = writeKey(ACCOUNT_KEY, JSON.stringify(account));
  set({ account });
  return isKept;
}

/** The player is starting over: the empty game is meant (see `Common`). */
export function noteStartedOver(): void {
  keep({ hasStartedOver: true });
}

/**
 * Forgets Hardpoint's record of the account (the site's sign-in is gone, or
 * going). The game stays on the device.
 */
function forget(patch: Partial<AccountState> = {}): void {
  writeKey(ACCOUNT_KEY, null);
  leaveDeckBehind();
  set({
    account: null,
    status: "idle",
    conflict: null,
    isPutOff: false,
    isPickStuck: false,
    isLooking: false,
    ...patch,
  });
}

async function sessionOf(): Promise<AuthSession | null | "gone"> {
  const session = await getPlayerSession();
  if (session === "gone") return "gone";
  return session && session.uid === state.account?.uid ? session : null;
}

/**
 * Puts `kept` up as `rev`, after the writes in `before`. False when the
 * account has moved on.
 */
async function put(
  session: AuthSession,
  kept: Kept,
  rev: number,
  before: string,
  isLeaving: boolean
): Promise<boolean> {
  const id = newWriteId();
  const wrote = withWrite(before, id);
  const wasStartedOver = state.account?.hasStartedOver;
  set({ status: "saving" });
  keep({ sent: { ...kept, rev, id } });
  const result = await writeCloud(
    session,
    kept,
    rev,
    wrote,
    online(isLeaving),
    isLeaving
  );
  if (state.account?.uid !== session.uid) return true;
  if (result === "refused") return false;
  if (result === "ok") writeOwner("hardpoint", session.uid);
  if (result === "ok")
    keep({
      rev,
      base: kept,
      wrote,
      sent: null,
      savedAt: Date.now(),
      isDamaged: false,
      // Unless it was done while this was on its way.
      ...(wasStartedOver ? { hasStartedOver: false } : {}),
    });
  set({ status: result === "ok" ? "saved" : "offline" });
  return true;
}

function take(theirs: CloudSave): void {
  const kept: Kept = { save: theirs.save, duels: theirs.duels };
  const mine = device?.read();
  const base = state.account?.base;
  const isNews = mine && !isSameSave(mine.save, kept.save, hardpointNow());
  // A choice about sharing made here goes up next, as a change of its own.
  const duels =
    mine && base
      ? withMyChoices(theirs.duels, mine.duels, base.duels)
      : theirs.duels;
  if (!mine || !device?.adopt({ ...kept, duels })) {
    set({ status: "offline", isPickStuck: state.conflict !== null });
    return;
  }
  if (state.account) writeOwner("hardpoint", state.account.uid);
  keep({
    rev: theirs.rev,
    base: kept,
    wrote: theirs.wrote,
    sent: null,
    savedAt: Date.now(),
    isDamaged: false,
    hasStartedOver: false,
  });
  set({
    status: "saved",
    conflict: null,
    isPutOff: false,
    isPickStuck: false,
    adoptions: state.adoptions + (isNews ? 1 : 0),
  });
}

/**
 * - "open": the game opened or came back to the screen; another device may
 *   have played, so look first.
 * - "change": played here. The next revision goes straight up; if another
 *   device got there first it is refused, and then we look.
 * - "leave": the same, as the page is being hidden.
 */
type SyncReason = "open" | "change" | "leave";

async function run(reason: SyncReason): Promise<void> {
  if (!state.account || !device?.read() || !isOnline()) return;
  if (state.account.isLeaving) return;
  if (reason === "open") isLookOwed = true;
  if (device.wasDamaged?.()) keep({ isDamaged: true });
  if (reason !== "open") {
    if (state.status === "update") return;
    const { conflict } = state;
    if (conflict) {
      // Still asking: show the game as it is here now.
      const mine = device.read();
      if (mine && mine.save !== conflict.mine.save)
        set({ conflict: { ...conflict, mine } });
      return;
    }
  }
  const session = await sessionOf();
  if (session === "gone") {
    forget({ isEnded: true });
    return;
  }
  if (!session) {
    set({ status: "offline" });
    return;
  }
  const { base, rev, sent, wrote } = state.account;
  const now = device?.read();
  if (!isLookOwed && base && !sent && now) {
    if (now.save === base.save && now.duels === base.duels) return;
    const next = decide(
      now,
      { ...base, rev, wrote, build: 0, at: null },
      state.account,
      hardpointNow()
    );
    if (next.to === "rest") return;
    if (
      next.to === "put" &&
      (await put(session, now, next.rev, wrote, reason === "leave"))
    )
      return;
  }
  if (await settle(session)) isLookOwed = false;
  else set({ status: "offline" });
}

/** Reads the account's game and does what `decide` says. False: try again. */
async function settle(session: AuthSession): Promise<boolean> {
  // Twice at most: a write refused in between means reading once more.
  for (let tries = 0; tries < 2; tries += 1) {
    const cloud = await readCloud(session, online());
    const { account } = state;
    const mine = device?.read();
    // Signed out meanwhile, or another tab plays: nothing to do here.
    if (!account || account.uid !== session.uid || !mine) return true;
    if (!cloud) return false;
    const { sent: waiting } = account;
    if (
      cloud !== "none" &&
      waiting &&
      cloud.wrote.split(" ").includes(waiting.id)
    ) {
      // It arrived, whatever other devices have written since.
      keep({
        rev: waiting.rev,
        base: { save: waiting.save, duels: waiting.duels },
        wrote: cloud.wrote,
        sent: null,
        isDamaged: false,
      });
    }
    const next = decide(mine, cloud, state.account ?? account, hardpointNow());
    // Another player's game here: never put up or offered against this
    // account's; the account's is taken and the one here set aside as theirs.
    const owner = readOwner("hardpoint");
    if (owner && owner !== session.uid && next.to !== "update") {
      const theirs =
        cloud === "none" ? null : readText(cloud.save, hardpointNow());
      if (cloud === "none" || !theirs || isUntouched(theirs)) {
        set({ status: "elsewhere", conflict: null });
        return true;
      }
      const isEmptyHere = (() => {
        const here = readText(mine.save, hardpointNow());
        return here !== null && isUntouched(here);
      })();
      if (
        !isEmptyHere &&
        !backUp(
          HARDPOINT_KEYS,
          owner,
          { [SAVE_KEY]: mine.save, [DUELS_KEY]: mine.duels },
          Date.now()
        )
      )
        return false;
      take(cloud);
      return state.status !== "offline";
    }
    switch (next.to) {
      case "rest":
        if (cloud !== "none") writeOwner("hardpoint", session.uid);
        keep({
          sent: null,
          savedAt: cloud === "none" ? null : Date.now(),
          isDamaged: false,
        });
        set({ status: cloud === "none" ? "idle" : "saved", conflict: null });
        return true;
      case "gone": {
        // Deleted from another device (then the sign-in is gone too, and
        // with it this record), or only the game: start again from here.
        dropCachedToken(PLAYER_AUTH_KEY);
        if ((await sessionOf()) === "gone") return true;
        keep({ rev: 0, base: null, wrote: "", sent: null, savedAt: null });
        set({ status: "idle", conflict: null });
        return true;
      }
      case "update":
        set({ status: "update", conflict: null });
        return true;
      case "take":
        if (cloud !== "none") take(cloud);
        return state.status !== "offline";
      case "ask":
        if (cloud !== "none")
          set({ status: "conflict", conflict: { mine, theirs: cloud } });
        return true;
      case "put":
        set({ conflict: null });
        if (
          await put(
            session,
            mine,
            next.rev,
            cloud === "none" ? "" : cloud.wrote,
            false
          )
        )
          return state.status !== "offline";
    }
  }
  return false;
}

export function syncAccount(reason: SyncReason): void {
  if (!state.account) return;
  line = line
    .then(() => run(reason))
    .catch(() => undefined)
    .then(() => {
      if (state.isLooking) set({ isLooking: false });
    });
}

/** "Decide later": both games stay as they are, and this one plays on. */
export function putOffConflict(): void {
  set({ isPutOff: true, isPickStuck: false });
}

/** Asks again, from the account's sheet. */
export function askAgain(): void {
  const mine = device?.read();
  const { conflict } = state;
  if (conflict)
    set({
      isPutOff: false,
      conflict: mine ? { ...conflict, mine } : conflict,
    });
}

/**
 * The player picked one of two games; a copy of the other stays here. When
 * it can't be done (offline, no room for the copy) the question stays.
 */
export function settleConflict(pick: "mine" | "theirs"): void {
  const isStuck = () =>
    set({
      isPickStuck: true,
      ...(state.conflict ? { status: "conflict" } : {}),
    });
  set({ isPickStuck: false });
  line = line
    .then(async () => {
      const { conflict } = state;
      const mine = device?.read();
      if (!conflict || !mine) return;
      if (pick === "theirs") {
        if (!keepCopy(mine.save, Date.now())) return isStuck();
        take(conflict.theirs);
        if (state.conflict) return isStuck();
        await run("open");
        return;
      }
      const session = await sessionOf();
      if (session === "gone") return forget({ isEnded: true });
      if (!session || !keepCopy(conflict.theirs.save, Date.now()))
        return isStuck();
      noteDeckUp(conflict.theirs.duels);
      const { theirs } = conflict;
      const isDone = await put(
        session,
        device?.read() ?? mine,
        theirs.rev + 1,
        theirs.wrote,
        false
      );
      // The account moved on while they chose: look, and ask again if need be.
      if (!isDone) await run("open");
      else if (state.status === "saved")
        set({ conflict: null, isPutOff: false });
      else isStuck();
    })
    .catch(isStuck);
}

// --- Leaving ---

/**
 * Signs out of the site's account, once what was played here is up. The game
 * stays here.
 */
export function signOut(): Promise<void> {
  const leave = line
    .then(() => run("change"))
    .catch(() => undefined)
    .then(() => signOutSite())
    .then(() => forget());
  line = leave;
  return leave;
}

/**
 * Deletes the account: every game's save online, the shared deck and the
 * email address (components/account/accountStore). "stale": the player must
 * sign in again with a new link first. The game stays on this device.
 */
export function deleteAccount(): Promise<"ok" | "stale" | "error"> {
  const work = line.then(async (): Promise<"ok" | "stale" | "error"> => {
    if (!isOnline() || !state.account) return "error";
    const result = await deleteSiteAccount();
    if (result === "ok") forget();
    else if (currentSite().session?.isLeaving)
      keep({ rev: 0, base: null, sent: null, savedAt: null, isLeaving: true });
    return result;
  });
  line = work.catch(() => undefined);
  return work.catch(() => "error");
}

/** Test hooks: another service, and everything forgotten. */
export function setAccountDeps(next: ClientDeps): void {
  setSiteDeps(next);
}

export function resetAccountStore(): void {
  resetAccountState();
  device = null;
  adopting = null;
  isLookOwed = false;
  line = Promise.resolve();
  set(INITIAL);
}

/** Test seam: everything asked for so far has been tried. */
export const accountSettled = () => line;

/** What the device would keep online now (for `setDevice`). */
export const keptNow = (save: string | null): Kept | null =>
  save === null ? null : { save, duels: duelsToKeep() };

/** Takes both parts of the account's game, or neither. */
export function adoptKept(
  kept: Kept,
  adoptSave: (text: string) => boolean
): boolean {
  const before = duelsToKeep();
  if (!adoptDuels(kept.duels)) return false;
  if (adoptSave(kept.save)) return true;
  adoptDuels(before);
  return false;
}
