import { aiBot, playGame } from "../../battle/testing/bots";
import { mulberry32 } from "../../battle/rng";
import { chooseEvent } from "../events";
import { reachableNodes } from "../map";
import {
  RUN,
  chooseNode,
  finishBattle,
  greedyDepot,
  greedyEventChoice,
  greedyModulePick,
  greedyNode,
  greedyPick,
  leaveEvent,
  mixSeed,
  takeDepot,
  takeModule,
  takeReward,
} from "../run";
import type { RunState } from "../types";

/** How the sim's player picks its path: greedy, or a seeded coin. */
export type PathPicker = "greedy" | "random";

/** What a sim heard about a run as it went. */
export interface RunLog {
  /** Each battle's start: its row, the Walker going in, and its node kind. */
  onBattle?: (row: number, walker: number, kind: string) => void;
  /** Each node taken: its row and kind. */
  onNode?: (row: number, kind: string) => void;
}

/**
 * Plays a whole run with the AI on both sides of every battle, and greedy
 * reward, module, depot and event picks; the path greedy or random.
 * Returns the finished run (phase "over").
 */
export function autoplayRun(
  start: RunState,
  log: RunLog = {},
  picker: PathPicker = "greedy"
): RunState {
  let run = start;
  const coin = mulberry32(mixSeed(start.seed, 77));
  for (let guard = 0; run.phase !== "over" && guard < RUN.rows * 6;) {
    guard += 1;
    switch (run.phase) {
      case "module": {
        const id = greedyModulePick(run);
        run = id ? takeModule(run, id) : { ...run, phase: "map" };
        break;
      }
      case "map": {
        const options = reachableNodes(run.map, run.path);
        const index =
          picker === "greedy"
            ? greedyNode(run)
            : options[Math.floor(coin() * options.length)];
        run = chooseNode(run, index);
        const node = run.map.rows[run.path.length - 1][index];
        log.onNode?.(run.path.length - 1, node.kind);
        if (run.phase === "battle") {
          log.onBattle?.(run.stage, run.walker, node.kind);
        }
        break;
      }
      case "battle": {
        let battle = run.battle;
        if (!battle) return run;
        if (!battle.winner) {
          battle = playGame(battle, { player: aiBot, enemy: aiBot }).state;
        }
        run = finishBattle({ ...run, battle });
        break;
      }
      case "reward":
        run = takeReward(run, greedyPick(run));
        break;
      case "depot":
        run = takeDepot(run, greedyDepot(run));
        break;
      case "event": {
        if (!run.event?.outcome) {
          run = chooseEvent(run, greedyEventChoice(run));
        }
        run = leaveEvent(run);
        if (run.phase === "battle")
          log.onBattle?.(run.stage, run.walker, "skirmish");
        break;
      }
    }
  }
  return run;
}
