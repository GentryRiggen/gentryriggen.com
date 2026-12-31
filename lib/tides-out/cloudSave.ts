/**
 * Tide's Out in the site's account (lib/account): the one save key, read
 * through the game's own load. Two devices that both played are joined the
 * way two tabs are (`joinProgress`), so a flag won on either stays won. Pure.
 */
import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { countPieces } from "./far/pieces";
import { joinProgress, newProgress, starsOf, type Progress } from "./progress";
import { isNewerSave, parseSave, SAVE_KEY, saveText } from "./save";
import { doneOf } from "./titanic/mending";
import { TIDES_OUT_VERSION } from "./version";

/** The save as the game would load it; null when unreadable. */
function progressIn(bundle: Bundle): Progress | null {
  const text = bundle[SAVE_KEY];
  return text === undefined ? newProgress() : parseSave(text);
}

/** Secrets, flags, somersaults, rivets and pieces, and the stars and pearls
 *  from before 4.0: it only grows. */
function progressOf(bundle: Bundle): number {
  const p = progressIn(bundle);
  return p
    ? starsOf(p) +
        p.earned +
        p.secrets.length +
        p.flips +
        doneOf(p.titanic) +
        landsOf(p.lands) +
        countPieces(p.pieces)
    : 0;
}

/** Flags, stopwatches and golden gnomes. */
const landsOf = (lands: Progress["lands"]) =>
  Object.values(lands).reduce(
    (n, g) => n + 1 + Number(g.quick) + Number(g.gnome),
    0
  );

const isNewer = (bundle: Bundle): boolean =>
  isNewerSave(bundle[SAVE_KEY] ?? "");

/** This device's look and sea are kept; all that counts is the same either way. */
function merge(mine: Bundle, theirs: Bundle): Bundle | null {
  if (isNewer(mine) || isNewer(theirs)) return null;
  const here = progressIn(mine);
  const there = progressIn(theirs);
  if (!here || !there) return null;
  // Read back once, so lists and keys are in one order whoever came first.
  const joined = parseSave(saveText(joinProgress(here, there)));
  return joined && { [SAVE_KEY]: saveText(joined) };
}

export const TIDES_OUT_CLOUD: CloudGame = {
  slug: "tides-out",
  build: buildOf(TIDES_OUT_VERSION),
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
