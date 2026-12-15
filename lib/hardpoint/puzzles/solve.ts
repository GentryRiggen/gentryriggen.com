/**
 * A brute-force look at a puzzle (tests only): every order of every move
 * this turn, each position worked out once.
 */

import { applyTrusted, legalActions } from "../battle/engine";
import type { Action, BattleState, Mech } from "../battle/types";

const mechKey = (m: Mech | null) =>
  m
    ? [
        m.unit,
        m.hull,
        m.boost,
        m.revealed,
        m.deployedThisTurn,
        m.hasAttacked,
        m.hasMoved,
        m.shielded,
        m.dark,
      ].join()
    : "";

function keyOf(state: BattleState): string {
  const { player, enemy } = state.sides;
  return [
    player.board.map(mechKey).join("|"),
    enemy.board.map(mechKey).join("|"),
    player.hand
      .map((c) => c.unit)
      .sort()
      .join(),
    player.power,
    player.gunUsed,
    player.hotStartUsed,
    player.overdriveUsed,
    enemy.walker,
  ].join("#");
}

/** The moves that win this turn, in order, or null if none do. */
export function solvePuzzle(start: BattleState): Action[] | null {
  const dead = new Set<string>();
  const search = (state: BattleState): Action[] | null => {
    if (state.winner === "player") return [];
    const key = keyOf(state);
    if (dead.has(key)) return null;
    for (const action of legalActions(state)) {
      if (action.type === "end") continue;
      const rest = search(applyTrusted(state, action).state);
      if (rest) return [action, ...rest];
    }
    dead.add(key);
    return null;
  };
  return search(start);
}
