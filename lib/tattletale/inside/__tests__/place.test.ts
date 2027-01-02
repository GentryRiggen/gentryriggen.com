import { next } from "../../rng";
import { bodyOf, partsOf, tallOf } from "../solid";
import { aim, faceFor, isFree, magnet, slide, surfaceOf } from "../place";
import { ROOMS } from "../rooms";
import { INDOORS } from "../sizes";
import type { Pose, Room } from "../types";

const rooms = Object.values(ROOMS);
const PLAIN = ROOMS.plain;
const crowd = (room: Room, but = -1) =>
  room.things.flatMap((t, i) => (i === but ? [] : partsOf(t.kind, t.pose)));

describe.each(rooms)("$id", (room) => {
  // The real room's things are measured from its own models (`REAL_BODIES`):
  // it joins once those are the ones that `solid.ts` goes by.
  const isMeasured = room === PLAIN;
  (isMeasured ? test : test.skip)("everything in it stands free", () => {
    const wrong = room.things
      .filter((t, i) => !isFree(room, crowd(room, i), t.kind, t.pose))
      .map((t) => `${t.kind} on ${t.pose.on}`);
    expect(wrong).toEqual([]);
  });

  test("wherever you point, you stand on something and in nothing", () => {
    const dice = { s: 11 };
    const others = crowd(room);
    const r = (a: number, b: number) => a + (b - a) * next(dice);
    const { bounds: b } = room;
    let at: Pose = { ...room.start };
    let moved = 0;
    for (let i = 0; i < 4000; i += 1) {
      const kind = INDOORS[Math.floor(i / 60) % INDOORS.length];
      if (i % 60 === 0) at = { ...room.start };
      const eye = { x: r(b.x0, b.x1), y: r(0.4, 3), z: r(1, 8) };
      const to = { x: r(b.x0, b.x1), y: r(0, 2.4), z: r(b.z0, b.z1) };
      const want = aim(room, kind, at, {
        ...eye,
        dx: to.x - eye.x,
        dy: to.y - eye.y,
        dz: to.z - eye.z,
      });
      if (!want) continue;
      const was = at;
      at = slide(room, others, kind, at, {
        ...magnet(room, kind, want),
        turn: r(-3, 3),
      });
      if (at !== was) moved += 1;
      expect(at.y).toBe(surfaceOf(room, at.on).y);
      if (at !== was)
        expect([kind, at, isFree(room, others, kind, at)]).toEqual([
          kind,
          at,
          true,
        ]);
    }
    expect(moved).toBeGreaterThan(3000);
  });
});

test("from the front, a shelf is where your finger is, and the floor at its foot", () => {
  const eye = { x: 1.3, y: 1.4, z: 3.4 };
  const look = (x: number, y: number, z: number) =>
    aim(PLAIN, "vase", PLAIN.start, {
      ...eye,
      dx: x - eye.x,
      dy: y - eye.y,
      dz: z - eye.z,
    })!;
  expect(look(1.2, 1.02, 0.2).on).toBe("case-2");
  expect(look(1.2, 0.54, 0.2).on).toBe("case-1");
  // The back of the case: pushed up against it, on the shelf underneath.
  expect(look(1.2, 0.8, 0.02)).toMatchObject({ on: "case-1" });
  // Just under the edge of the sideboard is on it.
  expect(look(3.2, 0.79, 0.44).on).toBe("sideboard");
  expect(look(3.2, 0.3, 0.44).on).toBe("floor");
  expect(look(3.2, 0.3, 0.44).z).toBeGreaterThan(0.44);
});

test("too tall for the shelf, it goes where there is room", () => {
  const eye = { x: 1.3, y: 1.4, z: 3.4 };
  expect(tallOf("cello")).toBeGreaterThan(0.46);
  const p = aim(PLAIN, "cello", PLAIN.start, {
    ...eye,
    dx: -0.1,
    dy: 0.5 - eye.y,
    dz: 0.2 - eye.z,
  })!;
  expect(p.on).toBe("floor");
});

test("near a wall it goes up against it, and comes away without a jump", () => {
  const { hz } = { hz: -bodyOf("clock")[0][4] };
  let last = 0;
  for (let gap = 0; gap < 0.2; gap += 0.002) {
    const p = magnet(PLAIN, "clock", {
      x: 3.5,
      z: hz + gap,
      y: 0.82,
      turn: 0,
      on: "sideboard",
    });
    const now = p.z - hz;
    if (gap < 0.04) expect(now).toBeCloseTo(0, 5);
    expect(now - last).toBeLessThan(0.006);
    last = now;
  }
  expect(last).toBeCloseTo(0.198, 2);
});

test("put by a wall, a chair has its back to it", () => {
  const at = { x: 3.2, y: 0, z: 0.7, turn: 1, on: "floor" };
  expect(faceFor(PLAIN, "chair", at)).toBeCloseTo(0);
  expect(faceFor(PLAIN, "chair", { ...at, x: 5.7, z: 2.9 })).toBeCloseTo(
    -Math.PI / 2
  );
  expect(faceFor(PLAIN, "chair", { ...at, x: 1.5, z: 2.6 })).toBeNull();
});
