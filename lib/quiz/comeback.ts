// A question that comes back on a later day, and goes better: what a child
// couldn't do then and can now. Said by the function and drawn by the page, so
// it knows nothing of either.

/**
 * got: it had got away. alone: they had needed help with it. still: they knew
 * it before, and it has stayed with them.
 */
export type Comeback = "got" | "alone" | "still";

type Went = "knew" | "learned" | "not_yet" | "needs_parent";

export interface LastTime {
  result: Went;
  /** When. */
  at: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Known again sooner than this says nothing about what stays. */
const STAYS_MS = 5 * DAY_MS;

/** Every way Dunno says it. Never when it went no better: then he says nothing. */
export const COMEBACKS: Record<Comeback, string> = {
  got: "Last time, this one got away. Now you've got it!",
  alone: "Last time, we did this one together. Now you did it by yourself!",
  still: "You knew this one before, and you still know it. It stuck!",
};

/** The harder one at the end of a round, that they wanted and got. */
export const TRICKY_GOT = "That was a tricky one, and you got it!";

export function comebackOf(
  last: LastTime | null | undefined,
  result: Went,
  now: number
): Comeback | null {
  if (!last || result === "not_yet" || result === "needs_parent") return null;
  if (last.result === "not_yet") return "got";
  if (result !== "knew") return null;
  if (last.result === "learned") return "alone";
  return last.result === "knew" && now - last.at >= STAYS_MS ? "still" : null;
}
