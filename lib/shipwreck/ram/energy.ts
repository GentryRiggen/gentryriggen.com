import type { BowShape } from "./bow";

/**
 * How hard the blow is, how far the bow goes in and what it cuts (ram
 * mode, spec R7–R9): Minorsky's method.
 *
 * Minorsky (1959) found, over 26 real collisions, that the energy lost in
 * a collision goes into damaged steel in proportion to its volume:
 * E (MJ) = 47.2 · R_T (m³) + 32.7. Below 32.7 MJ nothing breaks.
 *
 * - The energy lost (R7): the rammer's way normal to the struck side,
 *   `v_n = v_R · sin θ` (the struck ship's own way runs along her side and
 *   is not lost), between effective masses. The rammer's: her mass with 5%
 *   surge added mass (`SURGE_ADDED`, ours: Minorsky's method neglects it,
 *   studies use 0.02 to 0.07), surge only (ruling: Minorsky's method
 *   counts the rammer's surge alone, so her own yaw is not added). The
 *   struck ship's: her mass with Minorsky's 40% sway added mass
 *   (`SWAY_ADDED`), and her yaw for a blow away from her centre of mass,
 *   `m_T' / (1 + r²/k²)` with r the hit's distance from her `lcg` and k her
 *   yaw radius of gyration, `YAW_GYRATION · L` (0.25 L, the usual estimate
 *   for a ship's k_zz: ours). E = ½ · μ · v_n², μ = m_R'·m_T'/(m_R'+m_T').
 * - The approach (R8): the bow drives in along her own line, decelerating
 *   evenly from v_n to a stop, while she slides along the struck side at
 *   their speed along it (`v_R cos θ − v_T`, which the blow normal to her
 *   side does not change: friction neglected). It stops where the damaged
 *   steel equals R_T. Its depth into her side at a height is the distance
 *   along the bow's line × sin θ, less where the bow's front is at that
 *   height and her side's inset there (`RamTarget.sideHalfBreadth`: under
 *   a flared quarter her side below stands in and meets the bow later).
 * - Her hole at each height is capped at her half-breadth there (a bow
 *   never goes through and out the other side): once the bow's front reaches
 *   her centreline at a height, the approach goes on and only crushes the
 *   rammer's bow there. The approach is limited to `APPROACH_MAX_M` (ours);
 *   if R_T is not used by then, `absorbedFraction` says how much was.
 * - The damaged steel: the swept footprint of the bow in the struck side's
 *   shell (each height's cut from first touch to the stop, sliding as it
 *   goes in: so the tear tapers with the bow's growing depth); her decks
 *   in the bow's band, the plan swept through each deck as deep as the bow
 *   is in at that height (capped at her centreline); the rammer's decks in
 *   that band, crushed over her bow's plan along the whole approach
 *   (Minorsky's common collapse); all times one effective plate
 *   thickness, `EFFECTIVE_PLATE_M`. Ruling: the rammer's own side plating
 *   is not counted (nor did Minorsky count it).
 * - An angled blow (θ under 90°): the bow's footprint on her side is
 *   oblique, so each section's width along her side is its width / sin θ,
 *   and the section at her side plane moves along her as the bow goes in.
 * - The tear (R9): the slide along her side over the time the bow takes to
 *   go in (`2 · approach / v_R`, even deceleration), capped at
 *   `TEAR_CAP_M` (30 m, ours). It runs aft when she is faster along her
 *   side than the rammer (she steams on past the bow), forward when slower.
 * - The blow's two parts (2.0, the aim; `RamDamage.normalMs`,
 *   `tangentialMs`): `v_n = v_R sin θ` closes on her side and is the only
 *   way lost (E above); `v_t = v_R cos θ − v_T` runs along her side and
 *   only slides the bow (the tear). θ is the angle between the two
 *   courses: under 90° the rammer comes from astern (her way along the
 *   side partly matches the struck ship's), over 90° from ahead (the two
 *   add up). The gash (`gashLengthM`) is the hole's whole length along
 *   her side: the bow's oblique footprint plus the slide.
 * - Ruling, friction (2.0): the slide is frictionless, as above. Pedersen
 *   and Zhang (1998, "On impact mechanics in ship collisions", Marine
 *   Structures 11) add contact friction: a sliding bow's tangential
 *   impulse is μ times the normal one, so the slide slows and its work is
 *   lost too (more at shallow angles and fast targets, where v_t ≫ v_n).
 *   It is left out because Minorsky's line was fitted to the normal
 *   energy alone and `EFFECTIVE_PLATE_M` was fitted on it: adding the
 *   friction work would count energy his 26 collisions did not, need a
 *   refit, and change every square-on blow into a steaming ship (her v_T
 *   is all tangential). Frictionless, the slide is an upper bound and the
 *   energy a lower bound. `TEAR_CAP_M` stays too: it already binds square
 *   on (the Titanic into the Fitzgerald), and no source gives a glancing
 *   gash a different one.
 * - `EFFECTIVE_PLATE_M` is the one fitted constant: 10.3 mm puts the
 *   Stockholm 9.0 m into the Andrea Doria (about 30 ft, spec "Real
 *   collisions"; stand-in particulars in `energy.test.ts`). It is thinner
 *   than her side plating because Minorsky's volumes count members, not
 *   every square metre a sliding bow tears. Checked, not fitted: the
 *   Doria's hole (24.2 m along her side, 24.2 m long at the top and 13.3 m
 *   at the bottom, into her water), the Storstad into the Empress (42.5 m²
 *   under water, 13.2 m tall), the Hawke into the Olympic (24.4 m², 6.0 m
 *   tall, her back peak alone; the real hole about 13.9 m²): the ram
 *   README, "Calibration".
 * - After the blow (R10): the two share the normal way (a plastic blow,
 *   their effective masses); the rammer keeps her way along the struck
 *   side. Her speed along her own course after: `v_c sin θ + v_R cos² θ`,
 *   `v_c = m_R' v_n / (m_R' + m_T')` (`rammerAfterMs`).
 * - A weak hull (`RamTarget.weakHull`, from `ShipSpec.ramHull`: only the
 *   $1 Yacht's). Minorsky's 32.7 MJ is what a ship's steel side takes
 *   before it breaks; a 22 t fibreglass boat is holed by far less, and even
 *   a liner can only put a few MJ into her, so light she is simply pushed
 *   along. Her own two numbers (ours) take the place of the line's, and the
 *   damage is all hers: the rammer's steel bow takes none (`crushM` 0).
 *   Missing: Minorsky's line, unchanged for every other ship.
 * - A struck ship pinned against a wharf (`RamTarget.pinned`, the American
 *   Heritage, moored with her far side on the Thalia Street Wharf): she
 *   cannot move away from the blow, so the wharf stands behind her and
 *   her effective mass is unbounded: μ is the rammer's own effective mass
 *   (every joule of her normal way is lost in the blow) and the rammer
 *   keeps only her way along the side, `v_R cos² θ`. The bow stops where
 *   her damage stops: at the first height its front reaches her
 *   centreline (`centrelineReach`), if the energy has not run out first.
 *   Past it her far half lies between the bow and the wharf, and the
 *   wharf and her far side take what is left (`pinnedMJ`,
 *   `absorbedFraction` under 1), not the rammer's bow. Every other target
 *   is free.
 */

/** Minorsky's line: E (MJ) = MINORSKY_MJ_PER_M3 · R_T (m³) + MINORSKY_MJ0. */
export const MINORSKY_MJ_PER_M3 = 47.2;
export const MINORSKY_MJ0 = 32.7;
/** The rammer's surge added mass (share of her mass; ours, header). */
export const SURGE_ADDED = 0.05;
/** The struck ship's sway added mass (Minorsky's 0.4). */
export const SWAY_ADDED = 0.4;
/** The struck ship's yaw radius of gyration (share of her length; ours). */
export const YAW_GYRATION = 0.25;
/** The effective plate thickness (m): fitted to the Doria (header). */
export const EFFECTIVE_PLATE_M = 0.0103;
/** The longest tear along her side (m; ours). */
export const TEAR_CAP_M = 30;
/** The farthest the bow goes on past first touching her (m, along its
 *  line; ours: no real bow was crushed half this far). */
export const APPROACH_MAX_M = 60;
/** Heights sampled up the hole. */
const HOLE_SAMPLES = 96;
/** Moments sampled through the approach. */
const SWEEP_STEPS = 32;
/** Depths sampled into a deck's cut. */
const DEPTH_STEPS = 16;
/** Steps along the bow for her plan area. */
const PLAN_STEPS = 24;
/** How far aft of her foremost point a bow's front is looked for (m). */
const FRONT_SEARCH_M = 90;
/** Narrower than this, the bow is not there yet (m). */
const BOW_MIN_HB_M = 0.01;
const KN = 1852 / 3600;

/** A weak hull's own line (ours, header): the energy that first breaks it
 *  (MJ), and what each cubic metre of it takes after that (MJ/m³). */
export interface WeakHull {
  holeMJ: number;
  mjPerM3: number;
}

/** The struck ship at the blow (her own frame, heights from her keel). */
export interface RamTarget {
  massT: number;
  draughtM: number;
  /** Her side's top at the hit (m over her keel). */
  sheerZ: number;
  /** Her outermost half-breadth at the hit, keel to sheer (m): the side
   *  the bow first comes to. */
  halfBreadthM: number;
  /** Her half-breadth at the hit at height z over her keel (m). Missing:
   *  a straight wall at `halfBreadthM` (a stand-in amidships). */
  sideHalfBreadth?: (z: number) => number;
  /** Her decks' heights over her keel at the hit (m). */
  deckZs: readonly number[];
  /** Her speed (m/s). */
  speedMs: number;
  /** The hit's distance along her from her centre of mass (m) and her yaw
   *  radius of gyration (m). Missing: struck at her centre of mass. */
  yawArmM?: number;
  yawGyrationM?: number;
  /** A hull far weaker than a ship's steel (`ShipSpec.ramHull`, header).
   *  Missing: Minorsky's line. */
  weakHull?: WeakHull;
  /** Pinned against a wharf on her far side (header): she cannot give way,
   *  so her effective mass is unbounded. Missing: free (every ship at sea). */
  pinned?: boolean;
}

/** The rammer's way at the blow. */
export interface RamBlow {
  speedMs: number;
  /** Between the two courses (degrees; 90 square on). */
  angleDeg: number;
}

/** One height of a hole: where it runs along her side. */
export interface HoleRow {
  /** Its bottom and top over her keel (m). */
  zLow: number;
  zHigh: number;
  /** Its ends along her side from the hit point (m, + forward). */
  fromM: number;
  toM: number;
}

/** The hole a bow cuts in a side (`ramDamage`, `innerHole`). */
export interface HoleSection {
  /** Its area (m²): the bow's swept footprint in the side. */
  areaM2: number;
  /** Of which under her waterline (m²). */
  underwaterM2: number;
  /** Its bottom and top over her keel (m); 0 and 0 when there is none. */
  zLow: number;
  zHigh: number;
  /** Its length along her side (m), and its ends from the hit point (m,
   *  + forward). */
  lengthM: number;
  fromM: number;
  toM: number;
  /** Each height's stretch (bottom up). */
  rows: HoleRow[];
}

export interface RamDamage {
  /** The energy lost (MJ) and the steel it damaged (m³). */
  energyMJ: number;
  steelM3: number;
  /** How much of `steelM3` the blow damaged (1: all of it; under 1 only
   *  when the approach reached `APPROACH_MAX_M`, or, pinned, when her
   *  damage stopped at her centreline). */
  absorbedFraction: number;
  /** The energy the wharf and her far side took (MJ): a pinned target's
   *  surplus once her damage stopped (header). 0 for a free target. */
  pinnedMJ: number;
  /** Whether anything broke (E over Minorsky's 32.7 MJ, the bow got into
   *  her side and cut a hole). False: a dent, no hole. */
  holed: boolean;
  /** How deep into her side (m): the deepest height's, capped at her
   *  half-breadth there. */
  penetrationM: number;
  /** How far the bow went on past first touching her (m, along its line). */
  approachM: number;
  /** How far aft of the rammer's foremost point her bow is crushed (m):
   *  her overhang to the first touch plus the whole approach (were both
   *  hulls steel: see `crushM`). */
  reachM: number;
  /** How much of the rammer's bow is crushed (m aft of her foremost
   *  point): `reachM`, or 0 against a weak hull (header). The scene's
   *  crush and the rammer's own flooding. */
  crushM: number;
  /** How far the bow slid along her side (m), and which way (+ forward). */
  tearM: number;
  tearDir: 1 | -1;
  /** The rammer's closing speed normal to her side, `v_R sin θ` (m/s): the
   *  only part of the blow whose way is lost (header). */
  normalMs: number;
  /** The rammer's speed along her side relative to her, `v_R cos θ − v_T`
   *  (m/s, + forward along her): it only slides the bow (the tear). */
  tangentialMs: number;
  /** The gash: the hole's whole length along her side (m, `hole.lengthM`:
   *  its foremost end to its aftmost at any height, the slide included). 0
   *  for a dent. */
  gashLengthM: number;
  /** The rammer's speed along her own course just after the blow (m/s). */
  rammerAfterMs: number;
  hole: HoleSection;
}

/** The two effective masses (t) for the blow normal to her side (header). */
export function effectiveMassesT(
  rammerT: number,
  target: Pick<RamTarget, "massT" | "yawArmM" | "yawGyrationM" | "pinned">
): { rammer: number; target: number } {
  const r = target.yawArmM ?? 0;
  const k = target.yawGyrationM ?? 0;
  const yaw = k > 0 ? 1 + (r * r) / (k * k) : 1;
  return {
    rammer: rammerT * (1 + SURGE_ADDED),
    target: target.pinned ? Infinity : (target.massT * (1 + SWAY_ADDED)) / yaw,
  };
}

/** The rammer's share of the shared normal way, m_R' / (m_R' + m_T'): 0
 *  against a pinned target (header). */
function rammerShare(m: { rammer: number; target: number }): number {
  return Number.isFinite(m.target) ? m.rammer / (m.rammer + m.target) : 0;
}

/** The energy lost in the blow (MJ, R7). `yaw`: the struck ship's arm and
 *  radius of gyration (missing: struck at her centre of mass), and whether
 *  a wharf pins her (missing: free). */
export function collisionEnergyMJ(
  rammerT: number,
  targetT: number,
  blow: RamBlow,
  yaw: Pick<RamTarget, "yawArmM" | "yawGyrationM" | "pinned"> = {}
): number {
  const m = effectiveMassesT(rammerT, { massT: targetT, ...yaw });
  // μ = m_R'·m_T'/(m_R' + m_T') = m_T'·(1 − share): m_R' when pinned.
  const mu =
    (Number.isFinite(m.target)
      ? (m.rammer * m.target) / (m.rammer + m.target)
      : m.rammer) * 1000;
  const vn = blow.speedMs * Math.sin((blow.angleDeg * Math.PI) / 180);
  return (0.5 * mu * vn * vn) / 1e6;
}

/** The line a hull breaks by: Minorsky's, or a weak hull's own. */
const STEEL_HULL: WeakHull = {
  holeMJ: MINORSKY_MJ0,
  mjPerM3: MINORSKY_MJ_PER_M3,
};

/** Minorsky: the steel damaged by `energyMJ` (m³; 0 below 32.7 MJ). A weak
 *  hull by its own line. */
export function damagedSteelM3(
  energyMJ: number,
  hull: WeakHull = STEEL_HULL
): number {
  return Math.max(0, (energyMJ - hull.holeMJ) / hull.mjPerM3);
}

/** The rammer's speed along her own course after the blow (m/s, header). */
export function rammerAfterMs(
  rammerT: number,
  target: Pick<RamTarget, "massT" | "yawArmM" | "yawGyrationM" | "pinned">,
  blow: RamBlow
): number {
  const th = (blow.angleDeg * Math.PI) / 180;
  const m = effectiveMassesT(rammerT, target);
  const vc = rammerShare(m) * blow.speedMs * Math.sin(th);
  const c = Math.cos(th);
  return Math.max(0, vc * Math.sin(th) + blow.speedMs * c * c);
}

/** A height of the band: h over the rammer's waterline, its step, her
 *  side's inset there (null: no side) and the bow's front there (m aft of
 *  her foremost point; null: no bow). */
interface Level {
  h: number;
  dh: number;
  inset: number | null;
  front: number | null;
}

/** The geometry of one blow, worked out once. */
interface Geometry {
  bow: BowShape;
  target: RamTarget;
  sin: number;
  cos: number;
  levels: Level[];
  /** Her decks in the band (h over the rammer's waterline). */
  herDecks: Level[];
  /** The rammer's decks in the band. */
  ownDecks: Level[];
}

/** The approach: from first touch `x0` to `x` (along the bow's line past
 *  her outermost side, from the rammer's foremost point), sliding `tear`
 *  (signed, + forward) along her side meanwhile. */
interface Approach {
  x0: number;
  x: number;
  tear: number;
}

/** The heights (over the rammer's waterline) her bow can meet the struck
 *  side in: her forefoot to her stem top, inside the side's keel to sheer. */
function band(bow: BowShape, target: RamTarget): [number, number] {
  const lo = Math.max(-bow.forefootM, -target.draughtM);
  const hi = Math.min(bow.stemTopM, target.sheerZ - target.draughtM);
  return [lo, hi];
}

/** How far her side at height `z` (over her keel) stands in from her
 *  outermost there (m); null where she has no side at that height. */
function insetAt(target: RamTarget, z: number): number | null {
  if (!target.sideHalfBreadth) return 0;
  const hb = target.sideHalfBreadth(z);
  return hb > 0 ? Math.max(0, target.halfBreadthM - hb) : null;
}

/** Her bow's front at height h (m aft of her foremost point); null when
 *  she has no breadth there within `FRONT_SEARCH_M`. */
function frontAt(bow: BowShape, h: number): number | null {
  const step = 0.25;
  let s = 0;
  while (s <= FRONT_SEARCH_M && bow.halfBreadth(s, h) <= BOW_MIN_HB_M)
    s += step;
  if (s > FRONT_SEARCH_M) return null;
  if (s === 0) return 0;
  let a = s - step;
  let b = s;
  for (let i = 0; i < 10; i += 1) {
    const m = (a + b) / 2;
    if (bow.halfBreadth(m, h) > BOW_MIN_HB_M) b = m;
    else a = m;
  }
  return b;
}

function levelAt(bow: BowShape, target: RamTarget, h: number, dh: number) {
  return {
    h,
    dh,
    inset: insetAt(target, target.draughtM + h),
    front: frontAt(bow, h),
  };
}

function geometryOf(bow: BowShape, target: RamTarget, blow: RamBlow): Geometry {
  const th = (blow.angleDeg * Math.PI) / 180;
  const [lo, hi] = band(bow, target);
  const levels: Level[] = [];
  if (hi > lo) {
    const dh = (hi - lo) / HOLE_SAMPLES;
    for (let k = 0; k < HOLE_SAMPLES; k += 1)
      levels.push(levelAt(bow, target, lo + (k + 0.5) * dh, dh));
  }
  const inBand = (h: number) => h >= lo && h <= hi;
  return {
    bow,
    target,
    sin: Math.sin(th),
    cos: Math.cos(th),
    levels,
    herDecks: target.deckZs
      .map((z) => z - target.draughtM)
      .filter(inBand)
      .map((h) => levelAt(bow, target, h, 0)),
    ownDecks: bow.deckHs.filter(inBand).map((h) => levelAt(bow, target, h, 0)),
  };
}

/** Where the bow's line has come (past her outermost side) at moment τ of
 *  the approach (0 first touch, 1 the stop): even deceleration. */
function lineAt(ap: Approach, tau: number): number {
  const u = 1 - tau;
  return ap.x0 + (ap.x - ap.x0) * (1 - u * u);
}

/**
 * The stretch along her side the bow covers at moment τ, `y` deep past a
 * plane `off` in from her outermost side, at a height (null: not there).
 * Her hole there is capped at her centreline.
 */
function stretchAt(
  g: Geometry,
  lv: Level,
  off: number,
  ap: Approach,
  tau: number,
  y: number
): [number, number] | null {
  if (lv.front === null) return null;
  const n = lineAt(ap, tau) * g.sin;
  const nh = Math.min(n, g.target.halfBreadthM + lv.front * g.sin);
  if (nh - lv.front * g.sin - off <= y) return null;
  const s = (nh - off - y) / g.sin;
  const w = g.bow.halfBreadth(s, lv.h);
  if (w <= 0) return null;
  const c = ap.tear * tau - s * g.cos;
  const half = w / g.sin;
  return [c - half, c + half];
}

/** The swept stretch (from, to) at a height and depth, over the approach;
 *  null when the bow never gets there. */
function sweptStretch(
  g: Geometry,
  lv: Level,
  off: number,
  ap: Approach,
  y: number
): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k <= SWEEP_STEPS; k += 1) {
    const st = stretchAt(g, lv, off, ap, k / SWEEP_STEPS, y);
    if (!st) continue;
    lo = Math.min(lo, st[0]);
    hi = Math.max(hi, st[1]);
  }
  return hi > lo ? [lo, hi] : null;
}

/** How deep (m) the bow is past a plane `off` in at a height at the stop,
 *  capped at her centreline. */
function depthPast(g: Geometry, lv: Level, off: number, ap: Approach): number {
  if (lv.front === null) return 0;
  const n = ap.x * g.sin;
  const nh = Math.min(n, g.target.halfBreadthM + lv.front * g.sin);
  return Math.max(0, nh - lv.front * g.sin - off);
}

/** The hole swept in a side: her own (`wallM` missing: each height at her
 *  hull's side) or an upright wall `wallM` in from her outermost side. */
function sweptHole(g: Geometry, ap: Approach, wallM?: number): HoleSection {
  const out: HoleSection = {
    areaM2: 0,
    underwaterM2: 0,
    zLow: 0,
    zHigh: 0,
    lengthM: 0,
    fromM: 0,
    toM: 0,
    rows: [],
  };
  let from = Infinity;
  let to = -Infinity;
  const T = g.target.draughtM;
  for (const lv of g.levels) {
    if (lv.inset === null) continue;
    const st = sweptStretch(g, lv, wallM ?? lv.inset, ap, 0);
    if (!st) continue;
    const a = (st[1] - st[0]) * lv.dh;
    out.areaM2 += a;
    // Under her waterline (a row across it counts its part under).
    const under = Math.min(lv.dh, Math.max(0, lv.dh / 2 - lv.h));
    out.underwaterM2 += (st[1] - st[0]) * under;
    out.rows.push({
      zLow: T + lv.h - lv.dh / 2,
      zHigh: T + lv.h + lv.dh / 2,
      fromM: st[0],
      toM: st[1],
    });
    from = Math.min(from, st[0]);
    to = Math.max(to, st[1]);
  }
  if (out.rows.length === 0) return out;
  out.zLow = out.rows[0].zLow;
  out.zHigh = out.rows[out.rows.length - 1].zHigh;
  out.fromM = from;
  out.toM = to;
  out.lengthM = to - from;
  return out;
}

/** The plan swept through one of her decks (m²). */
function deckCut(g: Geometry, lv: Level, ap: Approach): number {
  if (lv.inset === null) return 0;
  const depth = depthPast(g, lv, lv.inset, ap);
  if (depth <= 0) return 0;
  const dy = depth / DEPTH_STEPS;
  let a = 0;
  for (let j = 0; j < DEPTH_STEPS; j += 1) {
    const st = sweptStretch(g, lv, lv.inset, ap, (j + 0.5) * dy);
    if (st) a += (st[1] - st[0]) * dy;
  }
  return a;
}

/** The bow's plan area at height h to `s` aft of her foremost point (m²). */
function planArea(bow: BowShape, s: number, h: number): number {
  if (s <= 0) return 0;
  const ds = s / PLAN_STEPS;
  let a = 0;
  for (let k = 0; k < PLAN_STEPS; k += 1)
    a += 2 * bow.halfBreadth((k + 0.5) * ds, h) * ds;
  return a;
}

/** The steel damaged (m³) by an approach (header). */
function steelOf(g: Geometry, ap: Approach, plateM: number): number {
  let area = sweptHole(g, ap).areaM2;
  for (const lv of g.herDecks) area += deckCut(g, lv, ap);
  // The rammer's decks, crushed along her line past the struck side there
  // (all of it: past her centreline only the rammer's bow gives).
  // (A weak hull does not so much as dent them.)
  for (const lv of g.target.weakHull ? [] : g.ownDecks) {
    if (lv.inset === null) continue;
    area += planArea(g.bow, ap.x - lv.inset / g.sin, lv.h);
  }
  return area * plateM;
}

/** Where the bow first touches her (m along its line past her outermost
 *  side, from her foremost point); null when it never does. */
function firstTouch(g: Geometry): number | null {
  let x0 = Infinity;
  for (const lv of g.levels) {
    if (lv.inset === null || lv.front === null) continue;
    x0 = Math.min(x0, lv.front + lv.inset / g.sin);
  }
  return Number.isFinite(x0) ? x0 : null;
}

/** Where the bow's line has come (m past her outermost side, from the
 *  rammer's foremost point) when its front first reaches her centreline
 *  at any height of the band (a pinned target's stop). */
function centrelineReach(g: Geometry): number {
  let x = Infinity;
  for (const lv of g.levels) {
    if (lv.inset === null || lv.front === null) continue;
    x = Math.min(x, g.target.halfBreadthM / g.sin + lv.front);
  }
  return x;
}

/** The slide along her side over an approach `x0` to `x` (signed, m). */
function tearFor(
  x0: number,
  x: number,
  target: RamTarget,
  blow: RamBlow,
  g: Pick<Geometry, "cos">
): number {
  if (blow.speedMs <= 0) return 0;
  const along = blow.speedMs * g.cos - target.speedMs;
  const t = (2 * (x - x0)) / blow.speedMs;
  return Math.max(-TEAR_CAP_M, Math.min(TEAR_CAP_M, along * t));
}

/** The whole blow: energy, how far in, the tear, the hole and the rammer's
 *  speed after (header). `plateM`: the effective thickness (the fit
 *  passes its own). */
export function ramDamage(
  bow: BowShape,
  target: RamTarget,
  blow: RamBlow,
  plateM: number = EFFECTIVE_PLATE_M
): RamDamage {
  const energyMJ = collisionEnergyMJ(bow.massT, target.massT, blow, target);
  const steelM3 = damagedSteelM3(energyMJ, target.weakHull);
  const after = rammerAfterMs(bow.massT, target, blow);
  const th = (blow.angleDeg * Math.PI) / 180;
  const normalMs = blow.speedMs * Math.sin(th);
  const tangentialMs = blow.speedMs * Math.cos(th) - target.speedMs;
  const none: RamDamage = {
    energyMJ,
    steelM3,
    absorbedFraction: steelM3 > 0 ? 0 : 1,
    pinnedMJ: 0,
    holed: false,
    penetrationM: 0,
    approachM: 0,
    reachM: 0,
    crushM: 0,
    tearM: 0,
    tearDir: 1,
    normalMs,
    tangentialMs,
    gashLengthM: 0,
    rammerAfterMs: after,
    hole: {
      areaM2: 0,
      underwaterM2: 0,
      zLow: 0,
      zHigh: 0,
      lengthM: 0,
      fromM: 0,
      toM: 0,
      rows: [],
    },
  };
  const g = geometryOf(bow, target, blow);
  if (steelM3 <= 0 || g.sin <= 0) return none;
  const x0 = firstTouch(g);
  if (x0 === null) return { ...none, rammerAfterMs: blow.speedMs };
  const approachAt = (x: number): Approach => ({
    x0,
    x,
    tear: tearFor(x0, x, target, blow, g),
  });
  const steel = (x: number) => steelOf(g, approachAt(x), plateM);
  const far = x0 + APPROACH_MAX_M;
  let x = far;
  if (steel(far) > steelM3) {
    let a = x0;
    let b = far;
    for (let i = 0; i < 32; i += 1) {
      const m = (a + b) / 2;
      if (steel(m) < steelM3) a = m;
      else b = m;
    }
    x = (a + b) / 2;
  }
  // Pinned: the bow stops where her damage stops, its front at her
  // centreline at the first height it gets there (header).
  if (target.pinned) x = Math.min(x, centrelineReach(g));
  const ap = approachAt(x);
  const hole = sweptHole(g, ap);
  let penetrationM = 0;
  for (const lv of g.levels)
    if (lv.inset !== null)
      penetrationM = Math.max(penetrationM, depthPast(g, lv, lv.inset, ap));
  const used = steel(x);
  const hull = target.weakHull ?? STEEL_HULL;
  return {
    energyMJ,
    steelM3,
    absorbedFraction: Math.min(1, used / steelM3),
    pinnedMJ: target.pinned
      ? Math.max(
          0,
          energyMJ - (hull.holeMJ + hull.mjPerM3 * Math.min(used, steelM3))
        )
      : 0,
    holed: penetrationM > 0 && hole.areaM2 > 0,
    penetrationM,
    approachM: x - x0,
    reachM: x,
    crushM: target.weakHull ? 0 : x,
    tearM: Math.abs(ap.tear),
    tearDir: ap.tear < 0 ? -1 : 1,
    normalMs,
    tangentialMs,
    gashLengthM: hole.lengthM,
    rammerAfterMs: after,
    hole,
  };
}

/**
 * The hole the same blow cuts in an upright wall `wallM` in from her
 * outermost side (a wing room's inner wall, flat and upright: no inset),
 * capped at her centreline as her side's is.
 */
export function innerHole(
  bow: BowShape,
  target: RamTarget,
  blow: RamBlow,
  damage: Pick<RamDamage, "reachM" | "approachM" | "tearM" | "tearDir">,
  wallM: number
): HoleSection {
  const g = geometryOf(bow, target, blow);
  return sweptHole(
    g,
    {
      x0: damage.reachM - damage.approachM,
      x: damage.reachM,
      tear: damage.tearM * damage.tearDir,
    },
    wallM
  );
}

/** Knots to m/s. */
export function knots(kn: number): number {
  return kn * KN;
}
