/**
 * The Arsenal (0.22.0): each faction's two unique cards, one rule each,
 * checked rule by rule, with the AI playing them and the face-down
 * guesses staying honest.
 */

import { chooseAction, predictAttack } from "../ai";
import {
  ARSENAL,
  ORDERS,
  ORDER_RULES,
  UNITS,
  canDeployAt,
  isArsenal,
  isBackGuarded,
  reachableSlots,
  unitsCosting,
} from "../cards";
import { FACTION_IDS } from "../factions";
import { apply, isLegal, legalActions, orderTargets } from "../engine";
import { battle, card, mech } from "../testing/fixtures";
import type { Action, BattleState, CardId, SlotIndex, Target } from "../types";
import { publicView } from "../view";

const attack = (from: SlotIndex, target: Target): Action => ({
  type: "attack",
  from,
  target,
});
const atMech = (slot: SlotIndex) => ({ kind: "mech", slot }) as const;
const walker = { kind: "walker" } as const;

function deploySlots(s: BattleState, uid: number): SlotIndex[] {
  return legalActions(s).flatMap((a) =>
    a.type === "deploy" && a.card === uid ? [a.slot] : []
  );
}

function withHand(s: BattleState, ...cards: CardId[]): BattleState {
  s.sides.player.hand = cards.map((id, i) => card(900 + i, id));
  return s;
}

describe("the Arsenal's cards", () => {
  it("are two per faction, all marked unique, none in another pool", () => {
    for (const faction of FACTION_IDS) {
      expect(ARSENAL[faction]).toHaveLength(2);
      for (const id of ARSENAL[faction]) {
        expect(isArsenal(id)).toBe(true);
      }
    }
    expect(isArsenal("brawler")).toBe(false);
    expect(isArsenal("barrage")).toBe(false);
  });
});

describe("Cathedral (Brass)", () => {
  it("deploys to the front row only, and lands face-up", () => {
    expect(canDeployAt("cathedral", 1)).toBe(true);
    expect(canDeployAt("cathedral", 4)).toBe(false);
    const s = withHand(battle(), "cathedral");
    expect(deploySlots(s, 900)).toEqual([0, 1, 2]);
    const { state, events } = apply(s, { type: "deploy", card: 900, slot: 1 });
    expect(state.sides.player.board[1]?.revealed).toBe(true);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "reveal", side: "player", slot: 1 })
    );
    // The enemy sees it, not a face-down 6.
    const seen = publicView(state, "enemy").sides.player.board[1];
    expect(seen && "unit" in seen && seen.unit).toBe("cathedral");
  });

  it("is never a face-down guess", () => {
    for (const faction of [null, ...FACTION_IDS]) {
      expect(unitsCosting(6, faction)).not.toContain("cathedral");
    }
  });

  it("guards the back slots of its own lane and the lanes beside it", () => {
    const board = [
      null,
      mech("cathedral", { revealed: true }),
      null,
      mech("mortar"),
      mech("mortar"),
      mech("mortar"),
    ];
    expect(isBackGuarded(board, 0)).toBe(true);
    expect(isBackGuarded(board, 1)).toBe(true);
    expect(isBackGuarded(board, 2)).toBe(true);
    // From the left lane: only the beside lanes are guarded.
    const left = [
      mech("cathedral", { revealed: true }),
      null,
      null,
      null,
      null,
      mech("mortar"),
    ];
    expect(isBackGuarded(left, 1)).toBe(true);
    expect(isBackGuarded(left, 2)).toBe(false);
  });

  it("stops a lane attacker from reaching a back slot beside it", () => {
    const s = battle(
      { 2: mech("brawler") },
      { 1: mech("cathedral", { revealed: true }), 5: mech("mortar") }
    );
    const targets = legalActions(s).filter(
      (a) => a.type === "attack" && a.from === 2
    );
    // Lane 2's front is empty and its back is guarded: nothing to hit, and
    // the lane isn't clear, so no shot at the Walker either.
    expect(targets).toEqual([]);
    // Past-the-guard mechs still reach it.
    expect(
      reachableSlots(UNITS.lancer.pattern, 2, s.sides.enemy.board)
    ).toEqual([5]);
  });

  it("the AI plays it into the front row", () => {
    const s = battle({}, {}, "player", { player: "brass" });
    s.sides.player.hand = [card(900, "cathedral")];
    s.sides.enemy.board[0] = mech("brawler", { revealed: true });
    const action = chooseAction(publicView(s, "player"));
    expect(action.type).toBe("deploy");
    if (action.type === "deploy") expect(action.slot).toBeLessThan(3);
  });
});

describe("Hold the Line (Brass)", () => {
  it("needs a front mech of yours to hold", () => {
    const s = withHand(battle({ 3: mech("mortar") }), "holdTheLine");
    const view = publicView(s, "player");
    expect(orderTargets(view, "holdTheLine")).toEqual([]);
    const held = withHand(battle({ 0: mech("bulwark") }), "holdTheLine");
    expect(orderTargets(publicView(held, "player"), "holdTheLine")).toEqual([
      { kind: "all" },
    ]);
  });

  it("each front mech shrugs off the next hit, once", () => {
    let s = withHand(
      battle({
        0: mech("brawler", { hull: 9, maxHull: 9 }),
        1: mech("bulwark"),
        3: mech("mortar"),
      }),
      "holdTheLine"
    );
    s = apply(s, {
      type: "order",
      card: 900,
      target: { kind: "all" },
    }).state;
    expect(s.sides.player.board[0]?.shielded).toBe(true);
    expect(s.sides.player.board[1]?.shielded).toBe(true);
    expect(s.sides.player.board[3]?.shielded).toBeUndefined();
    // Their turn: the first hit does nothing, the second lands.
    s.active = "enemy";
    s.sides.enemy.board[0] = mech("lancer", { revealed: true });
    s.sides.enemy.board[3] = mech("scout", { revealed: true });
    const first = apply(s, attack(0, atMech(0)));
    expect(first.state.sides.player.board[0]?.hull).toBe(9);
    expect(first.events).toContainEqual(
      expect.objectContaining({ type: "hit", side: "player", damage: 0 })
    );
    expect(first.state.sides.player.board[0]?.shielded).toBeUndefined();
    // The shield doesn't stop the answer: the Brawler still hits back.
    expect(first.events.some((e) => e.type === "returnFire")).toBe(true);
    s = first.state;
    s.sides.enemy.board[3] = mech("lancer", { revealed: true });
    const second = apply(s, attack(3, atMech(0)));
    expect(second.state.sides.player.board[0]?.hull).toBe(9 - UNITS.lancer.atk);
  });

  it("wears off as its owner's next turn starts", () => {
    let s = withHand(battle({ 0: mech("brawler") }), "holdTheLine");
    s = apply(s, { type: "order", card: 900, target: { kind: "all" } }).state;
    s = apply(s, { type: "end" }).state;
    expect(s.sides.player.board[0]?.shielded).toBe(true);
    s = apply(s, { type: "end" }).state;
    expect(s.sides.player.board[0]?.shielded).toBeUndefined();
  });

  it("a held mech shows in the attack preview as taking nothing", () => {
    const s = battle(
      { 0: mech("lancer", { revealed: true }) },
      { 0: mech("brawler", { revealed: true, shielded: true }) }
    );
    const [outcome] = predictAttack(publicView(s, "player"), 0, atMech(0));
    expect(outcome).toMatchObject({ damage: 0, destroyed: false });
  });

  it("the AI holds the line when a front mech is in danger", () => {
    const s = battle(
      { 0: mech("brawler", { revealed: true }) },
      {
        0: mech("lancer", { revealed: true }),
        3: mech("artillery", { revealed: true }),
      },
      "player",
      { player: "brass" }
    );
    s.sides.player.hand = [card(900, "holdTheLine")];
    // Nothing better to do: the Brawler has already fired.
    s.sides.player.board[0] = {
      ...s.sides.player.board[0]!,
      hasAttacked: true,
    };
    s.sides.player.gunUsed = true;
    expect(chooseAction(publicView(s, "player"))).toEqual({
      type: "order",
      card: 900,
      target: { kind: "all" },
    });
  });
});

describe("Wrecker (Rattlers)", () => {
  it("has Legs and hits the Walker for its bonus through a clear lane", () => {
    expect(UNITS.wrecker.legs).toBe(true);
    const s = battle({ 0: mech("wrecker") });
    const before = s.sides.enemy.walker;
    const { state, events } = apply(s, attack(0, walker));
    const bonus = UNITS.wrecker.bombardBonus;
    expect(bonus).toBe(2);
    expect(state.sides.enemy.walker).toBe(before - UNITS.wrecker.atk - bonus);
    expect(events).toContainEqual(
      expect.objectContaining({
        type: "attack",
        damage: UNITS.wrecker.atk + bonus,
      })
    );
  });

  it("hits a mech for its plain attack", () => {
    const s = battle(
      { 0: mech("wrecker") },
      { 0: mech("bulwark", { hull: 9, maxHull: 9 }) }
    );
    const { state } = apply(s, attack(0, atMech(0)));
    expect(state.sides.enemy.board[0]?.hull).toBe(9 - UNITS.wrecker.atk);
  });

  it("the preview and the AI count the bonus", () => {
    const s = battle({ 0: mech("wrecker", { revealed: true }) });
    s.sides.player.hand = [];
    const [o] = predictAttack(publicView(s, "player"), 0, walker);
    expect(o.damage).toBe(UNITS.wrecker.atk + UNITS.wrecker.bombardBonus);
    expect(chooseAction(publicView(s, "player"))).toEqual(attack(0, walker));
  });

  it("is a face-down 4 a Rattlers side may hold", () => {
    expect(unitsCosting(4, "rattlers")).toEqual(["wrecker", "ripsaw"]);
  });
});

describe("All-In (Rattlers)", () => {
  it("needs a ready mech of yours", () => {
    const s = withHand(
      battle({ 0: mech("scout", { hasAttacked: true }) }),
      "allIn"
    );
    expect(orderTargets(publicView(s, "player"), "allIn")).toEqual([]);
  });

  it("gives every ready mech its bonus on the next shot this turn", () => {
    const s = withHand(
      battle({
        0: mech("scout"),
        1: mech("lancer"),
        2: mech("strider", { hasAttacked: true }),
      }),
      "allIn"
    );
    const { state } = apply(s, {
      type: "order",
      card: 900,
      target: { kind: "all" },
    });
    const board = state.sides.player.board;
    expect(board[0]?.boost).toBe(ORDER_RULES.allInAtk);
    expect(board[1]?.boost).toBe(ORDER_RULES.allInAtk);
    expect(board[2]?.boost).toBe(0);
    expect(state.sides.player.power).toBe(6 - ORDERS.allIn.cost);
    const shot = apply(state, attack(0, walker));
    expect(shot.state.sides.enemy.walker).toBe(
      s.sides.enemy.walker - UNITS.scout.atk - ORDER_RULES.allInAtk
    );
    // Unused, it fades with the turn.
    const ended = apply(shot.state, { type: "end" }).state;
    expect(ended.sides.player.board[1]?.boost).toBe(0);
  });

  it("the AI goes all in with several ready mechs and open lanes", () => {
    const s = battle(
      {
        0: mech("scout", { revealed: true }),
        1: mech("lancer", { revealed: true }),
        2: mech("strider", { revealed: true }),
      },
      {},
      "player",
      { player: "rattlers" }
    );
    s.sides.player.hand = [card(900, "allIn")];
    s.sides.player.power = 5;
    expect(chooseAction(publicView(s, "player"))).toEqual({
      type: "order",
      card: 900,
      target: { kind: "all" },
    });
  });
});

describe("Wraith (the Quiet)", () => {
  it("is unseen: an empty slot to the enemy, and never a face-down guess", () => {
    const s = battle({ 0: mech("wraith") });
    expect(publicView(s, "enemy").sides.player.board[0]).toBeNull();
    for (const faction of [null, ...FACTION_IDS]) {
      expect(unitsCosting(4, faction)).not.toContain("wraith");
    }
  });

  it("while unseen, hits their Walker past their mechs, and stays unseen", () => {
    const s = battle({ 0: mech("wraith") }, { 0: mech("brawler") });
    expect(isLegal(s, attack(0, walker))).toBe(true);
    const before = s.sides.enemy.walker;
    const { state, events } = apply(s, attack(0, walker));
    expect(state.sides.enemy.walker).toBe(before - UNITS.wraith.atk);
    expect(events.some((e) => e.type === "blocked")).toBe(false);
    expect(state.sides.player.board[0]?.revealed).toBe(false);
  });

  it("once found, needs a clear lane like anyone", () => {
    const s = battle(
      { 0: mech("wraith", { revealed: true }) },
      { 0: mech("brawler") }
    );
    expect(isLegal(s, attack(0, walker))).toBe(false);
  });

  it("the AI slips past to the Walker", () => {
    const s = battle(
      { 0: mech("wraith") },
      { 0: mech("bulwark", { revealed: true }) },
      "player",
      { player: "quiet" }
    );
    s.sides.player.gunUsed = true;
    s.sides.player.hand = [];
    expect(chooseAction(publicView(s, "player"))).toEqual(attack(0, walker));
  });
});

describe("Blackout (the Quiet)", () => {
  it("aims at a lane with an enemy mech in sight", () => {
    const s = withHand(battle({}, { 4: mech("brawler") }), "blackout");
    expect(orderTargets(publicView(s, "player"), "blackout")).toEqual([
      { kind: "lane", lane: 1 },
    ]);
  });

  it("jams every enemy mech in the lane, hidden ones too, till their turn ends", () => {
    const s = withHand(
      battle(
        {},
        {
          1: mech("brawler"),
          4: mech("stalker"),
          2: mech("scout", { revealed: true }),
        }
      ),
      "blackout"
    );
    let { state } = apply(s, {
      type: "order",
      card: 900,
      target: { kind: "lane", lane: 1 },
    });
    expect(state.sides.enemy.board[1]?.jammed).toBe(true);
    expect(state.sides.enemy.board[4]?.jammed).toBe(true);
    expect(state.sides.enemy.board[2]?.jammed).toBe(false);
    // A hidden jam isn't shown: the face-down card says nothing.
    expect(publicView(state, "player").sides.enemy.board[4]).toBeNull();
    state = apply(state, { type: "end" }).state;
    // Their turn: the jammed mechs can't fire.
    expect(
      legalActions(state).some(
        (a) => a.type === "attack" && (a.from === 1 || a.from === 4)
      )
    ).toBe(false);
    state = apply(state, { type: "end" }).state;
    expect(state.sides.enemy.board[1]?.jammed).toBe(false);
  });

  it("the AI blacks out a lane of dangerous mechs", () => {
    const s = battle(
      { 0: mech("shade", { revealed: true, hasAttacked: true }) },
      {
        0: mech("lancer", { revealed: true }),
        3: mech("artillery", { revealed: true }),
      },
      "player",
      { player: "quiet" }
    );
    s.sides.player.hand = [card(900, "blackout")];
    s.sides.player.power = 5;
    s.sides.player.gunUsed = true;
    expect(chooseAction(publicView(s, "player"))).toEqual({
      type: "order",
      card: 900,
      target: { kind: "lane", lane: 0 },
    });
  });
});

describe("Hunter-Killer (Overwatch)", () => {
  it("hits any revealed mech in any lane, and nothing hits it back", () => {
    const s = battle(
      { 0: mech("hunterKiller") },
      {
        2: mech("brawler", { revealed: true }),
        5: mech("lancer", { revealed: true }),
        1: mech("scout"),
      }
    );
    const targets = legalActions(s).flatMap((a) =>
      a.type === "attack" && a.from === 0 ? [a.target] : []
    );
    expect(targets).toEqual([atMech(2), atMech(5)]);
    const { state, events } = apply(s, attack(0, atMech(2)));
    expect(events.some((e) => e.type === "returnFire")).toBe(false);
    expect(state.sides.enemy.board[2]?.hull).toBe(
      UNITS.brawler.hull - UNITS.hunterKiller.atk
    );
    expect(state.sides.player.board[0]?.hull).toBe(UNITS.hunterKiller.hull);
  });

  it("deploys anywhere, and never fires at the Walker", () => {
    const s = withHand(battle(), "hunterKiller");
    expect(deploySlots(s, 900)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(UNITS.hunterKiller.pattern?.bombards).toBe(false);
  });
});

describe("Orbital Lance (Overwatch)", () => {
  it("aims at any enemy slot, seen, face-down or looking empty", () => {
    const s = withHand(
      battle(
        {},
        {
          0: mech("brawler", { revealed: true, jammed: true }),
          1: mech("scout"),
          4: mech("lancer", { revealed: true }),
        }
      ),
      "orbitalLance"
    );
    expect(orderTargets(publicView(s, "player"), "orbitalLance")).toEqual(
      ([0, 1, 2, 3, 4, 5] as const).map(atMech)
    );
  });

  it("hits an unseen mech in a slot that looks empty, and shows it", () => {
    const s = withHand(
      battle({}, { 4: mech("stalker", { hull: 9, maxHull: 9 }) }),
      "orbitalLance"
    );
    expect(publicView(s, "player").sides.enemy.board[4]).toBeNull();
    const { state } = apply(s, {
      type: "order",
      card: 900,
      target: atMech(4),
    });
    expect(state.sides.enemy.board[4]?.hull).toBe(
      9 - ORDER_RULES.orbitalDamage
    );
    expect(state.sides.enemy.board[4]?.revealed).toBe(true);
  });

  it("deals its damage to that mech, Dug In softening it", () => {
    const s = withHand(
      battle({}, { 0: mech("cathedral", { revealed: true }) }, "player", {
        enemy: "brass",
      }),
      "orbitalLance"
    );
    const { state } = apply(s, {
      type: "order",
      card: 900,
      target: atMech(0),
    });
    expect(state.sides.enemy.board[0]?.hull).toBe(
      UNITS.cathedral.hull - (ORDER_RULES.orbitalDamage - 1)
    );
  });

  it("the AI lances the most valuable mech it can destroy", () => {
    const s = battle(
      {},
      {
        0: mech("scout", { revealed: true }),
        4: mech("artillery", { revealed: true }),
      },
      "player",
      { player: "overwatch" }
    );
    s.sides.player.hand = [card(900, "orbitalLance")];
    s.sides.player.gunUsed = true;
    expect(chooseAction(publicView(s, "player"))).toEqual({
      type: "order",
      card: 900,
      target: atMech(4),
    });
  });
});
