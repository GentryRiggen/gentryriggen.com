import type { QualityTier } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { CD_OPENING } from "@/lib/shipwreck/sim/constants";
import { hullHalfBreadth, type HullModel } from "@/lib/shipwreck/sim/geometry";
import type {
  BodyPose,
  SimFrame,
  SimTrack,
  TrackHole,
} from "@/lib/shipwreck/sim/track";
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
 * Water pouring in at each open hole, by the sim's own inflow through it
 * (`SimFrame.holeM3s`, per `SimTrack.holes`). Most holes are under the
 * waterline: the sea rushing in through them drags the surface down and
 * churns it, so over each one a patch of foam boils on the sea against her
 * side, swirling, bubbling and drawn in toward her (`boilOf`), its size
 * and strength by the inflow. A hole at the waterline also throws white
 * water up and pours it in (`jetOf`). Both fade as her space fills (the
 * head falls, so does the flow); the patch fades only once the hole is
 * very deep, and nothing shows for a trickle, a dry hole, or once she lies
 * far over. At night the foam is lit by her own lights (`SimFrame.power`)
 * until they fail. Every ship with holes, the giants included.
 */

/** Inflow under this (m³/s) shows nothing (a trickle, or water going out). */
export const HOLE_MIN_M3S = 0.05;
/** A hole whose bottom is this far over the sea is dry (m). */
export const HOLE_DRY_M = 0.2;
/** Inflow (m³/s) at which a waterline hole pours at full strength. */
export const JET_FULL_M3S = 2;
/** A jet is full while the hole's top is at most this far under (m)... */
export const JET_FADE_M = 0.5;
/** ...and gone once its top is this deep (the hole is under: a patch). */
export const JET_DEEP_M = 1.5;
/** Inflow (m³/s) from which a patch shows at its least (it fades in). */
export const BOIL_SEEN_M3S = 0.12;
/** Inflow (m³/s) at which the patch over a hole boils at full strength. */
export const BOIL_FULL_M3S = 2.5;
/** The patch's radius: `BOIL_R0_M + BOIL_RQ · √q` m, at most `BOIL_MAX_R_M`. */
export const BOIL_R0_M = 2.5;
export const BOIL_RQ = 2.2;
export const BOIL_MAX_R_M = 14;
/** From this depth (m, the hole's top) the patch fades out... */
export const BOIL_FADE_M = 14;
/** ...and is gone this deep: so far down, no sign reaches the surface. */
export const BOIL_DEEP_M = 20;
/** Points per waterline jet at full strength by tier. */
export const JET_POINTS: Record<QualityTier, number> = {
  high: 140,
  medium: 90,
  low: 36,
};
/** Points per boiling patch at full strength (and ~6 m radius) by tier. */
export const BOIL_POINTS: Record<QualityTier, number> = {
  high: 220,
  medium: 140,
  low: 56,
};
/** The share of a jet's points that lie on the sea as foam. */
const JET_FOAM_SHARE = 0.35;
/** The share of a patch's points that are bubbles popping up (not flat). */
const BUBBLE_SHARE = 0.35;
/** Underwater holes this close (m, on the same side) share one patch. */
export const MERGE_M = 6;
/** Lying this far over (|cos pitch · cos roll| under it): nothing. */
const LYING_OVER = 0.3;
/** At night, foam lit by her lamps: colour 1 + this · power (`FxBuffer`). */
export const NIGHT_LIT = 0.7;
/** Ship-frame heights (1 m apart, from a hole's bottom) of her side table. */
const SIDE_ROWS = 40;

/** How much of a snag's flow still shows: down on a shallow river's bed
 *  the water goes still (the sim's frames have a flow to the last). */
function stillLeft(t: number): number {
  return clamp((200 - t) / 70, 0, 1);
}

/** How one hole's white water looks now (`jetOf`). */
export interface HoleJet {
  /** 0..1: how strongly it pours (the points' alpha and count). */
  amount: number;
  /** How far out from her side the white water reaches (m). */
  reachM: number;
  /** How high its spray is thrown (m). */
  heightM: number;
  /** A droplet's size (m). */
  sizeM: number;
}

/** How the patch of foam over one underwater hole looks now (`boilOf`). */
export interface HoleBoil {
  /** 0..1: how strongly it churns (the points' alpha and count). */
  amount: number;
  /** The patch's radius on the sea (m). */
  radiusM: number;
  /** How high its bubbles pop up (m). */
  liftM: number;
}

/**
 * A waterline hole's white water from the sea's inflow through it (`qM3s`,
 * + in), its area, and how deep its top and bottom are under the sea (m,
 * + under; a top above the sea is negative). The jet's speed is
 * v = q / (Cd·A): the reach and height grow with it and with the flow.
 * Nothing for a trickle or water going out, a hole dry above the sea, or
 * one whose top is `JET_DEEP_M` under (`boilOf` shows that one); fading
 * from `JET_FADE_M`. Writes into `out` (no allocation) if given.
 */
export function jetOf(
  qM3s: number,
  areaM2: number,
  topUnderM: number,
  bottomUnderM: number,
  out: HoleJet = { amount: 0, reachM: 0, heightM: 0, sizeM: 0 }
): HoleJet {
  out.amount = 0;
  out.reachM = 0;
  out.heightM = 0;
  out.sizeM = 0;
  if (
    !(qM3s > HOLE_MIN_M3S) ||
    !(areaM2 > 0) ||
    bottomUnderM < -HOLE_DRY_M ||
    topUnderM >= JET_DEEP_M
  )
    return out;
  const flow = clamp(Math.sqrt((qM3s - HOLE_MIN_M3S) / JET_FULL_M3S), 0, 1);
  const deep = clamp(
    (JET_DEEP_M - topUnderM) / (JET_DEEP_M - JET_FADE_M),
    0,
    1
  );
  const v = qM3s / (CD_OPENING * areaM2);
  const sq = Math.sqrt(qM3s);
  out.amount = flow * deep;
  out.reachM = clamp(0.8 + 0.1 * v + 0.7 * sq, 0.8, 10) * (0.5 + 0.5 * deep);
  out.heightM = clamp(0.4 + 0.06 * v + 0.3 * sq, 0.4, 4) * deep;
  out.sizeM = clamp(0.6 + 0.15 * sq + 0.15 * Math.sqrt(areaM2), 0.6, 2.4);
  return out;
}

/**
 * The patch of foam the sea churns up over a hole whose top is under it,
 * from the inflow (`qM3s`) and that depth (m, + under). Radius
 * `BOIL_R0_M + BOIL_RQ·√q` (to `BOIL_MAX_R_M`); strength from 0.3 (once
 * past a trickle, `BOIL_SEEN_M3S`) rising with √(q / full), so 0.5 m³/s
 * is a modest patch, 2+ a clear one and 30+ a big boiling
 * one (wider, bubbles popping higher). Nothing for a trickle or a hole
 * still above the sea; it fades in as the hole's top goes under and out
 * from `BOIL_FADE_M` to `BOIL_DEEP_M`. Writes into `out` if given.
 */
export function boilOf(
  qM3s: number,
  topUnderM: number,
  out: HoleBoil = { amount: 0, radiusM: 0, liftM: 0 }
): HoleBoil {
  out.amount = 0;
  out.radiusM = 0;
  out.liftM = 0;
  if (!(qM3s > HOLE_MIN_M3S) || topUnderM >= BOIL_DEEP_M) return out;
  const flow = clamp(Math.sqrt((qM3s - HOLE_MIN_M3S) / BOIL_FULL_M3S), 0, 1);
  // A slow inflow still stirs a patch you can see; it fades in from a trickle.
  const seen = clamp(
    (qM3s - HOLE_MIN_M3S) / (BOIL_SEEN_M3S - HOLE_MIN_M3S),
    0,
    1
  );
  const wet = clamp(topUnderM + 0.5, 0, 1);
  const deep = clamp(
    (BOIL_DEEP_M - topUnderM) / (BOIL_DEEP_M - BOIL_FADE_M),
    0,
    1
  );
  const sq = Math.sqrt(qM3s);
  out.amount = seen * (0.3 + 0.7 * flow) * wet * deep;
  if (out.amount <= 0) return out;
  out.radiusM = Math.min(BOIL_MAX_R_M, BOIL_R0_M + BOIL_RQ * sq);
  out.liftM = clamp(0.4 + 0.25 * sq, 0.4, 2) * deep;
  return out;
}

/** The body that holds ship-frame x: the part on its side of the break. */
export function bodyAt(
  frame: SimFrame,
  track: SimTrack,
  x: number
): BodyPose | null {
  const bodies = frame.bodies;
  if (bodies.length === 0) return null;
  if (bodies.length === 1 || track.breakX === null) return bodies[0];
  const part = x >= track.breakX ? "bow" : "stern";
  for (let k = 0; k < bodies.length; k += 1)
    if (bodies[k].part === part) return bodies[k];
  return bodies[0];
}

/** Floats kept per live hole between the measure and the draw. */
const STRIDE = 20;
// Offsets into a hole's `live` row.
const SX = 0; // her side at the sea over the hole (three x, y, z)
const SEA = 1;
const SZ = 2;
const NX = 3; // outward from her side, flat on the sea
const NZ = 4;
const AX = 5; // along her, flat on the sea
const AZ = 6;
const JET = 7; // jetOf: amount, reach, height, size; then the spread
const REACH = 8;
const HEIGHT = 9;
const SIZE = 10;
const SPREAD = 11;
const BOIL = 12; // boilOf: amount, radius, lift
const RADIUS = 13;
const LIFT = 14;
const Q = 15; // the hole's own inflow (m³/s), its top's depth, its side
const TOP = 16;
const SIDE = 17;
const BX = 18; // the patch's middle at her side (its group's, by inflow)
const BZ = 19;

/** Water pouring in at each open hole (see the file's note). */
export class HoleJets implements DamageEffect {
  private readonly p: V3 = [0, 0, 0];
  private readonly w0: V3 = [0, 0, 0];
  private readonly wn: V3 = [0, 0, 0];
  private readonly wa: V3 = [0, 0, 0];
  private readonly jet: HoleJet = {
    amount: 0,
    reachM: 0,
    heightM: 0,
    sizeM: 0,
  };
  private readonly boil: HoleBoil = { amount: 0, radiusM: 0, liftM: 0 };
  /** Per hole: where and how it pours this frame (`STRIDE` floats). */
  private live = new Float64Array(0);
  private jetCounts = new Int32Array(0);
  private boilCounts = new Int32Array(0);
  /** Per hole this frame: 0 not shown, 1 measured, 2 in another's patch. */
  private state = new Int8Array(0);
  /** Per hole: her half-breadth over it, 1 m apart up from its bottom. */
  private side = new Float64Array(0);
  private sideFor: readonly TrackHole[] | null = null;
  /** The foam's colour this frame (her lights at night). */
  private r = 1;
  private g = 1;
  private b = 1;
  private alpha = 1;

  constructor(
    readonly spec: ShipSpec,
    readonly hull: HullModel
  ) {}

  update(f: DamageFxFrame, out: FxBuffer): void {
    const holes = f.track.holes;
    const q = f.frame.holeM3s;
    if (!holes || !q || q.length !== holes.length || holes.length === 0) return;
    if (this.jetCounts.length < holes.length) {
      this.live = new Float64Array(holes.length * STRIDE);
      this.jetCounts = new Int32Array(holes.length);
      this.boilCounts = new Int32Array(holes.length);
      this.state = new Int8Array(holes.length);
    }
    if (this.sideFor !== holes) this.buildSide(holes);
    const jetPer = JET_POINTS[f.quality];
    const L = this.live;
    let want = 0;
    for (let i = 0; i < holes.length; i += 1) {
      this.jetCounts[i] = 0;
      this.boilCounts[i] = 0;
      this.state[i] = 0;
      const h = holes[i];
      if (f.t < h.t || !(q[i] > 0)) continue;
      const pose = bodyAt(f.frame, f.track, h.x);
      // On the bed of a shallow river, full: the water is still.
      const flow = f.spec.cause === "snag" ? q[i] * stillLeft(f.t) : q[i];
      if (!pose || !this.measure(f, i, h, pose, flow)) continue;
      this.state[i] = 1;
      const jet = L[i * STRIDE + JET];
      if (jet > 0) this.jetCounts[i] = Math.ceil(jetPer * (0.3 + 0.7 * jet));
      want += this.jetCounts[i];
    }
    want += this.groupPatches(f, holes.length);
    if (want === 0) return;
    this.light(f);
    const budget = FX_BUDGET[f.quality].jets;
    const share = want > budget ? budget / want : 1;
    const end = out.n + budget;
    for (let i = 0; i < holes.length; i += 1) {
      const nb = Math.floor(this.boilCounts[i] * share);
      if (nb > 0 && !this.drawBoil(f, out, i, nb, end)) return;
      const nj = Math.floor(this.jetCounts[i] * share);
      if (nj > 0 && !this.drawJet(f, out, i, nj, end)) return;
    }
  }

  /**
   * One patch per cluster of underwater holes: holes on the same side
   * within `MERGE_M` of each other stir the same water, so their inflows
   * add (a row of small holes reads as the one rush it is). Fills each
   * group's first hole's patch and point count; returns the points wanted.
   */
  private groupPatches(f: DamageFxFrame, count: number): number {
    const L = this.live;
    const boilPer = BOIL_POINTS[f.quality];
    let want = 0;
    for (let i = 0; i < count; i += 1) {
      const o = i * STRIDE;
      L[o + BOIL] = 0;
      if (this.state[i] !== 1 || !(L[o + TOP] > -0.5)) continue;
      let sum = L[o + Q];
      let top = L[o + TOP];
      let bx = L[o + SX] * sum;
      let bz = L[o + SZ] * sum;
      for (let j = i + 1; j < count; j += 1) {
        const oj = j * STRIDE;
        if (
          this.state[j] !== 1 ||
          L[oj + SIDE] !== L[o + SIDE] ||
          !(L[oj + TOP] > -0.5) ||
          Math.hypot(L[oj + SX] - L[o + SX], L[oj + SZ] - L[o + SZ]) > MERGE_M
        )
          continue;
        this.state[j] = 2;
        const qj = L[oj + Q];
        sum += qj;
        top = Math.min(top, L[oj + TOP]);
        bx += L[oj + SX] * qj;
        bz += L[oj + SZ] * qj;
      }
      const boil = boilOf(sum, top, this.boil);
      if (boil.amount <= 0) continue;
      L[o + BOIL] = boil.amount;
      L[o + RADIUS] = boil.radiusM;
      L[o + LIFT] = boil.liftM;
      L[o + BX] = bx / sum;
      L[o + BZ] = bz / sum;
      // A wider patch needs more foam to stay as thick.
      this.boilCounts[i] = Math.ceil(
        boilPer * (0.25 + 0.75 * boil.amount) * clamp(boil.radiusM / 6, 0.6, 2)
      );
      want += this.boilCounts[i];
    }
    return want;
  }

  /** The foam's colour: white by day, lit by her lamps at night. */
  private light(f: DamageFxFrame): void {
    if (f.day) {
      this.r = 0.95;
      this.g = 0.96;
      this.b = 0.97;
      this.alpha = 0.9;
      return;
    }
    // Over 1 is her own light (undimmed at night); as her lights fail it
    // falls back to plain 1 (pale foam at the night's dimming).
    const lit = NIGHT_LIT * clamp(f.frame.power, 0, 1);
    this.r = 1 + lit;
    this.g = 1 + lit * 0.93;
    this.b = 1 + lit * 0.8;
    this.alpha = 0.95;
  }

  /** Her half-breadth over each hole, 1 m apart up from its bottom (once). */
  private buildSide(holes: readonly TrackHole[]): void {
    this.side = new Float64Array(holes.length * SIDE_ROWS);
    for (let i = 0; i < holes.length; i += 1) {
      const h = holes[i];
      let last = Math.abs(h.y);
      for (let j = 0; j < SIDE_ROWS; j += 1) {
        const hb = hullHalfBreadth(this.hull, h.x, h.zLow + j);
        // Over her hull's top (or off it): keep the last breadth found.
        if (hb > 0) last = hb;
        this.side[i * SIDE_ROWS + j] = last;
      }
    }
    this.sideFor = holes;
  }

  /** Her half-breadth over hole i at ship height z (the side table). */
  private sideAt(i: number, h: TrackHole, z: number): number {
    const u = clamp(z - h.zLow, 0, SIDE_ROWS - 1);
    const j = Math.min(SIDE_ROWS - 2, Math.floor(u));
    const t = u - j;
    const s = this.side;
    const o = i * SIDE_ROWS;
    return s[o + j] + (s[o + j + 1] - s[o + j]) * t;
  }

  /** Hole i's side point at the sea, directions and jet into `live`. */
  private measure(
    f: DamageFxFrame,
    i: number,
    h: TrackHole,
    pose: BodyPose,
    qM3s: number
  ): boolean {
    const lift = Math.cos(pose.pitch) * Math.cos(pose.roll);
    // Lying far over (or keel up), her side is not where the sea is.
    if (Math.abs(lift) < LYING_OVER) return false;
    const zc = (h.zLow + h.zHigh) / 2;
    const p = this.p;
    p[0] = h.x;
    p[1] = h.y;
    p[2] = zc;
    shipToThreeInto(pose, p, this.w0);
    const ez = this.w0[1] - f.seaY(this.w0[0], this.w0[2]);
    // Heights along her side are linear in ship z (slope cos p · cos r).
    const top = -(ez + lift * (h.zHigh - zc));
    const bottom = -(ez + lift * (h.zLow - zc));
    const jet = jetOf(qM3s, h.areaM2, top, bottom, this.jet);
    // Neither pouring at the waterline nor under the sea (a patch's part).
    if (jet.amount <= 0 && !(top > -0.5 && top < BOIL_DEEP_M)) return false;
    // Her side where it meets the sea over the hole (its flare included).
    const zSea = Math.max(h.zLow, zc - ez / lift);
    const sign = h.side === "port" ? 1 : -1;
    p[1] = sign * this.sideAt(i, h, zSea);
    p[2] = zSea;
    shipToThreeInto(pose, p, this.w0);
    p[1] += sign;
    shipToThreeInto(pose, p, this.wn);
    p[0] = h.x + 1;
    p[1] -= sign;
    shipToThreeInto(pose, p, this.wa);
    // Unit outward and along (three axes), flattened onto the sea.
    let nx = this.wn[0] - this.w0[0];
    let nz = this.wn[2] - this.w0[2];
    const nl = Math.hypot(nx, nz) || 1;
    nx /= nl;
    nz /= nl;
    let ax = this.wa[0] - this.w0[0];
    let az = this.wa[2] - this.w0[2];
    const al = Math.hypot(ax, az) || 1;
    ax /= al;
    az /= al;
    const o = i * STRIDE;
    const L = this.live;
    L[o + SX] = this.w0[0];
    L[o + SEA] = f.seaY(this.w0[0], this.w0[2]);
    L[o + SZ] = this.w0[2];
    L[o + NX] = nx;
    L[o + NZ] = nz;
    L[o + AX] = ax;
    L[o + AZ] = az;
    L[o + JET] = jet.amount;
    L[o + REACH] = jet.reachM;
    L[o + HEIGHT] = jet.heightM;
    L[o + SIZE] = jet.sizeM;
    L[o + SPREAD] = clamp(1 + 1.2 * Math.sqrt(h.areaM2), 1, 8);
    L[o + Q] = qM3s;
    L[o + TOP] = top;
    L[o + SIDE] = sign;
    return true;
  }

  /**
   * Hole i's patch of foam: `n` points over a half-ellipse on the sea
   * against her side, swirling round its middle and drawn in toward her
   * over each one's life; most lie flat (streaks), a quarter are bubbles
   * popping up. Each appears, fades and comes back in place by wall time.
   * False once the buffer or the budget is full.
   */
  private drawBoil(
    f: DamageFxFrame,
    out: FxBuffer,
    i: number,
    n: number,
    end: number
  ): boolean {
    const L = this.live;
    const o = i * STRIDE;
    const sx = L[o + BX];
    const sz = L[o + BZ];
    const nx = L[o + NX];
    const nz = L[o + NZ];
    const ax = L[o + AX];
    const az = L[o + AZ];
    const amount = L[o + BOIL];
    const radius = L[o + RADIUS];
    const calm = f.reducedMotion;
    const slow = calm ? 2.5 : 1;
    const pop = L[o + LIFT] * (calm ? 0.4 : 1);
    // Neighbouring holes turn opposite ways (the patches tangle).
    const spin = ((i % 2 === 0 ? 1 : -1) * (0.15 + 0.2 * amount)) / slow;
    const seed = i * 5.17 + 11;
    const { r, g, b } = this;
    const a0 = this.alpha * (0.45 + 0.55 * amount);
    for (let k = 0; k < n; k += 1) {
      if (out.n >= end) return false;
      const life = (0.9 + 1.4 * fxHash(k, seed)) * slow;
      const a = (((f.wall / life + fxHash(k, seed + 1)) % 1) + 1) % 1;
      const rr = Math.sqrt(fxHash(k, seed + 2));
      // Inner foam turns faster: a churning swirl, not a turntable.
      const ang =
        fxHash(k, seed + 3) * Math.PI * 2 + spin * f.wall * (1.6 - rr);
      const u = rr * Math.cos(ang);
      const v = rr * Math.sin(ang);
      // Centred outboard of her side, longer along her; drawn in to her.
      const off = Math.max(0.25, radius * (0.45 + 0.6 * v) * (1 - 0.35 * a));
      const along = radius * 1.25 * u;
      const x = sx + nx * off + ax * along;
      const z = sz + nz * off + az * along;
      const sea = f.seaY(x, z);
      const swell = Math.sin(Math.PI * a);
      // Thicker in the middle and against her side.
      const alpha = a0 * (0.55 + 0.45 * (1 - rr)) * Math.pow(swell, 0.6);
      if (fxHash(k, seed + 4) < BUBBLE_SHARE) {
        // A bubble bursting up out of the churn.
        const y = sea + 0.05 + pop * (0.4 + 0.6 * fxHash(k, seed + 5)) * swell;
        const s = 0.4 + 0.6 * fxHash(k, seed + 6);
        if (!out.push(x, y, z, r, g, b, alpha, s)) return false;
      } else {
        const s = (0.6 + 1.4 * fxHash(k, seed + 7)) * (0.75 + 0.35 * swell);
        if (!out.pushFlat(x, sea + 0.06, z, r, g, b, alpha * 0.85, s))
          return false;
      }
    }
    return true;
  }

  /** Hole i's waterline jet: `n` points; false once full. */
  private drawJet(
    f: DamageFxFrame,
    out: FxBuffer,
    i: number,
    n: number,
    end: number
  ): boolean {
    const L = this.live;
    const o = i * STRIDE;
    const x0 = L[o + SX];
    const sea = L[o + SEA];
    const z0 = L[o + SZ];
    const nx = L[o + NX];
    const nz = L[o + NZ];
    const ax = L[o + AX];
    const az = L[o + AZ];
    const amount = L[o + JET];
    const reach = L[o + REACH];
    const height = L[o + HEIGHT];
    const size = L[o + SIZE];
    const spread = L[o + SPREAD];
    const calm = f.reducedMotion;
    const slow = calm ? 2.5 : 1;
    const lift = calm ? 0.6 : 1;
    const seed = i * 7.31 + 3;
    const { r, g, b } = this;
    const a0 = this.alpha;
    for (let k = 0; k < n; k += 1) {
      if (out.n >= end) return false;
      const life = (0.7 + 0.7 * fxHash(k, seed)) * slow;
      const a = (((f.wall / life + fxHash(k, seed + 1)) % 1) + 1) % 1;
      const along0 = (fxHash(k, seed + 2) - 0.5) * spread;
      if (fxHash(k, seed + 3) < JET_FOAM_SHARE) {
        // Foam on the sea, drifting in toward her side.
        const off =
          reach *
          (0.15 + 0.85 * Math.sqrt(fxHash(k, seed + 4))) *
          (1 - 0.3 * a);
        const along = along0 * (1 + reach / spread);
        const x = x0 + nx * off + ax * along;
        const z = z0 + nz * off + az * along;
        const alpha = a0 * amount * 0.7 * Math.sin(Math.PI * a);
        const s = size * (1.2 + fxHash(k, seed + 5));
        if (!out.pushFlat(x, f.seaY(x, z) + 0.06, z, r, g, b, alpha, s))
          return false;
      } else {
        // White water thrown up off the sea beside her, drawn in to the hole.
        const off = reach * (1 - a) * (0.3 + 0.7 * fxHash(k, seed + 4));
        const along = along0 * (1 - 0.5 * a);
        const up =
          height * lift * (0.5 + 0.8 * fxHash(k, seed + 5)) * 4 * a * (1 - a);
        const x = x0 + nx * off + ax * along;
        const z = z0 + nz * off + az * along;
        const alpha =
          a0 *
          amount *
          (0.6 + 0.4 * (1 - a)) *
          (0.8 + 0.2 * fxHash(k, seed + 6));
        const s = size * (0.6 + 0.8 * fxHash(k, seed + 7));
        if (!out.push(x, sea + 0.1 + up, z, r, g, b, alpha, s)) return false;
      }
    }
    return true;
  }
}
