import { chooseAction, predictAttack, scoreAction } from "../ai";
import { RULES, STARTER_DECK, UNITS, specsOf } from "../cards";
import { apply, legalActions, newBattle } from "../engine";
import { NO_PERKS, type Perks, mergePerks } from "../perks";
import { battle, card, mech } from "../testing/fixtures";
import type { Action, BattleState, Side } from "../types";
import { publicView } from "../view";

/** A fixture battle with perks on one or both sides. */
function withPerks(
  s: BattleState,
  perks: Partial<Record<Side, Partial<Perks>>>
): BattleState {
  for (const side of ["player", "enemy"] as const) {
    const p = { ...NO_PERKS, ...perks[side] };
    s.sides[side].perks = p;
    s.sides[side].shield = p.walkerShield;
  }
  return s;
}

const attack = (from: 0 | 1 | 2 | 3 | 4 | 5, slot: 0 | 1 | 2 | 3 | 4 | 5) =>
  ({ type: "attack", from, target: { kind: "mech", slot } }) as Action;

describe("perks", () => {
  it("add up: numbers sum, flags or together", () => {
    expect(
      mergePerks([{ heavyHull: 2 }, { heavyHull: 1, jammer: true }, {}])
    ).toEqual({ ...NO_PERKS, heavyHull: 3, jammer: true });
  });

  it("are public: both sides see each other's", () => {
    const s = withPerks(battle(), { enemy: { firstShotBonus: 1 } });
    expect(publicView(s, "player").sides.enemy.perks.firstShotBonus).toBe(1);
  });
});

describe("Reinforced Frame (heavyHull)", () => {
  it("adds hull to mechs costing 4 or more, not to cheaper ones", () => {
    const s = withPerks(battle(), { player: { heavyHull: 2 } });
    s.sides.player.power = 10;
    s.sides.player.hand = [card(900, "artillery"), card(901, "brawler")];
    const a = apply(s, { type: "deploy", card: 900, slot: 3 }).state;
    expect(a.sides.player.board[3]).toMatchObject({
      hull: UNITS.artillery.hull + 2,
      maxHull: UNITS.artillery.hull + 2,
    });
    const b = apply(a, { type: "deploy", card: 901, slot: 0 }).state;
    expect(b.sides.player.board[0]?.hull).toBe(UNITS.brawler.hull);
  });

  it("the AI counts it on a face-down card", () => {
    // A face-down cost-4 card is a Drone Bay: 4 hull, 6 with the Frame. A
    // Lancer's 4 destroys one, not the other.
    const scene = (frame: number) =>
      withPerks(
        battle(
          { 0: mech("lancer") },
          { 3: mech("dronebay", { hull: 4 + frame, maxHull: 4 + frame }) }
        ),
        { enemy: { heavyHull: frame } }
      );
    const hits = (s: BattleState) =>
      predictAttack(publicView(s, "player"), 0, { kind: "mech", slot: 3 });
    expect(hits(scene(0))[0].destroyed).toBe(true);
    expect(hits(scene(2))[0].destroyed).toBe(false);
  });
});

describe("Targeting Uplink (bombardBonus)", () => {
  it("adds to a mech's shot at the Walker, and the AI knows it", () => {
    const s = withPerks(battle({ 1: mech("scout") }), {
      player: { bombardBonus: 2 },
    });
    const r = apply(s, {
      type: "attack",
      from: 1,
      target: { kind: "walker" },
    });
    expect(r.state.sides.enemy.walker).toBe(s.sides.enemy.walker - 4);
    expect(r.events).toContainEqual(
      expect.objectContaining({ type: "attack", damage: 4 })
    );
    const [o] = predictAttack(publicView(s, "player"), 1, { kind: "walker" });
    expect(o.damage).toBe(4);
  });

  it("does nothing for shots at mechs or the Walker gun", () => {
    const s = withPerks(
      battle({ 0: mech("scout") }, { 0: mech("brawler", { revealed: true }) }),
      { player: { bombardBonus: 2 } }
    );
    const r = apply(s, attack(0, 0));
    expect(r.state.sides.enemy.board[0]?.hull).toBe(UNITS.brawler.hull - 2);
    const g = apply(s, { type: "gun", slot: 0 });
    expect(g.state.sides.enemy.board[0]?.hull).toBe(
      UNITS.brawler.hull - RULES.gunDamage
    );
  });
});

describe("Quick Deploy (firstTurnPower)", () => {
  it("adds power on the first turn only", () => {
    const s = newBattle(3, {
      perks: { player: { ...NO_PERKS, firstTurnPower: 1 } },
    });
    expect(s.sides.player.power).toBe(RULES.startPower + 1);
    const t2 = apply(apply(s, { type: "end" }).state, { type: "end" }).state;
    expect(t2.sides.player.maxPower).toBe(RULES.startPower + 1);
    const t3 = apply(apply(t2, { type: "end" }).state, { type: "end" }).state;
    expect(t3.sides.player.maxPower).toBe(RULES.startPower + 2);
  });
});

describe("Salvage Rig (salvagePower)", () => {
  it("gives power each time an enemy mech is destroyed on your turn", () => {
    const s = withPerks(
      battle(
        { 0: mech("scout"), 1: mech("scout") },
        { 0: mech("decoy"), 1: mech("decoy") }
      ),
      { player: { salvagePower: 1 } }
    );
    s.sides.player.power = 0;
    const a = apply(s, attack(0, 0));
    expect(a.state.sides.player.power).toBe(1);
    expect(a.events).toContainEqual({
      type: "salvage",
      side: "player",
      power: 1,
    });
    const b = apply(a.state, attack(1, 1));
    expect(b.state.sides.player.power).toBe(2);
  });

  it("gives nothing for your own losses, or on their turn", () => {
    // Their Scout trades into our Decoy on their turn: we gain nothing.
    const s = withPerks(
      battle({ 0: mech("decoy") }, { 0: mech("scout") }, "enemy"),
      { player: { salvagePower: 1 }, enemy: {} }
    );
    s.sides.player.power = 0;
    const r = apply(s, attack(0, 0));
    expect(r.state.sides.player.power).toBe(0);
    expect(r.events.some((e) => e.type === "salvage")).toBe(false);
  });
});

describe("Signal Jammer (jammer)", () => {
  it("a Scan on its lanes shows nothing, but still draws", () => {
    const s = withPerks(
      battle({}, { 0: mech("stalker"), 3: mech("brawler") }),
      { enemy: { jammer: true } }
    );
    s.sides.player.hand = [card(900, "scan")];
    const r = apply(s, {
      type: "order",
      card: 900,
      target: { kind: "lane", lane: 0 },
    });
    expect(r.events.some((e) => e.type === "reveal")).toBe(false);
    expect(r.state.sides.player.hand).toHaveLength(1);
  });

  it("a Spotter shows nothing; a Scout's ping still finds a Stalker", () => {
    const s = withPerks(
      battle({}, { 0: mech("stalker"), 3: mech("brawler") }),
      { enemy: { jammer: true } }
    );
    s.sides.player.hand = [card(900, "spotter"), card(901, "scout")];
    const spotted = apply(s, { type: "deploy", card: 900, slot: 0 });
    expect(spotted.events.some((e) => e.type === "reveal")).toBe(false);
    const pinged = apply(spotted.state, { type: "deploy", card: 901, slot: 3 });
    expect(pinged.events).toContainEqual({
      type: "reveal",
      side: "enemy",
      slot: 0,
      unit: "stalker",
    });
  });

  it("an Intel Feed doesn't show its mechs", () => {
    const s = withPerks(battle(), { enemy: { jammer: true } });
    s.sides.player.watchLane = 1;
    s.active = "enemy";
    s.sides.enemy.hand = [card(900, "brawler")];
    const r = apply(s, { type: "deploy", card: 900, slot: 1 });
    expect(r.state.sides.enemy.board[1]?.revealed).toBe(false);
  });
});

describe("Hot Barrels (firstShotBonus)", () => {
  it("adds to the first shot each turn, not the second", () => {
    const s = withPerks(
      battle(
        { 0: mech("scout"), 1: mech("scout") },
        {
          0: mech("artillery", { revealed: true }),
          1: mech("artillery", { revealed: true }),
        }
      ),
      { player: { firstShotBonus: 1 } }
    );
    const view = publicView(s, "player");
    expect(predictAttack(view, 0, { kind: "mech", slot: 0 })[0].damage).toBe(3);
    const a = apply(s, attack(0, 0)).state;
    expect(a.sides.enemy.board[0]?.hull).toBe(UNITS.artillery.hull - 3);
    expect(
      predictAttack(publicView(a, "player"), 1, { kind: "mech", slot: 1 })[0]
        .damage
    ).toBe(2);
    const b = apply(a, attack(1, 1)).state;
    expect(b.sides.enemy.board[1]?.hull).toBe(UNITS.artillery.hull - 2);
  });

  it("a bump into a Stalker doesn't use it up", () => {
    const s = withPerks(
      battle(
        { 0: mech("brawler"), 1: mech("scout") },
        {
          0: mech("stalker"),
          3: mech("artillery"),
          1: mech("artillery", { revealed: true }),
        }
      ),
      { player: { firstShotBonus: 1 } }
    );
    const bumped = apply(s, attack(0, 3)).state;
    expect(bumped.sides.player.hasFired).toBe(false);
    const shot = apply(bumped, attack(1, 1)).state;
    expect(shot.sides.enemy.board[1]?.hull).toBe(UNITS.artillery.hull - 3);
  });
});

describe("Deep Hand (handBonus, openingBonus)", () => {
  it("starts with one more card and holds seven", () => {
    const perks = { ...NO_PERKS, handBonus: 1, openingBonus: 1 };
    const s = newBattle(5, { perks: { player: perks, enemy: perks } });
    expect(s.sides.player.hand).toHaveLength(RULES.openingHand + 1);
    expect(s.sides.enemy.hand).toHaveLength(RULES.openingHand + 2);
    const full = withPerks(battle(), { player: { handBonus: 1 } });
    full.sides.player.hand = specsOf(STARTER_DECK)
      .slice(0, 6)
      .map((c, i) => ({ ...c, uid: 800 + i }));
    full.active = "enemy";
    const drawn = apply(full, { type: "end" }).state;
    expect(drawn.sides.player.hand).toHaveLength(7);
  });
});

describe("Ghost Protocol (ghost)", () => {
  it("firing doesn't reveal the shooter; being hit still does", () => {
    const s = withPerks(
      battle({ 0: mech("lancer") }, { 0: mech("brawler", { hull: 9 }) }),
      { player: { ghost: true } }
    );
    const r = apply(s, attack(0, 0));
    // The Brawler answers, and that hit shows the Lancer.
    expect(
      r.events.find((e) => e.type === "reveal" && e.side === "player")
    ).toBeDefined();
    const behind = withPerks(
      battle(
        { 0: mech("decoy"), 3: mech("lancer") },
        { 3: mech("brawler", { hull: 9 }) }
      ),
      { player: { ghost: true } }
    );
    const quiet = apply(behind, attack(3, 3));
    expect(quiet.state.sides.player.board[3]?.revealed).toBe(false);
    expect(
      publicView(quiet.state, "enemy").sides.player.board[3]
    ).toMatchObject({
      hidden: true,
    });
  });
});

describe("Servo Legs (freeLegs)", () => {
  it("every mech deployed has Legs, except a Decoy", () => {
    const s = withPerks(battle(), { player: { freeLegs: true } });
    s.sides.player.hand = [card(900, "brawler"), card(901, "decoy")];
    const a = apply(s, { type: "deploy", card: 900, slot: 0 }).state;
    const b = apply(a, { type: "deploy", card: 901, slot: 1 }).state;
    expect(b.sides.player.board[0]?.legs).toBe(1);
    expect(b.sides.player.board[1]?.legs).toBe(0);
    const next = apply(apply(b, { type: "end" }).state, { type: "end" }).state;
    expect(
      legalActions(next).some((x) => x.type === "move" && x.from === 0)
    ).toBe(true);
  });
});

describe("Scrap Shield (walkerShield)", () => {
  it("stops the first hit on the Walker, then lets the rest through", () => {
    const s = withPerks(battle({ 1: mech("lancer") }), {
      enemy: { walkerShield: 1 },
    });
    expect(publicView(s, "player").sides.enemy.shield).toBe(1);
    const [o] = predictAttack(publicView(s, "player"), 1, { kind: "walker" });
    expect(o.damage).toBe(0);
    const r = apply(s, { type: "attack", from: 1, target: { kind: "walker" } });
    expect(r.state.sides.enemy.walker).toBe(s.sides.enemy.walker);
    expect(r.events).toContainEqual({
      type: "shield",
      side: "enemy",
      prevented: UNITS.lancer.atk,
    });
    expect(r.state.sides.enemy.shield).toBe(0);
    const again = withPerks(battle({ 1: mech("lancer") }), {});
    again.sides.enemy.walker = r.state.sides.enemy.walker;
    const hit = apply(again, {
      type: "attack",
      from: 1,
      target: { kind: "walker" },
    });
    expect(hit.state.sides.enemy.walker).toBe(
      r.state.sides.enemy.walker - UNITS.lancer.atk
    );
  });

  it("a new battle starts with the shield up", () => {
    const s = newBattle(9, {
      perks: { enemy: { ...NO_PERKS, walkerShield: 1 } },
    });
    expect(s.sides.enemy.shield).toBe(1);
    expect(s.sides.player.shield).toBe(0);
  });
});

describe("Intel Feed (intel)", () => {
  it("watches one enemy lane, picked from the seed", () => {
    const perks = { ...NO_PERKS, intel: true };
    const a = newBattle(11, { perks: { player: perks } });
    expect([0, 1, 2]).toContain(a.sides.player.watchLane);
    expect(a.sides.enemy.watchLane).toBeNull();
    expect(newBattle(11, { perks: { player: perks } })).toEqual(a);
    // Its own stream: the decks deal the same as without it.
    expect(a.sides.player.deck).toEqual(newBattle(11).sides.player.deck);
  });

  it("reveals what they deploy or step into that lane, Stalkers too", () => {
    const s = battle({}, { 2: mech("brawler", { legs: 1 }) }, "enemy");
    s.sides.player.watchLane = 1;
    s.sides.enemy.hand = [card(900, "stalker"), card(901, "scout")];
    const a = apply(s, { type: "deploy", card: 900, slot: 4 });
    expect(a.events).toContainEqual({ type: "intel", side: "player", lane: 1 });
    expect(a.state.sides.enemy.board[4]?.revealed).toBe(true);
    const b = apply(a.state, { type: "deploy", card: 901, slot: 0 });
    expect(b.state.sides.enemy.board[0]?.revealed).toBe(false);
    const c = apply(b.state, { type: "move", from: 2, to: 1 });
    expect(c.state.sides.enemy.board[1]?.revealed).toBe(true);
  });
});

describe("modules and the AI", () => {
  it("values a bombard by the perks it can see", () => {
    const bombard: Action = {
      type: "attack",
      from: 1,
      target: { kind: "walker" },
    };
    const score = (perks: Partial<Record<Side, Partial<Perks>>>) => {
      const s = withPerks(battle({ 1: mech("scout") }), perks);
      s.sides.player.hand = [];
      return scoreAction(publicView(s, "player"), bombard);
    };
    const plain = score({});
    expect(score({ player: { bombardBonus: 2 } })).toBeGreaterThan(plain);
    expect(score({ enemy: { walkerShield: 1 } })).toBeLessThan(plain);
    const s = withPerks(battle({ 1: mech("scout") }), {
      player: { bombardBonus: 2 },
    });
    s.sides.player.hand = [];
    expect(chooseAction(publicView(s, "player"))).toEqual(bombard);
  });
});
