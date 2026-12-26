/**
 * How a game joins the account: which localStorage keys are its game, and
 * how to tell two of its saves apart. Each game registers one of these in
 * `lib/<game>/cloudSave.ts`. Pure.
 */

import type { CloudSlug } from "./games";

/** A game's stored keys and their texts; a missing key is absent. */
export type Bundle = Record<string, string>;

export interface CloudGame {
  slug: CloudSlug;
  /** `buildOf(<GAME>_VERSION)`: a newer build's save is never taken or written over. */
  build: number;
  /**
   * The keys that make the game, as localStorage holds them. The game's own
   * anonymous account belongs here too (a leaderboard entry or a friend card
   * follows its save). Settings that belong to the device (sound, a hint
   * seen) are better left out.
   */
  keys: readonly string[];
  /**
   * The game as it would load it now (through its own load and migrations),
   * so that what loading does by itself is no change. Anything JSON can
   * hold; null when it can't be read at all. Leave out what isn't worth a
   * sync (a setting that marks itself). Default: the texts as they are.
   */
  normalize?: (bundle: Bundle) => unknown;
  /** Nothing here anyone would miss (a fresh game). Default: no keys. */
  isUntouched?: (bundle: Bundle) => boolean;
  /**
   * How far the player has got, as one number: when two devices both played,
   * the one further on is kept (the other is backed up on the device).
   * Default: none, so the one played last is kept.
   */
  progressOf?: (bundle: Bundle) => number;
  /**
   * Nothing in the game is ever lost by playing. A device missing something
   * it once shared with the account then had its save lost or damaged: the
   * two are joined (`merge`), never the account's written over.
   */
  onlyGrows?: boolean;
  /**
   * Both: the two games joined, when the game can do that without losing
   * either (finds, stickers). Null when it can't.
   */
  merge?: (mine: Bundle, theirs: Bundle) => Bundle | null;
  /** Written by a newer game than this build reads (a newer schema). */
  isNewer?: (bundle: Bundle) => boolean;
  /**
   * Keys this device keeps when the account's game doesn't have them (the
   * game's anonymous account: taking a game that never made one must not
   * throw this device's away).
   */
  keepIfMissing?: readonly string[];
  /**
   * Keys whose value on this device wins over the account's when the
   * account's game is taken (an anonymous account another game here shares:
   * swapping it would cut that game off from what it made).
   */
  keepHere?: readonly string[];
  /**
   * The least time between two writes while playing (a game that saves every
   * few seconds would write all the time). Leaving the page always writes.
   * Default 30 s.
   */
  minWriteMs?: number;
}

/** One text for the account: the keys present, in the game's order. */
export function bundleText(game: CloudGame, bundle: Bundle): string {
  const keys: Bundle = {};
  for (const key of game.keys) {
    if (typeof bundle[key] === "string") keys[key] = bundle[key];
  }
  return JSON.stringify({ v: 1, keys });
}

/** The keys in a text from `bundleText`; null if it isn't one. */
export function parseBundle(game: CloudGame, text: string): Bundle | null {
  try {
    const v = JSON.parse(text) as { v?: unknown; keys?: unknown } | null;
    if (!v || v.v !== 1 || typeof v.keys !== "object" || v.keys === null)
      return null;
    const out: Bundle = {};
    for (const key of game.keys) {
      const value = (v.keys as Record<string, unknown>)[key];
      if (typeof value === "string") out[key] = value;
    }
    return out;
  } catch {
    return null;
  }
}

const normalized = (game: CloudGame, bundle: Bundle): string | null => {
  try {
    const value = game.normalize ? game.normalize(bundle) : bundle;
    return value === null || value === undefined ? null : JSON.stringify(value);
  } catch {
    return null;
  }
};

/** A short fingerprint of a text (cyrb53): enough to tell two saves apart. */
export function fingerprint(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * The game's fingerprint as the game would load it: the same for two saves
 * that differ only in what loading does by itself.
 */
export function gameFingerprint(game: CloudGame, bundle: Bundle): string {
  return fingerprint(
    normalized(game, bundle) ?? `raw:${bundleText(game, bundle)}`
  );
}

/** The same game, as the game would load both. */
export function isSameGame(game: CloudGame, a: Bundle, b: Bundle): boolean {
  const one = normalized(game, a);
  const two = normalized(game, b);
  if (one === null || two === null)
    return bundleText(game, a) === bundleText(game, b);
  return one === two;
}

/** Can the game read it at all? */
export const isReadable = (game: CloudGame, bundle: Bundle): boolean =>
  normalized(game, bundle) !== null;

export function isUntouched(game: CloudGame, bundle: Bundle): boolean {
  try {
    return game.isUntouched
      ? game.isUntouched(bundle)
      : game.keys.every((key) => bundle[key] === undefined);
  } catch {
    return false;
  }
}

export function progressOf(game: CloudGame, bundle: Bundle): number {
  try {
    const n = game.progressOf?.(bundle) ?? 0;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}
