import type { Opening, ShipSpec, StormSpec, WaveGroup } from "../ships/types";
import { GRAV, RHO } from "./constants";

export { CAPSIZED_DEG } from "./constants";

// Local bindings: global lookups are slow inside test sandboxes (vm).
const { abs, max, min, sin, sqrt } = Math;

/**
 * The rogue wave (`ShipSpec.wave`, the Poseidon): a rule, not physics, for
 * her roll. Its group joins her storm (`stormOf`); from its time her roll
 * eases (smoothstep, no kick at either end) from where it is to the
 * rule's peak over `rollS` real seconds, while heave, pitch, flooding,
 * trapped air and the girder are physics around it; then it lets go with
 * her roll rate zeroed and physics owns her roll (sim README, "The wave").
 * The What-if variants: the real wave, a smaller one (its own height and
 * peak) and one from ahead (no rule: she rides over it).
 *
 * Or the blow (`wave.blow`, the Queen Mary): no rule at all; the breaking
 * crest's slam on her side is a heeling moment in her roll equation
 * (`blowTerms`, `blowAim`, `blowStep`; sim README, "The blow").
 */

/** "lashed" is the real wave (the Tokio Express's boxes hold: `lashed.ts`). */
export type WaveVariant = "real" | "smaller" | "ahead" | "lashed";

const TWO_PI = 2 * Math.PI;
const FWHM_SIGMAS = 2 * sqrt(2 * Math.LN2);
/** Envelope widths past which a group adds nothing (as `waves.ts`). */
const GROUP_CUTOFF = 8;

/** The wave group of a variant as it joins her storm. */
export function waveGroupOf(spec: ShipSpec, variant: WaveVariant): WaveGroup {
  const wave = spec.wave as NonNullable<ShipSpec["wave"]>;
  const g = wave.group;
  if (variant === "ahead") {
    // In her ride: she pitches up and over it (kinematic, as the
    // Fitzgerald's seas).
    const ahead: WaveGroup = { ...g, dirDeg: wave.ahead.dirDeg };
    delete ahead.ride;
    return ahead;
  }
  if (variant === "smaller")
    return { ...g, heightM: wave.smaller.heightM, ride: false };
  return { ...g, ride: false };
}

/** Her storm with the wave's group appended (a wave ship), as given. */
export function withWave(
  storm: StormSpec | undefined,
  spec: ShipSpec,
  variant: WaveVariant
): StormSpec | undefined {
  if (!spec.wave) return storm;
  const g = waveGroupOf(spec, variant);
  if (!storm) return { components: [], hsM: 0, groups: [g], windKn: 0 };
  return { ...storm, groups: [...(storm.groups ?? []), g] };
}

/** The rule's peak (degrees) for a variant; null: no rule (from ahead). */
export function rulePeakDeg(
  spec: ShipSpec,
  variant: WaveVariant
): number | null {
  const wave = spec.wave;
  // A blow wave has no rule, ever: physics owns her roll.
  if (!wave || variant === "ahead" || wave.blow) return null;
  return (variant === "smaller" ? wave.smaller.peakDeg : wave.peakDeg) ?? null;
}

const DEG = Math.PI / 180;

/**
 * The blow of a variant's group (`wave.blow`): its pressure, band and
 * timing; where it strikes her (`blowStruck`) and its lever are the run's
 * at the blow. Null: no blow.
 *
 * c = g T / 2π (deep water, the group's period); η_b = crestRatio · H (the
 * variant's height); the struck band λ η_b tall, from η_b (1 − λ) to η_b
 * over the still sea, along min(L, LBP) of her side centred on midships;
 * the slam's pressure ½ ρ C_s c² [GODA] [WO]; τ = λ η_b / c (the curl
 * sweeping its own height).
 */
export interface BlowTerms {
  /** ½ ρ C_s c² (Pa): the slam on a side standing still, square on. */
  pressurePa: number;
  /** ½ ρ C_s (Pa per (m/s)²): the slam per relative speed squared. */
  slamPa: number;
  /** c, the crest's speed (m/s). */
  speedMps: number;
  /** The band's foot and top over the still sea (m). */
  zLo: number;
  zHi: number;
  /** The length of her side it strikes, min(L, LBP) (m). */
  lengthM: number;
  /** τ, how long it lasts (s). */
  tauS: number;
  /** The group's direction (rad, + toward port, from her heading at the
   *  first event). */
  dirRad: number;
}

export function blowTerms(
  spec: ShipSpec,
  variant: WaveVariant,
  rho = RHO
): BlowTerms | null {
  const blow = spec.wave?.blow;
  if (!blow) return null;
  const g = waveGroupOf(spec, variant);
  const c = (GRAV * g.periodS) / TWO_PI;
  const crest = blow.crestRatio * g.heightM;
  const band = blow.curl * crest;
  return {
    pressurePa: 0.5 * rho * blow.cs * c * c,
    slamPa: 0.5 * rho * blow.cs,
    speedMps: c,
    zLo: crest - band,
    zHi: crest,
    lengthM: min(blow.lengthM, spec.lbp),
    tauS: band / c,
    dirRad: g.dirDeg * DEG,
  };
}

/** Stations along the struck length (`blowStruck`). */
const STRUCK_STEPS = 60;

/**
 * Where the blow strikes her: her side within the band, along the struck
 * length centred on midships (`terms.lengthM`). Her side at x stands from
 * the keel to her deck edge (`sheerZ`) and up every superstructure box
 * over x (from its `baseZ`, or the deck edge, to its `topZ`), set back or
 * not; `earthZ(x, z)` gives a ship-frame point's height over the still
 * sea at her pose. A crest breaking over a low ship strikes only what
 * stands in the band (the rest is green water over her: not modelled).
 * Returns the struck area (m²) and its centroid's height over the still
 * sea (m).
 */
export function blowStruck(
  spec: Pick<ShipSpec, "sheerZ" | "superstructure">,
  terms: BlowTerms,
  earthZ: (x: number, z: number) => number
): { areaM2: number; midZ: number } {
  const dx = terms.lengthM / STRUCK_STEPS;
  let area = 0;
  let moment = 0;
  const spans: [number, number][] = [];
  for (let i = 0; i < STRUCK_STEPS; i += 1) {
    const x = -terms.lengthM / 2 + (i + 0.5) * dx;
    const deck = spec.sheerZ(x);
    spans.length = 0;
    spans.push([earthZ(x, 0), earthZ(x, deck)]);
    for (const s of spec.superstructure)
      if (x >= s.fromX && x <= s.toX) {
        const z0 = s.baseZ ?? deck;
        spans.push([earthZ(x, z0), earthZ(x, max(z0, s.topZ))]);
      }
    // The union of her side's spans, clipped to the band.
    spans.sort((a, b) => a[0] - b[0]);
    let lo = -Infinity;
    let hi = -Infinity;
    const add = () => {
      const a = max(lo, terms.zLo);
      const b = min(hi, terms.zHi);
      if (b > a) {
        area += (b - a) * dx;
        moment += ((b * b - a * a) / 2) * dx;
      }
    };
    for (const [a, b] of spans) {
      if (a > hi) {
        add();
        lo = a;
        hi = b;
      } else hi = max(hi, b);
    }
    add();
  }
  return { areaM2: area, midZ: area > 0 ? moment / area : 0 };
}

/**
 * How the blow meets her (`blowAim`): the slam per relative speed squared
 * on her struck area (N per (m/s)²), the struck area's lever about G (m,
 * ≥ 0), the way it turns her (−1 to port, +1 to starboard, 0 none) and
 * the crest's speed normal to her side, c |sin β| (m/s).
 */
export interface BlowAim {
  forcePerV2: number;
  leverM: number;
  dir: -1 | 0 | 1;
  normalMps: number;
}

/**
 * The blow on a hull heading `yaw` (rad) whose centre of gravity is `zG`
 * (m) over the still sea, struck over `struck` (`blowStruck`), β the
 * group's direction off her heading. It heels her away from where the
 * wave comes from (a group travelling toward port heels her to port).
 */
export function blowAim(
  terms: BlowTerms,
  struck: { areaM2: number; midZ: number },
  zG: number,
  yaw: number
): BlowAim {
  const s = sin(terms.dirRad - yaw);
  const lever = struck.midZ - zG;
  const turn = -Math.sign(s) * Math.sign(lever);
  return {
    forcePerV2: terms.slamPa * struck.areaM2,
    leverM: abs(lever),
    dir: struck.areaM2 > 0 && turn !== 0 ? (turn as -1 | 1) : 0,
    normalMps: terms.speedMps * abs(s),
  };
}

/**
 * The blow's peak heeling moment (N·m, + to starboard) on a side standing
 * still (her roll rate 0): ½ ρ C_s (c sin β)² · area · lever.
 */
export function blowPeakMoment(
  terms: BlowTerms,
  struck: { areaM2: number; midZ: number },
  zG: number,
  yaw: number
): number {
  const a = blowAim(terms, struck, zG, yaw);
  return a.dir * a.forcePerV2 * a.normalMps ** 2 * a.leverM;
}

/**
 * The blow's angular impulse (N·m·s, + to starboard) over [ta, tb] on a
 * hull of roll inertia `ir` (kg·m²) rolling at `wr` (rad/s) at ta: the
 * slam goes with the relative normal speed squared, v = c |sin β| − her
 * struck band's own speed away from the crest (her roll rate × the
 * band's lever about G; the sim has no sway), F = ½ ρ C_s v² · area while
 * v > 0, under Goda's triangle e(t) (`blowImpulse` with a peak of 1). The
 * blow alone over the step: dv/dt = −(F/v²) (lever² / ir) e(t) v², so
 * 1/v grows by K ∫e, K = (F/v²) · lever² / ir, exact for any step from
 * her rate at its start (her other moments act through the step as
 * always). v never reaches 0: her band never outruns the crest.
 */
export function blowStep(
  aim: BlowAim,
  ir: number,
  wr: number,
  t0: number,
  tauS: number,
  ta: number,
  tb: number
): number {
  if (aim.dir === 0 || aim.leverM === 0) return 0;
  const va = aim.normalMps - aim.dir * wr * aim.leverM;
  if (va <= 0) return 0;
  const k = (aim.forcePerV2 * aim.leverM * aim.leverM) / ir;
  const e = blowImpulse(1, t0, tauS, ta, tb);
  if (e <= 0) return 0;
  const vb = va / (1 + va * k * e);
  return (aim.dir * ir * (va - vb)) / aim.leverM;
}

/**
 * The blow's angular impulse (N·m·s) over [ta, tb]: the integral of its
 * triangular moment, `mPeak` at `t0` falling linearly to 0 at t0 + τ.
 * Exact for any step, so the whole blow is mPeak · τ / 2 however the run
 * steps through it.
 */
export function blowImpulse(
  mPeak: number,
  t0: number,
  tauS: number,
  ta: number,
  tb: number
): number {
  const upTo = (t: number) => {
    const u = min(max(t - t0, 0), tauS);
    return mPeak * (u - (u * u) / (2 * tauS));
  };
  return upTo(tb) - upTo(ta);
}

/** Smoothstep on [0, 1]: 3u² − 2u³ (zero slope at both ends). */
export function smoothstep(u: number): number {
  const v = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return v * v * (3 - 2 * v);
}

/** Its slope (per unit u). */
function smoothstepRate(u: number): number {
  return u <= 0 || u >= 1 ? 0 : 6 * u * (1 - u);
}

/**
 * The rule's roll (rad) and rate (rad/s) at real time t, from `roll0` at
 * `t0` to `peak` (rad) over `rollS`; writes [roll, rate] into out.
 */
export function ruleRoll(
  roll0: number,
  peak: number,
  t0: number,
  rollS: number,
  t: number,
  out: [number, number]
): [number, number] {
  const u = (t - t0) / rollS;
  out[0] = roll0 + (peak - roll0) * smoothstep(u);
  out[1] = ((peak - roll0) * smoothstepRate(u)) / rollS;
  return out;
}

/** The storm's group left out of her ride (her rogue wave), or null. */
export function rogueGroup(
  storm: StormSpec | null | undefined
): WaveGroup | null {
  const groups = storm?.groups;
  if (!groups) return null;
  for (let i = 0; i < groups.length; i += 1)
    if (groups[i].ride === false) return groups[i];
  return null;
}

/**
 * When the wave reaches her (real s): its group's time as locked on her
 * (`lockGroups`), never before the first event (the sim starts there).
 */
export function waveStartT(g: WaveGroup): number {
  return max(0, g.t);
}

/**
 * The share of the swell's ride she keeps at real time t (`waveRide`'s
 * component weight): 1 before her rogue wave, easing to 0 over `rollS`
 * from it (her ride is for a ship right way up; the rule owns her roll),
 * 0 after. A blow wave (`wave.blow`): easing to 0 over `blow.fadeS` from
 * the wave and back to 1 over it once the group has passed (`groupPassT`),
 * so the kinematic ride never fights her big roll. 1 for any ship without
 * one, and from ahead (the group is in her ride). The sim and the scene
 * both call this.
 */
export function swellFade(
  spec: ShipSpec,
  storm: StormSpec | null | undefined,
  t: number
): number {
  const wave = spec.wave;
  if (!wave) return 1;
  const g = rogueGroup(storm);
  if (!g) return 1;
  if (wave.blow) {
    const fade = wave.blow.fadeS;
    return max(
      1 - smoothstep((t - waveStartT(g)) / fade),
      smoothstep((t - groupPassT(g)) / fade)
    );
  }
  return 1 - smoothstep((t - waveStartT(g)) / (wave.rollS as number));
}

/**
 * Has the group passed her by real time t? Its envelope is GROUP_CUTOFF
 * widths past her (at its group speed g/2ω), as `waves.ts` cuts it off.
 */
export function groupPassed(g: WaveGroup, t: number): boolean {
  return t > groupPassT(g);
}

/** When the group has passed her (real s): `groupPassed`'s threshold. */
export function groupPassT(g: WaveGroup): number {
  const w = TWO_PI / g.periodS;
  const k = (w * w) / GRAV;
  const len = (g.count * (TWO_PI / k)) / FWHM_SIGMAS;
  return g.t + (GROUP_CUTOFF * len) / (GRAV / (2 * w));
}

/** The What-if spots of a wave ship: `wave.spots`, aft to forward. */
export function waveSpots(spec: ShipSpec): string[] {
  return (spec.wave?.spots ?? []).map((s) => s.id);
}

/**
 * The openings of the chosen spots, in spot order: the same for the real
 * and the smaller wave; from ahead only the `fwd` spots' (it breaks over
 * her bow).
 */
export function waveOpenings(
  spec: ShipSpec,
  ids: readonly string[],
  variant: WaveVariant = "real"
): Opening[] {
  const chosen = new Set(ids);
  const out: Opening[] = [];
  for (const s of spec.wave?.spots ?? [])
    if (chosen.has(s.id) && (variant !== "ahead" || s.fwd))
      out.push(...s.openings);
  return out;
}
