import { TRACK_MAX, UPGRADES } from "../../battle/cards";
import { COMMANDERS, ELITES } from "../commanders";
import { EVENT_IDS } from "../events";
import { type NodeKind, generateMap, reachableNodes } from "../map";
import { MODULE_PICKS } from "../modules";
import {
  RUN,
  chooseNode,
  depotBlock,
  finishBattle,
  foeAt,
  newRun,
  offerCache,
  takeDepot,
  takeModule,
  takeReward,
} from "../run";
import { mixSeed } from "../seed";
import { mapRun } from "../testing/runs";
import type { Reward, RunState } from "../types";

/** A run on its map at row `row`, the next stop forced to be `kind`. */
function before(kind: NodeKind, row = 1, patch: Partial<RunState> = {}) {
  const base = mapRun(2024);
  const path: number[] = [];
  for (let r = 0; r < row; r += 1) {
    path.push(reachableNodes(base.map, path)[0]);
  }
  const index = reachableNodes(base.map, path)[0];
  const rows = base.map.rows.map((nodes, r) =>
    nodes.map((node, i) =>
      r === row && i === index
        ? kind === "event"
          ? { kind, next: node.next, event: EVENT_IDS[0] }
          : { kind, next: node.next }
        : node
    )
  );
  const run: RunState = {
    ...base,
    map: { rows },
    stage: row,
    path,
    walker: 12,
    ...patch,
  };
  return { run, index };
}

function win(run: RunState, hull = 12): RunState {
  const battle = JSON.parse(JSON.stringify(run.battle));
  battle.winner = "player";
  battle.sides.player.walker = hull;
  return finishBattle({ ...run, battle });
}

describe("a new run", () => {
  it("draws its map from its seed, and starts at the bottom", () => {
    const run = newRun(77);
    expect(run.map).toEqual(newRun(77).map);
    expect(run.map).toEqual(generateMap(mixSeed(77, 11)));
    expect(run.map).not.toEqual(newRun(78).map);
    expect(run.path).toEqual([]);
    expect(run.event).toBeNull();
  });
});

describe("taking a stop", () => {
  it("only a reachable one, and only on the map", () => {
    const run = mapRun(9);
    const reach = reachableNodes(run.map, run.path);
    expect(chooseNode(run, run.map.rows[0].length)).toBe(run);
    expect(chooseNode({ ...run, phase: "reward" }, reach[0])).toEqual({
      ...run,
      phase: "reward",
    });
    const next = chooseNode(run, reach[0]);
    expect(next.path).toEqual([reach[0]]);
    const row1 = reachableNodes(next.map, next.path);
    const blocked = next.map.rows[1]
      .map((_, i) => i)
      .find((i) => !row1.includes(i));
    if (blocked !== undefined) {
      const back = win(next);
      const onMap = takeReward(back, { index: 0, unit: "scout" });
      expect(chooseNode(onMap, blocked)).toBe(onMap);
    }
  });

  it("a battle is the row's commander; an elite their elite form", () => {
    for (let row = 1; row < 5; row += 1) {
      const battle = before("battle", row);
      const fight = chooseNode(battle.run, battle.index);
      expect(fight.phase).toBe("battle");
      expect(foeAt(fight)).toBe(COMMANDERS[row]);
      expect(fight.battle!.sides.enemy.walker).toBe(COMMANDERS[row].walker);
      const elite = before("elite", row);
      const tough = chooseNode(elite.run, elite.index);
      const form = ELITES[COMMANDERS[row].id]!;
      expect(foeAt(tough)).toBe(form);
      expect(form.isElite).toBe(true);
      expect(form.walker).toBeGreaterThan(COMMANDERS[row].walker);
    }
  });

  it("an elite win gives the reward, then a pick of 3 modules", () => {
    const { run, index } = before("elite", 2);
    const won = win(chooseNode(run, index));
    expect(won).toMatchObject({ phase: "reward", stage: 3 });
    const picked = takeReward(won, { index: 0, unit: "scout" });
    expect(picked.phase).toBe("module");
    expect(picked.moduleOffer).toHaveLength(MODULE_PICKS.elite);
    expect(takeModule(picked, picked.moduleOffer![0])).toMatchObject({
      phase: "map",
      stage: 3,
    });
  });

  it("a plain win goes back to the map, one row up", () => {
    const { run, index } = before("battle", 2);
    const won = win(chooseNode(run, index));
    expect(takeReward(won, { index: 0, unit: "scout" })).toMatchObject({
      phase: "map",
      stage: 3,
    });
  });

  it("the boss is always Warlord Kessra, and beating her wins the run", () => {
    const base = mapRun(55);
    // Walk any real path to the top row.
    const path: number[] = [];
    for (let r = 0; r < 5; r += 1) path.push(reachableNodes(base.map, path)[0]);
    const atTop: RunState = { ...base, stage: 5, path };
    expect(reachableNodes(atTop.map, atTop.path)).toEqual([0]);
    const boss = chooseNode(atTop, 0);
    expect(foeAt(boss)).toBe(COMMANDERS[5]);
    expect(foeAt(boss).isBoss).toBe(true);
    expect(win(boss)).toMatchObject({
      phase: "over",
      result: "won",
      stage: RUN.rows,
    });
  });

  it("an event opens with the node's event", () => {
    const { run, index } = before("event", 1);
    const at = chooseNode(run, index);
    expect(at).toMatchObject({
      phase: "event",
      stage: 1,
      event: { id: EVENT_IDS[0], outcome: null },
    });
  });
});

describe("a supply cache", () => {
  it("is a free pick of 2, no fight: a small Recruit and one other", () => {
    const { run, index } = before("cache", 2);
    const cache = chooseNode(run, index);
    expect(cache).toMatchObject({ phase: "reward", stage: 3, battle: null });
    const offers = cache.rewards as Reward[];
    expect(offers).toHaveLength(2);
    const recruit = offers.find((o) => o.kind === "recruit");
    expect(recruit).toMatchObject({ units: expect.any(Array) });
    expect(
      (recruit as Extract<Reward, { kind: "recruit" }>).units
    ).toHaveLength(RUN.cacheRecruitChoices);
    const units = (recruit as Extract<Reward, { kind: "recruit" }>).units;
    const index2 = offers.indexOf(recruit!);
    expect(takeReward(cache, { index: index2, unit: units[0] }).phase).toBe(
      "map"
    );
  });

  it("only offers first-step upgrades, and a smaller repair", () => {
    for (let seed = 1; seed <= 80; seed += 1) {
      const { run } = before("cache", 1);
      // Half the deck already part-upgraded.
      const deck = run.deck.map((c, i) =>
        i % 2 === 0
          ? { ...c, guns: Math.min(c.guns + 1, UPGRADES.maxSteps) }
          : c
      );
      const at: RunState = { ...run, seed, deck, stage: 2 };
      for (const offer of offerCache(at)) {
        if (offer.kind === "upgrade") {
          const card = deck.find((c) => c.id === offer.cardId)!;
          expect(card[offer.track]).toBe(0);
        }
        if (offer.kind === "repair") expect(offer.amount).toBe(RUN.cacheRepair);
      }
    }
  });
});

describe("a depot", () => {
  const atDepot = (patch: Partial<RunState> = {}) => {
    const { run, index } = before("depot", 2, patch);
    return chooseNode(run, index);
  };

  it("opens on the depot, and one job moves on to the map", () => {
    const depot = atDepot();
    expect(depot).toMatchObject({ phase: "depot", stage: 2 });
    expect(takeDepot(depot, { kind: "repair" })).toMatchObject({
      phase: "map",
      stage: 3,
      walker: Math.min(RUN.walkerMax, 12 + RUN.depotRepair),
    });
  });

  it("repairs never past max, and not at all when whole", () => {
    const whole = atDepot({ walker: RUN.walkerMax });
    expect(depotBlock(whole, "repair")).not.toBeNull();
    expect(takeDepot(whole, { kind: "repair" })).toBe(whole);
    expect(takeDepot(atDepot({ walker: 18 }), { kind: "repair" }).walker).toBe(
      RUN.walkerMax
    );
  });

  it("upgrades the card and track you pick, one step", () => {
    const depot = atDepot();
    const brawler = depot.deck.find((c) => c.unit === "brawler")!;
    const done = takeDepot(depot, {
      kind: "upgrade",
      cardId: brawler.id,
      track: "plating",
    });
    expect(done.deck.find((c) => c.id === brawler.id)!.plating).toBe(1);
    // A maxed track or a Decoy can't.
    const decoy = depot.deck.find((c) => c.unit === "decoy")!;
    expect(
      takeDepot(depot, { kind: "upgrade", cardId: decoy.id, track: "guns" })
    ).toBe(depot);
    const maxed = {
      ...depot,
      deck: depot.deck.map((c) =>
        c.id === brawler.id ? { ...c, legs: TRACK_MAX.legs } : c
      ),
    };
    expect(
      takeDepot(maxed, { kind: "upgrade", cardId: brawler.id, track: "legs" })
    ).toBe(maxed);
  });

  it("removes the card you pick, but never below 8 cards", () => {
    const depot = atDepot();
    const decoy = depot.deck.find((c) => c.unit === "decoy")!;
    const thinner = takeDepot(depot, { kind: "remove", cardId: decoy.id });
    expect(thinner.deck).toHaveLength(depot.deck.length - 1);
    expect(thinner.deck.some((c) => c.id === decoy.id)).toBe(false);
    const eight = { ...depot, deck: depot.deck.slice(0, RUN.minDeck) };
    expect(depotBlock(eight, "remove")).toMatch(/below 8/);
    expect(takeDepot(eight, { kind: "remove", cardId: eight.deck[0].id })).toBe(
      eight
    );
  });
});
