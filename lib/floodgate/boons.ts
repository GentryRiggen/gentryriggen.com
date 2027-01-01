/** What comes with whoever moves in, and what each of it does (flood years). */
import { N } from "./grid";
import { underOf } from "./sim";
import { BOON_IDS, STUFF, type BoonId, type Field } from "./types";

/** How often each can be had; more would do nothing. */
const MOST: Record<BoonId, number> = {
  cart: Infinity,
  masons: 1,
  sandbags: 2,
  clay: 1,
  pumps: 2,
  spade: 1,
};
/** How hard clay is. Loose earth is 0.12, stone 0.95. */
const CLAY_HARD = 0.5;

type Boons = readonly BoonId[];
export const countOf = (boons: Boons, id: BoonId): number =>
  boons.filter((b) => b === id).length;
export const hasBoon = (boons: Boons, id: BoonId): boolean =>
  boons.includes(id);

/** Three different ones, at least one of them not in the offer before. */
export function offerOf(
  boons: Boons,
  before: Boons,
  dice: () => number
): BoonId[] {
  const left = BOON_IDS.filter((id) => countOf(boons, id) < MOST[id]);
  const roll = new Map(left.map((id) => [id, dice()]));
  // What was turned down last time comes back later, if at all.
  const rank = (id: BoonId) =>
    (roll.get(id) as number) + (before.includes(id) ? 0.6 : 0);
  return left.sort((a, b) => rank(a) - rank(b)).slice(0, 3);
}

/** Water round a house up to here is nothing to worry about. */
export const dryUpTo = (boons: Boons): number =>
  0.22 + 0.16 * countOf(boons, "sandbags");
/** Seconds of more than that until it is in the house. */
export const wetAfter = (boons: Boons): number =>
  0.8 + 2 * countOf(boons, "pumps");

/** Clay: what is piled already, and all that will be. */
export function layClay(field: Field): void {
  underOf(field).heapHard = CLAY_HARD;
  for (let i = 0; i < N * N; i++)
    if (field.stuff[i] === STUFF.heap) field.hard[i] = CLAY_HARD;
}
