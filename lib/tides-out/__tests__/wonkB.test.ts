import { paceOf, STEP } from "../drive";
import { dice, TURN } from "../math";
import { makeOpen } from "../open";
import { OPEN_EDGE } from "../regions";
import { frameAt } from "../rides";
import {
  newSession,
  setWonk,
  stepSession,
  type Session,
  type SessionEvent,
} from "../session";
import type { WonkId } from "../wonk";
import { bitAt, FIRST, HITCH, LONGEST, PIECE, type Bit } from "../wonk/long";
import { STUCK } from "../wonk/magnet";
import { isClear } from "../wonk/place";
import { WONKS } from "../wonk";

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
const MINE: readonly WonkId[] = ["magnet", "carrot", "ball", "long"];

/** With no boxes to make her something else half way. */
function begin(seed: number, id: WonkId | null): Session {
  const s = newSession(world, STATS, seed, []);
  for (const b of [...s.play!.boxes, ...s.play!.wonks]) b.wait = 1e9;
  if (id) setWonk(s, id);
  return s;
}

function run(
  s: Session,
  seconds: number,
  how: (t: number) => { yaw: number; gas: number; isTurbo: boolean },
  each: (s: Session, t: number) => void = () => {}
): SessionEvent[] {
  const events: SessionEvent[] = [];
  for (let i = 0; i < seconds / STEP; i += 1) {
    events.push(...stepSession(s, how(i * STEP)));
    each(s, i * STEP);
  }
  return events;
}
const what = (events: readonly SessionEvent[], w: string) =>
  events.filter((e) => e.kind === "wonk" && e.what === w).length;
const straight =
  (yaw: number, isTurbo = false) =>
  () => ({
    yaw,
    gas: 1,
    isTurbo,
  });

test.each(MINE.flatMap((id) => [0.12, 0.47, 0.83].map((n) => [id, n])))(
  "%s, driven about at random (%f)",
  (name, seed) => {
    const id = name as WonkId;
    const s = begin(seed as number, null);
    const roll = dice((seed as number) + 0.05);
    setWonk(s, id);
    let yaw = 0;
    let gas = 1;
    let isTurbo = false;
    let next = 0;
    let at = { x: s.drive.x, y: s.drive.y, z: s.drive.z, t: 0 };
    let stuck = 0;
    let low = 9;
    let out = 0;
    run(
      s,
      60,
      (t) => {
        if (t >= next) {
          next = t + 0.4 + 2 * roll();
          yaw = roll() * TURN;
          gas = roll() < 0.12 ? 0 : 1;
          isTurbo = roll() < 0.45;
        }
        return { yaw, gas, isTurbo };
      },
      ({ drive: d, wonk }, t) => {
        for (const v of [d.x, d.y, d.z, d.vx, d.vy, d.vz, d.yaw])
          if (!Number.isFinite(v)) throw new Error(`${id}: NaN at ${t}`);
        const over = d.y - world.ground(d.x, d.z);
        const least = id === "carrot" && wonk!.n.under ? -5.6 : -0.3;
        if (d.downT < 0 && !d.ride && Math.hypot(d.x, d.z) > 18)
          low = Math.min(low, over - least);
        out = Math.max(out, Math.hypot(d.x, d.z));
        if (Math.hypot(d.x - at.x, d.y - at.y, d.z - at.z) > 4 || gas === 0)
          at = { x: d.x, y: d.y, z: d.z, t };
        stuck = Math.max(stuck, t - at.t);
      }
    );
    expect(stuck).toBeLessThan(5);
    expect(low).toBeGreaterThan(0);
    expect(out).toBeLessThan(OPEN_EDGE + 1);
    // A car again: on her wheels, and off she goes.
    setWonk(s, null);
    expect(s.drive.y).toBeGreaterThan(world.ground(s.drive.x, s.drive.z) - 0.3);
    expect(s.play!.held).toHaveLength(0);
    const from = { x: s.drive.x, z: s.drive.z };
    let far = 0;
    run(
      s,
      6,
      (t) => ({ yaw: Math.floor(t / 2) * 2, gas: 1, isTurbo: false }),
      ({ drive: d }) => {
        far = Math.max(far, Math.hypot(d.x - from.x, d.z - from.z));
      }
    );
    expect(far).toBeGreaterThan(20);
  }
);

test("the magnet is covered in no time, and turbo flings the lot", () => {
  const s = begin(0.4, "magnet");
  run(s, 12, straight(2));
  const { held } = s.play!;
  const n = held.length;
  expect(n).toBeGreaterThan(12);
  expect(new Set(held.map((h) => h.slot)).size).toBe(n);
  const near = held.filter(
    ({ toy: t, k }) =>
      k >= 1 && Math.hypot(t.x - s.drive.x, t.z - s.drive.z) < 12
  );
  expect(near.length).toBeGreaterThan(8);
  const events = run(s, 1, straight(2, true));
  expect(what(events, "fling")).toBe(1);
  expect(s.play!.held).toHaveLength(0);
  run(s, 40, straight(2.6));
  expect(s.play!.held.length).toBeLessThanOrEqual(STUCK);
  expect(s.play!.held.length).toBeGreaterThan(20);
});

test("what the magnet took stands there again later", () => {
  const s = begin(0.4, null);
  const all = s.play!.sets.map((q) => q.toys.length);
  setWonk(s, "magnet");
  const pile = s.play!.sets.find((q) => q.plan.kind === "pile")!;
  Object.assign(s.drive, { x: pile.plan.x - 40, z: pile.plan.z });
  run(s, 4, () => ({ yaw: 0, gas: 0, isTurbo: false }));
  setWonk(s, null);
  expect(s.play!.sets.some((q) => q.all)).toBe(true);
  Object.assign(s.drive, { x: -900, z: -200 });
  run(s, 18, () => ({ yaw: 0, gas: 0, isTurbo: false }));
  s.play!.sets.slice(0, all.length).forEach((q, i) => {
    if (!q.all) expect(q.toys).toHaveLength(all[i]);
  });
  expect(s.play!.sets.filter((q) => q.all)).toHaveLength(0);
});

test("the carrot goes under every rock, and comes up in the open", () => {
  const s = begin(0.4, "carrot");
  let was = 0;
  let high = 0;
  const rocks = new Set<unknown>();
  const events = run(
    s,
    40,
    (t) => ({ yaw: 2 + t * 0.2, gas: 1, isTurbo: t % 5 < 3 }),
    ({ drive: d, wonk }) => {
      const { under } = wonk!.n;
      if (under)
        for (const r of world.solidsNear(d.x, d.z))
          if (Math.hypot(r.x - d.x, r.z - d.z) < r.r) rocks.add(r);
      if (was && !under) expect(isClear(world, d.x, d.z, 3)).toBe(true);
      was = under;
      high = Math.max(high, d.y - world.ground(d.x, d.z));
    }
  );
  expect(what(events, "dive")).toBeGreaterThan(5);
  expect(what(events, "burst")).toBeGreaterThan(5);
  expect(rocks.size).toBeGreaterThan(0);
  expect(high).toBeGreaterThan(18);
});

test("the ball bounces, and rolls down hills by itself", () => {
  const s = begin(0.4, "ball");
  const events = run(s, 6, (t) => ({ yaw: 2, gas: 1, isTurbo: t % 3 < 0.2 }));
  expect(what(events, "boing")).toBeGreaterThan(2);
  // On the peak in the Frozen Sea, or anywhere steep: let go, and off it goes.
  let at = { x: 0, z: 0, steep: 0 };
  const roll = dice(0.7);
  for (let i = 0; i < 4000; i += 1) {
    const x = (roll() - 0.5) * 1700;
    const z = (roll() - 0.5) * 1700;
    if (Math.hypot(x, z) > 900 || !isClear(world, x, z, 14)) continue;
    const steep =
      Math.abs(world.ground(x + 6, z) - world.ground(x - 6, z)) / 12;
    if (steep > at.steep && steep < 0.6) at = { x, z, steep };
  }
  expect(at.steep).toBeGreaterThan(0.2);
  const y = world.ground(at.x, at.z);
  Object.assign(s.drive, { x: at.x, z: at.z, y, vx: 0, vy: 0, vz: 0 });
  s.drive.isAir = false;
  let fast = 0;
  run(
    s,
    3,
    () => ({ yaw: 0, gas: 0, isTurbo: false }),
    (q) => {
      fast = Math.max(fast, paceOf(q.drive));
    }
  );
  expect(fast).toBeGreaterThan(10);
});

test("the long car grows by what she eats, and follows her own way", () => {
  const s = begin(0.4, "long");
  // Before she has eaten anything: there are pearls right outside her door.
  run(s, STEP, straight(2));
  expect(s.wonk!.n.segs).toBe(FIRST);
  run(s, 1, straight(2));
  const a: Bit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  const b = { ...a };
  run(
    s,
    30,
    (t) => ({ yaw: 2 + 1.5 * Math.sin(t), gas: 1, isTurbo: false }),
    ({ drive: d, wonk, play }, t) => {
      if (Math.round(t / STEP) % 40 === 0) play!.pearls += 3;
      if (Math.round(t / STEP) % 7) return;
      for (let i = 0; i + 1 < wonk!.n.segs; i += 1) {
        bitAt(d, wonk!, i, a);
        bitAt(d, wonk!, i + 1, b);
        const gap = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        expect(gap).toBeLessThan(PIECE + 0.6);
      }
    }
  );
  expect(s.wonk!.n.segs).toBe(LONGEST);
  const events = run(s, 1.2, straight(1, true));
  expect(what(events, "whip")).toBe(1);
  expect(what(events, "crack")).toBe(1);
});

test("on a loop every piece keeps its wheels on the road", () => {
  const s = begin(0.6, "long");
  const i = s.world.open!.rides.findIndex((r) => r.kind === "loop");
  expect(i).toBeGreaterThanOrEqual(0);
  const { path } = s.world.open!.rides[i];
  run(s, 0.5, straight(1));
  Object.assign(s.drive, { isAir: false, ride: { i, s: 0, v: 70 } });
  const b: Bit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  let isOver = false;
  run(s, 4, straight(1), ({ drive: d, wonk }) => {
    if (!d.ride) return;
    for (let k = 0; k < wonk!.n.segs; k += 1) {
      const back = HITCH + k * PIECE;
      if (d.ride.s - back - PIECE < 0) continue;
      bitAt(d, wonk!, k, b);
      const at = frameAt(path, d.ride.s - back);
      const [c, z] = [Math.cos(b.yaw), Math.sin(b.yaw)];
      const [cp, sp] = [Math.cos(b.pitch), Math.sin(b.pitch)];
      const [cr, sr] = [Math.cos(b.roll), Math.sin(b.roll)];
      const same =
        at.ux * (-sp * c * cr - z * sr) +
        at.uy * cp * cr +
        at.uz * (-sp * z * cr + c * sr);
      expect(same).toBeGreaterThan(0.85);
      if (at.uy < -0.9) isOver = true;
    }
  });
  expect(isOver).toBe(true);
});

test("every one of them has something to say", () => {
  for (const id of MINE) {
    const r = WONKS[id];
    expect(r.on.length).toBeGreaterThan(1);
    expect(r.off.length).toBeGreaterThan(1);
    for (const line of [...r.on, ...r.off]) expect(line).not.toMatch(/\d/);
  }
});
