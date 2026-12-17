/**
 * A training fight is over (0.18.0): it moves you along (./progress.ts),
 * and the first Graduation won pays your first Scrap. Nothing else counts it: no stats, records or rank. Pure.
 */

import type { SaveData } from "../save";
import { SCRAP_RULES } from "../tree/scrap";
import { DRILL_COUNT } from "./drills";
import { afterFight, isGraduated } from "./progress";

/** Graduation's pay: a ranked win's worth, once. */
export const GRADUATION_SCRAP = SCRAP_RULES.win;

export interface DrillFinish {
  save: SaveData;
  /** This win was Graduation, for the first time. */
  isGraduation: boolean;
  /** Scrap it paid (Graduation, the first time only). */
  scrap: number;
}

export function finishDrill(save: SaveData, isWin: boolean): DrillFinish {
  const match = save.match;
  if (!match || match.mode !== "drill") {
    return { save, isGraduation: false, scrap: 0 };
  }
  const index = match.drill ?? 0;
  const drills = afterFight(
    save.drills,
    index,
    match.stage ?? "problem",
    isWin
  );
  const isGraduation =
    isWin && index === DRILL_COUNT - 1 && !isGraduated(save.drills);
  const scrap = isGraduation ? GRADUATION_SCRAP : 0;
  return {
    save: {
      ...save,
      drills,
      scrap: save.scrap + scrap,
      match: null,
    },
    isGraduation,
    scrap,
  };
}
