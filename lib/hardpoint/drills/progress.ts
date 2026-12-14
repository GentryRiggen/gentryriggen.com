/**
 * How far you are through the Proving Grounds (0.16.0), as the save keeps
 * it. Pure.
 */

import { FACTION_IDS } from "../battle/factions";
import type { Career } from "../ranked/career";
import { DRILL_COUNT } from "./drills";

export interface DrillProgress {
  /**
   * Drills won, in order: the next one to play is at this index.
   * `DRILL_COUNT` once Graduation is won.
   */
  cleared: number;
  /** Training skipped (from the drill screen, or for a ranked veteran). */
  skipped: boolean;
}

export const NO_DRILLS: DrillProgress = { cleared: 0, skipped: false };

/** Graduation won. */
export function isGraduated(progress: DrillProgress): boolean {
  return progress.cleared >= DRILL_COUNT;
}

/** Nothing left to train: graduated, or skipped. */
export function isTrainingOver(progress: DrillProgress): boolean {
  return progress.skipped || isGraduated(progress);
}

/** The drill to play next (the last one, once graduated). */
export function nextDrill(progress: DrillProgress): number {
  return Math.min(progress.cleared, DRILL_COUNT - 1);
}

/** Drill `index` was won: the next one opens (replaying one changes nothing). */
export function withDrillWon(
  progress: DrillProgress,
  index: number
): DrillProgress {
  const cleared = Math.min(DRILL_COUNT, Math.max(progress.cleared, index + 1));
  return { ...progress, cleared };
}

/** Has this career ever played a ranked battle (or ranked up)? */
export function hasRankedHistory(career: Career): boolean {
  return FACTION_IDS.some((f) => {
    const ladder = career.ladders[f];
    return (
      ladder.rank > 0 ||
      ladder.bestRank > 0 ||
      ladder.stars > 0 ||
      ladder.record.won + ladder.record.lost > 0
    );
  });
}

/**
 * The training a save from before the Proving Grounds gets: a player
 * with any ranked history skips it, anyone else starts at drill 1.
 */
export function legacyDrills(career: Career): DrillProgress {
  return hasRankedHistory(career) ? { cleared: 0, skipped: true } : NO_DRILLS;
}
