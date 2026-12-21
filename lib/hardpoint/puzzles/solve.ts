/**
 * A brute-force look at a puzzle (tests and the search only): every order
 * of every move this turn, each position worked out once.
 */

import { applyTrusted, legalActions } from "../battle/engine";
import type { Action, BattleState, Mech, SideState } from "../battle/types";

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
function keyOf(state: BattleState): string {
  return `${sideKey(state.sides.player)}@${sideKey(state.sides.enemy)}`;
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

const TOO_BIG = "too big";

/**
 * The most damage this turn can do to their Walker, however much hull it
 * has (the search that sets a puzzle's hull), or null past `limit`
 * positions. The line is one way to it, for reading: its card uids may
 * come from another order of the same moves.
 */
export function mostDamage(
  start: BattleState,
  limit = Infinity
): { damage: number; line: Action[] } | null {
  const best = new Map<string, { damage: number; line: Action[] }>();
  let seen = 0;
  const search = (state: BattleState): { damage: number; line: Action[] } => {
    const key = keyOf(state);
    const known = best.get(key);
    if (known) return known;
    if (++seen > limit) throw new Error(TOO_BIG);
    let found = { damage: 0, line: [] as Action[] };
    for (const action of legalActions(state)) {
      if (action.type === "end") continue;
      const next = applyTrusted(state, action).state;
      const now = state.sides.enemy.walker - next.sides.enemy.walker;
      const rest = search(next);
      if (now + rest.damage > found.damage) {
        found = { damage: now + rest.damage, line: [action, ...rest.line] };
      }
    }
    best.set(key, found);
    return found;
  };
  try {
    return search(start);
  } catch (error) {
    if (error instanceof Error && error.message === TOO_BIG) return null;
    throw error;
  }
}
