import type { RammerSpec } from "../ram/types";
import { shownAtClock } from "./clockLapse";
import { linerFun } from "./funPaints";
import type {
  Compartment,
  HullStation,
  Livery,
  Opening,
  ScriptedEvent,
  ShipSpec,
} from "./types";

/**
 * SS Andrea Doria on the night of 25–26 July 1956: the Stockholm crash.
 *
 * The Italian Line's flagship, Genoa to New York, her last night before
 * port, at 21.8 knots in fog off Nantucket. The Swedish American liner
 * Stockholm, outbound from New York, came out of the fog and struck her
 * starboard side, just abaft and below the bridge, at about 11:10 PM. She
 * lay over to starboard, stayed afloat while ships came from all round to
 * take everyone off, and capsized and sank at 10:09 the next morning; she
 * lies on her starboard side 75 m down. The sim decides every hour of it
 * (spec R4–R6): no rule lists, rolls or sinks her.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-12-shipwreck-doria-
 * design.md, has every figure): Wikipedia, "SS Andrea Doria" [WP-AD]; S.
 * Halpern's collision analysis from both ships' course recorders (2008)
 * [Hal]; andreadoria.org after Moscow's _Collision Course_ [ADo]; SNAME,
 * "Alive on the Andrea Doria", ch. 11 [SNAME]; PBS, Lost Liners [PBS];
 * italianliners.com [IL].
 *
 * Her particulars: 213.8 m overall, 27.5 m beam, 9.1 m draught [WP-AD]
 * (Halpern: 697 ft, 90 ft, a 30 ft draught [Hal]); 29,083 GRT; 23 knots
 * service [WP-AD]; 21.8 knots at the blow [Hal]. Eleven watertight
 * compartments, the bulkheads to A Deck: a two-compartment ship, designed
 * to list no more than 15° [WP-AD] [PBS]. Round the blow, bow to stern
 * [ADo]: the deep-tank room (55 ft, ten fuel tanks, five a side), the
 * generator room (47 ft), the boiler room and the engine room. GM "over
 * 3.3 ft" [SNAME].
 *
 * Rulings (the spec's R1–R6) and every number chosen here ("ours" where
 * no source gives it):
 *
 * - R1, her hull: a 1950s liner's lines lofted to her size: 199 m between
 *   perpendiculars (ours), a raked stem 5 m ahead of the forward
 *   perpendicular at her Upper Deck and a cruiser stern to 213.8 m
 *   overall [WP-AD]; a fine 23-knot entrance and run (Froude number
 *   0.27), parallel middle body from x −20 to +12 m, a 1.6 m bilge
 *   radius: ours. Sheer (ours): 2.5 m forward and 1.2 m aft at the Upper
 *   Deck, lowest 5 m abaft midships.
 * - R1, her decks (ours, 2.75 m apart, none published): the tank top
 *   1.6 m over the keel; D, C and B Decks; A Deck, the bulkhead deck,
 *   12.35 m (3.25 m over her waterline on the night); the Foyer Deck; the
 *   Upper Deck, 17.85 m, the top of her hull; the Promenade, Boat and Sun
 *   Decks in her houses. Eleven decks [ADo].
 * - R1, her compartments: eleven, bow to stern the fore peak, holds 1–3,
 *   the deep-tank room (55 ft [ADo]), the generator room (47 ft [ADo]),
 *   the boiler room, the engine room, the shaft tunnel and stores, the
 *   after hold and the steering room; their ends but the two rooms'
 *   lengths ours. The bulkheads stop at A Deck [WP-AD]. The deep-tank
 *   room is three cells (`span`): the five starboard tanks (outboard and
 *   inboard together, one cell), the five port tanks and a middle
 *   passage between them, the tanks' inner bulkhead `DORIA_TANK_Y` off
 *   the centre line (ours, calibrated). The wing fuel tanks along her
 *   machinery are left out (ours: nearly empty and never holed, and the
 *   sim's cells for them cost run time on an iPad for no change it can
 *   show).
 * - R1, her rooms over A Deck: over every space but the peaks and the
 *   deep-tank room, the rooms between A Deck and the Upper Deck are the
 *   sim's tween rooms (`tweenDeck`): a side room each side outboard of
 *   walls `TWEEN_WALL_Y` off the centre line and a middle one (ours).
 *   Water in them lies on her low side; it runs fore and aft along A
 *   Deck over the bulkhead tops (the sim's spill: the bulkheads stop at
 *   A Deck, so the tween rooms of neighbouring spaces meet over them),
 *   goes down through `A_DECK_DOWN_M2_PER_M` (stairways, trunks and
 *   vents: "A Deck's openings") and across the walls through
 *   `TWEEN_DOOR_M2_PER_M` (cabin doors), over the bulkhead tops as a weir
 *   `DORIA_SPILL_BREADTH` wide: ours, calibrated. Her houses' water lies
 *   on her low side (`boxWaterAtSide`, the Empress's).
 * - R1, her casings: the engine and boiler rooms' casings (ventilators,
 *   skylights, the funnel's uptakes) come down through her decks and
 *   reach the sea once she is past her beam ends (`casings`,
 *   `CASING_M2` each, ours, calibrated). Without them her machinery
 *   spaces hold their air and she floats keel up for good.
 * - R1, mass and stability: her displacement is what this hull gives at
 *   9.1 m in sea water (ours; none is published: Halpern worked with
 *   26,400 long tons [Hal]), its centre over the centre of buoyancy (no
 *   trim), KG for `DORIA_GM` (ours, calibrated within "over 3.3 ft").
 * - R2, her night: about 11:10 PM [Hal] [WP-AD], sea water, 75 m of water
 *   [WP-AD] (73–76 m), calm, fog; her way 21.8 knots at the blow, 15.6
 *   knots a few seconds after it [Hal], then her engines stopped and she
 *   lost her way (`headway.profile`, ours after the first seconds).
 * - R3, her hole: the measured V [ADo] [PBS], not the ram model's: 50 ft
 *   (15.24 m) wide at the Upper Deck, tapering to a point under the water
 *   at `V_POINT_Z` (ours: just over the Stockholm's forefoot, her 7.9 m
 *   draught under the Doria's 9.1 m), centred `DORIA_HIT_X` along her,
 *   71 m from her stem head ("about a third of her length" [Hal]
 *   [WP-AD]). Cut into bands (`V_BANDS`), each band's area the V's width
 *   there times its height; the part of each band forward of the
 *   deep-tank room's after bulkhead opens the starboard tanks, the part
 *   abaft it the generator room (R3: the V crosses into both). The
 *   penetration (30 ft at the Upper Deck, 18 ft at the waterline, 7 ft at
 *   the bottom [ADo]) is in her side cells: every one it reaches is open.
 * - R3, the ships coming apart: the Stockholm's bow was in "only for the
 *   very brief time that both ships were locked together" [Hal]
 *   (`BOW_OUT_S`, ours: 3 s), the gap round her stem `BOW_IN_SHARE` of the
 *   hole (ours, the Empress's 15%); then the rest opens.
 * - R4, her tanks: empty, air in the port five and the starboard five
 *   [ADo] (permeability `TANK_PERMEABILITY`, ours: the tanks' framing).
 *   The generator room floods through the torn bulkhead and the tunnel
 *   from the tanks [ADo] [SNAME]: `TUNNEL_M2`, an opening from her side
 *   low in the generator room at the bulkhead, opening as the ships come
 *   apart (ours, calibrated).
 * - R5, her time: `DORIA_CLOCK_LAPSE` (×1 for the blow and its first ten
 *   minutes, ×8 through the night, ×3 from 8:30 in the morning for the
 *   capsize), and `lapsePhysics`: the sim runs her eleven hours in clock
 *   seconds and re-times the finished track to shown seconds (sim README,
 *   "Lapse physics"). Her way down: `descentTimeScale` 2 runs two
 *   seconds of physics per second of her clock, and the lapse's last
 *   piece (×3, held past 9:30 AM) three clock seconds per shown second,
 *   so six seconds of physics per shown second: every other ship's
 *   `DESCENT_TIME_SCALE` (6). Checked in `sim/run.ts` (`step`: `realT`
 *   by dt, `t` by dt / descentScale, the track's times `shownOf(t)`).
 * - R6: tuned only what no source gives (each value above marked ours,
 *   calibrated); each value is in the sim README's "The Andrea Doria's
 *   calibration".
 * - Lights: no rule of hers. The sim's dynamo rule (the engine room's
 *   water) keeps them on while she floats (her emergency generator kept
 *   lights burning all night [WP-AD]).
 * - Scuttles: none open (ours: she was air-conditioned; no account has
 *   open ports).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

const FT = 0.3048;
const LBP = 199; // ours (R1)
const HALF_LBP = LBP / 2; // 99.5
const BEAM = 27.5; // [WP-AD]
const HALF_BEAM = BEAM / 2;
const LOA = 213.8; // [WP-AD]
/** Her stem head at the Upper Deck, 5 m ahead of the forward
 *  perpendicular (ours). */
const STEM_X = HALF_LBP + 5;
const STERN_X = round(STEM_X - LOA, 0.01); // -109.3, the cruiser stern's end

/** Lowest point of the sheer, a little aft of midships (ours). */
const SHEER_LOW_X = -5;
const SHEER_FWD = 2.5;
const SHEER_AFT = 1.2;

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

function sheerShape(x: number): number {
  if (x >= SHEER_LOW_X) {
    const u = Math.min(1.2, (x - SHEER_LOW_X) / (HALF_LBP - SHEER_LOW_X));
    return SHEER_FWD * u * u;
  }
  const u = Math.min(1.2, (SHEER_LOW_X - x) / (SHEER_LOW_X + HALF_LBP));
  return SHEER_AFT * u * u;
}

/** Her decks over the keel at their lowest point (R1, ours). */
const TANK_TOP = 1.6;
const DECK_D = 4.1;
const DECK_C = 6.85;
const DECK_B = 9.6;
const DECK_A = 12.35;
const DECK_FOYER = 15.1;
const DECK_UPPER = 17.85;
const DECK_PROM = 20.6;
const DECK_BOAT = 23.35;
const DECK_SUN = 26.1;

export const DORIA_DECKS = [
  { name: "Sun", z: DECK_SUN },
  { name: "Boat", z: DECK_BOAT },
  { name: "Promenade", z: DECK_PROM },
  { name: "Upper", z: DECK_UPPER },
  { name: "Foyer", z: DECK_FOYER },
  { name: "A", z: DECK_A },
  { name: "B", z: DECK_B },
  { name: "C", z: DECK_C },
  { name: "D", z: DECK_D },
  { name: "Tank top", z: TANK_TOP },
];

/** The Upper Deck's edge: the top of her hull. */
function doriaSheerZ(x: number): number {
  return DECK_UPPER + sheerShape(x);
}

/** A deck's height at x (every deck follows the Upper Deck's sheer). */
function deckZ(deck: number, x: number): number {
  return round(deck + sheerShape(x), 0.01);
}

// ---------------------------------------------------------------------------
// Hull form (R1, ours): a 1950s liner's raked stem and round forefoot, a
// fine entrance and run, a cruiser stern.

/** Her draught on the night: 30 ft [Hal], 9.1 m [WP-AD]. */
const DRAUGHT = 9.1;
const PARALLEL_FWD = 12;
const PARALLEL_AFT = -20;
const BILGE_R = 1.6;
/** The stem's rake (m forward per m up): through the forward
 *  perpendicular at her waterline to `STEM_X` at the Upper Deck. */
const STEM_RAKE = (STEM_X - HALF_LBP) / (DECK_UPPER + SHEER_FWD - DRAUGHT);
/** The cruiser stern: the run ends at the sternpost below `CRUISER_LOW`
 *  and at the stern's end above `CRUISER_HIGH` (ours). */
const CRUISER_LOW = 4.5;
const CRUISER_HIGH = 12;

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function stemX(z: number): number {
  const rake = HALF_LBP + STEM_RAKE * (z - DRAUGHT);
  if (z >= 3) return rake;
  const u = 1 - z / 3;
  return rake - 3.2 * u * u;
}

function sternX(z: number): number {
  return (
    -HALF_LBP - (-STERN_X - HALF_LBP) * smoothstep(CRUISER_LOW, CRUISER_HIGH, z)
  );
}

function bilge(z: number): number {
  if (z >= BILGE_R) return 1;
  const d = BILGE_R - z;
  return (
    (HALF_BEAM - BILGE_R + Math.sqrt(BILGE_R * BILGE_R - d * d)) / HALF_BEAM
  );
}

/** Fullness exponent p of the ends' half-breadth, 1 - u^p (ours). */
const ENTRANCE_P = [0.75, 1.55, 2.4];
const RUN_P = [0.65, 1.45, 2.5];
function fullness(p: readonly number[], z: number): number {
  return (
    p[0] +
    (p[1] - p[0]) * smoothstep(0, DRAUGHT, z) +
    (p[2] - p[1]) * smoothstep(DRAUGHT, DECK_UPPER + SHEER_FWD, z)
  );
}

function halfBreadth(x: number, z: number): number {
  const fwdEnd = stemX(z);
  const aftEnd = sternX(z);
  if (x >= fwdEnd || x <= aftEnd) return 0;
  let w = 1;
  if (x > PARALLEL_FWD) {
    const u = (x - PARALLEL_FWD) / (fwdEnd - PARALLEL_FWD);
    w = 1 - Math.pow(u, fullness(ENTRANCE_P, z));
  } else if (x < PARALLEL_AFT) {
    const u = (PARALLEL_AFT - x) / (PARALLEL_AFT - aftEnd);
    w = 1 - Math.pow(u, fullness(RUN_P, z));
  }
  return Math.max(0, HALF_BEAM * w * bilge(z));
}

function bottomZ(x: number, top: number): number {
  if (x < stemX(0) && x > sternX(0)) return 0;
  let lo = 0;
  let hi = top;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (x < stemX(mid) && x > sternX(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

const LEVELS = [
  0, 0.01, 0.035, 0.07, 0.12, 0.2, 0.3, 0.4, 0.5, 0.57, 0.65, 0.75, 0.87, 1,
];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const stations: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = STERN_X + ((STEM_X - STERN_X) * i) / (STATION_COUNT - 1);
    const top = doriaSheerZ(x);
    const bottom =
      i === 0 || i === STATION_COUNT - 1 ? top - 0.5 : bottomZ(x, top);
    const offsets = LEVELS.map((s) => {
      const z = bottom + (top - bottom) * s;
      return [round(z, 0.001), round(halfBreadth(x, z), 0.001)] as const;
    });
    stations.push({ x: round(x, 0.001), offsets });
  }
  return stations;
}

// ---------------------------------------------------------------------------
// Watertight subdivision (R1): ten bulkheads to A Deck, eleven
// compartments.

/** Where her stem's blow landed: 71 m from her stem head [Hal] [WP-AD]. */
export const DORIA_HIT_X = round(STEM_X - 71, 0.01); // 33.5
const DEEP_TANK_LEN = round(55 * FT, 0.01); // 16.76 [ADo]
const GENERATOR_LEN = round(47 * FT, 0.01); // 14.33 [ADo]

/** Her bulkheads' x (ship frame), collision bulkhead (No. 1) to the
 *  steering room's (No. 10). The deep-tank room's after bulkhead is
 *  `V_POINT_AFT` abaft the hit (ours): the V's point in the tanks, its
 *  wider top over the generator room too. The rest ours. */
const V_POINT_AFT = 2;
const BH5 = round(DORIA_HIT_X - V_POINT_AFT, 0.01); // 31.5
export const DORIA_BH = {
  1: 91, // collision bulkhead
  2: 79, // hold 1 | hold 2
  3: 64, // hold 2 | hold 3
  4: round(BH5 + DEEP_TANK_LEN, 0.01), // 48.26: hold 3 | deep tanks
  5: BH5, // deep tanks | generator room
  6: round(BH5 - GENERATOR_LEN, 0.01), // 17.17: generator | boiler room
  7: -6, // boiler room | engine room
  8: -30, // engine room | shaft tunnel and stores
  9: -60, // shaft | after hold
  10: -86, // after hold | steering room
} as const;
const BH = DORIA_BH;

/** The tanks' inner bulkhead off the centre line (R1, ours, calibrated):
 *  each side's five tanks outboard of it, the passage between. */
export const DORIA_TANK_Y = 1.5;
/** Empty fuel tanks: the share their framing leaves for water (ours). */
const TANK_PERMEABILITY = 0.95;

/** The bulkhead top at x: A Deck there [WP-AD]. */
function topAt(x: number): number {
  return deckZ(DECK_A, x);
}

/** The walls of the rooms over A Deck, off the centre line (ours). */
const TWEEN_WALL_Y = 4.5;
/** A Deck's openings down (stairways, trunks, vents), m² per metre of
 *  length (ours, calibrated). */
export const A_DECK_DOWN_M2_PER_M = 0.0005;
/** Doors across the rooms' walls over A Deck, m² per metre (ours,
 *  calibrated). */
export const TWEEN_DOOR_M2_PER_M = 0.0005;
/** How far her rooms' water spills over a bulkhead top along A Deck: the
 *  weir's breadth (`spillBreadth`, ours, calibrated). */
export const DORIA_SPILL_BREADTH = 0.003;
/** Her engine and boiler casings (ventilators, skylights, the funnel's
 *  uptakes), each room's (ours, calibrated): they come down through her
 *  decks into the machinery spaces and reach the sea only once she is
 *  past her beam ends. The sim's openings sit at her side: these at her
 *  port side just under A Deck, under water only once she has rolled
 *  past about 100°. */
export const CASING_M2 = 2;

function compartment(
  id: string,
  label: string,
  kind: Compartment["kind"],
  fromX: number,
  toX: number,
  more: Partial<Compartment> = {}
): Compartment {
  return {
    id,
    label,
    kind,
    fromX,
    toX,
    aftBulkheadTopZ: topAt(fromX),
    fwdBulkheadTopZ: topAt(toX),
    ...more,
  };
}

/** A space with A Deck over it: the rooms between A Deck and the Upper
 *  Deck are the sim's tween rooms. */
function underA(
  id: string,
  label: string,
  kind: Compartment["kind"],
  fromX: number,
  toX: number,
  more: Partial<Compartment> = {}
): Compartment {
  return compartment(id, label, kind, fromX, toX, {
    tweenDeck: {
      z: deckZ(DECK_A, (fromX + toX) / 2),
      wallsY: [-TWEEN_WALL_Y, TWEEN_WALL_Y],
      downM2PerM: A_DECK_DOWN_M2_PER_M,
      doorM2PerM: TWEEN_DOOR_M2_PER_M,
    },
    ...more,
  });
}

/** The deep-tank room: the five tanks each side and the passage. */
function deepTanks(): Compartment[] {
  const y = DORIA_TANK_Y;
  const tank = { permeability: TANK_PERMEABILITY };
  return [
    compartment("deep", "Fuel tanks", "hold", BH[5], BH[4], {
      span: { side: "centre", y },
    }),
    compartment("deep-port", "Left fuel tanks", "hold", BH[5], BH[4], {
      span: { side: "port", y },
      ...tank,
    }),
    compartment("deep-stbd", "Right fuel tanks", "hold", BH[5], BH[4], {
      span: { side: "starboard", y },
      ...tank,
    }),
  ];
}

const COMPARTMENTS: Compartment[] = [
  {
    ...compartment("aft-peak", "Steering room", "stern", STERN_X, BH[10]),
    aftBulkheadTopZ: round(doriaSheerZ(STERN_X), 0.01),
  },
  underA("hold5", "Back hold", "hold", BH[10], BH[9]),
  underA("shaft", "Shaft tunnel", "shaft", BH[9], BH[8]),
  underA("engine", "Engine room", "engine", BH[8], BH[7]),
  underA("boiler", "Boiler room", "boiler", BH[7], BH[6]),
  underA("generator", "Generator room", "engine", BH[6], BH[5]),
  ...deepTanks(),
  underA("hold3", "Hold 3", "hold", BH[4], BH[3]),
  underA("hold2", "Hold 2", "hold", BH[3], BH[2]),
  underA("hold1", "Hold 1", "hold", BH[2], BH[1]),
  {
    ...compartment("fore-peak", "Front peak", "peak", BH[1], STEM_X),
    fwdBulkheadTopZ: round(doriaSheerZ(STEM_X), 0.01),
  },
];

// ---------------------------------------------------------------------------
// Her night (R2–R5).

/** The V [ADo] [PBS]: 50 ft wide at the Upper Deck, to a point under the
 *  water (header). */
const V_TOP_WIDTH = round(50 * FT, 0.01); // 15.24
const V_TOP_Z = deckZ(DECK_UPPER, DORIA_HIT_X);
/** The V's point (ours): just over the Stockholm's forefoot. */
const V_POINT_Z = 2.0;
/** The bands the V is cut into (m over her keel): her waterline and A
 *  Deck among them. */
const V_BANDS = [
  V_POINT_Z,
  4,
  6,
  7.6,
  DRAUGHT,
  10.7,
  deckZ(DECK_A, DORIA_HIT_X),
  deckZ(DECK_FOYER, DORIA_HIT_X),
  V_TOP_Z,
];

/** The share of the hole open while the Stockholm's bow is in it (ours:
 *  the Empress's), and when the ships came apart (ours: "very brief"
 *  [Hal]). */
export const BOW_IN_SHARE = 0.15;
export const BOW_OUT_S = 3;
/** The torn bulkhead and tunnel into the generator room (R4, ours,
 *  calibrated): low in the room, at the bulkhead. */
export const TUNNEL_M2 = 0.5;
const TUNNEL_LOW = TANK_TOP;
const TUNNEL_HIGH = TANK_TOP + 2;

/** The V's half-width at height z (m). */
function vHalfWidth(z: number): number {
  const u = (z - V_POINT_Z) / (V_TOP_Z - V_POINT_Z);
  return (V_TOP_WIDTH / 2) * Math.max(0, Math.min(1, u));
}

/** One stage of the V (`share` of its area), each band split at BH 5. */
function vParts(share: number, t: number): Opening[] {
  const out: Opening[] = [];
  for (let k = 0; k + 1 < V_BANDS.length; k += 1) {
    const zLow = V_BANDS[k];
    const zHigh = V_BANDS[k + 1];
    const hw = (vHalfWidth(zLow) + vHalfWidth(zHigh)) / 2;
    const from = DORIA_HIT_X - hw;
    const to = DORIA_HIT_X + hw;
    const fwd = Math.max(0, to - Math.max(from, BH[5]));
    const aft = Math.max(0, Math.min(to, BH[5]) - from);
    for (const [id, width, x] of [
      ["deep-stbd", fwd, (Math.max(from, BH[5]) + to) / 2],
      ["generator", aft, (from + Math.min(to, BH[5])) / 2],
    ] as const) {
      const area = round(width * (zHigh - zLow) * share, 0.01);
      if (area <= 0) continue;
      out.push({
        compartmentId: id,
        areaM2: area,
        zLow: round(zLow, 0.01),
        zHigh: round(zHigh, 0.01),
        x: round(x, 0.01),
        side: "starboard",
        ...(t > 0 ? { t } : {}),
      });
    }
  }
  return out;
}

const CASINGS: Opening[] = (["engine", "boiler"] as const).map((id) => {
  const c = COMPARTMENTS.find((k) => k.id === id)!;
  const a = topAt((c.fromX + c.toX) / 2);
  return {
    compartmentId: id,
    areaM2: CASING_M2,
    zLow: round(a - 1, 0.01),
    zHigh: round(a - 0.2, 0.01),
    x: round((c.fromX + c.toX) / 2, 0.01),
    side: "port",
  };
});

const REAL_NIGHT: Opening[] = [
  ...vParts(BOW_IN_SHARE, 0),
  ...vParts(1 - BOW_IN_SHARE, BOW_OUT_S),
  {
    compartmentId: "generator",
    areaM2: TUNNEL_M2,
    zLow: TUNNEL_LOW,
    zHigh: TUNNEL_HIGH,
    x: round(BH[5] - 0.5, 0.01),
    side: "starboard",
    t: BOW_OUT_S,
  },
];

/** The whole V's area (m²). */
export const DORIA_HOLE_M2 = round(
  (V_TOP_WIDTH * (V_TOP_Z - V_POINT_Z)) / 2,
  0.01
);

/**
 * The Stockholm as she struck her (R2): 56° [Hal], 18.5 knots [Hal], the
 * Doria at 21.8 knots. `bowXM`, `crushM` and `approachM` are the ram
 * model's for this blow on the two real specs (`stockholm.test.ts` pins
 * them within 10%).
 */
const RAMMER: RammerSpec = {
  kind: "stockholm",
  hitX: DORIA_HIT_X,
  side: "starboard",
  angleDeg: 56,
  speedKn: 18.5,
  approachS: 30,
  path: "straight",
  bowXM: 81,
  crushM: 12.94,
  approachM: 12.93,
  holdS: BOW_OUT_S,
  // She went astern at about 5 knots after the blow [Hal]; drifting off
  // into the fog at about a knot (ours, a look).
  driftMs: 0.5,
};

// ---------------------------------------------------------------------------
// Her time (R5).

/** Seconds after the first event (11:10 PM) of a clock time on her night
 *  or the next morning. */
const CLOCK_START_S = 23 * 3600 + 10 * 60;
function onNight(h: number, m = 0): number {
  const s = h * 3600 + m * 60;
  return s >= CLOCK_START_S ? s - CLOCK_START_S : s + 86400 - CLOCK_START_S;
}

/**
 * Her time-lapse: ×1 for the blow and its first ten minutes, ×8 through
 * the night to 8:30 AM, ×3 from then for the capsize (and on past the last
 * pair at that rate). About 2 shown hours for her 11 (3.7 minutes at the
 * game's ×30).
 */
export const DORIA_CLOCK_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [600, 600],
  [600 + (onNight(8, 30) - 600) / 8, onNight(8, 30)],
  [600 + (onNight(8, 30) - 600) / 8 + 1200, onNight(8, 30) + 3600],
];

const at = (clockS: number) =>
  round(shownAtClock({ clockLapse: DORIA_CLOCK_LAPSE }, clockS), 0.1);

/** Each moment of her story: its shown second (from her clock). */
export const DORIA_TIMES = {
  /** Her SOS, and ships turning to help (ours: the words' moment, ten
   *  minutes after the blow, as the clock's ×1 ends). */
  sos: at(onNight(23, 20)),
  /** The first rescue ships, the Cape Ann and the Pvt. William H. Thomas,
   *  arrive and lower their boats (ours: about 12:45 AM). */
  helpArrives: at(onNight(0, 45)),
  /** The Île de France arrives, about 2 AM [WP-AD]. */
  ileDeFrance: at(onNight(2)),
  /** Dawn off Nantucket (ours: 5:20 AM, late July). */
  dawn: at(onNight(5, 20)),
  /** The last people taken off her (ours: about 5:30 AM). */
  allOff: at(onNight(5, 30)),
  /** The Île de France steams away for New York with the people she
   *  rescued (ours: about 5:45 AM; she docked there that day). */
  ileLeaves: at(onNight(5, 45)),
  /** The photographers' planes over her (ours: from about 8 AM [PUL]). */
  planes: at(onNight(8)),
  /** Gone at 10:09 AM [Hal] [SNAME]. */
  gone: at(onNight(10, 9)),
  /** The run's end: 2 PM, hours past history's end (ours). */
  end: at(onNight(14)),
};

/**
 * Her boats (spec R10; ours, the order and times: no account times each
 * boat): she lay over to starboard at once, so only her eight starboard
 * boats (the even indices, forward to aft: `doriaRecipe.ts`) could be
 * swung out and lowered [WP-AD] [PBS]; her eight port boats stayed in
 * their davits all night. The first went down at about 11:40 PM, the
 * last by about 2:15 AM, amidships first, then forward and aft. A look
 * and a story beat (the scene lowers and rows them away): nothing in the
 * sim reads them.
 */
const STARBOARD_BOATS: readonly (readonly [number, number, number])[] = [
  [6, 23, 40],
  [8, 23, 50],
  [4, 0, 5],
  [10, 0, 20],
  [2, 0, 40],
  [12, 1, 5],
  [0, 1, 35],
  [14, 2, 15],
];
const BOATS: readonly ScriptedEvent[] = STARBOARD_BOATS.map(
  ([index, h, m]) => ({
    t: at(onNight(h, m)),
    kind: "boat-lowered" as const,
    index,
  })
);

/**
 * Her boats in another ship's story (`crossover.ts`): all sixteen, the
 * starboard boats in her own order, then the port boats forward to aft
 * (upright in another story, both sides can be lowered).
 */
const CROSSOVER_BOATS: readonly ScriptedEvent[] = [
  ...BOATS,
  ...[1, 3, 5, 7, 9, 11, 13, 15].map((index, k) => ({
    t: at(onNight(2, 25 + k * 5)),
    kind: "boat-lowered" as const,
    index,
  })),
];

/**
 * Her paints (R13). Her own: the Italian Line's colours of 1956, a black
 * hull with a thin white line, a white top strake forward with her name
 * and white upperworks; her funnel white under a thin black cap, a wide
 * red band, thin white and green lines (the Italian flag's colours) under
 * it. The second, "her line's later white hull": the Italian Line painted
 * its liners' hulls white from 1966 (the Cristoforo Colombo first), ten
 * years after she was lost, so she never wore it; the same funnel. Just
 * for fun, the liners' fun paints. No crest or logo anywhere (spec
 * anti-goals). The tray's little funnel shows the red band as its top.
 */
const ITALIA_RED = 0xc4232b;
const DORIA_BLACK = 0x141416;
const DORIA_WHITE = 0xeeeeea;
const FUNNEL_WHITE = 0xf2f2ee;
export const DORIA_LIVERIES: readonly Livery[] = [
  {
    id: "italia-1956",
    label: "Her Italian Line colours, 1956",
    year: 1956,
    default: true,
    sources: [
      "The spec's colours row (Commons, [GOL]): black hull with a thin white line, a white top strake forward with her name, white upperworks; funnel white, a wide red band under a thin black cap, thin white and green lines under it",
    ],
    swatches: [DORIA_BLACK, ITALIA_RED],
    funnelPaint: { funnel: FUNNEL_WHITE, top: ITALIA_RED },
    look: { hull: DORIA_BLACK, funnel: FUNNEL_WHITE, top: ITALIA_RED },
  },
  {
    id: "italia-white",
    label: "Her line's later white hull",
    year: 1966,
    sources: [
      "The Italian Line's liners went to white hulls from 1966 (the Cristoforo Colombo first; the spec's \"Facts changed from the brief\"): her shape and funnel, a white hull",
    ],
    swatches: [DORIA_WHITE, ITALIA_RED],
    funnelPaint: { funnel: FUNNEL_WHITE, top: ITALIA_RED },
    look: { hull: DORIA_WHITE, funnel: FUNNEL_WHITE, top: ITALIA_RED },
  },
  ...linerFun([], "italia-1956"),
];

// ---------------------------------------------------------------------------
// Her houses (ours, her profile): the Promenade Deck's house over most of
// her length, the Boat Deck's over that, the Sun Deck's over that.

const PROM_HOUSE_AFT = -82;
const PROM_HOUSE_FWD = 70;
const BOAT_HOUSE_AFT = -62;
const BOAT_HOUSE_FWD = 58;
const SUN_HOUSE_AFT = -30;
const SUN_HOUSE_FWD = 46;
const PROM_Z = deckZ(DECK_PROM, (PROM_HOUSE_AFT + PROM_HOUSE_FWD) / 2);
const BOAT_Z = deckZ(DECK_BOAT, (BOAT_HOUSE_AFT + BOAT_HOUSE_FWD) / 2);
const SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  { fromX: PROM_HOUSE_AFT, toX: PROM_HOUSE_FWD, topZ: PROM_Z },
  {
    fromX: BOAT_HOUSE_AFT,
    toX: BOAT_HOUSE_FWD,
    baseZ: PROM_Z,
    topZ: BOAT_Z,
    halfBreadthM: round(HALF_BEAM - 1.5, 0.01),
  },
  {
    fromX: SUN_HOUSE_AFT,
    toX: SUN_HOUSE_FWD,
    baseZ: BOAT_Z,
    topZ: deckZ(DECK_SUN, (SUN_HOUSE_AFT + SUN_HOUSE_FWD) / 2),
    halfBreadthM: round(HALF_BEAM - 4, 0.01),
  },
];

/** Her one funnel, over the boiler room (ours, her profile). */
const FUNNEL_X = -2;

/** GM on the night (ours, calibrated; "over 3.3 ft" [SNAME]). */
export const DORIA_GM = 1.05;

export const doria: ShipSpec = {
  id: "doria",
  name: "Andrea Doria",
  year: 1956,
  lbp: LBP,
  loa: round(STEM_X - STERN_X, 0.01),
  beam: BEAM,
  depth: DECK_UPPER,
  draught: DRAUGHT,
  // What her hull displaces at 9.1 m in sea water (header, R1).
  displacementT: 30010,
  // 23 knots [WP-AD].
  serviceSpeedKn: 23,
  // GM `DORIA_GM` over this hull's KM (header).
  kg: 9.44,
  lcg: -1.8,
  tcg: 0,
  stations: buildStations(),
  sheerZ: doriaSheerZ,
  sheerRefDeck: "Upper",
  superstructure: SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: REAL_NIGHT,
  casings: CASINGS,
  // A 1950s welded liner's section of her size (ours).
  girder: { hogMaxNm: 3.0e9, sagMaxNm: 2.7e9 },
  // Her starboard boats only (R10, `BOATS`); no rule lists or sinks her.
  scripted: BOATS,
  crossoverBoats: CROSSOVER_BOATS,
  funnels: [
    {
      x: FUNNEL_X,
      baseZ: round(deckZ(DECK_SUN, FUNNEL_X), 0.01),
      // About 11 m over her Sun Deck (ours, her photographs). Look only.
      topZ: round(deckZ(DECK_SUN, FUNNEL_X) + 11, 0.01),
      dummy: false,
    },
  ],
  decks: DORIA_DECKS,
  funnelPaint: DORIA_LIVERIES[0].funnelPaint,
  liveries: DORIA_LIVERIES,
  seaDepthM: 75,
  clockStartS: CLOCK_START_S,
  clockLapse: DORIA_CLOCK_LAPSE,
  // Her clock names the day: Wednesday 25 July 1956, then Thursday.
  clockDate: { year: 1956, month: 7, day: 25 },
  lapsePhysics: true,
  cause: "collision",
  // Her way (R2): 21.8 knots at the blow, 15.6 a few seconds after [Hal];
  // then her engines stopped and she lost her way (ours: about a quarter
  // of an hour of her clock). The pairs are shown seconds, moved onto her
  // clock by her lapse: the first ten minutes are ×1, so her stop, 15
  // clock minutes in, is `at(15 * 60)` (shown 637.5 s), not shown 900 s
  // (50 clock minutes at the night's ×8).
  headway: {
    startMs: 21.8 * (1852 / 3600),
    profile: [
      [0, 21.8 * (1852 / 3600)],
      [5, 15.6 * (1852 / 3600)],
      [120, 9 * (1852 / 3600)],
      [480, 3 * (1852 / 3600)],
      [at(15 * 60), 0],
    ],
  },
  // The Stockholm's run-in before the blow (R2).
  preRollS: 30,
  rammer: RAMMER,
  // Her way down ×2 on her clock; with the lapse's ×3 (held past 9:30
  // AM) six seconds of physics per shown second, as every ship's (R5).
  descentTimeScale: 2,
  endS: DORIA_TIMES.end,
  // She lands as physics leaves her (no rule eases her over or upright).
  wreck: { restDeg: 0, minListDeg: 360 },
  // Her rooms' water lies on her low side (the Empress's rule), and runs
  // along A Deck over the bulkhead tops `DORIA_SPILL_BREADTH` wide.
  boxWaterAtSide: true,
  spillBreadth: DORIA_SPILL_BREADTH,
  // A What-if hole where the real night opened none: her V's height and
  // area, on her starboard side.
  gash: {
    side: "starboard",
    zLow: V_POINT_Z,
    zHigh: V_TOP_Z,
    areaM2: DORIA_HOLE_M2,
  },
};
