"use client";

import { useSyncExternalStore } from "react";
import {
  appCheckHeaders,
  browserEnv,
  isRealBrowser,
} from "@/lib/firebase/appCheck";
import { hasOwn } from "@/lib/game-kit/compat";
import {
  type CloudSave,
  type Kept,
  deleteCloud,
  newWriteId,
  readCloud,
  withWrite,
  writeCloud,
} from "@/lib/hardpoint/account/cloud";
import {
  decide,
  isSameSave,
  withMyChoices,
} from "@/lib/hardpoint/account/decide";
import { ACCOUNT_KEY, PLAYER_AUTH_KEY } from "@/lib/hardpoint/account/keys";
import {
  type LinkRequest,
  REQUEST_KEY,
  type SendResult,
  type SignedIn,
  clearHandOver,
  codeIn,
  deleteLogin,
  isEmail,
  newLinkId,
  parseRequest,
  patiently,
  pickUp,
  redeemLink,
  sendLink,
} from "@/lib/hardpoint/account/link";
import { INVITE_KEY, LAST_MILESTONE } from "@/lib/hardpoint/account/invite";
import { deckIdOf, unshareDeck } from "@/lib/hardpoint/duel/client";
import { keepCopy } from "@/lib/hardpoint/save";
import { hardpointNow } from "@/lib/hardpoint/seasons/clock";
import {
  type AuthSession,
  dropCachedToken,
  forgetSignIn,
  getIdToken,
  rememberSignIn,
} from "@/lib/leaderboard/auth";
import type { ClientDeps } from "@/lib/leaderboard/client";
import {
  adoptDuels,
  duelsToKeep,
  leaveDeckBehind,
  loadDuels,
  moveDeckOut,
  noteDeckUp,
} from "../duel/duelStore";

/**
 * The player's account on this device: who is signed in, the link being
 * waited for, and keeping the game here and the game online the same. All of
 * it is optional: signed out, offline or in dev, the game never notices.
 * Design: docs/superpowers/specs/2026-12-16-hardpoint-accounts-design.md.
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
  "idle" | "saving" | "saved" | "offline" | "update" | "conflict";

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
let deps: ClientDeps = {};
let isListening = false;
/** One thing at a time with the account, in order. */
let line: Promise<unknown> = Promise.resolve();
/**
 * When the check for an opened link began, or 0. Not just a flag: an iPhone
 * freezes a home-screen app it leaves, and a check frozen with it may never
 * end, so after a while it no longer holds up the next.
 */
let checkingSince = 0;
const CHECK_STALE_MS = 15_000;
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

/**
 * Dev, e2e and automated browsers never reach the live service: without
 * `fetchImpl` from a test they behave as if offline.
 */
const isOnline = () =>
  deps.fetchImpl !== undefined || isRealBrowser(browserEnv());

/** `isLeaving`: no time to fetch an App Check token. */
const online = (isLeaving = false): ClientDeps => ({
  getAppCheckHeaders: () =>
    appCheckHeaders("leaderboard", { cachedOnly: isLeaving }),
  ...deps,
});

/** Reads what storage holds: as a page opens, and when another tab writes. */
export function loadAccount(): void {
  const account =
    readKey(PLAYER_AUTH_KEY) === null
      ? null
      : parseAccount(readKey(ACCOUNT_KEY));
  const isSame = account?.uid === state.account?.uid;
  const asked = readKey(REQUEST_KEY);
  const request = parseRequest(asked, Date.now());
  // Never opened and too old now: the email address goes with it.
  if (asked !== null && !request) writeKey(REQUEST_KEY, null);
  set({
    isReady: true,
    account,
    request,
    invited: Number(readKey(INVITE_KEY)) || 0,
    ...(isSame
      ? {}
      : {
          status: "idle",
          conflict: null,
          isPutOff: false,
          isPickStuck: false,
          isEnded: false,
        }),
  });
  if (isListening) return;
  isListening = true;
  window.addEventListener("storage", ({ key }) => {
    if (
      key === null ||
      key === ACCOUNT_KEY ||
      key === REQUEST_KEY ||
      key === PLAYER_AUTH_KEY
    ) {
      const before = state.account?.uid;
      // The token in memory may be another account's, or an older sign-in's.
      if (key === null || key === PLAYER_AUTH_KEY)
        dropCachedToken(PLAYER_AUTH_KEY);
      loadAccount();
      // Signed in on the link's page: bring the game up to date here.
      if (state.account && state.account.uid !== before) {
        set({ isLooking: true });
        syncAccount("open");
      }
    }
  });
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

// --- Signing in ---

/** Emails a link. "offline" in dev and e2e too. */
export async function askForLink(
  typed: string
): Promise<SendResult | "offline"> {
  const email = typed.trim().toLowerCase();
  if (!isEmail(email)) return "badEmail";
  if (!isOnline()) return "offline";
  const request: LinkRequest = { id: newLinkId(), email, at: Date.now() };
  // Kept first: a link must never arrive that nothing is waiting for.
  if (!writeKey(REQUEST_KEY, JSON.stringify(request))) return "error";
  const result = await sendLink(request, deps);
  if (result !== "ok") {
    writeKey(REQUEST_KEY, null);
    set({ request: null });
    return result;
  }
  set({ request, isLinkBad: false, isEnded: false });
  return "ok";
}

/** Another email, or never mind. */
export function dropRequest(): void {
  writeKey(REQUEST_KEY, null);
  set({ request: null, isLinkBad: false });
}

/**
 * Keeps the account signed in to. A shared deck of this device's anonymous
 * account comes down first, while it still can.
 */
async function keepSignIn(signedIn: SignedIn): Promise<void> {
  const old = parseAccount(readKey(ACCOUNT_KEY));
  const isBack = old !== null && old.uid === signedIn.uid;
  if (readKey(PLAYER_AUTH_KEY) === null) await moveDeckOut();
  else if (!isBack) {
    loadDuels();
    leaveDeckBehind();
  }
  const account: Account = isBack
    ? { ...old, email: signedIn.email }
    : {
        uid: signedIn.uid,
        email: signedIn.email,
        rev: 0,
        base: null,
        wrote: "",
        sent: null,
        savedAt: null,
        isLeaving: false,
        hasStartedOver: false,
        isDamaged: false,
      };
  writeKey(ACCOUNT_KEY, JSON.stringify(account));
  rememberSignIn(PLAYER_AUTH_KEY, signedIn);
  writeKey(REQUEST_KEY, null);
  set({
    account,
    request: null,
    isLinkBad: false,
    isEnded: false,
    isLooking: true,
  });
  // They know about signing in now, so signing out isn't met with a card.
  markInvited(LAST_MILESTONE);
}

/** Signs in on this very page with a link's code. */
export async function signInHere(
  email: string,
  code: string
): Promise<"ok" | "used" | "error"> {
  if (!isOnline()) return "error";
  const signedIn = await redeemLink(email.trim().toLowerCase(), code, deps);
  if (typeof signedIn === "string") return signedIn;
  await keepSignIn(signedIn);
  return "ok";
}

/** Has the link been opened somewhere? Then sign in with what it left. */
export async function checkRequest(): Promise<void> {
  const { request } = state;
  const now = Date.now();
  if (!request || !isOnline()) return;
  if (checkingSince && now - checkingSince < CHECK_STALE_MS) return;
  checkingSince = now;
  try {
    const code = await pickUp(request.id, online());
    if (!code || state.request?.id !== request.id) return;
    const signedIn = await redeemLink(request.email, code, deps);
    // A check that overtook this one has seen to it.
    if (signedIn === "error" || state.request?.id !== request.id) return;
    void clearHandOver(request.id, online());
    if (signedIn === "used") {
      writeKey(REQUEST_KEY, null);
      set({ request: null, isLinkBad: true });
      return;
    }
    await keepSignIn(signedIn);
    syncAccount("open");
  } finally {
    if (checkingSince === now) checkingSince = 0;
  }
}

/**
 * Signs in with the emailed link itself, pasted into the game: no browser
 * needed, so it always works in a home-screen app.
 */
export async function pasteLink(
  pasted: string
): Promise<"ok" | "noLink" | "used" | "error"> {
  const { request } = state;
  const code = codeIn(pasted);
  if (!request || !code) return "noLink";
  const result = await signInHere(request.email, code);
  if (result === "ok") syncAccount("open");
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

/** Forgets the account here. The game stays on the device. */
function forget(patch: Partial<AccountState> = {}): void {
  forgetSignIn(PLAYER_AUTH_KEY);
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
  let isGone = false;
  const session = await getIdToken({
    storageKey: PLAYER_AUTH_KEY,
    fetchImpl: patiently(deps.fetchImpl ?? ((...args) => fetch(...args))),
    isExistingOnly: true,
    onGone: () => {
      isGone = true;
    },
  });
  if (isGone) return "gone";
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
    switch (next.to) {
      case "rest":
        keep({
          sent: null,
          savedAt: cloud === "none" ? null : Date.now(),
          isDamaged: false,
        });
        set({ status: cloud === "none" ? "idle" : "saved", conflict: null });
        return true;
      case "gone":
        forget({ isEnded: true });
        return true;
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

/** Signs out, once what was played here is up. The game stays here. */
export function signOut(): Promise<void> {
  const leave = line
    .then(() => run("change"))
    .catch(() => undefined)
    .then(() => forget());
  line = leave;
  return leave;
}

/** A sign-in this recent may delete the account (Firebase says 5 minutes). */
const FRESH_MS = 4 * 60_000;

/**
 * How long before this token was made the player signed in. Both times are
 * Firebase's, so a wrong clock here doesn't matter.
 */
function signInAgeMs(idToken: string): number {
  try {
    const part = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { auth_time: at, iat } = JSON.parse(atob(part)) as {
      auth_time?: unknown;
      iat?: unknown;
    };
    return typeof at === "number" && typeof iat === "number"
      ? (iat - at) * 1000
      : Infinity;
  } catch {
    return Infinity;
  }
}

/**
 * Deletes the account: the shared deck, the game online and the email
 * address. "stale": the player must sign in again with a new link first
 * (before anything is deleted, unless Firebase alone thinks so:
 * `Account.isLeaving`). The game stays on this device.
 */
export function deleteAccount(): Promise<"ok" | "stale" | "error"> {
  const work = line.then(async (): Promise<"ok" | "stale" | "error"> => {
    if (!isOnline() || !state.account) return "error";
    // A token made now says how long ago the sign-in was.
    dropCachedToken(PLAYER_AUTH_KEY);
    const session = await sessionOf();
    if (session === "gone") {
      forget({ isEnded: true });
      return "ok";
    }
    if (!session) return "error";
    if (signInAgeMs(session.idToken) > FRESH_MS) return "stale";
    const asMe = { ...deps, getSession: async () => session };
    const deck = await unshareDeck(await deckIdOf(session.uid), asMe);
    if (deck !== "ok") return "error";
    if (!(await deleteCloud(session, online()))) return "error";
    // If the last step fails, nothing goes up again and it can be retried.
    keep({ rev: 0, base: null, sent: null, savedAt: null, isLeaving: true });
    const login = await deleteLogin(session.idToken, deps);
    if (login === "ok") forget();
    return login;
  });
  line = work.catch(() => undefined);
  return work.catch(() => "error");
}

/** Test hooks: another service, and everything forgotten. */
export function setAccountDeps(next: ClientDeps): void {
  deps = next;
}

export function resetAccountStore(): void {
  deps = {};
  device = null;
  checkingSince = 0;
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
