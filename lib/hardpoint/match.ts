/**
 * A single battle against a commander (0.12.0): your deck from a deck slot
 * against theirs. Plain JSON, so a battle in progress saves and resumes
 * exactly, both decks included.
 */

import { newBattle } from "./battle/engine";
import type { BattleState, CardId, Side } from "./battle/types";
import { type CommanderId, commanderById } from "./commander/commanders";

/**
 * Ranked (0.13.0): the result moves you on the ladder. Practice: a battle
 * from the battle picker, with no rank effect.
 */
export type MatchMode = "ranked" | "practice";

export interface Match {
  commander: CommanderId;
  /** The deck slot you brought: its record gets the result. */
  slot: number;
  mode: MatchMode;
  /** Both decks as they were when the battle began. */
  decks: Record<Side, CardId[]>;
  battle: BattleState;
}

/** Wins and losses, for a commander or a deck. */
export interface WinLoss {
  won: number;
  lost: number;
}

export const NO_RECORD: WinLoss = { won: 0, lost: 0 };

/** A new battle: `deck` (from deck slot `slot`) against `commander`. */
export function startMatch(
  seed: number,
  commander: CommanderId,
  slot: number,
  deck: readonly CardId[],
  mode: MatchMode = "practice"
): Match {
  const theirs = [...commanderById(commander).deck];
  const mine = [...deck];
  return {
    commander,
    slot,
    mode,
    decks: { player: mine, enemy: theirs },
    battle: newBattle(seed >>> 0, { decks: { player: mine, enemy: theirs } }),
  };
}

/** A record with one more win (or loss). */
export function withResult(record: WinLoss, isWin: boolean): WinLoss {
  return isWin
    ? { ...record, won: record.won + 1 }
    : { ...record, lost: record.lost + 1 };
}

/** "3–1", for a record. */
export function recordLine(record: WinLoss): string {
  return `${record.won}–${record.lost}`;
}
