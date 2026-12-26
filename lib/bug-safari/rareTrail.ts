/**
 * Rare colour trails: once a bug's three secrets are known, its rare colour
 * can be gone looking for, and turns up for sure after a few ordinary ones.
 * Counted for this visit only, by real catches (coming and going doesn't
 * count), so there is nothing to save. Pure.
 */
import { MAX_STARS, starsOf, type Progress } from "./progress";
import { RARE_CHANCE, RARE_IDS, type RareId } from "./rare";

/** After this many ordinary ones, the next is the rare one. */
export const SURE_AFTER = 3;

export const isReady = (p: Progress, id: RareId): boolean =>
  starsOf(p, id) >= MAX_STARS;

/** Ready, and never met: worth going to look for. */
export const waitingRares = (p: Progress): RareId[] =>
  RARE_IDS.filter((id) => isReady(p, id) && !p.rare[id]);

/** How likely the next one is the rare one, after `misses` ordinary ones. */
export function rareChance(misses: number, isOnTrail: boolean): number {
  if (misses >= SURE_AFTER) return 1;
  return isOnTrail ? RARE_CHANCE * 1.5 : RARE_CHANCE;
}
