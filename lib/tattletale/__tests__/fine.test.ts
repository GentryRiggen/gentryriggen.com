import { judge } from "../eye";
import { GRANS_HOUSE } from "../house/gran";
import { KINDS } from "../kinds";
import { newMemory } from "../memory";
import { newRound, step } from "../round";
import type { KindId, Round, Seat, Thing } from "../types";

/** Fine placing: a hair at a time, and each of them counts. */

const thing = (key: number, kind: KindId, at: Partial<Seat> & { x: number }) =>
  ({
    key,
    kind,
    f: 0,
    isUp: false,
    spot: null,
    isLit: false,
    isTouched: false,
    ...at,
  }) as Thing;

/** You, as that, there, with only these in the house. */
function be(kind: KindId, at: Seat, things: Thing[]): Round {
  const r = newRound(GRANS_HOUSE, 1, 3, newMemory());
  r.things = things;
  Object.assign(r.kid, { as: kind, isUp: at.isUp, spot: at.spot });
  Object.assign(r.kid.at, { f: at.f, x: at.x });
  return r;
}

const push = (r: Round, x: number, secs: number) => {
  step(r, [{ do: "stick", x, y: 0, isRun: false }]);
  for (let i = 1; i < secs * 30; i += 1) step(r, []);
  step(r, [{ do: "stick", x: 0, y: 0, isRun: false }]);
  for (let i = 0; i < 6; i += 1) step(r, []);
};

const floor = (x: number): Seat => ({ f: 0, x, isUp: false, spot: null });

describe("a small push", () => {
  it("is a few centimetres, however light the tap", () => {
    const r = be("chair", floor(13), []);
    step(r, [
      { do: "stick", x: 1, y: 0, isRun: false },
      { do: "stick", x: 0, y: 0, isRun: false },
    ]);
    for (let i = 0; i < 10; i += 1) step(r, []);
    expect(r.kid.at.x - 13).toBeGreaterThan(0.015);
    expect(r.kid.at.x - 13).toBeLessThan(0.05);
    expect(r.kid.stick).toBeNull();
  });

  it("gets going when you hold on", () => {
    const r = be("chair", floor(13), []);
    push(r, 1, 2);
    expect(r.kid.at.x).toBeGreaterThan(14.2);
  });

  it("comes to rest right beside the next one, and goes past if you mean it", () => {
    const r = be("chair", floor(13), [thing(0, "chair", { x: 13.9 })]);
    const beside = 13.9 - KINDS.chair.half * 2;
    push(r, 1, 0.9);
    expect(r.kid.at.x).toBeCloseTo(beside, 3);
    push(r, 1, 1.6);
    expect(r.kid.at.x).toBeGreaterThan(beside + 0.1);
  });

  it("always leaves a bit of you showing behind a curtain", () => {
    const s = GRANS_HOUSE.spots.find((o) => o.isSide && o.kind === "screen")!;
    const from = s.x + s.half;
    const r = be("chair", { f: s.f, x: from, isUp: false, spot: s.id }, []);
    push(r, -1, 4);
    expect(r.kid.at.x + KINDS.chair.half).toBeGreaterThan(s.x + s.half);
    expect(r.kid.at.x).toBeLessThan(from - 0.05);
  });

  it("stops at the end of a table before it drops off", () => {
    const top = GRANS_HOUSE.surfaces.find((o) => o.f === 0 && !o.isBed)!;
    const r = be(
      "teapot",
      { f: 0, x: top.x1 - 0.3, isUp: true, spot: null },
      []
    );
    push(r, 1, 0.9);
    expect(r.kid.isUp).toBe(true);
    expect(r.kid.at.x).toBeCloseTo(top.x1 - KINDS.teapot.half * 0.5, 3);
  });
});

describe("how it looks", () => {
  const stands = (kind: KindId, x: number, things: Thing[]) =>
    judge(GRANS_HOUSE, things, { kind, ...floor(x) }).stands;

  it("changes a little with every little step, and never jumps", () => {
    const things = [
      thing(0, "chair", { x: 13.2 }),
      thing(1, "chair", { x: 14 }),
      thing(2, "plant", { x: 15.5 }),
    ];
    let was = stands("chair", 12.5, things);
    let most = 0;
    let moves = 0;
    for (let x = 12.51; x < 17; x += 0.01) {
      const now = stands("chair", x, things);
      most = Math.max(most, Math.abs(now - was));
      if (Math.abs(now - was) > 1e-4) moves += 1;
      was = now;
    }
    expect(most).toBeLessThan(0.09);
    expect(moves).toBeGreaterThan(250);
  });

  it("likes a row best, as far apart as the others", () => {
    const wide = KINDS.chair.half * 2;
    const row = [
      thing(0, "chair", { x: 12.4 }),
      thing(1, "chair", { x: 12.4 + wide + 0.3 }),
    ];
    const end = 12.4 + wide + 0.3;
    const even = stands("chair", end + wide + 0.3, row);
    expect(even).toBeLessThan(stands("chair", end + wide + 0.55, row));
    expect(even).toBeLessThan(stands("chair", end + wide - 0.25, row));
  });

  it("likes its own kind, then what goes with it, then anything, then nothing", () => {
    const by = (kind: KindId) =>
      stands("boots", 13.5, [
        thing(0, kind, { x: 13.5 - KINDS.boots.half - KINDS[kind].half }),
      ]);
    const kin = by("boots");
    const friend = by("umbrellas");
    const other = by("globe");
    expect(kin).toBeLessThan(friend);
    expect(friend).toBeLessThan(other);
    expect(other).toBeLessThan(stands("boots", 13.5, []));
  });
});
