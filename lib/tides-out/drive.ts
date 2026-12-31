import { clamp, ease, lerp, smooth, turnTo, TURN } from "./math";
import type { PropId } from "./landmarks";
import { frameAt, isEntering, type Ride } from "./rides";
import type { Ramp, Solid } from "./shapes";

/**
 * How the buggy drives: Shipwreck's (lib/shipwreck/unplug/drive.ts), which the
 * boys love, with slopes, slippery ground, water, a turbo tank and tricks.
 * Pure, and always stepped by `STEP`.
 */
export const STEP = 1 / 60;
export const G = 52;
/** How near her middle a solid thing can come. */
export const CAR_R = 3.4;
/** Deeper than this and she floats. */
export const FLOAT_DEPTH = 3.4;

/** What the garage makes of her. */
export interface Stats {
  top: number;
  /** Times `top`, on turbo. */
  turbo: number;
  /** Seconds a full tank lasts. */
  tank: number;
  grip: number;
  /** How much of a slip slippery ground is, 1 all of it. */
  slip: number;
  /** Uphill, how much she minds. */
  drag: number;
  /** Off a ramp, times as high. */
  spring: number;
  /** How far gold comes to her from. */
  reach: number;
  /** How quick she answers the wheel: 1 is darting about. */
  steer?: number;
  /** Times as big as the buggy. */
  size?: number;
  /** Times as heavy as she should be: 0.4 is the Moon. */
  weight?: number;
  /** Goes straight through whatever is loose, instead of into it. */
  isSmasher?: boolean;
}

export interface Pad {
  x: number;
  z: number;
  yaw: number;
}
export const PAD = { long: 12, wide: 10 } as const;
export interface Spout {
  x: number;
  z: number;
  r: number;
  /** How hard it blows. */
  up: number;
}

/** Something round that throws whatever lands on it back up. */
export interface Tramp {
  x: number;
  z: number;
  /** Its bed, over the ground. */
  high: number;
  r: number;
}

/** What she drives on. */
export interface Track {
  /** The sand, and no ramps. */
  ground(x: number, z: number): number;
  slope(x: number, z: number, cx: number, cz: number): number;
  /** 0 good ground, 1 ice. */
  ice(x: number, z: number): number;
  ramps: readonly (Ramp & { foot: number })[];
  /** The ramps about there, where there are too many to ask each. */
  rampsNear?(x: number, z: number): readonly (Ramp & { foot: number })[];
  solidsNear(x: number, z: number): readonly (Solid & { foot: number })[];
  /** Something loose goes to bits, and is gone for a while. */
  smash?(s: Solid & { foot: number }): void;
  pads: readonly Pad[];
  spouts: readonly Spout[];
  /** Only in the open sea. */
  rides?: readonly Ride[];
  tramps?: readonly Tramp[];
  /** How fast up the end of a ramp can throw her. */
  maxUp?: number;
  /** The plug hole, in the seas that have one. */
  hole: { x: number; z: number; r: number } | null;
  /** Keeps her in: pushes a place back inside, or returns null. */
  edge(x: number, z: number): { x: number; z: number } | null;
}

export type TrickKind = "flip" | "backflip" | "roll";

export interface Drive {
  x: number;
  y: number;
  z: number;
  /** Which way she points; `vx`, `vz`: which way she goes. */
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  isAir: boolean;
  /** Seconds in the air. */
  air: number;
  /** A trick: how far round (radians), how fast, and which kind. */
  turn: number;
  turnV: number;
  trick: TrickKind;
  /** 0 to 1. */
  tank: number;
  isTurbo: boolean;
  /** Seconds of push left from a boost pad. */
  push: number;
  /** Down the plug hole for this long, or -1. */
  downT: number;
  /** Tricks linked without a bad landing, and the time left to link. */
  chain: number;
  chainT: number;
  sinceBump: number;
  sinceSpout: number;
  /** Still dizzy from a bad landing. */
  dizzy: number;
  /** Sideways, how fast: the tyres sing. */
  slide: number;
  /** Seconds of good sliding saved up for the way out of the bend. */
  drift: number;
  /** Things smashed in a row, and the time left for the next. */
  smashed: number;
  smashT: number;
  /** Water over the ground here. */
  depth: number;
  /** On a loop, a slide or in a cannon: which, how far along, how fast. */
  ride: { i: number; s: number; v: number } | null;
  sinceRide: number;
  /** Bounces in a row on a trampoline. */
  bounces: number;
  t: number;
}

export type DriveEvent =
  | { kind: "jump" }
  | { kind: "land"; hard: number; air: number }
  /** Tricks landed: how many turns, what they were, what they are worth. */
  | {
      kind: "trick";
      trick: TrickKind;
      turns: number;
      points: number;
      chain: number;
    }
  | { kind: "botch" }
  | { kind: "bump"; x: number; z: number; hard: number }
  /** Through something loose; `n` in a row. `vx`, `vz`: how she went. */
  | {
      kind: "crash";
      what: PropId;
      n: number;
      x: number;
      y: number;
      z: number;
      r: number;
      vx: number;
      vz: number;
    }
  /** Out of a slide with a push: 1 to 3, how long it was. */
  | { kind: "zoom"; n: number }
  | { kind: "pad" }
  | { kind: "spout"; x: number; z: number }
  | { kind: "hole" }
  | { kind: "spat" }
  | { kind: "float" }
  | { kind: "ride"; i: number }
  | { kind: "off"; i: number }
  | { kind: "boing"; n: number };

export interface DriveInput {
  /** The way to go (radians), and how much gas: 0 to 1. */
  yaw: number;
  gas: number;
  isTurbo: boolean;
}

export function newDrive(x: number, y: number, z: number, yaw: number): Drive {
  return {
    x,
    y,
    z,
    yaw,
    vx: 0,
    vy: 0,
    vz: 0,
    isAir: false,
    air: 0,
    turn: 0,
    turnV: 0,
    trick: "flip",
    tank: 1,
    isTurbo: false,
    push: 0,
    downT: -1,
    chain: 0,
    chainT: 0,
    sinceBump: 9,
    sinceSpout: 9,
    dizzy: 0,
    slide: 0,
    drift: 0,
    smashed: 0,
    smashT: 0,
    depth: 0,
    ride: null,
    sinceRide: 9,
    bounces: 0,
    t: 0,
  };
}

export const paceOf = (d: Drive) => Math.hypot(d.vx, d.vz);

/** How high a ramp is `k` of the way up it (0 to 1), as it is drawn. */
export const rampRise = (high: number, k: number) =>
  high * (0.55 * k * k + 0.45 * k);

/** The ramp's top at a place, or null off it. */
function rampTop(
  r: Ramp & { foot: number },
  x: number,
  z: number
): number | null {
  const c = Math.cos(r.yaw);
  const s = Math.sin(r.yaw);
  const u = (x - r.x) * c + (z - r.z) * s;
  const w = -(x - r.x) * s + (z - r.z) * c;
  if (Math.abs(w) > r.wide / 2 || Math.abs(u) > r.long / 2) return null;
  return r.foot + (r.base ?? 0) + rampRise(r.high, u / r.long + 0.5);
}

/** Room to drive under something. */
const HEADROOM = 9;
/** A step no higher than this she hops up. */
const LEAP = 9;

/** The ground, or a ramp on it, for wheels at `y`; `wall`: too tall a step. */
export function roadAt(
  track: Track,
  x: number,
  z: number,
  y: number
): {
  y: number;
  wall: boolean;
  isRamp: boolean;
  /** How far up the top of that wall is. */
  over: number;
} {
  const floor = track.ground(x, z);
  let over = 0;
  let top = floor;
  let wall = false;
  let isRamp = false;
  for (const r of track.rampsNear?.(x, z) ?? track.ramps) {
    if (Math.abs(x - r.x) > r.long || Math.abs(z - r.z) > r.long) continue;
    const at = rampTop(r, x, z);
    if (at === null || at <= top) continue;
    if (at - y > 3.2) {
      if (at - floor < HEADROOM) {
        wall = true;
        over = Math.max(over, at - y);
      }
      continue;
    }
    top = at;
    isRamp = true;
  }
  return { y: top, wall, isRamp, over };
}

/** Slid this long (s), the push out of the bend is worth 1, 2 or 3. */
export const DRIFTS = [0.4, 0.9, 1.6] as const;
export const driftOf = (d: Drive) => DRIFTS.filter((s) => d.drift >= s).length;
/** Sliding, as opposed to only turning. */
const SLIDING = 9;
const SMASH_S = 3;

export const CHAIN_S = 4.5;
export const CHAIN_TOP = 5;
export const DOWN_S = 1.5;
const TRICK_V = 7.6;

/** One trick's points: more turns in one jump are worth much more. */
const trickPoints = (kind: TrickKind, turns: number, air: number) =>
  Math.round(
    ((kind === "flip" ? 100 : 130) * turns * (0.7 + 0.3 * turns) +
      Math.min(3, air) * 30) /
      10
  ) * 10;

export function stepDrive(
  d: Drive,
  input: DriveInput,
  stats: Stats,
  track: Track,
  /** The sea's top. */
  level = -1e3
): DriveEvent[] {
  const dt = STEP;
  const events: DriveEvent[] = [];
  d.t += dt;
  d.sinceBump += dt;
  d.sinceSpout += dt;
  d.dizzy = Math.max(0, d.dizzy - dt);
  d.push = Math.max(0, d.push - dt);
  d.smashT = Math.max(0, d.smashT - dt);
  if (d.smashT <= 0) d.smashed = 0;
  if (d.chainT > 0 && !d.isAir) {
    d.chainT -= dt;
    if (d.chainT <= 0) d.chain = 0;
  }

  if (d.downT >= 0 && track.hole) {
    // Down the plug hole, and back up it.
    d.downT += dt;
    d.vy -= G * dt;
    d.y += d.vy * dt;
    d.x += (track.hole.x - d.x) * dt * 4;
    d.z += (track.hole.z - d.z) * dt * 4;
    if (d.downT < DOWN_S) return events;
    d.downT = -1;
    d.x = track.hole.x;
    d.z = track.hole.z;
    d.y = track.ground(d.x + track.hole.r + 6, d.z) + 3;
    d.vy = 74;
    d.vx = Math.cos(d.yaw) * 19;
    d.vz = Math.sin(d.yaw) * 19;
    d.isAir = true;
    d.air = 0;
    d.turn = 0;
    d.turnV = 0;
    d.sinceSpout = 0;
    events.push({ kind: "spat" });
    return events;
  }

  if (d.ride && track.rides) {
    stepRide(d, input, track.rides, events);
    return events;
  }
  d.sinceRide += dt;
  const g = G * (stats.weight ?? 1);
  const carR = CAR_R * (stats.size ?? 1);
  let speed = paceOf(d);
  const gas = d.dizzy > 0 ? Math.min(0.3, input.gas) : input.gas;
  const wantsTurbo = input.isTurbo && d.dizzy <= 0;
  d.isTurbo = !d.isAir && wantsTurbo && d.tank > 0;
  if (d.isTurbo) d.tank = Math.max(0, d.tank - dt / stats.tank);
  else if (!wantsTurbo || d.isAir) d.tank = Math.min(1, d.tank + dt / 8);

  // Steering: quicker with some speed on, slow in the air.
  if (input.gas > 0.05) {
    const quick = stats.steer ?? 1;
    const most = (d.isAir ? 1.3 : 1.5 + 1.8 * Math.min(1, speed / 24)) * quick;
    d.yaw += clamp(turnTo(d.yaw, input.yaw) * 5 * quick, -most, most) * dt;
  }
  const cos = Math.cos(d.yaw);
  const sin = Math.sin(d.yaw);

  if (!d.isAir) {
    const ice = track.ice(d.x, d.z) * stats.slip;
    const wet = clamp(d.depth, 0, 4);
    const isPushed = d.isTurbo || d.push > 0;
    const top = stats.top * (isPushed ? stats.turbo : 1) * (1 - 0.16 * wet);
    let cx = speed > 0.5 ? d.vx / speed : cos;
    let cz = speed > 0.5 ? d.vz / speed : sin;
    // Thrown back off a rock, the wheels first have to stop her.
    const isBack = cx * cos + cz * sin < -0.1;
    // A sharp turn takes the speed off by itself: flat out, she would go
    // round and round what she is pointed at.
    const off =
      gas > 0.05
        ? Math.max(
            Math.abs(turnTo(d.yaw, input.yaw)),
            // Sliding past it counts as well.
            0.8 * Math.abs(turnTo(Math.atan2(cz, cx), input.yaw))
          )
        : 0;
    const tight = 1 - 0.75 * smooth(0.7, 1.5, off);
    const want = isBack ? 0 : (isPushed ? top : top * gas) * tight;
    const quick = isBack
      ? 6
      : want > speed
        ? isPushed
          ? 2.6
          : 1.9
        : tight < 0.9
          ? 3.4
          : 1.5;
    let v = speed + (want - speed) * ease(quick * (1 - 0.55 * ice), dt);
    if (isBack && v < 8 && gas > 0.05) {
      cx = cos;
      cz = sin;
    }
    v -= track.slope(d.x, d.z, cx, cz) * G * 0.42 * stats.drag * dt;
    v = Math.max(0, v);
    // The wheels slide: she goes where she was going, for a bit.
    const grip = ease(stats.grip * (1 - 0.82 * ice), dt);
    let nx = cx + (cos - cx) * grip;
    let nz = cz + (sin - cz) * grip;
    const l = Math.max(0.2, Math.hypot(nx, nz));
    nx /= l;
    nz /= l;
    d.vx = nx * v;
    d.vz = nz * v;
    d.slide = Math.abs(-d.vx * sin + d.vz * cos);
    // A good long slide fills the tank.
    if (d.slide > 13) d.tank = Math.min(1, d.tank + dt * 0.22);
    drift(d, v, stats, events);
  } else d.slide = 0; // What she has saved up waits for the landing.

  const x0 = d.x;
  const z0 = d.z;
  d.x += d.vx * dt;
  d.z += d.vz * dt;

  const bump = (nx: number, nz: number, x: number, z: number) => {
    const into = d.vx * nx + d.vz * nz;
    if (into >= 0) return;
    const pace = paceOf(d);
    // Along it, or into it: only what she drove straight at throws her back.
    const square = smooth(0.55, 0.95, -into / Math.max(1, pace));
    d.vx -= (1 + 0.35 * square) * into * nx;
    d.vz -= (1 + 0.35 * square) * into * nz;
    const left = paceOf(d);
    if (left > 1 && pace > 8) {
      // Round it she slides, and hardly slower for it.
      const keep = lerp(0.94 * pace, left, square) / left;
      d.vx *= keep;
      d.vz *= keep;
    }
    if (!d.isAir && gas > 0.05) {
      // The nose comes round, on the side the thumb would rather have.
      const side = Math.cos(input.yaw) * -nz + Math.sin(input.yaw) * nx;
      const along = Math.sign(
        Math.abs(side) > 0.08 ? side : -d.vx * nz + d.vz * nx || 1
      );
      const way = Math.atan2(nx * along, -nz * along);
      d.yaw += clamp(turnTo(d.yaw, way), -1, 1) * 0.3;
    }
    if (d.sinceBump > 0.5 && into < -16)
      events.push({ kind: "bump", x, z, hard: Math.min(1, -into / 70) });
    d.sinceBump = 0;
  };
  for (const s of track.solidsNear(d.x, d.z)) {
    const dx = d.x - s.x;
    const dz = d.z - s.z;
    const far = Math.max(0.01, Math.hypot(dx, dz));
    if (far > s.r + carR || d.y > s.foot + s.h) continue;
    const nx = dx / far;
    const nz = dz / far;
    if (s.loose && stats.isSmasher && track.smash) {
      track.smash(s);
      // The big ones are felt; on turbo, nothing is.
      const keep = d.isTurbo || d.push > 0 ? 1 : 1 - 0.028 * Math.min(6, s.r);
      d.smashed = d.smashT > 0 ? d.smashed + 1 : 1;
      d.smashT = SMASH_S;
      d.tank = Math.min(1, d.tank + 0.05);
      events.push({
        kind: "crash",
        what: s.loose.id,
        n: d.smashed,
        x: s.x,
        y: s.foot,
        z: s.z,
        r: s.r,
        vx: d.vx,
        vz: d.vz,
      });
      d.vx *= keep;
      d.vz *= keep;
      continue;
    }
    d.x = s.x + nx * (s.r + carR);
    d.z = s.z + nz * (s.r + carR);
    bump(nx, nz, s.x + nx * s.r, s.z + nz * s.r);
  }
  const inside = track.edge(d.x, d.z);
  if (inside) {
    const nx = inside.x - d.x;
    const nz = inside.z - d.z;
    const l = Math.max(0.001, Math.hypot(nx, nz));
    d.x = inside.x;
    d.z = inside.z;
    bump(nx / l, nz / l, d.x, d.z);
  }

  const { hole } = track;
  const isOverHole =
    hole !== null && Math.hypot(d.x - hole.x, d.z - hole.z) < hole.r - 1.5;
  if (isOverHole && d.y < track.ground(hole.x + hole.r + 6, hole.z) + 1.5) {
    d.downT = 0;
    d.vy = Math.min(d.vy, -8);
    d.isAir = true;
    d.turn = 0;
    d.turnV = 0;
    events.push({ kind: "hole" });
    return events;
  }

  let road = isOverHole
    ? { y: -1e3, wall: false, isRamp: false, over: 0 }
    : roadAt(track, d.x, d.z, d.y);
  if (road.wall && stats.isSmasher && paceOf(d) > 14 && road.over < LEAP) {
    // The back of a little ramp: up and over it, and on she goes.
    d.x = x0;
    d.z = z0;
    if (!d.isAir || d.vy < 0) {
      d.vy = Math.sqrt(2 * g * (road.over + 1.5));
      d.air = d.isAir ? d.air : 0;
      d.isAir = true;
      events.push({ kind: "jump" });
    }
    road = { ...roadAt(track, x0, z0, d.y), wall: false };
  }
  if (road.wall) {
    // The tall end of a ramp is a wall.
    d.x = x0;
    d.z = z0;
    speed = Math.max(0.01, paceOf(d));
    road = roadAt(track, x0, z0, d.y);
    if (speed > 26 && d.sinceBump > 0.5)
      bump(-d.vx / speed, -d.vz / speed, d.x, d.z);
    else {
      // Nose to it, she slides along until she is round it.
      const way = Math.atan2(d.vz, d.vx);
      for (const by of [0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2]) {
        const go = Math.max(9, speed * Math.cos(by));
        const c = Math.cos(way + by) * go;
        const s = Math.sin(way + by) * go;
        const next = roadAt(track, x0 + c * dt, z0 + s * dt, d.y);
        if (next.wall) continue;
        d.x = x0 + c * dt;
        d.z = z0 + s * dt;
        road = next;
        break;
      }
      d.vx *= 0.9;
      d.vz *= 0.9;
    }
  }

  if (!d.isAir) {
    for (const p of track.pads) {
      const c = Math.cos(p.yaw);
      const s = Math.sin(p.yaw);
      const u = (d.x - p.x) * c + (d.z - p.z) * s;
      const w = -(d.x - p.x) * s + (d.z - p.z) * c;
      if (Math.abs(u) > PAD.long / 2 || Math.abs(w) > PAD.wide / 2 + 1)
        continue;
      if (d.push <= 0) events.push({ kind: "pad" });
      d.push = 0.9;
      const fast = Math.max(paceOf(d), stats.top * 1.2);
      d.vx = c * fast;
      d.vz = s * fast;
      d.yaw += turnTo(d.yaw, p.yaw) * 0.5;
    }
  }
  if (track.rides && d.sinceRide > 0.8)
    for (let i = 0; i < track.rides.length; i += 1) {
      const r = track.rides[i];
      if (!isEntering(r, d)) continue;
      d.ride = { i, s: 0, v: Math.max(r.pace * 0.7, paceOf(d)) };
      d.isAir = false;
      d.turn = d.turnV = 0;
      d.isTurbo = false;
      events.push({ kind: "ride", i });
      return events;
    }
  for (const p of track.tramps ?? []) {
    if (Math.hypot(d.x - p.x, d.z - p.z) > p.r || d.vy > 4) continue;
    if (d.y > track.ground(p.x, p.z) + p.high + 0.6) continue;
    // Higher every time, and in a little to the middle.
    d.bounces = Math.min(7, d.bounces + 1);
    d.y = track.ground(p.x, p.z) + p.high;
    d.vy = 42 + 6.5 * d.bounces;
    d.vx = d.vx * 0.45 + (p.x - d.x) * 0.5;
    d.vz = d.vz * 0.45 + (p.z - d.z) * 0.5;
    settleTrick(d, events);
    d.isAir = true;
    d.air = 0;
    events.push({ kind: "boing", n: d.bounces });
  }
  if (d.sinceSpout > 1.4)
    for (const s of track.spouts) {
      if (Math.hypot(d.x - s.x, d.z - s.z) > s.r) continue;
      if (d.y > track.ground(s.x, s.z) + 7) continue;
      d.sinceSpout = 0;
      d.isAir = true;
      d.air = 0;
      d.vy = s.up * (0.94 + 0.06 * stats.spring);
      // Up more than along, but never quite standing still.
      d.vx = d.vx * 0.75 + cos * 6;
      d.vz = d.vz * 0.75 + sin * 6;
      events.push({ kind: "spout", x: s.x, z: s.z });
    }

  if (d.isAir) {
    d.air += dt;
    d.vy -= g * dt;
    d.y += d.vy * dt;
    stepTrick(d, input, wantsTurbo, road.y, dt, g);
    if (d.y <= road.y) land(d, road.y, events);
  } else {
    const next = d.y + (d.vy - g * dt) * dt;
    if (d.vy <= 5 && road.y < d.y - 1.6) {
      // Over an edge.
      d.isAir = true;
      d.air = 0;
      d.vy = 0;
    } else if (next > road.y + 0.12 && d.vy > 5) {
      d.isAir = true;
      d.air = 0;
      if (d.vy > 11) {
        d.vy *= stats.spring;
        events.push({ kind: "jump" });
      }
      d.y = Math.max(road.y, d.y + d.vy * dt);
    } else {
      d.vy = clamp((road.y - d.y) / dt, -40, track.maxUp ?? 33);
      d.y = road.y;
    }
  }

  d.depth = Math.max(0, level - d.y);
  if (d.depth > FLOAT_DEPTH && !d.isAir) events.push({ kind: "float" });
  return events;
}

/** A good slide is saved up, and let go as a push when she straightens out. */
function drift(
  d: Drive,
  pace: number,
  stats: Stats,
  events: DriveEvent[]
): void {
  if (d.slide > SLIDING && pace > 20) {
    d.drift += STEP;
    return;
  }
  // Not straight still? It keeps, for a moment.
  if (d.drift === 0 || (d.slide > 5 && pace > 16)) return;
  const n = driftOf(d);
  d.drift = 0;
  if (n === 0 || !stats.isSmasher) return;
  d.push = Math.max(d.push, 0.35 + 0.35 * n);
  events.push({ kind: "zoom", n });
}

/** Turbo held in the air turns her over; let go, and she comes upright. */
function stepTrick(
  d: Drive,
  input: DriveInput,
  isHeld: boolean,
  floor: number,
  dt: number,
  g: number
): void {
  const high = Math.max(0, d.y - floor);
  const left = (d.vy + Math.sqrt(Math.max(0, d.vy * d.vy + 2 * g * high))) / g;
  if (isHeld && d.air > 0.08 && left > 0.4) {
    if (d.turn === 0 && Math.abs(d.turnV) < 0.1) {
      // Which trick: the way the thumb points when it starts.
      const e = input.gas > 0.3 ? turnTo(d.yaw, input.yaw) : 0;
      d.trick =
        Math.abs(e) > 2.1 ? "backflip" : Math.abs(e) > 0.75 ? "roll" : "flip";
      d.turnV =
        d.trick === "backflip" || (d.trick === "roll" && e < 0) ? -3 : 3;
    }
    const way = Math.sign(d.turnV) || 1;
    d.turnV += (way * TRICK_V - d.turnV) * ease(9, dt);
  } else if (d.turn !== 0 || d.turnV !== 0) {
    const to = Math.round((d.turn + d.turnV * 0.16) / TURN) * TURN;
    const want = clamp((to - d.turn) * 9, -TRICK_V * 1.15, TRICK_V * 1.15);
    d.turnV += (want - d.turnV) * ease(16, dt);
  }
  d.turn += d.turnV * dt;
}

/** Along a ride she goes, faster downhill, and is let go at the end of it. */
function stepRide(
  d: Drive,
  input: DriveInput,
  rides: readonly Ride[],
  events: DriveEvent[]
): void {
  const at = d.ride!;
  const r = rides[at.i];
  const dt = STEP;
  let f = frameAt(r.path, at.s);
  const want = Math.max(r.pace, at.v) + (input.isTurbo ? 14 : 0);
  at.v += (Math.min(want, 105) - at.v) * ease(input.isTurbo ? 1.4 : 0.8, dt);
  at.v = clamp(at.v - f.wy * G * 0.4 * dt, r.pace * 0.62, 118);
  if (r.shot && at.s > r.path.long * 0.4) at.v = r.shot;
  // She sits in a cannon for a moment: that is half the fun.
  else if (r.shot) at.v = 12;
  at.s += at.v * dt;
  f = frameAt(r.path, at.s);
  d.x = f.x;
  d.y = f.y;
  d.z = f.z;
  d.yaw = f.yaw;
  d.vx = f.wx * at.v;
  d.vy = f.wy * at.v;
  d.vz = f.wz * at.v;
  d.slide = 0;
  d.air = 0;
  d.tank = Math.min(1, d.tank + dt / 3);
  if (at.s < r.path.long) return;
  d.ride = null;
  d.sinceRide = 0;
  d.isAir = true;
  d.sinceSpout = 0;
  events.push({ kind: "off", i: at.i });
}

/** Near enough upright counts as upright. */
const UPRIGHT = 1.25;

/** Turns made between two bounces count, however she comes down. */
function settleTrick(d: Drive, events: DriveEvent[]): void {
  const turns = Math.round(Math.abs(d.turn) / TURN);
  d.turn = 0;
  d.turnV = 0;
  if (turns > 0) countTrick(d, turns, events);
}
function countTrick(d: Drive, turns: number, events: DriveEvent[]): void {
  d.chain = Math.min(CHAIN_TOP, d.chain + 1);
  d.chainT = CHAIN_S;
  d.tank = Math.min(1, d.tank + 0.35 * turns);
  // A clean landing drives off quicker than it came.
  d.push = Math.max(d.push, 0.45);
  events.push({
    kind: "trick",
    trick: d.trick,
    turns,
    points: trickPoints(d.trick, turns, d.air) * d.chain,
    chain: d.chain,
  });
}

function land(d: Drive, floor: number, events: DriveEvent[]): void {
  d.y = floor;
  const fell = -d.vy;
  const { air } = d;
  d.isAir = false;
  d.vy = 0;
  const turns = Math.round(Math.abs(d.turn) / TURN);
  const off = Math.abs(Math.abs(d.turn) - turns * TURN);
  d.turn = 0;
  d.turnV = 0;
  events.push({ kind: "land", hard: clamp(fell / 60, 0, 1), air });
  if (off > UPRIGHT) {
    d.dizzy = 0.9;
    d.vx *= 0.35;
    d.vz *= 0.35;
    d.chain = 0;
    d.chainT = 0;
    d.vy = 15;
    d.isAir = true;
    d.air = 0;
    events.push({ kind: "botch" });
    return;
  }
  d.bounces = 0;
  if (turns > 0) countTrick(d, turns, events);
  // A bounce, if it was a long way down.
  if (fell > 36) {
    d.vy = 0.2 * fell;
    d.isAir = true;
    d.air = 0;
  }
}
