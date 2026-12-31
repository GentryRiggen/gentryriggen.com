import { newDrive, paceOf, STEP } from "../drive";
import { dice, TURN } from "../math";
import { makeOpen } from "../open";
import { HOLE_R } from "../seas";
import { isFar, REGION_IDS, regionAt } from "../regions";
import { newSession, steerTo, stepSession, type Session } from "../session";
import { ringOf } from "../titanic/dock";
import {
  ashore,
  board,
  hideParts,
  isMended,
  newHunt,
  stepTow,
  syncHunt,
  type HuntEvent,
} from "../titanic/hunt";
import {
  bolted,
  cleanMending,
  doneOf,
  joinMending,
  NEW_MENDING,
  takenApart,
} from "../titanic/mending";
import { PART_IDS, PART_KINDS, TITANIC_LINES } from "../titanic/parts";
import { statsFor, lookOf, TUNE_START } from "../looks";

const world = makeOpen(0.31);
const stats = statsFor("buggy", lookOf("buggy"), TUNE_START);
const { dock } = world.open!;

function start(parts = NEW_MENDING): Session {
  const s = newSession(world, stats, 0.4, []);
  s.hunt = newHunt(world, parts, dice(0.21));
  // The others keep out of it.
  s.play!.cruisers = [];
  for (const b of [...s.play!.boxes, ...s.play!.wonks]) b.wait = 1e6;
  return s;
}
function driveTo(
  s: Session,
  x: number,
  z: number,
  isThere: () => boolean,
  most = 60
) {
  const seen: HuntEvent["kind"][] = [];
  for (let t = 0; t < most && !isThere(); t += STEP) {
    const yaw = steerTo(s.drive, world, x, z);
    for (const e of stepSession(s, { yaw, gas: 1, isTurbo: false }))
      seen.push(e.kind as HuntEvent["kind"]);
  }
  return seen;
}

describe("where the parts go", () => {
  const lays = Array.from({ length: 12 }, (_, i) =>
    hideParts(world, dice(0.07 * i + 0.03))
  );

  it("hides all twelve, two in each place, far apart", () => {
    for (const lost of lays) {
      expect(lost.map((p) => p.id).sort()).toEqual([...PART_IDS].sort());
      for (const id of REGION_IDS.filter((r) => !isFar(r)))
        expect(lost.filter((p) => regionAt(p.x, p.z) === id)).toHaveLength(2);
      for (const [i, a] of lost.entries())
        for (const b of lost.slice(0, i))
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(60);
    }
  });

  it("puts them on open ground, or somewhere silly she can reach", () => {
    for (const p of lays.flat()) {
      expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
      expect(Math.hypot(p.x, p.z)).toBeGreaterThan(HOLE_R + 20);
      expect(Math.hypot(p.x - dock.x, p.z - dock.z)).toBeGreaterThan(150);
      const wall = world
        .solidsNear(p.x, p.z)
        .filter((s) => Math.hypot(s.x - p.x, s.z - p.z) < s.r + 3.5);
      if (p.perch !== "snowman") expect(wall).toEqual([]);
      else expect(p.near).toBeGreaterThan(9 + 3.4);
    }
  });

  it("is never the same twice, and is silly now and then", () => {
    const at = lays.map((l) => {
      const { x, z } = l.find((p) => p.id === "bell")!;
      return `${Math.round(x)},${Math.round(z)}`;
    });
    expect(new Set(at).size).toBeGreaterThan(9);
    const perches = new Set(lays.flat().map((p) => p.perch));
    for (const id of ["snowman", "gnome", "bowl", "trampoline", null])
      expect(perches.has(id as never)).toBe(true);
  });
});

it("is found, towed home and bolted on by just driving", () => {
  const s = start();
  const h = s.hunt!;
  // The bowl has nowhere level round it to start from.
  const three = h.lost.filter((p) => p.perch !== "bowl").slice(0, 3);
  for (const p of three) {
    // From some side with room to start from.
    const a = [...Array(24).keys()]
      .map((i) => (i / 24) * TURN)
      .find((q) =>
        world.isFree(p.x + 60 * Math.cos(q), p.z + 60 * Math.sin(q), 6)
      )!;
    const from = { x: p.x + 60 * Math.cos(a), z: p.z + 60 * Math.sin(a) };
    s.drive = newDrive(
      from.x,
      world.ground(from.x, from.z),
      from.z,
      a + Math.PI
    );
    driveTo(s, p.x, p.z, () => h.tow !== null, 25);
    expect(h.tow?.id).toBe(p.id);
    const ring = ringOf(dock);
    const x = ring.x + 90;
    s.drive = newDrive(x, world.ground(x, ring.z), ring.z, Math.PI);
    const seen = driveTo(s, ring.x, ring.z, () => h.on.includes(p.id), 60);
    expect(seen).toContain("partlift");
    expect(seen).toContain("parton");
  }
  expect(h.on).toHaveLength(3);
  expect(h.lost).toHaveLength(9);
});

it("answers a honk, and is let go with two", () => {
  const s = start();
  const h = s.hunt!;
  const p = h.lost.find((q) => !q.perch)!;
  s.drive = newDrive(p.x + 40, world.ground(p.x + 40, p.z), p.z, 0);
  const still = { yaw: 0, gas: 0, isTurbo: false };
  const seen = stepSession(s, { ...still, isPing: true });
  for (let i = 0; i < 90; i += 1) seen.push(...stepSession(s, still));
  expect(seen.some((e) => e.kind === "partecho" && e.id === p.id)).toBe(true);
  s.drive = newDrive(p.x, world.ground(p.x, p.z), p.z, 0);
  stepSession(s, still);
  expect(h.tow?.id).toBe(p.id);
  stepSession(s, { ...still, isPing: true });
  expect(h.tow).not.toBeNull();
  for (let i = 0; i < 20; i += 1) stepSession(s, still);
  stepSession(s, { ...still, isPing: true });
  expect(h.tow).toBeNull();
  // It waits, and isn't hooked again at once.
  for (let i = 0; i < 60; i += 1) stepSession(s, still);
  expect(h.tow).toBeNull();
  expect(h.lost.some((q) => q.id === p.id)).toBe(true);
});

it("tows anything anywhere: never NaN, never through the floor, never lost", () => {
  const s = start();
  const h = s.hunt!;
  const roll = dice(0.77);
  h.lost = h.lost.slice(0, 1);
  s.drive = newDrive(h.lost[0].x, h.lost[0].y, h.lost[0].z, 0);
  let yaw = 0;
  let towed = 0;
  let last = h.tow;
  for (let i = 0; i < 60 * 150; i += 1) {
    if (i % 50 === 0) yaw += (roll() - 0.5) * 3;
    if (i % 1500 === 700)
      // Put down on the far side of the world.
      Object.assign(s.drive, newDrive(400 * roll(), 60, 400 * roll(), 0));
    stepSession(s, { yaw, gas: 1, isTurbo: roll() < 0.6 });
    const p = s.hunt!.tow;
    if (!p) continue;
    towed += STEP;
    last = p;
    expect(Number.isFinite(p.x + p.y + p.z + p.vx + p.vy + p.vz + p.yaw)).toBe(
      true
    );
    expect(p.y).toBeGreaterThan(world.ground(p.x, p.z) - 1);
    expect(
      Math.hypot(p.x - s.drive.x, p.y - s.drive.y, p.z - s.drive.z)
    ).toBeLessThan(92);
  }
  expect(towed).toBeGreaterThan(40);
  // Still on the chain, unless she happened to bring it home.
  if (h.on.length === 0) expect(h.tow).not.toBeNull();
  // Even with nonsense to begin with.
  const bad = { ...last!, x: NaN };
  stepTow(world, s.drive, bad, 1, []);
  expect(Number.isFinite(bad.x)).toBe(true);
});

it("the last part makes her a ship to drive", () => {
  const s = start({ round: 0, parts: PART_IDS.slice(0, 11) });
  const h = s.hunt!;
  expect(isMended(h)).toBe(false);
  const ring = ringOf(dock);
  const p = h.lost[0];
  s.drive = newDrive(p.x, p.y, p.z, 0);
  const x = ring.x + 90;
  stepSession(s, { yaw: 0, gas: 0, isTurbo: false });
  s.drive = newDrive(x, world.ground(x, ring.z), ring.z, Math.PI);
  driveTo(s, ring.x, ring.z, () => h.finaleT >= 0);
  const seen: string[] = [];
  for (let i = 0; i < 60 * 13; i += 1)
    for (const e of stepSession(s, { yaw: 0, gas: 1, isTurbo: false }))
      seen.push(e.kind === "finale" ? e.step : e.kind);
  for (const k of ["steam", "lights", "shake", "wheels", "wave", "mended"])
    expect(seen).toContain(k);
  expect(isMended(h)).toBe(true);

  board(world, h, s.drive, []);
  expect(h.isAboard).toBe(true);
  // All over the sea bed with her, and she is never stuck for long.
  const roll = dice(0.4);
  let slow = 0;
  let worst = 0;
  let aim = { x: 0, z: 0 };
  for (let i = 0; i < 60 * 120; i += 1) {
    if (i % 600 === 0)
      aim = { x: 1200 * (roll() - 0.5), z: 1200 * (roll() - 0.5) };
    const { drive: d } = s;
    const yaw = Math.atan2(aim.z - d.z, aim.x - d.x);
    stepSession(s, { yaw, gas: 1, isTurbo: roll() < 0.3 });
    expect(Number.isFinite(d.x + d.y + d.z + d.vx + d.vz + d.yaw)).toBe(true);
    slow = paceOf(d) < 3 && !d.isAir ? slow + STEP : 0;
    worst = Math.max(worst, slow);
  }
  expect(worst).toBeLessThan(8);
  ashore(world, h, s.drive, []);
  expect(h.isAboard).toBe(false);
  for (let i = 0; i < 120; i += 1)
    stepSession(s, { yaw: 0, gas: 1, isTurbo: false });
  expect(Number.isFinite(s.drive.x + s.drive.y)).toBe(true);
});

describe("what is saved", () => {
  const a = { round: 0, parts: ["bell", "wheel"] as const };
  it("joins by adding up, and a later round wins", () => {
    const b = { round: 0, parts: ["mast", "bell"] as const };
    expect(joinMending(a, b)).toEqual(joinMending(b, a));
    expect(joinMending(a, b).parts).toEqual(["wheel", "bell", "mast"]);
    const next = { round: 1, parts: [] };
    expect(joinMending(a, next)).toBe(next);
    expect(joinMending(next, a)).toBe(next);
  });
  it("only ever counts up", () => {
    let m = NEW_MENDING;
    let was = doneOf(m);
    expect(takenApart(m)).toBe(m);
    for (const id of PART_IDS) {
      m = bolted(m, id);
      expect(doneOf(m)).toBeGreaterThan(was);
      was = doneOf(m);
    }
    m = takenApart(m);
    expect(m).toEqual({ round: 1, parts: [] });
    expect(doneOf(m)).toBeGreaterThan(was);
  });
  it("drops nonsense", () => {
    expect(cleanMending(null)).toEqual(NEW_MENDING);
    expect(
      cleanMending({ round: -3, parts: ["bell", "bell", "sofa"] })
    ).toEqual({ round: 0, parts: ["bell"] });
  });
  it("is taken up from another tab, and laid out anew for another go", () => {
    const h = newHunt(world, NEW_MENDING, dice(0.5));
    syncHunt(world, h, { round: 0, parts: ["bell"] });
    expect(h.on).toEqual(["bell"]);
    expect(h.lost).toHaveLength(11);
    syncHunt(world, h, { round: 1, parts: [] });
    expect(h.lost).toHaveLength(12);
  });
});

it("says short things, with nothing spliced in", () => {
  expect(new Set(TITANIC_LINES).size).toBe(TITANIC_LINES.length);
  for (const line of TITANIC_LINES) expect(line.length).toBeLessThan(130);
  for (const id of PART_IDS) expect(PART_KINDS[id].r).toBeGreaterThan(2);
});
