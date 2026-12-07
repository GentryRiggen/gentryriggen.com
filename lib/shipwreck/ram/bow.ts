import { buildHull, hullHalfBreadth, sectionAt } from "../sim/geometry";
import type { ShipSpec } from "../ships/types";
import { HAWKE } from "./hawke";

/**
 * A rammer's bow (ram mode, spec R8–R10): how wide she is at each height a
 * given distance aft of her foremost point, how deep her forefoot goes and
 * how high her stem stands, and where her decks are. Heights are from her
 * own waterline (+ up), distances aft of her foremost point at any height
 * (a raked stem's top, a ram's tip under the water): so a raked bow's
 * lower part reaches the struck side later than its top, as it would.
 *
 * Rulings:
 * - A ship of the game: her own hull (`buildHull` at `BOW_STATIONS`
 *   stations, about 0.5–0.6 m apart, fine enough for a bow), her draught
 *   level (no trim), her stem top her sheer at her foremost point, her
 *   decks from `decks` with her sheer there (as `deckZAt`).
 * - Her foremost point: the most forward x where her hull is wider than
 *   `STEM_MIN_HB_M` at any height (a stem's plating, not a station's 2 cm).
 * - Her forefoot: her draught less the lowest section bottom over her
 *   forward `FOREFOOT_SPAN_M` (a cut-up forefoot, the Carpathia's).
 * - HMS Hawke: her model's bow (`components/shipwreck/model/hawkeGeometry.ts`,
 *   its stations from 30 m forward of midships to the ram), copied here
 *   (the library does not read the scene's files): her ram's tip 3 m deep
 *   (`RAM_DEPTH_M`) is her foremost point, the stem slopes back above it to
 *   her forecastle at 8.4 m. Her decks (ours, from the class's profile): the
 *   forecastle (8.4 m), the upper deck at the waist's height (5.6 m) and
 *   her protective deck, a little over the waterline at the bow (0.5 m).
 */

export interface BowShape {
  /** Her displacement (t). */
  massT: number;
  /** Her forefoot's depth under her waterline (m, > 0). */
  forefootM: number;
  /** Her stem's top over her waterline (m). */
  stemTopM: number;
  /**
   * Half-breadth (m) `s` m aft of her foremost point at `h` m over her
   * waterline; 0 where she has no hull.
   */
  halfBreadth(s: number, h: number): number;
  /** Her decks' heights over her waterline at the bow (m). */
  deckHs: readonly number[];
}

/** Stations for a rammer's hull (finer than the sim's 128 at the bow). */
export const BOW_STATIONS = 512;
/** Narrower than this, she is no hull yet (m). */
export const STEM_MIN_HB_M = 0.05;
/** Her forefoot: the lowest bottom over this far aft of her stem (m). */
export const FOREFOOT_SPAN_M = 15;
/** Heights sampled up a section for her foremost point. */
const STEM_SAMPLES = 40;

/** A deck's height above the keel at x, as `deckZAt` (lib/shipwreck/places). */
export function deckZsAt(
  spec: Pick<ShipSpec, "decks" | "sheerZ" | "sheerRefDeck">,
  x: number
): number[] {
  const z = (name: string) => spec.decks.find((d) => d.name === name)?.z ?? 0;
  const ref =
    spec.sheerRefDeck ??
    (spec.decks.some((d) => d.name === "C") ? "C" : "Upper");
  const lift = spec.sheerZ(x) - z(ref);
  return spec.decks.map((d) => d.z + lift);
}

/** Her foremost point (ship-frame x): see the header. */
export function stemXOf(spec: Pick<ShipSpec, "stations">): number {
  return stemOf(buildHull(spec, BOW_STATIONS));
}

function stemOf(hull: ReturnType<typeof buildHull>): number {
  for (let x = hull.xMax; x > hull.xMin; x -= 0.05) {
    const s = sectionAt(hull, x);
    for (let k = 0; k <= STEM_SAMPLES; k += 1) {
      const z = s.zb + ((s.zt - s.zb) * k) / STEM_SAMPLES;
      if (hullHalfBreadth(hull, x, z) > STEM_MIN_HB_M) return x;
    }
  }
  return hull.xMax;
}

const bows = new WeakMap<ShipSpec, BowShape & { stemX: number }>();

/** A ship of the game's bow, from her own hull (cached per spec). */
export function bowOf(spec: ShipSpec): BowShape & { stemX: number } {
  const hit = bows.get(spec);
  if (hit) return hit;
  const hull = buildHull(spec, BOW_STATIONS);
  const stemX = stemOf(hull);
  let bottom = Infinity;
  for (let x = stemX - FOREFOOT_SPAN_M; x <= stemX; x += 0.5)
    bottom = Math.min(bottom, sectionAt(hull, x).zb);
  const T = spec.draught;
  const stemTopZ = spec.sheerZ(stemX);
  const bow = {
    massT: spec.displacementT,
    forefootM: Math.max(0.5, T - bottom),
    stemTopM: stemTopZ - T,
    halfBreadth: (s: number, h: number) =>
      s < 0 ? 0 : hullHalfBreadth(hull, stemX - s, T + h),
    deckHs: deckZsAt(spec, stemX - 5)
      .map((z) => z - T)
      .filter((h) => h <= stemTopZ - T + 0.01),
    stemX,
  };
  bows.set(spec, bow);
  return bow;
}

// ---------------------------------------------------------------------------
// HMS Hawke (header): her model's bow levels and stations.

/** The model's level heights over her waterline: keel, bilge, ram,
 *  waterline, upper, forecastle. */
const HAWKE_LEVEL_H = [-HAWKE.draughtM, -5.6, -3, 0, 3, 8.4] as const;
/** Each forward station's x per level and half-breadth per level. */
const HAWKE_STATIONS: readonly {
  x: readonly number[];
  hb: readonly number[];
}[] = [
  { x: [30, 30, 30, 30, 30, 30], hb: [2.69, 7.7, 8.68, 8.95, 8.95, 8.32] },
  { x: [40, 40, 40, 40, 40, 40], hb: [2.37, 6.79, 7.66, 7.9, 7.9, 7.35] },
  { x: [46, 47, 47.6, 47, 46.8, 46.6], hb: [1.2, 4.6, 5.6, 6, 6, 5.6] },
  { x: [50, 52.5, 54.6, 52.4, 51.9, 51.4], hb: [0.4, 2, 2.6, 3.4, 3.3, 3] },
  {
    x: [52.6, 56.2, HAWKE.loaM / 2, 56.6, 55.6, 54.2],
    hb: [0, 0, 0, 0, 0, 0],
  },
];
const HAWKE_TIP_X = HAWKE.loaM / 2;

/** A level's half-breadth at ship-frame x (linear along its stations). */
function hawkeLevelHb(j: number, x: number): number {
  const st = HAWKE_STATIONS;
  if (x <= st[0].x[j]) return st[0].hb[j];
  for (let i = 1; i < st.length; i += 1) {
    const x1 = st[i].x[j];
    if (x <= x1) {
      const x0 = st[i - 1].x[j];
      const t = x1 > x0 ? (x - x0) / (x1 - x0) : 1;
      return st[i - 1].hb[j] + (st[i].hb[j] - st[i - 1].hb[j]) * t;
    }
  }
  return 0;
}

/** HMS Hawke's bow (header). */
export const HAWKE_BOW: BowShape = {
  massT: HAWKE.displacementT,
  forefootM: HAWKE.draughtM,
  stemTopM: HAWKE_LEVEL_H[HAWKE_LEVEL_H.length - 1],
  halfBreadth(s, h) {
    const L = HAWKE_LEVEL_H;
    if (s < 0 || h < L[0] || h > L[L.length - 1]) return 0;
    const x = HAWKE_TIP_X - s;
    for (let j = 1; j < L.length; j += 1) {
      if (h <= L[j]) {
        const t = (h - L[j - 1]) / (L[j] - L[j - 1]);
        const a = hawkeLevelHb(j - 1, x);
        const b = hawkeLevelHb(j, x);
        return a + (b - a) * t;
      }
    }
    return 0;
  },
  deckHs: [8.4, 5.6, 0.5],
};

// ---------------------------------------------------------------------------
// A plain bow from particulars: the calibration's real rammers (tests).

export interface WedgeBowParticulars {
  massT: number;
  beamM: number;
  /** Her draught at the bow (m): her forefoot. */
  draughtM: number;
  /** Her stem top over her waterline (m). */
  stemTopM: number;
  /** Half her waterline's entrance angle (degrees). */
  entranceHalfDeg: number;
  /** How far her stem's top leads her forefoot (m): her rake. */
  rakeM: number;
  /** Her decks over her waterline at the bow (m). */
  deckHs: readonly number[];
}

/**
 * A bow from particulars alone: straight waterlines at the entrance angle
 * (widening to her beam), the stem raked straight from her forefoot to
 * its top. Coarse, for ships the game has no hull of.
 */
export function wedgeBow(p: WedgeBowParticulars): BowShape {
  const tan = Math.tan((p.entranceHalfDeg * Math.PI) / 180);
  const tall = p.stemTopM + p.draughtM;
  return {
    massT: p.massT,
    forefootM: p.draughtM,
    stemTopM: p.stemTopM,
    halfBreadth(s, h) {
      if (h < -p.draughtM || h > p.stemTopM) return 0;
      const back = (p.rakeM * (p.stemTopM - h)) / tall;
      return Math.min(p.beamM / 2, Math.max(0, (s - back) * tan));
    },
    deckHs: p.deckHs,
  };
}
