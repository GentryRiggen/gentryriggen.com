import { chooseAction, predictAttack } from "../ai";
import { UNITS, specsOf } from "../cards";
import { apply, legalActions, newBattle } from "../engine";
import type { BattleState, CardId, Mech, UnitId } from "../types";
import { isHidden, publicView } from "../view";
import { aiBot } from "../testing/bots";
import { battle, mech } from "../testing/fixtures";

/**
 * The same battle with every face-down player mech and card swapped, and
 * every unseen Stalker moved to another empty slot (or gone).
 */
function swapHidden(state: BattleState): BattleState {
  const swap: Partial<Record<UnitId, UnitId>> = {
    scout: "decoy",
    decoy: "scout",
    brawler: "lancer",
    lancer: "brawler",
    stalker: "spotter",
    spotter: "stalker",
  };
  const copy = JSON.parse(JSON.stringify(state)) as BattleState;
  const player = copy.sides.player;
  const board = player.board.map((m: Mech | null) => {
    if (!m || m.revealed) return m;
    // A Stalker isn't face-down, it's unseen: moved below instead.
    if (m.unit === "stalker" || m.unit === "spotter") return m;
    const unit = swap[m.unit] ?? m.unit;
    return {
      ...m,
      unit,
      atk: UNITS[unit].atk,
      maxHull: UNITS[unit].hull,
      hull: UNITS[unit].hull,
    };
  });
  const unseen = board.flatMap((m, i) =>
    m && m.unit === "stalker" && !m.revealed ? [i] : []
  );
  for (const from of unseen) {
    const stalker = board[from];
    board[from] = null;
    const to = board.findIndex((m, i) => !m && i !== from);
    if (to >= 0 && (to + from) % 2 === 0) board[to] = stalker;
  }
  player.board = board;
  // The hand swaps orders for other orders, and mechs for orders too.
  const handSwap: Partial<Record<CardId, CardId>> = {
    ...swap,
    scout: "scan",
    scan: "scout",
    emp: "barrage",
    barrage: "emp",
    fieldRepair: "overcharge",
    overcharge: "fieldRepair",
  };
  player.hand = player.hand.map((c) => ({
    ...c,
    unit: handSwap[c.unit] ?? c.unit,
  }));
  player.deck = [...player.deck].reverse();
  return copy;
}

/**
 * A deck with every new mech in it, for both sides; every other card has
 * Legs (the Stalkers too), so moves and hidden moves come up.
 */
const MIXED = specsOf([
  "scout",
  "scout",
  "decoy",
  "stalker",
  "stalker",
  "spotter",
  "spotter",
  "brawler",
  "lancer",
  "dronebay",
  "dronebay",
  "artillery",
]).map((c, i) => (i % 2 === 1 ? { ...c, legs: 1 } : c));

/** A deck with every order in it, for both sides (0.9.0). */
const ORDERED = specsOf([
  "scout",
  "scout",
  "stalker",
  "spotter",
  "brawler",
  "lancer",
  "artillery",
  "scan",
  "emp",
  "fieldRepair",
  "overcharge",
  "barrage",
]);

describe("publicView", () => {
  it("shows the opponent's face-down mechs as cost only, hand as a count", () => {
    const s = battle(
      { 0: mech("lancer", { revealed: true }) },
      { 0: mech("brawler"), 1: mech("scout", { revealed: true }) }
    );
    const view = publicView(s, "player");
    const hidden = view.sides.enemy.board[0]!;
    expect(isHidden(hidden)).toBe(true);
    expect(hidden).toEqual({
      uid: hidden.uid,
      hidden: true,
      cost: 3,
      guns: 0,
      plating: 0,
      legs: 0,
    });
    expect(view.sides.enemy.board[1]).toMatchObject({ unit: "scout" });
    expect(view.sides.enemy.hand).toBeNull();
    expect(view.sides.enemy.handCount).toBe(s.sides.enemy.hand.length);
    expect(view.sides.player.board[0]).toMatchObject({ unit: "lancer" });
    expect(JSON.stringify(view.sides.enemy)).not.toContain("brawler");
    expect(view.sides.player).not.toHaveProperty("deck");
  });
});

describe("AI", () => {
  it("never reads hidden info: same choices when hidden mechs are swapped or Stalkers moved", () => {
    let checked = 0;
    let withStalker = 0;
    let moves = 0;
    let hiddenMoves = 0;
    let orders = 0;
    for (let seed = 1; seed <= 80; seed += 1) {
      // A third of the games bring Stalkers, Spotters and Drone Bays, and
      // a third every order.
      const decks = [undefined, MIXED, ORDERED][seed % 3];
      let s = newBattle(
        seed,
        decks && { decks: { player: decks, enemy: decks } }
      );
      while (!s.winner && s.round <= 12) {
        if (s.active === "enemy") {
          const real = aiBot(s);
          expect(aiBot(swapHidden(s))).toEqual(real);
          checked += 1;
          if (s.sides.player.board.some((m) => m?.unit === "stalker")) {
            withStalker += 1;
          }
          if (real.type === "order") orders += 1;
          s = apply(s, real).state;
        } else {
          const action = aiBot(s);
          const mover =
            action.type === "move" && s.sides.player.board[action.from];
          if (mover) {
            moves += 1;
            if (mover.unit === "stalker" && !mover.revealed) hiddenMoves += 1;
          }
          s = apply(s, action).state;
        }
      }
    }
    expect(checked).toBeGreaterThan(400);
    expect(withStalker).toBeGreaterThan(50);
    // The player's mechs stepped about, unseen Stalkers too.
    expect(moves).toBeGreaterThan(20);
    expect(hiddenMoves).toBeGreaterThan(0);
    expect(orders).toBeGreaterThan(20);
  });

  it("takes lethal when it can", () => {
    const s = battle({}, { 1: mech("scout") }, "enemy");
    s.sides.player.walker = 2;
    s.sides.player.board[0] = mech("brawler");
    expect(chooseAction(publicView(s, "enemy"))).toEqual({
      type: "attack",
      from: 1,
      target: { kind: "walker" },
    });
  });

  it("prefers a clean kill over a losing trade", () => {
    const s = battle(
      {
        0: mech("scout", { revealed: true }),
        1: mech("artillery", { revealed: true }),
      },
      { 0: mech("brawler"), 1: mech("scout") },
      "enemy"
    );
    s.sides.enemy.hand = [];
    expect(chooseAction(publicView(s, "enemy"))).toEqual({
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
  });

  it("only picks legal actions and ends the turn eventually", () => {
    let s = newBattle(99);
    for (let i = 0; i < 400 && !s.winner; i += 1) {
      const action = aiBot(s);
      expect(legalActions(s)).toContainEqual(
        action.type === "deploy"
          ? expect.objectContaining({ type: "deploy", slot: action.slot })
          : action
      );
      s = apply(s, action).state;
    }
    expect(s.winner).not.toBeNull();
  });

  it("previews a face-down target as every unit of its cost", () => {
    const s = battle({ 0: mech("scout") }, { 0: mech("lancer") });
    const outcomes = predictAttack(publicView(s, "player"), 0, {
      kind: "mech",
      slot: 0,
    });
    expect(outcomes.map((o) => o.unit).sort()).toEqual(["brawler", "lancer"]);
    expect(outcomes.find((o) => o.unit === "lancer")).toMatchObject({
      destroyed: true,
      back: 0,
    });
    expect(outcomes.find((o) => o.unit === "brawler")).toMatchObject({
      destroyed: false,
      back: 3,
      attackerDestroyed: true,
    });
  });
});

describe("predictAttack with upgrades", () => {
  it("counts a face-down card's Plating, and an upgraded one is no Decoy", () => {
    const s = battle(
      { 0: mech("lancer", { revealed: true }) },
      { 0: mech("scout", { plating: 1, hull: 4, maxHull: 4 }) }
    );
    const outcomes = predictAttack(publicView(s, "player"), 0, {
      kind: "mech",
      slot: 0,
    });
    expect(outcomes.map((o) => o.unit)).toEqual(["scout"]);
    expect(outcomes[0].destroyed).toBe(true);
    s.sides.player.board[0] = mech("scout", { revealed: true });
    const weaker = predictAttack(publicView(s, "player"), 0, {
      kind: "mech",
      slot: 0,
    });
    expect(weaker[0]).toMatchObject({ destroyed: false, back: 2 });
  });
});
