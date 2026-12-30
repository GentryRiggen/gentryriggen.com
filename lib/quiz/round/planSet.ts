import type { Item } from "./machine";
import type { Seen } from "./plan";

/** As many as any round. */
const SET_ROUND = 5;

interface Known {
  isDue: boolean;
  /** Smaller goes first. */
  since: number;
  /** When it was asked last. */
  at: number;
  wording: 0 | 1;
  /** Knew it outright, the last time. */
  isKnown: boolean;
}

function knownOf(seen: readonly Seen[], now: number): Map<string, Known> {
  const known = new Map<string, Known>();
  for (const { questionId, dueAt, at, wording, result } of seen) {
    if ((known.get(questionId)?.at ?? -Infinity) > at) continue;
    const isDue = dueAt <= now;
    known.set(questionId, {
      isDue,
      since: isDue ? dueAt : at,
      wording: wording === 0 ? 1 : 0,
      isKnown: result === "knew",
      at,
    });
  }
  return known;
}

/**
 * How many of a set's questions are new to this child, or due again. `again`:
 * when a grown-up gave it again, and then what they did before that is left
 * too. planSet needn't know: what was asked longest ago comes first there.
 */
export function leftOf(
  ids: readonly string[],
  seen: readonly Seen[],
  now: number,
  again = -Infinity
): number {
  const known = knownOf(seen, now);
  return ids.filter((id) => {
    const one = known.get(id);
    return !one || one.isDue || one.at <= again;
  }).length;
}

/**
 * A round of a grown-up's set: what is due, then what is new, in the order it
 * was written, then the ones longest ago. Those come too soon to tell
 * whether what they missed has stuck, so "learned" is the most it can be.
 */
export function planSet(
  ids: readonly string[],
  seen: readonly Seen[],
  now: number
): Item[] {
  const known = knownOf(seen, now);
  const tier = (id: string) => {
    const one = known.get(id);
    return one ? (one.isDue ? 0 : 2) : 1;
  };
  return ids
    .slice()
    .sort(
      (a, b) =>
        tier(a) - tier(b) ||
        (known.get(a)?.since ?? 0) - (known.get(b)?.since ?? 0)
    )
    .slice(0, SET_ROUND)
    .map((questionId) => ({
      questionId,
      wording: known.get(questionId)?.wording ?? 0,
      stage: { at: "ask", tries: 0 },
      unclear: 0,
      failures: 0,
      listen: false,
      isRedo: tier(questionId) === 2 && !known.get(questionId)?.isKnown,
    }));
}
