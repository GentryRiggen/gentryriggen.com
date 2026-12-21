// The flight step: the whole plane is one rigid body that every part pushes
// on (aero.ts), plus gravity, the ground and an invisible steering helper.
// Pure and deterministic: same plane, world and inputs give the same flight.
//
// Frames: +x forward, +y up, +z right. Bank is positive with the right wing
// down, pitch positive nose up, heading positive turning from +x toward +z.
import {
  add,
  cross,
  dot,
  len,
  qConj,
  qFromAxisAngle,
  qIntegrate,
  qMul,
  qNorm,
  qRotate,
  scale,
  sub,
  v3,
  type Quat,
  type Vec3,
} from "../math";
import {
  engineDirOf,
  layout,
  partBox,
  surfaceOf,
  type ResolvedPart,
} from "../build/layout";
import type { PlaneDesign } from "../build/design";
import { starterPlane } from "../starter";
import {
  onRunway,
  runwayFrame,
  surfaceAt,
  surfaceNormal as normalAt,
  LINE_UP_IN,
  type Runway,
  type Start,
  type World,
} from "../world/world";
import {
  AIR,
  G,
  STALL,
  aeroLoads,
  liftCoefficient,
  propShare,
  stallOf,
  surfaceForce,
} from "./aero";
import {
  WATER_HIT,
  applyImpacts,
  sinkInSea,
  stepDebris,
  type CrashCause,
  type Debris,
  type Impact,
} from "./damage";
import { gust } from "./gust";
import {
  BALLOON_CEILING,
  CHUTE_SAFE_SINK,
  advanceClever,
  balloonLift,
  balloonsLift,
  boosting,
  cleverLoads,
  newCleverState,
  pressClever,
  type CleverState,
} from "./clever";
import type { CleverKind } from "../parts/catalog";
import {
  CARGO_UNIT_KG,
  cargoCapacity,
  massProps,
  type Mat3,
  type MassProps,
} from "./mass";

export type { CrashCause, Debris } from "./damage";
export type { CleverState } from "./clever";

export const STEP = 1 / 60;

/**
 * How strong the steering helper may be, as a multiple of the torque the
 * plane's own inertia needs to turn at 60 degrees/s^2 on each axis. Higher
 * makes every build easy to fly but hides how it was built (a lopsided or
 * nose-heavy plane would fly like the starter); lower lets the build show
 * but leaves even good planes unable to climb or turn when asked, because
 * a tail's stability grows with speed squared and the helper is the only
 * elevator. 5 lets the starter hold the climbs and turns the finger asks
 * for, while a one-winged plane still rolls over to the bank clamp.
 */
export const HELPER_CAP = 5;

/** From the finger: -1..1 each, 0 = hands off. */
export interface FlightInput {
  pitch: number;
  roll: number;
  /** Clever buttons pressed this step (a tap, not a hold). */
  actions?: CleverKind[];
}

export type Phase = "rolling" | "flying" | "landed" | "crashed" | "stuck";

export interface FlightState {
  t: number;
  /** World position of the plane-local origin (the cockpit's centre). */
  pos: Vec3;
  /** World velocity of the centre of mass. */
  vel: Vec3;
  rot: Quat;
  /** Angular velocity in plane-local axes. */
  omega: Vec3;
  parts: ResolvedPart[];
  mp: MassProps;
  /** Litres. */
  fuel: number;
  fuelMax: number;
  phase: Phase;
  /**
   * Seconds on the ground going nowhere (see `step`); 4 s makes `stuck`.
   * After a crash: seconds the wreck has been still.
   */
  groundTime: number;
  airborneOnce: boolean;
  outOfBounds: boolean;
  /** Torn-off parts (sim/damage.ts), oldest first. */
  debris: Debris[];
  /** Engine setting this step, 0..1 (0 with no fuel or after touchdown). */
  throttle: number;
  /** After a touchdown (or once stuck): engines cut, brakes on. */
  braking: boolean;
  /** Any part touching the ground or sea this step. */
  onGround: boolean;
  /** Runway the auto-approach is lined up on (+1/-1: which way), or null. */
  approach: { runway: string; dir: number } | null;
  cargoKg: number;
  /** Seconds rolling since the start (or the last takeOff). */
  rollTime: number;
  /** Fuel the mass properties were last worked out with. */
  mpFuel: number;
  fuelOut: boolean;
  /**
   * The helper's pitch trim, N m about the plane's z: it builds up slowly
   * so the plane holds the climb asked for (within the cap).
   */
  trim: number;
  /** The wreck has come to rest after a crash: it no longer moves. */
  settled: boolean;
  /**
   * Seconds on the takeoff roll at the speed its wings lift it off, without
   * lifting off (see AT_SPEED_GIVE_UP).
   */
  atSpeedTime: number;
  /**
   * Seconds with only the sea under it (no land) without a break (see
   * SEA_DITCH).
   */
  seaTime: number;
  /** Balloons, boosters and the parachute (sim/clever.ts). */
  clever: CleverState;
}

export type FlightEvent =
  | { type: "liftoff" }
  /** `speed` is the sink rate at the touch, m/s. */
  | { type: "touchdown"; speed: number }
  /**
   * Stopped after a touchdown: on a runway (tanks refilled), on the sea on
   * floats, or anywhere under a parachute.
   */
  | {
      type: "landed";
      runway: string | null;
      where: "runway" | "water" | "field";
    }
  | { type: "fuel-out" }
  | { type: "stuck" }
  | { type: "bounds" }
  /** Parts torn off together; `speed` is the hit, m/s. */
  | { type: "tear"; uids: string[]; speed: number }
  | { type: "crash"; cause: CrashCause }
  | { type: "splash" }
  /** Boosters lit. */
  | { type: "boost" }
  /** Burnt-out boosters let go (debris, like a tear, but nothing broke). */
  | { type: "drop"; uids: string[] }
  /** The parachute opened. */
  | { type: "chute" };

const DEG = Math.PI / 180;
const WANT_BANK = 45 * DEG;
const WANT_PITCH = 25 * DEG;
const BANK_CLAMP = 60 * DEG;
const PITCH_CLAMP = 35 * DEG;
/** The helper's cap is measured against this angular acceleration. */
const HELPER_ACCEL = 60 * DEG;
/**
 * Faster than this (m/s; the starter never is), the helper grows with the
 * square of the speed, as the air's own pushes do, up to AUTHORITY_MAX
 * times (so a booster cannot raise it further).
 */
const HELPER_FULL_SPEED = 50;
const AUTHORITY_MAX = 4;
/** Rate tracking gain: how quickly the helper matches its wanted rates. */
const RATE_GAIN = 6;
/**
 * The share of the helper's pitch and yaw (gain and cap) a plane with no
 * tail surfaces keeps; the rest comes with its tail (`steadiness`), so a
 * tail-less plane is still steerable but fishtails and porpoises.
 */
const UNSTEADY_FLOOR = 0.25;
const STEADY = { pitch: 1, yaw: 1 };
/** The gust is felt in full from this speed, m/s (none standing still). */
const GUST_FULL_SPEED = 10;
/** How fast the pitch trim builds, per second. */
const TRIM_GAIN = 3;
const MAX_ROLL_RATE = 60 * DEG;
const MAX_PITCH_RATE = 25 * DEG;
/** Nose-up attitude the helper rotates to on the takeoff roll. */
const ROTATE_PITCH = 10 * DEG;
/** Climb the helper adds hands-off when low, so takeoffs climb away. */
const CLIMB_OUT = 6 * DEG;
const SAFE_AGL = 70;
/**
 * Slower than this along the ground (m/s) the helper holds the nose's
 * attitude rather than the climb (a balloon plane floating up or down,
 * however fast), and from twice this on the climb alone; every plane flies
 * faster.
 */
const SLOW_FLOAT = 6;
/**
 * Floating slowly under full balloons the helper holds the height they
 * settle at, like a spring and damper this quick (rad/s, critically
 * damped), so the plane stops there in seconds instead of bobbing for a
 * minute (their lift fades over hundreds of metres: a very soft spring).
 * It works within HOLD_RANGE m of that height (fading out by twice that),
 * never pushes more than HOLD_MOST weights, and always slows a fall.
 */
const HOLD_RATE = 0.5;
const HOLD_RANGE = 30;
const HOLD_MOST = 1;
/** Under an open parachute: the nose held this far up, the most bank. */
const CHUTE_PITCH = 5 * DEG;
const CHUTE_BANK = 15 * DEG;
/**
 * Sink (m/s) the ground cushion holds a plane under an open parachute to
 * near the ground: clear of CHUTE_SAFE_SINK however heavy it is.
 */
const CHUTE_SINK = 4.5;
/**
 * The helper starts pushing the nose down this far short of the wings'
 * stall (12 degrees on ordinary wings; a delta flies on to 24).
 */
const ALPHA_MARGIN = 2 * DEG;
const STUCK_AFTER = 4;
/**
 * At the speed its wings lift it off but still on the ground this long, s:
 * it is not going to get up (it can't rotate, or something holds it down).
 */
const AT_SPEED_GIVE_UP = 3;
/**
 * On the takeoff roll, slower than this many m/s for every second rolled
 * (after CREEP_FROM s) is going nowhere: something scrapes or holds it
 * (one float, a wing tip down). Any plane that can fly speeds up faster;
 * one this slow would need longer than ROLL_GIVE_UP.
 */
const CREEP_RATE = 0.5;
const CREEP_FROM = 2;
/**
 * After a touchdown, this high (m) clear of the ground it is flying again
 * (a bounce is less).
 */
const BACK_UP = 2;
/** Banked this far on the takeoff roll, it is rolling over, not taking off. */
const ROLL_BANK = 20 * DEG;
/**
 * A build whose own roll torque at its lift-off speed is more than this
 * many times what the helper may hold (HELPER_CAP on x) rolls over the
 * moment it gets light: one wing, say. A mildly lopsided build is under
 * 1; one wing is over 4.
 */
const ROLL_HOLD = 1.5;
/** Even a plane that looks able to fly gives up after this long rolling. */
const ROLL_GIVE_UP = 45;
const FUEL_MP_EVERY = 0.5; // litres between mass-property refreshes

// Ground contact.
const SAG = 0.06; // m the wheels squash under the plane's weight
const SUPPORT = 4; // contact points sharing the weight at rest
const DAMPING = 0.7;
const SEPARATE = 0.5; // m/s: the ground never throws a point out faster
const MU_ROLL_RUNWAY = 0.02;
const MU_ROLL_GRASS = 0.1;
/**
 * A skid (or a float on land) slides along like a ski, braked or not:
 * slower to get going than wheels on a runway, a longer slide after a
 * touchdown, but no worse on grass.
 */
const MU_SKID = 0.1;
// Gentle: harder brakes tip a plane with short gear onto its nose.
const MU_BRAKE = 0.25;
/**
 * The brakes start to let go this far nose down against the ground (rad),
 * and have let go entirely NOSE_DIP further on.
 */
const NOSE_HOLD = 2 * DEG;
const NOSE_DIP = 3 * DEG;
const MU_SIDE = 0.8;
const MU_SLIDE = 0.7;
/** Water against anything moving through it (no tearing, no rolling). */
const MU_WATER = 0.3;
/**
 * Floats on the sea: each bottom corner carries up to a quarter of its
 * float's buoyancy, reached this deep (m), so a plane its floats can carry
 * rides a few centimetres in.
 */
const FLOAT_SINK = 0.1;
/** Share of a float's length its bottom contacts span (its keel's middle). */
const FLOAT_KEEL = 0.5;
/**
 * A float runs on the water like a wheel, with water drag along the way it
 * runs: FLOAT_ROLL plus FLOAT_V2 per (m/s)^2, at most MU_WATER.
 */
const FLOAT_ROLL = 0.06;
const FLOAT_V2 = 0.0004;
/**
 * Engines cut after a touchdown on the water, the floats settle in and
 * drag this much more (the brakes a float has), so it stops in seconds.
 */
const FLOAT_BRAKE = 0.1;
/** Open water ahead for a takeoff run on floats (m, for `cannotFly`). */
const WATER_RUN = 1000;
/**
 * Slower than this (m/s) with only the sea under it, a plane without floats
 * sinks.
 */
const SEA_REST = 2;
/**
 * In touch with the sea this long without a break, s, a plane without
 * floats has ditched: it sinks. A wing tip brushing the water is clear
 * again well before (the helper flies on while only the sea touches).
 */
const SEA_DITCH = 1;
/**
 * Only the sea under it this long (s) before a plane slower than its stall
 * sinks: a beach-side wheel's land bounce clear for a step is not a ditch.
 */
const SEA_SETTLE = 0.25;
const TAXI_RATE = 0.4; // rad/s of steering on the ground at full roll
/**
 * Most the terrain bends away from its tangent plane, m per m^2 (about
 * 0.036 at worst on the home island; flight.test.ts samples it).
 */
export const TERRAIN_BEND = 0.06;

// Landing.
const TOUCH_SINK = 3.5;
/**
 * Fastest a touchdown counts, m/s, for a plane whose stall is low; one
 * that stalls higher comes down faster on its approach, so its limit is
 * TOUCH_MARGIN over its approach speed (`touchSpeedLimit`).
 */
const TOUCH_SPEED = 35;
const TOUCH_MARGIN = 8;
const TOUCH_LEVEL = 15 * DEG;
const LANDED_SPEED = 0.5;
const APPROACH_RANGE = 600;
const APPROACH_ALIGN = Math.cos(30 * DEG);
const APPROACH_HEIGHT = 120;
const APPROACH_WIDTH = 90;
/**
 * Approach power: the engines push this share of the plane's weight at the
 * approach speed (the starter's propeller about half open), eased to
 * nothing when faster than the approach speed, so a heavy plane or a weak
 * engine gets more throttle and a strong one less.
 */
const APPROACH_PUSH = 0.115;
/**
 * On the auto-approach, a fast plane (a jet, a delta) is slowed toward the
 * approach speed by an invisible airbrake: this much deceleration per m/s
 * too fast, 1/s, up to APPROACH_BRAKE_MAX (m/s^2). A clean plane would
 * otherwise come down the glide path faster than it can touch down.
 */
const APPROACH_BRAKE = 0.4;
const APPROACH_BRAKE_MAX = 2;
/** Approach speed as a multiple of the stall speed. */
const APPROACH_SPEED = 1.4;
const GLIDE = 4 * DEG;
/** Sink (m/s) that starts the auto-approach, and the least that keeps it. */
const APPROACH_LATCH_SINK = 1;
const APPROACH_HOLD_SINK = 0.2;
/** Pitch input above this is the player pulling up: no auto-approach. */
const APPROACH_PULL = 0.2;
/** Least descent the glide path ever asks for, so the approach holds. */
const GLIDE_MIN = 2 * DEG;
/**
 * Where the glide path meets the runway, m past the threshold (clear of the
 * rising shore before it).
 */
const AIM_IN = 120;
/** Fastest sink (m/s) the approach asks for to get down onto its path. */
const PATH_SINK = 5.5;
const CUSHION_AGL = 30;
const CUSHION_SINK = 6;
const APPROACH_SINK = 2;

// After a crash the wreck slides with high friction and, once still for a
// moment, stays put.
const MU_WRECK = 0.9;
const WRECK_STILL = 0.2;
const WRECK_SETTLE = 0.5;

// Safety limits so nothing ever goes NaN or explodes.
const MAX_OMEGA = 5;
const MAX_ACCEL = 30 * G;
const MAX_ANG_ACCEL = 60;

/**
 * What touches the ground at a contact point: landing gear (wheels, rough
 * wheels that roll on grass as on a runway, a skid, a float: on land the
 * last two slide like skis, on the sea a float runs like a wheel) or any
 * other part (it scrapes).
 */
type Gear = "wheel" | "rough" | "skid" | "float" | null;

interface ContactPoint {
  /** Plane-local. */
  p: Vec3;
  gear: Gear;
  /** Index of its part in the parts list. */
  part: number;
}

/** What only changes when the parts change. */
interface Geometry {
  contacts: ContactPoint[];
  /** Furthest contact point from the plane origin. */
  radius: number;
  /** Origin height above the ground when resting on the lowest points. */
  rest: number;
  /**
   * The wings' stall angle, rad: area-weighted over the flat surfaces (14
   * degrees for ordinary wings, more for a delta). The helper flies short
   * of it; `liftK` is the lift there.
   */
  stall: number;
  /** Lift per (m/s)^2 at the stall from every flat-ish surface. */
  liftK: number;
  /**
   * Lift per (m/s)^2 the wings (not the tail) make with the nose at the
   * takeoff rotation: what the plane can lift off with.
   */
  rotateK: number;
  /** Drag per (m/s)^2 on the takeoff roll, roughly. */
  dragK: number;
  /** Static thrust along the nose from props and from jets, N. */
  prop: number;
  jet: number;
  /** Litres per second at full throttle. */
  burn: number;
  /** Every float's buoyancy together, N (0: no floats). */
  buoyancy: number;
  /** How much the tail steadies it (see `steadiness`), full tanks. */
  steady: { pitch: number; yaw: number };
  /**
   * The build's own roll torque at its lift-off speed and the takeoff
   * rotation, over what the helper may hold (HELPER_CAP on x), full tanks.
   */
  rollPull: number;
}

const geoCache = new WeakMap<ResolvedPart[], Geometry>();

function geometryOf(parts: ResolvedPart[]): Geometry {
  const hit = geoCache.get(parts);
  if (hit) return hit;
  const contacts: ContactPoint[] = [];
  let flatArea = 0;
  let flatStall = 0;
  for (const r of parts) {
    const s = r.def.surface;
    const frame = surfaceOf(r);
    if (!s || !frame || Math.abs(frame.normal.y) < 0.7) continue;
    flatArea += s.area;
    flatStall += s.area * stallOf(s);
  }
  const stall = flatArea > 0 ? flatStall / flatArea : STALL;
  let liftK = 0;
  let rotateK = 0;
  let drag = 0;
  let prop = 0;
  let jet = 0;
  let burn = 0;
  let buoyancy = 0;
  const upAtRotate = v3(Math.sin(ROTATE_PITCH), Math.cos(ROTATE_PITCH), 0);
  const airAtRotate = v3(-Math.cos(ROTATE_PITCH), Math.sin(ROTATE_PITCH), 0);
  for (let i = 0; i < parts.length; i++) {
    const r = parts[i];
    const box = partBox(r);
    const h = box.half;
    const def = r.def;
    // The bottom of a part's box is its gear, if it is gear.
    const bottom: Gear = def.wheel
      ? def.wheel.rough
        ? "rough"
        : "wheel"
      : def.skid
        ? "skid"
        : def.float
          ? "float"
          : null;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const gear = sy < 0 ? bottom : null;
          // Wheels stand a little inside their box's width; a float rides
          // on the middle of its keel (its step), so it rocks back onto it
          // to lift off as a float plane does.
          const inset = def.wheel && gear ? 0.85 : 1;
          const keel = def.float && gear ? FLOAT_KEEL : 1;
          const local = v3(sx * h.x * keel, sy * h.y, sz * h.z * inset);
          contacts.push({
            p: add(box.centre, qRotate(box.rot, local)),
            gear,
            part: i,
          });
        }
    const s = r.def.surface;
    const frame = surfaceOf(r);
    if (s && frame) {
      liftK +=
        0.5 *
        AIR *
        s.area *
        liftCoefficient(stall, s.aspect, stallOf(s)) *
        Math.abs(frame.normal.y);
    }
    drag += r.def.dragArea + (s ? 0.03 * s.area : 0);
    buoyancy += def.float?.buoyancy ?? 0;
    if (s && r.def.group === "wings") {
      rotateK += dot(surfaceForce(s, r, airAtRotate), upAtRotate);
    }
    const e = r.def.engine;
    const dir = engineDirOf(r);
    if (e && dir) {
      burn += e.burn;
      if (e.kind === "prop") prop += e.thrust * dir.x;
      else jet += e.thrust * dir.x;
    }
  }
  let radius = 0;
  let low = 0;
  for (const c of contacts) {
    radius = Math.max(radius, len(c.p));
    low = Math.min(low, c.p.y);
  }
  const full = massProps(parts, totalFuel(parts), 0);
  let rollPull = 0;
  if (rotateK > 0 && full.mass > 1e-6) {
    const v = Math.sqrt((full.mass * G) / rotateK);
    const pull = aeroLoads(
      parts,
      full,
      scale(airAtRotate, -v),
      v3(0, 0, 0),
      0,
      false
    ).torque.x;
    rollPull = Math.abs(pull) / (HELPER_CAP * full.inertia[0] * HELPER_ACCEL);
  }
  const g: Geometry = {
    contacts,
    radius,
    rest: -low,
    stall,
    liftK,
    rotateK: Math.max(rotateK, 0),
    dragK: 0.5 * AIR * drag,
    prop,
    jet,
    burn,
    buoyancy,
    steady: steadiness(parts, full),
    rollPull,
  };
  geoCache.set(parts, g);
  return g;
}

/** Tail volume: area x arm behind the COM, flat (pitch) and upright (yaw). */
function tailVolume(
  parts: ResolvedPart[],
  mp: MassProps
): { pitch: number; yaw: number } {
  let pitch = 0;
  let yaw = 0;
  for (const p of parts) {
    const s = p.def.surface;
    const frame = surfaceOf(p);
    if (!s || !frame) continue;
    const arm = mp.com.x - p.pos.x;
    if (arm <= 0) continue;
    pitch += s.area * arm * Math.abs(frame.normal.y);
    yaw += s.area * arm * Math.abs(frame.normal.z);
  }
  return { pitch, yaw };
}

let starterVolume: { pitch: number; yaw: number } | null = null;

/**
 * How much the tail steadies the plane, 0..1 on each axis: its tail volume
 * (the area of the surfaces behind the centre of mass times how far
 * behind; flat ones for pitch, upright ones for yaw) over the starter
 * plane's, capped at 1. 0 = no tail surface, 1 = the starter's tail or
 * more. From the surfaces' geometry only, so any new tail part counts.
 */
export function steadiness(
  parts: ResolvedPart[],
  mp: MassProps
): { pitch: number; yaw: number } {
  if (!starterVolume) {
    const ref = layout(starterPlane("steadiness", 0).parts);
    starterVolume = tailVolume(ref, massProps(ref, totalFuel(ref), 0));
  }
  const v = tailVolume(parts, mp);
  return {
    pitch: clamp(v.pitch / Math.max(starterVolume.pitch, 1e-6), 0, 1),
    yaw: clamp(v.yaw / Math.max(starterVolume.yaw, 1e-6), 0, 1),
  };
}

function mulM(m: Mat3, v: Vec3): Vec3 {
  return v3(
    m[0] * v.x + m[1] * v.y + m[2] * v.z,
    m[3] * v.x + m[4] * v.y + m[5] * v.z,
    m[6] * v.x + m[7] * v.y + m[8] * v.z
  );
}

const clamp = (x: number, lo: number, hi: number): number =>
  x < lo ? lo : x > hi ? hi : x;
const finite = (v: Vec3): boolean =>
  Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
const finiteOr0 = (v: Vec3): Vec3 => (finite(v) ? v : v3(0, 0, 0));
function capLen(v: Vec3, max: number): Vec3 {
  if (!finite(v)) return v3(0, 0, 0);
  const l = len(v);
  return l > max ? scale(v, max / l) : v;
}
function wrap(a: number): number {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Heading angle about +y: 0 along +x, positive toward +z. */
function headingQuat(heading: number): Quat {
  return qFromAxisAngle(v3(0, 1, 0), -heading);
}

export interface Attitude {
  fwd: Vec3;
  up: Vec3;
  right: Vec3;
  pitch: number;
  bank: number;
  heading: number;
}

export function attitudeOf(rot: Quat): Attitude {
  const fwd = qRotate(rot, v3(1, 0, 0));
  const up = qRotate(rot, v3(0, 1, 0));
  const right = qRotate(rot, v3(0, 0, 1));
  return {
    fwd,
    up,
    right,
    pitch: Math.asin(clamp(fwd.y, -1, 1)),
    bank: Math.atan2(-right.y, up.y),
    heading: Math.atan2(fwd.z, fwd.x),
  };
}

function totalFuel(parts: ResolvedPart[]): number {
  let f = 0;
  for (const p of parts) f += p.def.fuel ?? 0;
  return f;
}

/**
 * On the spawn (or `opts.start`), wheels (or belly) on the runway, full
 * tanks, still, carrying `opts.cargoUnits` (as many as the holds take).
 */
export function createFlight(
  design: PlaneDesign,
  world: World,
  opts?: { start?: Start; cargoUnits?: number }
): FlightState {
  const parts = layout(design.parts);
  const fuelMax = totalFuel(parts);
  const cargoKg =
    Math.min(Math.max(opts?.cargoUnits ?? 0, 0), cargoCapacity(parts)) *
    CARGO_UNIT_KG;
  const mp = massProps(parts, fuelMax, cargoKg);
  const geo = geometryOf(parts);
  const sp = opts?.start ?? world.spawn;
  const ground = surfaceAt(world, sp.pos.x, sp.pos.z);
  return {
    t: 0,
    pos: v3(sp.pos.x, ground + geo.rest, sp.pos.z),
    vel: v3(0, 0, 0),
    rot: headingQuat(sp.heading),
    omega: v3(0, 0, 0),
    parts,
    mp,
    fuel: fuelMax,
    fuelMax,
    phase: "rolling",
    groundTime: 0,
    airborneOnce: false,
    outOfBounds: false,
    debris: [],
    throttle: 0,
    braking: false,
    onGround: true,
    approach: null,
    cargoKg,
    rollTime: 0,
    mpFuel: fuelMax,
    fuelOut: false,
    trim: 0,
    settled: false,
    atSpeedTime: 0,
    seaTime: 0,
    clever: newCleverState(),
  };
}

/**
 * Could `takeOff` get it moving again? On a runway the tanks refill, so an
 * engine is enough; on the sea or in a field it keeps the fuel it has. Or
 * a booster not yet lit, or balloons. False: it can only fly again from
 * the start.
 */
export function canTakeOffAgain(s: FlightState, world: World): boolean {
  const geo = geometryOf(s.parts);
  const c = add(s.pos, qRotate(s.rot, s.mp.com));
  const fuel = onRunway(world, c.x, c.z) ? s.fuelMax : s.fuel;
  if (geo.prop + geo.jet > 0 && fuel > 0) return true;
  if (balloonsLift(s.parts) > 0) return true;
  return s.parts.some(
    (p) => p.def.booster && !(p.placed.uid in s.clever.boosterLeft)
  );
}

/**
 * From `landed`: on a runway, lined up again at its start (facing the way
 * it was rolling, like the spawn), full tanks; on the sea or in a field,
 * the roll starts again where it stopped, facing the way it points, with
 * the fuel it has. Engines on, and a used parachute is packed again.
 */
export function takeOff(s: FlightState, world: World): void {
  if (s.phase !== "landed") return;
  const c = add(s.pos, qRotate(s.rot, s.mp.com));
  const r = onRunway(world, c.x, c.z);
  if (!r) {
    // Level, where it is (lifted clear if that would put it in the
    // ground; the sea holds it on its floats as it floats now).
    s.rot = headingQuat(attitudeOf(s.rot).heading);
    if (world.heightAt(c.x, c.z) >= world.seaLevel) {
      const rest = world.heightAt(s.pos.x, s.pos.z) + geometryOf(s.parts).rest;
      if (s.pos.y < rest) s.pos = v3(s.pos.x, rest, s.pos.z);
    }
  } else {
    const fwd = attitudeOf(s.rot).fwd;
    const dir =
      fwd.x * Math.cos(r.heading) + fwd.z * Math.sin(r.heading) >= 0 ? 1 : -1;
    const u = -dir * (r.length / 2 - LINE_UP_IN);
    const x = r.centre.x + u * Math.cos(r.heading);
    const z = r.centre.z + u * Math.sin(r.heading);
    const geo = geometryOf(s.parts);
    s.pos = v3(x, surfaceAt(world, x, z) + geo.rest, z);
    s.rot = headingQuat(r.heading + (dir < 0 ? Math.PI : 0));
  }
  s.vel = v3(0, 0, 0);
  s.omega = v3(0, 0, 0);
  if (r) {
    s.fuel = s.fuelMax;
    s.fuelOut = false;
  }
  refreshMass(s);
  s.clever.chuteOpen = false;
  s.clever.chuteOpenness = 0;
  s.phase = "rolling";
  s.braking = false;
  s.groundTime = 0;
  s.rollTime = 0;
  s.atSpeedTime = 0;
  s.seaTime = 0;
  s.trim = 0;
  s.airborneOnce = false;
  s.approach = null;
}

interface ApproachInfo {
  runway: Runway;
  dir: number;
  /** Distance along the approach, 0 at the threshold, negative before it. */
  along: number;
  /** Metres right of the centreline (seen flying in). */
  cross: number;
  /** Heading of the runway as flown. */
  heading: number;
}

function approachOf(
  world: World,
  c: Vec3,
  fwd: Vec3,
  only?: { runway: string; dir: number }
): ApproachInfo | null {
  const fh = len(v3(fwd.x, 0, fwd.z));
  if (fh < 1e-6) return null;
  for (const r of world.runways) {
    if (only && only.runway !== r.id) continue;
    const ca = Math.cos(r.heading);
    const sa = Math.sin(r.heading);
    const along = (fwd.x * ca + fwd.z * sa) / fh;
    if (Math.abs(along) < APPROACH_ALIGN) continue;
    const dir = along > 0 ? 1 : -1;
    if (only && only.dir !== dir) continue;
    const { u, v } = runwayFrame(r, c.x, c.z);
    const a = dir * u + r.length / 2;
    if (a < -APPROACH_RANGE || a > r.length) continue;
    if (Math.abs(v) > APPROACH_WIDTH) continue;
    if (c.y - r.centre.y > APPROACH_HEIGHT) continue;
    return {
      runway: r,
      dir,
      along: a,
      cross: dir * v,
      heading: wrap(r.heading + (dir < 0 ? Math.PI : 0)),
    };
  }
  return null;
}

interface ContactResult {
  force: Vec3;
  torque: Vec3;
  any: boolean;
  /** Some landing gear (wheels, a skid) is on land. */
  wheel: boolean;
  /**
   * Rolling friction of the gear on land (mean over its points, brakes
   * off), for the takeoff check; MU_SLIDE with none.
   */
  rollMu: number;
  /** Some point is in the sea. */
  sea: boolean;
  /** Some float is on the sea (running on it like gear). */
  floats: boolean;
  /** Some point is on land (not the sea). */
  land: boolean;
  /** Lowest point's height above the surface (negative: pressed in). */
  clearance: number;
}

interface Hit {
  /** COM to the point, world axes. */
  arm: Vec3;
  n: Vec3;
  depth: number;
  /** World velocity of the point. */
  vp: Vec3;
  gear: Gear;
  part: number;
  /** Pressed into the sea rather than the land. */
  sea: boolean;
}

interface Touch {
  hits: Hit[];
  /**
   * Points of a plane riding on its floats dipping into the sea (a
   * propeller, a tail, a wing tip): no support and no ditch, but a real hit
   * there is still judged (`step`).
   */
  dips: Hit[];
  /** Lowest point's height above the surface (negative: pressed in). */
  clearance: number;
}

/**
 * Every contact point pressed into the ground or sea this step. `afloat`:
 * the floats can carry the plane (see `floatsCarry`).
 */
function touching(
  s: FlightState,
  world: World,
  geo: Geometry,
  c: Vec3,
  omegaW: Vec3,
  afloat: boolean
): Touch {
  const out: Touch = { hits: [], dips: [], clearance: Infinity };
  // Far above everything: skip the per-point work.
  const below = surfaceAt(world, s.pos.x, s.pos.z);
  const gap = s.pos.y - geo.radius - below;
  if (gap > geo.radius + 2) {
    out.clearance = gap;
    return out;
  }
  // The terrain near the plane, as its tangent plane plus a bend allowance:
  // a corner above that cannot touch, so it skips the full height lookup.
  const hT = world.heightAt(c.x, c.z);
  const gx = (world.heightAt(c.x + 0.5, c.z) - hT) / 0.5;
  const gz = (world.heightAt(c.x, c.z + 0.5) - hT) / 0.5;
  for (const cp of geo.contacts) {
    const arm = qRotate(s.rot, sub(cp.p, s.mp.com));
    const pw = add(c, arm);
    const dx = pw.x - c.x;
    const dz = pw.z - c.z;
    const bound =
      Math.max(
        world.seaLevel,
        hT + gx * dx + gz * dz + TERRAIN_BEND * (dx * dx + dz * dz)
      ) + 0.05;
    if (pw.y > bound) {
      out.clearance = Math.min(out.clearance, pw.y - bound);
      continue;
    }
    const land = world.heightAt(pw.x, pw.z);
    const depth = Math.max(land, world.seaLevel) - pw.y;
    // A plane its floats can carry rides on them in the sea: nothing else
    // holds it there (wheels tuck up, a propeller or a tail just dips).
    const dip = afloat && cp.gear !== "float" && land < world.seaLevel;
    if (!dip && -depth < out.clearance) out.clearance = -depth;
    if (depth <= 0) continue;
    (dip ? out.dips : out.hits).push({
      arm,
      n: normalAt(world, pw.x, pw.z),
      depth,
      vp: add(s.vel, cross(omegaW, arm)),
      gear: cp.gear,
      part: cp.part,
      sea: land < world.seaLevel,
    });
  }
  return out;
}

function groundContact(
  s: FlightState,
  world: World,
  touch: Touch,
  c: Vec3,
  fwd: Vec3,
  push: Vec3,
  wreck: boolean
): ContactResult {
  const out: ContactResult = {
    force: v3(0, 0, 0),
    torque: v3(0, 0, 0),
    any: false,
    wheel: false,
    rollMu: MU_SLIDE,
    sea: false,
    floats: false,
    land: false,
    clearance: touch.clearance,
  };
  if (touch.hits.length === 0) return out;
  out.any = true;
  const m = s.mp.mass;
  const k = (m * G) / (SAG * SUPPORT);
  const cDamp = 2 * DAMPING * Math.sqrt((k * m) / SUPPORT);
  const conj = qConj(s.rot);
  const runway = onRunway(world, c.x, c.z) !== null;
  const share = 1 / touch.hits.length;
  let gearMu = 0;
  let gearHits = 0;
  for (const h of touch.hits) {
    const rnB = qRotate(conj, cross(h.arm, h.n));
    const meff = 1 / (1 / m + dot(rnB, mulM(s.mp.invInertia, rnB)));
    const vn = dot(h.vp, h.n);
    const float = h.sea && h.gear === "float" && !wreck;
    let fn = k * h.depth - cDamp * vn;
    if (float) {
      // Buoyancy, not a hard surface: a quarter of its float's for each
      // bottom corner, full at FLOAT_SINK deep.
      const full = (s.parts[h.part].def.float?.buoyancy ?? 0) / 4;
      const kf = full / FLOAT_SINK;
      fn =
        Math.min(kf * h.depth, full) -
        2 * DAMPING * Math.sqrt((kf * m) / SUPPORT) * vn;
    }
    const most = Math.min(
      (meff * (SEPARATE - vn)) / STEP,
      (m * MAX_ACCEL) / SUPPORT
    );
    fn = clamp(fn, 0, Math.max(most, 0));
    let f = scale(h.n, fn);
    const vt = sub(h.vp, scale(h.n, vn));
    // Friction: whatever holds the point still this step against its own
    // motion and its share of the push, up to mu times the load.
    const stopMass = meff * share;
    const pushT = scale(sub(push, scale(h.n, dot(push, h.n))), share);
    const need = scale(add(scale(vt, stopMass / STEP), pushT), -1);
    if (h.sea) out.sea = true;
    else out.land = true;
    if (float) {
      // Runs on the water like a wheel, with water drag, steered by its
      // length like a keel.
      out.floats = true;
      const rollDir = sub(fwd, scale(h.n, dot(fwd, h.n)));
      const rl = len(rollDir);
      const roll = rl > 1e-6 ? scale(rollDir, 1 / rl) : v3(1, 0, 0);
      const side = cross(h.n, roll);
      const v = dot(h.vp, roll);
      const mu = Math.min(
        FLOAT_ROLL + FLOAT_V2 * v * v + (s.braking ? FLOAT_BRAKE : 0),
        MU_WATER
      );
      gearMu += FLOAT_ROLL;
      gearHits++;
      const fr = clamp(dot(need, roll), -mu * fn, mu * fn);
      const fs = clamp(dot(need, side), -MU_SIDE * fn, MU_SIDE * fn);
      f = add(f, add(scale(roll, fr), scale(side, fs)));
    } else if (h.gear && !wreck && !h.sea) {
      out.wheel = true;
      const rollDir = sub(fwd, scale(h.n, dot(fwd, h.n)));
      const rl = len(rollDir);
      const roll = rl > 1e-6 ? scale(rollDir, 1 / rl) : v3(1, 0, 0);
      const side = cross(h.n, roll);
      // Nose up or down against the ground under this point, not the
      // world: rolling down a slope is not tipping over.
      const nose = Math.asin(clamp(dot(fwd, h.n), -1, 1));
      const mu = gearFriction(h.gear, runway, s.braking, nose);
      gearMu += gearFriction(h.gear, runway, false, 0);
      gearHits++;
      const fr = clamp(dot(need, roll), -mu * fn, mu * fn);
      const fs = clamp(dot(need, side), -MU_SIDE * fn, MU_SIDE * fn);
      f = add(f, add(scale(roll, fr), scale(side, fs)));
    } else {
      // Water only drags anything but a float.
      const nl = len(need);
      const most = (wreck ? MU_WRECK : h.sea ? MU_WATER : MU_SLIDE) * fn;
      f = add(f, nl > most ? scale(need, most / nl) : need);
    }
    out.force = add(out.force, f);
    out.torque = add(out.torque, cross(h.arm, f));
  }
  if (gearHits > 0) out.rollMu = gearMu / gearHits;
  return out;
}

/**
 * Friction along the way it rolls for one gear point on land. The brakes
 * let go as the nose dips (`pitch` past NOSE_HOLD), so a plane
 * with its engines out front rolls on instead of tipping onto its nose.
 */
function gearFriction(
  gear: NonNullable<Gear>,
  runway: boolean,
  braking: boolean,
  pitch: number
): number {
  if (gear === "skid" || gear === "float") return MU_SKID;
  const roll = runway || gear === "rough" ? MU_ROLL_RUNWAY : MU_ROLL_GRASS;
  if (!braking) return roll;
  const hold = clamp(1 + (pitch + NOSE_HOLD) / NOSE_DIP, 0, 1);
  return roll + (MU_BRAKE - roll) * hold;
}

/**
 * Nose-wheel steering on a runway: a gentle yaw rate toward the runway's
 * heading (the way the plane already points along it), easing back to the
 * centreline, so a lopsided plane rolls straight. 0 off a runway.
 */
function runwayHold(world: World, c: Vec3, att: Attitude): number {
  const r = onRunway(world, c.x, c.z);
  if (!r) return 0;
  const along =
    att.fwd.x * Math.cos(r.heading) + att.fwd.z * Math.sin(r.heading);
  const dir = along >= 0 ? 1 : -1;
  const heading = r.heading + (dir < 0 ? Math.PI : 0);
  const right = dir * runwayFrame(r, c.x, c.z).v;
  const aim = heading - clamp(right * 0.03, -10 * DEG, 10 * DEG);
  return clamp(1.5 * wrap(aim - att.heading), -TAXI_RATE, TAXI_RATE);
}

/**
 * The helper's torque, plane-local. It tracks wanted body rates that would
 * bring bank and climb to what the finger asks (and turn the nose with the
 * bank, like a coordinated turn), capped per axis by HELPER_CAP.
 */
function helperTorque(
  s: FlightState,
  att: Attitude,
  rates: { bank: number; pitch: number; yaw: number; slip: number },
  trimming: boolean,
  finger: { roll: number; buildRoll: number },
  steady: { pitch: number; yaw: number }
): Vec3 {
  const sp = Math.sin(att.pitch);
  const cp = Math.cos(att.pitch);
  const sb = Math.sin(att.bank);
  const cb = Math.cos(att.bank);
  // Euler rates to body rates (bank about x, pitch about z, yaw nose-right
  // is about -y).
  const wx = rates.bank - rates.yaw * sp;
  const wz = rates.pitch * cb + rates.yaw * cp * sb;
  const wy = -(-rates.pitch * sb + rates.yaw * cp * cb);
  const I = s.mp.inertia;
  // Like a real plane's controls, the helper gets stronger with speed past
  // HELPER_FULL_SPEED (with the air pushing on it, as the build's own
  // torques do), so a jet at full power is held as the starter is.
  const authority = clamp(
    (len(s.vel) / HELPER_FULL_SPEED) ** 2,
    1,
    AUTHORITY_MAX
  );
  // The weathervane's body yaw rate (`slip`, see step): a spring at the
  // full gain whatever the tail, so the nose always swings back into the
  // air; only the damping (rate tracking) below comes with the tail. It
  // stiffens with speed as the fin it stands in for would, so a fast plane
  // with no fin still fishtails (quicker) instead of the air's own damping
  // smoothing it out.
  const wySlip = -rates.slip * cp * cb * authority;
  // Pitch and yaw: the tail's share of the gain and the cap (roll keeps
  // HELPER_CAP, so a lopsided plane still pulls as before).
  const kYaw = UNSTEADY_FLOOR + (1 - UNSTEADY_FLOOR) * steady.yaw;
  const kPitch = UNSTEADY_FLOOR + (1 - UNSTEADY_FLOOR) * steady.pitch;
  const caps = [I[0], I[4] * kYaw, I[8] * kPitch].map(
    (i) => HELPER_CAP * i * HELPER_ACCEL * authority
  );
  // Pitch only: a trim that builds up holds the climb against the tail's
  // stability. Roll and yaw get none, so a lopsided plane still pulls.
  if (trimming) {
    s.trim += I[8] * TRIM_GAIN * authority * (wz - s.omega.z) * STEP;
    s.trim = clamp(s.trim, -caps[2], caps[2]);
  } else {
    s.trim = 0;
  }
  // The finger always steers: while it asks for bank, the helper may also
  // cancel that share of the build's own roll torque (`buildRoll`, the aero
  // torque about x), on top of its capped part. Hands off, nothing is
  // cancelled, so a lopsided plane still pulls.
  const share = Math.abs(finger.roll);
  const capX = caps[0] + share * Math.abs(finger.buildRoll);
  return v3(
    clamp(
      -share * finger.buildRoll + I[0] * RATE_GAIN * (wx - s.omega.x),
      -capX,
      capX
    ),
    clamp(
      I[4] * RATE_GAIN * (kYaw * (wy - s.omega.y) + wySlip),
      -caps[1],
      caps[1]
    ),
    clamp(
      s.trim + I[8] * kPitch * RATE_GAIN * (wz - s.omega.z),
      -caps[2],
      caps[2]
    )
  );
}

/**
 * One fixed step of STEP seconds; mutates `s`. Ground: wheels roll (rough
 * ones on grass as on a runway), skids and floats on land slide like skis,
 * other parts scrape. Liftoff once nothing touches and the lowest point is
 * clear; touchdown on that gear, slow and level, cuts the engines and
 * brakes; stopped
 * on a runway is `landed` (tanks refilled). `groundTime` counts seconds on
 * the ground without a way into the air (too slow for the runway left, off
 * the runway, rolling backwards, pulled over by its own wings, banked past
 * ROLL_BANK, creeping slower than CREEP_RATE m/s per second rolled, or at
 * its lift-off speed for AT_SPEED_GIVE_UP s without lifting off); 4 of them
 * make `stuck`. A part that hits harder than its
 * strength tears off first (sim/damage.ts); a hard hit to the cockpit, a
 * hit on the sea faster than WATER_HIT, or coming to rest in the sea
 * without floats that carry it is a crash, after which the wreck and its
 * debris fall, slide and settle on their own, inputs ignored. The air is
 * bumpy (sim/gust.ts): the tail (`steadiness`) is what keeps the plane
 * steady in it. The clever parts (sim/clever.ts) work from their buttons
 * (`input.actions`): a balloon lifts, boosters push and drop off, a
 * parachute brings the plane down anywhere (any touch under it slower than
 * CHUTE_SAFE_SINK is safe, and stopped is `landed`); floats run on the sea
 * like wheels, and stopped on them there is `landed` too (no refuel).
 */
export function step(
  s: FlightState,
  input: FlightInput,
  world: World
): FlightEvent[] {
  const events: FlightEvent[] = [];
  // A settled wreck stays put; its debris may still be falling.
  if ((s.phase === "crashed" && s.settled) || !(s.mp.mass > 1e-6)) {
    s.t += STEP;
    advanceDebris(s, world);
    return events;
  }
  // Clever buttons first, so a press acts this very step.
  for (const kind of input.actions ?? []) {
    const lit = Object.keys(s.clever.boosterLeft).length;
    const open = s.clever.chuteOpen;
    pressClever(s, kind);
    if (Object.keys(s.clever.boosterLeft).length > lit)
      events.push({ type: "boost" });
    if (s.clever.chuteOpen && !open) events.push({ type: "chute" });
  }
  let geo = geometryOf(s.parts);
  // Nothing else to push it (no engine with fuel): boosters light by
  // themselves as the takeoff roll starts. A plane with engines keeps them
  // for the button.
  if (
    s.phase === "rolling" &&
    !s.airborneOnce &&
    !s.braking &&
    s.rollTime === 0 &&
    !(geo.prop + geo.jet > 0 && s.fuel > 0)
  ) {
    const lit = Object.keys(s.clever.boosterLeft).length;
    pressClever(s, "booster");
    if (Object.keys(s.clever.boosterLeft).length > lit)
      events.push({ type: "boost" });
  }
  // Damage first: a part that hits too hard is gone before the ground
  // pushes back on it, and the rest flies on without it this very step.
  // Under an open parachute a gentle touch on any part is safe.
  const touchNow = () =>
    touching(
      s,
      world,
      geo,
      comOf(s),
      qRotate(s.rot, s.omega),
      floatsCarry(s, geo, world)
    );
  let touch = touchNow();
  // A dip only counts as a hit when it is a real one (a wing knifing in).
  const hard = touch.dips.map(impactOf).filter((h) => h.speed > WATER_HIT);
  if (s.phase !== "crashed" && touch.hits.length + hard.length > 0) {
    const before = s.parts;
    const chute = s.clever.chuteOpen;
    const impacts = [...touch.hits.map(impactOf), ...hard].filter(
      (h) => !(chute && h.speed < CHUTE_SAFE_SINK)
    );
    events.push(...applyImpacts(s, impacts));
    if (s.parts !== before) {
      geo = geometryOf(s.parts);
      touch = touchNow();
    }
  }
  // After a crash the wreck tumbles and slides on its own: no engines, no
  // helper, no inputs, no phases.
  const wreck = s.phase === "crashed";
  const m = s.mp.mass;
  const inRoll = clamp(Number.isFinite(input.roll) ? input.roll : 0, -1, 1);
  const inPitch = clamp(Number.isFinite(input.pitch) ? input.pitch : 0, -1, 1);

  const att = attitudeOf(s.rot);
  const com = s.mp.com;
  const c = comOf(s);
  const conj = qConj(s.rot);
  const velBody = qRotate(conj, s.vel);
  const speed = len(s.vel);
  /** How fast it was coming down before the ground pushed back. */
  const sink = -s.vel.y;
  const chuteOpen = !wreck && s.clever.chuteOpen;
  // What the wings must hold up: the weight less the balloons' lift.
  const altitude = c.y - world.seaLevel;
  const lifted = wreck ? 0 : balloonLift(s, altitude);
  const weight = Math.max(m * G - lifted, 0);

  // Engines.
  const engineOn = !wreck && s.fuel > 0 && !s.braking && s.phase !== "stuck";
  // Under an open parachute the engines idle.
  let throttle = engineOn && !chuteOpen ? 1 : 0;
  if (engineOn && !chuteOpen && s.approach && s.vel.y < 0) {
    const vApp = APPROACH_SPEED * stallSpeed(geo, weight);
    const most = geo.prop * propShare(vApp) + geo.jet;
    const power = most > 0 ? clamp((APPROACH_PUSH * m * G) / most, 0, 1) : 1;
    // Slower than the approach speed (a delta high on its wing), it opens
    // up toward full power to hold it.
    throttle =
      power * clamp((vApp + 5 - speed) / 5, 0, 1) +
      (1 - power) * clamp((vApp - speed) / 5, 0, 1);
  }
  s.throttle = throttle;

  // Forces: aero (plane-local) in the bumpy air, gravity, ground (world).
  // The bumps come in with speed and only while under way, so a plane
  // standing still (stuck, landed, a wreck) never creeps in the wind.
  const bumpy =
    wreck || s.braking || s.phase === "stuck"
      ? 0
      : clamp(speed / GUST_FULL_SPEED, 0, 1);
  const wind = (r: Vec3): Vec3 =>
    bumpy > 0
      ? scale(qRotate(conj, gust(s.t, add(c, qRotate(s.rot, r)))), bumpy)
      : v3(0, 0, 0);
  const aero = aeroLoads(
    s.parts,
    s.mp,
    velBody,
    s.omega,
    throttle,
    engineOn,
    wind
  );
  const clever = wreck
    ? { force: v3(0, 0, 0), torque: v3(0, 0, 0) }
    : cleverLoads(s, velBody, altitude);
  let force = add(
    qRotate(s.rot, add(aero.force, clever.force)),
    v3(0, -m * G, 0)
  );
  let torqueB = add(aero.torque, clever.torque);
  const ground = groundContact(s, world, touch, c, att.fwd, force, wreck);
  s.onGround = ground.any;
  force = add(force, ground.force);
  torqueB = add(torqueB, qRotate(conj, ground.torque));

  // Heights for the helper: lowest point above ground, looking ahead too.
  const ahead = add(c, scale(s.vel, 3));
  const floor = Math.max(
    surfaceAt(world, c.x, c.z),
    surfaceAt(world, ahead.x, ahead.z)
  );
  const agl = s.pos.y - geo.rest - floor;

  // Auto-approach: only while lined up, low, within reach of a runway's
  // threshold, coming down and not pulled up; let go the moment any of
  // those stops (the glide path itself always sinks, so it holds). None
  // under a parachute.
  if (s.phase === "flying" && !chuteOpen) {
    if (s.approach) {
      const a = approachOf(world, c, att.fwd, s.approach);
      if (!a || s.vel.y > -APPROACH_HOLD_SINK || inPitch > APPROACH_PULL)
        s.approach = null;
    } else {
      const a = approachOf(world, c, att.fwd);
      if (
        a &&
        a.along < 0 &&
        s.vel.y < -APPROACH_LATCH_SINK &&
        inPitch <= APPROACH_PULL
      )
        s.approach = { runway: a.runway.id, dir: a.dir };
    }
  } else {
    s.approach = null;
  }

  // The helper's wishes (none once stuck: it has given up, and a helper
  // pushing on a stopped plane only makes it creep).
  if (!wreck && s.phase !== "stuck") {
    let wantBankRate = 0;
    let wantPitchRate = 0;
    let wantYawRate = 0;
    let wantSlipRate = 0;
    // Only the sea touching (a wing tip brushing it, say) is still flying:
    // the air helper and the finger keep working, so a pull-up lifts the
    // tip clear. Floats on the sea are on a surface, like wheels on land.
    const onLand = ground.land || ground.floats;
    let trimming = !onLand;
    if (onLand && !s.airborneOnce) {
      // Takeoff roll: hold wings level, rotate once there is nearly enough
      // speed to fly, steer with roll like a nosewheel.
      const vs = stallSpeed(geo, weight);
      const fwdSpeed = dot(s.vel, att.fwd);
      const rotating = fwdSpeed > 0.9 * vs;
      const want = rotating ? ROTATE_PITCH : 0;
      trimming = rotating;
      wantPitchRate = clamp(
        1.5 * (want - att.pitch),
        -MAX_PITCH_RATE,
        MAX_PITCH_RATE
      );
      wantBankRate = clamp(-2 * att.bank, -MAX_ROLL_RATE, MAX_ROLL_RATE);
      wantYawRate = inRoll * TAXI_RATE + runwayHold(world, c, att);
    } else if (onLand) {
      // Rolling out after a touchdown (or settled somewhere): keep straight,
      // and level: the trim builds against the brakes and the wings' pull,
      // so big wings or a heavy nose don't tip it slowly onto its nose.
      wantPitchRate = clamp(-1.5 * att.pitch, -MAX_PITCH_RATE, MAX_PITCH_RATE);
      trimming = true;
      wantBankRate = clamp(-2 * att.bank, -MAX_ROLL_RATE, MAX_ROLL_RATE);
      wantYawRate = inRoll * TAXI_RATE + runwayHold(world, c, att);
    } else if (chuteOpen) {
      // Under the parachute: wings level (the finger may bank gently), the
      // nose held a little up, turning with the bank.
      wantPitchRate = clamp(
        1.5 * (CHUTE_PITCH - att.pitch),
        -MAX_PITCH_RATE,
        MAX_PITCH_RATE
      );
      trimming = true;
      wantBankRate = clamp(
        2 * (inRoll * CHUTE_BANK - att.bank),
        -MAX_ROLL_RATE,
        MAX_ROLL_RATE
      );
      wantYawRate =
        (G * Math.tan(clamp(att.bank, -BANK_CLAMP, BANK_CLAMP))) /
        Math.max(speed, 15);
      // A heavy plane falls faster under it: the ground cushion holds it
      // under CHUTE_SINK near the ground, so the touch is always safe.
      if (agl < CUSHION_AGL && -s.vel.y > CHUTE_SINK) {
        const up = Math.min(4 * (-s.vel.y - CHUTE_SINK), 1.5 * G) * m;
        force = add(force, v3(0, up, 0));
      }
    } else {
      let bankWant = inRoll * WANT_BANK;
      let climbWant = inPitch * WANT_PITCH;
      // Flying, the helper steers the climb (the path); floating slowly
      // under balloons the path means nothing (straight up or down), so
      // it holds the nose's attitude instead. Only balloons make a plane
      // float: they go by speed along the ground (rising fast is still
      // floating), every other plane by its whole speed (one falling in a
      // stall is flying, and gets its nose pushed down).
      const floatSpeed = lifted > 0 ? Math.hypot(s.vel.x, s.vel.z) : speed;
      const path = clamp((floatSpeed - SLOW_FLOAT) / SLOW_FLOAT, 0, 1);
      const climb =
        path * (speed > 1 ? Math.asin(clamp(s.vel.y / speed, -1, 1)) : 0) +
        (1 - path) * att.pitch;
      const a = s.approach ? approachOf(world, c, att.fwd, s.approach) : null;
      if (a) {
        // Glide path to a point just past the threshold, then a gentle sink.
        const toAim = AIM_IN - a.along;
        if (toAim > 0) {
          const low = belowPath(s, world, geo, c);
          // Back down onto the path no faster than PATH_SINK: a fast plane
          // diving at the full angle would go through it and come in low.
          const steepest = Math.min(
            2 * GLIDE,
            Math.asin(clamp(PATH_SINK / Math.max(speed, 1), 0, 1))
          );
          climbWant +=
            -GLIDE + clamp(low * 0.02, GLIDE - steepest, GLIDE - GLIDE_MIN);
        } else {
          climbWant += -Math.asin(clamp(1.5 / Math.max(speed, 1), 0, 1));
        }
        const headErr = wrap(att.heading - a.heading);
        const headWant = clamp(-a.cross * 0.01, -20 * DEG, 20 * DEG);
        bankWant += clamp(2.5 * (headWant - headErr), -25 * DEG, 25 * DEG);
      } else if (agl < SAFE_AGL) {
        climbWant += CLIMB_OUT * clamp((SAFE_AGL - agl) / 40, 0, 1);
      }
      // Out of bounds: swing the heading back toward the centre.
      const bx = world.bounds.cx - c.x;
      const bz = world.bounds.cz - c.z;
      if (Math.hypot(bx, bz) > world.bounds.radius) {
        const err = wrap(Math.atan2(bz, bx) - att.heading);
        bankWant = clamp(1.5 * err, -WANT_BANK, WANT_BANK);
      }
      bankWant = clamp(bankWant, -WANT_BANK, WANT_BANK);
      // Near the stall, lower the nose (never floating slowly: balloons
      // carry it, not its speed).
      const vs = stallSpeed(geo, weight);
      const margin =
        1 - path * (1 - (vs > 0 ? clamp((speed / vs - 1.05) / 0.3, 0, 1) : 1));
      climbWant = Math.min(
        climbWant,
        -8 * DEG * (1 - margin) + climbWant * margin
      );
      climbWant = clamp(climbWant, -WANT_PITCH, WANT_PITCH);
      const alpha = Math.atan2(-velBody.y, Math.max(velBody.x, 1e-3));
      wantPitchRate = 0.8 * (climbWant - climb);
      wantPitchRate -=
        2 * path * Math.max(alpha - (geo.stall - ALPHA_MARGIN), 0);
      wantPitchRate = clamp(wantPitchRate, -MAX_PITCH_RATE, MAX_PITCH_RATE);
      wantBankRate = clamp(
        2 * (bankWant - att.bank),
        -MAX_ROLL_RATE,
        MAX_ROLL_RATE
      );
      wantYawRate =
        (G * Math.tan(clamp(att.bank, -BANK_CLAMP, BANK_CLAMP))) /
        Math.max(speed, 15);
      // Point the nose into the air: the weathervane a plane without a fin
      // lacks (a fin is one; the helper makes up the share it is missing).
      const airBody = sub(velBody, wind(v3(0, 0, 0)));
      const slip = Math.atan2(airBody.z, Math.max(Math.abs(airBody.x), 1));
      wantSlipRate = 1.5 * (1 - geo.steady.yaw) * slip;

      if (s.approach && speed > 1 && belowPath(s, world, geo, c) <= 0) {
        const vApp = APPROACH_SPEED * stallSpeed(geo, weight);
        const over = speed - (vApp + 5);
        if (over > 0) {
          const brake = Math.min(APPROACH_BRAKE * over, APPROACH_BRAKE_MAX);
          force = add(force, scale(s.vel, (-brake * m) / speed));
        }
      }
      // Floating slowly under balloons: hold the height they settle at.
      force = add(force, v3(0, (1 - path) * balloonHold(s, force.y), 0));
      // Ground cushion: soften a fast sink close to the ground.
      const sinkCap = s.approach ? APPROACH_SINK : CUSHION_SINK;
      if (agl < CUSHION_AGL && -s.vel.y > sinkCap) {
        const up = Math.min(4 * (-s.vel.y - sinkCap), 1.5 * G) * m;
        force = add(force, v3(0, up, 0));
      }
    }
    torqueB = add(
      torqueB,
      helperTorque(
        s,
        att,
        {
          bank: wantBankRate,
          pitch: wantPitchRate,
          yaw: wantYawRate,
          slip: wantSlipRate,
        },
        trimming,
        { roll: onLand ? 0 : inRoll, buildRoll: aero.torque.x },
        // On the ground the wheels steady it: tails only matter in the air.
        onLand ? STEADY : geo.steady
      )
    );
  }

  // Integrate: semi-implicit Euler, Euler's equations in the body frame.
  force = capLen(force, m * MAX_ACCEL);
  const vel = add(s.vel, scale(force, STEP / m));
  const I = s.mp.inertia;
  const gyro = cross(s.omega, mulM(I, s.omega));
  let alphaB = mulM(s.mp.invInertia, sub(finiteOr0(torqueB), gyro));
  alphaB = capLen(alphaB, MAX_ANG_ACCEL);
  let omega = capLen(add(s.omega, scale(alphaB, STEP)), MAX_OMEGA);
  let rot = qIntegrate(s.rot, omega, STEP);
  let cNew = add(c, scale(vel, STEP));

  // Soft protections in the air: bank and pitch never pass their clamps.
  if (!ground.any && !wreck) {
    const a2 = attitudeOf(rot);
    if (Math.abs(a2.bank) > BANK_CLAMP) {
      const over = a2.bank - Math.sign(a2.bank) * BANK_CLAMP;
      rot = qNorm(qMul(rot, qFromAxisAngle(v3(1, 0, 0), -over)));
      if (Math.sign(omega.x) === Math.sign(over))
        omega = v3(0, omega.y, omega.z);
    }
    const a3 = attitudeOf(rot);
    if (Math.abs(a3.pitch) > PITCH_CLAMP) {
      const over = a3.pitch - Math.sign(a3.pitch) * PITCH_CLAMP;
      const axis = cross(a3.fwd, v3(0, 1, 0));
      if (len(axis) > 1e-6) {
        rot = qNorm(qMul(qFromAxisAngle(axis, -over), rot));
        const pitchRate = dot(qRotate(rot, omega), scale(axis, 1 / len(axis)));
        if (Math.sign(pitchRate) === Math.sign(over)) {
          const wW = qRotate(rot, omega);
          const ax = scale(axis, 1 / len(axis));
          omega = qRotate(qConj(rot), sub(wW, scale(ax, pitchRate)));
        }
      }
    }
  }

  let pos = sub(cNew, qRotate(rot, com));
  // Never below the terrain.
  const floorHere = world.heightAt(pos.x, pos.z) - 0.1;
  let velOut = vel;
  if (pos.y < floorHere) {
    pos = v3(pos.x, floorHere, pos.z);
    cNew = add(pos, qRotate(rot, com));
    if (velOut.y < 0) velOut = v3(velOut.x, 0, velOut.z);
  }
  if (!finite(pos) || !finite(velOut) || !finite(omega)) {
    // Should never happen; freeze rather than poison the state.
    velOut = v3(0, 0, 0);
    omega = v3(0, 0, 0);
    pos = s.pos;
    rot = s.rot;
  }
  s.pos = pos;
  s.vel = velOut;
  s.rot = rot;
  s.omega = omega;
  s.t += STEP;

  if (wreck) {
    // Still (and not pressed into anything) for a moment: it has settled.
    const still =
      ground.any &&
      len(velOut) < WRECK_STILL &&
      len(omega) < WRECK_STILL &&
      ground.clearance > -0.1;
    s.groundTime = still ? s.groundTime + STEP : 0;
    if (s.groundTime >= WRECK_SETTLE) {
      s.settled = true;
      s.vel = v3(0, 0, 0);
      s.omega = v3(0, 0, 0);
    }
    advanceDebris(s, world);
    return events;
  }

  // Fuel.
  if (engineOn && geo.burn > 0) {
    s.fuel = Math.max(s.fuel - geo.burn * throttle * STEP, 0);
    if (s.fuel <= 0 && !s.fuelOut) {
      s.fuelOut = true;
      events.push({ type: "fuel-out" });
    }
    if (s.mpFuel - s.fuel >= FUEL_MP_EVERY || s.fuel <= 0) refreshMass(s);
  }

  // Ditched: with only the sea under it (not a wheel dipping in at a
  // beach), a plane without floats sinks once it is nearly still there, or
  // after a moment below its stall speed, or after SEA_DITCH s. Floats on
  // the sea that can carry the plane hold it up instead.
  const onlySea = ground.sea && !ground.land;
  s.seaTime = onlySea ? s.seaTime + STEP : 0;
  const floating = ground.floats && floatsCarry(s, geo, world);
  if (
    onlySea &&
    !floating &&
    (len(velOut) < SEA_REST ||
      (s.seaTime > SEA_SETTLE && len(velOut) < stallSpeed(geo, weight)) ||
      s.seaTime > SEA_DITCH)
  ) {
    events.push(...sinkInSea(s));
    advanceDebris(s, world);
    return events;
  }

  // Phases.
  if (s.phase === "rolling" && !s.braking) {
    s.rollTime += STEP;
    if (!ground.any && ground.clearance > 0.5) {
      s.phase = "flying";
      s.airborneOnce = true;
      s.groundTime = 0;
      events.push({ type: "liftoff" });
    } else if (!s.airborneOnce && ground.any) {
      const mu = ground.rollMu;
      // At its lift-off speed and still down for a while, or rolling over
      // onto a wing tip: it isn't going to get up either.
      const fwdSpeed = dot(s.vel, att.fwd);
      if (fwdSpeed > 0 && fwdSpeed * fwdSpeed * geo.rotateK >= weight)
        s.atSpeedTime += STEP;
      // While boosters burn it may yet get up (they drop off in seconds).
      const creeping =
        weight > 0 &&
        s.rollTime > CREEP_FROM &&
        fwdSpeed < CREEP_RATE * s.rollTime;
      const hopeless =
        s.atSpeedTime > AT_SPEED_GIVE_UP ||
        Math.abs(att.bank) > ROLL_BANK ||
        creeping ||
        (!boosting(s) &&
          cannotFly(s, world, geo, att.fwd, c, throttle, mu, {
            weight,
            water: ground.floats && !ground.land,
          }));
      s.groundTime = hopeless
        ? s.groundTime + STEP
        : Math.max(s.groundTime - STEP, 0);
      if (s.groundTime >= STUCK_AFTER || s.rollTime >= ROLL_GIVE_UP) {
        s.phase = "stuck";
        s.braking = true;
        events.push({ type: "stuck" });
      }
    }
  } else if (s.phase === "flying") {
    if (ground.any && (ground.wheel || ground.floats || chuteOpen)) {
      const level =
        Math.abs(att.bank) < TOUCH_LEVEL && Math.abs(att.pitch) < TOUCH_LEVEL;
      // Under a parachute any touch it lived through is a touchdown.
      const fastest = touchSpeedLimit(stallSpeed(geo, weight));
      if (chuteOpen || (sink < TOUCH_SINK && speed < fastest && level)) {
        s.phase = "rolling";
        s.braking = true;
        s.approach = null;
        s.rollTime = 0;
        events.push({ type: "touchdown", speed: Math.max(sink, 0) });
      }
    }
    if (s.phase === "flying" && ground.any && len(velOut) < LANDED_SPEED) {
      // Came to rest without a proper touchdown (on its belly, say).
      s.phase = "stuck";
      s.braking = true;
      s.approach = null;
      events.push({ type: "stuck" });
    }
  } else if (s.phase === "rolling" && s.braking) {
    s.rollTime += STEP;
    if (!ground.any && ground.clearance > BACK_UP && weight < m * G) {
      // Balloons lifting it up again after a touchdown: flying. (A plane
      // without them floating a moment on its wings is still landing.)
      s.phase = "flying";
      s.braking = false;
      s.groundTime = 0;
      events.push({ type: "liftoff" });
    } else if (s.rollTime >= ROLL_GIVE_UP) {
      // Still creeping (down a slope, say) long after the touchdown.
      s.phase = "stuck";
      events.push({ type: "stuck" });
    } else if (ground.any && len(velOut) < LANDED_SPEED) {
      const rw = onRunway(world, cNew.x, cNew.z);
      const water = ground.floats && !ground.land;
      if (rw || water || chuteOpen) {
        s.phase = "landed";
        s.vel = v3(0, 0, 0);
        s.omega = v3(0, 0, 0);
        if (rw) {
          s.fuel = s.fuelMax;
          s.fuelOut = false;
          refreshMass(s);
        }
        events.push({
          type: "landed",
          runway: rw ? rw.id : null,
          where: rw ? "runway" : water ? "water" : "field",
        });
      } else {
        s.phase = "stuck";
        events.push({ type: "stuck" });
      }
    }
  }

  events.push(...advanceClever(s, STEP));

  // Bounds: one event per trip out.
  const dist = Math.hypot(cNew.x - world.bounds.cx, cNew.z - world.bounds.cz);
  if (!s.outOfBounds && dist > world.bounds.radius) {
    s.outOfBounds = true;
    events.push({ type: "bounds" });
  } else if (s.outOfBounds && dist < world.bounds.radius - 100) {
    s.outOfBounds = false;
  }
  advanceDebris(s, world);
  return events;
}

/**
 * The floats (all of them, at full buoyancy) can hold up what the balloons
 * don't: on the sea the plane rides on them. Never for a wreck.
 */
function floatsCarry(s: FlightState, geo: Geometry, world: World): boolean {
  if (geo.buoyancy <= 0 || s.phase === "crashed") return false;
  const up = balloonLift(s, comOf(s).y - world.seaLevel);
  return geo.buoyancy >= s.mp.mass * G - up;
}

/** World position of the centre of mass. */
function comOf(s: FlightState): Vec3 {
  return add(s.pos, qRotate(s.rot, s.mp.com));
}

function impactOf(h: Hit): Impact {
  return {
    part: h.part,
    speed: Math.max(-dot(h.vp, h.n), 0),
    vel: h.vp,
    n: h.n,
    sea: h.sea,
  };
}

function advanceDebris(s: FlightState, world: World): void {
  for (const d of s.debris) stepDebris(d, world, STEP);
}

/**
 * Metres below the auto-approach's glide path (negative: above it), 0
 * without an approach or once past the point it aims at.
 */
function belowPath(
  s: FlightState,
  world: World,
  geo: Geometry,
  c: Vec3
): number {
  if (!s.approach) return 0;
  const a = approachOf(world, c, attitudeOf(s.rot).fwd, s.approach);
  if (!a) return 0;
  const toAim = AIM_IN - a.along;
  if (toAim <= 0) return 0;
  const hr = s.pos.y - geo.rest - a.runway.centre.y;
  return toAim * Math.tan(GLIDE) - hr;
}

/**
 * The balloons' height hold, N up (see HOLD_RATE): `netUp` is every other
 * vertical force on the plane now. Near where they balance it, their lift
 * changes by `k` N per metre (it fades to nothing at BALLOON_CEILING), so
 * the plane is about netUp / k below that height. Within HOLD_RANGE of it
 * the hold stiffens that spring to HOLD_RATE and damps it, fading out by
 * twice as far, so a climb from far below is the balloons' own; a fall is
 * always slowed (letting them down and filling them again). Nothing with
 * the balloon off, or for balloons that could never carry the plane.
 */
function balloonHold(s: FlightState, netUp: number): number {
  const c = s.clever;
  const m = s.mp.mass;
  if (!c.balloonOn || c.balloonFill <= 0) return 0;
  const lift = balloonsLift(s.parts);
  if (lift < m * G) return 0;
  const k = (lift * c.balloonFill) / BALLOON_CEILING;
  const full = c.balloonFill >= 1;
  const below = netUp / k;
  const near = clamp(2 - Math.abs(below) / HOLD_RANGE, 0, 1);
  const spring = full
    ? Math.max(m * HOLD_RATE * HOLD_RATE - k, 0) *
      clamp(below, -HOLD_RANGE, HOLD_RANGE) *
      near
    : 0;
  const damp = -2 * HOLD_RATE * m * s.vel.y;
  const most = HOLD_MOST * m * G;
  return clamp(
    spring + (s.vel.y < 0 ? damp : full ? damp * near : 0),
    -most,
    most
  );
}

/**
 * Fastest a wheels-down (or floats-down) touch may be going and still count
 * as a touchdown, m/s, for a plane that stalls at `stall` m/s: TOUCH_SPEED,
 * or for a high stall (over about 19 m/s: small wings carrying a lot) a
 * little over its approach speed, so it can land at all. No wings (an
 * infinite stall): TOUCH_SPEED.
 */
export function touchSpeedLimit(stall: number): number {
  if (!Number.isFinite(stall)) return TOUCH_SPEED;
  return Math.max(TOUCH_SPEED, APPROACH_SPEED * stall + TOUCH_MARGIN);
}

/** Stall speed holding up `weight` (N: the weight less any balloons'). */
function stallSpeed(geo: Geometry, weight: number): number {
  if (weight <= 0) return 0;
  return geo.liftK > 0 ? Math.sqrt(weight / geo.liftK) : Infinity;
}

function refreshMass(s: FlightState): void {
  s.mp = massProps(s.parts, s.fuel, s.cargoKg);
  s.mpFuel = s.fuel;
}

/**
 * True when this ground roll cannot end in the air: the speed its wings
 * need to lift it (nose at the takeoff rotation) is more than it can reach
 * in the runway left ahead (none off a runway), by a rough thrust and drag
 * model, or its wings pull it over harder than the helper can hold
 * (`rollPull`). Tail surfaces alone never count: they can't lift the nose.
 * `weight` is what the wings must lift (balloons carry the rest: carrying
 * it all, it rises on its own); on `water` (floats on the sea) there is
 * open water ahead instead of a runway.
 */
function cannotFly(
  s: FlightState,
  world: World,
  geo: Geometry,
  fwd: Vec3,
  c: Vec3,
  throttle: number,
  mu: number,
  lift: { weight: number; water: boolean }
): boolean {
  if (lift.weight <= 0) return false;
  if (geo.rotateK <= 0 || geo.rollPull > ROLL_HOLD) return true;
  const m = s.mp.mass;
  const need2 = lift.weight / geo.rotateK;
  const flat = v3(fwd.x, 0, fwd.z);
  const fl = len(flat);
  if (fl < 1e-6) return true;
  const dir = scale(flat, 1 / fl);
  const v = dot(s.vel, dir);
  if (v > 0 && v * v >= need2) return false;
  let left = lift.water ? WATER_RUN : 0;
  const r = onRunway(world, c.x, c.z);
  if (r) {
    const { u } = runwayFrame(r, c.x, c.z);
    const along = dir.x * Math.cos(r.heading) + dir.z * Math.sin(r.heading);
    left = (along >= 0 ? r.length / 2 - u : r.length / 2 + u) * Math.abs(along);
  }
  let v2 = Math.max(v, 0) ** 2;
  const n = 16;
  const dx = left / n;
  for (let i = 0; i < n && v2 < need2; i++) {
    const sp = Math.sqrt(v2);
    const thrust = throttle * (geo.prop * propShare(sp) + geo.jet);
    const f = thrust - geo.dragK * v2 - mu * lift.weight;
    v2 = Math.max(v2 + (2 * f * dx) / m, 0);
  }
  return v2 < need2;
}
