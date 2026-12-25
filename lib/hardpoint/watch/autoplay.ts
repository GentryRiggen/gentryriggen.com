/**
 * Plays a battle to its end with the computer on both sides, keeping its
 * moves as the board does (the test hooks: a finished battle to watch back
 * without playing one by hand). Pure.
 */

import { chooseAction } from "../battle/ai";
import { logMove, NO_LOG } from "../battle/battleLog";
import { apply } from "../battle/engine";
import { hitsTaken } from "../battle/hitLog";
import { publicView } from "../battle/view";
import { commanderMove, type Match, matchCommander } from "../match";
import { withBattle } from "../retry";

/** More moves than any battle has. */
const MAX_MOVES = 3000;

export function autoplay(match: Match): Match {
  let m = match;
  for (let i = 0; i < MAX_MOVES && !m.battle.winner; i += 1) {
    const before = m.battle;
    const action =
      before.active === "player"
        ? chooseAction(publicView(before, "player"))
        : commanderMove(before, matchCommander(m));
    const { state, events } = apply(before, action);
    const log = logMove(m.log ?? NO_LOG, {
      best: null,
      hits: hitsTaken(before, events),
      round: before.round,
      played: { before, action, events },
    });
    m = withBattle({ ...m, log }, state);
  }
  return m;
}
