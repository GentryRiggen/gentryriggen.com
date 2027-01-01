/**
 * How big a town is: whatever is done in its valley brings folk, and folk make
 * it a hamlet, a village, a town. It only grows, and is worked out from the
 * save, so nothing about its size is stored.
 */
import { DARES, dropsFor } from "./dares";
import { goalsIn, type Progress } from "./progress";
import type { Rank, TownHad, ValleyId } from "./types";
import { VALLEYS } from "./valleys";

/** How many move in for each. */
export const FOLK = { goal: 8, wish: 6, find: 4, held: 2, drop: 1 } as const;
/** More floods held than this bring nobody new. */
export const MOST_HELD = 5;

export const RANK_NAMES: readonly string[] = [
  "Empty",
  "Hamlet",
  "Village",
  "Town",
  "Grand town",
  "Full house",
];

export const NOTHING_HAD: TownHad = {
  goals: [],
  wishes: [],
  finds: 0,
  drops: 0,
  held: 0,
};

/** So many live there. */
export const folkOf = (had: TownHad): number =>
  had.goals.length * FOLK.goal +
  had.wishes.length * FOLK.wish +
  had.finds * FOLK.find +
  had.drops * FOLK.drop +
  Math.min(MOST_HELD, had.held) * FOLK.held;

/** 5 places, 6 wishes, 3 finds and 18 drops: everybody there is. Floods held
 * before 2.0 go on counting, on top of that. */
export const ALL_FOLK = 106;
/** So many make it each rank. */
export const RANK_AT: readonly number[] = [0, 8, 30, 60, 90, ALL_FOLK];

export function rankOf(folk: number): Rank {
  let rank = 0;
  while (rank < 5 && folk >= RANK_AT[rank + 1]) rank++;
  return rank as Rank;
}

/** 0 to 1: how far it is from this rank to the next; 1 at the last. */
export function toNext(folk: number): number {
  const rank = rankOf(folk);
  if (rank === 5) return 1;
  return (folk - RANK_AT[rank]) / (RANK_AT[rank + 1] - RANK_AT[rank]);
}

/** What the save says has been done for this town. */
export function townHad(p: Progress, id: ValleyId): TownHad {
  const { goals, finds } = VALLEYS[id];
  return {
    goals: goalsIn(p, id).filter((g) => goals.some((one) => one.id === g)),
    wishes: p.wishes.filter((w) => w.startsWith(`${id}-`)),
    finds: finds.filter((f) => p.finds.includes(f.id)).length,
    drops: DARES[id].reduce((n, dare) => {
      const swipes = p.dares[dare.id];
      return n + (swipes === undefined ? 0 : dropsFor(dare, swipes));
    }, 0),
    held: p.held[id] ?? 0,
  };
}
