// Crashes: a part that hits the ground (or the sea) harder than its
// `strength` tears off, taking every part attached through it, and flies
// away as debris; a hard hit to the cockpit, or a part hitting the sea
// faster than WATER_HIT, ends the flight. Only the flight's own copy of the
// parts changes: the build in the hangar never does. Pure and deterministic
// (no randomness: the kick and tumble a piece leaves with come from where
// it was on the plane).
import {
  add,
  cross,
  dot,
  len,
  norm,
  qConj,
  qFromTo,
  qIntegrate,
  qMul,
  qRotate,
  scale,
  sub,
  v3,
  type Quat,
  type Vec3,
} from "../math";
import type { ResolvedPart } from "../build/layout";
import { PARTS } from "../parts/catalog";
import type { PartDef, PartId } from "../parts/types";
import { surfaceAt, surfaceNormal, type World } from "../world/world";
import { G } from "./aero";
import { massProps } from "./mass";
import type { FlightEvent, FlightState } from "./flight";

/**
 * A torn-off part flying on its own, world frame. `rot` is the part's own
 * rotation, as on the plane: a left-side part (`mirrored` in the layout,
 * found by `uid`) is drawn reflected (z -> -z) before it, like on the plane.
 */
export interface Debris {
  uid: string;
  part: PartId;
  pos: Vec3;
  vel: Vec3;
  rot: Quat;
  /** World axes. */
  omega: Vec3;
  resting: boolean;
  /** It has had its one bounce; the next touch lays it down. */
  bounced: boolean;
}

export type CrashCause = "ground" | "water" | "cockpit";

/** A part's box corner pressed into the ground or the sea this step. */
export interface Impact {
  /** Index into the flight's `parts`. */
  part: number;
  /** Speed into the surface along its normal, m/s (0 if moving out). */
  speed: number;
  /** World velocity of the corner. */
  vel: Vec3;
  /** Surface normal there. */
  n: Vec3;
  /** In the sea, not on land. */
  sea: boolean;
}

/**
 * Speed into the water (m/s, along the surface normal) that splashes and
 * crashes: slower, a part skims (the flight drags it, nothing tears).
 */
export const WATER_HIT = 4;

/** Wheels never tear below this sink (normal landings and bumpy taxis). */
export const WHEEL_SAFE_SINK = 6;
/** Outward kick a torn piece leaves with, m/s. */
const KICK = 2;
/** Tumble a piece leaves with per m/s of the hit, rad/s, and the most. */
const TUMBLE = 0.15;
const MAX_TUMBLE = 6;
/** Debris bounces once with this restitution, keeping this much slide. */
const RESTITUTION = 0.3;
const BOUNCE_SLIDE = 0.6;
/** Slower than this into the ground, debris lies down instead of bouncing. */
const BOUNCE_MIN = 0.5;

/** Impact speed (along the surface normal) a part survives. */
export function strengthOf(def: PartDef): number {
  return def.wheel ? Math.max(def.strength, WHEEL_SAFE_SINK) : def.strength;
}

/** `uid` and every part attached through it (parents before children). */
export function subtreeOf(parts: ResolvedPart[], uid: string): string[] {
  if (!parts.some((p) => p.placed.uid === uid)) return [];
  const out = new Set([uid]);
  // Layout order puts parents first, so one pass finds every descendant.
  for (const p of parts) {
    if (p.placed.parent !== null && out.has(p.placed.parent))
      out.add(p.placed.uid);
  }
  return parts.filter((p) => out.has(p.placed.uid)).map((p) => p.placed.uid);
}

function capacityOf(parts: ResolvedPart[]): { fuel: number; units: number } {
  let fuel = 0;
  let units = 0;
  for (const p of parts) {
    fuel += p.def.fuel ?? 0;
    units += p.def.cargoUnits ?? 0;
  }
  return { fuel, units };
}

function capLen(v: Vec3, max: number): Vec3 {
  const l = len(v);
  return l > max ? scale(v, max / l) : v;
}

/**
 * Tears `uid` and everything attached through it off the flight: they
 * become debris leaving with the velocity of their spot on the plane plus a
 * small outward kick and a tumble from `impactVel` (the world velocity of
 * the point that hit). The rest keeps flying: its mass properties, fuel
 * (a lost tank's share goes with it) and cargo are worked out again, and
 * its velocity is the old body's at the new centre of mass. The cockpit
 * (the root) never tears. Returns the uids torn off.
 */
export function tearOff(
  s: FlightState,
  uid: string,
  impactVel: Vec3
): string[] {
  const target = s.parts.find((p) => p.placed.uid === uid);
  if (!target || target.placed.parent === null) return [];
  const uids = subtreeOf(s.parts, uid);
  const gone = new Set(uids);
  const oldCom = add(s.pos, qRotate(s.rot, s.mp.com));
  const omegaW = qRotate(s.rot, s.omega);
  const hit = finiteOr0(impactVel);
  for (const p of s.parts) {
    if (!gone.has(p.placed.uid)) continue;
    const centre = add(s.pos, qRotate(s.rot, p.pos));
    const arm = sub(centre, oldCom);
    const out = len(arm) > 1e-6 ? norm(arm) : v3(0, 1, 0);
    s.debris.push({
      uid: p.placed.uid,
      part: p.def.id,
      pos: centre,
      vel: add(add(s.vel, cross(omegaW, arm)), scale(out, KICK)),
      rot: qMul(s.rot, p.rot),
      omega: add(omegaW, capLen(scale(cross(out, hit), TUMBLE), MAX_TUMBLE)),
      resting: false,
      bounced: false,
    });
  }
  const before = capacityOf(s.parts);
  s.parts = s.parts.filter((p) => !gone.has(p.placed.uid));
  const after = capacityOf(s.parts);
  s.fuel = before.fuel > 0 ? (s.fuel * after.fuel) / before.fuel : 0;
  s.fuelMax = after.fuel;
  s.cargoKg = before.units > 0 ? (s.cargoKg * after.units) / before.units : 0;
  s.mp = massProps(s.parts, s.fuel, s.cargoKg);
  s.mpFuel = s.fuel;
  const newCom = add(s.pos, qRotate(s.rot, s.mp.com));
  s.vel = add(s.vel, cross(omegaW, sub(newCom, oldCom)));
  return uids;
}

/**
 * How a burnt-out booster is let go, m/s: pushed back along the plane and
 * down. Debris flies without air drag, so one released at the plane's own
 * speed would sail on ahead of a plane its drag is slowing; the push lets
 * it fall away behind.
 */
const DROP_BACK = 14;
const DROP_DOWN = 4;

/**
 * Burnt-out boosters let go: each (with anything on it) leaves as debris
 * the way a torn-off part does, tumbling from the plane's own motion and
 * pushed off back and down (DROP_BACK), and the rest flies on (mass, fuel
 * and cargo worked out again). One `drop` event for them all, never a
 * `tear`: nothing broke. None left on the plane, no event.
 */
export function dropOff(s: FlightState, uids: string[]): FlightEvent[] {
  const gone: string[] = [];
  for (const uid of uids) gone.push(...tearOff(s, uid, s.vel));
  const push = add(
    scale(qRotate(s.rot, v3(1, 0, 0)), -DROP_BACK),
    v3(0, -DROP_DOWN, 0)
  );
  const released = new Set(gone);
  for (const d of s.debris) if (released.has(d.uid)) d.vel = add(d.vel, push);
  return gone.length > 0 ? [{ type: "drop", uids: gone }] : [];
}

function finiteOr0(v: Vec3): Vec3 {
  return Number.isFinite(v.x + v.y + v.z) ? v : v3(0, 0, 0);
}

function crash(s: FlightState, cause: CrashCause, out: FlightEvent[]): void {
  s.phase = "crashed";
  s.braking = true;
  s.approach = null;
  s.throttle = 0;
  s.groundTime = 0;
  out.push({ type: "crash", cause });
}

/**
 * Judges this step's impacts: each part hit harder than it survives tears
 * off (parents first, so a wing takes its tank and the tank's own hit is
 * then moot). The cockpit hit too hard ends the flight: cause `ground` when
 * the whole plane was coming in that fast, `cockpit` when only the cockpit
 * was (a cartwheel slamming it down). A part other than a float hitting
 * the sea faster than WATER_HIT splashes and ends the flight in the water;
 * slower, it only skims (the flight drags it; a plane that comes to rest in
 * the sea without floats to carry it sinks: `sinkInSea`).
 */
export function applyImpacts(s: FlightState, impacts: Impact[]): FlightEvent[] {
  const events: FlightEvent[] = [];
  if (impacts.length === 0 || s.phase === "crashed") return events;
  const worst = new Map<number, Impact>();
  for (const h of impacts) {
    const w = worst.get(h.part);
    if (!w || h.speed > w.speed) worst.set(h.part, h);
  }
  const parts = s.parts;
  const gone = new Set<string>();
  let cockpit: Impact | null = null;
  for (let i = 0; i < parts.length; i++) {
    const h = worst.get(i);
    const r = parts[i];
    if (!h || gone.has(r.placed.uid) || !(h.speed > strengthOf(r.def)))
      continue;
    if (r.placed.parent === null) {
      cockpit = h;
      continue;
    }
    const uids = tearOff(s, r.placed.uid, h.vel);
    for (const u of uids) gone.add(u);
    if (uids.length > 0) events.push({ type: "tear", uids, speed: h.speed });
  }
  // Floats are made for the water: only their strength limits them.
  const splash = impacts.some(
    (h) => h.sea && h.speed > WATER_HIT && !parts[h.part].def.float
  );
  if (splash || (cockpit && cockpit.sea)) {
    events.push({ type: "splash" });
    crash(s, "water", events);
  } else if (cockpit) {
    const strength = strengthOf(
      parts.find((p) => p.placed.parent === null)!.def
    );
    const whole = -dot(s.vel, cockpit.n);
    crash(s, whole > strength ? "ground" : "cockpit", events);
  }
  return events;
}

/**
 * Settled in the sea with nothing to float on: splash, and the flight ends
 * in the water. (Floats that can carry the plane hold it up instead.)
 */
export function sinkInSea(s: FlightState): FlightEvent[] {
  const events: FlightEvent[] = [{ type: "splash" }];
  crash(s, "water", events);
  return events;
}

/** The deepest corner of a box below the surface: how deep, and where. */
function deepest(
  w: World,
  pos: Vec3,
  rot: Quat,
  half: Vec3
): { depth: number; at: Vec3 } {
  let depth = -Infinity;
  let at = pos;
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        const c = add(
          pos,
          qRotate(rot, v3(sx * half.x, sy * half.y, sz * half.z))
        );
        const d = surfaceAt(w, c.x, c.z) - c.y;
        if (d > depth) {
          depth = d;
          at = c;
        }
      }
  return { depth, at };
}

/**
 * Lays a piece down on the surface at `at` and stops it. It lies on the
 * face that is both near the ground's normal and broad: alignment over the
 * box's half-size along that axis, so a chunky box keeps the face it fell
 * on while a thin one (a wing, a propeller) always lies flat and never
 * stands on its tip or edge.
 */
function settle(d: Debris, w: World, at: Vec3, half: Vec3): void {
  const n = surfaceNormal(w, at.x, at.z);
  let best = v3(0, 1, 0);
  let bestScore = -Infinity;
  const axes: [Vec3, number][] = [
    [v3(1, 0, 0), half.x],
    [v3(0, 1, 0), half.y],
    [v3(0, 0, 1), half.z],
  ];
  for (const [a, h] of axes) {
    const axis = qRotate(d.rot, a);
    const k = dot(axis, n);
    const score = Math.abs(k) / Math.max(h, 1e-3);
    if (score > bestScore) {
      bestScore = score;
      best = k >= 0 ? axis : scale(axis, -1);
    }
  }
  d.rot = qMul(qFromTo(best, n), d.rot);
  // Then down (or up) until its lowest corner just touches.
  const low = deepest(w, d.pos, d.rot, half);
  d.pos = v3(d.pos.x, d.pos.y + low.depth, d.pos.z);
  d.vel = v3(0, 0, 0);
  d.omega = v3(0, 0, 0);
  d.resting = true;
}

/**
 * One step of a torn-off piece: a ballistic box (gravity only) that bounces
 * once off the terrain or sea and lies down at its next touch. Never ends a
 * step with any corner below the surface.
 */
export function stepDebris(d: Debris, w: World, dt: number): void {
  if (d.resting) return;
  d.vel = v3(d.vel.x, d.vel.y - G * dt, d.vel.z);
  d.pos = add(d.pos, scale(d.vel, dt));
  d.rot = qIntegrate(d.rot, qRotate(qConj(d.rot), d.omega), dt);
  const half = scale(PARTS[d.part].size, 0.5);
  const hit = deepest(w, d.pos, d.rot, half);
  if (!(hit.depth > 0)) return;
  // Out of the ground first, straight up, so every corner is on or above it.
  d.pos = v3(d.pos.x, d.pos.y + hit.depth, d.pos.z);
  const n = surfaceNormal(w, hit.at.x, hit.at.z);
  const vn = dot(d.vel, n);
  if (!d.bounced && vn < -BOUNCE_MIN) {
    const slide = sub(d.vel, scale(n, vn));
    d.vel = add(scale(slide, BOUNCE_SLIDE), scale(n, -vn * RESTITUTION));
    d.omega = scale(d.omega, 0.5);
    d.bounced = true;
    return;
  }
  // Torn off while touching and already leaving: let it fly.
  if (!d.bounced && vn >= 0) return;
  settle(d, w, hit.at, half);
}
