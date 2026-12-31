import { newDrive, paceOf, STEP, stepDrive } from "../drive";
import { SECRET_IDS } from "../ids";
import { makeOpen } from "../open";
import { SURPRISES, surprise, type PlayEvent } from "../openplay";
import { middleOf, OPEN_EDGE, regionAt, REGION_IDS } from "../regions";
import {
  newSession,
  steerTo,
  stepSession,
  type Session,
  type SessionEvent,
} from "../session";
import { dice, TURN } from "../math";
import { makeSet, stepSet, type ToyEvent } from "../toybox";
import { SETS, SET_IDS } from "../toysets";

const STATS = {
  top: 62,
  turbo: 1.5,
  tank: 3,
  grip: 5.6,
  slip: 0.7,
  drag: 0.7,
  spring: 1.1,
  reach: 13,
};
const world = makeOpen(0.31);
const open = world.open!;

test("every place is where the map says, and all of it is driven on", () => {
  for (const id of REGION_IDS) {
    const m = middleOf(id);
    expect(regionAt(m.x, m.z)).toBe(id);
    const door = open.doors[id];
    expect(
      world
        .solidsNear(door.x, door.z)
        .every((s) => Math.hypot(s.x - door.x, s.z - door.z) > s.r + 5)
    ).toBe(true);
  }
  expect(world.secrets.map((s) => s.id).sort()).toEqual([...SECRET_IDS].sort());
  expect(world.kickers.length).toBeGreaterThan(50);
  expect(open.sets.length).toBeGreaterThan(40);
  expect(open.spots.length).toBeGreaterThan(30);
});

test("landmarks stand apart", () => {
  for (const [i, a] of world.marks.entries())
    for (const b of world.marks.slice(0, i))
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r - 5);
});

test("no track goes through the ground", () => {
  open.rides.forEach((r, i) => {
    const { path: p } = r;
    let low = 9;
    for (let k = 0; k < p.n; k += 1)
      low = Math.min(
        low,
        p.at[k * 3 + 1] - world.ground(p.at[k * 3], p.at[k * 3 + 2])
      );
    expect([i, low > -1.2]).toEqual([i, true]);
  });
});

test("every ride takes her in and lets her go, on her feet again", () => {
  open.rides.forEach((r, i) => {
    const { mouth: m } = r;
    const c = Math.cos(m.yaw);
    const s = Math.sin(m.yaw);
    const x = m.x - c * 14;
    const z = m.z - s * 14;
    const d = newDrive(x, world.ground(x, z), z, m.yaw);
    d.vx = c * 40;
    d.vz = s * 40;
    const seen: string[] = [];
    for (let t = 0; t < 26; t += STEP) {
      const input = {
        yaw: m.yaw,
        gas: seen.includes("off") ? 0 : 1,
        isTurbo: false,
      };
      for (const e of stepDrive(d, input, STATS, world)) seen.push(e.kind);
      expect(Number.isFinite(d.x + d.y + d.z)).toBe(true);
      if (seen.includes("off") && !d.isAir && paceOf(d) < 8) break;
    }
    expect([i, seen.includes("ride"), seen.includes("off")]).toEqual([
      i,
      true,
      true,
    ]);
    expect(d.y).toBeGreaterThan(world.ground(d.x, d.z) - 1);
  });
});

test("a trampoline throws her higher every time", () => {
  const p = open.tramps[0];
  const d = newDrive(p.x, world.ground(p.x, p.z) + 20, p.z, 0);
  d.isAir = true;
  const n: number[] = [];
  for (let t = 0; t < 12; t += STEP)
    for (const e of stepDrive(
      d,
      { yaw: 0, gas: 0, isTurbo: false },
      STATS,
      world
    ))
      if (e.kind === "boing") n.push(e.n);
  expect(n.slice(0, 4)).toEqual([1, 2, 3, 4]);
});

function driveAbout(s: Session, seconds: number, seed: number) {
  const roll = dice(seed);
  const got: Partial<Record<SessionEvent["kind"], number>> = {};
  let aim = { x: 0, z: 200 };
  let stuck = 0;
  let worst = 0;
  const { drive: d } = s;
  for (let t = 0; t < seconds; t += STEP) {
    if (Math.hypot(aim.x - d.x, aim.z - d.z) < 24 || stuck > 2) {
      const a = roll() * TURN;
      const r = 940 * Math.sqrt(roll());
      aim = { x: Math.cos(a) * r, z: Math.sin(a) * r };
      stuck = 0;
    }
    const yaw = steerTo(d, world, aim.x, aim.z);
    const events = stepSession(s, {
      yaw,
      gas: 1,
      isTurbo: Math.floor(t) % 5 === 0,
      isPing: Math.floor(t * 60) % 700 === 0,
    });
    for (const e of events) got[e.kind] = (got[e.kind] ?? 0) + 1;
    stuck = paceOf(d) < 5 && !d.isAir && d.downT < 0 ? stuck + STEP : 0;
    worst = Math.max(worst, stuck);
    if (!Number.isFinite(d.x + d.y + d.z + d.vy)) throw new Error("lost her");
  }
  return { got, worst };
}

test("five minutes of driving about: something keeps happening", () => {
  const s = newSession(world, STATS, 0.7, []);
  const t0 = performance.now();
  const { got, worst } = driveAbout(s, 300, 0.45);
  const ms = (performance.now() - t0) / (300 / STEP);
  if (process.env.SHOW) console.log(got, { worst, ms });
  expect(worst).toBeLessThan(2.1);
  expect(got.knock).toBeGreaterThan(10);
  expect(got.pearl).toBeGreaterThan(60);
  expect(got.surprise).toBeGreaterThan(1);
  expect(got.region).toBeGreaterThan(3);
  expect(Math.hypot(s.drive.x, s.drive.z)).toBeLessThan(OPEN_EDGE + 1);
  for (const c of s.play!.cruisers)
    expect(Number.isFinite(c.drive.x + c.drive.y + c.drive.z)).toBe(true);
});

test("every surprise comes and goes", () => {
  for (const id of SURPRISES) {
    const s = newSession(world, STATS, 0.5, []);
    const events: PlayEvent[] = [];
    surprise(world, s.play!, s.drive, s.items, id, events);
    expect(events[0].kind).toBe("surprise");
    const seen: string[] = [];
    for (let t = 0; t < 30; t += STEP)
      for (const e of stepSession(s, { yaw: Math.PI, gas: 1, isTurbo: false }))
        seen.push(e.kind);
    expect([id, seen.includes("surpriseover")]).toEqual([id, true]);
    expect(Number.isFinite(s.drive.x + s.drive.y)).toBe(true);
  }
});

describe("toys", () => {
  const flat = () => 0;
  const run = (name: string, off = 0, speed = 60) => {
    const plan = SETS[name](dice(0.6));
    const set = makeSet({ ...plan, x: 0, z: 0, yaw: 0 }, flat);
    const events: ToyEvent[] = [];
    const first = set.toys[0].home;
    const yaw = name === "dominoes" ? first.yaw : 0;
    const from = name === "dominoes" ? first : { x: 0, z: off };
    const car = {
      x: from.x - Math.cos(yaw) * 40,
      y: 0,
      z: from.z - Math.sin(yaw) * 40,
      vx: Math.cos(yaw) * speed,
      vy: 0,
      vz: Math.sin(yaw) * speed,
      r: 3.9,
      heavy: 1,
    };
    for (let t = 0; t < 14; t += STEP) {
      // Straight on, and out of the way; dominoes want only the one push.
      const isGone = name === "dominoes" ? events.length > 0 : t > 2.5;
      if (!isGone) {
        car.x += car.vx * STEP;
        car.z += car.vz * STEP;
      } else car.x = 1e4;
      stepSet(set, [car], flat, events);
    }
    return { set, events };
  };

  test.each(SET_IDS)("%s: hit, scattered, and at rest again", (name) => {
    const { set, events } = run(name);
    expect(events.some((e) => e.kind === "knock" || e.kind === "topple")).toBe(
      true
    );
    for (const t of set.toys) {
      expect(Number.isFinite(t.x + t.y + t.z + t.q[3])).toBe(true);
      expect(t.y).toBeGreaterThan(0);
    }
    const awake = set.toys.filter((t) => t.isAwake).length;
    // A ball may roll on for a while.
    expect(awake).toBeLessThanOrEqual(1);
  });

  test("all the dominoes go, one after another", () => {
    const { events } = run("dominoes");
    const last = events.filter((e) => e.kind === "score").pop();
    expect(last).toMatchObject({ what: "dominoes", n: 18, of: 18 });
  });

  test("nothing moves until something touches it", () => {
    const { events } = run("crates", 60);
    expect(events).toEqual([]);
  });
});
