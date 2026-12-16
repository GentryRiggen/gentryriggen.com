import type { ShipSpec } from "../ships/types";
import { sampleTrack, type SimTrack } from "../sim/track";
import { DOLLAR_PEOPLE, safeCountAt, type DollarPeoplePlan } from "./people";

/**
 * The $1 Yacht's "Money lost" counter (her R6): she cost one dollar, so one
 * dollar is all there is to lose. It goes up with the water aboard, holds at
 * 99 cents until the last of her goes under, and is exactly $1.00 from
 * then on. Pure, from her run: a scrub or a replay counts the same.
 */

/** The water aboard when she is brim full, t (her rooms' room: every one of
 *  her sinkings ends within a tonne or two of it; used until the run knows
 *  its own). */
export const FULL_OF_LAKE_T = 166;

/** Seconds (shown) the big finish stays up after the last cent goes. */
export const FINISH_S = 6;

/** Is the counter hers to show? Only in her own story: a guest in her lake
 *  cost a great deal more, and so did the ships in other stories. */
export function countsMoney(
  ship: Pick<ShipSpec, "id" | "story" | "cause">
): boolean {
  return (
    ship.id === "winterhaven" &&
    (ship.story ?? ship.id) === "winterhaven" &&
    ship.cause === "leaky"
  );
}

/** Cents lost at shown time `t`: 0 to 99 while she floats, 100 once she is
 *  under. */
export function centsLost(track: SimTrack | null, t: number): number {
  if (!track || track.frames.length === 0 || t <= 0) return 0;
  const { sankAtT } = track;
  if (sankAtT !== null && t >= sankAtT) return 100;
  const aboard = sampleTrack(track, t).waterAboardT;
  const full =
    sankAtT === null
      ? FULL_OF_LAKE_T
      : Math.max(1, sampleTrack(track, sankAtT).waterAboardT);
  return Math.min(99, Math.max(0, Math.floor((aboard / full) * 100)));
}

/** "$0.42". */
export function dollarsText(cents: number): string {
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

/** How the deal is going, by the cents lost. */
export function dealWords(cents: number): string {
  if (cents >= 100) return "All of it!";
  if (cents >= 80) return "Nearly all lake";
  if (cents >= 45) return "Mostly lake";
  if (cents >= 20) return "Very soggy";
  if (cents >= 8) return "Rather soggy";
  if (cents >= 2) return "A bit damp";
  return "What a deal!";
}

/** The people, beside the money: how many are safe in the little boat, and
 *  in words. Nobody in the water is ever counted safe. */
export interface PeopleSafe {
  /** 0 to 5; 5 when nobody ever has to jump. */
  safe: number;
  words: string;
}

export function peopleSafe(
  plan: DollarPeoplePlan | null,
  t: number,
  /** The run is worked out to its end (until then, nobody can say). */
  done: boolean
): PeopleSafe {
  if (!plan)
    return done
      ? { safe: DOLLAR_PEOPLE, words: "5 of 5 safe" }
      : { safe: 0, words: "5 aboard" };
  if (t < plan.firstJumpT) return { safe: 0, words: "5 aboard" };
  const safe = safeCountAt(plan, t);
  return { safe, words: `${safe} of ${DOLLAR_PEOPLE} safe` };
}

/** Is the big finish up: just after she goes under. */
export function isBigFinish(track: SimTrack | null, t: number): boolean {
  const at = track?.sankAtT ?? null;
  return at !== null && t >= at && t < at + FINISH_S;
}
