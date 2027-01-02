import { BOAT } from "../house/boat";
import { roomAt } from "../house/space";
import { KINDS } from "../kinds";
import { newMemory } from "../memory";
import { newRound, step, TICKS } from "../round";
import { beyondSea, driftSince, newSea, roomToSlide } from "../swell";
import type { Round } from "../types";

const open = (seed: number, night = 1): Round =>
  newRound(BOAT, night, seed, newMemory());
const copy = (r: Round): Round => JSON.parse(JSON.stringify(r)) as Round;

test("the sea comes by itself: the same one, whatever anybody does", () => {
  const a = open(5);
  const b = open(5);
  const to = (r: Round, spot: number) => {
    step(r, [{ do: "hide", spot: BOAT.spots[spot].id, isRun: false }]);
    for (let i = 0; i < 25 * TICKS; i += 1) step(r);
    return r.sea!.rolls;
  };
  expect(to(a, 1).length).toBeGreaterThan(0);
  expect(to(b, 3)).toEqual(a.sea!.rolls);
  expect(newSea(1).next).not.toBe(newSea(2).next);
});

test("loose things slide, and never into a wall or into each other", () => {
  let slid = 0;
  for (let seed = 1; seed < 12; seed += 1) {
    const r = open(seed * 31, 6);
    const was = copy(r).things;
    for (let i = 0; i < 40 * TICKS && r.phase !== "over"; i += 1) step(r);
    r.things.forEach((t, i) => {
      const room = roomAt(BOAT, was[i]);
      const loose = !was[i].isUp && was[i].spot === null;
      if (t.f !== was[i].f) return;
      expect(roomAt(BOAT, t).id).toBe(room.id);
      if (!loose && !t.isTouched) expect(t.x).toBe(was[i].x);
      if (Math.abs(t.x - was[i].x) > 0.1) slid += 1;
    });
    const stand = r.things.filter((t) => !t.isUp && t.spot === null);
    for (const a of stand)
      for (const b of stand) {
        if (a === b || a.f !== b.f) continue;
        const near = (KINDS[a.kind].half + KINDS[b.kind].half) * 0.5;
        expect(Math.abs(a.x - b.x)).toBeGreaterThan(near);
      }
  }
  expect(slid).toBeGreaterThan(12);
});

test("what stands against something stays", () => {
  const r = open(3);
  const room = BOAT.rooms[1];
  const half = KINDS.stool.half;
  const stool = (x: number) => ({
    kind: "stool" as const,
    f: room.f,
    x,
    isUp: false,
    spot: null,
  });
  const atWall = stool(room.x1 - half - 0.06);
  expect(roomToSlide(r, [], atWall, 1)).toBeCloseTo(0);
  expect(roomToSlide(r, [], atWall, -1)).toBeGreaterThan(1);
  const one = stool((room.x0 + room.x1) / 2);
  const beside = stool(one.x + half * 1.84);
  expect(roomToSlide(r, [beside], one, 1)).toBeCloseTo(0);
});

test("she knows how far the sea can have taken it, and no further", () => {
  const rolls = [
    { t: 10, way: 1 as const, far: 0.5 },
    { t: 20, way: -1 as const, far: 0.4 },
  ];
  expect(driftSince(rolls, 30)).toEqual([0, 0]);
  const [low, high] = driftSince(rolls, 5);
  expect(low).toBeCloseTo(-0.4);
  expect(high).toBeCloseTo(0.5);
  const was = { f: 0, x: 4 };
  expect(beyondSea(was, { f: 0, x: 4.5 }, [low, high])).toBe(0);
  expect(beyondSea(was, { f: 0, x: 5 }, [low, high])).toBeCloseTo(0.5);
});

test("nobody touches anything, and she never says that somebody did", () => {
  for (let seed = 1; seed < 25; seed += 1) {
    const r = open(seed * 13, 5);
    // You, out of the way for good.
    r.kid.spot = BOAT.spots[0].id;
    while (r.phase !== "over") {
      step(r);
      for (const e of r.events)
        if (e.is === "clue") expect(e.clue.kind).not.toMatch(/moved|lost|swap/);
    }
  }
});
