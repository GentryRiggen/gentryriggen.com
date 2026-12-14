import { chooseAction, predictAttack } from "../ai";
import { ORDER_RULES, RULES, UNITS } from "../cards";
import { apply, legalActions } from "../engine";
import {
  FACTIONS,
  TRAIT_RULES,
  gunDamage,
  hasTrait,
  hitDamage,
  isHotStart,
} from "../factions";
import { battle, card, mech } from "../testing/fixtures";
import type {
  Action,
  BattleEvent,
  BattleState,
  Mech,
  SlotIndex,
  UnitId,
} from "../types";
import { publicView } from "../view";

const attack = (from: SlotIndex, slot: SlotIndex): Action => ({
  type: "attack",
  from,
  target: { kind: "mech", slot },
});

const end = (s: BattleState) => apply(s, { type: "end" });

const hits = (events: BattleEvent[]) =>
  events.flatMap((e) => (e.type === "hit" ? [[e.side, e.slot, e.damage]] : []));

/** Can the mech at `slot` attack anything now? */
const canAttack = (s: BattleState, slot: SlotIndex) =>
  legalActions(s).some((a) => a.type === "attack" && a.from === slot);

const canStep = (s: BattleState, slot: SlotIndex) =>
  legalActions(s).some((a) => a.type === "move" && a.from === slot);

describe("the traits, one per faction", () => {
  it("belong to their faction only, and a side with none has none", () => {
    expect(hasTrait("brass", "dugIn")).toBe(true);
    expect(hasTrait("rattlers", "hotStart")).toBe(true);
    expect(hasTrait("quiet", "fade")).toBe(true);
    expect(hasTrait("overwatch", "watchtower")).toBe(true);
    expect(hasTrait("brass", "fade")).toBe(false);
    expect(hasTrait(null, "dugIn")).toBe(false);
    expect(Object.values(FACTIONS).map((f) => f.traitName)).toEqual([
      "Dug In",
      "Hot Start",
      "Fade",
      "Watchtower",
    ]);
  });
});

describe("Dug In (Brass Legion)", () => {
  const scoutHit = UNITS.scout.atk;

  it("takes a little off each hit on a front-row mech, never below 1", () => {
    const s = battle({ 0: mech("scout") }, { 0: mech("brawler") }, "player", {
      enemy: "brass",
    });
    const { state, events } = apply(s, attack(0, 0));
    expect(hits(events)[0]).toEqual(["enemy", 0, scoutHit - TRAIT_RULES.dugIn]);
    expect(state.sides.enemy.board[0]?.hull).toBe(
      UNITS.brawler.hull - (scoutHit - TRAIT_RULES.dugIn)
    );
    // A hit of 1 still lands for 1.
    const weak = battle(
      { 0: mech("scout", { atk: 1 }) },
      { 0: mech("brawler") },
      "player",
      { enemy: "brass" }
    );
    expect(hits(apply(weak, attack(0, 0)).events)[0]).toEqual(["enemy", 0, 1]);
    expect(hitDamage("brass", 0, 1)).toBe(1);
    expect(hitDamage("brass", 0, 0)).toBe(0);
  });

  it("does nothing for the back row", () => {
    const s = battle({ 0: mech("scout") }, { 3: mech("brawler") }, "player", {
      enemy: "brass",
    });
    expect(hits(apply(s, attack(0, 3)).events)[0]).toEqual([
      "enemy",
      3,
      scoutHit,
    ]);
    expect(hitDamage("brass", 3, 4)).toBe(4);
  });

  it("cuts return fire on a Brass mech that attacked from the front", () => {
    const s = battle(
      { 0: mech("brawler") },
      { 0: mech("brawler", { hull: 9, maxHull: 9 }) },
      "player",
      { player: "brass" }
    );
    const { state, events } = apply(s, attack(0, 0));
    expect(events.some((e) => e.type === "returnFire")).toBe(true);
    // Their brawler took the full hit (they're not Brass), ours took less.
    expect(hits(events)).toEqual([
      ["enemy", 0, UNITS.brawler.atk],
      ["player", 0, UNITS.brawler.atk - TRAIT_RULES.dugIn],
    ]);
    expect(state.sides.player.board[0]?.hull).toBe(
      UNITS.brawler.hull - (UNITS.brawler.atk - TRAIT_RULES.dugIn)
    );
  });

  it("leaves the Walker gun's 1 at 1", () => {
    const s = battle({}, { 0: mech("brawler", { revealed: true }) }, "player", {
      enemy: "brass",
    });
    const { state } = apply(s, { type: "gun", slot: 0 });
    expect(state.sides.enemy.board[0]?.hull).toBe(
      UNITS.brawler.hull - RULES.gunDamage
    );
  });

  it("softens a Barrage on the front, not the back", () => {
    const s = battle({}, { 0: mech("brawler"), 3: mech("brawler") }, "player", {
      enemy: "brass",
    });
    s.sides.player.hand = [card(900, "barrage")];
    const { events } = apply(s, {
      type: "order",
      card: 900,
      target: { kind: "lane", lane: 0 },
    });
    expect(hits(events)).toEqual([
      ["enemy", 0, ORDER_RULES.barrageDamage - TRAIT_RULES.dugIn],
      ["enemy", 3, ORDER_RULES.barrageDamage],
    ]);
  });

  it("is in the AI's sums: it sees the smaller hit coming", () => {
    const s = battle(
      { 0: mech("lancer", { revealed: true }) },
      { 0: mech("brawler", { revealed: true }) },
      "player",
      { enemy: "brass" }
    );
    const [outcome] = predictAttack(publicView(s, "player"), 0, {
      kind: "mech",
      slot: 0,
    });
    expect(outcome.damage).toBe(UNITS.lancer.atk - TRAIT_RULES.dugIn);
  });
});

describe("Hot Start (Red Rattlers)", () => {
  /** A Rattlers turn (unless `faction` says otherwise) holding `hand`. */
  function holding(
    hand: UnitId[],
    faction: "rattlers" | "brass" | null = "rattlers"
  ): BattleState {
    const s = battle({}, { 1: mech("brawler") }, "player", {
      player: faction,
    });
    s.sides.player.hand = hand.map((id, i) => card(900 + i, id));
    return s;
  }

  const deploy = (s: BattleState, uid: number, slot: SlotIndex) =>
    apply(s, { type: "deploy", card: uid, slot }).state;

  it("lets the first cheap mech each turn attack at once, but not step", () => {
    let s = deploy(holding(["strider", "scout"]), 900, 0);
    expect(s.sides.player.hotStartUsed).toBe(true);
    expect(s.sides.player.board[0]).toMatchObject({
      deployedThisTurn: false,
      hasMoved: true,
    });
    expect(canAttack(s, 0)).toBe(true);
    expect(canStep(s, 0)).toBe(false);
    // The second one waits, like any other.
    s = deploy(s, 901, 2);
    expect(s.sides.player.board[2]?.deployedThisTurn).toBe(true);
    expect(canAttack(s, 2)).toBe(false);
  });

  it("never fires for a mech costing more, nor uses itself up on one", () => {
    expect(UNITS.lancer.cost).toBeGreaterThan(TRAIT_RULES.hotStartCost);
    let s = deploy(holding(["lancer", "scout"]), 900, 0);
    expect(s.sides.player.board[0]?.deployedThisTurn).toBe(true);
    expect(canAttack(s, 0)).toBe(false);
    expect(s.sides.player.hotStartUsed).toBe(false);
    s = deploy(s, 901, 2);
    expect(canAttack(s, 2)).toBe(true);
    expect(isHotStart("rattlers", false, TRAIT_RULES.hotStartCost)).toBe(true);
    expect(isHotStart("rattlers", true, 1)).toBe(false);
  });

  it("comes back every turn", () => {
    let s = deploy(holding(["scout", "militia"]), 900, 0);
    s = end(end(s).state).state;
    expect(s.active).toBe("player");
    expect(s.sides.player.hotStartUsed).toBe(false);
    s.sides.player.hand = [card(950, "militia")];
    s = deploy(s, 950, 2);
    expect(s.sides.player.board[2]?.deployedThisTurn).toBe(false);
    expect(canAttack(s, 2)).toBe(true);
  });

  it("is the Rattlers' only: no other side, nor one with no faction, gets it", () => {
    for (const faction of ["brass", null] as const) {
      const s = deploy(holding(["scout"], faction), 900, 0);
      expect(s.sides.player.board[0]?.deployedThisTurn).toBe(true);
      expect(s.sides.player.hotStartUsed).toBe(false);
      expect(canAttack(s, 0)).toBe(false);
    }
  });

  it("is public: the opponent sees it was spent", () => {
    const s = deploy(holding(["scout"]), 900, 0);
    expect(publicView(s, "enemy").sides.player).toMatchObject({
      faction: "rattlers",
      hotStartUsed: true,
    });
  });
});

describe("Fade (the Quiet)", () => {
  const faces = (s: BattleState) =>
    s.sides.player.board.map((m) => (m ? m.revealed : null));

  it("flips every face-up mech not hit this turn face-down as the turn ends", () => {
    const s = battle(
      {
        0: mech("brawler", { revealed: true, hull: 2 }),
        1: mech("stalker", { revealed: true }),
        2: mech("decoy", { revealed: true }),
        4: mech("shade", { revealed: true }),
        5: mech("militia"),
      },
      {},
      "player",
      { player: "quiet" }
    );
    const { state, events } = end(s);
    expect(faces(state)).toEqual([false, false, false, null, false, false]);
    const fades = events.filter((e) => e.type === "fade");
    expect(fades.map((e) => (e.type === "fade" ? e.slot : -1))).toEqual([
      0, 1, 2, 4,
    ]);
    // Only mechs they had seen flip, so the event names no unit.
    for (const e of fades) {
      expect(Object.keys(e).sort()).toEqual(["side", "slot", "type", "uid"]);
    }
    // The fade comes before their turn starts.
    expect(events.findIndex((e) => e.type === "fade")).toBeLessThan(
      events.findIndex((e) => e.type === "turnStart")
    );
  });

  it("leaves the opponent a card back, or an empty slot for a Stalker or a Shade", () => {
    const s = battle(
      {
        0: mech("brawler", { revealed: true, hull: 2 }),
        1: mech("stalker", { revealed: true }),
        4: mech("shade", { revealed: true }),
      },
      {},
      "player",
      { player: "quiet" }
    );
    const after = end(s).state;
    const theirs = publicView(after, "enemy").sides.player.board;
    const brawler = after.sides.player.board[0] as Mech;
    expect(theirs[0]).toEqual({
      uid: brawler.uid,
      hidden: true,
      cost: UNITS.brawler.cost,
    });
    expect(theirs[1]).toBeNull();
    expect(theirs[4]).toBeNull();
    const text = JSON.stringify(theirs);
    for (const word of ["brawler", "stalker", "shade", "hull"]) {
      expect(text).not.toContain(word);
    }
    // Its owner still knows it all, damage too.
    expect(publicView(after, "player").sides.player.board[0]).toMatchObject({
      unit: "brawler",
      hull: 2,
      revealed: false,
    });
  });

  it("keeps a mech face-up that was hit this turn (return fire)", () => {
    const s = battle(
      { 0: mech("brawler"), 1: mech("brawler", { revealed: true }) },
      { 0: mech("brawler", { hull: 9, maxHull: 9 }) },
      "player",
      { player: "quiet" }
    );
    const shot = apply(s, attack(0, 0));
    expect(shot.state.sides.player.board[0]?.hitThisTurn).toBe(true);
    const after = end(shot.state).state;
    // Shot back at: seen. The other one wasn't hit: gone again.
    expect(after.sides.player.board[0]?.revealed).toBe(true);
    expect(after.sides.player.board[1]?.revealed).toBe(false);
  });

  it("forgets a hit from their turn: it fades as its own turn ends", () => {
    const s = battle({ 0: mech("brawler") }, { 0: mech("scout") }, "enemy", {
      player: "quiet",
    });
    let state = apply(s, attack(0, 0)).state;
    expect(state.sides.player.board[0]).toMatchObject({
      revealed: true,
      hitThisTurn: true,
    });
    state = end(state).state;
    // The player's turn: the hit is old news.
    expect(state.sides.player.board[0]?.hitThisTurn).toBe(false);
    expect(state.sides.player.board[0]?.revealed).toBe(true);
    state = end(state).state;
    expect(state.sides.player.board[0]?.revealed).toBe(false);
  });

  it("goes face-down with its jam and Overcharge already cleared", () => {
    const s = battle(
      {
        0: mech("brawler", { revealed: true, jammed: true }),
        1: mech("scout", { revealed: true, boost: 1 }),
      },
      {},
      "player",
      { player: "quiet" }
    );
    const after = end(s).state;
    expect(after.sides.player.board[0]).toMatchObject({
      revealed: false,
      jammed: false,
    });
    expect(after.sides.player.board[1]).toMatchObject({
      revealed: false,
      boost: 0,
    });
    expect(publicView(after, "enemy").sides.player.board[0]).not.toHaveProperty(
      "jammed"
    );
  });

  it("happens only for the Quiet, and only as their own turn ends", () => {
    const faceUp = () => ({ 0: mech("brawler", { revealed: true }) });
    for (const faction of ["brass", "overwatch", null] as const) {
      const s = battle(faceUp(), {}, "player", { player: faction });
      const { state, events } = end(s);
      expect(state.sides.player.board[0]?.revealed).toBe(true);
      expect(events.some((e) => e.type === "fade")).toBe(false);
    }
    // The Quiet enemy's mechs stay seen while the player's turn ends.
    const s = battle({}, faceUp(), "player", { enemy: "quiet" });
    const theirs = end(s).state;
    expect(theirs.sides.enemy.board[0]?.revealed).toBe(true);
    expect(end(theirs).state.sides.enemy.board[0]?.revealed).toBe(false);
  });
});

describe("Fade never gives the AI a peek", () => {
  /** The battle after the Quiet player ended a turn with these face-up. */
  function faded(): BattleState {
    const s = battle(
      {
        0: mech("brawler", { revealed: true, hull: 2 }),
        1: mech("strider", { revealed: true }),
        3: mech("stalker", { revealed: true }),
      },
      {
        0: mech("lancer", { revealed: true }),
        1: mech("scout"),
        4: mech("spotter", { revealed: true }),
      },
      "player",
      { player: "quiet", enemy: "rattlers" }
    );
    return end(s).state;
  }

  /** `state` with the player's mech at `slot` swapped for `unit`. */
  function swapped(state: BattleState, slot: SlotIndex, unit: UnitId) {
    const copy = JSON.parse(JSON.stringify(state)) as BattleState;
    const old = copy.sides.player.board[slot] as Mech;
    copy.sides.player.board[slot] = {
      ...old,
      unit,
      atk: UNITS[unit].atk,
      maxHull: UNITS[unit].hull,
      hull: UNITS[unit].hull,
    };
    return copy;
  }

  it("sees the same board, and moves the same, whatever a faded mech is", () => {
    const state = faded();
    expect(state.active).toBe("enemy");
    const variants = [
      swapped(state, 0, "lancer"),
      swapped(state, 1, "spotter"),
      swapped(swapped(state, 0, "brawler"), 1, "strider"),
    ];
    const view = publicView(state, "enemy");
    const choice = chooseAction(view);
    for (const v of variants) {
      expect(publicView(v, "enemy")).toEqual(view);
      expect(chooseAction(publicView(v, "enemy"))).toEqual(choice);
    }
    // A faded Stalker is unseen again: moving it changes nothing they see.
    const moved = JSON.parse(JSON.stringify(state)) as BattleState;
    moved.sides.player.board[5] = moved.sides.player.board[3];
    moved.sides.player.board[3] = null;
    expect(publicView(moved, "enemy")).toEqual(view);
    expect(chooseAction(publicView(moved, "enemy"))).toEqual(choice);
  });
});

describe("Watchtower (Overwatch)", () => {
  const gunAt = (
    slot: SlotIndex,
    enemy: "brass" | null,
    player: "overwatch" | null = "overwatch"
  ) => {
    const s = battle(
      {},
      { [slot]: mech("artillery", { revealed: true }) },
      "player",
      { player, enemy }
    );
    const { state, events } = apply(s, { type: "gun", slot });
    return {
      hull: state.sides.enemy.board[slot]?.hull,
      shot: events.find((e) => e.type === "attack"),
    };
  };

  it("makes the Walker gun hit harder", () => {
    const { hull, shot } = gunAt(0, null);
    expect(hull).toBe(UNITS.artillery.hull - TRAIT_RULES.watchtowerGun);
    expect(shot).toMatchObject({ damage: TRAIT_RULES.watchtowerGun });
    expect(gunDamage("overwatch")).toBe(TRAIT_RULES.watchtowerGun);
    expect(gunAt(0, null, null).hull).toBe(
      UNITS.artillery.hull - RULES.gunDamage
    );
  });

  it("is cut back by Dug In on a Brass front, not on its back row", () => {
    expect(gunAt(0, "brass").hull).toBe(
      UNITS.artillery.hull - (TRAIT_RULES.watchtowerGun - TRAIT_RULES.dugIn)
    );
    expect(gunAt(3, "brass").hull).toBe(
      UNITS.artillery.hull - TRAIT_RULES.watchtowerGun
    );
  });
});
