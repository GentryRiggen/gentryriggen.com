import { chooseAction } from "../ai";
import { UNITS, moveSlots, neighbours } from "../cards";
import { apply, canMove, isLegal, legalActions } from "../engine";
import { battle, card, mech } from "../testing/fixtures";
import type { Action, BattleState, SlotIndex } from "../types";
import { publicView } from "../view";

function movesFrom(state: BattleState, from: SlotIndex): SlotIndex[] {
  return legalActions(state)
    .flatMap((a) => (a.type === "move" && a.from === from ? [a.to] : []))
    .sort();
}

const move = (from: SlotIndex, to: SlotIndex): Action => ({
  type: "move",
  from,
  to,
});

describe("Legs: where a Strider may step", () => {
  it("neighbours are left, right and the other row of the lane, never diagonal", () => {
    expect(neighbours(0).sort()).toEqual([1, 3]);
    expect(neighbours(1).sort()).toEqual([0, 2, 4]);
    expect(neighbours(5).sort()).toEqual([2, 4]);
    expect(neighbours(4).sort()).toEqual([1, 3, 5]);
  });

  it("steps only to an empty neighbouring slot of its own", () => {
    const s = battle(
      { 1: mech("strider"), 0: mech("scout") },
      { 2: mech("scout"), 4: mech("lancer") }
    );
    // 0 is taken; enemy slots never count.
    expect(movesFrom(s, 1)).toEqual([2, 4]);
  });

  it("only a mech with Legs moves: the Strider and the Wrecker", () => {
    expect(
      Object.values(UNITS)
        .filter((u) => u.legs)
        .map((u) => u.id)
    ).toEqual(["strider", "wrecker"]);
    const s = battle({ 1: mech("brawler") });
    expect(movesFrom(s, 1)).toEqual([]);
    expect(isLegal(s, move(1, 2))).toBe(false);
    expect(() => apply(s, move(1, 2))).toThrow();
  });

  it("a step only goes where that mech could be deployed", () => {
    const s = battle({ 4: mech("dronebay") });
    expect(moveSlots("dronebay", 4, s.sides.player.board)).toEqual([3, 5]);
  });
});

describe("Legs: the move", () => {
  it("moves the mech, costs no power and keeps it as it was", () => {
    const s = battle({ 0: mech("strider", { hull: 1 }) });
    const power = s.sides.player.power;
    const { state, events } = apply(s, move(0, 1));
    const moved = state.sides.player.board[1]!;
    expect(state.sides.player.board[0]).toBeNull();
    expect(moved).toMatchObject({
      unit: "strider",
      hull: 1,
      hasMoved: true,
      revealed: true,
    });
    expect(moved.uid).toBe(s.sides.player.board[0]!.uid);
    expect(state.sides.player.power).toBe(power);
    expect(events).toEqual([
      { type: "move", side: "player", from: 0, to: 1, uid: moved.uid },
      { type: "reveal", side: "player", slot: 1, unit: "strider" },
    ]);
  });

  it("once a turn, and again next turn", () => {
    let s = battle({ 0: mech("strider") });
    s = apply(s, move(0, 1)).state;
    expect(movesFrom(s, 1)).toEqual([]);
    expect(canMove(s.sides.player.board[1]!)).toBe(false);
    s = apply(s, { type: "end" }).state;
    s = apply(s, { type: "end" }).state;
    expect(movesFrom(s, 1)).toEqual([0, 2, 4]);
  });

  it("not on the turn it is deployed", () => {
    const s = battle();
    s.sides.player.hand = [card(900, "strider")];
    const { state } = apply(s, { type: "deploy", card: 900, slot: 0 });
    expect(state.sides.player.board[0]).toMatchObject({ unit: "strider" });
    expect(movesFrom(state, 0)).toEqual([]);
  });

  it("moves then attacks, or attacks then moves, in the same turn", () => {
    // Moving first opens a clear lane to bombard through.
    const s = battle(
      { 0: mech("strider") },
      { 0: mech("decoy"), 3: mech("scout") }
    );
    const moved = apply(s, move(0, 1)).state;
    expect(
      isLegal(moved, { type: "attack", from: 1, target: { kind: "walker" } })
    ).toBe(true);
    // Firing first still leaves the step.
    const fired = apply(s, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    }).state;
    expect(movesFrom(fired, 0)).toEqual([1, 3]);
    const after = apply(fired, move(0, 1)).state;
    expect(after.sides.player.board[1]?.hasAttacked).toBe(true);
    // Moving doesn't give a fired mech a second shot.
    expect(
      legalActions(after).some((a) => a.type === "attack" && a.from === 1)
    ).toBe(false);
  });

  it("reveals it: a face-down card that steps is a Strider, so it shows", () => {
    const s = battle({}, { 0: mech("strider") }, "enemy");
    const before = publicView(s, "player").sides.enemy.board[0];
    // Face-down, a 2 could be a Spotter or a Strider.
    expect(before).toEqual({ uid: before?.uid, hidden: true, cost: 2 });
    const { state, events } = apply(s, move(0, 1));
    expect(state.sides.enemy.board[1]?.revealed).toBe(true);
    const seen = publicView(state, "player").sides.enemy.board;
    expect(seen[0]).toBeNull();
    expect(seen[1]).toMatchObject({ unit: "strider", revealed: true });
    // The slide plays first, then the card turns over where it landed.
    expect(events.map((e) => e.type)).toEqual(["move", "reveal"]);
    expect(events[1]).toEqual({
      type: "reveal",
      side: "enemy",
      slot: 1,
      unit: "strider",
    });
  });

  it("a Strider already showing steps with no second reveal", () => {
    const s = battle({ 0: mech("strider", { revealed: true }) });
    const { events } = apply(s, move(0, 1));
    expect(events.map((e) => e.type)).toEqual(["move"]);
  });
});

describe("Legs: the AI", () => {
  /** The enemy to move, with only its board to think about. */
  function enemyTurn(
    player: Parameters<typeof battle>[0],
    enemy: Parameters<typeof battle>[1]
  ): BattleState {
    const s = battle(player, enemy, "enemy");
    s.sides.enemy.hand = [];
    s.sides.enemy.gunUsed = true;
    return s;
  }

  it("steps into a clear lane to bombard, then fires", () => {
    const s = enemyTurn(
      {
        0: mech("brawler", { revealed: true }),
        3: mech("brawler", { revealed: true }),
        2: mech("scout", { revealed: true }),
      },
      { 0: mech("strider") }
    );
    expect(chooseAction(publicView(s, "enemy"))).toEqual(move(0, 1));
    const moved = apply(s, move(0, 1)).state;
    expect(chooseAction(publicView(moved, "enemy"))).toEqual({
      type: "attack",
      from: 1,
      target: { kind: "walker" },
    });
  });

  it("steps out of reach of what would destroy it", () => {
    const s = enemyTurn(
      { 3: mech("lancer", { revealed: true }) },
      {
        0: mech("strider", { hasAttacked: true }),
        3: mech("decoy"),
      }
    );
    expect(chooseAction(publicView(s, "enemy"))).toEqual(move(0, 1));
  });

  it("slides in front to guard a back-row mech", () => {
    // A Scout too weak to destroy the Strider once it has stepped across.
    const s = enemyTurn(
      { 1: mech("scout", { revealed: true, atk: UNITS.strider.hull - 1 }) },
      {
        0: mech("strider", { hasAttacked: true }),
        3: mech("decoy"),
        4: mech("artillery", { hasAttacked: true }),
        2: mech("decoy"),
      }
    );
    expect(chooseAction(publicView(s, "enemy"))).toEqual(move(0, 1));
  });

  it("stays put when a step gains nothing", () => {
    const s = enemyTurn(
      { 0: mech("scout", { revealed: true }) },
      {
        0: mech("decoy"),
        1: mech("strider", { hasAttacked: true }),
        2: mech("decoy"),
      }
    );
    expect(chooseAction(publicView(s, "enemy"))).toEqual({ type: "end" });
  });
});
