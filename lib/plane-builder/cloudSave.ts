/**
 * Plane Builder in the site's account: the save (`plane-builder:save`) and the
 * leaderboard's anonymous account (`plane-builder:lb-auth`), so the player's
 * board entry follows them to the next device. Ship Builder's board signs in
 * with the same account; it travels in this bundle only, so two bundles never
 * fight over it. Backups of old saves, the last rank seen and the sound and
 * ghost settings stay on the device.
 */

import { applyAdopted } from "@/lib/account/deviceSave";
import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { AUTH_STORAGE_KEY } from "@/lib/leaderboard/auth";
import { newProgress, newSeason, type Progress } from "./economy/progress";
import { RESET_BELOW, SAVE_VERSION, parseSave } from "./persist/schema";
import { PLANE_BUILDER_VERSION } from "./version";

/** Mirrors `SAVE_KEY` in persist/local.ts (which imports this file). */
export const CLOUD_SAVE_KEY = "plane-builder:save";

const versionOf = (raw: unknown): number | null => {
  if (typeof raw !== "object" || raw === null) return null;
  const { version } = raw as { version?: unknown };
  return Number.isInteger(version) ? (version as number) : null;
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * The progress as `loadProgress` would load it: none is a fresh game, a save
 * from before the 1.2 rebalance starts fresh, and null is a save it can't
 * read at all.
 */
function progressIn(bundle: Bundle): Progress | null {
  const text = bundle[CLOUD_SAVE_KEY];
  if (text === undefined) return newProgress();
  const raw = parseJson(text);
  const version = versionOf(raw);
  if (version !== null && version < RESET_BELOW) return newProgress();
  return raw === undefined ? null : parseSave(raw);
}

/** Nothing played: the season number alone comes from reading the board. */
const isFresh = (progress: Progress): boolean =>
  JSON.stringify({ ...progress, season: newSeason() }) ===
  JSON.stringify(newProgress());

export const PLANE_BUILDER_CLOUD: CloudGame = {
  slug: "plane-builder",
  build: buildOf(PLANE_BUILDER_VERSION),
  keys: [CLOUD_SAVE_KEY, AUTH_STORAGE_KEY],
  // Ship Builder's board uses it too: taking a save never swaps or throws
  // away the one this device has (it travels only to a device with none).
  keepIfMissing: [AUTH_STORAGE_KEY],
  keepHere: [AUTH_STORAGE_KEY],
  // The progress alone: the anonymous account rides along but is never a
  // change, nor progress.
  normalize: progressIn,
  isUntouched(bundle) {
    const progress = progressIn(bundle);
    return progress !== null && isFresh(progress);
  },
  // Prestiges first (a prestige resets the worlds), then every metre flown.
  progressOf(bundle) {
    const progress = progressIn(bundle);
    if (!progress) return 0;
    const distance = Math.min(Math.floor(progress.lifetimeDistance), 1e12 - 1);
    return progress.prestige.level * 1e12 + distance;
  },
  isNewer(bundle) {
    const text = bundle[CLOUD_SAVE_KEY];
    const version = text === undefined ? null : versionOf(parseJson(text));
    return version !== null && version > SAVE_VERSION;
  },
};

let hasApplied = false;

/**
 * Writes a game just taken from the account before anything reads the save
 * or the board's account: the page it replaced may have saved as it went.
 * Once a page: later reads find the keys already written.
 */
export function applyPlaneBuilderAdopted(): void {
  if (hasApplied) return;
  hasApplied = true;
  applyAdopted(PLANE_BUILDER_CLOUD);
}

/** Test hook: the next read applies a pending game again. */
export function resetPlaneBuilderAdoptedForTests(): void {
  hasApplied = false;
}
