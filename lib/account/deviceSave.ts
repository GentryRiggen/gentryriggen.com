/**
 * A game's keys in this browser's storage: reading them as one bundle,
 * replacing them with the account's, and the backups kept when one game
 * takes another's place. Nothing here throws.
 */

import {
  type Bundle,
  type CloudGame,
  bundleText,
  isUntouched,
  parseBundle,
} from "./cloudGame";
import { pack, unpack } from "./cloudSave";
import { adoptKey, backupKey, ownerKey } from "./keys";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function storage(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** The game as stored here; null when storage can't be read. */
export function readDevice(
  game: CloudGame,
  store: Store | null = storage()
): Bundle | null {
  if (!store) return null;
  try {
    const out: Bundle = {};
    for (const key of game.keys) {
      const value = store.getItem(key);
      if (value !== null) out[key] = value;
    }
    return out;
  } catch {
    return null;
  }
}

/** Writes exactly `bundle`'s keys, removing the game's others. */
function writeKeys(game: CloudGame, bundle: Bundle, store: Store): boolean {
  try {
    for (const key of game.keys) {
      const value = bundle[key];
      if (value !== undefined) store.setItem(key, value);
      else store.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * The game to write here when the account's `theirs` is taken over `mine`.
 * `keepHere` keys belong to the device (Plane Builder's leaderboard account,
 * which Ship Builder shares): a take never replaces or removes one. The
 * player's own device also keeps the anonymous accounts the account has none
 * of (`keepIfMissing`); another player's device keeps nothing else of its
 * game: it was set aside as theirs.
 */
export function takenBundle(
  game: CloudGame,
  theirs: Bundle,
  mine: Bundle,
  isOwn: boolean
): Bundle {
  const out: Bundle = { ...theirs };
  for (const key of game.keepHere ?? [])
    if (mine[key] !== undefined) out[key] = mine[key];
  if (!isOwn) return out;
  for (const key of game.keepIfMissing ?? [])
    if (out[key] === undefined && mine[key] !== undefined) out[key] = mine[key];
  return out;
}

/** How many copies of a game set aside are kept per player, newest first. */
export const BACKUPS = 5;
/** Their packed size together, so copies never crowd the games out of storage. */
export const BACKUP_CHARS = 1_500_000;

export interface Backup {
  at: number;
  /** `pack`ed `bundleText`. */
  data: string;
}

export function readBackups(
  uid: string,
  slug: string,
  store: Store | null = storage()
): Backup[] {
  try {
    const v: unknown = JSON.parse(store?.getItem(backupKey(uid, slug)) ?? "[]");
    return Array.isArray(v)
      ? v.filter(
          (b): b is Backup =>
            typeof b === "object" &&
            b !== null &&
            typeof (b as Backup).at === "number" &&
            typeof (b as Backup).data === "string"
        )
      : [];
  } catch {
    return [];
  }
}

/** A copy's game, as `parseBundle` reads it; null when it can't be read. */
export function backupBundle(game: CloudGame, backup: Backup): Bundle | null {
  const text = unpack(backup.data);
  return text === null ? null : parseBundle(game, text);
}

/**
 * Sets a copy of `bundle` aside on this device as `uid`'s. False when it
 * couldn't be (storage full): then nothing may replace it.
 */
export function backUp(
  game: CloudGame,
  uid: string,
  bundle: Bundle,
  nowMs: number,
  store: Store | null = storage()
): boolean {
  if (!store) return false;
  const data = pack(bundleText(game, bundle));
  const before = readBackups(uid, game.slug, store);
  // The same game as the newest copy: kept already.
  if (before[0]?.data === data) return true;
  // `at` names a copy: never two the same, even set aside in one moment.
  const at = Math.max(nowMs, ...before.map((b) => b.at + 1));
  const all = [{ at, data }, ...before].slice(0, BACKUPS);
  // Within the budget, the newest always kept.
  let size = 0;
  const kept = all.filter((b, i) => {
    size += b.data.length;
    return i === 0 || size <= BACKUP_CHARS;
  });
  // A full disk: drop the oldest and try once more.
  for (let n = kept.length; n >= 1; n -= 1) {
    try {
      store.setItem(
        backupKey(uid, game.slug),
        JSON.stringify(kept.slice(0, n))
      );
      return true;
    } catch {
      // Try with fewer.
    }
  }
  return false;
}

/** Who this device's game last synced with (`ownerKey`). */
export function readOwner(
  slug: string,
  store: Store | null = storage()
): string | null {
  try {
    const v = store?.getItem(ownerKey(slug)) ?? null;
    return v ? v : null;
  } catch {
    return null;
  }
}

export function writeOwner(
  slug: string,
  uid: string,
  store: Store | null = storage()
): void {
  try {
    store?.setItem(ownerKey(slug), uid);
  } catch {
    // Full storage: the sync record still says whose it is.
  }
}

/**
 * Puts `uid`'s copy taken at `at` back in place of the game here. The game
 * here is set aside first as `owner`'s (whose it is: another player's on a
 * shared device), and nothing of another player's game, its anonymous
 * accounts included, comes along into the copy.
 */
export function restoreBackup(
  game: CloudGame,
  uid: string,
  at: number,
  nowMs: number,
  owner: string = uid,
  store: Store | null = storage()
): boolean {
  if (!store) return false;
  const copy = readBackups(uid, game.slug, store).find((b) => b.at === at);
  const bundle = copy && backupBundle(game, copy);
  if (!bundle) return false;
  const current = readDevice(game, store);
  if (!current) return false;
  if (
    !isUntouched(game, current) &&
    !backUp(game, owner, current, nowMs, store)
  )
    return false;
  return adoptOnDevice(
    game,
    takenBundle(game, bundle, current, owner === uid),
    nowMs,
    store
  );
}

/**
 * Replaces the game here with `bundle`, and leaves it to be written again as
 * the page next opens (`applyAdopted`): a game that saves as the page goes
 * would otherwise write its old game back over it.
 */
export function adoptOnDevice(
  game: CloudGame,
  bundle: Bundle,
  nowMs: number,
  store: Store | null = storage()
): boolean {
  if (!store) return false;
  try {
    store.setItem(
      adoptKey(game.slug),
      JSON.stringify({ at: nowMs, data: bundleText(game, bundle) })
    );
  } catch {
    return false;
  }
  if (writeKeys(game, bundle, store)) return true;
  try {
    store.removeItem(adoptKey(game.slug));
  } catch {
    // It goes when the page next opens.
  }
  return false;
}

/**
 * Only a reload this soon after taking a game writes it again: one left
 * behind (the reload never came) must not go over what was played since.
 */
export const ADOPT_FRESH_MS = 30_000;

/**
 * Writes a game taken from the account before the game reads its save.
 * Call it as the game's code loads, before anything reads storage.
 */
export function applyAdopted(
  game: CloudGame,
  nowMs: number = Date.now(),
  store: Store | null = storage()
): void {
  if (!store) return;
  try {
    const raw = store.getItem(adoptKey(game.slug));
    if (raw === null) return;
    store.removeItem(adoptKey(game.slug));
    const { at, data } = JSON.parse(raw) as { at?: unknown; data?: unknown };
    if (typeof at !== "number" || typeof data !== "string") return;
    if (nowMs - at > ADOPT_FRESH_MS || nowMs < at - ADOPT_FRESH_MS) return;
    const bundle = parseBundle(game, data);
    if (bundle) writeKeys(game, bundle, store);
  } catch {
    // Storage went away: the game plays with what it has.
  }
}
