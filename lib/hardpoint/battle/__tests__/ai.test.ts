import { COMBO_GUESS, chooseAction, predictAttack } from "../ai";
import { FIELD_KIT, UNITS, UNIT_IDS, isCombo } from "../cards";
import { apply, legalActions, newBattle } from "../engine";
import type { BattleState, CardId, FactionId, Mech, UnitId } from "../types";
import { isHidden, publicView } from "../view";
import { aiBot } from "../testing/bots";
import { battle, mech } from "../testing/fixtures";

/**
 * The same battle with every face-down player mech and card swapped for
 * another of its cost, and every unseen Stalker or Shade moved to another
 * empty slot (or gone).
 */
function swapHidden(state: BattleState): BattleState {
  const swap: Partial<Record<UnitId, UnitId>> = {
    scout: "decoy",
    decoy: "picket",
    picket: "militia",
    militia: "scout",
    brawler: "lancer",
    lancer: "brawler",
    // A face-down Strider looks like a Spotter (all of them cost 2).
    strider: "spotter",
    bulwark: "mortar",
    mortar: "bulwark",
  };
  const copy = JSON.parse(JSON.stringify(state)) as BattleState;
  const player = copy.sides.player;
  const board = player.board.map((m: Mech | null) => {
    if (!m || m.revealed) return m;
    // A Stalker or a Shade isn't face-down, it's unseen: moved below.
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
    m && UNITS[m.unit].stealth && !m.revealed ? [i] : []
  );
  for (const from of unseen) {
    const stealthy = board[from];
    board[from] = null;
    const to = board.findIndex((m, i) => !m && i !== from);
    if (to >= 0 && (to + from) % 2 === 0) board[to] = stealthy;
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
    overcharge: "flare",
    flare: "fieldRepair",
    shade: "militia",
  };
  player.hand = player.hand.map((c) => ({
    ...c,
    unit: handSwap[c.unit] ?? c.unit,
  }));
  player.deck = [...player.deck].reverse();
  return copy;
}

/**
 * A deck with every newer mech in it, for both sides; Striders too, so
 * moves and hidden moves come up.
 */
const MIXED: CardId[] = [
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
  "strider",
  "strider",
  "strider",
];

/** A deck with every order in it, for both sides (0.9.0, Flare 0.14.0). */
const ORDERED: CardId[] = [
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
  "flare",
];

/**
 * The 0.14.0 mechs, Striders to step about and Shades to hide. Mostly the
 * Quiet's, so the side that plays it fades (0.14.0).
 */
const STEPPERS: CardId[] = [
  "strider",
  "strider",
  "strider",
  "strider",
  "shade",
  "shade",
  "stalker",
  "decoy",
  "decoy",
  "militia",
  "picket",
  "bulwark",
  "mortar",
  "brawler",
  "flare",
];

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
    let fades = 0;
    let fadedChecks = 0;
    for (let seed = 1; seed <= 120; seed += 1) {
      // Every fourth game brings Stalkers, Spotters and Drone Bays, every
      // fourth every order, and every fourth Striders, Shades and Fade.
      const decks = [undefined, MIXED, ORDERED, STEPPERS][seed % 4];
      let s = newBattle(
        seed,
        decks && { decks: { player: decks, enemy: decks } }
      );
      while (!s.winner && s.round <= 12) {
        const action = aiBot(s);
        const mover =
          action.type === "move" && s.sides[s.active].board[action.from];
        if (mover) {
          moves += 1;
          if (!mover.revealed) hiddenMoves += 1;
        }
        if (s.active === "enemy") {
          expect(aiBot(swapHidden(s))).toEqual(action);
          checked += 1;
          if (s.sides.player.board.some((m) => m && UNITS[m.unit].stealth)) {
            withStalker += 1;
          }
          // A mech that faded: its owner's view still knows it.
          if (
            s.sides.player.board.some(
              (m) =>
                m && !m.revealed && !UNITS[m.unit].stealth && m.hull < m.maxHull
            )
          ) {
            fadedChecks += 1;
          }
          if (action.type === "order") orders += 1;
        }
        const r = apply(s, action);
        fades += r.events.filter((e) => e.type === "fade").length;
        s = r.state;
      }
    }
    expect(checked).toBeGreaterThan(400);
    expect(withStalker).toBeGreaterThan(50);
    // Striders stepped about, face-down ones too.
    expect(moves).toBeGreaterThan(20);
    expect(hiddenMoves).toBeGreaterThan(0);
    expect(orders).toBeGreaterThan(20);
    // Quiet mechs went face-down again, some of them hurt (0.14.0).
    expect(fades).toBeGreaterThan(50);
    expect(fadedChecks).toBeGreaterThan(10);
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
    const view = publicView(s, "player");
    const target = { kind: "mech", slot: 0 } as const;
    const outcomes = predictAttack(view, 0, target, true);
    // A commander's own reckoning leaves the field kit out (0.91.0).
    expect(
      predictAttack(view, 0, target).some((o) =>
        FIELD_KIT.includes(o.unit as CardId)
      )
    ).toBe(false);
    // No faction known: every cost-3 card that can be face-down.
    expect(outcomes.map((o) => o.unit).sort()).toEqual([
      "ambusher",
      "berserker",
      "brawler",
      "breacher",
      "chainGun",
      "fireControl",
      "hotrod",
      "lancer",
      "marksman",
    ]);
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

describe("predictAttack on a face-down 2", () => {
  const facedown2 = (enemy: FactionId | null) =>
    predictAttack(
      publicView(
        battle(
          { 0: mech("lancer", { revealed: true }) },
          { 0: mech("strider") },
          "player",
          { enemy }
        ),
        "player"
      ),
      0,
      { kind: "mech", slot: 0 }
    );

  it("weighs every base cost-2 mech alike, a combo card less (a Stalker is never face-down)", () => {
    const outcomes = facedown2(null);
    expect(outcomes.map((o) => o.unit)).toEqual(
      // Nor a Relay or a Field Medic (0.91.0), which land face-up.
      UNIT_IDS.filter(
        (id) =>
          UNITS[id].cost === 2 && !UNITS[id].stealth && !UNITS[id].landsFaceUp
      )
    );
    expect(outcomes.map((o) => o.unit)).not.toContain("stalker");
    // The Lancer's 4 destroys each of them but a Bulwark's 6 hull.
    expect(
      new Set(outcomes.filter((o) => !isCombo(o.unit!)).map((o) => o.weight))
        .size
    ).toBe(1);
    expect(
      outcomes.every(
        (o) =>
          o.weight <= outcomes[0].weight &&
          o.destroyed === (o.unit !== null && UNITS[o.unit].hull <= 4)
      )
    ).toBe(true);
  });

  it("weighs only the cards their faction could field (0.14.0)", () => {
    expect(facedown2("rattlers").map((o) => [o.unit, o.weight])).toEqual([
      ["strider", 1 / (1 + COMBO_GUESS)],
      ["scavenger", COMBO_GUESS / (1 + COMBO_GUESS)],
    ]);
    expect(facedown2("overwatch").map((o) => o.unit)).toEqual(["spotter"]);
    expect(
      facedown2("brass")
        .map((o) => o.unit)
        .sort()
    ).toEqual(["bulwark", "loader", "mortar"]);
  });
});
