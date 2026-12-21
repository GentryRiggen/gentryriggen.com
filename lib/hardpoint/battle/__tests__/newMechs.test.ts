import { chooseAction, predictAttack } from "../ai";
import { UNITS, UNIT_IDS, glyphCells, unitsCosting } from "../cards";
import { apply, isLegal, legalActions } from "../engine";
import { battle, card, mech } from "../testing/fixtures";
import type { Action, BattleState, SlotIndex } from "../types";
import { publicView } from "../view";

function attackTargets(state: BattleState, from: SlotIndex) {
  return legalActions(state)
    .filter(
      (a): a is Extract<Action, { type: "attack" }> =>
        a.type === "attack" && a.from === from
    )
    .map((a) => (a.target.kind === "walker" ? "walker" : a.target.slot));
}

const deploySlots = (state: BattleState, uid: number) =>
  legalActions(state)
    .filter((a) => a.type === "deploy" && a.card === uid)
    .map((a) => (a.type === "deploy" ? a.slot : -1));

describe("Stalker", () => {
  it("is an empty slot to the opponent, no cost shown; its owner sees it", () => {
    const s = battle({}, { 0: mech("stalker"), 3: mech("scout") });
    const view = publicView(s, "player");
    expect(view.sides.enemy.board[0]).toBeNull();
    expect(view.sides.enemy.board[3]).toMatchObject({ hidden: true, cost: 1 });
    expect(JSON.stringify(view.sides.enemy.board)).not.toContain("stalker");
    expect(publicView(s, "enemy").sides.enemy.board[0]).toMatchObject({
      unit: "stalker",
    });
  });

  it("is never face-down: a cost-2 card back is any cost-2 mech but a Stalker", () => {
    expect(unitsCosting(2)).toEqual(
      // A Relay and a Field Medic land face-up (0.91.0): never card backs.
      UNIT_IDS.filter(
        (id) =>
          UNITS[id].cost === 2 && id !== "stalker" && !UNITS[id].landsFaceUp
      )
    );
    expect(unitsCosting(2)).toEqual(
      expect.arrayContaining(["spotter", "strider"])
    );
  });

  it("hits either slot of its lane past a guard, and stays hidden after", () => {
    // Behind its own guard, so nothing can answer it.
    const s = battle(
      { 0: mech("decoy"), 3: mech("stalker") },
      { 0: mech("brawler"), 3: mech("artillery") }
    );
    expect(attackTargets(s, 3)).toEqual([0, 3]);
    const r = apply(s, {
      type: "attack",
      from: 3,
      target: { kind: "mech", slot: 3 },
    });
    expect(r.state.sides.player.board[3]).toMatchObject({
      revealed: false,
      hasAttacked: true,
    });
    expect(
      r.events.some((e) => e.type === "reveal" && e.side === "player")
    ).toBe(false);
    expect(publicView(r.state, "enemy").sides.player.board[3]).toBeNull();
  });

  it("return fire hitting a Stalker reveals it", () => {
    // A front Stalker hits a Brawler, which can reach the lane's front.
    const s = battle({ 0: mech("stalker") }, { 0: mech("brawler") });
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(r.events).toContainEqual({
      type: "reveal",
      side: "player",
      slot: 0,
      unit: "stalker",
    });
    // 3 back destroys the 2-hull Stalker.
    expect(r.state.sides.player.board[0]).toBeNull();
  });

  it("an attack aimed past an unseen Stalker bumps into it: revealed, the shot spent", () => {
    // From the player's side the enemy's left front looks empty, so the
    // back Artillery looks open to a Brawler.
    const s = battle(
      { 0: mech("brawler") },
      { 0: mech("stalker"), 3: mech("artillery") }
    );
    expect(attackTargets(s, 0)).toEqual([3]);
    const action: Action = {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 3 },
    };
    expect(isLegal(s, action)).toBe(true);
    const r = apply(s, action);
    expect(r.events).toEqual([
      { type: "blocked", side: "player", from: 0, lane: 0 },
      { type: "reveal", side: "enemy", slot: 0, unit: "stalker" },
    ]);
    // The bump costs the shot: the Brawler stays put and can't fire again
    // this turn (a free bump would be a free scan).
    expect(r.state.sides.player.board[0]).toMatchObject({
      hasAttacked: true,
      revealed: false,
    });
    expect(r.state.sides.enemy.board[3]?.hull).toBe(UNITS.artillery.hull);
    expect(attackTargets(r.state, 0)).toEqual([]);
    // Next turn it guards in plain sight: the Brawler hits it instead.
    const next = { ...r.state, sides: { ...r.state.sides } };
    next.sides.player = {
      ...next.sides.player,
      board: next.sides.player.board.map((m) =>
        m ? { ...m, hasAttacked: false } : m
      ),
    };
    expect(attackTargets(next, 0)).toEqual([0]);
  });

  it("a bump spends an Overcharge with the shot", () => {
    const s = battle(
      { 0: mech("brawler", { boost: 2 }) },
      { 0: mech("stalker"), 3: mech("artillery") }
    );
    const r = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 3 },
    });
    expect(r.state.sides.player.board[0]).toMatchObject({
      hasAttacked: true,
      boost: 0,
    });
  });

  it("blocks a shot at the Walker through its lane, and shows itself", () => {
    const s = battle({ 1: mech("scout") }, { 4: mech("stalker") });
    expect(attackTargets(s, 1)).toEqual(["walker"]);
    const r = apply(s, { type: "attack", from: 1, target: { kind: "walker" } });
    expect(r.state.sides.enemy.walker).toBe(s.sides.enemy.walker);
    expect(r.events[0]).toEqual({
      type: "blocked",
      side: "player",
      from: 1,
      lane: 1,
    });
    expect(r.state.sides.enemy.board[4]?.revealed).toBe(true);
    expect(r.state.sides.player.board[1]?.hasAttacked).toBe(true);
    expect(attackTargets(r.state, 1)).toEqual([]);
  });

  it("the Walker gun can't aim at what it can't see", () => {
    const s = battle({}, { 0: mech("stalker") });
    expect(legalActions(s).some((a) => a.type === "gun")).toBe(false);
    expect(() => apply(s, { type: "gun", slot: 0 })).toThrow();
  });
});

describe("Scout ping", () => {
  it("a Scout deployed into a lane reveals the Stalkers in that lane only", () => {
    const s = battle(
      {},
      {
        0: mech("stalker"),
        3: mech("brawler"),
        1: mech("stalker"),
      }
    );
    s.sides.player.hand = [card(900, "scout")];
    const r = apply(s, { type: "deploy", card: 900, slot: 3 });
    expect(r.events).toContainEqual({
      type: "scan",
      side: "player",
      slot: 3,
      lane: 0,
      kind: "stealth",
    });
    expect(r.state.sides.enemy.board[0]?.revealed).toBe(true);
    // Face-down mechs stay face-down; other lanes aren't pinged.
    expect(r.state.sides.enemy.board[3]?.revealed).toBe(false);
    expect(r.state.sides.enemy.board[1]?.revealed).toBe(false);
  });

  it("finds nothing, says nothing", () => {
    const s = battle({}, { 0: mech("brawler") });
    s.sides.player.hand = [card(900, "scout")];
    const r = apply(s, { type: "deploy", card: 900, slot: 0 });
    expect(r.events.map((e) => e.type)).toEqual(["deploy"]);
  });
});

describe("Spotter", () => {
  it("on deploy reveals every enemy mech in its lane, Stalkers too", () => {
    const s = battle(
      {},
      { 2: mech("brawler"), 5: mech("stalker"), 1: mech("lancer") }
    );
    s.sides.player.hand = [card(900, "spotter")];
    const r = apply(s, { type: "deploy", card: 900, slot: 2 });
    expect(r.events).toContainEqual({
      type: "scan",
      side: "player",
      slot: 2,
      lane: 2,
      kind: "lane",
    });
    expect(r.state.sides.enemy.board[2]?.revealed).toBe(true);
    expect(r.state.sides.enemy.board[5]?.revealed).toBe(true);
    expect(r.state.sides.enemy.board[1]?.revealed).toBe(false);
    // It stays face-down itself.
    expect(r.state.sides.player.board[2]?.revealed).toBe(false);
  });

  it("hits like a Scout: the front of its lane, or the back if it's empty", () => {
    expect(UNITS.spotter.pattern).toEqual(UNITS.scout.pattern);
    const s = battle({ 1: mech("spotter") }, { 4: mech("scout") });
    expect(attackTargets(s, 1)).toEqual([4]);
  });
});

describe("Drone Bay", () => {
  it("deploys to the back row only", () => {
    const s = battle();
    s.sides.player.hand = [card(900, "dronebay")];
    expect(deploySlots(s, 900)).toEqual([3, 4, 5]);
    expect(isLegal(s, { type: "deploy", card: 900, slot: 0 })).toBe(false);
    expect(() => apply(s, { type: "deploy", card: 900, slot: 1 })).toThrow();
  });

  it("hits any revealed enemy mech, any lane and row, past guards", () => {
    const s = battle(
      { 4: mech("dronebay") },
      {
        0: mech("brawler", { revealed: true }),
        3: mech("lancer", { revealed: true }),
        2: mech("scout"),
        5: mech("stalker"),
      }
    );
    // Face-down and unseen mechs are out of its sight; no Walker shots.
    expect(attackTargets(s, 4)).toEqual([0, 3]);
    expect(glyphCells(UNITS.dronebay.pattern, 1)).toEqual(
      Array(6).fill("seen")
    );
  });

  it("never takes return fire, and can't bombard an open lane", () => {
    const s = battle(
      { 3: mech("dronebay") },
      { 1: mech("brawler", { revealed: true }) }
    );
    expect(attackTargets(s, 3)).toEqual([1]);
    const r = apply(s, {
      type: "attack",
      from: 3,
      target: { kind: "mech", slot: 1 },
    });
    expect(r.events.some((e) => e.type === "returnFire")).toBe(false);
    expect(r.state.sides.player.board[3]?.hull).toBe(UNITS.dronebay.hull);
    expect(
      predictAttack(publicView(s, "player"), 3, { kind: "mech", slot: 1 })[0]
    ).toMatchObject({ back: 0 });
  });

  it("answers a revealed attacker anywhere, but never an unseen Stalker", () => {
    const s = battle(
      { 0: mech("scout"), 5: mech("stalker") },
      { 3: mech("dronebay") }
    );
    const scout = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 3 },
    });
    expect(scout.events).toContainEqual({
      type: "returnFire",
      side: "enemy",
      from: 3,
      to: 0,
      damage: UNITS.dronebay.atk,
    });
    const s2 = battle({ 3: mech("stalker") }, { 3: mech("dronebay") });
    const stalker = apply(s2, {
      type: "attack",
      from: 3,
      target: { kind: "mech", slot: 3 },
    });
    expect(stalker.events.some((e) => e.type === "returnFire")).toBe(false);
  });
});

describe("AI and the new mechs", () => {
  it("chooses the same with or without a hidden Stalker on your side", () => {
    const base = battle(
      { 1: mech("brawler"), 4: mech("scout") },
      { 1: mech("scout"), 3: mech("lancer") },
      "enemy"
    );
    base.sides.enemy.hand = [card(901, "spotter"), card(902, "dronebay")];
    const withStalker = JSON.parse(JSON.stringify(base)) as BattleState;
    withStalker.sides.player.board[0] = mech("stalker");
    expect(publicView(withStalker, "enemy")).toEqual(publicView(base, "enemy"));
    expect(chooseAction(publicView(withStalker, "enemy"))).toEqual(
      chooseAction(publicView(base, "enemy"))
    );
  });

  it("only ever deploys a Drone Bay to the back row", () => {
    const s = battle({}, {}, "enemy");
    s.sides.enemy.hand = [card(902, "dronebay")];
    const action = chooseAction(publicView(s, "enemy"));
    if (action.type === "deploy") expect(action.slot).toBeGreaterThan(2);
  });
});

describe("return fire and unseen Stalkers", () => {
  const shot: Action = {
    type: "attack",
    from: 3,
    target: { kind: "mech", slot: 0 },
  };
  /** A back Lancer shoots an enemy Brawler that may answer down the lane. */
  const scene = (front: ReturnType<typeof mech> | null) =>
    battle(
      {
        3: mech("lancer", { hull: 9, maxHull: 9 }),
        ...(front ? { 0: front } : {}),
      },
      { 0: mech("brawler", { hull: 9, maxHull: 9, revealed: true }) }
    );
  const answered = (s: BattleState) =>
    apply(s, shot).events.some((e) => e.type === "returnFire");

  it("is decided as the defender sees the board: an unseen guard changes nothing", () => {
    // The Brawler can't see the Stalker in front of the Lancer, so its
    // answer goes as if the lane's front were empty.
    expect(answered(scene(null))).toBe(true);
    expect(answered(scene(mech("stalker")))).toBe(true);
    // The Stalker stays unseen.
    const r = apply(scene(mech("stalker")), shot);
    expect(r.state.sides.player.board[0]?.revealed).toBe(false);
    // A guard the defender can see does stop it.
    expect(answered(scene(mech("stalker", { revealed: true })))).toBe(false);
    expect(answered(scene(mech("scout")))).toBe(false);
  });

  it("the AI's prediction agrees with the engine", () => {
    for (const front of [null, mech("stalker"), mech("scout")]) {
      const s = scene(front);
      const [outcome] = predictAttack(
        publicView(s, "player"),
        3,
        shot.type === "attack" ? shot.target : { kind: "walker" }
      );
      expect(outcome.back > 0).toBe(answered(s));
    }
  });
});
