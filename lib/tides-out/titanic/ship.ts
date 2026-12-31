import {
  STEP,
  stepDrive,
  type Drive,
  type DriveEvent,
  type DriveInput,
  type Stats,
  type Track,
} from "../drive";
import { clamp, turnTo } from "../math";
import type { Cruiser } from "../openplay";
import { HOLE_R } from "../seas";
import type { Pusher } from "../toybox";
import type { World } from "../world";
import { isYard, type Dock } from "./dock";

/**
 * Being the Titanic: eight cars long, on wheels, in no hurry to turn. Small
 * things are ploughed through; only the landmarks stop her.
 */
export const SHIP = {
  /** `Stats.size` at her proper size: a mystery box can still change it. */
  size: 2.6,
  top: 58,
  /** Radians a second, at the most. */
  turn: 1.05,
  half: 33,
  beam: 7.4,
  /** What is lower than this she goes straight over. */
  over: 8.6,
} as const;

export const shipStats = (own: Stats): Stats => ({
  ...own,
  size: SHIP.size,
  top: SHIP.top,
  turbo: 1.5,
  tank: 4,
  grip: 3.4,
  slip: 0.5,
  drag: 0.35,
  spring: 1.3,
  reach: 20,
  weight: 0.8,
});
/** Times as big as she was made. */
export const shipScale = (stats: Stats) =>
  (stats.size ?? SHIP.size) / SHIP.size;

/** The sea bed, for somebody that big: no bumps, no loops, no plug hole. */
export function shipTrack(w: World, dock: Dock): Track {
  let track = TRACKS.get(w);
  if (!track) TRACKS.set(w, (track = makeTrack(w, dock)));
  return track;
}
const TRACKS = new WeakMap<World, Track>();
function makeTrack(w: World, dock: Dock): Track {
  // Asked many times a step: each square's big things are looked up once.
  const big = new WeakMap<object, ReturnType<World["solidsNear"]>>();
  const rim = w.ground(HOLE_R + 14, 0);
  const at = (x: number, z: number) =>
    Math.hypot(x, z) < HOLE_R + 9 ? rim : w.ground(x, z);
  return {
    ground: (x, z) =>
      (2 * at(x, z) +
        at(x + 14, z) +
        at(x - 14, z) +
        at(x, z + 14) +
        at(x, z - 14)) /
      6,
    slope: w.slope,
    ice: w.ice,
    ramps: w.ramps,
    rampsNear: w.rampsNear,
    solidsNear(x, z) {
      const all = w.solidsNear(x, z);
      let some = big.get(all);
      if (!some) {
        some = all.filter((s) => s.h > SHIP.over && !isYard(dock, s.x, s.z));
        big.set(all, some);
      }
      return some;
    },
    pads: w.pads,
    spouts: w.spouts,
    tramps: w.tramps,
    maxUp: w.maxUp,
    hole: null,
    edge: w.edge,
  };
}

export function stepShip(
  track: Track,
  d: Drive,
  input: DriveInput,
  stats: Stats
): DriveEvent[] {
  const k = shipScale(stats);
  // Round she comes, in her own time.
  const by = SHIP.turn / 5;
  const yaw = d.isAir
    ? input.yaw
    : d.yaw + clamp(turnTo(d.yaw, input.yaw), -by, by);
  const events = stepDrive(d, { ...input, yaw }, stats, track);
  if (d.isAir) return events;
  // Dead against something: she sidles round it, as nobody can back her up.
  if (input.gas > 0 && Math.hypot(d.vx, d.vz) < 5) {
    let side = 1;
    for (const o of track.solidsNear(d.x, d.z)) {
      const dx = d.x - o.x;
      const dz = d.z - o.z;
      if (Math.hypot(dx, dz) > o.r + 12 * k) continue;
      side = -Math.sin(d.yaw) * dx + Math.cos(d.yaw) * dz < 0 ? -1 : 1;
      break;
    }
    d.x -= Math.sin(d.yaw) * side * 9 * STEP;
    d.z += Math.cos(d.yaw) * side * 9 * STEP;
  }
  // Her two ends mustn't go through anything either.
  for (const end of [1, -1]) {
    const c = Math.cos(d.yaw) * end;
    const s = Math.sin(d.yaw) * end;
    const far = (SHIP.half - 5) * k;
    const x = d.x + c * far;
    const z = d.z + s * far;
    for (const o of track.solidsNear(x, z)) {
      const dx = x - o.x;
      const dz = z - o.z;
      const off = Math.max(0.01, Math.hypot(dx, dz));
      const into = o.r + SHIP.beam * k - off;
      if (into <= 0) continue;
      const nx = dx / off;
      const nz = dz / off;
      d.x += nx * into * 0.5;
      d.z += nz * into * 0.5;
      const v = d.vx * nx + d.vz * nz;
      if (v < 0) {
        d.vx -= 1.3 * v * nx;
        d.vz -= 1.3 * v * nz;
        if (v < -14 && d.sinceBump > 0.7)
          events.push({ kind: "bump", x: o.x, z: o.z, hard: 0.7 });
        d.sinceBump = 0;
      }
      // Her nose swings off it.
      d.yaw += Math.sign(-s * nx + c * nz) * end * 1.2 * STEP;
      break;
    }
  }
  return events;
}

/** All along her: toys go flying. */
export function shipPushers(d: Drive, stats: Stats): Pusher[] {
  const k = shipScale(stats);
  const c = Math.cos(d.yaw);
  const s = Math.sin(d.yaw);
  return [30, 18, 6, -8, -22].map((u) => ({
    x: d.x + c * u * k,
    y: d.y,
    z: d.z + s * u * k,
    vx: d.vx * 1.15,
    vy: d.vy,
    vz: d.vz * 1.15,
    r: 8 * k,
    heavy: 3,
  }));
}

/** Anybody in the way goes for a little flight. True for each that did. */
export function tossCruisers(
  d: Drive,
  stats: Stats,
  cruisers: readonly Cruiser[],
  tossed: (x: number, z: number) => void
): void {
  const k = shipScale(stats);
  const c = Math.cos(d.yaw);
  const s = Math.sin(d.yaw);
  for (const { drive: q } of cruisers) {
    const dx = q.x - d.x;
    const dz = q.z - d.z;
    const u = clamp(dx * c + dz * s, -SHIP.half * k, SHIP.half * k);
    const nx = dx - c * u;
    const nz = dz - s * u;
    const off = Math.max(0.01, Math.hypot(nx, nz));
    const reach = SHIP.beam * k + 3.6;
    if (off > reach || q.y > d.y + 16 * k || q.isAir) continue;
    const side = Math.abs(nx * -s + nz * c) > 0.4 ? 1 : 0;
    q.x += (nx / off) * (reach - off) * side;
    q.z += (nz / off) * (reach - off) * side;
    const pace = Math.hypot(d.vx, d.vz);
    if (pace < 10) continue;
    q.vx = d.vx * 1.2 + (nx / off) * 24;
    q.vz = d.vz * 1.2 + (nz / off) * 24;
    q.vy = 30 + pace * 0.2;
    q.isAir = true;
    q.air = 0;
    q.turnV = 5;
    tossed(q.x, q.z);
  }
}
