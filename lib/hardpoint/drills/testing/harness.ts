/**
 * Plays drills with bots, for the drill tests: a sensible player (the AI
 * at its sharpest) and one who never does anything.
 */

import { chooseAction } from "../../battle/ai";
import { type Bot, playGame } from "../../battle/testing/bots";
import type { FactionId } from "../../battle/types";
import { publicView } from "../../battle/view";
import { commanderMove, matchCommander } from "../../match";
import { drillMatch } from "../drills";

export const sensibleBot: Bot = (state) =>
  chooseAction(publicView(state, state.active));

export const passiveBot: Bot = () => ({ type: "end" });

/** Plays drill `index` as `faction` with `player` against its commander. */
export function playDrill(
  index: number,
  faction: FactionId,
  player: Bot,
  seed = 1
) {
  const match = drillMatch(seed, index, faction);
  const commander = matchCommander(match);
  const enemy: Bot = (s) => commanderMove(s, commander);
  return playGame(match.battle, { player, enemy }, 40);
}
