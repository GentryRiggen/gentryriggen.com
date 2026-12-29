import { dice, type SeabedVisit } from "./finds";
import { FLOOR_Y, HOLE_R } from "./run";

/**
 * The beach buggy (1.98): a drive over the bottom of the sea. Pure: the scene
 * hands in the ground's height and what is solid. `yaw` is round from +x to
 * +z, as the sea bed's angles are.
 */
export interface Ramp {
  x: number;
  z: number;
  yaw: number;
}
export const RAMP = { long: 22, wide: 13, high: 7.5 } as const;

export interface Pearl {
  x: number;
  z: number;
  /** Over the ground there, for the ones to jump for. */
  up: number;
}

export interface DriveMap {
  ramps: Ramp[];
  pearls: Pearl[];
}

export const PEARLS = 30;
const TURN = Math.PI * 2;
const around = (a: number) => {
  const d = ((a % TURN) + TURN) % TURN;
  return d > Math.PI ? d - TURN : d;
};

/** Where the ramps and the pearls are: clear of the finds and the rocks, new
 *  each visit. */
export function driveMap(
  visit: SeabedVisit,
  rocks: readonly Solid[] = []
): DriveMap {
  const roll = dice((visit.things[0].angle / 7 + 0.37) % 1);
  const taken = [...visit.things, ...visit.escapes].map((t) => ({
    x: Math.cos(t.angle) * t.r,
    z: Math.sin(t.angle) * t.r,
    d: t.r > 80 ? 30 : 17,
  }));
  const isBare = (x: number, z: number, d: number) =>
    rocks.every((r) => Math.hypot(x - r.x, z - r.z) > r.r + d);
  const isFree = (x: number, z: number, d: number) =>
    isBare(x, z, 3) &&
    Math.hypot(x, z) > HOLE_R + 14 &&
    taken.every((t) => Math.hypot(x - t.x, z - t.z) > t.d + d);
  const spot = (from: number, to: number, d: number) => {
    let x = 0;
    let z = 0;
    for (let i = 0; i < 80; i += 1) {
      const a = roll() * TURN;
      const r = from + (to - from) * roll();
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      if (isFree(x, z, d)) break;
    }
    return { x, z };
  };
  const ramps: Ramp[] = [];
  const pearls: Pearl[] = [];
  for (let i = 0; i < 4; i += 1) {
    let at = spot(62, 128, 24);
    let yaw = 0;
    // Room to get up speed, and to come down again.
    for (let k = 0; k < 60; k += 1) {
      // Over the hole, or along the plain, never up a mountain.
      yaw =
        Math.atan2(-at.z, -at.x) +
        (i === 0 ? 0 : (roll() < 0.5 ? -1 : 1) * (0.7 + 0.7 * roll()));
      const isClear = [-44, -32, -20, -8, 8].every((far) =>
        isBare(at.x + Math.cos(yaw) * far, at.z + Math.sin(yaw) * far, 9)
      );
      if (isClear) break;
      at = spot(62, 128, 24);
    }
    ramps.push({ ...at, yaw });
    taken.push({ ...at, d: 22 });
    for (let k = 0; k < 3; k += 1) {
      const far = 17 + k * 9;
      pearls.push({
        x: at.x + Math.cos(yaw) * far,
        z: at.z + Math.sin(yaw) * far,
        up: 12.5 - k * 1.2,
      });
    }
  }
  while (pearls.length < PEARLS) {
    const at = spot(40, 165, 8);
    const a = roll() * TURN;
    for (let k = 0; k < 3; k += 1) {
      const x = at.x + Math.cos(a) * 10 * k;
      const z = at.z + Math.sin(a) * 10 * k;
      pearls.push({ x, z, up: 2.6 });
    }
  }
  return { ramps, pearls };
}

/** How far a place is up a ramp, 0 off it. */
export function rampAt(ramps: readonly Ramp[], x: number, z: number): number {
  for (const r of ramps) {
    const c = Math.cos(r.yaw);
    const s = Math.sin(r.yaw);
    const u = (x - r.x) * c + (z - r.z) * s;
    const w = -(x - r.x) * s + (z - r.z) * c;
    if (Math.abs(w) > RAMP.wide / 2 || Math.abs(u) > RAMP.long / 2) continue;
    const k = u / RAMP.long + 0.5;
    return RAMP.high * k * k * 0.55 + RAMP.high * k * 0.45;
  }
  return 0;
}

export type DriveEvent =
  | "jump"
  | "land"
  | "big"
  | "bump"
  | "hole"
  | "spat"
  | "pearl"
  | "all"
  | "island";

export interface Solid {
  x: number;
  z: number;
  r: number;
}
export interface Drive {
  map: DriveMap;
  x: number;
  y: number;
  z: number;
  /** Which way she points, and which way she is going. */
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  isAir: boolean;
  air: number;
  /** A somersault: how far round, and how fast. */
  flip: number;
  flipV: number;
  /** Seconds down the plug hole, or -1. */
  downT: number;
  got: Set<number>;
  hasIsland: boolean;
  sinceBump: number;
  t: number;
}

export function newDrive(map: DriveMap, yaw: number): Drive {
  return {
    map,
    x: Math.cos(yaw) * 36,
    y: FLOOR_Y + 38,
    z: Math.sin(yaw) * 36,
    yaw,
    vx: 0,
    vy: -10,
    vz: 0,
    isAir: true,
    // Dropping in is not big air.
    air: -9,
    flip: 0,
    flipV: 0,
    downT: -1,
    got: new Set(),
    hasIsland: false,
    sinceBump: 9,
    t: 0,
  };
}

export const TOP = 58;
export const TURBO = 86;
const G = 52;
const DOWN_S = 1.5;
/** She turns round here: up in the mountains. */
const EDGE = 640;

export interface DriveInput {
  /** The way to go (radians), and how much gas: 0 to 1. */
  yaw: number;
  gas: number;
  isTurbo: boolean;
  /** No somersaults. */
  isCalm?: boolean;
}

export function stepDrive(
  d: Drive,
  dt: number,
  input: DriveInput,
  ground: (x: number, z: number) => number,
  solids: readonly Solid[]
): DriveEvent[] {
  const events: DriveEvent[] = [];
  d.t += dt;
  d.sinceBump += dt;
  if (d.downT >= 0) {
    // Down the plug hole… and back up it.
    d.downT += dt;
    d.vy -= G * dt;
    d.y += d.vy * dt;
    d.x *= 1 - dt * 4;
    d.z *= 1 - dt * 4;
    if (d.downT < DOWN_S) return events;
    d.downT = -1;
    d.x = 0;
    d.z = 0;
    d.y = FLOOR_Y + 3;
    d.vy = 74;
    d.vx = Math.cos(d.yaw) * 17;
    d.vz = Math.sin(d.yaw) * 17;
    d.isAir = true;
    d.air = 0;
    d.flip = 0;
    d.flipV = input.isCalm ? 0 : (TURN * 2 * G) / (74 * 2);
    events.push("spat");
    return events;
  }

  const speed = Math.hypot(d.vx, d.vz);
  if (input.gas > 0.05) {
    const e = around(input.yaw - d.yaw);
    const most = d.isAir ? 1.2 : 1.5 + 1.7 * Math.min(1, speed / 24);
    d.yaw += Math.max(-most, Math.min(most, e * 5)) * dt;
  }
  if (!d.isAir) {
    const want = input.isTurbo ? TURBO : TOP * input.gas;
    const k = 1 - Math.exp(-dt * (want > speed ? 1.9 : 1.5));
    const v = speed + (want - speed) * k;
    // The wheels slide: she goes where she was going, for a bit.
    const grip = 1 - Math.exp(-dt * 4.2);
    const cx = speed > 0.5 ? d.vx / speed : Math.cos(d.yaw);
    const cz = speed > 0.5 ? d.vz / speed : Math.sin(d.yaw);
    let nx = cx + (Math.cos(d.yaw) - cx) * grip;
    let nz = cz + (Math.sin(d.yaw) - cz) * grip;
    const l = Math.max(0.2, Math.hypot(nx, nz));
    nx /= l;
    nz /= l;
    d.vx = nx * v;
    d.vz = nz * v;
  }
  const x0 = d.x;
  const z0 = d.z;
  d.x += d.vx * dt;
  d.z += d.vz * dt;

  const bump = (nx: number, nz: number) => {
    // Off she bounces, no harm done.
    const into = d.vx * nx + d.vz * nz;
    if (into >= 0) return;
    d.vx -= 1.6 * into * nx;
    d.vz -= 1.6 * into * nz;
    if (d.sinceBump > 0.5 && into < -9) events.push("bump");
    d.sinceBump = 0;
  };
  if (d.y < FLOOR_Y + 40 || !d.isAir)
    for (const s of solids) {
      const dx = d.x - s.x;
      const dz = d.z - s.z;
      const far = Math.max(0.01, Math.hypot(dx, dz));
      if (far > s.r + 3.4) continue;
      if (d.isAir && d.y > ground(s.x, s.z) + s.r * 1.1) continue;
      d.x = s.x + (dx / far) * (s.r + 3.4);
      d.z = s.z + (dz / far) * (s.r + 3.4);
      bump(dx / far, dz / far);
    }
  const out = Math.hypot(d.x, d.z);
  if (out > EDGE) {
    d.x *= EDGE / out;
    d.z *= EDGE / out;
    bump(-d.x / out, -d.z / out);
  }

  if (out < HOLE_R - 1.5 && d.y < FLOOR_Y + 1.5) {
    d.downT = 0;
    d.vy = Math.min(d.vy, -8);
    d.isAir = true;
    events.push("hole");
    return events;
  }
  const floor = out < HOLE_R - 1.5 ? FLOOR_Y - 60 : ground(d.x, d.z);
  let top = floor + rampAt(d.map.ramps, d.x, d.z);
  if (top - d.y > 3.2 && top - floor > 2) {
    // The tall end of a ramp is a wall.
    d.x = x0;
    d.z = z0;
    const sp = Math.max(0.01, speed);
    bump(-d.vx / sp, -d.vz / sp);
    top = ground(x0, z0) + rampAt(d.map.ramps, x0, z0);
  }
  if (d.isAir) {
    d.air += dt;
    d.vy -= G * dt;
    d.y += d.vy * dt;
    d.flip += d.flipV * dt;
    if (d.y <= top) {
      d.y = top;
      const fell = d.vy;
      d.isAir = false;
      events.push(d.air > 1.15 ? "big" : "land");
      d.flip = 0;
      d.flipV = 0;
      // A bounce or two, if it was a long way down.
      d.vy = 0;
      if (fell < -34) {
        d.vy = -0.24 * fell;
        d.isAir = true;
        d.air = 0;
      }
    }
  } else {
    const next = d.y + (d.vy - G * dt) * dt;
    if (d.vy <= 5 && top < d.y - 1.6) {
      // Over an edge.
      d.isAir = true;
      d.air = 0;
      d.vy = 0;
    } else if (next > top + 0.12 && d.vy > 5) {
      d.isAir = true;
      d.air = 0;
      d.y = Math.max(top, d.y + d.vy * dt);
      if (d.vy > 11) {
        events.push("jump");
        // Fast enough, and she goes right over.
        const high = Math.max(0, d.y - ground(d.x + d.vx, d.z + d.vz));
        const lasts = (d.vy + Math.sqrt(d.vy * d.vy + 2 * G * high)) / G;
        if (input.isTurbo && !input.isCalm && lasts > 0.7)
          d.flipV = TURN / lasts;
      }
    } else {
      d.vy = Math.max(-40, Math.min(31, (top - d.y) / Math.max(dt, 1e-4)));
      d.y = top;
    }
  }

  d.map.pearls.forEach((p, i) => {
    if (d.got.has(i)) return;
    if (Math.hypot(p.x - d.x, p.z - d.z) > 6.5) return;
    if (Math.abs(ground(p.x, p.z) + p.up - (d.y + 2)) > 9) return;
    d.got.add(i);
    events.push("pearl");
    if (d.got.size === d.map.pearls.length) events.push("all");
  });
  if (!d.hasIsland && d.y > 3 && !d.isAir) {
    d.hasIsland = true;
    events.push("island");
  }
  return events;
}
