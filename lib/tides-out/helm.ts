import {
  CAR_R,
  paceOf,
  roadAt,
  type Drive,
  type DriveInput,
  type Stats,
  type Track,
} from "./drive";
import { clamp, turnTo } from "./math";
import type { Ramp } from "./shapes";

/**
 * A light hand on the wheel for whoever is driving: round what she would run
 * into, and onto the ramp or into the loop she very nearly lined up with. It
 * turns the way the thumb points by a little; pointed hard at a wall, she
 * still hits it. Pure.
 */

/** Most it turns the way she is pointed (radians): round things, and onto
 *  things. */
const ROUND = 0.78;
const ONTO = 0.32;
/** Lower than this she hops over by herself (drive.ts). */
const LOW = 9;

/** Nothing big in the way for `look` that way. */
export function isClear(
  d: Drive,
  track: Track,
  yaw: number,
  look: number,
  room: number
): boolean {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  for (let far = 7; far <= look; far += 6) {
    const x = d.x + c * far;
    const z = d.z + s * far;
    for (const b of track.solidsNear(x, z))
      if (
        !b.loose &&
        b.foot + b.h > d.y + 1 &&
        Math.hypot(x - b.x, z - b.z) < b.r + room
      )
        return false;
    for (const r of track.rampsNear?.(x, z) ?? track.ramps) {
      if (r.high < LOW || r.base) continue;
      const cr = Math.cos(r.yaw);
      const sr = Math.sin(r.yaw);
      // From behind or from the side it is a wall.
      if (c * cr + s * sr > 0.45) continue;
      const u = (x - r.x) * cr + (z - r.z) * sr;
      const v = -(x - r.x) * sr + (z - r.z) * cr;
      if (Math.abs(u) < r.long / 2 + room && Math.abs(v) < r.wide / 2 + room)
        return false;
    }
  }
  return true;
}

/** The start of something to drive up or into, as she comes to it. */
function onto(
  d: Drive,
  yaw: number,
  foot: { x: number; z: number; yaw: number },
  half: number
): number | null {
  const off = turnTo(yaw, foot.yaw);
  if (Math.abs(off) > 0.5) return null;
  const c = Math.cos(foot.yaw);
  const s = Math.sin(foot.yaw);
  const far = (foot.x - d.x) * c + (foot.z - d.z) * s;
  if (far < 4 || far > 74) return null;
  const v = -(d.x - foot.x) * s + (d.z - foot.z) * c;
  // Where she would come to it, going on as she is.
  const at = v - Math.tan(off) * far;
  if (Math.abs(at) > half + 5) return null;
  const good = clamp(at, 3 - half, half - 3);
  if (good === at) return yaw;
  const way = foot.yaw + Math.atan2(good - v, far);
  return yaw + clamp(turnTo(yaw, way), -ONTO, ONTO);
}

/** On the way up something, or along the top of it: what stands under it is
 *  not in the way, and she stays on. Null: she isn't, or she means to leave. */
function upOn(
  d: Drive,
  yaw: number,
  r: Ramp & { foot: number }
): number | null {
  const c = Math.cos(r.yaw);
  const s = Math.sin(r.yaw);
  const u = (d.x - r.x) * c + (d.z - r.z) * s;
  const v = -(d.x - r.x) * s + (d.z - r.z) * c;
  if (Math.abs(u) > r.long / 2 || Math.abs(v) > r.wide / 2) return null;
  const off = turnTo(yaw, r.yaw);
  // A flat deck is driven both ways.
  if (Math.abs(off) > 0.5 && (r.high > 0 || Math.abs(off) < Math.PI - 0.5))
    return null;
  // Alongside, down on the sand, it is a wall like any other.
  const top = r.foot + (r.base ?? 0) + r.high * (u / r.long + 0.5);
  if (d.y < top - 3) return null;
  if (Math.abs(off) > 0.5) return yaw;
  const far = r.long / 2 - u;
  if (far < 4) return yaw;
  const at = v - Math.tan(off) * far;
  const good = clamp(at, 3 - r.wide / 2, r.wide / 2 - 3);
  if (good === at) return yaw;
  const way = r.yaw + Math.atan2(good - v, far);
  return yaw + clamp(turnTo(yaw, way), -ONTO, ONTO);
}

export function helm(
  d: Drive,
  track: Track,
  input: DriveInput,
  stats: Stats
): number {
  const { yaw } = input;
  const pace = paceOf(d);
  if (d.isAir || d.ride || d.downT >= 0 || input.gas < 0.3 || pace < 10)
    return yaw;
  // A hard turn is meant.
  if (Math.abs(turnTo(d.yaw, yaw)) > 1.2) return yaw;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  for (const r of track.rampsNear?.(d.x, d.z) ?? track.ramps) {
    const way = upOn(d, yaw, r);
    if (way !== null) return way;
  }
  for (const far of [16, 46])
    for (const r of track.rampsNear?.(d.x + c * far, d.z + s * far) ??
      track.ramps) {
      if (r.base) continue;
      const way = onto(
        d,
        yaw,
        {
          x: r.x - (Math.cos(r.yaw) * r.long) / 2,
          z: r.z - (Math.sin(r.yaw) * r.long) / 2,
          yaw: r.yaw,
        },
        r.wide / 2
      );
      if (way !== null) return way;
    }
  for (const r of track.rides ?? []) {
    if (Math.abs(r.mouth.y - d.y) > 14) continue;
    const way = onto(d, yaw, r.mouth, r.wide / 2);
    if (way !== null) return way;
  }

  const room = CAR_R * (stats.size ?? 1) + 1.4;
  const look = clamp(pace * 1.05, 24, 92);
  if (isClear(d, track, yaw, look, room)) return yaw;
  // The side she is turning to already, if there is one.
  const side = turnTo(yaw, d.yaw) >= 0 ? 1 : -1;
  for (let by = 0.1; by <= ROUND; by += 0.1)
    for (const k of [side, -side])
      if (isClear(d, track, yaw + k * by, look, room)) return yaw + k * by;
  // No way round it from here: at least not square into it.
  return yaw;
}

/** Wedged in somewhere: which way to jump out, and how far; null, nowhere. */
export function wayOut(
  d: Drive,
  track: Track,
  yaw: number,
  size: number
): { x: number; z: number } | null {
  const room = CAR_R * size + 1;
  const isFree = (x: number, z: number) =>
    track
      .solidsNear(x, z)
      .every((b) => Math.hypot(x - b.x, z - b.z) > b.r + room) &&
    !roadAt(track, x, z, d.y).wall &&
    Math.abs(track.ground(x, z) - d.y) < 12 &&
    !track.edge(x, z);
  for (const far of [16, 26, 38])
    for (let i = 0; i < 16; i += 1) {
      const a = yaw + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.39;
      const x = d.x + Math.cos(a) * far;
      const z = d.z + Math.sin(a) * far;
      const hx = d.x + (Math.cos(a) * far) / 2;
      const hz = d.z + (Math.sin(a) * far) / 2;
      if (isFree(x, z) && isFree(hx, hz)) return { x, z };
    }
  return null;
}
