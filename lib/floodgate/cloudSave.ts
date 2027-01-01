/**
 * Floodgate in the site's account (lib/account): the one save key, read
 * through the game's own load. Two devices that both played are joined the
 * way two tabs are (`joinProgress`). The dug land stays on its device. Pure.
 */
import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { goalsIn, joinProgress, newProgress, type Progress } from "./progress";
import { isNewerSave, parseSave, SAVE_KEY, saveText } from "./save";
import { VALLEY_IDS } from "./types";
import { FLOODGATE_VERSION } from "./version";

/** The save as the game would load it; null when unreadable. */
function progressIn(bundle: Bundle): Progress | null {
  const text = bundle[SAVE_KEY];
  return text === undefined ? newProgress() : parseSave(text);
}

/** Goals, finds, floods held, dares, wishes and finished towns: it only grows. */
function progressOf(bundle: Bundle): number {
  const p = progressIn(bundle);
  if (!p) return 0;
  return VALLEY_IDS.reduce(
    (n, id) => n + goalsIn(p, id).length + (p.held[id] ?? 0),
    p.finds.length +
      Object.keys(p.dares).length +
      p.wishes.length +
      Object.values(p.towns).reduce((sum, town) => sum + 2 + town.drops, 0)
  );
}

const isNewer = (bundle: Bundle): boolean =>
  isNewerSave(bundle[SAVE_KEY] ?? "");

/** This device's valley is opened first; all that counts is the same either way. */
function merge(mine: Bundle, theirs: Bundle): Bundle | null {
  if (isNewer(mine) || isNewer(theirs)) return null;
  const here = progressIn(mine);
  const there = progressIn(theirs);
  return here && there && { [SAVE_KEY]: saveText(joinProgress(here, there)) };
}

export const FLOODGATE_CLOUD: CloudGame = {
  slug: "floodgate",
  build: buildOf(FLOODGATE_VERSION),
  keys: [SAVE_KEY],
  normalize: progressIn,
  // An unreadable save is not an empty one.
  isUntouched: (bundle) =>
    progressIn(bundle) !== null && progressOf(bundle) === 0,
  progressOf,
  onlyGrows: true,
  merge,
  isNewer,
};
