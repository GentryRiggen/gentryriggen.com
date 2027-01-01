/**
 * Tattletale in the site's account (lib/account): the one save key, read
 * through the game's own load (`parseSave`), so a new save version needs no
 * change here. Two devices that both played are joined the way two tabs are
 * (`join`). Pure.
 *
 * What is the game: the nights, the marks, the rounds played, and what Gran
 * knows about you. Her notebook is half of the fun, so she must know you on
 * the other iPad too. Two of her can't be added up (what she remembers fades
 * round by round), so a join keeps the one you are playing against here.
 *
 * What is the device's, and stays: sound, captions, playing on silent, and
 * which hints it has shown (`tattletale:ui:*`). One iPad is loud and another
 * isn't, and the next child on this one hasn't been told how to play by the
 * last one's account. The set-aside copy of a broken save stays too.
 */
import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { join, newSave, parseSave, type Save, SAVE_KEY } from "./save";
import { marksWon } from "./score";
import { TATTLETALE_VERSION } from "./version";

/** The save as the game would load it; null when unreadable. */
const saveIn = (bundle: Bundle): Save | null =>
  parseSave(bundle[SAVE_KEY] ?? null);

/** Written by a later save version than this build makes. */
function isNewer(bundle: Bundle): boolean {
  try {
    const o = JSON.parse(bundle[SAVE_KEY] ?? "null") as { v?: unknown } | null;
    return Number(o?.v) > newSave().v;
  } catch {
    return false;
  }
}

/** Marks and nights only ever grow. */
function progressOf(bundle: Bundle): number {
  const save = saveIn(bundle);
  return save ? marksWon(save) + save.reached - 1 : 0;
}

/** Every mark won on either is kept. */
function merge(mine: Bundle, theirs: Bundle): Bundle | null {
  if (isNewer(mine) || isNewer(theirs)) return null;
  const here = saveIn(mine);
  const there = saveIn(theirs);
  return here && there && { [SAVE_KEY]: JSON.stringify(join(here, there)) };
}

export const TATTLETALE_CLOUD: CloudGame = {
  slug: "tattletale",
  build: buildOf(TATTLETALE_VERSION),
  keys: [SAVE_KEY],
  normalize: saveIn,
  // A lost round is still something: Gran learned from it. And an unreadable
  // save is not an empty one.
  isUntouched: (bundle) =>
    saveIn(bundle)?.rounds === 0 && progressOf(bundle) === 0,
  progressOf,
  onlyGrows: true,
  merge,
  isNewer,
};
