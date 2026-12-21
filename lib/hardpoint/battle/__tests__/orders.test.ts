import { chooseAction } from "../ai";
import {
  ORDERS,
  ORDER_IDS,
  ORDER_RULES,
  UNITS,
  isOrder,
  isUnit,
} from "../cards";
import { apply, isLegal, legalActions, orderTargets } from "../engine";
import { battle, card, mech } from "../testing/fixtures";
import type { Action, BattleState, OrderId, OrderTarget, Side } from "../types";
import { publicView } from "../view";

/** `state` with `side`'s hand set to these cards (uids 900 up). */
function holding(
  state: BattleState,
  ids: OrderId[],
  side: Side = state.active
): BattleState {
  state.sides[side].hand = ids.map((id, i) => card(900 + i, id));
  return state;
}

const order = (uid: number, target: OrderTarget): Action => ({
  type: "order",
  card: uid,
  target,
});

function targetsOf(state: BattleState, uid: number): OrderTarget[] {
  return legalActions(state).flatMap((a) =>
    a.type === "order" && a.card === uid ? [a.target] : []
  );
}

const lane = (l: 0 | 1 | 2): OrderTarget => ({ kind: "lane", lane: l });
const at = (slot: 0 | 1 | 2 | 3 | 4 | 5): OrderTarget => ({
  kind: "mech",
  slot,
});

describe("orders: the cards", () => {
  it("are orders, cost power, and take no upgrades", () => {
    expect(ORDER_IDS).toEqual([
      "scan",
      "emp",
      "fieldRepair",
      "overcharge",
      "barrage",
      "flare",
      "holdTheLine",
      "allIn",
      "blackout",
      "orbitalLance",
      "getaway",
      "rangingShot",
      "rigged",
      "turncoat",
      "tripwire",
      "rerun",
      "entrench",
      "counterfire",
      "nitro",
      "smoke",
      "reload",
      "resupply",
    ]);
    for (const id of ORDER_IDS) {
      expect(isOrder(id)).toBe(true);
      expect(isUnit(id)).toBe(false);
      expect(ORDERS[id].kind).toBe("order");
    }
    expect(ORDERS.scan.cost).toBe(0);
    expect(ORDERS.emp.cost).toBe(1);
    expect(ORDERS.fieldRepair.cost).toBe(2);
    expect(ORDERS.overcharge.cost).toBe(1);
    expect(ORDERS.barrage.cost).toBe(4);
    expect(ORDERS.flare.cost).toBe(1);
  });

  it("can't be deployed, and need the power", () => {
    // An EMP (cost 1) with no power left: a Scan costs nothing (0.13.0).
    const s = holding(battle({}, { 0: mech("brawler", { revealed: true }) }), [
      "emp",
    ]);
    expect(isLegal(s, { type: "deploy", card: 900, slot: 0 })).toBe(false);
    expect(targetsOf(s, 900)).not.toEqual([]);
    s.sides.player.power = 0;
    expect(targetsOf(s, 900)).toEqual([]);
    expect(isLegal(s, order(900, lane(0)))).toBe(false);
  });

  it("go face-up to the discard pile, and both sides see it", () => {
    const s = holding(battle({}, { 0: mech("brawler") }), ["scan"]);
    const { state, events } = apply(s, order(900, lane(0)));
    expect(state.sides.player.hand.some((c) => c.uid === 900)).toBe(false);
    expect(state.sides.player.discard).toEqual([card(900, "scan")]);
    expect(state.sides.player.power).toBe(6 - ORDERS.scan.cost);
    expect(events[0]).toEqual({
      type: "order",
      side: "player",
      card: card(900, "scan"),
      target: lane(0),
    });
    expect(publicView(state, "enemy").sides.player.discard).toEqual([
      card(900, "scan"),
    ]);
  });

  it("any copy of an order may be played", () => {
    const s = holding(battle({}, { 0: mech("brawler") }), ["scan", "scan"]);
    // Only the first copy is offered, but the second is legal too.
    expect(targetsOf(s, 901)).toEqual([]);
    expect(isLegal(s, order(901, lane(0)))).toBe(true);
  });
});

describe("Scan", () => {
  it("shows every enemy mech in the lane, a Stalker too, and draws a card", () => {
    const s = holding(
      battle({}, { 1: mech("brawler"), 4: mech("stalker"), 0: mech("scout") }),
      ["scan"]
    );
    const hand = s.sides.player.hand.length;
    const { state, events } = apply(s, order(900, lane(1)));
    const enemy = state.sides.enemy.board;
    expect(enemy[1]!.revealed).toBe(true);
    expect(enemy[4]!.revealed).toBe(true);
    // The other lanes are left alone.
    expect(enemy[0]!.revealed).toBe(false);
    // Played one, drew one.
    expect(state.sides.player.hand.length).toBe(hand - 1 + 1);
    expect(events.map((e) => e.type)).toEqual([
      "order",
      "reveal",
      "reveal",
      "draw",
    ]);
  });

  it("aims at any lane not already all face-up, empty-looking ones too", () => {
    const s = holding(
      battle(
        {},
        {
          0: mech("brawler", { revealed: true }),
          3: mech("scout", { revealed: true }),
          1: mech("lancer"),
        }
      ),
      ["scan"]
    );
    expect(targetsOf(s, 900)).toEqual([lane(1), lane(2)]);
  });
});

describe("Barrage", () => {
  it("hits every enemy mech in the lane, hidden ones too, and shows them", () => {
    const s = holding(
      battle(
        {},
        {
          2: mech("decoy"),
          5: mech("stalker", { maxHull: 4, hull: 4 }),
          1: mech("scout"),
        }
      ),
      ["barrage"]
    );
    const { state, events } = apply(s, order(900, lane(2)));
    const enemy = state.sides.enemy.board;
    // The Decoy pops; the Stalker is found and hurt.
    expect(enemy[2]).toBeNull();
    expect(enemy[5]).toMatchObject({
      revealed: true,
      hull: 4 - ORDER_RULES.barrageDamage,
    });
    // Lane 1 is untouched.
    expect(enemy[1]!.hull).toBe(UNITS.scout.hull);
    expect(state.sides.enemy.lost).toBe(1);
    expect(events.filter((e) => e.type === "hit")).toHaveLength(2);
  });

  it("only aims at a lane with an enemy mech in sight", () => {
    const s = holding(battle({}, { 1: mech("brawler"), 5: mech("stalker") }), [
      "barrage",
    ]);
    // Lane 2 holds only an unseen Stalker: it looks empty.
    expect(targetsOf(s, 900)).toEqual([lane(1)]);
    expect(isLegal(s, order(900, lane(2)))).toBe(false);
  });
});

describe("EMP", () => {
  const empState = () =>
    holding(
      battle(
        { 0: mech("scout") },
        { 0: mech("brawler", { revealed: true }), 1: mech("lancer") }
      ),
      ["emp"]
    );

  it("aims only at a revealed enemy mech that can fire", () => {
    const s = empState();
    s.sides.enemy.board[2] = mech("decoy", { revealed: true });
    expect(targetsOf(s, 900)).toEqual([at(0)]);
  });

  it("jams it: no hitting back now, no attacks or steps on its next turn", () => {
    const s = empState();
    // Tough enough to live through the Scout's shot.
    s.sides.enemy.board[0] = mech("strider", {
      revealed: true,
      hull: 9,
      maxHull: 9,
    });
    let state = apply(s, order(900, at(0))).state;
    expect(state.sides.enemy.board[0]!.jammed).toBe(true);
    // Our Scout hits it and takes nothing back.
    const hit = apply(state, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(hit.events.some((e) => e.type === "returnFire")).toBe(false);
    expect(hit.state.sides.player.board[0]!.hull).toBe(UNITS.scout.hull);
    state = apply(hit.state, { type: "end" }).state;
    // Their turn: the jammed Strider can't fire or step.
    const theirs = legalActions(state);
    expect(theirs.some((a) => a.type === "attack" && a.from === 0)).toBe(false);
    expect(theirs.some((a) => a.type === "move" && a.from === 0)).toBe(false);
    expect(publicView(state, "player").sides.enemy.board[0]).toMatchObject({
      jammed: true,
    });
    // It wears off as their turn ends.
    state = apply(state, { type: "end" }).state;
    expect(state.sides.enemy.board[0]!.jammed).toBe(false);
  });

  it("an already jammed mech can't be jammed again", () => {
    const s = empState();
    s.sides.player.hand.push(card(950, "emp"));
    const state = apply(s, order(900, at(0))).state;
    expect(isLegal(state, order(950, at(0)))).toBe(false);
  });
});

describe("Field Repair", () => {
  it("mends up to 4 hull on a mech, never past its max", () => {
    const s = holding(
      battle({
        0: mech("artillery", { hull: 1 }),
        1: mech("scout", { hull: 1 }),
      }),
      ["fieldRepair", "fieldRepair"]
    );
    s.sides.player.walker = s.sides.player.walkerMax;
    expect(targetsOf(s, 900)).toEqual([at(0), at(1)]);
    const { state, events } = apply(s, order(900, at(0)));
    expect(state.sides.player.board[0]!.hull).toBe(1 + ORDER_RULES.repairMech);
    expect(events[1]).toMatchObject({ type: "repair", amount: 4, hull: 5 });
    const small = apply(state, order(901, at(1))).state;
    expect(small.sides.player.board[1]!.hull).toBe(UNITS.scout.hull);
  });

  it("mends 3 on your Walker, never past its max", () => {
    const s = holding(battle(), ["fieldRepair"]);
    s.sides.player.walker = s.sides.player.walkerMax - 2;
    expect(targetsOf(s, 900)).toEqual([{ kind: "walker" }]);
    const { state } = apply(s, order(900, { kind: "walker" }));
    expect(state.sides.player.walker).toBe(state.sides.player.walkerMax);
  });

  it("needs something damaged", () => {
    const s = holding(battle({ 0: mech("brawler") }), ["fieldRepair"]);
    expect(targetsOf(s, 900)).toEqual([]);
  });
});

describe("Overcharge", () => {
  it("adds to a ready mech's next shot this turn only", () => {
    const s = holding(battle({ 0: mech("scout") }), ["overcharge"]);
    const state = apply(s, order(900, at(0))).state;
    expect(state.sides.player.board[0]!.boost).toBe(ORDER_RULES.overchargeAtk);
    const walker = state.sides.enemy.walker;
    const { state: after, events } = apply(state, {
      type: "attack",
      from: 0,
      target: { kind: "walker" },
    });
    expect(events.find((e) => e.type === "attack")).toMatchObject({
      damage: UNITS.scout.atk + ORDER_RULES.overchargeAtk,
    });
    expect(after.sides.enemy.walker).toBe(
      walker - UNITS.scout.atk - ORDER_RULES.overchargeAtk
    );
    expect(after.sides.player.board[0]).toMatchObject({
      boost: 0,
      atk: UNITS.scout.atk,
    });
  });

  it("aims only at a ready mech, and fades at the end of the turn", () => {
    const s = holding(
      battle({
        0: mech("scout"),
        1: mech("brawler", { deployedThisTurn: true }),
        2: mech("decoy"),
        3: mech("lancer", { hasAttacked: true }),
      }),
      ["overcharge"]
    );
    expect(targetsOf(s, 900)).toEqual([at(0)]);
    const state = apply(s, order(900, at(0))).state;
    const ended = apply(state, { type: "end" }).state;
    expect(ended.sides.player.board[0]!.boost).toBe(0);
  });
});

describe("orders: the AI", () => {
  it("decides from public info only: orderTargets reads the view", () => {
    const s = holding(battle({}, { 1: mech("brawler"), 5: mech("stalker") }), [
      "barrage",
      "scan",
    ]);
    const view = publicView(s, "player");
    expect(JSON.stringify(view)).not.toContain("stalker");
    expect(orderTargets(view, "barrage")).toEqual([lane(1)]);
  });

  it("Overcharges a shot that then destroys, and fires it", () => {
    const s = holding(
      battle({ 0: mech("scout") }, { 0: mech("brawler", { revealed: true }) }),
      ["overcharge"]
    );
    const view = publicView(s, "player");
    expect(chooseAction(view)).toEqual(order(900, at(0)));
  });

  it("Barrages a lane of Decoy-sized cards", () => {
    const s = holding(
      battle(
        { 0: mech("brawler"), 1: mech("brawler"), 2: mech("brawler") },
        {
          1: mech("decoy", { revealed: true }),
          4: mech("scout", { revealed: true, hull: 1 }),
        }
      ),
      ["barrage"]
    );
    s.sides.player.board.forEach((m) => m && (m.deployedThisTurn = true));
    s.sides.player.gunUsed = true;
    expect(chooseAction(publicView(s, "player"))).toEqual(order(900, lane(1)));
  });

  it("Repairs a hurt Walker when there is nothing better to do", () => {
    const s = holding(battle(), ["fieldRepair"]);
    s.sides.player.walker = 6;
    expect(chooseAction(publicView(s, "player"))).toEqual(
      order(900, { kind: "walker" })
    );
  });

  it("EMPs a big revealed threat before trading into it", () => {
    const s = holding(
      battle(
        { 1: mech("lancer") },
        { 1: mech("artillery", { revealed: true }) }
      ),
      ["emp"]
    );
    expect(chooseAction(publicView(s, "player"))).toEqual(order(900, at(1)));
  });
});
