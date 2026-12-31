import { clamp, smooth, TURN } from "./math";

/**
 * Tracks that take hold of her: loops, corkscrews, slides and cannons. She
 * drives in at the mouth, goes along the path whatever the wheels say, and is
 * let go at the end with the speed she has. Pure numbers; the scene sweeps a
 * road along the same points.
 */
export type RideKind = "loop" | "screw" | "slide" | "cannon";

export interface Path {
  n: number;
  /** Between two points of it. */
  step: number;
  long: number;
  /** x, y, z of the road, the way it goes, and which way is up on it. */
  at: Float32Array;
  way: Float32Array;
  up: Float32Array;
  /** Which way the camera should think she is going (radians). */
  yaw: Float32Array;
}
export interface Ride {
  kind: RideKind;
  path: Path;
  wide: number;
  mouth: { x: number; y: number; z: number; yaw: number };
  /** Never slower than this on it. */
  pace: number;
  /** A cannon: how fast out of the end. */
  shot?: number;
  /** Glows in the dark. */
  isNight?: boolean;
}
export interface Frame {
  x: number;
  y: number;
  z: number;
  wx: number;
  wy: number;
  wz: number;
  ux: number;
  uy: number;
  uz: number;
  yaw: number;
}

type V = [x: number, y: number, z: number];
const add = (a: V, b: V, k = 1): V => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V): V => {
  const l = Math.max(1e-6, Math.hypot(...a));
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Along a smooth line through these places: [x, y, z]. */
export interface Run {
  to: readonly (readonly [number, number, number])[];
}
/** Over the top; `side` is how far over it comes down again. */
export interface Loop {
  loop: number;
  side: number;
}
/** Once round on its own length. */
export interface Screw {
  screw: number;
  r: number;
}
export type Piece = Run | Loop | Screw;

interface Dot {
  p: V;
  /** Known in loops and screws; worked out from the bends elsewhere. */
  up: V | null;
  yaw: number | null;
}

const catmull = (a: V, b: V, c: V, d: V, u: number): V => {
  const f = (i: 0 | 1 | 2) =>
    0.5 *
    (2 * b[i] +
      (c[i] - a[i]) * u +
      (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u +
      (3 * b[i] - a[i] - 3 * c[i] + d[i]) * u * u * u);
  return [f(0), f(1), f(2)];
};

export function makePath(start: V, yaw: number, pieces: readonly Piece[]) {
  const dots: Dot[] = [{ p: start, up: null, yaw: null }];
  let p = start;
  let way: V = [Math.cos(yaw), 0, Math.sin(yaw)];
  for (const piece of pieces) {
    const flat = unit([way[0], 0, way[2]]);
    const right: V = [-flat[2], 0, flat[0]];
    const heading = Math.atan2(flat[2], flat[0]);
    if ("to" in piece) {
      const line = [add(p, way, -20), p, ...piece.to.map((q): V => [...q])];
      const n = line.length;
      line.push(add(line[n - 1], unit(add(line[n - 1], line[n - 2], -1)), 20));
      for (let i = 1; i < n - 1; i += 1) {
        const far = Math.hypot(...add(line[i + 1], line[i], -1));
        const steps = Math.max(2, Math.ceil(far / 2));
        for (let k = 1; k <= steps; k += 1)
          dots.push({
            p: catmull(
              line[i - 1],
              line[i],
              line[i + 1],
              line[i + 2],
              k / steps
            ),
            up: null,
            yaw: null,
          });
      }
      const m = dots.length;
      way = unit(add(dots[m - 1].p, dots[m - 2].p, -1));
    } else if ("loop" in piece) {
      const r = piece.loop;
      const steps = Math.ceil((TURN * r) / 2);
      for (let k = 1; k <= steps; k += 1) {
        const a = (k / steps) * TURN;
        // Rounder on top than at the foot, and over to one side.
        const s = Math.sin(a);
        const c = Math.cos(a);
        dots.push({
          p: add(
            add(add(p, flat, s * r), [0, 1, 0], (1 - c) * r),
            right,
            piece.side * smooth(0, TURN, a)
          ),
          up: [-s * flat[0], c, -s * flat[2]],
          yaw: heading,
        });
      }
      p = add(p, right, piece.side);
      way = flat;
      continue;
    } else {
      const steps = Math.ceil(piece.screw / 1.6);
      for (let k = 1; k <= steps; k += 1) {
        const u = k / steps;
        const a = TURN * u - Math.sin(TURN * u);
        const s = Math.sin(a);
        const c = Math.cos(a);
        dots.push({
          p: add(
            add(add(p, flat, u * piece.screw), [0, 1, 0], piece.r * (1 - c)),
            right,
            piece.r * s
          ),
          up: [-s * right[0], c, -s * right[2]],
          yaw: heading,
        });
      }
      way = flat;
    }
    p = dots[dots.length - 1].p;
  }
  return pathOf(dots);
}

/** The same line at even steps, with a way and an up everywhere. */
function pathOf(dots: readonly Dot[]): Path {
  const far = [0];
  for (let i = 1; i < dots.length; i += 1)
    far.push(far[i - 1] + Math.hypot(...add(dots[i].p, dots[i - 1].p, -1)));
  const long = far[far.length - 1];
  const n = Math.max(2, Math.ceil(long / 1.5) + 1);
  const step = long / (n - 1);
  const at = new Float32Array(n * 3);
  const way = new Float32Array(n * 3);
  const up = new Float32Array(n * 3);
  const yaw = new Float32Array(n);
  const known: (V | null)[] = [];
  const turned: (number | null)[] = [];
  let j = 0;
  for (let i = 0; i < n; i += 1) {
    const s = Math.min(long, i * step);
    while (j < far.length - 2 && far[j + 1] < s) j += 1;
    const u = clamp((s - far[j]) / Math.max(1e-6, far[j + 1] - far[j]), 0, 1);
    const a = dots[j];
    const b = dots[j + 1];
    at.set(add(a.p, add(b.p, a.p, -1), u), i * 3);
    const upA = a.up ?? (b.up && ([0, 1, 0] as V));
    known.push(upA && b.up ? unit(add(upA, add(b.up, upA, -1), u)) : null);
    turned.push(b.yaw);
  }
  const get = (f: Float32Array, i: number): V => {
    const k = clamp(i, 0, n - 1) * 3;
    return [f[k], f[k + 1], f[k + 2]];
  };
  for (let i = 0; i < n; i += 1) {
    const w = unit(add(get(at, i + 1), get(at, i - 1), -1));
    way.set(w, i * 3);
  }
  const lean: number[] = [];
  for (let i = 0; i < n; i += 1) {
    // Into the bend it leans, like a bath slide.
    const a = get(way, i - 4);
    const b = get(way, i + 4);
    const bend = a[0] * b[2] - a[2] * b[0];
    lean.push(clamp(bend * 2.2, -0.85, 0.85));
  }
  for (let i = 0; i < n; i += 1) {
    const w = get(way, i);
    let u = known[i];
    if (!u) {
      let by = 0;
      for (let k = -4; k <= 4; k += 1) by += lean[clamp(i + k, 0, n - 1)] / 9;
      const right = unit(cross(w, [0, 1, 0]));
      u = unit(add([0, 1, 0], right, by));
    }
    // Square to the way it goes.
    u = unit(add(u, w, -dot(u, w)));
    up.set(u, i * 3);
    yaw[i] = turned[i] ?? Math.atan2(w[2], w[0]);
  }
  return { n, step, long, at, way, up, yaw };
}

export function frameAt(p: Path, s: number): Frame {
  const f = clamp(s / p.step, 0, p.n - 1.001);
  const i = Math.floor(f);
  const u = f - i;
  const of = (a: Float32Array, k: number) =>
    a[i * 3 + k] * (1 - u) + a[i * 3 + 3 + k] * u;
  return {
    x: of(p.at, 0),
    y: of(p.at, 1),
    z: of(p.at, 2),
    wx: of(p.way, 0),
    wy: of(p.way, 1),
    wz: of(p.way, 2),
    ux: of(p.up, 0),
    uy: of(p.up, 1),
    uz: of(p.up, 2),
    yaw: u < 0.5 ? p.yaw[i] : p.yaw[i + 1],
  };
}

export function makeRide(
  kind: RideKind,
  start: V,
  yaw: number,
  pieces: readonly Piece[],
  more: { wide?: number; pace?: number; shot?: number; isNight?: boolean } = {}
): Ride {
  return {
    kind,
    path: makePath(start, yaw, pieces),
    wide: more.wide ?? 11,
    mouth: { x: start[0], y: start[1], z: start[2], yaw },
    pace: more.pace ?? 62,
    shot: more.shot,
    isNight: more.isNight,
  };
}

/** Is she driving into it? */
export function isEntering(
  r: Ride,
  d: { x: number; y: number; z: number; vx: number; vz: number }
): boolean {
  const { mouth: m } = r;
  const dx = d.x - m.x;
  const dz = d.z - m.z;
  if (Math.abs(dx) > 14 || Math.abs(dz) > 14 || Math.abs(d.y - m.y) > 6)
    return false;
  const c = Math.cos(m.yaw);
  const s = Math.sin(m.yaw);
  const u = dx * c + dz * s;
  const w = -dx * s + dz * c;
  if (u < -3 || u > 7 || Math.abs(w) > r.wide / 2 + 1.5) return false;
  return d.vx * c + d.vz * s > 0.5 * Math.hypot(d.vx, d.vz) + 2;
}
