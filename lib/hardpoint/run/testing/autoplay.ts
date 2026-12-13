import { aiBot, playGame } from "../../battle/testing/bots";
import { RUN, finishBattle, greedyPick, startBattle, takeReward } from "../run";
import type { RunState } from "../types";

/**
 * Plays a whole run with the AI on both sides and greedy reward picks.
 * Returns the finished run (phase "over"). `onBattle` hears each battle's
 * start: its stage and the Walker's hull going in.
 */
export function autoplayRun(
  start: RunState,
  onBattle?: (stage: number, walker: number) => void
): RunState {
  let run = start;
  for (let guard = 0; run.phase !== "over" && guard < RUN.battles * 3;) {
    guard += 1;
    if (run.phase === "ladder") {
      onBattle?.(run.stage, run.walker);
      run = startBattle(run);
    }
    if (run.phase === "battle" && run.battle) {
      let battle = run.battle;
      if (!battle.winner) {
        battle = playGame(battle, { player: aiBot, enemy: aiBot }).state;
      }
      run = finishBattle({ ...run, battle });
    }
    if (run.phase === "reward") run = takeReward(run, greedyPick(run));
  }
  return run;
}
