/** Hold it!: what the town offers after a flood, and what each of it does. */
import { N } from "./grid";
import { underOf } from "./sim";
import { BOON_IDS, STUFF, type BoonId, type Field, type Hold } from "./types";

/** How often each can be had; more would do nothing. */
const MOST: Record<BoonId, number> = {
  cart: Infinity,
  masons: 1,
  sandbags: 2,
  clay: 1,
  pumps: 2,
  spade: 1,
};
/** Of the first earth: a cartload, and what the big spade opens up. */
export const CART = 0.45;
export const OPENS_UP = 0.5;
/** How hard clay is. Loose earth is 0.12, stone 0.95. */
const CLAY_HARD = 0.5;

const countOf = (hold: Hold, id: BoonId): number =>
  hold.boons.filter((b) => b === id).length;
export const hasBoon = (hold: Hold, id: BoonId): boolean =>
  hold.boons.includes(id);

/** Three different ones, at least one of them not in the offer before. */
export function offerOf(
  hold: Hold,
  before: readonly BoonId[],
  dice: () => number
): BoonId[] {
  const left = BOON_IDS.filter((id) => countOf(hold, id) < MOST[id]);
  const roll = new Map(left.map((id) => [id, dice()]));
  // What was turned down last time comes back later, if at all.
  const rank = (id: BoonId) =>
    (roll.get(id) as number) + (before.includes(id) ? 0.6 : 0);
  return left.sort((a, b) => rank(a) - rank(b)).slice(0, 3);
}

/** Water round a house up to here is nothing to worry about. */
export const dryUpTo = (hold: Hold): number =>
  0.35 + 0.2 * countOf(hold, "sandbags");
/** Seconds of more than that until the town counts as wet. */
export const wetAfter = (hold: Hold): number =>
  1 + 2.5 * countOf(hold, "pumps");

/** Clay: what is piled already, and all that will be. */
export function layClay(field: Field): void {
  underOf(field).heapHard = CLAY_HARD;
  for (let i = 0; i < N * N; i++)
    if (field.stuff[i] === STUFF.heap) field.hard[i] = CLAY_HARD;
}
