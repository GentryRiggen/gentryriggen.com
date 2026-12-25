/**
 * Watch it back (0.98.0): a finished battle taken apart into the positions
 * it went through, so it can be stepped through from the result screen. The
 * engine is pure, so the match's seed, decks and logged moves rebuild every
 * one of them, ranked too. Nothing here is saved. Pure.
 *
 * What the player couldn't see at the time stays hidden: a move that
 * changed nothing they could see (an unseen mech stepping) is no step of
 * its own, it is folded into the next one, so not even the count of steps
 * gives it away.
 */

import { type ChainState, newChain, readAction } from "../battle/chain";
import { apply, newBattle } from "../battle/engine";
import type { Action, BattleState } from "../battle/types";
import { publicView } from "../battle/view";
import type { Match } from "../match";
import { decodeActions } from "../telemetry/codec";
import { sameBattle } from "../telemetry/replay";

/** One position of the battle, as the board can show it. */
export interface WatchPosition {
  battle: BattleState;
  /** Your chain so far, so a step from here still names its link. */
  chain: ChainState;
  /** Steps since this turn began (0: its start). */
  step: number;
}

export interface Watch {
  /** The start, then after each step; the last is the battle's end. */
  positions: readonly WatchPosition[];
  /** `steps[i]` leads from position i to i + 1: one move you could see. */
  steps: readonly (readonly Action[])[];
  /** The positions where a turn begins, in order. */
  turns: readonly number[];
}

/** The battle `match` began as (never training: its decks are dealt). */
function firstBattle({ battle, decks }: Match): BattleState {
  const { player, enemy } = battle.sides;
  // As startMatch and duelMatch build them.
  return newBattle(battle.seed >>> 0, {
    decks,
    factions: { player: player.faction, enemy: enemy.faction },
    walkerHull: { player: player.walkerMax, enemy: enemy.walkerMax },
    steady: { player: true },
  });
}

const seen = (battle: BattleState) =>
  JSON.stringify(publicView(battle, "player"));

/**
 * `match`, won or lost, ready to be watched back. Null when it can't be:
 * it isn't over, it is training, its moves weren't all kept, or they don't
 * lead to the very end it reached.
 */
export function watchOf(match: Match): Watch | null {
  if (!match.battle.winner || match.mode === "drill") return null;
  const actions = decodeActions(match.log?.acts);
  if (!actions || actions.length === 0) return null;
  try {
    return build(match, actions);
  } catch {
    // A move this build's rules refuse: an old battle, played on.
    return null;
  }
}

function build(match: Match, actions: readonly Action[]): Watch | null {
  const start = firstBattle(match);
  const positions: WatchPosition[] = [
    { battle: start, chain: newChain("player"), step: 0 },
  ];
  const steps: Action[][] = [];
  const turns = [0];
  let state = start;
  let chain = positions[0].chain;
  let view = seen(start);
  let held: Action[] = [];
  for (const action of actions) {
    if (state.winner) return null;
    const { state: next, events } = apply(state, action);
    chain = readAction(chain, state, action, events).chain;
    state = next;
    held.push(action);
    const now = seen(next);
    if (now === view) continue;
    view = now;
    const isTurn = action.type === "end";
    const before = positions[positions.length - 1];
    positions.push({ battle: next, chain, step: isTurn ? 0 : before.step + 1 });
    if (isTurn) turns.push(positions.length - 1);
    steps.push(held);
    held = [];
  }
  if (held.length > 0 || !sameBattle(state, match.battle)) return null;
  return { positions, steps, turns };
}

/** The start of the turn after position `at`, or the battle's end. */
export function nextTurn(watch: Watch, at: number): number {
  return watch.turns.find((t) => t > at) ?? watch.positions.length - 1;
}

/** The start of the turn at `at`, or of the one before when it is there. */
export function previousTurn(watch: Watch, at: number): number {
  const before = watch.turns.filter((t) => t < at);
  return before[before.length - 1] ?? 0;
}

/** Can the battle be played on from here? On your own turn, before its end. */
export function canPlayOn({ battle }: WatchPosition): boolean {
  return battle.active === "player" && battle.winner === null;
}

/** "Round 6, your turn", and which move of it this is. */
export function placeWords({ battle, step }: WatchPosition): {
  turn: string;
  move: string;
} {
  const { active, round, winner } = battle;
  const whose = active === "player" ? "your turn" : "their turn";
  return {
    turn: `Round ${round}, ${whose}`,
    move: winner
      ? winner === "player"
        ? "Their Walker is down"
        : "Your Walker is down"
      : step === 0
        ? "Start of the turn"
        : `After move ${step}`,
  };
}
