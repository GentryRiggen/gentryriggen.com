import { add, cross, dot, len, scale, sub, v3, ZERO, type Vec3 } from "../math";
import { engineDirOf, surfaceOf, type ResolvedPart } from "../build/layout";
import type { EngineDef, SurfaceDef } from "../parts/types";
import type { MassProps } from "./mass";

export const AIR = 1.2;
export const G = 9.81;

const CD0 = 0.02;
const OSWALD = 0.8;
const DEG = Math.PI / 180;
/** Stall angle of a surface that names none (SurfaceDef.stallDeg). */
export const STALL = 14 * DEG;
const FLAT_PLATE = 1.2;

/** A surface's stall angle, radians. */
export function stallOf(s: SurfaceDef): number {
  return s.stallDeg !== undefined ? s.stallDeg * DEG : STALL;
}

/**
 * Lift coefficient: linear (finite-wing slope) to the stall (14 degrees
 * unless the surface says otherwise: a delta's is 26), then a soft fall-off
 * towards a flat plate's zero at 90 degrees (cos-shaped, so about 95% of
 * peak is left 16 degrees past it). Odd in alpha; past 90 degrees (the air
 * coming from behind) it folds back and reverses.
 */
export function liftCoefficient(
  alphaRad: number,
  aspect: number,
  stallRad: number = STALL
): number {
  const ar = Math.max(aspect, 0.3);
  const slope = (2 * Math.PI * ar) / (ar + 2);
  const sign = alphaRad < 0 ? -1 : 1;
  let a = Math.abs(alphaRad) % (2 * Math.PI);
  if (a > Math.PI) a = 2 * Math.PI - a;
  let flip = 1;
  if (a > Math.PI / 2) {
    a = Math.PI - a;
    flip = -1;
  }
  const stall = Math.min(Math.max(stallRad, 1 * DEG), 80 * DEG);
  const peak = slope * stall;
  const cl =
    a <= stall
      ? slope * a
      : peak * Math.cos((Math.PI / 2) * ((a - stall) / (Math.PI / 2 - stall)));
  return sign * flip * cl;
}

/**
 * Force on one lifting surface. `airVelBody` is the air's velocity relative
 * to the surface (a plane flying forward sees air moving along -x). Lift is
 * perpendicular to the air, in the plane of the air and the surface normal;
 * alpha is positive when the air strikes the normal side from underneath.
 */
export function surfaceForce(
  s: SurfaceDef,
  at: ResolvedPart,
  airVelBody: Vec3
): Vec3 {
  const frame = surfaceOf(at);
  if (!frame) return ZERO;
  const speed = len(airVelBody);
  if (speed < 1e-6) return ZERO;
  const flow = scale(airVelBody, 1 / speed);
  const along = -dot(airVelBody, frame.chord); // against the leading direction
  const across = dot(airVelBody, frame.normal);
  // |along|: air from behind still pushes an underside-struck surface up.
  const alpha = Math.atan2(across, Math.abs(along));
  const stall = stallOf(s);
  const cl = liftCoefficient(alpha, s.aspect, stall);
  const lift = sub(frame.normal, scale(flow, dot(frame.normal, flow)));
  const liftLen = len(lift);
  const liftDir = liftLen > 1e-9 ? scale(lift, 1 / liftLen) : ZERO;
  const a = Math.abs(alpha);
  const stalled = Math.min(Math.max((a - stall) / (20 * DEG), 0), 1);
  const cd =
    CD0 +
    (cl * cl) / (Math.PI * OSWALD * Math.max(s.aspect, 0.3)) +
    FLAT_PLATE * Math.abs(Math.sin(alpha)) * stalled;
  const q = 0.5 * AIR * speed * speed * s.area;
  return add(scale(liftDir, q * cl), scale(flow, q * cd));
}

function partDrag(p: ResolvedPart, airVel: Vec3): Vec3 {
  const speed = len(airVel);
  return scale(airVel, 0.5 * AIR * speed * p.def.dragArea);
}

/** Body drag of every part, along the air. */
export function bodyDrag(parts: ResolvedPart[], airVelBody: Vec3): Vec3 {
  let f = v3(0, 0, 0);
  for (const p of parts) f = add(f, partDrag(p, airVelBody));
  return f;
}

/**
 * The share of a propeller's push left at `airspeed` (m/s): it falls off
 * linearly to 35% at 70 m/s. (A jet's stays whole.)
 */
export function propShare(airspeed: number): number {
  return 1 - 0.65 * Math.min(Math.max(airspeed, 0) / 70, 1);
}

/** Props fall off with speed (propShare); jets are flat. */
export function engineThrust(
  e: EngineDef,
  at: ResolvedPart,
  airspeed: number,
  throttle: number
): Vec3 {
  const dir = engineDirOf(at);
  if (!dir) return ZERO;
  const t = Math.min(Math.max(throttle, 0), 1);
  const fall = e.kind === "prop" ? propShare(airspeed) : 1;
  return scale(dir, e.thrust * t * fall);
}

export interface Loads {
  force: Vec3;
  torque: Vec3;
}

/**
 * Aerodynamic and engine force and torque about the COM, plane-local. Each
 * part feels the air from the plane's velocity plus the spin at its own spot
 * (vel + omega x r), and the wind (`windBody`, plane-local, m/s: the gust;
 * none by default). Gravity and the ground are not here.
 */
export function aeroLoads(
  parts: ResolvedPart[],
  mp: MassProps,
  velBody: Vec3,
  omegaBody: Vec3,
  throttle: number,
  hasFuel: boolean,
  windBody: Vec3 | ((r: Vec3) => Vec3) = ZERO
): Loads {
  let force = v3(0, 0, 0);
  let torque = v3(0, 0, 0);
  for (const p of parts) {
    const r = sub(p.pos, mp.com);
    const partVel = add(velBody, cross(omegaBody, r));
    const wind = typeof windBody === "function" ? windBody(r) : windBody;
    const air = sub(wind, partVel);
    let f = partDrag(p, air);
    if (p.def.surface) f = add(f, surfaceForce(p.def.surface, p, air));
    if (p.def.engine && hasFuel) {
      f = add(f, engineThrust(p.def.engine, p, len(air), throttle));
    }
    force = add(force, f);
    torque = add(torque, cross(r, f));
  }
  return { force, torque };
}

/** Area-weighted quarter-chord of the horizontal surfaces, or null. */
export function centreOfLift(parts: ResolvedPart[]): Vec3 | null {
  let area = 0;
  let sum = v3(0, 0, 0);
  for (const p of parts) {
    const s = p.def.surface;
    const frame = surfaceOf(p);
    if (!s || !frame || Math.abs(frame.normal.y) < 0.7) continue;
    const quarter = add(p.pos, scale(frame.chord, 0.25 * p.def.size.x));
    area += s.area;
    sum = add(sum, scale(quarter, s.area));
  }
  return area > 0 ? scale(sum, 1 / area) : null;
}
