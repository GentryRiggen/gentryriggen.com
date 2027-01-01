/** How far somebody is in a valley, in the few numbers the screens show. */
import { DARES, dropsFor } from "@/lib/floodgate/dares";
import { goalsIn, type Progress } from "@/lib/floodgate/progress";
import { folkOf, townHad } from "@/lib/floodgate/town";
import type { Dare, Drops, ValleyId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";

/** 0: not done yet. */
export function dropsOf(p: Progress, dare: Dare): Drops | 0 {
  const swipes = p.dares[dare.id];
  return swipes === undefined ? 0 : dropsFor(dare, swipes);
}

export function standingIn(p: Progress, id: ValleyId) {
  const { goals, finds } = VALLEYS[id];
  const awake = goalsIn(p, id);
  return {
    awake: goals.filter((g) => awake.includes(g.id)).length,
    places: goals.length,
    found: finds.filter((f) => p.finds.includes(f.id)).length,
    buried: finds.length,
    drops: DARES[id].reduce((n, dare) => n + dropsOf(p, dare), 0),
    allDrops: DARES[id].length * 3,
    held: p.held[id] ?? 0,
    folk: folkOf(townHad(p, id)),
  };
}
