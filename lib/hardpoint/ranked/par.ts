/**
 * Par (0.19.0): how heavy a ranked opponent's deck is. Each rank has a par
 * Clearance, C1 at Recruit to C10 at Warlord (../deck/tiers.ts), and the
 * opponent's deck is trimmed to it, so the low ranks stay gentle. Players
 * had Clearance of their own until 0.60.0; now their decks have no such
 * limit, and nothing on screen mentions it. A shared duel deck still says a
 * Clearance, at most par + 2 (firestore.rules checks it). Pure.
 */

import { MAX_CLEARANCE, MIN_CLEARANCE } from "../deck/tiers";
import { clampRank } from "./ranks";

/** How far past par a shared deck may be. */
const PAR_EDGE = 2;

/** A rank's par Clearance: Recruit C1, one more each rank, Warlord C10. */
export function parAt(rank: number): number {
  return Math.min(MAX_CLEARANCE, MIN_CLEARANCE + clampRank(rank));
}

/** The highest Clearance a deck shared at `rank` may say. */
export function edgeAt(rank: number): number {
  return Math.min(MAX_CLEARANCE, parAt(rank) + PAR_EDGE);
}
