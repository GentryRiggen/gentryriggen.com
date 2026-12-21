// Why it flies, in pictures: the hangar's one-line verdict, picture gauges
// and the markers drawn on the plane. Everything is worked out with the
// flight's own functions (aero.ts and mass.ts), and whether the plane gets
// off the ground is the flight itself: a hands-off takeoff roll on the
// world's runway (flight.ts), so what the hangar says is what the plane does.
// A plane its balloons lift is judged by its balloons: it needs no roll.
import { cross, dot, len, qRotate, scale, sub, v3, type Vec3 } from "../math";
import {
  engineDirOf,
  layout,
  surfaceOf,
  type ResolvedPart,
} from "../build/layout";
import type { PlaneDesign } from "../build/design";
import { WORLD } from "../world/archipelago";
import type { World } from "../world/world";
import type { Job } from "../jobs/jobs";
import { canCarry } from "../jobs/run";
import { G, aeroLoads, centreOfLift, surfaceForce } from "./aero";
import { BALLOON_CEILING } from "./clever";
import { STEP, attitudeOf, createFlight, step } from "./flight";
import { massProps } from "./mass";

/**
 * The first that applies, in this order: no-push (no engine, balloon or
 * booster), no-fuel (engines with no fuel and no balloon or booster),
 * engine-backwards,
 * needs-wing, too-heavy, no-wheels, nose-heavy / tail-heavy, lopsided,
 * ready. needs-wing and too-heavy are only said of a plane that does not
 * lift off (see `analyse`).
 */
export type VerdictKind =
  | "ready"
  | "no-push"
  /** Has an engine but holds no fuel: the engine never starts. */
  | "no-fuel"
  | "needs-wing"
  | "too-heavy"
  | "nose-heavy"
  | "tail-heavy"
  | "lopsided"
  /** No landing gear: no wheels, skid or float (or it drags on parts). */
  | "no-wheels"
  | "engine-backwards"
  /** A delivery is picked and the plane's holds are too small for it. */
  | "needs-cargo";

export interface Verdict {
  kind: VerdictKind;
  /**
   * The plane will fly: it lifts off and has gear to land on (wheels, a
   * skid, or floats, which slide on land like skids; the bot
   * sims fly and land the reference builds). True for `ready` and for the
   * mild warnings a plane still flies with (nose-heavy, tail-heavy,
   * lopsided). False for builds that never get going and for one so
   * lopsided or out of balance that it can't lift off (one wing).
   */
  good: boolean;
  /**
   * The Fly button is on. False only for no-push (nothing to push or lift
   * it) and no-fuel (nothing to run the engine): every other build may
   * try, and shows on the runway why it can't, with the verdict saying
   * why. A balloon or a booster is enough to try.
   */
  canFly: boolean;
}

/**
 * Picture bars, each 0..1 against a fixed reference (a full bar; the
 * exported *_FULL constants):
 * - weight: mass with full tanks / WEIGHT_FULL (600 kg).
 * - lift: most lift the wings make at 35 m/s, in weights, / LIFT_FULL (5):
 *   a fifth of a bar only just holds the plane up; the starter is about
 *   half, big wings about four fifths.
 * - speed: level top speed at full power / SPEED_FULL (70 m/s); none for a
 *   plane that can't lift off.
 * - fuel: time at full power / FUEL_FULL (10 min); no engine, no bar.
 * - cargo: cargo units / CARGO_FULL (8; the cockpit's spare seat is 1).
 */
export interface Gauges {
  weight: number;
  lift: number;
  speed: number;
  fuel: number;
  cargo: number;
}

/**
 * Plane-local markers. `com`: the balance ball (full tanks, no cargo).
 * `col`: centre of lift of the flat surfaces, or null with none. `thrust`:
 * one arrow per engine, `size` its push as a share of the plane's weight.
 * `liftSize`: the wings' most lift at 35 m/s as a multiple of the weight
 * (1 just holds it up), so the arrow grows with wing.
 */
export interface Markers {
  com: Vec3;
  col: Vec3 | null;
  thrust: { at: Vec3; dir: Vec3; size: number }[];
  liftSize: number;
}

export interface Analysis {
  verdict: Verdict;
  gauges: Gauges;
  markers: Markers;
}

const DEG = Math.PI / 180;
/** Speed the wings are judged at, m/s. */
const REF_SPEED = 35;
/** needs-wing: most lift at REF_SPEED below this many weights. */
const LIFT_MARGIN = 1.1;
/** too-heavy: forward thrust below this share of the weight. */
const MIN_PUSH = 0.25;
/** nose/tail-heavy: COM this share of the mean chord off the lift centre. */
const BALANCE = 0.25;
/**
 * lopsided: COM, the lift's centre, or the boosters' push this far to one
 * side (m).
 */
const SIDE = 0.3;
/**
 * nose/tail-heavy for balloons: their lift's centre this far (m) ahead of
 * or behind the COM (weighed by the share of the plane they carry).
 */
const BALLOON_BALANCE = 0.5;
/**
 * Leaning over this far (rad) on a takeoff roll that goes nowhere: it is
 * lopsided (one float, a balloon on one tip), not short of wheels.
 */
const LEAN = 4 * DEG;
/**
 * A takeoff roll that gets less far than this (m) is held back by parts
 * dragging on the ground rather than by its wings: it needs wheels.
 */
const DRAGGING = 20;
/** Longest takeoff roll tried, s (flight.ts gives up rolling at 45). */
const ROLL_LIMIT = 50;

/** Full weight bar: kg with full tanks and no cargo. */
export const WEIGHT_FULL = 600;
/** Full lift bar: the wings' most lift at 35 m/s, in plane weights. */
export const LIFT_FULL = 5;
/** Full speed bar: level top speed at full power, m/s. */
export const SPEED_FULL = 70;
/** Full fuel bar: seconds of fuel at full power (10 minutes). */
export const FUEL_FULL = 600;
/** Full cargo bar: cargo units (the cockpit's spare seat is 1). */
export const CARGO_FULL = 8;

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Air at `speed` meeting the plane `alpha` nose-up, plane-local. */
function airAt(speed: number, alpha: number): Vec3 {
  return v3(-speed * Math.cos(alpha), speed * Math.sin(alpha), 0);
}

/**
 * Most lift the wings (not the tail, as in flight's lift-off check) make at
 * `speed`, over every nose-up angle to 20 degrees.
 */
function maxWingLift(parts: ResolvedPart[], speed: number): number {
  let best = 0;
  for (let a = 0; a <= 20 * DEG + 1e-9; a += 0.5 * DEG) {
    const air = airAt(speed, a);
    const up = v3(Math.sin(a), Math.cos(a), 0);
    let lift = 0;
    for (const p of parts) {
      if (p.def.group !== "wings" || !p.def.surface) continue;
      lift += dot(surfaceForce(p.def.surface, p, air), up);
    }
    best = Math.max(best, lift);
  }
  return best;
}

/**
 * Level top speed at full power, m/s (0 if it can't fly level at all): the
 * fastest speed at which some angle of attack holds the weight up and the
 * engines still beat the drag, from the flight's own aeroLoads.
 */
function topSpeed(
  parts: ResolvedPart[],
  mp: ReturnType<typeof massProps>,
  weight: number
): number {
  const none = v3(0, 0, 0);
  // Net push along the path, flying level at `speed` with lift = weight.
  const excess = (speed: number): number | null => {
    const at = (a: number) => {
      const vel = v3(speed * Math.cos(a), -speed * Math.sin(a), 0);
      const f = aeroLoads(parts, mp, vel, none, 1, true).force;
      return {
        lift: dot(f, v3(Math.sin(a), Math.cos(a), 0)),
        along: dot(f, v3(Math.cos(a), -Math.sin(a), 0)),
      };
    };
    let lo = -6 * DEG;
    let hi = 14 * DEG;
    if (at(hi).lift < weight) return null;
    if (at(lo).lift > weight) return at(lo).along;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (at(mid).lift < weight) lo = mid;
      else hi = mid;
    }
    return at(hi).along;
  };
  for (let v = 100; v >= 10; v -= 2) {
    const e = excess(v);
    if (e === null || e < 0) continue;
    // Refine between v and v + 2.
    let lo = v;
    let hi = v + 2;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      const em = excess(mid);
      if (em !== null && em >= 0) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  return 0;
}

/**
 * The flight's own takeoff: the plane on the world's spawn, hands off,
 * until it lifts off or the flight gives up on it. `rolled`: metres from
 * the start. (A plane with no running engine lights its boosters itself as
 * the roll starts, in the flight.)
 */
function takeoffRoll(
  design: PlaneDesign,
  world: World
): { lifts: boolean; rolled: number; leaned: boolean } {
  const s = createFlight(design, world);
  const start = s.pos;
  const hands = { pitch: 0, roll: 0 };
  let bank = 0;
  for (let i = 0; i < ROLL_LIMIT / STEP && s.phase === "rolling"; i++) {
    const lifted = step(s, hands, world).some((e) => e.type === "liftoff");
    bank = Math.max(bank, Math.abs(attitudeOf(s.rot).bank));
    if (lifted)
      return { lifts: true, rolled: len(sub(s.pos, start)), leaned: false };
  }
  return {
    lifts: false,
    rolled: len(sub(s.pos, start)),
    leaned: bank > LEAN,
  };
}

/**
 * Lift's centre to one side of the COM, m: the roll moment the surfaces
 * make about the COM at REF_SPEED and 4 degrees, over the lift.
 */
function liftOffset(
  parts: ResolvedPart[],
  mp: ReturnType<typeof massProps>
): number {
  const a = 4 * DEG;
  const vel = v3(REF_SPEED * Math.cos(a), -REF_SPEED * Math.sin(a), 0);
  const loads = aeroLoads(parts, mp, vel, v3(0, 0, 0), 0, false);
  const lift = dot(loads.force, v3(Math.sin(a), Math.cos(a), 0));
  return lift > 1 ? Math.abs(loads.torque.x) / lift : 0;
}

/**
 * The boosters' push to one side of the COM, m: the yaw moment they make
 * about it over their push along the nose (a lone booster off the middle
 * swerves the plane off the runway; a mirrored pair cancels out).
 */
function boostOffset(boosters: { at: Vec3; f: Vec3 }[], com: Vec3): number {
  let yaw = 0;
  let push = 0;
  for (const b of boosters) {
    yaw += cross(sub(b.at, com), b.f).y;
    push += b.f.x;
  }
  return push > 1 ? Math.abs(yaw) / push : 0;
}

/** Area-weighted chord of the flat surfaces centreOfLift counts. */
function meanChord(parts: ResolvedPart[]): number {
  let area = 0;
  let sum = 0;
  for (const p of parts) {
    const s = p.def.surface;
    const frame = surfaceOf(p);
    if (!s || !frame || Math.abs(frame.normal.y) < 0.7) continue;
    area += s.area;
    sum += s.area * p.def.size.x;
  }
  return area > 0 ? sum / area : 0;
}

/**
 * The hangar's verdict, gauges and markers for a design. Engines, wings and
 * weight are judged by the rules in VerdictKind's order, but only after
 * the flight's own takeoff roll (on `world`'s spawn runway) has had its
 * say: a plane that lifts off is never called needs-wing or too-heavy, and
 * one that doesn't is never ready; then the rules say why. A plane its
 * balloons lift off by themselves needs no roll, and its balance is where
 * its balloons pull from (a wingless one has no wing balance); one that
 * leans over on a roll that goes nowhere (one float, a balloon on one tip)
 * is lopsided rather than short of wheels. The roll is
 * up to 50 simulated seconds: about 30 to 120 ms on a desktop, so the
 * hangar works it out once per change (after the change), never per frame.
 */
export function analyse(
  design: PlaneDesign,
  world: World = WORLD,
  job?: Job
): Analysis {
  const parts = layout(design.parts);
  let fuelMax = 0;
  let burn = 0;
  let units = 0;
  /** Landing gear: wheels, a skid, or floats (skids on land). */
  let wheels = false;
  let push = 0;
  /** Boosters' push along the nose, and whether there are balloons. */
  let boost = 0;
  /** Each booster's push (plane-local) and where it pushes from. */
  const boostAt: { at: Vec3; f: Vec3 }[] = [];
  let balloon = false;
  /** Flat surfaces in the wings group (not just a tail). */
  let winged = false;
  const thrustAt: { at: Vec3; dir: Vec3; thrust: number }[] = [];
  for (const p of parts) {
    fuelMax += p.def.fuel ?? 0;
    units += p.def.cargoUnits ?? 0;
    if (p.def.wheel || p.def.skid || p.def.float) wheels = true;
    if (p.def.balloon) balloon = true;
    if (p.def.group === "wings" && p.def.surface) winged = true;
    const b = p.def.booster;
    // As the flight pushes it (clever.ts): a mirrored twin's dir mirrored.
    if (b) {
      const dir = p.mirrored ? v3(b.dir.x, b.dir.y, -b.dir.z) : b.dir;
      const f = scale(qRotate(p.rot, dir), b.thrust);
      boost += f.x;
      boostAt.push({ at: p.pos, f });
    }
    const e = p.def.engine;
    const dir = engineDirOf(p);
    if (e && dir) {
      burn += e.burn;
      push += e.thrust * dir.x;
      thrustAt.push({ at: p.pos, dir, thrust: e.thrust });
    }
  }
  const mp = massProps(parts, fuelMax, 0);
  const weight = Math.max(mp.mass * G, 1e-6);
  const maxLift = maxWingLift(parts, REF_SPEED);
  const col = centreOfLift(parts);
  const off = col ? mp.com.x - col.x : 0;
  const limit = BALANCE * meanChord(parts);
  // The wings' balance (a tail alone carries nothing: a wingless balloon
  // plane is judged by its balloons).
  const balance: VerdictKind | null =
    winged && col && off > limit
      ? "nose-heavy"
      : winged && col && off < -limit
        ? "tail-heavy"
        : null;
  // The balloons: what they lift at the spawn (less, higher up), and where
  // their lift pulls from, as an arm (m) about the COM: their moment over
  // the weight, or over their own lift when they carry it all (hovering,
  // they let out just enough).
  const fade = Math.max(
    0,
    1 -
      (world.heightAt(world.spawn.pos.x, world.spawn.pos.z) - world.seaLevel) /
        BALLOON_CEILING
  );
  let up = 0;
  let armX = 0;
  let armZ = 0;
  for (const p of parts) {
    const lift = p.def.balloon?.lift ?? 0;
    up += lift;
    armX += lift * (p.pos.x - mp.com.x);
    armZ += lift * (p.pos.z - mp.com.z);
  }
  const carried = Math.max(up, weight);
  armX /= carried;
  armZ /= carried;
  /** Its balloons alone lift it off the runway. */
  const rises = up * fade > weight;
  const tilt: VerdictKind | null =
    Math.abs(armZ) > SIDE
      ? "lopsided"
      : -armX > BALLOON_BALANCE
        ? "nose-heavy"
        : armX > BALLOON_BALANCE
          ? "tail-heavy"
          : null;
  /** Out of balance fore and aft, by the wings or else by the balloons. */
  const tipped = balance ?? tilt;
  const lopsided =
    Math.abs(mp.com.z) > SIDE ||
    liftOffset(parts, mp) > SIDE ||
    boostOffset(boostAt, mp.com) > SIDE ||
    tilt === "lopsided";

  const engines = thrustAt.length > 0;
  const fuelled = fuelMax > 0;
  const boosters = boost !== 0;
  const clever = balloon || boosters;
  // The engines run only with fuel; boosters need none.
  const running = engines && fuelled;
  const forward = (running ? push : 0) + boost;
  const canFly = running || clever;
  // A plane its balloons lift rises on its own: no roll needed.
  const roll = rises
    ? { lifts: true, rolled: 0, leaned: false }
    : canFly && (balloon || forward > 0)
      ? takeoffRoll(design, world)
      : { lifts: false, rolled: 0, leaned: false };
  let kind: VerdictKind;
  if (!engines && !clever) kind = "no-push";
  else if (!fuelled && !clever) kind = "no-fuel";
  else if (!balloon && forward <= 0) kind = "engine-backwards";
  else if (!roll.lifts) {
    // Why it stays down: the first reason that fits, else too heavy.
    if (maxLift < LIFT_MARGIN * weight) kind = "needs-wing";
    else if (forward < MIN_PUSH * weight) kind = "too-heavy";
    // Leaning over as it tries (one float, a balloon on one tip).
    else if (wheels && (tilt === "lopsided" || roll.leaned)) kind = "lopsided";
    else if (!wheels || roll.rolled < DRAGGING) kind = "no-wheels";
    else if (tipped) kind = tipped;
    else if (lopsided) kind = "lopsided";
    else kind = "too-heavy";
  } else if (!wheels) kind = "no-wheels";
  else if (tilt === "lopsided") kind = tilt;
  else kind = tipped ?? (lopsided ? "lopsided" : "ready");
  // A delivery too big for the holds: said only once nothing worse is
  // wrong, so a plane that can't lift off still shows why.
  const short = job !== undefined && !canCarry(job, design);
  if (short && roll.lifts && wheels) kind = "needs-cargo";
  const good = roll.lifts && wheels && !short;

  const gauges: Gauges = {
    weight: clamp01(mp.mass / WEIGHT_FULL),
    lift: clamp01(Math.min(maxLift / weight, LIFT_FULL) / LIFT_FULL),
    speed: roll.lifts ? clamp01(topSpeed(parts, mp, weight) / SPEED_FULL) : 0,
    fuel: burn > 0 ? clamp01(fuelMax / burn / FUEL_FULL) : 0,
    cargo: clamp01(units / CARGO_FULL),
  };
  const markers: Markers = {
    com: mp.com,
    col,
    thrust: thrustAt.map((t) => ({
      at: t.at,
      dir: t.dir,
      size: t.thrust / weight,
    })),
    liftSize: maxLift / weight,
  };
  return {
    verdict: { kind, good, canFly: canFly && !short },
    gauges,
    markers,
  };
}
