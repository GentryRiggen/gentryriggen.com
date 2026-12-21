/**
 * A puzzle's Hint a move at a time (0.94.0): which move of the stored
 * solution comes next, and where the board has to be for it. Pure; the
 * screen (`components/hardpoint/puzzles/PuzzleScreen.tsx`) plays it.
 */

import { apply, isLegal } from "../battle/engine";
import type { Action, BattleState } from "../battle/types";
import { positionKey } from "./position";

/** Every position along the solution: the start, then after each move. */
export function hintLine(
  start: BattleState,
  solution: readonly Action[]
): BattleState[] {
  const line = [start];
  for (const move of solution) {
    line.push(apply(line[line.length - 1], move).state);
  }
  return line;
}

export interface NextHint {
  /** The move to show, counted from 1. */
  step: number;
  /** How many moves the solution has. */
  total: number;
  move: Action;
  /** Where it is played from: the board as it is, or a position on the line. */
  from: BattleState;
  /** How many of the solution's moves `from` has had (`step - 1`). */
  at: number;
  /** The board had moved off the line and goes back to it first. */
  isReset: boolean;
  /** The last move: it wins, so it is watched, never counted as solved. */
  isLast: boolean;
}

/**
 * The next move to show, `shown` moves having been shown so far, with the
 * board at `now`. If `now` is on the line at `shown` moves or further (the
 * player may have carried on along it), the move after that is played from
 * where they are. Otherwise the board goes back to the line at `shown`.
 * Positions are compared by `positionKey`, never by identity, and the move
 * must be legal as the board stands (a copy of a card played in place of
 * its twin leaves a different uid). Null once nothing is left to show.
 */
export function nextHint(
  line: readonly BattleState[],
  solution: readonly Action[],
  shown: number,
  now: BattleState
): NextHint | null {
  const total = solution.length;
  if (shown >= total) return null;
  const key = positionKey(now);
  for (let at = total - 1; at >= shown; at--) {
    if (positionKey(line[at]) !== key) continue;
    if (!isLegal(now, solution[at])) continue;
    return hintAt(line, solution, at, now, false);
  }
  return hintAt(line, solution, shown, line[shown], true);
}

function hintAt(
  line: readonly BattleState[],
  solution: readonly Action[],
  at: number,
  from: BattleState,
  isReset: boolean
): NextHint {
  const total = solution.length;
  return {
    step: at + 1,
    total,
    move: solution[at],
    from,
    at,
    isReset,
    isLast: at + 1 === total,
  };
}
