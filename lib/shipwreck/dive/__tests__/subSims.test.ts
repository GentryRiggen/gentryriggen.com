import { SHIPS } from "../../ships";
import type { ShipId, ShipSpec } from "../../ships/types";
import { simulate } from "../../sim/run";
import { floorAt } from "../../sim/seabed";
import { earthToShip, shipToEarth, type V3 } from "../../walk/slope";
import { footprintHalfBreadth, type HullPiece } from "../../walk/swim";
import { wreckLie } from "../lie";
import {
  SUB_FLOOR_CLEAR_M,
  SUB_RADIUS_M,
  SUB_SEA_CLEAR_M,
  stepSub,
  subAt,
  subWorld,
  type SubInput,
  type SubWorld,
} from "../sub";

// Real runs take a few seconds each under jsdom: this file is in the sims
// lane (jest.sims.js). The fast checks on a box ship are sub.test.ts.
jest.setTimeout(240_000);

const DT = 1 / 60;
const TOL = 0.05;

/** Her section's half-breadth at ship (x, z), straight lines between offsets. */
function sectionHb(spec: ShipSpec, x: number, z: number): number {
  const st = spec.stations;
  const at = (k: number) => {
    const o = st[k].offsets;
    if (z <= o[0][0]) return o[0][1];
    for (let i = 1; i < o.length; i += 1)
      if (z <= o[i][0]) {
        const u = (z - o[i - 1][0]) / (o[i][0] - o[i - 1][0] || 1);
        return o[i - 1][1] + (o[i][1] - o[i - 1][1]) * u;
      }
    return o[o.length - 1][1];
  };
  if (x <= st[0].x) return at(0);
  if (x >= st[st.length - 1].x) return at(st.length - 1);
  let i = 0;
  while (i < st.length - 2 && st[i + 1].x <= x) i += 1;
  const u = (x - st[i].x) / (st[i + 1].x - st[i].x);
  return at(i) + (at(i + 1) - at(i)) * u;
}

function range(pc: HullPiece): [number, number] {
  const st = pc.spec.stations;
  return [
    Math.max(st[0].x, pc.fromX ?? -Infinity),
    Math.min(st[st.length - 1].x, pc.toX ?? Infinity),
  ];
}

/** Whether a ship-frame point is in her hull section or a superstructure box. */
function inside(pc: HullPiece, e: readonly number[]): boolean {
  const spec = pc.spec;
  const [x, y, z] = earthToShip(pc.pose, e);
  const [lo, hi] = range(pc);
  if (x < lo || x > hi) return false;
  const sheer = spec.sheerZ(x);
  if (z >= 0 && z <= sheer && Math.abs(y) < sectionHb(spec, x, z)) return true;
  for (const b of spec.superstructure)
    if (
      x >= b.fromX &&
      x <= b.toX &&
      z >= (b.baseZ ?? sheer) &&
      z <= b.topZ &&
      Math.abs(y) < (b.halfBreadthM ?? footprintHalfBreadth(spec, x))
    )
      return true;
  return false;
}

/**
 * What is wrong with the sub at p, or null: the half-breadth test in each
 * piece's frame (|y| > her half-breadth there + radius − 0.05 wherever the
 * centre is within her section's x and height), no point of a 1.45 m
 * sphere inside her, over the floor by 1.5 m and 2 m under the sea.
 */
function trouble(p: V3, w: SubWorld): string | null {
  for (const pc of w.pieces) {
    const [x, y, z] = earthToShip(pc.pose, p);
    const [lo, hi] = range(pc);
    if (x >= lo && x <= hi && z >= 0 && z <= pc.spec.sheerZ(x)) {
      const hb = sectionHb(pc.spec, x, z);
      if (Math.abs(y) <= hb + SUB_RADIUS_M - TOL)
        return `${pc.pose.part} half-breadth: |y| ${Math.abs(y).toFixed(2)} vs ${hb.toFixed(2)} at x ${x.toFixed(1)} z ${z.toFixed(1)}`;
    }
    const r = SUB_RADIUS_M - TOL;
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1])
        for (const dz of [-1, 0, 1]) {
          const n = Math.hypot(dx, dy, dz) || 1;
          const q = [
            p[0] + (dx * r) / n,
            p[1] + (dy * r) / n,
            p[2] + (dz * r) / n,
          ];
          if (inside(pc, q)) return `${pc.pose.part} sphere point inside`;
        }
  }
  const floor = w.floorAt(p[0], p[1]);
  if (p[2] < floor + SUB_FLOOR_CLEAR_M - TOL)
    return `under the floor: z ${p[2].toFixed(2)} floor ${floor.toFixed(2)}`;
  if (p[2] > -SUB_SEA_CLEAR_M + 1e-9) return `above the sea: z ${p[2]}`;
  return null;
}

/** Thuds allowed in one 60 s drive into her. */
const MAX_THUDS = 3;

const idle: SubInput = { forward: 0, strafe: 0, rise: 0, lookDx: 0, lookDy: 0 };

/**
 * Drives the sub at a point for 60 s from `from`: straight ahead at it,
 * rising or sinking towards its height. Checks every half second, and
 * that pressing into her thuds now and then, not every second.
 */
function driveAt(from: V3, to: V3, w: SubWorld, label: string): V3 {
  const bumps: number[] = [];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  let s = subAt(from, Math.atan2(dy, dx), 0);
  for (let i = 0; i < 3600; i += 1) {
    const dz = to[2] - s.z;
    const inp = {
      ...idle,
      forward: 1,
      rise: Math.abs(dz) > 1 ? Math.sign(dz) : 0,
    };
    const r = stepSub(s, inp, DT, w, i * DT);
    s = r.state;
    if (r.bumped) bumps.push(i * DT);
    if (i % 30 === 29) {
      const t = trouble([s.x, s.y, s.z], w);
      if (t)
        throw new Error(`${label} at ${((i + 1) * DT).toFixed(1)} s: ${t}`);
    }
  }
  for (let i = 1; i < bumps.length; i += 1)
    expect(bumps[i] - bumps[i - 1]).toBeGreaterThanOrEqual(1 - 1e-9);
  // Pressing into her slides along her (her true section, her taper, and
  // a way off her slid along the sea or the floor), so a drive thuds on
  // the first hit and maybe once more where it meets the floor or turns a
  // corner: at most 2 on every drive today, 3 allowed.
  if (bumps.length > MAX_THUDS)
    throw new Error(`${label}: ${bumps.length} thuds`);
  return [s.x, s.y, s.z];
}

const SHIPS_TO_DIVE: ShipId[] = [
  "titanic",
  "lusitania",
  "poseidon",
  "concordia",
  "fitzgerald",
];

describe("the sub on real end frames (R12)", () => {
  it.each(SHIPS_TO_DIVE)(
    "%s: driven at her middle from every side, ends outside her and over the floor",
    (id) => {
      const spec = SHIPS[id];
      const track = simulate(spec, spec.realNight);
      const lie = wreckLie(track, spec);
      const w = subWorld(lie, spec);
      expect(w.pieces.length).toBe(lie.parts.length);
      let drives = 0;
      for (const pc of w.pieces) {
        const [lo, hi] = range(pc);
        const midX = (lo + hi) / 2;
        const mid = shipToEarth(pc.pose, [midX, 0, spec.depth / 2]);
        // Her heading in earth, and square to it.
        const ahead = shipToEarth(pc.pose, [midX + 1, 0, spec.depth / 2]);
        const ux = ahead[0] - mid[0];
        const uy = ahead[1] - mid[1];
        const h = Math.hypot(ux, uy) || 1;
        const sq: [number, number] = [-uy / h, ux / h];
        const dirs: [number, number, string][] = [
          [sq[0], sq[1], "one side"],
          [-sq[0], -sq[1], "the other side"],
          [(ux / h + sq[0]) / 1.4, (uy / h + sq[1]) / 1.4, "a quarter"],
        ];
        for (const [ex, ey, name] of dirs)
          for (const dist of [40, 25]) {
            const x = mid[0] + ex * dist;
            const y = mid[1] + ey * dist;
            const floor = floorAt(spec, x, y);
            // The shore side of an aground wreck may have no room.
            if (floor + SUB_FLOOR_CLEAR_M > -SUB_SEA_CLEAR_M - 0.5) continue;
            const z = Math.min(
              -SUB_SEA_CLEAR_M,
              Math.max(floor + SUB_FLOOR_CLEAR_M + 0.5, mid[2])
            );
            const from: V3 = [x, y, z];
            // A start that is inside her (her side is wide when she lies
            // over) is not a start.
            if (trouble(from, w)) continue;
            const end = driveAt(
              from,
              mid,
              w,
              `${id} ${pc.pose.part} ${name} ${dist} m`
            );
            expect(trouble(end, w)).toBeNull();
            expect(end[2]).toBeGreaterThanOrEqual(
              floorAt(spec, end[0], end[1]) + SUB_FLOOR_CLEAR_M - TOL
            );
            drives += 1;
          }
        // From over her, a little to one side, sinking onto her middle.
        const over: V3 = [
          mid[0] + sq[0] * 10,
          mid[1] + sq[1] * 10,
          Math.min(-SUB_SEA_CLEAR_M - 1, mid[2] + 30),
        ];
        if (over[2] > mid[2] + 5 && !trouble(over, w)) {
          const end = driveAt(over, mid, w, `${id} ${pc.pose.part} over`);
          expect(trouble(end, w)).toBeNull();
          drives += 1;
        }
      }
      expect(drives).toBeGreaterThanOrEqual(3);
    }
  );
});

describe("the sub left alone against her (R12)", () => {
  it("the Concordia at the sea: drifts into her heeled side, settles, never thuds again", () => {
    const spec = SHIPS.concordia;
    const track = simulate(spec, spec.realNight);
    const lie = wreckLie(track, spec);
    const w = subWorld(lie, spec);
    const pc = w.pieces[0];
    const [lo, hi] = range(pc);
    const midX = (lo + hi) / 2;
    const mid = shipToEarth(pc.pose, [midX, 0, spec.depth / 2]);
    const ahead = shipToEarth(pc.pose, [midX + 1, 0, spec.depth / 2]);
    const h = Math.hypot(ahead[0] - mid[0], ahead[1] - mid[1]) || 1;
    const sq: [number, number] = [
      -(ahead[1] - mid[1]) / h,
      (ahead[0] - mid[0]) / h,
    ];
    // At the sea limit off her side, pressing at her until it touches.
    let s = subAt(
      [mid[0] + sq[0] * 25, mid[1] + sq[1] * 25, -SUB_SEA_CLEAR_M],
      Math.atan2(-sq[1], -sq[0]),
      0
    );
    let t = 0;
    let touched = false;
    for (let i = 0; i < 60 * 60 && !touched; i += 1) {
      const r = stepSub(s, { ...idle, forward: 1, rise: 1 }, DT, w, t);
      t += DT;
      touched = r.bumped;
      s = r.state;
    }
    expect(touched).toBe(true);
    expect(s.z).toBeGreaterThan(-SUB_SEA_CLEAR_M - 1);
    // Then nothing pressed for 30 s.
    const bumps: number[] = [];
    for (let i = 0; i < 30 * 60; i += 1) {
      const r = stepSub(s, idle, DT, w, t);
      t += DT;
      if (r.bumped) bumps.push(t);
      s = r.state;
    }
    expect(bumps.length).toBeLessThanOrEqual(1);
    expect(Math.hypot(s.vx, s.vy, s.vz)).toBeLessThan(1e-3);
    expect(trouble([s.x, s.y, s.z], w)).toBeNull();
  });
});
