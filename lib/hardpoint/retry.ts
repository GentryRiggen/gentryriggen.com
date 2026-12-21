/**
 * Try that turn again (0.49.0): a lost training or practice battle can go
 * back to the start of the turn that cost your Walker the most hull. The
 * match remembers two battles for it, the turn you are in and the worst
 * one so far, so it works after a reload. Ranked never keeps any, nor
 * does the Scrapyard (0.90.0: a run has stakes). Pure.
 */

import { logBefore } from "./battle/battleLog";
import type { BattleState } from "./battle/types";
import type { Match } from "./match";

/** Ranked and Scrapyard battles never go back a turn. */
const keepsNoTurns = (match: Match) =>
  match.mode === "ranked" || match.mode === "draft";

export interface TurnMemory {
  /** The battle as your current turn began. */
  start: BattleState;
  /** As the turn that cost you the most began, and what it cost. */
  worst: BattleState | null;
  cost: number;
}

/** `match` with its battle moved on to `battle`, and its turns noted. */
export function withBattle(match: Match, battle: BattleState): Match {
  if (keepsNoTurns(match)) return { ...match, battle };
  const turns = noteTurn(match.turns, battle);
  return { ...match, battle, ...(turns ? { turns } : {}) };
}

export function noteTurn(
  memory: TurnMemory | undefined,
  battle: BattleState
): TurnMemory | undefined {
  const me = battle.sides.player;
  if (!memory) {
    return battle.active === "player" && !battle.winner
      ? { start: battle, worst: null, cost: 0 }
      : undefined;
  }
  const { start } = memory;
  const isNext =
    battle.active === "player" && me.turnsTaken > start.sides.player.turnsTaken;
  if (!isNext && !battle.winner) return memory;
  const cost = start.sides.player.walker - me.walker;
  const isWorst = cost > memory.cost;
  return {
    start: isNext ? battle : start,
    worst: isWorst ? start : memory.worst,
    cost: isWorst ? cost : memory.cost,
  };
}

/** The battle to go back to after a loss, if there is one. */
export function turnToRetry(match: Match): BattleState | null {
  if (keepsNoTurns(match) || match.battle.winner !== "enemy") return null;
  return match.turns?.worst ?? null;
}

/** `match` back at the start of that turn, as if nothing since happened. */
export function retryTurn(match: Match): Match | null {
  const battle = turnToRetry(match);
  if (!battle) return null;
  const again = { ...match, battle };
  delete again.blow;
  delete again.turns;
  if (match.log) again.log = logBefore(match.log, battle.round);
  return withBattle(again, battle);
}
