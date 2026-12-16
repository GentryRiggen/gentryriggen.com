import {
  RULES,
  UNITS,
  costOf,
  glyphCells,
  isOrder,
  isUnit,
  reachableSlots,
} from "../cards";
import { IRON_LINE, RATTLE_RUSH, copies } from "../../deck/presets";
import { apply, legalActions, newBattle } from "../engine";
import { mulberry32, shuffle } from "../rng";
import type { Action, BattleState, SlotIndex } from "../types";
import { battle, card, mech } from "../testing/fixtures";
import { publicView } from "../view";

function attackTargets(state: BattleState, from: SlotIndex) {
  return legalActions(state)
    .filter(
      (a): a is Extract<Action, { type: "attack" }> =>
        a.type === "attack" && a.from === from
    )
    .map((a) => (a.target.kind === "walker" ? "walker" : a.target.slot));
}

function endTurn(state: BattleState) {
  return apply(state, { type: "end" });
}

describe("setup", () => {
  it("is deterministic from the seed and plain JSON", () => {
    const a = newBattle(7);
    expect(newBattle(7)).toEqual(a);
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
    expect(newBattle(8)).not.toEqual(a);
  });

  it("card uids say nothing about draw order or whose deck a card is in", () => {
    let inOrder = 0;
    let splitBySide = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const s = newBattle(seed);
      const uids = (side: "player" | "enemy") =>
        [...s.sides[side].hand, ...s.sides[side].deck].map((c) => c.uid);
      const all = [...uids("player"), ...uids("enemy")];
      expect([...all].sort((a, b) => a - b)).toEqual(
        Array.from({ length: all.length }, (_, i) => i + 1)
      );
      const mine = uids("player");
      if (mine.every((u, i) => i === 0 || u > mine[i - 1])) inOrder += 1;
      if (Math.max(...mine) <= mine.length) splitBySide += 1;
    }
    expect(inOrder).toBe(0);
    expect(splitBySide).toBe(0);
  });

  it("dealing uids leaves the shuffle alone", () => {
    // The deck order is the seed's own shuffle, as before uids had a stream.
    const random = mulberry32(7);
    const player = shuffle(RATTLE_RUSH.cards, random);
    const enemy = shuffle(RATTLE_RUSH.cards, random);
    const s = newBattle(7);
    const order = (side: "player" | "enemy") =>
      [...s.sides[side].hand, ...s.sides[side].deck].map((c) => c.unit);
    expect(order("player")).toEqual(player);
    expect(order("enemy")).toEqual(enemy);
    expect(newBattle(7)).toEqual(s);
  });

  it("deals 15-card decks: 3 to the player, 4 to the side going second", () => {
    const s = newBattle(1);
    expect(s.active).toBe("player");
    expect(s.sides.player.hand).toHaveLength(3);
    expect(s.sides.enemy.hand).toHaveLength(4);
    expect(s.sides.player.deck.length + 3).toBe(15);
    expect(s.sides.enemy.deck.length + 4).toBe(15);
    expect(s.sides.player.walker).toBe(20);
  });

  it("power is 2 on the first turn, +1 a turn to 6, and refills", () => {
    let s = newBattle(1);
    const seen: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      seen.push(s.sides.player.power);
      s = endTurn(endTurn(s).state).state;
    }
    expect(seen).toEqual([2, 3, 4, 5, 6, 6]);
    expect(s.sides.enemy.maxPower).toBe(6);
  });

  it("draws 1 a turn, burns past 6 in hand", () => {
    let s = newBattle(3);
    s = endTurn(s).state; // enemy's first turn: no draw, 4 cards
    expect(s.sides.enemy.hand).toHaveLength(4);
    s = endTurn(endTurn(s).state).state; // enemy to 5
    expect(s.sides.enemy.hand).toHaveLength(5);
    s = endTurn(endTurn(s).state).state; // enemy to 6
    expect(s.sides.enemy.hand).toHaveLength(6);
    const { state, events } = endTurn(endTurn(s).state);
    expect(state.sides.enemy.hand).toHaveLength(6);
    expect(events.some((e) => e.type === "burn" && e.side === "enemy")).toBe(
      true
    );
  });

  it("fatigue hits your own Walker for 2, then 3, ...", () => {
    // Past the enemy's first turn (which never draws).
    let s = endTurn(endTurn(newBattle(5)).state).state;
    s.sides.enemy.deck = [];
    let r = endTurn(s);
    expect(r.events).toContainEqual({
      type: "fatigue",
      side: "enemy",
      damage: 2,
    });
    expect(r.state.sides.enemy.walker).toBe(18);
    r = endTurn(endTurn(r.state).state);
    expect(r.state.sides.enemy.walker).toBe(15);
    s = r.state;
    s.sides.enemy.walker = 3;
    s.sides.enemy.fatigue = 4;
    r = endTurn(endTurn(s).state);
    expect(r.state.winner).toBe("player");
  });
});

describe("deploy", () => {
  it("goes into an empty own slot, costs power and starts face-down", () => {
    // No factions: Hot Start would let a cheap mech fire at once.
    const s = newBattle(11, { factions: { player: null, enemy: null } });
    const card = s.sides.player.hand.find(
      (c) => isUnit(c.unit) && costOf(c.unit) <= 2
    )!;
    const { state, events } = apply(s, {
      type: "deploy",
      card: card.uid,
      slot: 4,
    });
    expect(state.sides.player.board[4]).toMatchObject({
      unit: card.unit,
      revealed: false,
      deployedThisTurn: true,
    });
    expect(state.sides.player.power).toBe(2 - costOf(card.unit));
    expect(events[0]).toMatchObject({ type: "deploy", slot: 4 });
    expect(() =>
      apply(state, { type: "deploy", card: card.uid, slot: 4 })
    ).toThrow();
  });

  it("can't deploy what you can't afford", () => {
    const s = battle();
    s.sides.player.hand = [card(900, "artillery")];
    s.sides.player.power = 4;
    expect(() => apply(s, { type: "deploy", card: 900, slot: 0 })).toThrow();
  });

  it("a mech can't attack the turn it is deployed", () => {
    const s = battle({ 0: mech("scout", { deployedThisTurn: true }) });
    expect(attackTargets(s, 0)).toEqual([]);
  });

  it("each ready mech attacks once per turn", () => {
    const s = battle({ 0: mech("scout") });
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "walker" },
    });
    expect(attackTargets(r.state, 0)).toEqual([]);
    const next = endTurn(endTurn(r.state).state).state;
    expect(attackTargets(next, 0)).toContain("walker");
  });
});

describe("targeting", () => {
  const full = {
    0: mech("brawler"),
    1: mech("brawler"),
    2: mech("brawler"),
    3: mech("scout"),
    4: mech("scout"),
    5: mech("scout"),
  };

  it("Scout and Brawler hit the front of their lane, not a guarded back", () => {
    expect(attackTargets(battle({ 1: mech("scout") }, full), 1)).toEqual([1]);
    expect(attackTargets(battle({ 4: mech("brawler") }, full), 4)).toEqual([1]);
  });

  it("Scout and Brawler hit the back when no front guards it", () => {
    const enemy = { 3: mech("scout") };
    expect(attackTargets(battle({ 0: mech("scout") }, enemy), 0)).toEqual([3]);
    expect(attackTargets(battle({ 0: mech("brawler") }, enemy), 0)).toEqual([
      3,
    ]);
  });

  it("Lancer hits either slot of its lane, ignoring guard", () => {
    expect(attackTargets(battle({ 2: mech("lancer") }, full), 2)).toEqual([
      2, 5,
    ]);
  });

  it("Artillery hits the front of any lane, or an unguarded back", () => {
    expect(attackTargets(battle({ 3: mech("artillery") }, full), 3)).toEqual([
      0, 1, 2,
    ]);
    const enemy = { 0: mech("scout"), 4: mech("scout") };
    expect(attackTargets(battle({ 3: mech("artillery") }, enemy), 3)).toEqual([
      0, 4,
    ]);
  });

  it("Holo Decoy can't attack", () => {
    expect(attackTargets(battle({ 0: mech("decoy") }, full), 0)).toEqual([]);
  });

  it("the pattern glyph matches the rules", () => {
    expect(glyphCells(UNITS.scout.pattern, 1)).toEqual([
      "none",
      "hit",
      "none",
      "none",
      "maybe",
      "none",
    ]);
    expect(glyphCells(UNITS.lancer.pattern, 0).slice(0, 4)).toEqual([
      "hit",
      "none",
      "none",
      "hit",
    ]);
    expect(glyphCells(UNITS.decoy.pattern, 0)).not.toContain("hit");
    expect(reachableSlots(null, 0, [])).toEqual([]);
  });
});

describe("bombard", () => {
  it("only when the mech's own lane holds no enemy mech", () => {
    expect(attackTargets(battle({ 0: mech("scout") }, {}), 0)).toEqual([
      "walker",
    ]);
    expect(
      attackTargets(battle({ 0: mech("scout") }, { 3: mech("decoy") }), 0)
    ).toEqual([3]);
    expect(
      attackTargets(battle({ 0: mech("scout") }, { 1: mech("decoy") }), 0)
    ).toEqual(["walker"]);
  });

  it("hits the Walker for the mech's attack and can win", () => {
    const s = battle({ 0: mech("lancer") });
    const r = apply(s, { type: "attack", from: 0, target: { kind: "walker" } });
    expect(r.state.sides.enemy.walker).toBe(17);
    s.sides.enemy.walker = 3;
    const win = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "walker" },
    });
    expect(win.state.winner).toBe("player");
    expect(win.events.at(-1)).toEqual({ type: "win", side: "player" });
    expect(legalActions(win.state)).toEqual([]);
  });
});

describe("combat", () => {
  it("damage persists; hull 0 is destroyed", () => {
    const s = battle(
      { 0: mech("scout", { atk: 2 }), 3: mech("scout", { atk: 2 }) },
      {
        0: mech("artillery", { hull: 6 }),
      }
    );
    const r1 = apply(s, {
      type: "attack",
      from: 3,
      target: { kind: "mech", slot: 0 },
    });
    // No reply: the back Scout is guarded by the front one.
    expect(r1.state.sides.enemy.board[0]?.hull).toBe(4);
    const r2 = apply(r1.state, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r2.state.sides.enemy.board[0]?.hull).toBe(2);
    const r3 = apply(r2.state, { type: "gun", slot: 0 });
    expect(r3.state.sides.enemy.board[0]?.hull).toBe(1);
  });

  it("return fire when the defender survives and can reach the attacker", () => {
    const s = battle({ 0: mech("scout") }, { 0: mech("brawler") });
    const { state, events } = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(events.map((e) => e.type)).toEqual([
      "reveal",
      "attack",
      "reveal",
      "hit",
      "returnFire",
      "hit",
      "destroy",
    ]);
    expect(state.sides.enemy.board[0]?.hull).toBe(
      UNITS.brawler.hull - UNITS.scout.atk
    );
    expect(state.sides.player.board[0]).toBeNull();
  });

  it("no return fire when the defender can't reach (guarded Lancer)", () => {
    const s = battle(
      { 0: mech("scout"), 3: mech("lancer") },
      { 0: mech("artillery") }
    );
    const { state, events } = apply(s, {
      type: "attack",
      from: 3,
      target: { kind: "mech", slot: 0 },
    });
    expect(events.some((e) => e.type === "returnFire")).toBe(false);
    expect(state.sides.player.board[3]?.hull).toBe(UNITS.lancer.hull);
  });

  it("no return fire from a destroyed defender or a Decoy", () => {
    const s = battle({ 0: mech("brawler") }, { 0: mech("scout") });
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r.events.some((e) => e.type === "returnFire")).toBe(false);
    expect(r.state.sides.enemy.board[0]).toBeNull();
  });

  it("hitting a Decoy destroys and reveals it", () => {
    const s = battle({ 0: mech("scout") }, { 0: mech("decoy") });
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r.events).toContainEqual({
      type: "reveal",
      side: "enemy",
      slot: 0,
      unit: "decoy",
    });
    expect(r.events).toContainEqual({
      type: "destroy",
      side: "enemy",
      slot: 0,
      unit: "decoy",
    });
  });

  it("attacking, being attacked and returning fire reveal for good", () => {
    const s = battle({ 0: mech("scout") }, { 0: mech("artillery") });
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r.state.sides.enemy.board[0]?.revealed).toBe(true);
    // The Scout died to return fire; check a survivor instead.
    const s2 = battle({ 0: mech("brawler") }, { 0: mech("brawler") });
    const r2 = apply(s2, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r2.state.sides.player.board[0]?.revealed).toBe(true);
    expect(r2.state.sides.enemy.board[0]?.revealed).toBe(true);
    const later = endTurn(endTurn(r2.state).state).state;
    expect(later.sides.enemy.board[0]?.revealed).toBe(true);
  });
});

describe("walker gun", () => {
  it("deals 1 to a revealed enemy mech, once per turn", () => {
    const s = battle(
      {},
      { 0: mech("brawler", { revealed: true }), 1: mech("scout") }
    );
    const guns = legalActions(s).filter((a) => a.type === "gun");
    expect(guns).toEqual([{ type: "gun", slot: 0 }]);
    const r = apply(s, { type: "gun", slot: 0 });
    expect(r.state.sides.enemy.board[0]?.hull).toBe(3);
    expect(legalActions(r.state).some((a) => a.type === "gun")).toBe(false);
    expect(r.state.sides.enemy.board[0]?.hull).toBe(
      UNITS.brawler.hull - RULES.gunDamage
    );
  });

  it("can't target a face-down mech", () => {
    const s = battle({}, { 0: mech("scout") });
    expect(() => apply(s, { type: "gun", slot: 0 })).toThrow();
  });
});

describe("card instances", () => {
  it("deploys a card with its card data's attack and hull", () => {
    const s = battle();
    s.sides.player.hand = [card(700, "brawler")];
    const r = apply(s, { type: "deploy", card: 700, slot: 0 });
    expect(r.state.sides.player.board[0]).toMatchObject({
      unit: "brawler",
      atk: UNITS.brawler.atk,
      maxHull: UNITS.brawler.hull,
      hull: UNITS.brawler.hull,
    });
  });

  it("fights with the mech's own stats, both ways", () => {
    const s = battle(
      { 0: mech("scout", { atk: 5 }) },
      { 0: mech("brawler", { atk: 1, hull: 8, maxHull: 8 }) }
    );
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r.state.sides.enemy.board[0]?.hull).toBe(3);
    expect(r.state.sides.player.board[0]?.hull).toBe(UNITS.scout.hull - 1);
  });

  it("takes both decks from the options; both Walkers start full", () => {
    const s = newBattle(4, {
      decks: {
        player: ["lancer", "lancer", "lancer", "lancer"],
        enemy: ["scout", "scout", "scout", "scout", "scout"],
      },
    });
    expect(s.sides.player.walker).toBe(RULES.walkerHull);
    expect(s.sides.player.walkerMax).toBe(RULES.walkerHull);
    expect(s.sides.enemy.walker).toBe(RULES.walkerHull);
    expect(
      [...s.sides.player.hand, ...s.sides.player.deck].every(
        (c) => c.unit === "lancer"
      )
    ).toBe(true);
    expect(s.sides.enemy.hand).toHaveLength(4);
    expect(s.sides.enemy.deck).toHaveLength(1);
  });

  it("counts each side's destroyed mechs", () => {
    const s = battle({ 0: mech("lancer") }, { 0: mech("scout") });
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r.state.sides.enemy.lost).toBe(1);
    expect(r.state.sides.player.lost).toBe(0);
  });

  it("shows a face-down mech's cost but not what it is", () => {
    const s = battle({}, { 0: mech("lancer") });
    const seen = publicView(s, "player").sides.enemy.board[0];
    expect(seen).toEqual({ uid: seen?.uid, hidden: true, cost: 3 });
  });
});

describe("0.3.0 review rules", () => {
  it("Artillery bombards only when its own lane is clear", () => {
    const blocked = battle({ 0: mech("artillery") }, { 0: mech("scout") });
    expect(attackTargets(blocked, 0)).toEqual([0]);
    const clear = battle({ 0: mech("artillery") }, { 1: mech("scout") });
    expect(attackTargets(clear, 0)).toEqual([1, "walker"]);
  });

  it("the second side starts its first turn with exactly 4 cards", () => {
    const s = newBattle(3);
    const r = endTurn(s);
    expect(r.state.active).toBe("enemy");
    expect(r.state.sides.enemy.hand).toHaveLength(4);
    expect(r.events.some((e) => e.type === "draw")).toBe(false);
    const back = endTurn(r.state);
    expect(back.state.sides.player.hand.length).toBe(
      s.sides.player.hand.length + 1
    );
  });
});

describe("going second", () => {
  it("gets one extra power on its first turn only", () => {
    const first = endTurn(newBattle(3)).state;
    expect(first.sides.enemy.maxPower).toBe(RULES.startPower + 1);
    const second = endTurn(endTurn(first).state).state;
    expect(second.sides.enemy.maxPower).toBe(RULES.startPower + 1);
    const third = endTurn(endTurn(second).state).state;
    expect(third.sides.enemy.maxPower).toBe(RULES.startPower + 2);
  });
});

describe("a steady opening hand (0.43.1)", () => {
  const deck = IRON_LINE.cards;
  const opens = (state: BattleState) =>
    state.sides.player.hand.some(
      ({ unit }) => !isOrder(unit) && costOf(unit) <= RULES.startPower
    );
  const units = (state: BattleState) =>
    [...state.sides.player.hand, ...state.sides.player.deck]
      .map((c) => c.unit)
      .sort();

  it("always holds a mech you can play on turn one", () => {
    const decks = { player: deck, enemy: deck };
    let mended = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const plain = newBattle(seed, { decks });
      const steady = newBattle(seed, { decks, steady: { player: true } });
      expect(opens(steady)).toBe(true);
      expect(steady.sides.player.hand).toHaveLength(RULES.openingHand);
      expect(units(steady)).toEqual(units(plain));
      // A hand that was fine, and the other side, are left alone.
      if (opens(plain)) expect(steady).toEqual(plain);
      else mended += 1;
      expect(steady.sides.enemy).toEqual(plain.sides.enemy);
    }
    expect(mended).toBeGreaterThan(0);
  });

  it("does nothing for a deck without one", () => {
    const heavy = { player: copies(15, "brawler"), enemy: deck };
    expect(newBattle(3, { decks: heavy, steady: { player: true } })).toEqual(
      newBattle(3, { decks: heavy })
    );
  });
});
