import {
  FLIP_MS,
  FREEZE_MS,
  type Holds,
  beatsLength,
  choreograph,
  holdsAfter,
  holdsBefore,
  withHolds,
} from "../beats";
import { apply } from "../engine";
import { battle, card, mech } from "../testing/fixtures";
import type { BattleEvent } from "../types";

/** When the first event of a type plays. */
function when(
  beats: ReturnType<typeof choreograph>,
  type: BattleEvent["type"]
): number {
  const beat = beats.find((b) => b.events.some((e) => e.type === type));
  if (!beat) throw new Error(`no ${type}`);
  return beat.at;
}

describe("choreograph", () => {
  it("plays a shot, its hit, the answer, then the wreck, in order", () => {
    const state = battle(
      { 0: mech("scout", { hull: 1, revealed: true }) },
      { 0: mech("brawler", { revealed: true }) }
    );
    const { events } = apply(state, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    const beats = choreograph(events);
    expect(when(beats, "attack")).toBe(0);
    expect(when(beats, "hit")).toBeGreaterThan(0);
    expect(when(beats, "returnFire")).toBeGreaterThan(when(beats, "hit"));
    expect(when(beats, "destroy")).toBeGreaterThan(when(beats, "returnFire"));
    expect(beats.flatMap((b) => b.events)).toEqual(events);
    for (let i = 1; i < beats.length; i += 1) {
      expect(beats[i].at).toBeGreaterThan(beats[i - 1].at);
    }
  });

  it("turns a hidden shooter and a hidden target over before they count", () => {
    const state = battle({ 0: mech("scout") }, { 0: mech("brawler") });
    const { events } = apply(state, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    const beats = choreograph(events);
    expect(when(beats, "reveal")).toBe(0);
    expect(when(beats, "attack")).toBe(FLIP_MS);
    const targetFlip = beats.find((b) =>
      b.events.some((e) => e.type === "reveal" && e.side === "enemy")
    );
    expect(when(beats, "hit")).toBe(targetFlip!.at + FLIP_MS);
  });

  it("holds its breath before the last blow counts", () => {
    const state = battle({ 0: mech("scout", { revealed: true }) });
    state.sides.enemy.walker = 1;
    const { events } = apply(state, {
      type: "attack",
      from: 0,
      target: { kind: "walker" },
    });
    const beats = choreograph(events);
    expect(when(beats, "win") - when(beats, "walkerHit")).toBeGreaterThan(
      FREEZE_MS * 3
    );
  });

  it("plays everything at once when asked", () => {
    const state = battle(
      { 0: mech("scout") },
      { 0: mech("militia", { revealed: true }) }
    );
    const { events } = apply(state, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    const beats = choreograph(events, { isInstant: true });
    expect(beats).toHaveLength(1);
    expect(beatsLength(beats)).toBe(0);
  });
});

describe("holds", () => {
  it("show a mech as it was until the beat that hits it, then let it go", () => {
    const state = battle({}, { 0: mech("brawler", { revealed: true }) });
    state.sides.enemy.board[0]!.hull = 3;
    state.sides.player.hand = [card(1, "barrage")];
    const result = apply(state, {
      type: "order",
      card: 1,
      target: { kind: "lane", lane: 0 },
    });
    expect(result.state.sides.enemy.board[0]).toBeNull();
    const beats = choreograph(result.events);
    let holds: Holds = holdsBefore(state, beats);
    const shown = () => withHolds(result.state, holds).sides.enemy.board[0];
    expect(shown()?.hull).toBe(3);
    const hulls = beats.map((beat) => {
      holds = holdsAfter(holds, beat);
      return shown()?.hull ?? null;
    });
    expect(hulls).toEqual([3, 0, null]);
  });
});
