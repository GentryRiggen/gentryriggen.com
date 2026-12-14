/**
 * Par and the one rule (0.19.0; design section 4, "How rank gates the
 * tree"). Each rank has a par Clearance, C1 at Recruit to C10 at Warlord,
 * and a ranked opponent carries par. You may buy Clearance up to par + 2
 * of your best-ever rank on that faction's ladder, and field up to par + 2
 * of your current rank: the Clearance you field is the lower of what you
 * own and that. The edge is plain to see ("You C6 · Them C4") and gone at
 * Warlord. Pure.
 */

import { MAX_CLEARANCE, MIN_CLEARANCE } from "../deck/tiers";
import { type RankedState, clampRank } from "./ranks";

/** How far past par grind can take you. */
export const PAR_EDGE = 2;

/** A rank's par Clearance: Recruit C1, one more each rank, Warlord C10. */
export function parAt(rank: number): number {
  return Math.min(MAX_CLEARANCE, MIN_CLEARANCE + clampRank(rank));
}

/** The highest Clearance par + 2 reaches from `rank`. */
export function edgeAt(rank: number): number {
  return Math.min(MAX_CLEARANCE, parAt(rank) + PAR_EDGE);
}

/** The highest Clearance you may buy on this ladder (best-ever rank). */
export function buyableClearance(ladder: RankedState): number {
  return edgeAt(ladder.bestRank);
}

/** The highest Clearance your current rank lets you field. */
export function fieldableClearance(ladder: RankedState): number {
  return edgeAt(ladder.rank);
}

/** The Clearance you field: what you own, held to par + 2 of your rank. */
export function fieldedClearance(owned: number, ladder: RankedState): number {
  return Math.max(MIN_CLEARANCE, Math.min(owned, fieldableClearance(ladder)));
}

/** The lowest rank whose par + 2 reaches `clearance` (Recruit for C1–C3). */
export function rankToBuy(clearance: number): number {
  return clampRank(clearance - MIN_CLEARANCE - PAR_EDGE);
}
