/**
 * How far you are through training, as the save keeps it (0.18.0; lessons,
 * stages and salvage since 0.49.0). Pure.
 *
 * A lesson is up to three fights against the same commander: the problem,
 * the same fight again with a card off the wreckage, and the twist. The
 * salvage is offered whatever the problem's result; winning the problem
 * skips the rematch, and losing a rematch opens the wreckage again. After
 * the last lesson's twist you switch sides for one fight (0.50.0).
 */

import { FACTION_IDS } from "../battle/factions";
import type { CardId } from "../battle/types";
import type { Career } from "../ranked/career";
import { DRILL_COUNT, LESSON_COUNT } from "./drills";

/** The fights of a lesson, in order. */
const LESSON_STAGES = ["problem", "rematch", "twist"] as const;
/**
 * The fights a lesson may have. Only the last lesson has the fourth: you
 * fly its commander's own deck against them (0.50.0, `SWITCHED`).
 */
export const STAGES = [...LESSON_STAGES, "switch"] as const;
export type LessonStage = (typeof STAGES)[number];

/** Lesson `index`'s fights, in order. */
export function stagesOf(index: number): readonly LessonStage[] {
  return index === LESSON_COUNT - 1 ? STAGES : LESSON_STAGES;
}

/** Is winning this the end of lesson `index`? */
export function isLastStage(index: number, stage: LessonStage): boolean {
  const stages = stagesOf(index);
  return stage === stages[stages.length - 1];
}

export function isLessonStage(v: unknown): v is LessonStage {
  return (STAGES as readonly unknown[]).includes(v);
}

export interface DrillProgress {
  /**
   * Lessons finished, in order: the next one is at this index.
   * `LESSON_COUNT`: only Graduation is left. `DRILL_COUNT`: graduated.
   */
  cleared: number;
  /** Training skipped (from the training screen, or for a veteran). */
  skipped: boolean;
  /** The fight of the lesson you play next ("problem" at Graduation). */
  stage: LessonStage;
  /** The wreckage lies open: a card is picked before the next fight. */
  isPicking: boolean;
  /**
   * What you pulled out of each lesson's wreckage, oldest first. The last
   * of a lesson is the one it added two copies of; one you swapped out
   * stays in your deck too (`trainingDeck`).
   */
  salvage: readonly (readonly CardId[])[];
  /** Losses in a row at the fight you play next: their Walker wears down. */
  losses: number;
}

export const NO_DRILLS: DrillProgress = {
  cleared: 0,
  skipped: false,
  stage: "problem",
  isPicking: false,
  salvage: [],
  losses: 0,
};

/** Training behind a veteran, or anyone who skipped it. */
export const SKIPPED_DRILLS: DrillProgress = { ...NO_DRILLS, skipped: true };

/** Graduation won. */
export function isGraduated(progress: DrillProgress): boolean {
  return progress.cleared >= DRILL_COUNT;
}

/** Nothing left to train: graduated, or skipped. */
export function isTrainingOver(progress: DrillProgress): boolean {
  return progress.skipped || isGraduated(progress);
}

/** The lesson to play next (Graduation, once graduated). */
export function nextDrill(progress: DrillProgress): number {
  return Math.min(progress.cleared, DRILL_COUNT - 1);
}

/** The next lesson's first fight. */
function onwards(progress: DrillProgress): DrillProgress {
  return {
    ...progress,
    cleared: Math.min(DRILL_COUNT, progress.cleared + 1),
    stage: "problem",
    isPicking: false,
    losses: 0,
  };
}

/**
 * The fight you were on is over. Fighting any other (an old one, through
 * the test hooks) changes nothing.
 */
export function afterFight(
  progress: DrillProgress,
  index: number,
  stage: LessonStage,
  isWin: boolean
): DrillProgress {
  if (index !== progress.cleared || stage !== progress.stage) return progress;
  if (progress.isPicking) return progress;
  if (index >= LESSON_COUNT) {
    return isWin
      ? onwards(progress)
      : { ...progress, losses: progress.losses + 1 };
  }
  switch (stage) {
    case "problem":
      return {
        ...progress,
        stage: isWin ? "twist" : "rematch",
        isPicking: true,
        losses: 0,
      };
    case "rematch":
      return isWin
        ? { ...progress, stage: "twist", losses: 0 }
        : { ...progress, isPicking: true, losses: progress.losses + 1 };
    case "twist":
    case "switch": {
      if (!isWin) return { ...progress, losses: progress.losses + 1 };
      const stages = stagesOf(index);
      const next = stages[stages.indexOf(stage) + 1];
      return next ? { ...progress, stage: next, losses: 0 } : onwards(progress);
    }
  }
}

/** What lesson `index` has pulled out of its wreckage so far. */
export function salvagedIn(
  progress: DrillProgress,
  index: number
): readonly CardId[] {
  return progress.salvage[index] ?? [];
}

/**
 * Bolts `card` on out of the lesson's wreckage. Picking the one you have
 * on already just closes the wreckage.
 */
export function withSalvage(
  progress: DrillProgress,
  card: CardId
): DrillProgress {
  if (!progress.isPicking) return progress;
  const at = progress.cleared;
  const salvage = Array.from(
    { length: Math.max(at + 1, progress.salvage.length) },
    (_, i) =>
      i === at
        ? [...salvagedIn(progress, i).filter((id) => id !== card), card]
        : salvagedIn(progress, i)
  );
  return { ...progress, salvage, isPicking: false };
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
 * The training a save from before there was any gets: a player with any
 * ranked history skips it, anyone else starts at the first lesson.
 */
export function legacyDrills(career: Career): DrillProgress {
  return hasRankedHistory(career) ? SKIPPED_DRILLS : NO_DRILLS;
}

/** How many of the old scripted drills (0.16 to 0.48) there were. */
const OLD_DRILL_COUNT = 6;

/**
 * The scripted drills' progress, carried into the lessons (schema 20): a
 * graduate stays one, a player with only Graduation to go goes to the new
 * one, and anyone in the middle starts at the first lesson, since the
 * lessons build a deck the old drills never gave.
 */
export function fromOldDrills(
  cleared: number,
  skipped: boolean
): DrillProgress {
  const lessons =
    cleared >= OLD_DRILL_COUNT
      ? DRILL_COUNT
      : cleared === OLD_DRILL_COUNT - 1
        ? LESSON_COUNT
        : 0;
  return { ...NO_DRILLS, cleared: lessons, skipped };
}
