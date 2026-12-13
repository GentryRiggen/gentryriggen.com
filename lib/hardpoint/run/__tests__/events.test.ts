import { ORDER_IDS, UNIT_IDS, cardDef } from "../../battle/cards";
import { SKIRMISH } from "../commanders";
import { MIN_DECK, weakestMech } from "../deck";
import {
  EVENTS,
  EVENT_IDS,
  EVENT_RULES,
  type EventId,
  choiceBlock,
  chooseEvent,
  hasOpenChoice,
  outcomeLines,
} from "../events";
import { MODULE_IDS, MODULE_PICKS } from "../modules";
import { RUN, finishBattle, foeAt, leaveEvent, takeReward } from "../run";
import { mapRun } from "../testing/runs";
import type { RunState } from "../types";

/** A run standing at event `id` in row 2 (its first stop taken). */
function atEvent(id: EventId, patch: Partial<RunState> = {}): RunState {
  const base = mapRun(4242);
  const index = base.map.rows[0][0].next[0];
  const rows = base.map.rows.map((row, r) =>
    row.map((node, i) =>
      r === 1 && i === index
        ? { ...node, kind: "event" as const, event: id }
        : node
    )
  );
  return {
    ...base,
    map: { rows },
    stage: 1,
    path: [0, index],
    phase: "event",
    event: { id, outcome: null },
    walker: 15,
    ...patch,
  };
}

const R = EVENT_RULES;

describe("events", () => {
  it("there are eight, each with a title, a scene and two choices", () => {
    expect(EVENT_IDS).toHaveLength(8);
    for (const id of EVENT_IDS) {
      const def = EVENTS[id];
      expect(def.id).toBe(id);
      expect(def.title.length).toBeGreaterThan(3);
      expect(def.text.length).toBeGreaterThan(20);
      expect(def.choices).toHaveLength(2);
      for (const choice of def.choices) {
        expect(choice.label.length).toBeGreaterThan(3);
        expect(choice.result.length).toBeGreaterThan(10);
        // A cost is never hidden in the words: it's its own number.
        expect(choice.gain).not.toMatch(/hull\s*-|−\d|-\d/);
      }
    }
  });

  it("every event leaves a way on, even for a battered Walker and a thin deck", () => {
    const thin = mapRun(1).deck.slice(0, MIN_DECK);
    for (const id of EVENT_IDS) {
      const run = atEvent(id, { walker: 1, deck: thin });
      const open = EVENTS[id].choices.some((_, i) => !choiceBlock(run, id, i));
      expect({ id, open }).toEqual({ id, open: true });
    }
  });

  it("a choice that can't be afforded says why, and does nothing", () => {
    const run = atEvent("deserter", { walker: R.deserterPrice });
    expect(choiceBlock(run, "deserter", 0)).toBe(
      `Your Walker needs more than ${R.deserterPrice} hull`
    );
    expect(chooseEvent(run, 0)).toBe(run);
    // Move on is only for when nothing can be taken.
    expect(chooseEvent(run, -1)).toBe(run);
  });

  it("Move on when no choice can be taken", () => {
    const run = atEvent("deserter", {
      walker: 2,
      modules: [...MODULE_IDS],
    });
    const stuck = {
      ...run,
      event: { id: "wreck" as const, outcome: null },
      deck: run.deck.map((c) => ({ ...c, plating: 2 })),
    };
    // Wreck: no mech can take more Plating, and the tow costs 3 hull.
    expect(hasOpenChoice(stuck, "wreck")).toBe(false);
    const on = chooseEvent(stuck, -1);
    expect(on.event?.outcome).toMatchObject({ choice: -1, then: "map" });
    expect(leaveEvent(on)).toMatchObject({ phase: "map", stage: 2 });
  });

  it("is seeded: the same run makes the same choice land the same way", () => {
    for (const id of EVENT_IDS) {
      for (const i of [0, 1]) {
        expect(chooseEvent(atEvent(id), i)).toEqual(
          chooseEvent(atEvent(id), i)
        );
      }
    }
  });

  it("a made choice is final", () => {
    const done = chooseEvent(atEvent("fieldCrew", { walker: 10 }), 0);
    expect(chooseEvent(done, 1)).toBe(done);
  });
});

describe("each event", () => {
  it("wreck: strip it for +1 Plating, or tow it for a mech at 3 hull", () => {
    const run = atEvent("wreck");
    const strip = chooseEvent(run, 0);
    const up = strip.event!.outcome!.upgraded!;
    expect(up.track).toBe("plating");
    const before = run.deck.find((c) => c.id === up.cardId)!;
    const after = strip.deck.find((c) => c.id === up.cardId)!;
    expect(after.plating).toBe(before.plating + 1);
    expect(strip.walker).toBe(15);
    const tow = chooseEvent(run, 1);
    expect(tow.walker).toBe(15 - R.wreckTow);
    expect(tow.deck).toHaveLength(run.deck.length + 1);
    const added = tow.deck[tow.deck.length - 1];
    expect(UNIT_IDS).toContain(added.unit);
    expect(added.id).toBe(run.nextCardId);
    expect(tow.nextCardId).toBe(run.nextCardId + 1);
    expect(leaveEvent(tow)).toMatchObject({ phase: "map", stage: 2 });
  });

  it("deserter: pay 4 hull for a pick of 2 modules, or nothing", () => {
    const run = atEvent("deserter");
    const paid = leaveEvent(chooseEvent(run, 0));
    expect(paid).toMatchObject({ phase: "module", stage: 2 });
    expect(paid.walker).toBe(15 - R.deserterPrice);
    expect(paid.moduleOffer).toHaveLength(MODULE_PICKS.event);
    const away = leaveEvent(chooseEvent(run, 1));
    expect(away).toMatchObject({ phase: "map", stage: 2, walker: 15 });
    expect(away.deck).toEqual(run.deck);
  });

  it("swarm: fight a short skirmish for a reward, or detour for 2 hull", () => {
    const run = atEvent("swarm");
    const fight = leaveEvent(chooseEvent(run, 0));
    expect(fight.phase).toBe("battle");
    expect(fight.stage).toBe(1);
    expect(foeAt(fight)).toBe(SKIRMISH);
    expect(fight.battle!.sides.enemy.walker).toBe(SKIRMISH.walker);
    // Winning it: a full reward pick, then the map.
    const battle = JSON.parse(JSON.stringify(fight.battle));
    battle.winner = "player";
    battle.sides.player.walker = 10;
    const won = finishBattle({ ...fight, battle });
    expect(won).toMatchObject({ phase: "reward", stage: 2 });
    expect(won.rewards).toHaveLength(3);
    expect(takeReward(won, { index: 0, unit: "scout" }).phase).toBe("map");
    const detour = leaveEvent(chooseEvent(run, 1));
    expect(detour).toMatchObject({ phase: "map", walker: 15 - R.swarmDetour });
  });

  it("ammo dump: +1 Guns for 2 hull, or patch up 3", () => {
    const run = atEvent("ammoDump", { walker: 10 });
    const grab = chooseEvent(run, 0);
    expect(grab.walker).toBe(10 - R.ammoGrab);
    const up = grab.event!.outcome!.upgraded!;
    expect(up.track).toBe("guns");
    expect(grab.deck.find((c) => c.id === up.cardId)!.guns).toBe(
      run.deck.find((c) => c.id === up.cardId)!.guns + 1
    );
    expect(chooseEvent(run, 1).walker).toBe(10 + R.ammoPatch);
    // Never past the max.
    expect(chooseEvent({ ...run, walker: 19 }, 1).walker).toBe(20);
  });

  it("field crew: patch +5, or +2 max hull for the run", () => {
    const run = atEvent("fieldCrew", { walker: 10 });
    expect(chooseEvent(run, 0).walker).toBe(10 + R.crewPatch);
    const armour = chooseEvent(run, 1);
    expect(armour.walkerMax).toBe(RUN.walkerMax + R.crewArmour);
    expect(armour.walker).toBe(10 + R.crewArmour);
  });

  it("supply train: raid it for an order at 2 hull, or let it pass", () => {
    const run = atEvent("supplyTrain");
    const raid = chooseEvent(run, 0);
    expect(raid.walker).toBe(15 - R.trainRaid);
    expect(ORDER_IDS).toContain(raid.deck[raid.deck.length - 1].unit);
    expect(chooseEvent(run, 1).deck).toEqual(run.deck);
  });

  it("scrap trader: trade the weakest mech for 2 hull, never below 8 cards", () => {
    const run = atEvent("scrapTrader", { walker: 10 });
    const weakest = weakestMech(run.deck)!;
    expect(cardDef(weakest.unit).name).toBe("Holo Decoy");
    const traded = chooseEvent(run, 0);
    expect(traded.deck).toHaveLength(run.deck.length - 1);
    expect(traded.deck.some((c) => c.id === weakest.id)).toBe(false);
    expect(traded.walker).toBe(10 + R.traderRepair);
    const thin = { ...run, deck: run.deck.slice(0, MIN_DECK) };
    expect(choiceBlock(thin, "scrapTrader", 0)).toMatch(/below 8/);
  });

  it("distress call: a Spotter for 2 hull, or silence", () => {
    const run = atEvent("distress");
    const answered = chooseEvent(run, 0);
    expect(answered.walker).toBe(15 - R.distressCost);
    expect(answered.deck[answered.deck.length - 1].unit).toBe("spotter");
    expect(chooseEvent(run, 1)).toMatchObject({ walker: 15, deck: run.deck });
  });

  it("every choice's outcome reads back as plain lines", () => {
    for (const id of EVENT_IDS) {
      for (const i of [0, 1]) {
        const run = atEvent(id, { walker: 12 });
        const done = chooseEvent(run, i);
        const outcome = done.event!.outcome!;
        const lines = outcomeLines(outcome, done.deck);
        const hull = outcome.hullTo - outcome.hullFrom;
        if (hull < 0) expect(lines).toContain(`Walker −${-hull} hull`);
        if (hull > 0) expect(lines).toContain(`Walker +${hull} hull`);
        for (const unit of outcome.added) {
          expect(lines).toContain(`New card: ${cardDef(unit).name}`);
        }
        if (outcome.upgraded) {
          const { cardId, track } = outcome.upgraded;
          const card = done.deck.find((c) => c.id === cardId)!;
          const word = track === "guns" ? "Guns" : "Plating";
          expect(lines).toContain(`+1 ${word}: ${cardDef(card.unit).name}`);
        }
      }
    }
  });
});
