import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { hullHalfBreadth, type HullModel } from "@/lib/shipwreck/sim/geometry";
import type { BodyPose, SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import { shipToThreeInto, type V3 } from "../cameraMath";
import {
  FX_BUDGET,
  clamp,
  fxHash,
  type DamageEffect,
  type DamageFxFrame,
  type FxBuffer,
} from "./fxFrame";

/**
 * Her wake and bow wave by her real speed through the water, as foam lying
 * ON the sea (small flat points in short streaks along the flow): white
 * water piled against her stem and peeling off both sides of it, a thin
 * band where her sides meet the sea (found per station, as Effects' wash),
 * and behind her stern a churned centre track between two Kelvin arms,
 * laid where her stern really was. Her speed is read off the track's own
 * frames (`hullSpeedAt`), so all of it fades exactly as the sim's way
 * decays and is gone once she has none. The sea shader's long wake
 * (`runtime.wake`) is kept; these points are the near, white part.
 */

const G = 9.81;
/** Under this (m/s) she makes no wake worth drawing. */
export const WAKE_MIN_MS = 0.3;
/** Her bow wave at full white from here (m/s, about 20 knots). */
export const BOW_FULL_MS = 10;
/** Her churned wake at full white from here (m/s, about 14 knots). */
export const WAKE_FULL_MS = 7;
/** How far back her wake reaches, in shown s of her way (`lengthM`). */
export const WAKE_AGE_S = 24;
/** The tallest bow wave drawn (m). */
export const BOW_MAX_M = 6;
/** The speed window each side of the shown time (REAL seconds). */
export const SPEED_WINDOW_S = 2;
/** A broken part draws its own wake only while moving at least this (m/s). */
export const BROKEN_MOVING_MS = 1.5;
/** tan, cos and sin of 19.47°: the Kelvin wave's arms. */
const KELVIN_TAN = 0.354;
const KELVIN_COS = 0.943;
const KELVIN_SIN = 0.333;
/** How fast her bow wave's crest leaves her side as it peels off (tan). */
const PEEL_TAN = 0.3;
/** Where along the bow wave (0 stem .. 1 tail) its crest stands highest. */
const CREST_AT = 0.15;
/** The foam's colour. */
const FOAM_R = 0.92;
const FOAM_G = 0.95;
const FOAM_B = 1.0;
/** Waterline stations along her (each side), solved every frame. */
const STATIONS = 64;
/** Points per streak of foam (a short line along the flow), by part. */
const BOW_STREAK = 5;
const SIDE_STREAK = 2;
const CHURN_STREAK = 4;
const ARM_STREAK = 3;
/** A streak's points apart, in point sizes (a soft point's core is narrower). */
const STREAK_GAP = 0.42;
/** The side band's points apart (just touching: a short thin streak). */
const BAND_GAP = 0.8;
/** The churn's flecks apart (broken water, spread along the flow). */
const CHURN_GAP = 0.65;
/** The side band's slots crowd forward (q^this: under 1 is denser forward). */
const BAND_FORWARD = 0.7;
/**
 * How long (wall s) a churn streak and an arm's streak live: the near,
 * white part of her wake (the sea shader's long wake carries on past it).
 */
const CHURN_LIFE_S = 8;
const ARM_LIFE_S = 10;
/** Shares of the wake's budget: the curl, its peeling crest, the side band, the churn and the arms. */
const SHARE_CURL = 0.2;
const SHARE_PEEL = 0.08;
const SHARE_SIDE = 0.28;
const SHARE_CHURN = 0.3;
const SHARE_ARMS = 0.14;

/** What her speed makes of the sea (`wakeOf`). */
export interface WakeShape {
  /** 0..1: how white her bow wave is. */
  bow: number;
  /** 0..1: how white her churned wake is. */
  wake: number;
  /** The churned wake's half-width at its far end (m). */
  spreadM: number;
  /** How far back the white wake reaches (m): speed × WAKE_AGE_S. */
  lengthM: number;
  /** Her bow wave's crest over the sea (m). */
  heightM: number;
}

export function createWakeShape(): WakeShape {
  return { bow: 0, wake: 0, spreadM: 0, lengthM: 0, heightM: 0 };
}

/**
 * Her speed (m/s) and length (m) as a wake, written into `out`. Nothing
 * under WAKE_MIN_MS. The bow wave's height is her stagnation head scaled
 * down (h ≈ 0.8·v²/2g, the same as h/L ∝ Froude²): a 20-knot liner
 * throws a white crest of about 4 m, 3 knots a 10 cm ripple; capped at
 * BOW_MAX_M and a twentieth of her length. The wake's length grows with
 * speed (the water she passed over the last WAKE_AGE_S).
 */
export function wakeOfInto(
  speedMs: number,
  lengthM: number,
  out: WakeShape
): WakeShape {
  const v = Number.isFinite(speedMs) ? speedMs : 0;
  if (v < WAKE_MIN_MS) {
    out.bow = 0;
    out.wake = 0;
    out.spreadM = 0;
    out.lengthM = 0;
    out.heightM = 0;
    return out;
  }
  const over = v - WAKE_MIN_MS;
  out.bow = Math.pow(clamp(over / (BOW_FULL_MS - WAKE_MIN_MS), 0, 1), 1.3);
  out.wake = clamp(over / (WAKE_FULL_MS - WAKE_MIN_MS), 0, 1);
  out.heightM = Math.min(
    BOW_MAX_M,
    0.05 * Math.max(1, lengthM),
    (0.8 * v * v) / (2 * G)
  );
  out.lengthM = v * WAKE_AGE_S;
  out.spreadM = 0.06 * Math.max(1, lengthM) + 0.05 * out.lengthM;
  return out;
}

/** As `wakeOfInto`, into a new object (tests and one-offs). */
export function wakeOf(speedMs: number, lengthM: number): WakeShape {
  return wakeOfInto(speedMs, lengthM, createWakeShape());
}

/** A body's earth place (x, y) and heading at some time. */
export interface HullPlace {
  x: number;
  y: number;
  yaw: number;
}

/** Her earth velocity (m/s per REAL second), as `hullVelocityAt` writes it. */
export interface HullVelocity {
  vx: number;
  vy: number;
  speed: number;
}

export function createHullVelocity(): HullVelocity {
  return { vx: 0, vy: 0, speed: 0 };
}

/** The body with `part` in a frame, else (for a part) the whole; or null. */
function bodyOf(frame: SimFrame, part: BodyPose["part"]): BodyPose | null {
  const bodies = frame.bodies;
  for (let i = 0; i < bodies.length; i += 1)
    if (bodies[i].part === part) return bodies[i];
  if (part !== "whole")
    for (let i = 0; i < bodies.length; i += 1)
      if (bodies[i].part === "whole") return bodies[i];
  return null;
}

/** Index of the last frame with `key` <= v (0 before the first). */
function indexBy(
  frames: readonly SimFrame[],
  v: number,
  key: "t" | "realT"
): number {
  let lo = 0;
  let hi = frames.length - 1;
  if (v <= frames[0][key]) return 0;
  if (v >= frames[hi][key]) return hi;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid][key] <= v) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** The real time at shown `t` (held past the ends). */
function realAt(frames: readonly SimFrame[], t: number): number {
  const i = indexBy(frames, t, "t");
  const a = frames[i];
  const b = frames[Math.min(i + 1, frames.length - 1)];
  if (b === a || b.t <= a.t || t <= a.t) return a.realT;
  const u = Math.min(1, (t - a.t) / (b.t - a.t));
  return a.realT + (b.realT - a.realT) * u;
}

/** The shown time at real `rt` (held past the ends). */
function shownAt(frames: readonly SimFrame[], rt: number): number {
  const i = indexBy(frames, rt, "realT");
  const a = frames[i];
  const b = frames[Math.min(i + 1, frames.length - 1)];
  if (b === a || b.realT <= a.realT || rt <= a.realT) return a.t;
  const u = Math.min(1, (rt - a.realT) / (b.realT - a.realT));
  return a.t + (b.t - a.t) * u;
}

function wrapAngle(d: number): number {
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * The body's earth place at shown `t` (interpolated, held past the
 * track's ends), written into `out`; false when no frame there has it.
 * A part missing before its break reads the whole ship (the same frame).
 */
export function hullPlaceAt(
  track: SimTrack,
  t: number,
  part: BodyPose["part"],
  out: HullPlace
): boolean {
  const frames = track.frames;
  if (frames.length === 0) return false;
  const i = indexBy(frames, t, "t");
  const a = frames[i];
  const pa = bodyOf(a, part);
  if (!pa) return false;
  const b = frames[Math.min(i + 1, frames.length - 1)];
  const pb = b === a || t <= a.t || b.t <= a.t ? null : bodyOf(b, part);
  if (!pb) {
    out.x = pa.x;
    out.y = pa.y;
    out.yaw = pa.yaw;
    return true;
  }
  const u = Math.min(1, (t - a.t) / (b.t - a.t));
  out.x = pa.x + (pb.x - pa.x) * u;
  out.y = pa.y + (pb.y - pa.y) * u;
  out.yaw = pa.yaw + wrapAngle(pb.yaw - pa.yaw) * u;
  return true;
}

const placeA: HullPlace = { x: 0, y: 0, yaw: 0 };
const placeB: HullPlace = { x: 0, y: 0, yaw: 0 };

/**
 * Her speed through the water at shown `t`, off the track's frames: the
 * body's earth (x, y) change per REAL second over SPEED_WINDOW_S real
 * seconds each side of t (clipped to the track), written into `out`.
 * Horizontal only (her heave and roll do not count; a storm's ride is
 * the scene's, not the track's). Before the first frame, her speed there
 * (the run-in steams on at it). No allocation.
 */
export function hullVelocityAt(
  track: SimTrack,
  t: number,
  part: BodyPose["part"],
  out: HullVelocity
): number {
  out.vx = 0;
  out.vy = 0;
  out.speed = 0;
  const frames = track.frames;
  const n = frames.length;
  if (n < 2) return 0;
  const t0 = frames[0].t;
  const tc = clamp(t, t0, frames[n - 1].t);
  const rt = realAt(frames, tc);
  let ta = shownAt(frames, rt - SPEED_WINDOW_S);
  let tb = shownAt(frames, rt + SPEED_WINDOW_S);
  // A window across her break: read from the centre on that side.
  if (!hullPlaceAt(track, ta, part, placeA)) {
    ta = tc;
    if (!hullPlaceAt(track, ta, part, placeA)) return 0;
  }
  if (!hullPlaceAt(track, tb, part, placeB)) {
    tb = tc;
    if (!hullPlaceAt(track, tb, part, placeB)) return 0;
  }
  const dReal = realAt(frames, tb) - realAt(frames, ta);
  if (!(dReal > 1e-3)) return 0;
  out.vx = (placeB.x - placeA.x) / dReal;
  out.vy = (placeB.y - placeA.y) / dReal;
  out.speed = Math.hypot(out.vx, out.vy);
  return out.speed;
}

const speedScratch = createHullVelocity();

/** Her speed through the water (m/s) at shown `t` (`hullVelocityAt`). */
export function hullSpeedAt(
  track: SimTrack,
  t: number,
  part: BodyPose["part"] = "whole"
): number {
  return hullVelocityAt(track, t, part, speedScratch);
}

/**
 * Her stem's (or stern's) centreline where it meets the sea (three x, y,
 * z) into `out`, solved between its keel and its deck edge; false when
 * that end is clear of the sea or wholly under it.
 */
function endAtSea(
  pose: BodyPose,
  x: number,
  topZ: number,
  seaY: (x: number, z: number) => number,
  keelP: V3,
  topP: V3,
  out: V3
): boolean {
  keelP[0] = x;
  keelP[1] = 0;
  keelP[2] = 0;
  topP[0] = x;
  topP[1] = 0;
  topP[2] = topZ;
  const k = shipToThreeInto(pose, keelP, keelP);
  const tp = shipToThreeInto(pose, topP, topP);
  const dk = k[1] - seaY(k[0], k[2]);
  const dt = tp[1] - seaY(tp[0], tp[2]);
  if (dk >= 0 || dt <= 0) return false;
  const u = -dk / (dt - dk);
  out[0] = k[0] + (tp[0] - k[0]) * u;
  out[1] = k[1] + (tp[1] - k[1]) * u;
  out[2] = k[2] + (tp[2] - k[2]) * u;
  return true;
}

function frac(v: number): number {
  return v - Math.floor(v);
}

/** The bow wave's crest along her (0 at the stem, 1 at its tail): 0..1. */
function crestAt(u: number): number {
  return u < CREST_AT ? u / CREST_AT : 1 - (u - CREST_AT) / (1 - CREST_AT);
}

/** Her wake and bow wave by her real speed through the water. */
export class WakeFx implements DamageEffect {
  /** Her length (m), stem and stern (ship-frame x). */
  private readonly lengthM: number;
  private readonly stemX: number;
  private readonly sternX: number;
  /** Her widest waterline half-breadth (m). */
  private readonly halfBeam: number;
  /** Particle size scale by her length (a liner 1, a small ship less). */
  private readonly sizeK: number;
  private readonly shape = createWakeShape();
  private readonly vel = createHullVelocity();
  private readonly place: HullPlace = { x: 0, y: 0, yaw: 0 };
  private readonly keelP: V3 = [0, 0, 0];
  private readonly topP: V3 = [0, 0, 0];
  private readonly end: V3 = [0, 0, 0];
  private readonly sideP: V3 = [0, 0, 0];
  private readonly at: V3 = [0, 0, 0];
  /**
   * This frame's waterline (three x, z) at STATIONS stations from `wlLo`
   * to `wlHi` (ship-frame x), port then starboard per station, and
   * whether each is where her side meets the sea.
   */
  private readonly wlX = new Float64Array(STATIONS * 2);
  private readonly wlZ = new Float64Array(STATIONS * 2);
  private readonly wlOk = new Uint8Array(STATIONS * 2);
  /** Each station's waterline height (ship z) and half-breadth there. */
  private readonly wlS = new Float64Array(STATIONS * 2);
  private readonly wlHb = new Float64Array(STATIONS * 2);
  /** `sideAt`'s waterline height (ship z) and half-breadth. */
  private atS = 0;
  private atHb = 0;
  private wlLo = 0;
  private wlHi = 0;

  constructor(
    readonly spec: ShipSpec,
    readonly hull: HullModel
  ) {
    this.stemX = hull.xMax;
    this.sternX = hull.xMin;
    this.lengthM = Math.max(1, hull.xMax - hull.xMin);
    let widest = 0;
    for (let i = 0; i < STATIONS; i += 1) {
      const x = hull.xMin + (this.lengthM * i) / (STATIONS - 1);
      widest = Math.max(widest, hullHalfBreadth(hull, x, spec.draught));
    }
    this.halfBeam = widest > 0 ? widest : this.lengthM / 16;
    this.sizeK = clamp(this.lengthM / 240, 0.45, 1.2);
  }

  update(f: DamageFxFrame, out: FxBuffer): void {
    const budget = FX_BUDGET[f.quality].wake;
    const limit = Math.min(out.pool, out.n + budget);
    const bodies = f.frame.bodies;
    let whole: BodyPose | null = null;
    for (let i = 0; i < bodies.length; i += 1)
      if (bodies[i].part === "whole") whole = bodies[i];
    if (whole) {
      this.speedOf(f, "whole");
      this.drawBody(f, out, limit, whole, "whole", WAKE_MIN_MS, true, true);
      return;
    }
    // Broken: her way is lost, unless a part clearly still moves.
    const breakX = f.track.breakX ?? 0;
    for (let i = 0; i < bodies.length; i += 1) {
      const b = bodies[i];
      if (this.speedOf(f, b.part) < BROKEN_MOVING_MS) continue;
      const isBow = b.part === "bow";
      this.drawBody(
        f,
        out,
        limit,
        b,
        b.part,
        BROKEN_MOVING_MS,
        isBow,
        !isBow,
        isBow ? breakX : this.sternX,
        isBow ? this.stemX : breakX
      );
    }
  }

  /** Her speed now, into `this.vel` (the title's calm ship steams on). */
  private speedOf(f: DamageFxFrame, part: BodyPose["part"]): number {
    const v = hullVelocityAt(f.track, f.t, part, this.vel);
    // As ShipRig's wake: with no hole (and not adrift or burning: the
    // Felicity Ace's car fire) she steams on at her starting speed, along
    // her heading.
    const start = this.spec.headway?.startMs ?? 0;
    if (
      part === "whole" &&
      f.openings.length === 0 &&
      this.spec.cause !== "adrift" &&
      this.spec.cause !== "carfire" &&
      start > v
    ) {
      const b = f.frame.bodies[0];
      this.vel.vx = Math.cos(b.yaw) * start;
      this.vel.vy = Math.sin(b.yaw) * start;
      this.vel.speed = start;
      return start;
    }
    return v;
  }

  /** Inside the pack ice's open lead (or no ice): water to draw on. */
  private open(f: DamageFxFrame, x: number, z: number): boolean {
    const ice = f.runtime.ice;
    if (!ice) return true;
    const lead = ice.lead;
    if (lead[2] <= 0 || lead[3] <= 0) return false;
    const dx = (x - lead[0]) / lead[2];
    const dz = (z - lead[1]) / lead[3];
    return dx * dx + dz * dz <= 0.8;
  }

  /**
   * One body's bow wave, side foam and wake, by her way: her motion along
   * her heading (`this.vel`), at least `minMs`. A push across her (a ram,
   * the Poseidon's wave, her origin swinging as she rolls) makes no wake.
   */
  private drawBody(
    f: DamageFxFrame,
    out: FxBuffer,
    limit: number,
    pose: BodyPose,
    part: BodyPose["part"],
    minMs: number,
    hasStem: boolean,
    hasStern: boolean,
    xLo = this.sternX,
    xHi = this.stemX
  ): void {
    const along =
      this.vel.vx * Math.cos(pose.yaw) + this.vel.vy * Math.sin(pose.yaw);
    const way = Math.abs(along);
    if (way < minMs) return;
    const ice = f.runtime.ice;
    if (ice && (ice.lead[2] <= 0 || ice.lead[3] <= 0)) return;
    const shape = wakeOfInto(way, this.lengthM, this.shape);
    const budget = FX_BUDGET[f.quality].wake;
    const calm = f.reducedMotion ? 0.35 : 1;
    const hugs = this.solveWaterline(f, pose, xLo, xHi);
    // The curl's length along her (a 20-knot liner's is about 20 m).
    const bowLen = Math.min(0.12 * this.lengthM, 5 + 1.6 * way);
    // Going astern, her stem throws no bow wave; nor once it is lifted
    // clear of the sea or gone under.
    const bowOn =
      hugs &&
      hasStem &&
      along > 0 &&
      shape.bow > 0.002 &&
      endAtSea(
        pose,
        this.stemX,
        this.spec.sheerZ(this.stemX),
        f.seaY,
        this.keelP,
        this.topP,
        this.end
      );
    if (bowOn) this.bowWave(f, out, limit, pose, shape, bowLen, calm, budget);
    if (hugs)
      this.sideBand(
        f,
        out,
        limit,
        pose,
        shape,
        calm,
        budget,
        xLo,
        bowOn ? xHi - 0.6 * bowLen : xHi
      );
    // Her screws' churn only while her stern is in the sea (not lifted
    // clear of it, not gone under).
    if (
      hasStern &&
      shape.wake > 0.002 &&
      endAtSea(
        pose,
        this.sternX,
        this.spec.sheerZ(this.sternX),
        f.seaY,
        this.keelP,
        this.topP,
        this.end
      )
    )
      this.sternWake(f, out, limit, part, shape, calm, budget);
  }

  /**
   * Where her side meets the sea at each station (as Effects' wash: solve
   * earthZ = sea for the ship-frame z, two passes, y = ± her half-breadth
   * there), into `wlX`/`wlZ`/`wlOk`. False when nowhere (lying far over,
   * or no station at the sea).
   */
  private solveWaterline(
    f: DamageFxFrame,
    pose: BodyPose,
    xLo: number,
    xHi: number
  ): boolean {
    this.wlLo = xLo;
    this.wlHi = xHi;
    this.wlOk.fill(0);
    const sp = Math.sin(pose.pitch);
    const cp = Math.cos(pose.pitch);
    const sr = Math.sin(pose.roll);
    const tilt = cp * Math.cos(pose.roll);
    // Lying far over, her side is not where the sea is.
    if (Math.abs(tilt) < 0.3 || xHi <= xLo) return false;
    const p = this.sideP;
    let any = false;
    for (let i = 0; i < STATIONS; i += 1) {
      const x = xLo + ((xHi - xLo) * i) / (STATIONS - 1);
      p[0] = x;
      p[1] = 0;
      p[2] = this.spec.draught;
      shipToThreeInto(pose, p, p);
      const sea = f.seaY(p[0], p[2]);
      const top = this.spec.sheerZ(x);
      for (let s = 0; s < 2; s += 1) {
        const side = s === 0 ? 1 : -1;
        let y = 0;
        let z = 0;
        for (let it = 0; it < 2; it += 1) {
          z = (sea - pose.z + sp * x - cp * sr * y) / tilt;
          y = side * hullHalfBreadth(this.hull, x, z);
        }
        if (!(z > 0.3 && z < top)) continue;
        p[0] = x;
        p[1] = y;
        p[2] = z;
        shipToThreeInto(pose, p, p);
        const k = i * 2 + s;
        this.wlX[k] = p[0];
        this.wlZ[k] = p[2];
        this.wlS[k] = z;
        this.wlHb[k] = Math.abs(y);
        this.wlOk[k] = 1;
        any = true;
      }
    }
    return any;
  }

  /**
   * Her waterline on one side (`side` 1 port, -1 starboard) at ship-frame
   * x, between this frame's stations, into `out` (three x, z in [0], [2];
   * its ship z and half-breadth into `atS`, `atHb`); false where that
   * side is not at the sea.
   */
  private sideAt(x: number, side: number, out: V3): boolean {
    const span = this.wlHi - this.wlLo;
    if (span <= 0) return false;
    const fi = clamp((x - this.wlLo) / span, 0, 1) * (STATIONS - 1);
    const i = Math.min(STATIONS - 2, Math.floor(fi));
    const u = fi - i;
    const a = i * 2 + (side > 0 ? 0 : 1);
    const b = a + 2;
    const okA = this.wlOk[a] === 1;
    const okB = this.wlOk[b] === 1;
    if (okA && okB) {
      out[0] = this.wlX[a] + (this.wlX[b] - this.wlX[a]) * u;
      out[2] = this.wlZ[a] + (this.wlZ[b] - this.wlZ[a]) * u;
      this.atS = this.wlS[a] + (this.wlS[b] - this.wlS[a]) * u;
      this.atHb = this.wlHb[a] + (this.wlHb[b] - this.wlHb[a]) * u;
      return true;
    }
    const k = okA ? a : okB ? b : -1;
    if (k < 0) return false;
    out[0] = this.wlX[k];
    out[2] = this.wlZ[k];
    this.atS = this.wlS[k];
    this.atHb = this.wlHb[k];
    return true;
  }

  /**
   * The white water at her stem: a curl piled against both sides of it
   * (rising to her bow wave's height just aft of the stem, falling away
   * aft), and its crest peeling off each side in a thin diverging line.
   * Short streaks of flat foam sliding aft along her waterline.
   */
  private bowWave(
    f: DamageFxFrame,
    out: FxBuffer,
    limit: number,
    pose: BodyPose,
    shape: WakeShape,
    bowLen: number,
    calm: number,
    budget: number
  ): void {
    const px = -Math.sin(pose.yaw);
    const pz = -Math.cos(pose.yaw);
    const strength = shape.bow;
    const more = Math.min(1, 0.3 + strength);
    const curls = Math.ceil((budget * SHARE_CURL * more) / BOW_STREAK);
    const peels = Math.ceil((budget * SHARE_PEEL * more) / BOW_STREAK);
    const peelLen = Math.min(0.35 * this.lengthM, 4 * bowLen);
    // A fixed rate: one tied to her (changing) speed would make the
    // phase, played × rate, jump as she slows.
    const rate = 0.12 * calm;
    const k = this.sizeK;
    const p = this.at;
    for (let s = 0; s < curls + peels && out.n < limit; s += 1) {
      const peel = s >= curls;
      const side = s % 2 === 0 ? 1 : -1;
      const h1 = fxHash(s, peel ? 4.1 : 1.3);
      const h2 = fxHash(s, peel ? 5.3 : 2.7);
      const h3 = fxHash(s, peel ? 6.7 : 3.9);
      const len = peel ? peelLen : bowLen;
      const u = frac(h1 + f.played * rate);
      // The curl crowds against her stem (a standing wave: foam runs
      // through it, slowing as it falls away aft).
      const d0 = (peel ? u : Math.pow(u, 1.5)) * len;
      // Fade in at the stem, out at its tail (no pop as a streak wraps).
      const fade =
        Math.min(1, u * 12) * Math.pow(1 - u, peel ? 0.9 : 0.6) * strength;
      const size0 = peel
        ? k * (0.5 + 0.5 * h3 + 0.4 * u)
        : k * (0.6 + 0.6 * h3 + 1.1 * crestAt(u) * strength);
      const gap = STREAK_GAP * size0;
      for (let j = 0; j < BOW_STREAK && out.n < limit; j += 1) {
        const d = d0 + j * gap;
        if (d > len) break;
        const xs = this.stemX - d;
        if (!this.sideAt(xs, side, p)) continue;
        const hj = fxHash(s * 8 + j, 8.3);
        const wob = (fxHash(s * 8 + j, 7.7) - 0.5) * 0.25 * calm;
        let o: number;
        let rise: number;
        let a: number;
        if (peel) {
          o = 0.4 + d * PEEL_TAN + (h2 - 0.5) * (0.4 + 0.04 * d) * calm + wob;
          rise = 0.15 * shape.heightM * (1 - u) * (1 - u);
          a = 0.85 * fade * (0.6 + 0.4 * h2);
        } else {
          const c = crestAt(d / bowLen);
          // Up the wave's face: the water piled against her stem is the
          // highest, its foot further out on the sea.
          const up = 0.5 * h2 + 0.5 * hj;
          o = 0.1 + (1 - up) * (0.4 + 1.8 * strength) * (0.4 + 0.6 * c) + wob;
          rise = shape.heightM * c * up;
          a = fade * (0.75 + 0.25 * hj);
        }
        // Risen water stands off her flare (not inside her plating).
        if (rise > 0.05)
          o += Math.max(
            0,
            hullHalfBreadth(this.hull, xs, this.atS + rise) - this.atHb
          );
        const x = p[0] + side * px * o;
        const z = p[2] + side * pz * o;
        if (!this.open(f, x, z)) continue;
        out.pushFlat(
          x,
          f.seaY(x, z) + 0.07 + 0.06 * h3 + rise,
          z,
          FOAM_R,
          FOAM_G,
          FOAM_B,
          a,
          size0 * (0.8 + 0.3 * hj)
        );
      }
    }
  }

  /**
   * A thin band of foam along both sides where her hull meets the sea,
   * sliding aft: widest just aft of her bow wave, thinning amidships, a
   * little wider again at her quarters.
   */
  private sideBand(
    f: DamageFxFrame,
    out: FxBuffer,
    limit: number,
    pose: BodyPose,
    shape: WakeShape,
    calm: number,
    budget: number,
    xLo: number,
    xTop: number
  ): void {
    const wash = 0.5 * shape.bow + 0.5 * shape.wake;
    if (wash <= 0.002 || xTop <= xLo) return;
    const px = -Math.sin(pose.yaw);
    const pz = -Math.cos(pose.yaw);
    // Streaks per side, each in its own slot along her (evenly spread, so
    // the band reads as one line of broken foam rather than clumps).
    const perSide = Math.ceil(
      (budget * SHARE_SIDE * Math.min(1, 0.3 + wash)) / SIDE_STREAK / 2
    );
    const rate = 0.02 * calm;
    const k = this.sizeK;
    const p = this.at;
    for (let s = 0; s < perSide * 2 && out.n < limit; s += 1) {
      const side = s % 2 === 0 ? 1 : -1;
      const slot = s >> 1;
      const h1 = fxHash(s, 31.7);
      const h2 = fxHash(s, 33.1);
      const h3 = fxHash(s, 34.9);
      // Sliding aft (1 at the bow end, 0 at her stern); denser forward,
      // where the band is whitest.
      const q = Math.pow(
        frac((slot + 0.6 * h1) / perSide - f.played * rate),
        BAND_FORWARD
      );
      const x0 = xLo + (xTop - xLo) * q;
      const thick =
        0.2 +
        1.2 * shape.bow * q * q * q +
        0.5 * shape.wake * Math.pow(1 - q, 4);
      const o0 = 0.05 + h2 * thick;
      const size0 = k * (1.2 + 0.3 * h3 + 0.3 * q * shape.bow);
      const gap = BAND_GAP * size0;
      const fl = 0.8 + 0.2 * Math.sin(f.played * 1.7 * calm + s * 1.9);
      // Whitest forward, thinning amidships, a little again at her quarter.
      const white = Math.min(1, 0.6 + 0.4 * q * q + 0.25 * Math.pow(1 - q, 6));
      const a = white * wash * fl * Math.min(1, q * 10, (1 - q) * 10 + 0.4);
      for (let j = 0; j < SIDE_STREAK && out.n < limit; j += 1) {
        const x = x0 - j * gap;
        if (x < xLo) break;
        if (!this.sideAt(x, side, p)) continue;
        const o = o0 + (fxHash(s * 8 + j, 35.3) - 0.5) * 0.12;
        const wx = p[0] + side * px * o;
        const wz = p[2] + side * pz * o;
        if (!this.open(f, wx, wz)) continue;
        out.pushFlat(
          wx,
          f.seaY(wx, wz) + 0.05 + 0.05 * h3,
          wz,
          FOAM_R,
          FOAM_G,
          FOAM_B,
          a * (0.7 + 0.3 * fxHash(s * 8 + j, 36.1)),
          size0
        );
      }
    }
  }

  /**
   * The churned water behind her stern: the centre track and the Kelvin
   * arms, each streak laid where her stern was `age` shown seconds ago (so
   * a turning ship's wake bends with her path, and at 1× a streak stays
   * put on the sea as she draws away from it), lying along the flow.
   */
  private sternWake(
    f: DamageFxFrame,
    out: FxBuffer,
    limit: number,
    part: BodyPose["part"],
    shape: WakeShape,
    calm: number,
    budget: number
  ): void {
    const track = f.track;
    const t0 = track.frames[0].t;
    // Her speed at the first frame, for the run-in before it.
    const v0 = t0 > f.t - WAKE_AGE_S ? hullSpeedAt(track, t0, part) : 0;
    if (!this.sternAt(f, part, f.t, t0, v0)) return;
    const sx = this.place.x;
    const sz = this.place.y;
    const k = this.sizeK;
    const half = this.halfBeam * 0.8;
    const more = Math.min(1, 0.3 + shape.wake);
    const churns = Math.ceil((budget * SHARE_CHURN * more) / CHURN_STREAK);
    const armsPer = Math.ceil((budget * SHARE_ARMS * more) / ARM_STREAK / 2);
    for (let s = 0; s < churns + armsPer * 2 && out.n < limit; s += 1) {
      const arm = s >= churns;
      const slot = arm ? (s - churns) >> 1 : s;
      const slots = arm ? armsPer : churns;
      const h1 = fxHash(s, arm ? 21.1 : 11.3);
      const h2 = fxHash(s, arm ? 22.9 : 12.7);
      const h3 = fxHash(s, arm ? 23.7 : 13.9);
      // Each streak in its own slot of its part's life (evenly spread, so
      // the track and the arms read as lines, not scattered flecks). An
      // arm's age runs at 1 s a second, so it stays put on the sea; the
      // churn crowds close astern, where the white water is thickest.
      const life = arm ? ARM_LIFE_S : CHURN_LIFE_S;
      const v = frac((slot + 0.7 * h1) / slots + (f.played * calm) / life);
      const age = arm ? v * life : life * Math.pow(v, 1.3);
      if (!this.sternAt(f, part, f.t - age, t0, v0)) continue;
      const bx = this.place.x;
      const bz = this.place.y;
      // Her heading then (three x, z), and across it to port.
      const fx = Math.cos(this.place.yaw);
      const fz = -Math.sin(this.place.yaw);
      const qx = -Math.sin(this.place.yaw);
      const qz = -Math.cos(this.place.yaw);
      const fadeIn = Math.min(1, age * 2, (1 - v) * 6);
      let lat: number;
      let a: number;
      let size0: number;
      // The streak's direction: aft along her path, or out along an arm.
      let dx: number;
      let dz: number;
      let count: number;
      if (arm) {
        const behind = Math.hypot(bx - sx, bz - sz);
        const side = (s - churns) % 2 === 0 ? 1 : -1;
        lat =
          side * (0.5 * half + behind * KELVIN_TAN + (h2 - 0.5) * 1.2 * calm);
        a = shape.wake * Math.pow(1 - v, 0.7) * (0.65 + 0.35 * h3);
        size0 = k * (1.2 + 0.5 * h3 + 0.5 * v);
        dx = -fx * KELVIN_COS + side * qx * KELVIN_SIN;
        dz = -fz * KELVIN_COS + side * qz * KELVIN_SIN;
        count = ARM_STREAK;
      } else {
        // Narrow and white behind her screws, spreading and greying aft.
        const w = half * 0.35 + (0.45 * shape.spreadM - half * 0.35) * v;
        lat = (h2 * 2 - 1) * Math.abs(h2 * 2 - 1) * w;
        a = shape.wake * Math.pow(1 - v, 0.7) * (0.65 + 0.35 * h3);
        size0 = k * (1.8 + 0.8 * h3);
        dx = -fx;
        dz = -fz;
        count = CHURN_STREAK;
      }
      a *= fadeIn;
      // The churn is broken water, its flecks further apart than an arm's.
      const gap = (arm ? STREAK_GAP : CHURN_GAP) * size0;
      const mid = (count - 1) / 2;
      // Across the streak (perpendicular to its direction).
      const cx = -dz;
      const cz = dx;
      for (let j = 0; j < count && out.n < limit; j += 1) {
        const hj = fxHash(s * 16 + j, arm ? 25.1 : 15.7);
        const along = (j - mid) * gap * (0.8 + 0.4 * hj);
        const across =
          (fxHash(s * 16 + j, 26.3) - 0.5) * (arm ? 0.6 : 1.4) * size0 * calm;
        const x = bx + qx * lat + dx * along + cx * across;
        const z = bz + qz * lat + dz * along + cz * across;
        if (!this.open(f, x, z)) continue;
        // Ragged: smaller at the streak's ends, each fleck its own white.
        const taper = 1 - (0.4 * Math.abs(j - mid)) / Math.max(1, mid);
        out.pushFlat(
          x,
          f.seaY(x, z) + 0.06 + 0.06 * hj,
          z,
          FOAM_R,
          FOAM_G,
          FOAM_B,
          a * (0.55 + 0.45 * hj),
          size0 * taper * (0.75 + 0.35 * hj)
        );
      }
    }
  }

  /**
   * Her stern's place on the sea at shown `ts` (three x into place.x,
   * three z into place.y, heading into place.yaw): before the track's
   * first frame, run back along her heading at `v0` (the run-in).
   */
  private sternAt(
    f: DamageFxFrame,
    part: BodyPose["part"],
    ts: number,
    t0: number,
    v0: number
  ): boolean {
    const p = this.place;
    if (!hullPlaceAt(f.track, Math.max(ts, t0), part, p)) return false;
    if (ts < t0) {
      const back = v0 * (ts - t0);
      p.x += Math.cos(p.yaw) * back;
      p.y += Math.sin(p.yaw) * back;
    }
    const ex = p.x + Math.cos(p.yaw) * this.sternX;
    const ey = p.y + Math.sin(p.yaw) * this.sternX;
    p.x = ex;
    p.y = -ey;
    return true;
  }
}
