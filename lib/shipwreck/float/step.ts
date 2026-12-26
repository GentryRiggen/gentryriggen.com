import { RIDES, type RideKind } from "./rides";

/**
 * Floating on the wreckage, stepped in real time (pure): paddling the ride
 * the player is on, the others nudged out of its way, hopping across to one
 * in reach, and the lifeboat that comes for the whistle. Three.js x and z
 * (m) round the field's middle; `yaw` is three's rotation about y.
 */

/** The player is kept this near the field's middle (m). */
export const FIELD_M = 46;
/** Gap between two pieces' edges the player can hop across (m). */
export const HOP_REACH_M = 1.7;
export const HOP_S = 0.75;
/** Where a whistled lifeboat starts from, and its speed coming (m, m/s). */
export const BOAT_FROM_M = 55;
export const BOAT_COMES_MS = 4.2;
/** How far its bow stops from the player's edge (m). */
const BOAT_STOP_M = 0.5;
/** Its bow is further out than its round share: the reach into it (m). */
const BOAT_REACH_M = 2.7;

export interface FloatRide {
  kind: RideKind;
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  /** Phase of its bob. */
  phase: number;
}

export interface FloatState {
  rides: FloatRide[];
  /** The one the player is on (or hopping to). */
  on: number;
  /** A hop under way: from which ride, and seconds in. */
  hop: { from: number; s: number } | null;
  /** The look: a heading (0 along x, + to port, three −z) and a pitch. */
  look: number;
  pitch: number;
  /** Kinds sat on so far. */
  ridden: RideKind[];
  /** A lifeboat is on its way. */
  isBoatComing: boolean;
  /** The nearest ride in hopping reach, or −1. */
  near: number;
}

export interface FloatInput {
  forward: number;
  strafe: number;
  /** Radians the look turns this step. */
  turn: number;
  tilt: number;
}

/** What a step did, for the sounds and splashes. */
export interface FloatEvents {
  landed: boolean;
  bumped: boolean;
  boatHere: boolean;
}

const PITCH = { down: -1.3, up: 1 } as const;

const radiusOf = (k: RideKind) => (RIDES[k].length + RIDES[k].beam) / 4;

/** The gap between two rides' edges (m), each taken as round. */
export function gapM(a: FloatRide, b: FloatRide): number {
  return Math.hypot(a.x - b.x, a.z - b.z) - radiusOf(a.kind) - radiusOf(b.kind);
}

/**
 * The field: the first ride in the middle, the rest round it, near ones
 * first, so there is always one a few seconds' paddle away. `look` is where
 * the player starts out looking.
 */
export function createFloat(
  kinds: readonly RideKind[],
  look: number
): FloatState {
  const rides = kinds.map((kind, i): FloatRide => {
    // Round the player, the first two ahead of them and to either side.
    const side = i % 2 ? 1 : -1;
    const a = look + side * (0.42 + 0.5 * Math.floor((i - 1) / 2));
    const r = i === 0 ? 0 : 5 + i * 1.7;
    return {
      kind,
      x: Math.cos(a) * r,
      z: -Math.sin(a) * r,
      yaw: i === 0 ? look : a * 2.3 + i,
      vx: 0,
      vz: 0,
      phase: i * 1.9,
    };
  });
  return {
    rides,
    on: 0,
    hop: null,
    look,
    pitch: -0.2,
    ridden: kinds.length > 0 ? [kinds[0]] : [],
    isBoatComing: false,
    near: -1,
  };
}

/** Starts a hop to the ride in reach; false if there is none. */
export function startHop(s: FloatState): boolean {
  if (s.hop || s.near < 0) return false;
  s.hop = { from: s.on, s: 0 };
  s.on = s.near;
  s.near = -1;
  const kind = s.rides[s.on].kind;
  if (!s.ridden.includes(kind)) s.ridden = [...s.ridden, kind];
  return true;
}

/** Whistles for a lifeboat; false if one is already here or coming. */
export function whistle(s: FloatState): boolean {
  if (s.rides.some((r) => r.kind === "boat")) return false;
  const me = s.rides[s.on];
  // From ahead and a little to one side, so it is seen coming.
  const a = s.look + 0.35;
  s.rides.push({
    kind: "boat",
    x: me.x + Math.cos(a) * BOAT_FROM_M,
    z: me.z - Math.sin(a) * BOAT_FROM_M,
    yaw: a + Math.PI,
    vx: 0,
    vz: 0,
    phase: 0.7,
  });
  s.isBoatComing = true;
  return true;
}

function turnTo(from: number, to: number, most: number): number {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-most, Math.min(most, d));
}

/** Moves everything on by `dt` real seconds, in place. */
export function stepFloat(
  s: FloatState,
  input: FloatInput,
  dt: number
): FloatEvents {
  const out: FloatEvents = { landed: false, bumped: false, boatHere: false };
  if (!(dt > 0) || s.rides.length === 0) return out;
  s.look += input.turn;
  s.pitch = Math.max(PITCH.down, Math.min(PITCH.up, s.pitch + input.tilt));
  if (s.hop) {
    s.hop.s += dt;
    if (s.hop.s >= HOP_S) {
      s.hop = null;
      out.landed = true;
    }
  }
  const me = s.rides[s.on];
  const boatIsMine = me.kind === "boat";
  if (boatIsMine) s.isBoatComing = false;

  // Paddling: the stick's push in the look's directions, slow to answer.
  let ax = 0;
  let az = 0;
  if (!s.hop) {
    const c = Math.cos(s.look);
    const n = Math.sin(s.look);
    ax = c * input.forward + n * input.strafe;
    az = -n * input.forward + c * input.strafe;
    const m = Math.hypot(ax, az);
    if (m > 1) {
      ax /= m;
      az /= m;
    }
  }
  const top = RIDES[me.kind].speed;
  const answer = 1 - Math.exp(-dt * 1.4);
  me.vx += (ax * top - me.vx) * answer;
  me.vz += (az * top - me.vz) * answer;
  if (Math.hypot(me.vx, me.vz) > 0.25)
    me.yaw = turnTo(me.yaw, Math.atan2(-me.vz, me.vx), dt * 0.8);

  for (const r of s.rides) {
    if (r === me) continue;
    if (r.kind === "boat" && s.isBoatComing) {
      const dx = me.x - r.x;
      const dz = me.z - r.z;
      const d = Math.hypot(dx, dz) || 1;
      const gap = d - RIDES.boat.length / 2 - radiusOf(me.kind);
      const v =
        gap < BOAT_STOP_M ? 0 : Math.min(BOAT_COMES_MS, 0.4 + gap * 0.5);
      r.vx = (dx / d) * v;
      r.vz = (dz / d) * v;
      r.yaw = turnTo(r.yaw, Math.atan2(-dz, dx), dt * 0.6);
      if (v === 0) {
        s.isBoatComing = false;
        out.boatHere = true;
      }
    } else {
      const drag = Math.exp(-dt * 0.9);
      r.vx *= drag;
      r.vz *= drag;
      // A very slow turn of its own.
      r.yaw += dt * 0.03 * Math.sin(r.phase * 3);
    }
  }
  for (const r of s.rides) {
    r.x += r.vx * dt;
    r.z += r.vz * dt;
    const far = Math.hypot(r.x, r.z);
    const limit = r.kind === "boat" ? FIELD_M + BOAT_FROM_M : FIELD_M;
    if (far > limit) {
      r.x *= limit / far;
      r.z *= limit / far;
    }
  }
  // Two pieces that meet push each other gently apart (never the player's
  // hop: they pass over the water).
  for (let i = 0; i < s.rides.length; i += 1)
    for (let j = i + 1; j < s.rides.length; j += 1) {
      const a = s.rides[i];
      const b = s.rides[j];
      const g = gapM(a, b);
      if (g >= 0) continue;
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      const nx = d > 1e-6 ? (b.x - a.x) / d : 1;
      const nz = d > 1e-6 ? (b.z - a.z) / d : 0;
      a.x += (nx * g) / 2;
      a.z += (nz * g) / 2;
      b.x -= (nx * g) / 2;
      b.z -= (nz * g) / 2;
      const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (closing <= 0) continue;
      a.vx -= nx * closing * 0.6;
      a.vz -= nz * closing * 0.6;
      b.vx += nx * closing * 0.6;
      b.vz += nz * closing * 0.6;
      if (closing > 0.35 && (a === me || b === me)) out.bumped = true;
    }

  s.near = -1;
  const boat = s.rides.findIndex((r) => r.kind === "boat");
  // The lifeboat, once it is there, before anything else.
  if (
    !s.hop &&
    boat >= 0 &&
    boat !== s.on &&
    !s.isBoatComing &&
    gapM(me, s.rides[boat]) < BOAT_REACH_M
  )
    s.near = boat;
  else if (!s.hop) {
    let best = HOP_REACH_M;
    s.rides.forEach((r, i) => {
      if (i === s.on || r.kind === "boat") return;
      const g = gapM(me, r);
      if (g < best) {
        best = g;
        s.near = i;
      }
    });
  }
  return out;
}
