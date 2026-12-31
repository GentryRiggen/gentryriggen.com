import {
  CAR_R,
  paceOf,
  roadAt,
  STEP,
  type Drive,
  type DriveEvent,
  type Track,
} from "../drive";
import { clamp, turnTo } from "../math";
import type { WonkEvent, WonkId, WonkScene } from "./types";

/** What the ones that leave the ground have in common. */

/** On a loop, in a cannon, or down the plug hole: that goes on as it was. */
export const isBusy = (d: Drive) => d.ride !== null || d.downT >= 0;

/** The clocks `stepDrive` keeps, for whoever moves without it. */
export function tickDrive(d: Drive): void {
  const dt = STEP;
  d.t += dt;
  d.sinceBump += dt;
  d.sinceSpout += dt;
  d.sinceRide += dt;
  d.dizzy = Math.max(0, d.dizzy - dt);
  d.push = Math.max(0, d.push - dt);
  d.tank = 1;
  d.slide = 0;
  d.depth = 0;
}

/** The highest thing at a place: sand, a ramp or a rock. */
export function topAt(track: Track, x: number, z: number, wide = 2): number {
  let { y } = roadAt(track, x, z, 1e6);
  for (const s of track.solidsNear(x, z))
    if (Math.hypot(x - s.x, z - s.z) < s.r + wide)
      y = Math.max(y, s.foot + s.h);
  return y;
}

/** Turns her towards the thumb, at most so quick. */
export function turnBy(d: Drive, yaw: number, most: number): number {
  const by = clamp(turnTo(d.yaw, yaw) * 5, -most, most);
  d.yaw += by * STEP;
  return by;
}

/** Moves her along, and keeps her in. */
export function slideOn(d: Drive, track: Track): boolean {
  d.x += d.vx * STEP;
  d.z += d.vz * STEP;
  const inside = track.edge(d.x, d.z);
  if (!inside) return false;
  const nx = inside.x - d.x;
  const nz = inside.z - d.z;
  const l = Math.max(0.001, Math.hypot(nx, nz));
  const into = (d.vx * nx + d.vz * nz) / l;
  d.x = inside.x;
  d.z = inside.z;
  if (into >= 0) return false;
  d.vx -= (1.6 * into * nx) / l;
  d.vz -= (1.6 * into * nz) / l;
  return true;
}

/** Off the side of a rock she bounces. */
export function offRocks(
  d: Drive,
  track: Track,
  size: number,
  /** This far under its top, she makes it over. */
  spare: number
): DriveEvent[] {
  const events: DriveEvent[] = [];
  const r = CAR_R * 0.75 * size;
  for (const s of track.solidsNear(d.x, d.z)) {
    const dx = d.x - s.x;
    const dz = d.z - s.z;
    const far = Math.max(0.01, Math.hypot(dx, dz));
    if (far > s.r + r || d.y > s.foot + s.h - spare) continue;
    const nx = dx / far;
    const nz = dz / far;
    d.x = s.x + nx * (s.r + r);
    d.z = s.z + nz * (s.r + r);
    const into = d.vx * nx + d.vz * nz;
    if (into >= 0) continue;
    d.vx -= 1.7 * into * nx;
    d.vz -= 1.7 * into * nz;
    if (d.sinceBump > 0.5 && into < -11)
      events.push({
        kind: "bump",
        x: s.x + nx * s.r,
        z: s.z + nz * s.r,
        hard: Math.min(1, -into / 70),
      });
    d.sinceBump = 0;
  }
  return events;
}

/** The spout she is over, if it can blow her about just now. */
export function spoutAt(d: Drive, track: Track, high: number) {
  if (d.sinceSpout < 1.4) return null;
  const s = track.spouts.find(
    (q) =>
      Math.hypot(d.x - q.x, d.z - q.z) < q.r + 2 &&
      d.y < track.ground(q.x, q.z) + high
  );
  if (s) d.sinceSpout = 0;
  return s ?? null;
}

export const say =
  (id: WonkId, d: Drive) =>
  (what: string, hard = 0.5): WonkEvent => ({
    kind: "wonk",
    id,
    what,
    x: d.x,
    y: d.y,
    z: d.z,
    hard,
  });

/** Let go of in the air, the right way up: she drops, and drives on. */
export function letFall({ d }: WonkScene): void {
  if (isBusy(d)) return;
  const pace = paceOf(d);
  const k = pace > 60 ? 60 / pace : 1;
  d.vx *= k;
  d.vz *= k;
  d.vy = clamp(d.vy, -20, 14);
  d.isAir = true;
  d.isTurbo = false;
  d.air = 0;
  d.turn = d.turnV = 0;
  d.bounces = 0;
}
