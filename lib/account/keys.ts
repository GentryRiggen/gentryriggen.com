/**
 * Where this browser keeps the site's one sign-in. Every game reads these;
 * none is part of any game's save.
 */

/** The signed-in player's refresh token (lib/leaderboard/auth). */
export const PLAYER_AUTH_KEY = "gr:player";
/** Who is signed in: `{ uid, email, isLeaving? }`. */
export const SESSION_KEY = "gr:account";
/** Each cloud game's sync state: `gr:sync:<slug>`. */
export const syncKey = (slug: string) => `gr:sync:${slug}`;
/**
 * Copies of a game set aside when another took its place, per player: a copy
 * belongs to whoever's game it was, and only they are shown it.
 */
export const backupKey = (uid: string, slug: string) =>
  `gr:backup:${uid}:${slug}`;
/**
 * Whose game this device's is: the uid it last synced with. Kept after signing
 * out, so another player signing in here never takes it into their account.
 */
export const ownerKey = (slug: string) => `gr:owner:${slug}`;
/** A game taken from the account, written as the page reloads. */
export const adoptKey = (slug: string) => `gr:adopt:${slug}`;
/** The invitation to sign in was shown in this game. */
export const invitedKey = (slug: string) => `gr:invited:${slug}`;

/** Hardpoint's own sync record (it keeps the email): gone on signing out. */
export const HARDPOINT_ACCOUNT_KEY = "hardpoint:account:v1";

/** Where Hardpoint kept its sign-in before every game shared it. */
export const OLD_PLAYER_AUTH_KEY = "hardpoint:player";

export interface StoredSession {
  uid: string;
  email: string;
  /** Being deleted: nothing may go up to the account again. */
  isLeaving: boolean;
}

export function parseSession(raw: string | null): StoredSession | null {
  try {
    const v: unknown = JSON.parse(raw ?? "null");
    if (typeof v !== "object" || v === null) return null;
    const { uid, email, isLeaving } = v as Record<string, unknown>;
    if (typeof uid !== "string" || !uid || typeof email !== "string")
      return null;
    return { uid, email, isLeaving: isLeaving === true };
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Is a player signed in on this device? */
export function isPlayerKept(): boolean {
  return read(PLAYER_AUTH_KEY) !== null && read(SESSION_KEY) !== null;
}

/** Who is signed in here, as stored (no network). */
export function keptSession(): StoredSession | null {
  return read(PLAYER_AUTH_KEY) === null
    ? null
    : parseSession(read(SESSION_KEY));
}
