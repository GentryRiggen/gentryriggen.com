/**
 * A position within one puzzle turn, as a string: two positions with the
 * same key are the same puzzle, whatever order of moves reached them
 * (the solver's memo, and since 0.94.0 the Hint's "is the board still on
 * the line?").
 */

import type { BattleState, Mech, SideState } from "../battle/types";

/** Everything about a mech but its uid, in a fixed order. */
function mechKey(m: Mech | null): string {
  if (!m) return "";
  const fields = m as unknown as Record<string, unknown>;
  return Object.keys(fields)
    .filter((k) => k !== "uid")
    .sort()
    .map((k) => `${k}=${String(fields[k])}`)
    .join(",");
}

/** What a side has done this turn, the combo counters included (0.89.0). */
function sideKey(side: SideState): string {
  return [
    side.board.map(mechKey).join("|"),
    side.hand
      .map((c) => c.unit)
      .sort()
      .join(),
    side.discard.map((c) => c.unit).join(),
    side.power,
    side.walker,
    side.gunUsed,
    side.hotStartUsed,
    side.overdriveUsed,
    side.allEyes,
    side.shots,
    side.kills,
    side.wires?.join(),
  ].join("#");
}

/**
 * A position within one turn. The deck, round and seed are left out: the
 * engine draws and reshuffles only as a side's turn starts, and a puzzle
 * is a single turn. If that ever changes, they belong here.
 */
export function positionKey(state: BattleState): string {
  return `${sideKey(state.sides.player)}@${sideKey(state.sides.enemy)}`;
}
