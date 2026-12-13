import {
  STARTER_DECK,
  TRACK_MAX,
  UPGRADES,
  upgradeSteps,
} from "../../battle/cards";
import { COMMANDERS } from "../commanders";
import {
  RUN,
  finishBattle,
  isBetterRun,
  newRun,
  offerRewards,
  startBattle,
  takeReward,
  upgradeTracks,
  upgraded,
} from "../run";
import type { Reward, RunState } from "../types";

/** The run with its battle ended: `winner` won, the player's Walker at `hull`. */
function endBattle(run: RunState, winner: "player" | "enemy", hull = 12) {
  const battle = JSON.parse(JSON.stringify(run.battle));
  battle.winner = winner;
  battle.sides.player.walker = winner === "player" ? hull : 0;
  battle.sides.enemy.lost = 3;
  battle.sides.player.lost = 2;
  return finishBattle({ ...run, battle });
}

function winTo(stage: number, hull = 12): RunState {
  let run = newRun(42);
  while (run.stage < stage) {
    run = endBattle(startBattle(run), "player", hull);
    if (run.phase === "reward")
      run = takeReward(run, { index: 0, unit: "scout" });
  }
  return run;
}

describe("a run", () => {
  it("starts on the ladder with the starter deck and a full Walker", () => {
    const run = newRun(7);
    expect(run).toMatchObject({ stage: 0, phase: "ladder", walker: 20 });
    expect(run.deck.map((c) => c.unit)).toEqual([...STARTER_DECK]);
    expect(new Set(run.deck.map((c) => c.id)).size).toBe(run.deck.length);
    expect(JSON.parse(JSON.stringify(run))).toEqual(run);
  });

  it("fights each commander with both decks and the carried Walker", () => {
    const run = startBattle({ ...newRun(7), walker: 13 });
    expect(run.phase).toBe("battle");
    expect(run.battle?.sides.player.walker).toBe(13);
    expect(run.battle?.sides.enemy.walker).toBe(COMMANDERS[0].walker);
    expect(startBattle({ ...newRun(7), walker: 13 })).toEqual(run);
  });

  it("the boss brings a 28-hull Walker", () => {
    const boss = startBattle(winTo(5));
    expect(boss.stage).toBe(5);
    expect(boss.battle?.sides.enemy.walker).toBe(28);
    expect(COMMANDERS[5].isBoss).toBe(true);
  });

  it("a win carries hull (plus the patch-up), counts stats and offers rewards", () => {
    const run = endBattle(startBattle(newRun(7)), "player", 9);
    expect(run).toMatchObject({
      stage: 1,
      phase: "reward",
      walker: 9 + RUN.patchUp,
      battle: null,
      stats: { battlesWon: 1, mechsDestroyed: 3, mechsLost: 2 },
    });
    expect(run.rewards).toHaveLength(3);
  });

  it("a loss ends the run", () => {
    const run = endBattle(startBattle(newRun(7)), "enemy");
    expect(run).toMatchObject({ phase: "over", result: "lost", walker: 0 });
  });

  it("winning the sixth battle wins the run", () => {
    const run = endBattle(startBattle(winTo(5)), "player");
    expect(run).toMatchObject({ phase: "over", result: "won", stage: 6 });
    expect(run.stats.battlesWon).toBe(6);
  });
});

describe("rewards", () => {
  const afterWin = (hull: number) =>
    endBattle(startBattle(newRun(99)), "player", hull);

  it("are seeded: the same run offers the same three", () => {
    expect(afterWin(10).rewards).toEqual(afterWin(10).rewards);
  });

  it("a damaged Walker gets an upgrade, a recruit and a repair", () => {
    const kinds = afterWin(10).rewards?.map((r) => r.kind);
    expect(kinds).toEqual(["upgrade", "recruit", "repair"]);
  });

  it("a full Walker gets two different upgrades and a recruit", () => {
    const run = afterWin(RUN.walkerMax);
    const offers = run.rewards as Reward[];
    expect(offers.map((r) => r.kind)).toEqual([
      "upgrade",
      "upgrade",
      "recruit",
    ]);
    expect(offers[0]).not.toEqual(offers[1]);
  });

  it("repair adds hull up to the max", () => {
    const run = afterWin(10);
    const index = run.rewards!.findIndex((r) => r.kind === "repair");
    expect(takeReward(run, { index }).walker).toBe(
      Math.min(RUN.walkerMax, 10 + RUN.patchUp + RUN.repair)
    );
    expect(takeReward(run, { index }).phase).toBe("ladder");
  });

  it("recruit adds the chosen offered unit with a new id", () => {
    const run = afterWin(10);
    const index = run.rewards!.findIndex((r) => r.kind === "recruit");
    const offer = run.rewards![index] as Extract<Reward, { kind: "recruit" }>;
    expect(offer.units).toHaveLength(3);
    const next = takeReward(run, { index, unit: offer.units[1] });
    expect(next.deck).toHaveLength(run.deck.length + 1);
    expect(next.deck.at(-1)).toMatchObject({
      unit: offer.units[1],
      id: run.nextCardId,
    });
    const other = (
      ["scout", "decoy", "brawler", "lancer", "artillery"] as const
    ).find((u) => !offer.units.includes(u));
    expect(takeReward(run, { index, unit: other })).toBe(run);
  });

  it("upgrade climbs one step on one card; tracks stop at the max", () => {
    const run = afterWin(10);
    const index = run.rewards!.findIndex((r) => r.kind === "upgrade");
    const offer = run.rewards![index] as Extract<Reward, { kind: "upgrade" }>;
    const next = takeReward(run, { index });
    const card = next.deck.find((c) => c.id === offer.cardId)!;
    expect(card[offer.track]).toBe(1);
    expect(next.deck.filter((c) => upgradeSteps(c) > 0)).toHaveLength(1);
    const max = TRACK_MAX[offer.track];
    const maxed = { ...card, [offer.track]: max };
    expect(upgraded(maxed, offer.track)[offer.track]).toBe(max);
    const stuck = {
      ...run,
      deck: run.deck.map((c) => (c.id === card.id ? maxed : c)),
    };
    expect(takeReward(stuck, { index })).toBe(stuck);
  });

  it("never offers to upgrade a Decoy", () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const run = endBattle(startBattle(newRun(seed)), "player", RUN.walkerMax);
      for (const r of run.rewards ?? []) {
        if (r.kind !== "upgrade") continue;
        expect(run.deck.find((c) => c.id === r.cardId)?.unit).not.toBe("decoy");
      }
    }
  });
});

describe("upgrade offers", () => {
  it("are always takeable, even when most tracks are maxed", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const base = endBattle(startBattle(newRun(seed)), "player", 10);
      // Max out a different share of the deck each time.
      const deck = base.deck.map((c, i) =>
        (i + seed) % 3 === 0
          ? { ...c, guns: UPGRADES.maxSteps, plating: UPGRADES.maxSteps }
          : (i + seed) % 3 === 1
            ? { ...c, guns: UPGRADES.maxSteps, legs: TRACK_MAX.legs }
            : c
      );
      const run = { ...base, deck };
      for (const [index, r] of offerRewards(run).entries()) {
        if (r.kind !== "upgrade") continue;
        const card = deck.find((c) => c.id === r.cardId)!;
        expect(upgradeTracks(card)).toContain(r.track);
        const next = takeReward(
          { ...run, rewards: offerRewards(run) },
          {
            index,
          }
        );
        expect(next.phase).toBe("ladder");
      }
    }
  });

  it("a deck with nothing left to upgrade gets no upgrade offers", () => {
    const base = endBattle(startBattle(newRun(3)), "player", 10);
    const deck = base.deck.map((c) => ({
      ...c,
      guns: UPGRADES.maxSteps,
      plating: UPGRADES.maxSteps,
      legs: TRACK_MAX.legs,
    }));
    const offers = offerRewards({ ...base, deck });
    expect(offers.map((r) => r.kind)).toEqual(["recruit", "repair"]);
  });
});

describe("best run", () => {
  it("prefers a win, then more battles, then more kills", () => {
    const run = (won: boolean, battlesWon: number, mechsDestroyed: number) => ({
      won,
      battlesWon,
      mechsDestroyed,
    });
    expect(isBetterRun(run(false, 1, 0), null)).toBe(true);
    expect(isBetterRun(run(true, 6, 1), run(false, 5, 99))).toBe(true);
    expect(isBetterRun(run(false, 3, 0), run(false, 2, 40))).toBe(true);
    expect(isBetterRun(run(false, 3, 5), run(false, 3, 6))).toBe(false);
  });
});
