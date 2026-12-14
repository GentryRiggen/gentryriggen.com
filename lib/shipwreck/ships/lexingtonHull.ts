import type { HullStation } from "./types";

/**
 * The USS Lexington's hull form (her spec's R1; ours, no lines plan is
 * public): a battlecruiser's long, fine hull with her torpedo bulge, a
 * clipper bow under the flight deck's round-down and a cruiser stern.
 * Lofted to her real length between perpendiculars (850 ft), her waterline
 * beam (105 ft 5 in) and her 1942 draught, so her hull floats her Coral Sea
 * displacement at that draught (`lexington.ts` has the sources and every
 * range). Kept apart from her spec so the model and the tests can read
 * her lines without her story.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

const FT = 0.3048;
/** Between perpendiculars, 850 ft [WP]: her frames 0 (the forward
 *  perpendicular) to 212½ (the after one), 4 ft apart (the profile
 *  drawing, refs 01–03: frame 212 at the AP, the midships mark at 106). */
export const LEX_LBP = round(850 * FT, 0.01); // 259.08
const HALF_LBP = LEX_LBP / 2;
/** Her frame spacing, 4 ft (the profile drawing). */
export const LEX_FRAME_M = 4 * FT;
/** Ship-frame x of her frame `f` (frame 0 at the forward perpendicular). */
export function frameX(f: number): number {
  return round(HALF_LBP - f * LEX_FRAME_M, 0.01);
}

/** Waterline beam over the bulge, 105 ft 5 in [WP]. */
export const LEX_BEAM = round((105 + 5 / 12) * FT, 0.01); // 32.13
const HALF = LEX_BEAM / 2;
/** Her mean draught at Coral Sea (ours, 9.0–9.9 m): her class's deep
 *  load, 30 ft 5 in [WPc]. The War Damage Report gives 32 ft 9 in mean
 *  leaving Pearl Harbor (34 ft 6 in aft, 31 ft forward) and says her
 *  draughts at the attack "were not definitely known" [WDR]; our lines
 *  float her deep-load displacement at 9.3 m (`lexington.ts`, R2). Drawn
 *  level (no trim). */
export const LEX_DRAUGHT = 9.3;
/** Overall, 888 ft [WP]: her hull from the stem head to the cruiser
 *  stern's end (the flight deck's round-downs are the model's). */
export const LEX_LOA = round(888 * FT, 0.01); // 270.66
/** The clipper bow's stem head, forward of the forward perpendicular
 *  (ours, the profile drawing: about 20 ft). */
export const LEX_STEM_X = round(HALF_LBP + 6.0, 0.01);
export const LEX_STERN_X = round(LEX_STEM_X - LEX_LOA, 0.01);

// ---------------------------------------------------------------------------
// Decks over the keel at her side amidships (ours, from the profile
// drawing's deck lines and the hangar's 20 ft clear height [WP], each
// ±0.5 m; none is published).

export const LEX_DECK = {
  /** Inner bottom. */
  hold: 1.6,
  secondPlatform: 3.6,
  firstPlatform: 6.4,
  /** Her third deck, about at her 1942 waterline (the armour's top). */
  third: 9.4,
  /** Her second deck: the top of her watertight bulkheads (R1). */
  second: 12.2,
  /** Her hangar deck: the top of her hull (`sheerZ`). */
  hangar: 16.4,
  /** The flight deck over the hangar (the hangar box's top). */
  flight: 22.9,
} as const;

/** Her hangar deck's sheer (ours, the profile drawing): level amidships,
 *  rising 3.5 m to the stem and 1.0 m to the stern. */
const SHEER_FWD = 3.5;
const SHEER_AFT = 1.0;
const SHEER_FROM_FWD = 20;
const SHEER_FROM_AFT = -60;

export function lexingtonSheerZ(x: number): number {
  if (x > SHEER_FROM_FWD) {
    const u = Math.min(1, (x - SHEER_FROM_FWD) / (LEX_STEM_X - SHEER_FROM_FWD));
    return LEX_DECK.hangar + SHEER_FWD * u * u;
  }
  if (x < SHEER_FROM_AFT) {
    const u = Math.min(
      1,
      (SHEER_FROM_AFT - x) / (SHEER_FROM_AFT - LEX_STERN_X)
    );
    return LEX_DECK.hangar + SHEER_AFT * u * u;
  }
  return LEX_DECK.hangar;
}

/** A deck's height at x (every deck follows the hangar deck's sheer). */
export function lexDeckZ(deck: number, x: number): number {
  return round(deck + lexingtonSheerZ(x) - LEX_DECK.hangar, 0.01);
}

// ---------------------------------------------------------------------------
// Lines (ours): a short parallel middle body, a long fine entrance (her
// 33-knot battlecruiser's), the run rising to the cruiser stern's foot.

const MID_FWD = 12;
const MID_AFT = -30;
/** The forefoot rounds up into the clipper stem from here. */
const FOREFOOT_X = 112;
/** The run's bottom rises from here aft to the stern's foot. */
const RUN_X = -88;
const STERN_FOOT_Z = 7.2;
/** Fullness exponents of the waterline's ends, 1 - u^p (ours). */
const ENTRANCE_P = 1.75;
const RUN_P = 1.6;
/** Her transom's waterline breadth as a share of the beam (ours). */
const STERN_SHARE = 0.26;
/** Section fullness k (the Arizona's form): amidships, at the ends. */
const FULL_MID = 2.3;
const FULL_END = 1.45;
/** The clipper stem's rake over her waterline (m forward per m up). */
const STEM_RAKE =
  (LEX_STEM_X - HALF_LBP) / (lexingtonSheerZ(LEX_STEM_X) - LEX_DRAUGHT);

/** The stem line's height at x forward of the forward perpendicular. */
function stemZ(x: number): number {
  return LEX_DRAUGHT + (x - HALF_LBP) / STEM_RAKE;
}

function waterlineHB(x: number): number {
  if (x >= MID_AFT && x <= MID_FWD) return HALF;
  if (x > MID_FWD) {
    const u = Math.min(1, (x - MID_FWD) / (HALF_LBP + 0.4 - MID_FWD));
    return HALF * (1 - Math.pow(u, ENTRANCE_P));
  }
  const u = Math.min(1, (MID_AFT - x) / (MID_AFT - LEX_STERN_X));
  return HALF * (1 - (1 - STERN_SHARE) * Math.pow(u, RUN_P));
}

/** Her hangar deck's half-breadth: her side a little inside the bulge
 *  amidships, fining to the stem and the round of the stern. */
function deckHB(x: number): number {
  const inside = HALF - 0.4;
  if (x >= MID_AFT && x <= MID_FWD) return inside;
  if (x > MID_FWD) {
    const u = Math.min(1, (x - MID_FWD) / (LEX_STEM_X - MID_FWD));
    return inside * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.4)));
  }
  const u = Math.min(1, (MID_AFT - x) / (MID_AFT - LEX_STERN_X));
  return inside * Math.sqrt(Math.max(0.06, 1 - Math.pow(u, 2.6)));
}

function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - LEX_STERN_X);
    return STERN_FOOT_Z * Math.pow(u, 1.7);
  }
  if (x > FOREFOOT_X) {
    const u = (x - FOREFOOT_X) / (HALF_LBP - FOREFOOT_X);
    return Math.min(LEX_DRAUGHT - 1, 2.4 * u * u + (u > 1 ? (u - 1) * 6 : 0));
  }
  return 0;
}

function fullness(x: number): number {
  if (x >= MID_AFT && x <= MID_FWD) return FULL_MID;
  const u =
    x > MID_FWD
      ? Math.min(1, (x - MID_FWD) / (HALF_LBP - MID_FWD))
      : Math.min(1, (MID_AFT - x) / (MID_AFT + HALF_LBP));
  return FULL_MID - (FULL_MID - FULL_END) * u;
}

const Z_LEVELS = [
  0,
  0.25,
  0.6,
  1.2,
  2,
  3,
  4.2,
  5.6,
  7,
  8.4,
  LEX_DRAUGHT,
  11.4,
  13.5,
];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const out: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = round(
      LEX_STERN_X + ((LEX_STEM_X - LEX_STERN_X) * i) / (STATION_COUNT - 1),
      0.01
    );
    const top = lexingtonSheerZ(x);
    const dk = deckHB(x);
    const offsets: [number, number][] = [];
    if (x > HALF_LBP) {
      // The clipper bow ahead of the forward perpendicular: from the stem
      // line at this x up to her deck, flaring out to the deck's breadth.
      const zb = Math.min(top - 0.5, stemZ(x));
      for (const s of [0, 0.15, 0.35, 0.6, 0.8, 1]) {
        const z = zb + (top - zb) * s;
        offsets.push([round(z, 0.001), round(dk * Math.sqrt(s), 0.001)]);
      }
      out.push({ x, offsets });
      continue;
    }
    const zb = i === 0 ? top - 0.5 : Math.min(bottomZ(x), top - 0.5);
    const wl = waterlineHB(x);
    const k = fullness(x);
    // The widest point: the bulge's top, a little over her waterline.
    const zs = Math.min(top - 0.3, Math.max(LEX_DRAUGHT + 0.8, zb + 2));
    const zs0 = [
      zb,
      ...Z_LEVELS.filter((z) => z > zb + 0.05 && z < top - 0.05),
    ];
    if (zs > zb && zs < top && !zs0.includes(zs)) zs0.push(zs);
    zs0.push(top);
    zs0.sort((a, b) => a - b);
    for (const z of zs0) {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        // Over the bulge: tumblehome amidships, flare toward the bow.
        const u = Math.min(1, Math.max(0, (z - zs) / (top - zs)));
        hb = wl + (dk - wl) * u;
      }
      offsets.push([round(z, 0.001), round(Math.max(0, hb), 0.001)]);
    }
    out.push({ x, offsets });
  }
  return out;
}

export const LEX_STATIONS: readonly HullStation[] = buildStations();
