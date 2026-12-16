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
  readCloud,
  writeCloud,
} from "@/lib/hardpoint/account/cloud";
import { decide, isSameSave } from "@/lib/hardpoint/account/decide";
import { ACCOUNT_KEY, PLAYER_AUTH_KEY } from "@/lib/hardpoint/account/keys";
import {
  type LinkRequest,
  REQUEST_KEY,
  type SendResult,
  type SignedIn,
  clearHandOver,
  deleteLogin,
  isEmail,
  newLinkId,
  parseRequest,
  patiently,
  pickUp,
  redeemLink,
  sendLink,
} from "@/lib/hardpoint/account/link";
import { INVITE_KEY } from "@/lib/hardpoint/account/invite";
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
  /**
   * The last write sent and not yet heard about. If it is what the account
   * holds, it arrived, and only the answer was lost.
   */
  sent: (Kept & { rev: number }) | null;
  /** When the game was last the same here and online. */
  savedAt: number | null;
  /** Being deleted: the game online is gone and must not go up again. */
  isLeaving: boolean;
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
  /** The milestone of the last invitation shown. */
  invited: number;
  /** Signed out by the account itself (deleted, or ended elsewhere). */
  isEnded: boolean;
  /** Bumped when the account's game replaced this device's. */
  adoptions: number;
}

export type AccountDeps = ClientDeps;

const INITIAL: AccountState = {
  isReady: false,
  account: null,
  status: "idle",
  request: null,
  isLinkBad: false,
  conflict: null,
  invited: 0,
  isEnded: false,
  adoptions: 0,
};

/** The game on this device, as the playing tab has it. */
export interface Device {
  /** Null while this tab may not speak for the device. */
  read: () => Kept | null;
  adopt: (kept: Kept) => boolean;
}

let state = INITIAL;
let device: Device | null = null;
let deps: ClientDeps = {};
let isListening = false;
/** One thing at a time with the account, in order. */
let line: Promise<unknown> = Promise.resolve();
let isChecking = false;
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
    const sentRev = (sent as { rev?: unknown } | null | undefined)?.rev;
    const savedAt = of("savedAt");
    return {
      uid,
      email,
      rev: isRev(rev) && base ? rev : 0,
      base,
      sent: sentKept && isRev(sentRev) ? { ...sentKept, rev: sentRev } : null,
      savedAt: typeof savedAt === "number" ? savedAt : null,
      isLeaving: of("isLeaving") === true,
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
    ...(isSame ? {} : { status: "idle", conflict: null, isEnded: false }),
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
      if (state.account && state.account.uid !== before) syncAccount("open");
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
        sent: null,
        savedAt: null,
        isLeaving: false,
      };
  writeKey(ACCOUNT_KEY, JSON.stringify(account));
  rememberSignIn(PLAYER_AUTH_KEY, signedIn);
  writeKey(REQUEST_KEY, null);
  set({ account, request: null, isLinkBad: false, isEnded: false });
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
  if (!request || isChecking || !isOnline()) return;
  isChecking = true;
  try {
    const code = await pickUp(request.id, online());
    if (!code || state.request?.id !== request.id) return;
    const signedIn = await redeemLink(request.email, code, deps);
    if (signedIn === "error") return;
    void clearHandOver(request.id, online());
    if (signedIn === "used") {
      writeKey(REQUEST_KEY, null);
      set({ request: null, isLinkBad: true });
      return;
    }
    await keepSignIn(signedIn);
    syncAccount("open");
  } finally {
    isChecking = false;
  }
}

// --- Keeping both the same ---

function keep(patch: Partial<Account>): boolean {
  if (!state.account) return false;
  const account = { ...state.account, ...patch };
  const isKept = writeKey(ACCOUNT_KEY, JSON.stringify(account));
  set({ account });
  return isKept;
}

/** Forgets the account here. The game stays on the device. */
function forget(patch: Partial<AccountState> = {}): void {
  forgetSignIn(PLAYER_AUTH_KEY);
  writeKey(ACCOUNT_KEY, null);
  leaveDeckBehind();
  set({ account: null, status: "idle", conflict: null, ...patch });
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

/** Puts `kept` up as `rev`. False when the account has moved on. */
async function put(
  session: AuthSession,
  kept: Kept,
  rev: number,
  isLeaving: boolean
): Promise<boolean> {
  set({ status: "saving" });
  keep({ sent: { ...kept, rev } });
  const result = await writeCloud(
    session,
    kept,
    rev,
    online(isLeaving),
    isLeaving
  );
  if (state.account?.uid !== session.uid) return true;
  if (result === "refused") return false;
  if (result === "ok")
    keep({ rev, base: kept, sent: null, savedAt: Date.now() });
  set({ status: result === "ok" ? "saved" : "offline" });
  return true;
}

function take(theirs: CloudSave): void {
  const kept: Kept = { save: theirs.save, duels: theirs.duels };
  const mine = device?.read();
  const isNews = mine && !isSameSave(mine.save, kept.save, hardpointNow());
  if (!mine || !device?.adopt(kept)) {
    set({ status: "offline" });
    return;
  }
  keep({
    rev: theirs.rev,
    base: kept,
    sent: null,
    savedAt: Date.now(),
  });
  set({
    status: "saved",
    conflict: null,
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
  if (state.conflict && reason !== "open") return;
  const session = await sessionOf();
  if (session === "gone") {
    forget({ isEnded: true });
    return;
  }
  if (!session) {
    set({ status: "offline" });
    return;
  }
  const { base, rev, sent } = state.account;
  const now = device.read();
  if (reason !== "open" && base && !sent && now) {
    if (now.save === base.save && now.duels === base.duels) return;
    const next = decide(
      now,
      { ...base, rev, at: null },
      { rev, base },
      hardpointNow()
    );
    if (next.to !== "put") return;
    if (await put(session, now, next.rev, reason === "leave")) return;
  }
  // Twice at most: a write refused in between means reading once more.
  for (let tries = 0; tries < 2; tries += 1) {
    const cloud = await readCloud(session, online());
    const { account } = state;
    const mine = device?.read();
    if (!account || account.uid !== session.uid || !mine) return;
    if (!cloud) {
      set({ status: "offline" });
      return;
    }
    const { sent: waiting } = account;
    const hasArrived =
      cloud !== "none" &&
      waiting !== null &&
      cloud.rev === waiting.rev &&
      cloud.save === waiting.save &&
      cloud.duels === waiting.duels;
    const common = hasArrived
      ? { rev: cloud.rev, base: { save: cloud.save, duels: cloud.duels } }
      : { rev: account.rev, base: account.base };
    if (hasArrived) keep({ ...common, sent: null });
    const next = decide(mine, cloud, common, hardpointNow());
    switch (next.to) {
      case "rest":
        keep({ sent: null, savedAt: cloud === "none" ? null : Date.now() });
        set({ status: cloud === "none" ? "idle" : "saved", conflict: null });
        return;
      case "gone":
        forget({ isEnded: true });
        return;
      case "update":
        set({ status: "update", conflict: null });
        return;
      case "take":
        if (cloud !== "none") take(cloud);
        return;
      case "ask":
        if (cloud !== "none")
          set({ status: "conflict", conflict: { mine, theirs: cloud } });
        return;
      case "put":
        set({ conflict: null });
        if (await put(session, mine, next.rev, false)) return;
    }
  }
  set({ status: "offline" });
}

export function syncAccount(reason: SyncReason): void {
  if (!state.account) return;
  line = line.then(() => run(reason)).catch(() => undefined);
}

/** The player picked one of two games; a copy of the other stays here. */
export function settleConflict(pick: "mine" | "theirs"): void {
  line = line
    .then(async () => {
      const { conflict } = state;
      const mine = device?.read();
      if (!conflict || !mine) return;
      if (pick === "theirs") {
        keepCopy(mine.save, Date.now());
        take(conflict.theirs);
        await run("open");
        return;
      }
      const session = await sessionOf();
      if (!session || session === "gone") {
        set({ status: "offline" });
        return;
      }
      keepCopy(conflict.theirs.save, Date.now());
      const isDone = await put(session, mine, conflict.theirs.rev + 1, false);
      if (isDone && state.status === "saved") set({ conflict: null });
      else if (!isDone) await run("open");
    })
    .catch(() => undefined);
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

function signedInAt(idToken: string): number {
  try {
    const part = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { auth_time: at } = JSON.parse(atob(part)) as { auth_time?: unknown };
    return typeof at === "number" ? at * 1000 : 0;
  } catch {
    return 0;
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
    const session = await sessionOf();
    if (session === "gone") {
      forget({ isEnded: true });
      return "ok";
    }
    if (!session) return "error";
    if (Date.now() - signedInAt(session.idToken) > FRESH_MS) return "stale";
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
  isChecking = false;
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
  if (!adoptSave(kept.save)) return false;
  adoptDuels(kept.duels);
  return true;
}
