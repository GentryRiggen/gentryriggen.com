import { newDrive, paceOf, STEP, stepDrive } from "../drive";
import { SECRET_IDS } from "../ids";
import { makeOpen } from "../open";
import { SURPRISES, surprise, type PlayEvent } from "../openplay";
import { middleOf, OPEN_EDGE, regionAt, REGION_IDS } from "../regions";
import { bendAt, nearRoad, ROAD, theRoad, wayAt } from "../road";
import {
  newSession,
  steerTo,
  stepSession,
  type Session,
  type SessionEvent,
} from "../session";
import { dice, TURN, turnTo } from "../math";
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
  expect(world.kickers.length).toBeGreaterThan(18);
  expect(open.sets.length).toBeGreaterThan(18);
  // More of them than there are boxes, or none could turn up elsewhere.
  expect(open.spots.length).toBeGreaterThan(40);
});

test("there is open sand between one thing and the next", () => {
  for (const seed of [0.31, 0.07, 0.77]) {
    const w = makeOpen(seed);
    const o = w.open!;
    // All that is dealt or stands about, but the park's own.
    const isPark = (p: { x: number; z: number }) =>
      regionAt(p.x, p.z) === "stunt";
    const things = [...o.sets, ...o.tramps].filter((p) => !isPark(p));
    for (const [i, a] of things.entries())
      for (const b of [...things.slice(0, i), ...w.marks])
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(120);
    // What she sees ahead of her, rocks and all, from anywhere.
    const { play } = newSession(w, STATS, seed, []);
    const all = [
      ...things,
      ...w.marks,
      ...w.props,
      ...w.kickers,
      ...w.pads,
      ...w.spouts,
      ...o.hoops,
      ...play!.boxes,
      ...play!.wonks,
    ];
    const roll = dice(seed);
    let seen = 0;
    for (let i = 0; i < 600; i += 1) {
      const a = roll() * TURN;
      const r = Math.sqrt(roll()) * (OPEN_EDGE - 150);
      const yaw = roll() * TURN;
      seen += all.filter((p) => {
        const dx = p.x - Math.cos(a) * r;
        const dz = p.z - Math.sin(a) * r;
        return (
          Math.hypot(dx, dz) < 250 &&
          Math.abs(turnTo(yaw, Math.atan2(dz, dx))) < 0.6
        );
      }).length;
    }
    // It was 29, and "way too chaotic".
    expect(seen / 600).toBeLessThan(15);
  }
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
  if (process.env.SHOW) {
    console.log(got, { worst, ms });
  }
  expect(worst).toBeLessThan(2.1);
  // She aims at nothing: three sets in five minutes, dominoes and all.
  expect((got.knock ?? 0) + (got.topple ?? 0)).toBeGreaterThan(8);
  expect(got.pearl).toBeGreaterThan(40);
  expect((got.surprise ?? 0) + (got.wonkbox ?? 0)).toBeGreaterThan(1);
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

describe("the sand road", () => {
  const road = theRoad();
  const HALF = ROAD.wide / 2;
  const SEEDS = [0.31, 0.07, 0.5, 0.77, 0.93];
  const far = (x: number, z: number) => nearRoad(road, x, z, 90)?.far ?? 90;

  test("goes round the bay and into every other place, all in one piece", () => {
    const [loop, ...rest] = road.ways;
    expect(loop.isLoop).toBe(true);
    for (let i = 0; i < loop.n; i += 1)
      expect(regionAt(loop.at[i * 2], loop.at[i * 2 + 1])).toBe("coral");
    for (const id of REGION_IDS) {
      if (id === "coral") continue;
      const ends = rest
        .filter((w) => w.to === id)
        .map((w) => regionAt(w.at[w.n * 2 - 2], w.at[w.n * 2 - 1]));
      expect(ends).toContain(id);
    }
    // Every way can be reached from the loop.
    const reached = new Set([0]);
    for (let turn = 0; turn < rest.length; turn += 1)
      road.ways.forEach((w, k) => {
        if (reached.has(k)) return;
        for (const e of [0, w.n - 1]) {
          const on = nearRoad(road, w.at[e * 2], w.at[e * 2 + 1], 3, k);
          if (on && reached.has(on.way)) reached.add(k);
        }
        // The big loop has no ends: another way's end lies on it.
        for (const j of reached) {
          const o = road.ways[j];
          for (const e of o.isLoop ? [] : [0, o.n - 1])
            if (nearRoad(road, o.at[e * 2], o.at[e * 2 + 1], 3, j)?.way === k)
              reached.add(k);
        }
      });
    expect(reached.size).toBe(road.ways.length);
    // And from her own front door.
    expect(far(world.start.x, world.start.z)).toBeLessThan(HALF);
  });

  test("no bend is too tight to hold flat out", () => {
    for (const w of road.ways)
      for (let i = 0; i < w.n; i += 1) {
        if (!w.isLoop && (i < 3 || i > w.n - 4)) continue;
        expect(bendAt(w, i)).toBeGreaterThan(65);
      }
  });

  test("no hill on it is steep, and none has a sharp top", () => {
    for (const w of road.ways) {
      const y: number[] = [];
      for (let i = 0; i < w.n; i += 1)
        y.push(world.ground(w.at[i * 2], w.at[i * 2 + 1]));
      for (let i = 2; i < w.n; i += 1) {
        expect(Math.abs(y[i] - y[i - 1]) / ROAD.gap).toBeLessThan(0.32);
        // The slope, from one point of it to the next, hardly changes.
        expect(
          Math.abs(y[i] - 2 * y[i - 1] + y[i - 2]) / ROAD.gap
        ).toBeLessThan(0.13);
      }
      // And it is level from side to side.
      for (let i = 4; i < w.n - 4; i += 5) {
        const p = wayAt(w, i);
        for (const side of [-9, 9])
          expect(
            Math.abs(
              world.ground(
                p.x - Math.sin(p.yaw) * side,
                p.z + Math.cos(p.yaw) * side
              ) - y[i]
            )
          ).toBeLessThan(3.2);
      }
    }
  });

  test.each(SEEDS)("nothing stands in it (seed %s)", (seed) => {
    const w = makeOpen(seed);
    const o = w.open!;
    // Nothing that stops her.
    const seen = new Set<unknown>();
    for (const way of road.ways)
      for (let i = 0; i < way.n; i += 2)
        for (const s of w.solidsNear(way.at[i * 2], way.at[i * 2 + 1])) {
          if (seen.has(s)) continue;
          seen.add(s);
          expect(far(s.x, s.z) - s.r).toBeGreaterThan(HALF);
        }
    // No ramp but those that stand on it, in line with it; and each of
    // those has another back to back with it, so neither end is a wall.
    let onIt = 0;
    for (const k of w.ramps) {
      const on = nearRoad(road, k.x, k.z, 120);
      if (!on) continue;
      const p = wayAt(road.ways[on.way], on.i);
      const across = Math.abs(
        (k.z - p.z) * Math.cos(p.yaw) - (k.x - p.x) * Math.sin(p.yaw)
      );
      const isInLine =
        across < HALF && Math.abs(Math.sin(k.yaw - p.yaw)) < 0.25;
      if (!isInLine) {
        expect(on.far - Math.hypot(k.long, k.wide) / 2).toBeGreaterThan(HALF);
        continue;
      }
      // The very big one stands at the road's end.
      if (on.far > HALF) continue;
      onIt += 1;
      const twin = w.ramps.find(
        (t) =>
          Math.hypot(
            t.x - k.x - Math.cos(k.yaw) * k.long,
            t.z - k.z - Math.sin(k.yaw) * k.long
          ) < 0.5 && Math.abs(Math.cos(t.yaw - k.yaw) + 1) < 0.01
      );
      expect(twin).toBeDefined();
      // Room to go round it.
      expect(across - k.wide / 2 + HALF).toBeGreaterThan(12);
    }
    expect(onIt).toBeGreaterThanOrEqual(6);
    // Nothing to knock over or bounce on, and nothing to stop for.
    for (const t of o.sets.flatMap((set) => set.toys))
      expect(far(t.x, t.z)).toBeGreaterThan(HALF + 2);
    for (const t of o.tramps) expect(far(t.x, t.z) - t.r).toBeGreaterThan(HALF);
    for (const p of [...o.spots, ...o.boards, ...w.props])
      expect(far(p.x, p.z)).toBeGreaterThan(HALF);
    for (const p of o.pools) expect(far(p.x, p.z) - p.r).toBeGreaterThan(HALF);
    // Pads lie on it, pointing along it.
    const pads = w.pads.filter((p) => far(p.x, p.z) < HALF);
    expect(pads.length).toBeGreaterThanOrEqual(6);
    for (const p of pads) {
      const on = nearRoad(road, p.x, p.z, HALF)!;
      const along = wayAt(road.ways[on.way], on.i).yaw;
      expect(Math.abs(Math.sin(p.yaw - along))).toBeLessThan(0.2);
    }
    expect(o.roadPearls.length).toBeGreaterThan(40);
    for (const p of o.roadPearls) expect(far(p.x, p.z)).toBeLessThan(HALF);
  });

  test("the other drivers mostly keep to it", () => {
    const s = newSession(world, STATS, 0.31, []);
    let on = 0;
    let all = 0;
    for (let i = 0; i < 240 / STEP; i += 1) {
      stepSession(s, { yaw: 0, gas: 0, isTurbo: false });
      // Once they have found it.
      if (i % 30 !== 0 || i < 60 / STEP) continue;
      for (const c of s.play?.cruisers ?? []) {
        all += 1;
        if (far(c.drive.x, c.drive.z) < HALF + 6) on += 1;
      }
    }
    expect(all).toBeGreaterThan(0);
    expect(on / all).toBeGreaterThan(0.5);
  });
});
