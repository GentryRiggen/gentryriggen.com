import { next } from "../../rng";
import { bodyOf, partsOf, tallOf } from "../solid";
import { aim, faceFor, isFree, magnet, slide, surfaceOf } from "../place";
import { PLACES, roomOf } from "../places";
import { wayTo } from "../way";
import type { Pose, Room } from "../types";

const places = Object.values(PLACES);
const REAL = roomOf("real");
const crowd = (room: Room, but = -1) =>
  room.things.flatMap((t, i) =>
    i === but ? [] : partsOf(room, t.kind, t.pose)
  );

describe.each(places)("$id", ({ id, room, kinds }) => {
  const names = Object.keys(kinds);

  test("it knows everything that is in it", () => {
    expect(room.things.filter((t) => !kinds[t.kind])).toEqual([]);
    expect(names.filter((k) => kinds[k].bodies.length === 0)).toEqual([]);
    const friends = names.flatMap((k) => kinds[k].habit.with ?? []);
    expect(friends.filter((k) => !kinds[k])).toEqual([]);
    expect(roomOf(id)).toBe(room);
    expect(roomOf(room.id)).toBe(room);
  });

  test("whoever looks can walk from any stop to any other", () => {
    for (const a of [room.door, ...room.stops])
      for (const b of room.stops)
        expect([a, b, wayTo(room, a, b) !== null]).toEqual([a, b, true]);
  });

  test("everything in it stands where it says, in nothing else", () => {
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
      const kind = names[Math.floor(i / 60) % names.length];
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
  const eye = { x: 1.5, y: 1.4, z: 3.4 };
  const look = (x: number, y: number, z: number) =>
    aim(REAL, "vase", REAL.start, {
      ...eye,
      dx: x - eye.x,
      dy: y - eye.y,
      dz: z - eye.z,
    })!;
  expect(look(1.5, 1.02, 0.2).on).toBe("left-2");
  expect(look(1.5, 0.6, 0.2).on).toBe("left-1");
  // The back of the case: pushed up against it, on the shelf underneath.
  expect(look(1.5, 0.8, 0.05)).toMatchObject({ on: "left-1" });
  // Just under the edge of the mantel is on it.
  expect(look(2.9, 1.24, 0.58).on).toBe("mantel");
  expect(look(2.9, 0.1, 1).on).toBe("floor");
  expect(look(2.9, 0.1, 1).z).toBeCloseTo(0.86);
});

test("too tall for the shelf, it goes where there is room", () => {
  const eye = { x: 1.5, y: 1.4, z: 3.4 };
  expect(tallOf(REAL, "cello")).toBeGreaterThan(0.41);
  const p = aim(REAL, "cello", REAL.start, {
    ...eye,
    dx: -0.1,
    dy: 0.6 - eye.y,
    dz: 0.2 - eye.z,
  })!;
  expect(p.on).toBe("floor");
});

test("near a wall it goes up against it, and comes away without a jump", () => {
  const { hz } = { hz: -bodyOf(REAL, "clock")[0][4] };
  let last = 0;
  for (let gap = 0; gap < 0.2; gap += 0.002) {
    const p = magnet(REAL, "clock", {
      x: -1.6,
      z: hz + gap,
      y: 0.78,
      turn: 0,
      on: "hall",
    });
    const now = p.z - hz;
    if (gap < 0.04) expect(now).toBeCloseTo(0, 5);
    expect(now - last).toBeLessThan(0.006);
    last = now;
  }
  expect(last).toBeCloseTo(0.198, 2);
});

test("put by a wall, a chair has its back to it", () => {
  const at = { x: 4.7, y: 0, z: 4.7, turn: 1, on: "floor" };
  expect(Math.abs(faceFor(REAL, "chair", at)!)).toBeCloseTo(Math.PI);
  expect(faceFor(REAL, "chair", { ...at, x: -2.7, z: 1.65 })).toBeCloseTo(
    Math.PI / 2
  );
  expect(faceFor(REAL, "chair", { ...at, x: 1.5, z: 2.6 })).toBeNull();
});
