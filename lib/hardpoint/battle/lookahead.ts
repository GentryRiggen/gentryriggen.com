/**
 * The sharp commander (0.23.0): a move ahead of the greedy one.
 *
 * The greedy AI (`chooseAction` in ./ai.ts) scores each action on its own
 * and takes the best. The sharp one tries its few best-looking actions
 * further: for each, it plays the rest of its turn as the greedy AI would,
 * then the opponent's whole reply (again greedy, from the opponent's own
 * view), then its own next turn, and judges where that leaves both sides.
 * It keeps the action whose futures come out best on average.
 *
 * It never cheats. It starts from its own `BattleView` and nothing else:
 * what it can't see (the opponent's hand and deck, the face-down cards'
 * identities, its own deck order) it fills in with guesses drawn from
 * public information (the opponent's faction pool, a face-down card's
 * cost, where a trap might be), several times over with a seeded random stream. So two battles
 * that look the same from its seat get the same move, whatever is really
 * in the opponent's hand. An unseen Stalker stays unseen: the guesses put
 * nothing in a slot that looks empty.
 */

import { chooseAction, guessWeights, scoreAction } from "./ai";
import { CARD_IDS, LANES, UNITS, poolOf, unitsCosting, valueOf } from "./cards";
import { applyTrusted, viewActions } from "./engine";
import { overdriveStatus } from "./overdrive";
import { mixSeed, mulberry32 } from "./rng";
import type {
  Action,
  BattleState,
  Card,
  Mech,
  Side,
  SideState,
  UnitId,
} from "./types";
import { type BattleView, isHidden, otherSide } from "./view";
import { publicView } from "./view";

export interface LookaheadOptions {
  /** Seeds the guesses (from the battle seed and the position). */
  seed: number;
  /** Blurs each candidate's worth by up to this much either way. */
  noise?: number;
  /** Guessed worlds each candidate is tried in. */
  samples?: number;
  /** Candidates tried, best greedy scores first (ending the turn too). */
  width?: number;
}

/**
 * Defaults, tuned by lib/hardpoint/battle/__tests__/lookahead.sim.test.ts
 * (the lab notes are in its header): more guessed worlds or candidates
 * gain little, and the second turn of our own counts most.
 */
export const LOOKAHEAD = {
  samples: 4,
  width: 16,
} as const;

/** Guessed cards' uids start here, clear of every real card's. */
const GUESS_UID = 100_000;

/** Weighted pick from `items`. */
function pick<T>(
  items: readonly T[],
  weight: (item: T) => number,
  random: () => number
): T {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let roll = random() * total;
  for (const item of items) {
    roll -= weight(item);
    if (roll < 0) return item;
  }
  return items[items.length - 1];
}

/**
 * One guessed world consistent with `view`: every face-up thing as seen,
 * each face-down mech one of the units of its cost in its side's faction,
 * the opponent's hand and deck drawn from its faction's pool (public), our
 * own deck (secret even from us) from ours.
 */
export function guessState(
  view: BattleView,
  seed: number,
  random: () => number
): BattleState {
  let uid = GUESS_UID;
  const weights = {
    player: guessWeights(view.sides.player),
    enemy: guessWeights(view.sides.enemy),
  };
  const guessCards = (who: Side, count: number): Card[] => {
    const side = view.sides[who];
    // No faction (a battle from before them): any card.
    const pool = side.faction ? poolOf(side.faction) : CARD_IDS;
    return Array.from({ length: count }, () => ({
      uid: uid++,
      unit: pick(pool, weights[who], random),
    }));
  };
  const sideState = (who: Side): SideState => {
    const side = view.sides[who];
    const board = side.board.map((seen): Mech | null => {
      if (!seen) return null;
      if (!isHidden(seen)) return { ...seen };
      const unit: UnitId = pick(
        unitsCosting(seen.cost, side.faction),
        weights[who],
        random
      );
      const def = UNITS[unit];
      return {
        uid: seen.uid,
        unit,
        atk: def.atk,
        maxHull: def.hull,
        hull: def.hull,
        revealed: false,
        deployedThisTurn: false,
        hasAttacked: false,
        hasMoved: false,
        jammed: false,
        boost: 0,
        hitThisTurn: false,
        ...(seen.marked ? { marked: seen.marked } : {}),
      };
    });
    // Their traps: how many is public, so each goes somewhere it could be.
    const wires = [...side.wires];
    const set = wires.length + board.filter((m) => m?.rigged).length;
    for (let left = side.traps - set; left > 0; left -= 1) {
      const lanes = LANES.filter((lane) => !wires.includes(lane));
      const riggable = board.filter((m): m is Mech => !!m && !m.rigged);
      const isRig = side.faction === "quiet" || lanes.length === 0;
      if (isRig && riggable.length > 0) {
        pick(riggable, () => 1, random).rigged = true;
      } else if (lanes.length > 0) {
        wires.push(pick(lanes, () => 1, random));
      }
    }
    return {
      faction: side.faction,
      hotStartUsed: side.hotStartUsed,
      walker: side.walker,
      walkerMax: side.walkerMax,
      power: side.power,
      maxPower: side.maxPower,
      turnsTaken: side.turnsTaken,
      deck: guessCards(who, side.deckCount),
      hand: side.hand
        ? side.hand.map((card) => ({ ...card }))
        : guessCards(who, side.handCount),
      board,
      gunUsed: side.gunUsed,
      lost: side.lost,
      discard: side.discard.map((card) => ({ ...card })),
      ...(side.overdrive === "off" ? { overdriveOff: true } : {}),
      ...(side.overdrive === "used" ? { overdriveUsed: true } : {}),
      ...(side.allEyes ? { allEyes: true } : {}),
      ...(side.shots ? { shots: side.shots } : {}),
      ...(side.kills ? { kills: side.kills } : {}),
      ...(wires.length > 0 ? { wires } : {}),
      ...(side.shown.length > 0 ? { shown: [...side.shown] } : {}),
    };
  };
  return {
    seed,
    round: view.round,
    active: view.active,
    winner: view.winner,
    sides: {
      player: sideState("player"),
      enemy: sideState("enemy"),
    },
  };
}

/** Steps a turn may take before it is ended for it (a guard, never hit). */
const TURN_STEPS = 30;

/** The side to move plays out its turn as the greedy AI would. */
function playTurn(state: BattleState): BattleState {
  const side = state.active;
  let s = state;
  for (let i = 0; i < TURN_STEPS && !s.winner && s.active === side; i += 1) {
    s = applyTrusted(s, chooseAction(publicView(s, side))).state;
  }
  if (!s.winner && s.active === side) {
    s = applyTrusted(s, { type: "end" }).state;
  }
  return s;
}

const WIN = 1000;
/** A point of Walker hull, and more for each below `DANGER_AT`. */
const WALKER = 1;
const DANGER_AT = 8;
const DANGER = 0.5;
/** A mech's worth on the board, and a card in hand. */
const MATERIAL = 1.5;
const IN_HAND = 0.6;
/**
 * An Overdrive still to come, so one is not spent for a hair of gain.
 */
const OVERDRIVE_LEFT = 2;

function overdriveLeft(side: SideState): number {
  return overdriveStatus(side) === "ready" ? OVERDRIVE_LEFT : 0;
}

function walkerScore(hull: number): number {
  return WALKER * hull - DANGER * Math.max(0, DANGER_AT - hull);
}

function boardWorth(board: readonly (Mech | null)[]): number {
  let sum = 0;
  for (const mech of board) {
    if (!mech) continue;
    sum +=
      valueOf(mech.unit) *
      (0.5 + (0.5 * Math.max(0, mech.hull)) / mech.maxHull);
  }
  return sum;
}

/**
 * How good a guessed world is for `me` at the end of the look-ahead:
 * Walkers (a point of hull counts more when little is left), mechs
 * standing, cards in hand.
 */
export function evaluate(state: BattleState, me: Side): number {
  if (state.winner) return state.winner === me ? WIN : -WIN;
  const mine = state.sides[me];
  const theirs = state.sides[otherSide(me)];
  return (
    walkerScore(mine.walker) -
    walkerScore(theirs.walker) +
    MATERIAL * (boardWorth(mine.board) - boardWorth(theirs.board)) +
    IN_HAND * (mine.hand.length - theirs.hand.length) +
    overdriveLeft(mine) -
    overdriveLeft(theirs)
  );
}

/** Same action? (Actions are small plain objects.) */
function sameAction(a: Action, b: Action): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * The actions worth trying further: the greedy AI's own pick, then the
 * best-scoring others, then ending the turn, at most `width` (the pick and
 * `end` always in).
 */
function candidatesFor(view: BattleView, width: number): Action[] {
  const scored = viewActions(view)
    .filter((a) => a.type !== "end")
    .map((action) => ({ action, score: scoreAction(view, action) }))
    .filter((c) => Number.isFinite(c.score))
    .sort((a, b) => b.score - a.score);
  const greedy = chooseAction(view);
  const out: Action[] = [greedy];
  // An Overdrive is always weighed, however the greedy AI rates it: when to
  // use it is just what looking ahead is for.
  for (const { action } of scored) {
    if (action.type === "overdrive" && !sameAction(greedy, action)) {
      out.push(action);
    }
  }
  for (const { action } of scored) {
    if (out.length >= width - 1) break;
    if (!out.some((a) => sameAction(a, action))) out.push(action);
  }
  if (!out.some((a) => a.type === "end")) out.push({ type: "end" });
  return out;
}

/**
 * The sharp commander's move: sees only `view`, seeded by `options.seed`,
 * so the same view and seed always give the same move.
 */
export function chooseSharpAction(
  view: BattleView,
  options: LookaheadOptions
): Action {
  const actions = viewActions(view);
  if (actions.length <= 1) return actions[0] ?? { type: "end" };
  const greedy = chooseAction(view);
  // A winning shot needs no thought.
  if (scoreAction(view, greedy) >= WIN) return greedy;
  const candidates = candidatesFor(view, options.width ?? LOOKAHEAD.width);
  if (candidates.length === 1) return candidates[0];
  const samples = options.samples ?? LOOKAHEAD.samples;
  const worlds = Array.from({ length: samples }, (_, i) => {
    const random = mulberry32(mixSeed(options.seed, i));
    return guessState(view, options.seed, random);
  });
  const blur = mulberry32(mixSeed(options.seed, samples, 0x5ba2));
  const me = view.me;
  let best = candidates[0];
  let bestScore = -Infinity;
  for (const action of candidates) {
    let total = 0;
    for (const world of worlds) {
      let s = applyTrusted(world, action).state;
      // Our turn, played out (unless that action ended it), then theirs.
      if (!s.winner && s.active === me) s = playTurn(s);
      if (!s.winner) s = playTurn(s);
      // And our next one: what their reply left us to work with.
      if (!s.winner) s = playTurn(s);
      total += evaluate(s, me);
    }
    const noise = options.noise ?? 0;
    const score = total / samples + (noise > 0 ? (blur() * 2 - 1) * noise : 0);
    if (score > bestScore) {
      best = action;
      bestScore = score;
    }
  }
  return best;
}
