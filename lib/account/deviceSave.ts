/**
 * A game's keys in this browser's storage: reading them as one bundle,
 * replacing them with the account's, and the backups kept when one game
 * takes another's place. Nothing here throws.
 */

import {
  type Bundle,
  type CloudGame,
  bundleText,
  parseBundle,
} from "./cloudGame";
import { adoptKey, backupKey } from "./keys";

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

function writeKeys(game: CloudGame, bundle: Bundle, store: Store): boolean {
  try {
    for (const key of game.keys) {
      const value = bundle[key];
      if (value !== undefined) store.setItem(key, value);
      else if (!game.keepIfMissing?.includes(key)) store.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}

/** How many copies of a game set aside are kept, newest first. */
export const BACKUPS = 2;

export interface Backup {
  at: number;
  data: string;
}

export function readBackups(
  slug: string,
  store: Store | null = storage()
): Backup[] {
  try {
    const v: unknown = JSON.parse(store?.getItem(backupKey(slug)) ?? "[]");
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

/**
 * Sets a copy of `bundle` aside on this device. False when it couldn't be
 * (storage full): then nothing may replace it.
 */
export function backUp(
  game: CloudGame,
  bundle: Bundle,
  nowMs: number,
  store: Store | null = storage()
): boolean {
  if (!store) return false;
  const kept = [
    { at: nowMs, data: bundleText(game, bundle) },
    ...readBackups(game.slug, store),
  ].slice(0, BACKUPS);
  // A full disk: drop the oldest and try once more.
  for (let n = kept.length; n >= 1; n -= 1) {
    try {
      store.setItem(backupKey(game.slug), JSON.stringify(kept.slice(0, n)));
      return true;
    } catch {
      // Try with fewer.
    }
  }
  return false;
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
