import { CAR_R, G, roadAt, type Drive, type Track } from "../drive";
import { ease, TURN } from "../math";
import { frameAt } from "../rides";
import type { Toy } from "../toybox";

/** Where things are, for cars that are not quite cars. */

/** Room for her here: no rock, no ramp overhead, not off the edge. */
export function isClear(
  track: Track,
  x: number,
  z: number,
  r = CAR_R + 1.5
): boolean {
  if (track.edge(x, z)) return false;
  const { hole } = track;
  if (hole && Math.hypot(x - hole.x, z - hole.z) < hole.r + r + 2) return false;
  const floor = track.ground(x, z);
  for (const s of track.solidsNear(x, z))
    if (Math.hypot(x - s.x, z - s.z) < s.r + r && s.foot + s.h > floor)
      return false;
  for (const p of track.rampsNear?.(x, z) ?? track.ramps) {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    const u = (x - p.x) * c + (z - p.z) * s;
    const w = -(x - p.x) * s + (z - p.z) * c;
    if (Math.abs(u) < p.long / 2 + r && Math.abs(w) < p.wide / 2 + r)
      return false;
  }
  return true;
}

/** The nearest such place, round and round outwards. */
export function clearSpot(
  track: Track,
  x: number,
  z: number
): { x: number; z: number } {
  if (isClear(track, x, z)) return { x, z };
  for (let far = 4; far < 160; far += 4)
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TURN + far;
      const at = { x: x + Math.cos(a) * far, z: z + Math.sin(a) * far };
      if (isClear(track, at.x, at.z)) return at;
    }
  return track.edge(x, z) ?? { x, z };
}

/** Stands her on whatever is under her, with nothing left of any trick. */
export function settle(track: Track, d: Drive): void {
  const at = clearSpot(track, d.x, d.z);
  d.x = at.x;
  d.z = at.z;
  const { y } = roadAt(track, d.x, d.z, track.ground(d.x, d.z));
  if (d.y < y) d.y = y;
  d.turn = d.turnV = 0;
}

type V3 = [number, number, number];
/** The way she faces, her up and her right, as she is drawn. */
export interface Frame {
  f: V3;
  u: V3;
  r: V3;
}
export const newFrame = (): Frame => ({
  f: [1, 0, 0],
  u: [0, 1, 0],
  r: [0, 0, 1],
});

/** Her frame now; `out.u` is eased from what it was. */
export function frameOf(track: Track, d: Drive, dt: number, out: Frame): void {
  const { f, u, r } = out;
  const path = d.ride ? track.rides?.[d.ride.i].path : undefined;
  if (path && d.ride) {
    const at = frameAt(path, d.ride.s);
    u[0] = at.ux;
    u[1] = at.uy;
    u[2] = at.uz;
    f[0] = at.wx;
    f[1] = at.wy;
    f[2] = at.wz;
  } else {
    let [nx, ny, nz] = [0, 1, 0];
    if (!d.isAir) {
      const s = 3;
      nx = (track.ground(d.x - s, d.z) - track.ground(d.x + s, d.z)) / (2 * s);
      nz = (track.ground(d.x, d.z - s) - track.ground(d.x, d.z + s)) / (2 * s);
    }
    const l = Math.hypot(nx, ny, nz);
    const k = ease(d.isAir ? 2.5 : 14, dt);
    u[0] += (nx / l - u[0]) * k;
    u[1] += (ny / l - u[1]) * k;
    u[2] += (nz / l - u[2]) * k;
    f[0] = Math.cos(d.yaw);
    f[1] = 0;
    f[2] = Math.sin(d.yaw);
  }
  norm(u);
  // Forward, square to up.
  const on = f[0] * u[0] + f[1] * u[1] + f[2] * u[2];
  for (let i = 0; i < 3; i += 1) f[i] -= on * u[i];
  norm(f);
  cross(f, u, r);
  if (d.turn === 0 || d.ride) return;
  const [a, b] = d.trick === "roll" ? [u, r] : [f, u];
  const c = Math.cos(d.turn);
  const s = Math.sin(d.turn);
  for (let i = 0; i < 3; i += 1) {
    const [p, q] = [a[i], b[i]];
    a[i] = p * c + q * s;
    b[i] = q * c - p * s;
  }
}
function norm(v: V3): void {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  v[0] /= l;
  v[1] /= l;
  v[2] /= l;
}
function cross(a: V3, b: V3, out: V3): void {
  out[0] = a[1] * b[2] - a[2] * b[1];
  out[1] = a[2] * b[0] - a[0] * b[2];
  out[2] = a[0] * b[1] - a[1] * b[0];
}

/** A frame as a quaternion (its columns are f, u, r), into `out`. */
export function turnOf({ f, u, r }: Frame, out: Toy["q"]): void {
  const t = f[0] + u[1] + r[2];
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1);
    out[3] = 0.25 / s;
    out[0] = (u[2] - r[1]) * s;
    out[1] = (r[0] - f[2]) * s;
    out[2] = (f[1] - u[0]) * s;
  } else if (f[0] > u[1] && f[0] > r[2]) {
    const s = 2 * Math.sqrt(1 + f[0] - u[1] - r[2]);
    out[3] = (u[2] - r[1]) / s;
    out[0] = 0.25 * s;
    out[1] = (u[0] + f[1]) / s;
    out[2] = (r[0] + f[2]) / s;
  } else if (u[1] > r[2]) {
    const s = 2 * Math.sqrt(1 + u[1] - f[0] - r[2]);
    out[3] = (r[0] - f[2]) / s;
    out[0] = (u[0] + f[1]) / s;
    out[1] = 0.25 * s;
    out[2] = (r[1] + u[2]) / s;
  } else {
    const s = 2 * Math.sqrt(1 + r[2] - f[0] - u[1]);
    out[3] = (f[1] - u[0]) / s;
    out[0] = (r[0] + f[2]) / s;
    out[1] = (r[1] + u[2]) / s;
    out[2] = 0.25 * s;
  }
}
export function times(a: Toy["q"], b: readonly number[], out: Toy["q"]): void {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** Fast enough up to get `high`. */
export const leap = (high: number) => Math.sqrt(2 * G * high);
