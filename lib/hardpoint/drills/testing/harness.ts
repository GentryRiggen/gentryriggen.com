/**
 * Plays training fights with bots, for the lesson tests:
 *
 * - `sensible`: the AI at its sharpest, which also remembers the lanes
 *   something it couldn't see fired from (as a player would) and looks
 *   there with a Flare or a Scan.
 * - `careless`: the dearest card in hand on any legal spot, then the first
 *   shot it finds.
 * - `simple`: a small child's game: a mech in the front of each lane, dearest
 *   first, and every one of them shoots. No orders, no gun, no back row.
 * - `passive`: never does anything.
 */

import { chooseAction } from "../../battle/ai";
import { costOf, laneOf } from "../../battle/cards";
import { apply, legalActions } from "../../battle/engine";
import { mulberry32 } from "../../battle/rng";
import type {
  Action,
  BattleEvent,
  BattleState,
  FactionId,
  SlotIndex,
} from "../../battle/types";
import { publicView } from "../../battle/view";
import { commanderMove, matchCommander, type Match } from "../../match";
import { drillMatch, type DrillFight } from "../drills";

export interface TrainingBot {
  act(state: BattleState): Action;
  /** What the enemy just did. */
  see?(before: BattleState, events: readonly BattleEvent[]): void;
}
export type BotKind = "sensible" | "careless" | "simple" | "passive";

function careless(seed: number): TrainingBot {
  const random = mulberry32(seed ^ 0x9e37);
  return {
    act(state) {
      const actions = legalActions(state);
      const { hand } = state.sides.player;
      const cost = (a: Action) => {
        if (a.type !== "deploy" && a.type !== "order") return -1;
        const card = hand.find((c) => c.uid === a.card);
        return card ? costOf(card.unit) : -1;
      };
      const top = Math.max(...actions.map(cost));
      const plays = actions.filter((a) => top >= 0 && cost(a) === top);
      if (plays.length > 0) return plays[Math.floor(random() * plays.length)];
      return (
        actions.find((a) => a.type === "attack") ??
        actions.find((a) => a.type === "gun") ?? { type: "end" }
      );
    },
  };
}

function simple(): TrainingBot {
  return {
    act(state) {
      const { hand, board } = state.sides.player;
      const foes = state.sides.enemy.board;
      const actions = legalActions(state);
      const costOfCard = (uid: number) =>
        costOf(hand.find((c) => c.uid === uid)!.unit);
      const score = (a: Action) =>
        a.type === "deploy" && a.slot < 3 && !board[a.slot]
          ? costOfCard(a.card) * 2 + (foes[a.slot] ? 1 : 0)
          : -1;
      const best = actions.reduce<Action | null>(
        (top, a) => (score(a) > (top ? score(top) : -1) ? a : top),
        null
      );
      return (
        best ?? actions.find((a) => a.type === "attack") ?? { type: "end" }
      );
    },
  };
}

function sensible(): TrainingBot {
  const ghosts = new Set<number>();
  const tried = new Set<SlotIndex>();
  return {
    see(before, events) {
      const { board } = publicView(before, "player").sides.enemy;
      for (const e of events) {
        if (e.type !== "attack" || e.side !== "enemy") continue;
        if (e.from !== "walker" && board[e.from] === null) {
          ghosts.add(laneOf(e.from));
        }
      }
      tried.clear();
    },
    act(state) {
      const view = publicView(state, "player");
      const { hand, board } = state.sides.player;
      const theirs = view.sides.enemy.board;
      const cardOf = (uid: number) => hand.find((c) => c.uid === uid)?.unit;
      const isReady = (lane: number) =>
        board.some(
          (m, i) =>
            m &&
            laneOf(i as SlotIndex) === lane &&
            !m.deployedThisTurn &&
            !m.hasAttacked &&
            m.atk > 0
        );
      for (const a of ghosts.size > 0 ? legalActions(state) : []) {
        if (a.type !== "order") continue;
        const card = cardOf(a.card);
        if (card === "scan" && a.target.kind === "lane") {
          if (ghosts.delete(a.target.lane)) return a;
        }
        if (card === "flare" && a.target.kind === "mech") {
          const { slot } = a.target;
          const lane = laneOf(slot);
          if (ghosts.has(lane) && isReady(lane) && !theirs[slot]) {
            if (tried.has(slot)) continue;
            tried.add(slot);
            return a;
          }
        }
      }
      const action = chooseAction(view);
      // It never lights an empty slot on a whim.
      const isWaste =
        action.type === "order" &&
        action.target.kind === "mech" &&
        cardOf(action.card) === "flare" &&
        !theirs[action.target.slot];
      return isWaste ? { type: "end" } : action;
    },
  };
}

const BOTS: Readonly<Record<BotKind, (seed: number) => TrainingBot>> = {
  sensible,
  careless,
  simple,
  passive: () => ({ act: () => ({ type: "end" }) }),
};

/** More rounds than this and nobody won. */
const MAX_ROUNDS = 40;

/** Plays a training match out; `onRound` sees the board after each round. */
export function playMatch(
  match: Match,
  kind: BotKind,
  onRound?: (state: BattleState, round: number) => void
): BattleState {
  const commander = matchCommander(match);
  const bot = BOTS[kind](match.battle.seed);
  let state = match.battle;
  while (!state.winner && state.round <= MAX_ROUNDS) {
    const before = state;
    const isYours = before.active === "player";
    const result = apply(
      before,
      isYours ? bot.act(before) : commanderMove(before, commander)
    );
    if (!isYours) bot.see?.(before, result.events);
    state = result.state;
    if (!isYours && state.active === "player") onRound?.(state, before.round);
  }
  return state;
}

export interface TrainingResult {
  /** Battles won, 0 to 1. */
  wins: number;
  /** Rounds a battle took, on average. */
  rounds: number;
  /** Mechs standing after rounds 1 to 4, on average: yours and theirs. */
  standing: readonly { yours: number; theirs: number }[];
}

const WATCHED_ROUNDS = 4;

function mechsOf(state: BattleState, side: "player" | "enemy"): number {
  return state.sides[side].board.filter(Boolean).length;
}

/** Plays one fight of training `games` times. */
export function playDrills(
  index: number,
  faction: FactionId,
  kind: BotKind,
  fight: DrillFight = {},
  games = 100
): TrainingResult {
  let wins = 0;
  let rounds = 0;
  const seen = Array.from({ length: WATCHED_ROUNDS }, () => ({
    n: 0,
    yours: 0,
    theirs: 0,
  }));
  for (let i = 1; i <= games; i += 1) {
    const match = drillMatch(i * 7919, index, faction, fight);
    const end = playMatch(match, kind, (state, round) => {
      const at = seen[round - 1];
      if (!at) return;
      at.n += 1;
      at.yours += mechsOf(state, "player");
      at.theirs += mechsOf(state, "enemy");
    });
    if (end.winner === "player") wins += 1;
    rounds += end.round;
  }
  return {
    wins: wins / games,
    rounds: rounds / games,
    standing: seen
      .filter(({ n }) => n > 0)
      .map(({ n, yours, theirs }) => ({
        yours: yours / n,
        theirs: theirs / n,
      })),
  };
}
