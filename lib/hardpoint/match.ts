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
import type { DeckRef } from "./deck/choices";
import { fitDeck } from "./deck/tiers";

/**
 * Ranked (0.13.0): the result moves you on the ladder. Practice: a battle
 * from the battle picker, with no rank effect. Drill (0.16.0): a Proving
 * Grounds drill, counted nowhere but the training.
 */
export type MatchMode = "ranked" | "practice" | "drill";

export interface Match {
  commander: CommanderId;
  /**
   * The deck you brought (a slot, or a faction's starter since 0.15.0):
   * its record gets the result.
   */
  slot: DeckRef;
  mode: MatchMode;
  /** A drill's index in `DRILLS` (lib/hardpoint/drills), drills only. */
  drill?: number;
  /**
   * The faction ladder a ranked battle counts on (0.15.0). Missing: a
   * battle from before, which counts on your first faction's.
   */
  ladder?: FactionId;
  /**
   * How much the opponent misjudges in this battle (0.15.0: set by your
   * rank). Missing: the commander's own `noise`.
   */
  noise?: number;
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

/** How a ranked opponent plays, set by your rank (0.15.0). */
export interface MatchFoe {
  noise: number;
  walkerHull: number;
  /** Their par Clearance (0.19.0): their deck is trimmed to fit it. */
  clearance: number;
}

/**
 * A new battle: `deck` of `faction` (from `slot`) against `commander`,
 * each side with its faction's trait. A ranked one names its `ladder` and
 * plays the opponent as sharp as `foe` says, their deck trimmed to their
 * par Clearance (the commander's own sharpness and deck without it).
 */
export function startMatch(
  seed: number,
  commander: CommanderId,
  slot: DeckRef,
  deck: readonly CardId[],
  faction: FactionId,
  mode: MatchMode = "practice",
  foe?: MatchFoe
): Match {
  const them = commanderById(commander);
  const theirs = foe
    ? fitDeck(them.deck, them.faction, foe.clearance)
    : [...them.deck];
  const mine = [...deck];
  return {
    commander,
    slot,
    mode,
    ...(mode === "ranked" ? { ladder: faction } : {}),
    ...(foe ? { noise: foe.noise } : {}),
    decks: { player: mine, enemy: theirs },
    battle: newBattle(seed >>> 0, {
      decks: { player: mine, enemy: theirs },
      factions: { player: faction, enemy: them.faction },
      walkerHull: { enemy: foe?.walkerHull ?? them.walkerHull },
    }),
  };
}

/**
 * The commander as they play in `match`: as sharp as the match says, with
 * the Walker they brought.
 */
export function matchCommander(match: Match): Commander {
  const base = commanderById(match.commander);
  return {
    ...base,
    noise: match.noise ?? base.noise,
    walkerHull: match.battle.sides.enemy.walkerMax,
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
