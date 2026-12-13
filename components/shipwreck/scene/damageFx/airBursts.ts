import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { PERMEABILITY } from "@/lib/shipwreck/sim/constants";
import { hullHalfBreadth, type HullModel } from "@/lib/shipwreck/sim/geometry";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { compartmentSamples } from "@/lib/shipwreck/xray";
import { shipToThreeInto, type V3 } from "../cameraMath";
import { bubblesAt } from "../poseidonEffects";
import {
  FX_BUDGET,
  clamp,
  fxHash,
  type DamageEffect,
  type DamageFxFrame,
  type FxBuffer,
} from "./fxFrame";

/**
 * Air bursting out as her spaces fill (`DamageFx`): water coming into a
 * compartment pushes the same volume of air out of it, through the hatches,
 * vents and funnel casings over it. Where that opening is near the sea the
 * air shows: at or just above the surface, white gouts of spray blowing up
 * 2 to 8 m by the rate; under it, a wide patch of white foam boiling on the
 * sea right over it (its radius growing with the root of the rate), fading
 * by 12 m deep (the air spreads and rises unseen); high and dry, only a
 * faint whisper. As her bow goes under, each space's patch shows while it
 * floods and stops once it is full, so the boil marches aft. The rate is
 * read off the track at the shown time (fill now against a few seconds
 * before), so seeking shows the right moment. At night the foam is lit by
 * her own lights (`SimFrame.power`) until they fail. Looks only: the sim's
 * physics is read, never changed.
 */

/** Shown seconds the fill rate is measured over. */
export const AIR_WINDOW_S = 6;
/**
 * Below this air rate (m³/s) nothing shows. Low: late in a slow sinking a
 * flooding space under her foredeck takes only a few tenths of a m³/s, and
 * that is still a lot of air boiling up (the Titanic at 2 AM).
 */
export const AIR_MIN_M3S = 0.03;
/** At this rate (m³/s) and over, a burst is at its strongest. */
export const AIR_FULL_M3S = 8;
/** A vent this deep (m) or deeper shows nothing (its air rises unseen). */
export const AIR_DEEP_M = 12;
/** The boil is at full strength down to this depth (m), fading to `AIR_DEEP_M`. */
const AIR_BOIL_FULL_M = 5;
/** The boil's radius: `AIR_R0_M + AIR_RQ · √rate` m, at most `AIR_MAX_R_M`. */
export const AIR_R0_M = 5;
export const AIR_RQ = 3;
export const AIR_MAX_R_M = 14;
/** Spray at full strength up to this height over the sea (m)... */
const AIR_SPRAY_FULL_M = 0.8;
/** ...and out to this depth under it (a vent just awash throws spray too). */
const AIR_SPRAY_UNDER_M = 1;
/** Spray fades to the whisper by this height (m)... */
const AIR_WHISPER_FROM_M = 2.5;
/** ...and to nothing by this one. */
const AIR_WHISPER_TO_M = 15;
/** A high, dry vent's whisper (share of the full spray). */
const AIR_WHISPER = 0.12;
/** The gouts' height (m) at the least rate shown and at full. */
const AIR_SPRAY_LOW_M = 2;
const AIR_SPRAY_HIGH_M = 8;
/** One vent at full strength takes this share of the tier's budget. */
export const AIR_VENT_SHARE = 0.4;
/** A vent showing less than this (0..1) is left out (no faint clutter). */
const AIR_SEEN = 0.04;
/** A vent's gouts want this many points per its boil's (a boil is wider). */
const AIR_SPRAY_WANT = 1;
/** Gouts weaker than this (0..1) want points by its share (whispers). */
const AIR_WHISPER_WANT = 0.3;
/** A point's alpha per its vent's strength (capped at 1). */
const AIR_ALPHA = 1.3;
/** The share of a boil's points that heave up round (the rest lie flat). */
const AIR_HEAVE_SHARE = 0.2;
/** At most this many vents per compartment. */
const MAX_VENTS = 4;
/** A paired vent's place across her deck (share of her half-breadth). */
const VENT_SIDE = 0.95;
/** At night, foam lit by her lamps: colour 1 + this · power (`FxBuffer`). */
export const AIR_NIGHT_LIT = 0.7;

/**
 * Air leaving a compartment (m³/s): the volume of water that came in over
 * the window (`fillNow` − `fillBefore` of `capacityM3`, `windowS` apart),
 * fading as the space nears full, and 0 once it is full or draining.
 */
export function airRate(
  fillNow: number,
  fillBefore: number,
  windowS: number,
  capacityM3: number
): number {
  if (!(windowS > 0) || !(capacityM3 > 0)) return 0;
  if (fillNow >= 0.995) return 0;
  const rate = ((fillNow - fillBefore) * capacityM3) / windowS;
  if (!(rate > 0)) return 0;
  return rate * clamp((0.995 - fillNow) / 0.05, 0, 1);
}

/** How one vent's air shows (`airBurstOf`). */
export interface AirBurst {
  /** 0..1: the white gouts blowing up from it (alpha and count). */
  spray: number;
  /** 0..1: the sea boiling white over it. */
  bubbles: number;
  /** How high the gouts blow (m). */
  heightM: number;
  /** The boil's radius on the sea (m). */
  radiusM: number;
  /** A droplet's size (m). */
  sizeM: number;
}

/** How strong `rateM3s` of air is, 0..1 (log scale, min to full). */
function levelOf(rateM3s: number): number {
  return clamp(
    Math.log(rateM3s / AIR_MIN_M3S) / Math.log(AIR_FULL_M3S / AIR_MIN_M3S),
    0,
    1
  );
}

/**
 * How `rateM3s` of air out of a vent `ventDepthM` under the sea (negative:
 * above it) shows: spray at or just above the surface, a boil on the sea
 * over a vent under it, a faint whisper from a high one, nothing from a
 * deep one. Writes into `out` (no allocation when one is passed).
 */
export function airBurstOf(
  rateM3s: number,
  ventDepthM: number,
  out: AirBurst = {
    spray: 0,
    bubbles: 0,
    heightM: 0,
    radiusM: 0,
    sizeM: 0,
  }
): AirBurst {
  out.spray = 0;
  out.bubbles = 0;
  out.heightM = 0;
  out.radiusM = 0;
  out.sizeM = 0;
  if (!(rateM3s > AIR_MIN_M3S) || !Number.isFinite(ventDepthM)) return out;
  const level = levelOf(rateM3s);
  // Any air worth showing reads clearly; more of it, stronger still.
  const s = 0.6 + 0.4 * level;
  const d = ventDepthM;
  // Under the sea: a boil over it, fading with depth.
  if (d > -0.3 && d < AIR_DEEP_M) {
    const deep = clamp((AIR_DEEP_M - d) / (AIR_DEEP_M - AIR_BOIL_FULL_M), 0, 1);
    // (Right at the surface it blends with the spray.)
    out.bubbles = s * deep * clamp((d + 0.3) / 0.6, 0, 1);
  }
  // At, just under or over the sea: spray, then a whisper, then nothing.
  if (d < AIR_SPRAY_UNDER_M) {
    const h = -d;
    let k: number;
    if (h <= AIR_SPRAY_FULL_M) k = 1;
    else if (h <= AIR_WHISPER_FROM_M)
      k =
        1 -
        ((1 - AIR_WHISPER) * (h - AIR_SPRAY_FULL_M)) /
          (AIR_WHISPER_FROM_M - AIR_SPRAY_FULL_M);
    else
      k =
        AIR_WHISPER *
        clamp(
          (AIR_WHISPER_TO_M - h) / (AIR_WHISPER_TO_M - AIR_WHISPER_FROM_M),
          0,
          1
        );
    // Under the surface the water smothers it, gone by `AIR_SPRAY_UNDER_M`.
    out.spray =
      s * k * clamp((AIR_SPRAY_UNDER_M - d) / AIR_SPRAY_UNDER_M, 0, 1);
  }
  out.heightM = AIR_SPRAY_LOW_M + (AIR_SPRAY_HIGH_M - AIR_SPRAY_LOW_M) * level;
  // The air spreads as it rises: a deeper vent boils a little wider.
  out.radiusM = Math.min(
    AIR_MAX_R_M,
    AIR_R0_M + AIR_RQ * Math.sqrt(rateM3s) + 0.25 * Math.max(0, d)
  );
  out.sizeM = 1.5 + 2 * level;
  return out;
}

/**
 * A compartment's fill (0..1) at shown time `t`, linearly between the
 * track's frames (as `fillAt` in `hullDamageMarks.ts`, by index here).
 */
export function compartmentFillAt(
  track: SimTrack,
  index: number,
  t: number
): number {
  const frames = track.frames;
  if (frames.length === 0) return 0;
  const last = frames.length - 1;
  if (t <= frames[0].t) return frames[0].water[index] ?? 0;
  if (t >= frames[last].t) return frames[last].water[index] ?? 0;
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = frames[lo].t;
  const b = frames[hi].t;
  const u = b > a ? (t - a) / (b - a) : 0;
  const va = frames[lo].water[index] ?? 0;
  return va + ((frames[hi].water[index] ?? 0) - va) * u;
}

/** Where a compartment's air comes out (ship frame) and its share. */
export interface AirVent {
  comp: number;
  x: number;
  y: number;
  z: number;
  weight: number;
}

/**
 * Each compartment's vents: its deck openings (the Fitzgerald's hatches and
 * vents, at most `MAX_VENTS`, spread along it) if it has any; else the
 * funnel casings over it and points along its deck at the sheer, in pairs
 * near her port and starboard sides (or over its wing for a side bunker).
 * Near her sides, not on the centre line: a space under her superstructure
 * breathes out through its doors and ports along her side, and a boil
 * there spreads on the open sea beside her where it can be seen (on the
 * centre line it would boil inside her deckhouses, hidden).
 */
export function airVentsOf(spec: ShipSpec, hull: HullModel): AirVent[] {
  const vents: AirVent[] = [];
  const xAt = (x: number) => clamp(x, hull.xMin, hull.xMax);
  spec.compartments.forEach((c, comp) => {
    const own: AirVent[] = [];
    const openings = (spec.deckOpenings ?? [])
      .filter((o) => o.compartmentId === c.id)
      .sort((a, b) => a.x - b.x);
    if (openings.length > 0) {
      const m = Math.min(MAX_VENTS, openings.length);
      for (let k = 0; k < m; k += 1) {
        const o = openings[Math.round(((k + 0.5) * openings.length) / m - 0.5)];
        const area = Math.max(o.areaM2, o.failedAreaM2 ?? 0, 0.1);
        own.push({ comp, x: o.x, y: o.y, z: o.z, weight: area });
      }
    } else {
      for (const f of spec.funnels) {
        if (f.dummy || f.x < c.fromX || f.x >= c.toX) continue;
        if (own.length >= MAX_VENTS - 1) break;
        own.push({ comp, x: f.x, y: 0, z: f.baseZ, weight: 1.5 });
      }
      const len = c.toX - c.fromX;
      const sp = c.span;
      const wing = sp && sp.side !== "centre" ? sp : null;
      const room = MAX_VENTS - own.length;
      const paired = !wing && room >= 2;
      const count = clamp(
        Math.round(len / 18),
        1,
        Math.max(1, Math.min(3, paired ? Math.floor(room / 2) : room))
      );
      for (let k = 0; k < count; k += 1) {
        const x = xAt(c.fromX + (len * (k + 0.5)) / count);
        const z = spec.sheerZ(x);
        const hb = hullHalfBreadth(hull, x, z - 0.5);
        if (wing) {
          const mid = (Math.min(wing.y, hb) + hb) / 2;
          own.push({
            comp,
            x,
            y: wing.side === "port" ? mid : -mid,
            z,
            weight: 1,
          });
        } else if (paired) {
          const y = VENT_SIDE * (sp ? Math.min(sp.y, hb) : hb);
          own.push({ comp, x, y: -y, z, weight: 1 });
          own.push({ comp, x, y, z, weight: 1 });
        } else {
          own.push({ comp, x, y: 0, z, weight: 1 });
        }
      }
    }
    const total = own.reduce((sum, v) => sum + v.weight, 0) || 1;
    for (const v of own) vents.push({ ...v, weight: v.weight / total });
  });
  return vents;
}

/** Each compartment's capacity (m³ of water it can take). */
function capacitiesOf(spec: ShipSpec, hull: HullModel): Float64Array {
  const out = new Float64Array(spec.compartments.length);
  spec.compartments.forEach((c, i) => {
    const perm = c.permeability ?? PERMEABILITY[c.kind];
    out[i] = compartmentSamples(hull, c).total * perm;
  });
  return out;
}

/** The body that holds ship-frame x in this frame, or null. */
function bodyAt(
  bodies: readonly BodyPose[],
  breakX: number | null,
  x: number
): BodyPose | null {
  let broken = false;
  for (const b of bodies) if (b.part !== "whole") broken = true;
  const part =
    !broken || breakX === null ? "whole" : x >= breakX ? "bow" : "stern";
  for (const b of bodies) if (b.part === part) return b;
  return null;
}

/** Air bursting out of filling compartments. */
export class AirBursts implements DamageEffect {
  private readonly cap: Float64Array;
  private readonly rate: Float64Array;
  private readonly vx: Float64Array;
  private readonly vy: Float64Array;
  private readonly vz: Float64Array;
  private readonly vShare: Float64Array;
  private readonly vComp: Int32Array;
  /** Per vent this frame: world x, y, z, the sea's y over it. */
  private readonly wx: Float64Array;
  private readonly wy: Float64Array;
  private readonly wz: Float64Array;
  private readonly sea: Float64Array;
  private readonly spray: Float64Array;
  private readonly bubbles: Float64Array;
  private readonly height: Float64Array;
  private readonly radius: Float64Array;
  private readonly size: Float64Array;
  private readonly strength: Float64Array;
  /** Live vents, strongest first. */
  private readonly order: Int32Array;
  private readonly p: V3 = [0, 0, 0];
  private readonly w: V3 = [0, 0, 0];
  private readonly burst: AirBurst = {
    spray: 0,
    bubbles: 0,
    heightM: 0,
    radiusM: 0,
    sizeM: 0,
  };
  /** The foam's colour this frame (over 1: lit by her lamps). */
  private r = 1;
  private g = 1;
  private b = 1;

  constructor(
    readonly spec: ShipSpec,
    readonly hull: HullModel
  ) {
    this.cap = capacitiesOf(spec, hull);
    this.rate = new Float64Array(spec.compartments.length);
    const vents = airVentsOf(spec, hull);
    const n = vents.length;
    this.vx = Float64Array.from(vents, (v) => v.x);
    this.vy = Float64Array.from(vents, (v) => v.y);
    this.vz = Float64Array.from(vents, (v) => v.z);
    this.vShare = Float64Array.from(vents, (v) => v.weight);
    this.vComp = Int32Array.from(vents, (v) => v.comp);
    this.wx = new Float64Array(n);
    this.wy = new Float64Array(n);
    this.wz = new Float64Array(n);
    this.sea = new Float64Array(n);
    this.spray = new Float64Array(n);
    this.bubbles = new Float64Array(n);
    this.height = new Float64Array(n);
    this.radius = new Float64Array(n);
    this.size = new Float64Array(n);
    this.strength = new Float64Array(n);
    this.order = new Int32Array(n);
  }

  /** Each compartment's air rate now (m³/s), into `rate`. */
  private measureRates(f: DamageFxFrame): boolean {
    const frames = f.track.frames;
    let any = false;
    this.rate.fill(0);
    if (frames.length === 0) return false;
    const tb = Math.max(frames[0].t, f.t - AIR_WINDOW_S);
    const window = f.t - tb;
    if (window <= 0.5) return false;
    for (let i = 0; i < this.rate.length; i += 1) {
      const now = compartmentFillAt(f.track, i, f.t);
      const before = compartmentFillAt(f.track, i, tb);
      const r = airRate(now, before, window, this.cap[i]);
      this.rate[i] = r;
      if (r > AIR_MIN_M3S) any = true;
    }
    return any;
  }

  /** Each vent's burst now; returns how many show, strongest first. */
  private measureVents(f: DamageFxFrame): number {
    const bodies = f.frame.bodies;
    const breakX = f.track.breakX;
    let live = 0;
    for (let v = 0; v < this.vx.length; v += 1) {
      this.strength[v] = 0;
      const rate = this.rate[this.vComp[v]] * this.vShare[v];
      if (!(rate > AIR_MIN_M3S)) continue;
      const body = bodyAt(bodies, breakX, this.vx[v]);
      if (!body) continue;
      this.p[0] = this.vx[v];
      this.p[1] = this.vy[v];
      this.p[2] = this.vz[v];
      shipToThreeInto(body, this.p, this.w);
      const sea = f.seaY(this.w[0], this.w[2]);
      const b = airBurstOf(rate, sea - this.w[1], this.burst);
      const strength = Math.max(b.spray, b.bubbles);
      if (strength < AIR_SEEN) continue;
      this.wx[v] = this.w[0];
      this.wy[v] = this.w[1];
      this.wz[v] = this.w[2];
      this.sea[v] = sea;
      this.spray[v] = b.spray;
      this.bubbles[v] = b.bubbles;
      this.height[v] = b.heightM;
      this.radius[v] = b.radiusM;
      this.size[v] = b.sizeM;
      this.strength[v] = strength;
      // Insertion into `order`, strongest first.
      let k = live;
      while (k > 0 && this.strength[this.order[k - 1]] < strength) {
        this.order[k] = this.order[k - 1];
        k -= 1;
      }
      this.order[k] = v;
      live += 1;
    }
    return live;
  }

  /** The foam's colour: white by day, lit by her lamps at night. */
  private light(f: DamageFxFrame): void {
    // Over 1 is her own light (undimmed at night, white by day); as her
    // lights fail it falls back to plain foam at the night's dimming.
    const lit = AIR_NIGHT_LIT * clamp(f.frame.power, 0, 1);
    this.r = 1 + lit;
    this.g = 1 + lit;
    this.b = 1 + lit;
  }

  /** Points a vent's boil wants (per `perVent`): more for a wider one. */
  private boilWant(v: number): number {
    return this.bubbles[v] * clamp(this.radius[v] / 5, 0.8, 2);
  }

  /**
   * Points a vent's gouts want (per `perVent`): a faint whisper from high
   * up wants only a few, leaving the budget to what reads.
   */
  private sprayWant(v: number): number {
    const spray = this.spray[v];
    return AIR_SPRAY_WANT * spray * Math.min(1, spray / AIR_WHISPER_WANT);
  }

  update(f: DamageFxFrame, out: FxBuffer): void {
    // The Poseidon keel up: her own effects bubble her air out.
    if (
      f.track.storm &&
      f.spec.cause === "wave" &&
      bubblesAt(f.track.events, f.t) > 0
    )
      return;
    if (f.frame.bodies.length === 0) return;
    if (!this.measureRates(f)) return;
    const live = this.measureVents(f);
    if (live === 0) return;
    this.light(f);
    // Each vent's points by its own strength (a lone whisper stays faint
    // and sparse), scaled down together when they would pass the budget.
    const budget = FX_BUDGET[f.quality].air;
    const perVent = budget * AIR_VENT_SHARE;
    let want = 0;
    for (let k = 0; k < live; k += 1) {
      const v = this.order[k];
      want += Math.max(2, perVent * (this.boilWant(v) + this.sprayWant(v)));
    }
    const scale = Math.min(1, budget / want);
    let left = budget;
    for (let k = 0; k < live && left > 0; k += 1) {
      const v = this.order[k];
      const boil = this.boilWant(v);
      const spray = this.sprayWant(v);
      const count = Math.min(
        left,
        Math.max(2, Math.round(perVent * (boil + spray) * scale))
      );
      const nb = Math.round((count * boil) / (boil + spray));
      if (!this.emitBoil(f, out, v, nb)) return;
      if (!this.emitSpray(f, out, v, count - nb)) return;
      left -= count;
    }
  }

  /**
   * White gouts blowing up from a vent at or just over the sea: each
   * droplet flies from its own launch, its speed by the gout it left in,
   * so the air comes out in surges (steady with reduced motion).
   */
  private emitSpray(
    f: DamageFxFrame,
    out: FxBuffer,
    v: number,
    count: number
  ): boolean {
    const s = this.spray[v];
    const calm = f.reducedMotion;
    const grav = calm ? 4 : 9.81;
    const sea = this.sea[v];
    const base = Math.max(this.wy[v], sea);
    const top = this.height[v] * (calm ? 0.45 : 1);
    const vTop = Math.sqrt(2 * grav * top);
    // Up and back down, a little longer for the hang at the top.
    const flight = (2 * vTop) / grav;
    for (let k = 0; k < count; k += 1) {
      const life = flight * (0.75 + 0.45 * fxHash(k, v + 11));
      const a = (((f.wall / life + fxHash(k, v + 12)) % 1) + 1) % 1;
      const age = a * life;
      const launched = f.wall - age;
      const gout = calm
        ? 0.85
        : 0.45 +
          0.55 * Math.pow(Math.abs(Math.sin(launched * 1.6 + v * 2.3)), 2);
      const v0 = vTop * Math.sqrt(gout) * (0.7 + 0.3 * fxHash(k, v + 13));
      const up = v0 * age - 0.5 * grav * age * age;
      const th = fxHash(k, v + 14) * Math.PI * 2;
      const r =
        (0.3 + (0.4 + 0.25 * top) * a * (calm ? 0.6 : 1)) *
        Math.sqrt(fxHash(k, v + 15));
      // A touch over its strength so a gout reads at night; a whisper
      // stays faint.
      const alpha =
        AIR_ALPHA *
        s *
        (0.55 + 0.45 * gout) *
        Math.pow(1 - a, 0.6) *
        (0.7 + 0.3 * fxHash(k, v + 16));
      const pushed = out.push(
        this.wx[v] + Math.cos(th) * r,
        Math.max(sea + 0.05, base + up),
        this.wz[v] + Math.sin(th) * r,
        this.r,
        this.g,
        this.b,
        Math.min(1, alpha),
        this.size[v] * (0.6 + 0.7 * fxHash(k, v + 17)) * (0.7 + 0.8 * a)
      );
      if (!pushed) return false;
    }
    return true;
  }

  /**
   * The sea boiling white over a vent under it: a dense patch of foam lying
   * flat on the sea, welling up in the middle and spreading out over each
   * point's life, with a few round blobs heaving up where the air breaks
   * the surface.
   */
  private emitBoil(
    f: DamageFxFrame,
    out: FxBuffer,
    v: number,
    count: number
  ): boolean {
    const s = this.bubbles[v];
    const cx = this.wx[v];
    const cz = this.wz[v];
    // In the pack ice only in the open lead (none once it has closed).
    const lead = f.runtime.ice?.lead ?? null;
    if (lead && (lead[2] <= 0 || lead[3] <= 0)) return true;
    const calm = f.reducedMotion;
    const slow = calm ? 1.8 : 1;
    const sea = this.sea[v];
    const radius = this.radius[v];
    const heave = Math.round(count * AIR_HEAVE_SHARE);
    const dome = (0.3 + 0.9 * s) * (calm ? 0.4 : 1);
    for (let k = 0; k < count; k += 1) {
      const life = (1.2 + 1.2 * fxHash(k, v + 21)) * slow;
      const a = (((f.wall / life + fxHash(k, v + 22)) % 1) + 1) % 1;
      const bump = Math.sin(Math.PI * a);
      const isHeave = k < heave;
      // Heaving blobs near the middle; the foam across the whole patch,
      // drifting outward as it ages.
      const u = isHeave
        ? 0.45 * Math.sqrt(fxHash(k, v + 23))
        : Math.sqrt(fxHash(k, v + 23));
      const r = u * radius * (isHeave ? 1 : 0.6 + 0.4 * a);
      const th = fxHash(k, v + 24) * Math.PI * 2 + (calm ? 0 : 0.25 * a);
      const px = cx + Math.cos(th) * r;
      const pz = cz + Math.sin(th) * r;
      if (lead) {
        const dx = (px - lead[0]) / lead[2];
        const dz = (pz - lead[1]) / lead[3];
        if (dx * dx + dz * dz > 0.8) continue;
      }
      // Thickest in the middle, thinning to the rim.
      const core = 1 - 0.45 * u * u;
      const pushed = isHeave
        ? out.push(
            px,
            sea + 0.1 + dome * (1 - u) * bump,
            pz,
            this.r,
            this.g,
            this.b,
            s * bump * (0.6 + 0.3 * fxHash(k, v + 25)),
            this.size[v] * (0.5 + 0.5 * fxHash(k, v + 26)) * (0.7 + 0.5 * bump)
          )
        : out.pushFlat(
            px,
            sea + 0.06,
            pz,
            this.r,
            this.g,
            this.b,
            Math.min(
              1,
              AIR_ALPHA *
                s *
                core *
                Math.pow(bump, 0.4) *
                (0.8 + 0.2 * fxHash(k, v + 25))
            ),
            // Each streak a good share of the patch, so even a few dozen
            // lie thick over it rather than as scattered flecks.
            radius * (0.45 + 0.45 * fxHash(k, v + 26)) * (0.8 + 0.2 * s)
          );
      if (!pushed) return false;
    }
    return true;
  }
}
