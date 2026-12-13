import { NO_PERKS } from "../../battle/perks";
import { COMMANDERS, ELITES } from "../commanders";
import {
  MODULES,
  MODULE_IDS,
  MODULE_PICKS,
  MODULE_RULES,
  greedyModule,
  offerModules,
  perksOf,
} from "../modules";
import {
  RUN,
  finishBattle,
  newRun,
  nodeAt,
  startBattle,
  takeModule,
  takeReward,
} from "../run";
import { enterFight, ladderRun } from "../testing/runs";
import type { RunState } from "../types";

/** Ends the battle in progress as a win, the Walker at `hull`. */
function win(run: RunState, hull = 12): RunState {
  const battle = JSON.parse(JSON.stringify(run.battle));
  battle.winner = "player";
  battle.sides.player.walker = hull;
  return finishBattle({ ...run, battle });
}

describe("the modules", () => {
  it("are about a dozen, each with a name, plain words and a perk", () => {
    expect(MODULE_IDS.length).toBeGreaterThanOrEqual(10);
    const names = new Set(MODULE_IDS.map((id) => MODULES[id].name));
    expect(names.size).toBe(MODULE_IDS.length);
    for (const id of MODULE_IDS) {
      const def = MODULES[id];
      expect(def.id).toBe(id);
      expect(def.name.split(" ").length).toBeLessThanOrEqual(2);
      expect(def.effect.length).toBeLessThanOrEqual(80);
      // Each switches on something.
      expect(perksOf([id])).not.toEqual(NO_PERKS);
    }
  });

  it("each switches on a different hook", () => {
    const hooks = MODULE_IDS.map((id) => Object.keys(MODULES[id].perks)[0]);
    expect(new Set(hooks).size).toBe(MODULE_IDS.length);
  });

  it("add up into perks", () => {
    expect(perksOf(["hotBarrels", "scrapShield"])).toMatchObject({
      firstShotBonus: MODULE_RULES.hotBarrels,
      walkerShield: MODULE_RULES.shieldHits,
    });
  });

  it("are offered seeded, never one you have", () => {
    const a = offerModules(5, ["hotBarrels"], 3);
    expect(a).toHaveLength(3);
    expect(a).not.toContain("hotBarrels");
    expect(new Set(a).size).toBe(3);
    expect(offerModules(5, ["hotBarrels"], 3)).toEqual(a);
    expect(offerModules(5, MODULE_IDS.slice(1), 3)).toEqual([MODULE_IDS[0]]);
  });

  it("the greedy pick takes the highest value", () => {
    const best = [...MODULE_IDS].sort(
      (a, b) => MODULES[b].value - MODULES[a].value
    )[0];
    expect(greedyModule(MODULE_IDS)).toBe(best);
    expect(greedyModule([])).toBeNull();
  });
});

describe("modules in a run", () => {
  it("a run opens on a pick of two starter modules", () => {
    const run = newRun(12);
    expect(run.phase).toBe("module");
    expect(run.moduleOffer).toHaveLength(MODULE_PICKS.start);
    expect(newRun(12).moduleOffer).toEqual(run.moduleOffer);
    // No fighting before it is fitted.
    expect(startBattle(run)).toBe(run);
    const fitted = takeModule(run, run.moduleOffer![1]);
    expect(fitted).toMatchObject({
      phase: "map",
      modules: [run.moduleOffer![1]],
      moduleOffer: null,
    });
  });

  it("refuses a module that wasn't offered", () => {
    const run = newRun(12);
    const other = MODULE_IDS.find((id) => !run.moduleOffer!.includes(id))!;
    expect(takeModule(run, other)).toBe(run);
    expect(takeModule(ladderRun(12), run.moduleOffer![0])).toEqual(
      ladderRun(12)
    );
  });

  it("only elite wins drop a module pick (rows 2 and 4 on the ladder)", () => {
    expect(COMMANDERS.some((c) => c.isElite)).toBe(false);
    expect(Object.values(ELITES).every((c) => c?.isElite)).toBe(true);
    let run = ladderRun(3);
    const picks: number[] = [];
    while (run.stage < RUN.rows - 1) {
      run = win(enterFight(run));
      run = takeReward(run, { index: 0, unit: "scout" });
      if (run.phase === "module") {
        picks.push(run.stage);
        expect(run.moduleOffer).toHaveLength(MODULE_PICKS.elite);
        expect(nodeAt(run, run.stage - 1)?.kind).toBe("elite");
        run = takeModule(run, run.moduleOffer![0]);
      }
      expect(run.phase).toBe("map");
    }
    expect(picks).toEqual([2, 4]);
    expect(run.modules).toHaveLength(2);
    // The boss ends the run: no pick.
    expect(win(enterFight(run)).phase).toBe("over");
  });

  it("each side's modules reach the battle as perks", () => {
    const run = {
      ...ladderRun(8),
      stage: 5,
      path: [0, 0, 0, 0, 0],
      modules: ["hotBarrels" as const],
    };
    const battle = enterFight(run).battle!;
    expect(battle.sides.player.perks).toEqual(perksOf(["hotBarrels"]));
    expect(battle.sides.enemy.perks).toEqual(perksOf(COMMANDERS[5].modules));
    expect(battle.sides.enemy.shield).toBe(1);
  });

  it("Spare Parts mends more after each win", () => {
    const plain = win(enterFight(ladderRun(4)), 6);
    const spare = win(
      enterFight({ ...ladderRun(4), modules: ["spareParts"] }),
      6
    );
    expect(spare.walker - plain.walker).toBe(MODULE_RULES.spareParts);
  });

  it("every commander but the first has an innate module", () => {
    expect(COMMANDERS[0].modules).toEqual([]);
    for (const c of COMMANDERS.slice(1)) {
      expect(c.modules).toHaveLength(1);
      expect(MODULE_IDS).toContain(c.modules[0]);
    }
  });
});
