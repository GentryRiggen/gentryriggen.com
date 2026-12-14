/**
 * A single battle against a commander (0.12.0): your deck from a deck slot
 * against theirs. Plain JSON, so a battle in progress saves and resumes
 * exactly, both decks included.
 */

import { chooseAction } from "./battle/ai";
import { newBattle } from "./battle/engine";
import { mixSeed, mulberry32 } from "./battle/rng";
import type {
  Action,
  BattleState,
  CardId,
  FactionId,
  Side,
} from "./battle/types";
import { publicView } from "./battle/view";
import {
  type Commander,
  type CommanderId,
  commanderById,
} from "./commander/commanders";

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

/**
 * A new battle: `deck` of `faction` (from deck slot `slot`) against
 * `commander`, each side with its faction's trait.
 */
export function startMatch(
  seed: number,
  commander: CommanderId,
  slot: number,
  deck: readonly CardId[],
  faction: FactionId,
  mode: MatchMode = "practice"
): Match {
  const foe = commanderById(commander);
  const theirs = [...foe.deck];
  const mine = [...deck];
  return {
    commander,
    slot,
    mode,
    decks: { player: mine, enemy: theirs },
    battle: newBattle(seed >>> 0, {
      decks: { player: mine, enemy: theirs },
      factions: { player: faction, enemy: foe.faction },
      walkerHull: { enemy: foe.walkerHull },
    }),
  };
}

/**
 * The commander's next move in `battle` (they are the side to move), from
 * what they can see, as sharply as they play. Seeded by the battle and the
 * position, so a reload makes the same move.
 */
export function commanderMove(
  battle: BattleState,
  commander: Commander
): Action {
  const side = battle.active;
  const me = battle.sides[side];
  const view = publicView(battle, side);
  if (commander.noise <= 0) return chooseAction(view);
  const onBoard = me.board.filter(Boolean).length;
  const random = mulberry32(
    mixSeed(
      battle.seed,
      battle.round,
      me.power,
      me.hand.length,
      onBoard,
      me.deck.length,
      battle.sides.player.walker
    )
  );
  return chooseAction(view, { noise: commander.noise, random });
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
