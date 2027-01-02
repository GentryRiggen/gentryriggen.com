/**
 * Tattletale in the site's account (lib/account): the one save key, read
 * through the game's own load (`parseSave`), so a new save version needs no
 * change here. Two devices that both played are joined the way two tabs are
 * (`join`). Pure.
 *
 * What is the game: the nights and the marks in each house, the rounds played,
 * the stars in the album (its photos stay on the device), and what Gran knows about you there. Her notebook is half of the fun, so she must know you on
 * the other iPad too. Two of her can't be added up (what she remembers fades
 * round by round), so a join keeps the one who has played more rounds with you:
 * one round on a new iPad must not make her forget a hundred.
 *
 * What is the device's, and stays: sound, captions, playing on silent, and
 * which hints it has shown (`tattletale:ui:*`). One iPad is loud and another
 * isn't, and the next child on this one hasn't been told how to play by the
 * last one's account. The set-aside copy of a broken save stays too.
 */
import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { HOUSE_IDS } from "./house";
import { isNewerSave, join, parseSave, type Save, SAVE_KEY } from "./save";
import { marksWon } from "./score";
import { TATTLETALE_VERSION } from "./version";

/** The save as the game would load it; null when unreadable. */
const saveIn = (bundle: Bundle): Save | null =>
  parseSave(bundle[SAVE_KEY] ?? null);

const isNewer = (bundle: Bundle): boolean =>
  isNewerSave(bundle[SAVE_KEY] ?? null);

/** Marks, nights and the album's stars only ever grow. */
function progressOf(bundle: Bundle): number {
  const save = saveIn(bundle);
  return save
    ? Object.values(save.houses).reduce(
        (n, { reached }) => n + reached - 1,
        marksWon(save) + Object.values(save.stars).reduce((n, s) => n + s, 0)
      )
    : 0;
}

/** Every mark won on either is kept, and the Gran who knows you best. */
function merge(mine: Bundle, theirs: Bundle): Bundle | null {
  if (isNewer(mine) || isNewer(theirs)) return null;
  const here = saveIn(mine);
  const there = saveIn(theirs);
  if (!here || !there) return null;
  const joined = join(here, there);
  for (const id of HOUSE_IDS) {
    const [a, b] = [here.houses[id], there.houses[id]];
    const wiser = b.rounds > a.rounds ? b.memory : a.memory;
    joined.houses[id].memory = {
      ...wiser,
      knowsSecret: a.memory.knowsSecret || b.memory.knowsSecret,
    };
  }
  return { [SAVE_KEY]: JSON.stringify(joined) };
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
