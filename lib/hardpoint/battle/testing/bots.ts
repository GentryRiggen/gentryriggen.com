import type { Commander } from "../../commander/commanders";
import { commanderMove } from "../../match";
import { chooseAction } from "../ai";
import { apply, legalActions } from "../engine";
import { mulberry32 } from "../rng";
import type { Action, BattleState, Side } from "../types";
import { publicView } from "../view";

export type Bot = (state: BattleState) => Action;

export const aiBot: Bot = (state) =>
  chooseAction(publicView(state, state.active));

/** Picks any legal action at random (ending the turn included). */
export function randomBot(seed: number): Bot {
  const random = mulberry32(seed);
  return (state) => {
    const actions = legalActions(state);
    return actions[Math.floor(random() * actions.length)];
  };
}

export interface GameResult {
  winner: Side | null;
  rounds: number;
  state: BattleState;
}

/** Plays a whole game. Stops after `maxRounds` (winner null). */
export function playGame(
  state: BattleState,
  bots: Record<Side, Bot>,
  maxRounds = 60
): GameResult {
  let s = state;
  let steps = 0;
  while (!s.winner && s.round <= maxRounds && steps < 5000) {
    s = apply(s, bots[s.active](s)).state;
    steps += 1;
  }
  return { winner: s.winner, rounds: s.round, state: s };
}

/** A commander at their own sharpness (lib/hardpoint/match.ts). */
export function commanderBot(commander: Commander): Bot {
  return (state) => commanderMove(state, commander);
}
