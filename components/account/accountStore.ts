"use client";

import { useSyncExternalStore } from "react";
import {
  appCheckHeaders,
  browserEnv,
  isRealBrowser,
} from "@/lib/firebase/appCheck";
import { ACCOUNT_GAMES, type AccountGame } from "@/lib/account/games";
import {
  HARDPOINT_ACCOUNT_KEY,
  OLD_PLAYER_AUTH_KEY,
  PLAYER_AUTH_KEY,
  SESSION_KEY,
  type StoredSession,
  adoptKey,
  backupKey,
  ownerKey,
  parseSession,
  syncKey,
} from "@/lib/account/keys";
import {
  type LinkRequest,
  OLD_REQUEST_KEY,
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
  SENT_KEY,
  recentSends,
  maySend,
} from "@/lib/account/link";
import {
  type AuthSession,
  dropCachedToken,
  forgetSignIn,
  getIdToken,
  rememberSignIn,
} from "@/lib/leaderboard/auth";
import type { ClientDeps } from "@/lib/leaderboard/client";
import { dropWaitingRecords } from "@/lib/hardpoint/telemetry/room";
import { TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";

/**
 * The site's one account on this device: who is signed in and the link being
 * waited for. Every game reads it; each game's save engine (Hardpoint's
 * accountStore, the others' cloudSync) keeps its own game in step with it.
 * Optional throughout: signed out, offline or in dev, no game notices.
 */

export interface AccountState {
  isReady: boolean;
  session: StoredSession | null;
  /** A link asked for and not opened yet. */
  request: LinkRequest | null;
  /** The link picked up didn't work. */
  isLinkBad: boolean;
  /** Signed out by the account itself (deleted, or ended elsewhere). */
  isEnded: boolean;
}

const INITIAL: AccountState = {
  isReady: false,
  session: null,
  request: null,
  isLinkBad: false,
  isEnded: false,
};

let state = INITIAL;
let deps: ClientDeps = {};
let isListening = false;
/**
 * When the check for an opened link began, or 0. Not just a flag: an iPhone
 * freezes a home-screen app it leaves, and a check frozen with it may never
 * end, so after a while it no longer holds up the next.
 */
let checkingSince = 0;
const CHECK_STALE_MS = 15_000;
const listeners = new Set<() => void>();
/** Told when who is signed in changes (a uid, or null), in this tab or another. */
const sessionListeners = new Set<(uid: string | null) => void>();
/** Run before signing out, so what was played here goes up first. */
const beforeSignOut = new Set<() => Promise<void>>();

function set(patch: Partial<AccountState>) {
  const before = state.session?.uid ?? null;
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
  const after = state.session?.uid ?? null;
  if (before !== after) sessionListeners.forEach((listener) => listener(after));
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

/**
 * Hardpoint signed in on its own before every game shared the account: its
 * sign-in becomes the site's. The old keys stay until signing out, so a
 * Hardpoint tab from before the update keeps working until it reloads.
 */
function moveOldSignIn(): void {
  if (readKey(PLAYER_AUTH_KEY) === null) {
    const token = readKey(OLD_PLAYER_AUTH_KEY);
    const old = parseSession(readKey(HARDPOINT_ACCOUNT_KEY));
    // A record signing out left behind (no email) is no sign-in.
    if (token !== null && old && old.email !== "") {
      writeKey(PLAYER_AUTH_KEY, token);
      writeKey(
        SESSION_KEY,
        JSON.stringify({ uid: old.uid, email: old.email, isLeaving: false })
      );
    }
  }
  if (readKey(REQUEST_KEY) === null) {
    const asked = readKey(OLD_REQUEST_KEY);
    if (asked !== null) writeKey(REQUEST_KEY, asked);
    writeKey(OLD_REQUEST_KEY, null);
  }
}

function storedSession(): StoredSession | null {
  return readKey(PLAYER_AUTH_KEY) === null
    ? null
    : parseSession(readKey(SESSION_KEY));
}

/**
 * Dev, e2e and automated browsers never reach the live service: without
 * `fetchImpl` from a test they behave as if offline.
 */
export const isAccountOnline = () =>
  deps.fetchImpl !== undefined || isRealBrowser(browserEnv());

/** How to reach the service. `isLeaving`: no time to fetch an App Check token. */
export const accountDeps = (isLeaving = false): ClientDeps => ({
  getAppCheckHeaders: () =>
    appCheckHeaders("leaderboard", { cachedOnly: isLeaving }),
  ...deps,
});

/**
 * e2e: a page opened with `window.__accountServer = true` (an init script)
 * reaches the service, which the test answers for. Dev and e2e builds only.
 */
function reachTestServer(): void {
  if (!TEST_HOOKS_ENABLED || deps.fetchImpl) return;
  if ((window as { __accountServer?: unknown }).__accountServer !== true)
    return;
  deps = {
    fetchImpl: (...args) => fetch(...args),
    getAppCheckHeaders: async () => ({}),
  };
}

/** Reads what storage holds: as a page opens, and when another tab writes. */
export function loadAccount(): void {
  reachTestServer();
  moveOldSignIn();
  const session = storedSession();
  const asked = readKey(REQUEST_KEY);
  const request = parseRequest(asked, Date.now());
  // Never opened and too old now: the email address goes with it.
  if (asked !== null && !request) writeKey(REQUEST_KEY, null);
  const isSame = session?.uid === state.session?.uid;
  set({
    isReady: true,
    session,
    request,
    ...(isSame ? {} : { isEnded: false }),
  });
  if (isListening) return;
  isListening = true;
  window.addEventListener("storage", ({ key }) => {
    if (
      key === null ||
      key === SESSION_KEY ||
      key === REQUEST_KEY ||
      key === PLAYER_AUTH_KEY
    ) {
      // The token in memory may be another account's, or an older sign-in's.
      if (key === null || key === PLAYER_AUTH_KEY)
        dropCachedToken(PLAYER_AUTH_KEY);
      loadAccount();
    }
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const currentAccount = (): AccountState => state;

/** The account as React sees it (read once on mount with `loadAccount`). */
export function useAccountState(): AccountState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL
  );
}

/** Calls `listener` whenever who is signed in changes. */
export function onSessionChange(
  listener: (uid: string | null) => void
): () => void {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}

/** `flush` runs before signing out (a game puts its latest save up). */
export function addBeforeSignOut(flush: () => Promise<void>): () => void {
  beforeSignOut.add(flush);
  return () => beforeSignOut.delete(flush);
}

// --- Signing in ---

/** Emails a link. "offline" in dev and e2e too. */
export async function askForLink(
  typed: string,
  from: AccountGame | "account"
): Promise<SendResult | "offline"> {
  const email = typed.trim().toLowerCase();
  if (!isEmail(email)) return "badEmail";
  if (!isAccountOnline()) return "offline";
  // Never more than one a minute or a handful an hour from one device.
  const now = Date.now();
  const sent = recentSends(readKey(SENT_KEY), now);
  if (!maySend(sent, now)) return "tooMany";
  const request: LinkRequest = {
    id: newLinkId(),
    email,
    at: Date.now(),
    from,
  };
  // Kept first: a link must never arrive that nothing is waiting for.
  if (!writeKey(REQUEST_KEY, JSON.stringify(request))) return "error";
  const result = await sendLink(request, accountDeps());
  if (result === "ok" || result === "tooMany")
    writeKey(SENT_KEY, JSON.stringify([...sent, now]));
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

function keepSignIn(signedIn: SignedIn): void {
  const session: StoredSession = {
    uid: signedIn.uid,
    email: signedIn.email,
    isLeaving: false,
  };
  writeKey(SESSION_KEY, JSON.stringify(session));
  rememberSignIn(PLAYER_AUTH_KEY, signedIn);
  writeKey(REQUEST_KEY, null);
  // A link that signed in was wanted: the next sign-in needn't wait.
  writeKey(SENT_KEY, null);
  set({ session, request: null, isLinkBad: false, isEnded: false });
}

/** Signs in on this very page with a link's code. */
export async function signInHere(
  email: string,
  code: string
): Promise<"ok" | "used" | "error"> {
  if (!isAccountOnline()) return "error";
  const signedIn = await redeemLink(email.trim().toLowerCase(), code, deps);
  if (typeof signedIn === "string") return signedIn;
  keepSignIn(signedIn);
  return "ok";
}

/** Has the link been opened somewhere? Then sign in with what it left. */
export async function checkRequest(): Promise<void> {
  const { request } = state;
  const now = Date.now();
  if (!request || !isAccountOnline()) return;
  if (checkingSince && now - checkingSince < CHECK_STALE_MS) return;
  checkingSince = now;
  try {
    const code = await pickUp(request.id, accountDeps());
    if (!code || state.request?.id !== request.id) return;
    const signedIn = await redeemLink(request.email, code, deps);
    // A check that overtook this one has seen to it.
    if (signedIn === "error" || state.request?.id !== request.id) return;
    void clearHandOver(request.id, accountDeps());
    if (signedIn === "used") {
      writeKey(REQUEST_KEY, null);
      set({ request: null, isLinkBad: true });
      return;
    }
    keepSignIn(signedIn);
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
  return signInHere(request.email, code);
}

// --- Using it ---

/** Hardpoint's record with no email in it; null when there is none. */
function withoutEmail(raw: string | null): string | null {
  try {
    const v: unknown = JSON.parse(raw ?? "null");
    if (typeof v !== "object" || v === null) return null;
    return JSON.stringify({ ...v, email: "" });
  } catch {
    return null;
  }
}

/** Forgets the account here. Every game stays on the device. */
export function forgetAccount(patch: Partial<AccountState> = {}): void {
  forgetSignIn(PLAYER_AUTH_KEY);
  forgetSignIn(OLD_PLAYER_AUTH_KEY);
  writeKey(SESSION_KEY, null);
  // What each game had in common with the account goes. Hardpoint's record
  // loses the email but stays until Hardpoint next opens and forgets it
  // itself, letting go of the account's shared deck as it does
  // (leaveDeckBehind). Whose each game is (`gr:owner`) and the copies set
  // aside, per player, stay.
  for (const slug of ACCOUNT_GAMES) writeKey(syncKey(slug), null);
  // Hardpoint never applies one: an older copy got back could leave it.
  writeKey(adoptKey("hardpoint"), null);
  writeKey(HARDPOINT_ACCOUNT_KEY, withoutEmail(readKey(HARDPOINT_ACCOUNT_KEY)));
  set({ session: null, ...patch });
}

/** The account was deleted or ended elsewhere: sign out here and say so. */
export const endAccount = () => forgetAccount({ isEnded: true });

/**
 * A token for the signed-in player: null when out of reach, "gone" when the
 * account no longer exists (signed out here then, with `endAccount`).
 */
export async function getPlayerSession(): Promise<AuthSession | null | "gone"> {
  if (!state.session || !isAccountOnline()) return null;
  let isGone = false;
  const session = await getIdToken({
    storageKey: PLAYER_AUTH_KEY,
    fetchImpl: patiently(deps.fetchImpl ?? ((...args) => fetch(...args))),
    isExistingOnly: true,
    onGone: () => {
      isGone = true;
    },
  });
  if (isGone) {
    endAccount();
    return "gone";
  }
  return session && session.uid === state.session?.uid ? session : null;
}

/** Signs out, once what was played here is up. Every game stays here. */
export async function signOut(): Promise<void> {
  await Promise.all(
    Array.from(beforeSignOut, (flush) => flush().catch(() => undefined))
  );
  forgetAccount();
}

/** A sign-in this recent may delete the account (Firebase says 5 minutes). */
const FRESH_MS = 4 * 60_000;

/**
 * How long before this token was made the player signed in. Both times are
 * Firebase's, so a wrong clock here doesn't matter.
 */
export function signInAgeMs(idToken: string): number {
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

function markLeaving(isLeaving = true): void {
  const { session } = state;
  if (!session) return;
  const leaving = { ...session, isLeaving };
  writeKey(SESSION_KEY, JSON.stringify(leaving));
  set({ session: leaving });
}

let deleting: Promise<"ok" | "stale" | "error"> | null = null;

/**
 * Deletes the account: every game's save online, Hardpoint's shared deck and
 * the email address. "stale": the player must sign in again with a new link
 * first (before anything is deleted, unless Firebase alone thinks so:
 * `isLeaving`). The games stay on this device.
 */
export function deleteAccount(): Promise<"ok" | "stale" | "error"> {
  deleting ??= (async (): Promise<"ok" | "stale" | "error"> => {
    if (!isAccountOnline() || !state.session) return "error";
    // A token made now says how long ago the sign-in was.
    dropCachedToken(PLAYER_AUTH_KEY);
    const session = await getPlayerSession();
    if (session === "gone") return "ok";
    if (!session) return "error";
    if (signInAgeMs(session.idToken) > FRESH_MS) return "stale";
    // Nothing goes up again from here on, even from another tab.
    markLeaving();
    const { eraseEverything } = await import("@/lib/account/erase");
    if (!(await eraseEverything(session, accountDeps()))) {
      markLeaving(false);
      return "error";
    }
    // If the last step fails, nothing goes up again and it can be retried.
    const login = await deleteLogin(session.idToken, deps);
    if (login === "ok") {
      forgetAccount();
      forgetPlayerHere(session.uid);
    }
    return login;
  })()
    .catch((): "error" => "error")
    .finally(() => {
      deleting = null;
    });
  return deleting;
}

/**
 * A deleted player leaves nothing on this device: their copies of every game
 * go, no game here is theirs any more (it goes up as nobody's), and
 * Hardpoint's battle records still waiting to be sent, though anonymous,
 * are never sent.
 */
function forgetPlayerHere(uid: string): void {
  try {
    const store = window.localStorage;
    dropWaitingRecords(store);
    for (const slug of ACCOUNT_GAMES) {
      store.removeItem(backupKey(uid, slug));
      if (store.getItem(ownerKey(slug)) === uid)
        store.removeItem(ownerKey(slug));
    }
  } catch {
    // Storage off: nothing was kept either.
  }
}

/** Test hooks: another service, and everything forgotten. */
export function setAccountDeps(next: ClientDeps): void {
  deps = next;
}

export function resetAccountState(): void {
  deps = {};
  checkingSince = 0;
  deleting = null;
  // Quietly: forgetting isn't signing out.
  state = INITIAL;
  listeners.forEach((listener) => listener());
}
