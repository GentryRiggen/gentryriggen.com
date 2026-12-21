import {
  ARSENAL,
  isArsenal,
  isCombo,
  ORDERS,
  UNITS,
  UNIT_IDS,
  factionOf,
  glyphCells,
  isInPool,
  poolOf,
  reachableSlots,
  unitsCosting,
} from "../cards";
import { FACTION_IDS } from "../factions";
import { apply, isLegal, legalActions, orderTargets } from "../engine";
import { battle, card, mech } from "../testing/fixtures";
import type { Action, BattleState, SlotIndex, UnitId } from "../types";
import { publicView } from "../view";

function attackTargets(state: BattleState, from: SlotIndex) {
  return legalActions(state)
    .filter(
      (a): a is Extract<Action, { type: "attack" }> =>
        a.type === "attack" && a.from === from
    )
    .map((a) => (a.target.kind === "walker" ? "walker" : a.target.slot));
}

describe("the 0.14.0 cards", () => {
  it("each belong to one pool", () => {
    expect(
      Object.fromEntries(
        (
          ["militia", "bulwark", "mortar", "shade", "picket", "flare"] as const
        ).map((id) => [id, factionOf(id)])
      )
    ).toEqual({
      militia: "neutral",
      bulwark: "brass",
      mortar: "brass",
      shade: "quiet",
      picket: "overwatch",
      flare: "neutral",
    });
  });

  it.each(["militia", "bulwark", "picket", "mortar", "shade"] as UnitId[])(
    "a %s lands with its own card's attack and hull",
    (unit) => {
      const s = battle();
      s.sides.player.hand = [card(700, unit)];
      const slot = UNITS[unit].deploy === "back" ? 3 : 0;
      const after = apply(s, { type: "deploy", card: 700, slot }).state;
      expect(after.sides.player.board[slot]).toMatchObject({
        unit,
        atk: UNITS[unit].atk,
        hull: UNITS[unit].hull,
        maxHull: UNITS[unit].hull,
      });
    }
  );
});

describe("Mortar", () => {
  it("lobs at the front of any lane, never a back slot", () => {
    const enemy = [
      mech("scout"),
      null,
      null,
      mech("brawler"),
      mech("brawler"),
      mech("brawler"),
    ];
    // Lane 0's back is guarded; lanes 1 and 2 have open backs it still skips.
    expect(reachableSlots(UNITS.mortar.pattern, 1, enemy)).toEqual([0]);
    const s = battle(
      { 4: mech("mortar") },
      { 0: mech("scout"), 2: mech("brawler"), 4: mech("brawler") }
    );
    expect(attackTargets(s, 4)).toEqual([0, 2]);
    expect(glyphCells(UNITS.mortar.pattern, 1)).toEqual([
      "hit",
      "hit",
      "hit",
      "none",
      "none",
      "none",
    ]);
  });

  it("fires at the Walker only down its own clear lane", () => {
    const s = battle({ 4: mech("mortar") }, { 0: mech("scout") });
    expect(attackTargets(s, 4)).toEqual([0, "walker"]);
    const blocked = battle({ 4: mech("mortar") }, { 4: mech("scout") });
    expect(attackTargets(blocked, 4)).toEqual([]);
  });

  it("deploys to the back row only", () => {
    const s = battle();
    s.sides.player.hand = [card(700, "mortar")];
    const slots = legalActions(s).flatMap((a) =>
      a.type === "deploy" && a.card === 700 ? [a.slot] : []
    );
    expect(slots).toEqual([3, 4, 5]);
  });
});

describe("Picket", () => {
  it("snipes: nothing can hit it back", () => {
    const s = battle(
      { 0: mech("picket") },
      { 0: mech("brawler", { hull: 9, maxHull: 9 }) }
    );
    const { state, events } = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(UNITS.picket.pattern?.remote).toBe(true);
    expect(events.some((e) => e.type === "returnFire")).toBe(false);
    expect(state.sides.player.board[0]?.hull).toBe(UNITS.picket.hull);
    expect(state.sides.enemy.board[0]?.hull).toBe(9 - UNITS.picket.atk);
  });
});

describe("Shade", () => {
  it("is unseen like a Stalker, even when it fires", () => {
    expect(UNITS.shade.stealth).toBe(true);
    const s = battle({ 0: mech("shade") }, { 0: mech("scout") });
    expect(publicView(s, "enemy").sides.player.board[0]).toBeNull();
    const { state, events } = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(events.some((e) => e.type === "reveal" && e.side === "player")).toBe(
      false
    );
    expect(publicView(state, "enemy").sides.player.board[0]).toBeNull();
  });

  it("is never a card back: a face-down 3 is never a Shade", () => {
    expect(unitsCosting(3)).not.toContain("shade");
    expect(unitsCosting(3, "quiet")).toEqual(["brawler", "ambusher"]);
  });
});

describe("Flare", () => {
  /** A board with a face-up mech, a card back and an unseen Stalker. */
  function flareState(): BattleState {
    const s = battle(
      {},
      {
        0: mech("brawler", { revealed: true }),
        1: mech("scout"),
        5: mech("stalker"),
      }
    );
    s.sides.player.hand = [card(900, "flare")];
    return s;
  }

  const flare = (slot: SlotIndex): Action => ({
    type: "order",
    card: 900,
    target: { kind: "mech", slot },
  });

  it("aims at any enemy slot that isn't face-up, empty-looking ones too", () => {
    const s = flareState();
    expect(ORDERS.flare.aim).toBe("enemySlot");
    expect(
      orderTargets(publicView(s, "player"), "flare").map((t) =>
        t.kind === "mech" ? t.slot : -1
      )
    ).toEqual([1, 2, 3, 4, 5]);
    expect(isLegal(s, flare(0))).toBe(false);
  });

  it("shows a card back for what it is", () => {
    const { state, events } = apply(flareState(), flare(1));
    expect(events).toContainEqual({
      type: "reveal",
      side: "enemy",
      slot: 1,
      unit: "scout",
    });
    expect(publicView(state, "player").sides.enemy.board[1]).toMatchObject({
      unit: "scout",
    });
    expect(state.sides.player.discard).toEqual([card(900, "flare")]);
    expect(state.sides.player.power).toBe(6 - ORDERS.flare.cost);
  });

  it("finds an unseen Stalker", () => {
    const s = flareState();
    expect(publicView(s, "player").sides.enemy.board[5]).toBeNull();
    const { state } = apply(s, flare(5));
    expect(publicView(state, "player").sides.enemy.board[5]).toMatchObject({
      unit: "stalker",
    });
  });

  it("lights an empty slot for nothing", () => {
    const s = flareState();
    const { state, events } = apply(s, flare(2));
    expect(events.map((e) => e.type)).toEqual(["order"]);
    expect(state.sides.enemy.board).toEqual(s.sides.enemy.board);
  });
});

describe("unitsCosting by faction", () => {
  const costs = [...new Set(UNIT_IDS.map((id) => UNITS[id].cost))];

  it("names only the faction's own and Neutral card backs when it has any", () => {
    expect(unitsCosting(1, "rattlers")).toEqual(["scout", "militia"]);
    expect(unitsCosting(1, "quiet")).toEqual(["decoy", "militia"]);
    expect(unitsCosting(2, "brass")).toEqual(["bulwark", "mortar", "loader"]);
    for (const faction of FACTION_IDS) {
      for (const cost of costs) {
        const all = unitsCosting(cost);
        const own = unitsCosting(cost, faction);
        const inPool = all.filter((id) => isInPool(id, faction));
        expect(own).toEqual(inPool.length > 0 ? inPool : all);
      }
    }
  });

  it("is never empty, so a battle from before factions still reads", () => {
    for (const faction of [...FACTION_IDS, null]) {
      for (const cost of costs.filter((c) => unitsCosting(c).length > 0)) {
        expect(unitsCosting(cost, faction).length).toBeGreaterThan(0);
      }
    }
    // A Stalker is unseen: a Quiet card back costing 2 is one of these.
    expect(unitsCosting(2, "quiet")).toEqual(["sleeper", "knife"]);
  });

  it("matches each faction's pool", () => {
    for (const faction of FACTION_IDS) {
      const pool = poolOf(faction);
      expect(pool.every((id) => isInPool(id, faction))).toBe(true);
      expect(pool.filter((id) => factionOf(id) === "neutral").sort()).toEqual([
        "brawler",
        "fieldRepair",
        "flare",
        "medic",
        "militia",
        "resupply",
      ]);
      // Four base cards and the Arsenal's two unique ones (0.22.0); the
      // combo cards (0.38.0) come on top.
      expect(
        pool.filter((id) => factionOf(id) === faction && !isCombo(id))
      ).toHaveLength(6);
      expect(pool.filter(isArsenal)).toEqual(
        [...ARSENAL[faction]].sort((a, b) => pool.indexOf(a) - pool.indexOf(b))
      );
    }
  });
});
