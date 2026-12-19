/**
 * Plays a battle record again (0.81.0): the engine is pure, so the seed,
 * the options and the moves rebuild every state the battle went through.
 * This is what makes the data trustworthy: the device checks its own
 * record before sending it (`ok`), and the tests play bot battles through
 * the codec and back. Pure.
 */

import { apply, newBattle, type NewBattleOptions } from "../battle/engine";
import type { Action, BattleEvent, BattleState } from "../battle/types";
import { parseBattle } from "../save";
import { type BattleTally, NO_TALLY, tallyMove } from "../service/tally";
import { decodeActions } from "./codec";
import { type BattleRecord, NO_FACTION } from "./record";

/** The newBattle options a record was begun with. */
export function replayOptions(record: BattleRecord): NewBattleOptions {
  return {
    decks: { player: record.youDeck, enemy: record.foeDeck },
    factions: {
      player: record.you,
      enemy: record.foe === NO_FACTION ? null : record.foe,
    },
    walkerHull: { player: record.youHull, enemy: record.foeHull },
    ...(record.steady ? { steady: { player: true } } : {}),
    ...(record.ordered ? { ordered: { player: true } } : {}),
    ...(record.noOverdrive ? { noOverdrive: true } : {}),
    ...(record.evenStart ? { evenStart: true } : {}),
  };
}

/** The battle as it began. */
export function initialBattle(record: BattleRecord): BattleState {
  return newBattle(record.seed >>> 0, replayOptions(record));
}

export interface Replayed {
  /** Where the moves led (as far as they could be played). */
  state: BattleState;
  /** How many moves were played. */
  played: number;
  /** Why it stopped early: a move that wasn't legal, or one after the end. */
  error: string | null;
}

/** One move as it was played, for whatever is watching (tallies, stats). */
export interface ReplayStep {
  before: BattleState;
  action: Action;
  events: readonly BattleEvent[];
  after: BattleState;
}

/**
 * Plays `record` from its start, every move through the engine's own
 * legality check. `onStep` sees each one.
 */
export function replay(
  record: BattleRecord,
  onStep?: (step: ReplayStep) => void
): Replayed {
  const actions = decodeActions(record.actions);
  let state = initialBattle(record);
  if (!actions) return { state, played: 0, error: "unreadable actions" };
  for (let i = 0; i < actions.length; i += 1) {
    if (state.winner) {
      return { state, played: i, error: `move ${i} after the end` };
    }
    const action = actions[i];
    let result;
    try {
      result = apply(state, action);
    } catch {
      return { state, played: i, error: `move ${i} is not legal` };
    }
    onStep?.({
      before: state,
      action,
      events: result.events,
      after: result.state,
    });
    state = result.state;
  }
  return { state, played: actions.length, error: null };
}

/** A value with its object keys sorted and undefined ones left out. */
function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (typeof v !== "object" || v === null) return v;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(v).sort()) {
    const value = (v as Record<string, unknown>)[key];
    if (value !== undefined) out[key] = canonical(value);
  }
  return out;
}

/**
 * The same battle state, as the save would keep it: both go through the
 * save's own parse first, so a battle restored from the save compares
 * equal to the one the engine made.
 */
export function sameBattle(a: BattleState, b: BattleState): boolean {
  const pa = parseBattle(JSON.parse(JSON.stringify(a)));
  const pb = parseBattle(JSON.parse(JSON.stringify(b)));
  if (!pa || !pb) return false;
  return JSON.stringify(canonical(pa)) === JSON.stringify(canonical(pb));
}

/** True when `record` plays again to exactly `end`. */
export function replaysTo(record: BattleRecord, end: BattleState): boolean {
  const result = replay(record);
  return result.error === null && sameBattle(result.state, end);
}

/** How a battle really ended, as the replay reached it. */
export interface ReplayedEnd {
  /** A battle with no winner was given up: the foe's. */
  winner: "you" | "foe";
  givenUp: boolean;
  rounds: number;
  /** Whether each side used its Overdrive (0.83.0). */
  youOverdrive: boolean;
  foeOverdrive: boolean;
}

/** The end a replay reached. */
export function endOf(state: BattleState): ReplayedEnd {
  return {
    winner: state.winner === "player" ? "you" : "foe",
    givenUp: state.winner === null,
    rounds: state.round,
    youOverdrive: state.sides.player.overdriveUsed === true,
    foeOverdrive: state.sides.enemy.overdriveUsed === true,
  };
}

/** Why `state` isn't the end `record` claims (winner, rounds, hulls). */
function endProblem(record: BattleRecord, state: BattleState): string | null {
  const winner =
    state.winner === "player" ? "you" : state.winner === "enemy" ? "foe" : null;
  if (record.givenUp ? winner !== null : winner !== record.winner) {
    return `ends with ${winner ?? "no winner"}`;
  }
  if (state.round !== record.rounds) return `ends in round ${state.round}`;
  const left = (side: "player" | "enemy") =>
    Math.max(0, state.sides[side].walker);
  if (left("player") !== record.youLeft || left("enemy") !== record.foeLeft) {
    return "ends with other hulls";
  }
  return null;
}

/**
 * Why `record` doesn't play to the end it says it reached (its winner,
 * rounds and hulls), or null when it does.
 */
export function checkRecord(record: BattleRecord): string | null {
  const { state, error } = replay(record);
  return error ?? endProblem(record, state);
}

/** Your cards' plays and kills in `record`, as service records count them. */
export function replayTally(record: BattleRecord): {
  tally: BattleTally;
  replayed: Replayed;
} {
  let tally = NO_TALLY;
  const replayed = replay(record, ({ before, action, events }) => {
    tally = tallyMove(tally, { before, action, events });
  });
  return { tally, replayed };
}

export type Verification =
  | { problem: null; end: ReplayedEnd; tally: BattleTally }
  | { problem: string; end: null; tally: null };

/**
 * Plays `record` once: whether it reaches the end it claims (`checkRecord`)
 * and, when it does, that end and its tally. Only a verified end is worth
 * counting: everything else in a record is the sender's claim.
 */
export function verifyRecord(record: BattleRecord): Verification {
  const { tally, replayed } = replayTally(record);
  const problem = replayed.error ?? endProblem(record, replayed.state);
  return problem === null
    ? { problem, end: endOf(replayed.state), tally }
    : { problem, end: null, tally: null };
}
