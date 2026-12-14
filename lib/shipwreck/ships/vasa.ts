import { sailFun } from "./funPaints";
import type {
  Compartment,
  Gust,
  HullStation,
  Livery,
  PortholeRow,
  ShipSpec,
} from "./types";

/**
 * The Swedish warship Vasa, Stockholm harbour, Sunday 10 August 1628: she
 * capsized on her maiden voyage after about 1,300 m, in front of the
 * crowds who came to see her off. Too tall and too light below, the
 * breeze's gusts on her four set sails heeled her until the sea poured in
 * through her open lower gunports. She sank in 32 m, 120 m from shore;
 * around 30 of those aboard died. She lay 333 years in the cold brackish
 * Baltic (no shipworm), was raised whole from 24 April 1961, and is now the
 * Vasa Museum in Stockholm.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-13-shipwreck-vasa-
 * design.md, has every figure and link): Wikipedia, "Vasa (ship)" [WP];
 * the Vasa Museum, "The accident" [VM-ACC] and "Short facts about Vasa"
 * [VM-FAQ]; the Carnegie Mellon case study from Borgenstam and
 * Sandström, _Why Vasa Capsized_ (1995), and the inquest [CMU]; WGBH
 * (2016), Fred Hocker [WGBH]; Yacht.de [YACHT].
 *
 * Her particulars [WP]: 47.5 m between perpendiculars, 11.7 m beam (her
 * widest, at her lower gun deck), 4.8 m draught, 1,210 t; 69 m sparred
 * (the beakhead and bowsprit are not hull), 52.5 m from her keel to her
 * mainmast's truck; ten sails of 1,275 m², four set that day; 64 guns
 * (48 24-pounders) on two full gun decks. Not published: her lines, KG,
 * ballast's weight, spaces.
 *
 * No rule heels, floods or sinks her: the wind's gusts on her sails (new
 * physics, `heel.wind.gusts` and `heel.wind.heelPower`, sim README "Gusts
 * and heeled sails (the Vasa, 1.55)") against her own small stability,
 * then the sea through her open gunports (`portholes`, 0.6 m tall).
 *
 * Rulings (the spec's R1–R7) and every number chosen here ("ours" where no
 * source gives it):
 *
 * - R1, her hull (ours, from the museum photographs and her model): a
 *   narrow, deep V-ish bottom ("narrow at the bottom and lacked enough
 *   belly" [CMU]) widest at her lower gun deck (5.5 m over the keel), then
 *   strong tumblehome to 9.6 m across at her upper deck; little parallel
 *   body; a raked stem from her forefoot 2 m aft of the forward
 *   perpendicular to her stem head 4 m forward of it; a raked sternpost
 *   up to a high square stern. Her hull is 53.3 m over stem and stern
 *   (`loa`); the beakhead and bowsprit forward of her stem head (to 69 m
 *   sparred) are the model's, not hull. Decks over the keel at her side
 *   amidships (ours, from her section drawings, ±0.3 m): orlop 3.6 m,
 *   lower gun deck 5.5 m, upper gun deck 7.7 m, upper deck 9.9 m (the
 *   hull's top, `sheerZ`, rising to 12.0 m at her stern and 11.0 m at her
 *   stem head). Her quarterdeck, poop and the top of her carved stern (to
 *   about 19 m at the taffrail) and her forecastle are superstructure
 *   boxes. Water: 1,004 kg/m³ (ours, 1,002–1,006: Stockholm's brackish
 *   harbour). At 1,210 t she floats at `VASA_DRAUGHT_FLOATS` (her 4.8 m
 *   [WP] within 0.1 m); block coefficient about 0.45.
 * - R2, her mass and stability (ours, a written estimate; t at m over the
 *   keel): hull timber under her upper deck 680 at 4.2 (oak, 0.95 t/m³
 *   green: 716 m³; her keel, floors and frames low, her deck beams high);
 *   her castles, upper works and carvings 120 at 12.0; guns 75 (lower gun
 *   deck's 24-pounders 40 at 6.0, upper gun deck's 30 at 8.2, the light
 *   guns 5 at 10.2); masts, yards, rigging and sails 90 at 15 (the lower
 *   masts' heavy feet in her hold); ballast stone 120 at 1.2; stores,
 *   water, powder, shot and the people aboard 125 at 3.2. That sums to
 *   1,210 t at `VASA_KG_ESTIMATE` (5.56 m). Her KM from her hull is
 *   5.86 m (`VASA_KM`), and her `kg` is set so her upright GM is 0.3 m
 *   (`VASA_GM`; ours, 0.2–0.45: the 30 men's test, "rocking violently"
 *   [CMU], and Hocker's "too heavy" topsides [WGBH]), which the estimate
 *   meets (its spread: the rig ±30% and the timber's centre ±0.3 m give
 *   about ±0.3 m of KG, so GM 0–0.6 m). The 30 men's test (2.4 t at 4 m
 *   off her centre line) heels her `VASA_THIRTY_MEN_DEG` at rest (the
 *   sim's 1.51°, 1.86° at the first swing: sim README, "The Vasa's
 *   calibration").
 * - Her timber's volume and her stone's are taken out of her space's
 *   permeability (the Endurance's pattern): the 716 m³ of oak, the stone
 *   (120 t at 2.6 t/m³: 46 m³), her guns (75 t of bronze and iron at
 *   8.2 t/m³: 9 m³) and her stores' casks and powder (ours, 40 m³), of
 *   her hull's volume to her upper deck (`VASA_HULL_M3`):
 *   `VASA_PERMEABILITY`. Full of water to her deck she keeps only that
 *   much buoyancy against her 1,210 t: physics, not a rule, sinks her.
 * - R5, her spaces (ours): no watertight bulkheads. One space from stern
 *   to stem (`VASA_HOLD`), cut at her lower gun deck (`tweenDeck`): the
 *   hold under it, and her gun decks over it, one room across (no walls:
 *   her gun decks were open from side to side). Water through a gunport
 *   lands on the gun deck, lies there on her low side under its own
 *   level, and runs down through her hatches and gratings into the hold
 *   (`VASA_HATCH_M2_PER_M`, ours: the main, fore and after hatches and
 *   her ladderways, about 5 m² along her 47 m). Her castles are boxes
 *   that flood over their lower edges as every box does.
 * - R4, her gunports (`portholes`, `heightM` 0.6): 12 a side on each gun
 *   deck, 0.6 m square, along 34 m of her side amidships, following her
 *   sheer; the lower ports' sills 1.2 m over her waterline (ours,
 *   1.0–1.4 m: "a little more than a metre"), the upper ports' 3.4 m. All
 *   open that day [VM-ACC]; `portholesOpen: false` shuts them.
 * - R3, the wind (`VASA_WIND`): see its comment.
 * - R6, her clock: see `VASA_TIMES`.
 * - R7, her What if: gunports shut (`portholesOpen`), more ballast
 *   (`ballast`: 150 t of stone low in her hold, ours) and no gusts
 *   (`SimOptions.gusts: false`, the breeze alone).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Between perpendiculars [WP]. */
const LBP = 47.5;
/** Beam [WP], at her lower gun deck. */
const BEAM = 11.7;
const HB = BEAM / 2;
/** Draught [WP]. */
const DRAUGHT = 4.8;
/** Displacement [WP]. */
export const VASA_DISPLACEMENT_T = 1210;
/** Her keel to her mainmast's truck, estimated [WP]: in 32 m of water
 *  her mast tops stood out of it ("two of the masts stuck out above the
 *  water" [VM-ACC]). */
export const VASA_MAST_TRUCK_Z = 52.5;
/** Stockholm harbour's brackish water (ours, 1,002–1,006 kg/m³). */
export const VASA_WATER_DENSITY = 1004;

const AP = -LBP / 2;
const FP = LBP / 2;

// ---------------------------------------------------------------------------
// Decks (R1, ours from her section drawings: at her side amidships).

const ORLOP = 3.6;
const LOWER_GUN = 5.5;
const UPPER_GUN = 7.7;
const UPPER = 9.9;

export const VASA_DECKS: { name: string; z: number }[] = [
  { name: "Upper", z: UPPER },
  { name: "Upper gun", z: UPPER_GUN },
  { name: "Lower gun", z: LOWER_GUN },
  { name: "Orlop", z: ORLOP },
];

/** Her upper deck's lowest point (x), and its height at her ends. */
const SHEER_LOW_X = -2;
const STEM_HEAD_Z = 11.0;
const STERN_TOP_Z = 12.0;
/** Her stem head (x, at the upper deck): 4 m forward of her FP (ours). */
export const VASA_STEM_X = round(FP + 4.0, 0.01);
/** Her sternpost's rake (m aft per m up, ours) from her after
 *  perpendicular at her keel. */
const STERN_RAKE = 0.15;
/** Her stern at her upper deck: the sternpost's rake to her stern top. */
export const VASA_STERN_X = round(AP - STERN_RAKE * STERN_TOP_Z, 0.01);
/** Her hull over stem and stern (`loa`): the beakhead and bowsprit are
 *  forward of it (69 m sparred [WP]). */
export const VASA_HULL_LENGTH = round(VASA_STEM_X - VASA_STERN_X, 0.01);

const SHEER_FWD = (STEM_HEAD_Z - UPPER) / (VASA_STEM_X - SHEER_LOW_X) ** 2;
const SHEER_AFT = (STERN_TOP_Z - UPPER) / (VASA_STERN_X - SHEER_LOW_X) ** 2;

/** Her upper deck's edge at x: lowest a little aft of midships, rising to
 *  her stem head and more steeply to her high stern. */
export function vasaSheerZ(x: number): number {
  const d = x - SHEER_LOW_X;
  return UPPER + (d > 0 ? SHEER_FWD : SHEER_AFT) * d * d;
}

// ---------------------------------------------------------------------------
// Hull (R1, ours).

/** How far aft of her FP her forefoot meets the keel. */
const FOREFOOT = 2.0;
/** The stem's rake over her waterline (m forward per m up). */
const STEM_RAKE = (VASA_STEM_X - FP) / (STEM_HEAD_Z - DRAUGHT);

/** The forward end of her hull at height z (the stem). */
function stemX(z: number): number {
  if (z >= DRAUGHT) return FP + STEM_RAKE * (z - DRAUGHT);
  const u = Math.max(0, z) / DRAUGHT;
  return FP - FOREFOOT * (1 - u) ** 2 + STEM_RAKE * (z - DRAUGHT) * u;
}

/** The after end of her hull at height z (the raked sternpost and the
 *  square stern over it). */
function sternX(z: number): number {
  return AP - STERN_RAKE * Math.max(0, z);
}

/** The parallel body (short: a warship's lines). */
const MID_A = -5;
const MID_F = 3;
/** The bottom's shape: the share of her half-beam at u = z / LOWER_GUN is
 *  (1 − (1 − u)^K)^(1/K) (K = 1: a straight V; 2: a round bilge). */
export const VASA_BILGE_K = 1.55;
/** Her tumblehome: 4.8 m half-breadth at her upper deck (9.6 m across). */
const TUMBLE = (HB - 4.8) / HB;

/** The section's share of her half-beam at height z. */
function sectionShare(z: number): number {
  if (z <= 0) return 0;
  if (z <= LOWER_GUN) {
    const u = z / LOWER_GUN;
    return Math.pow(1 - Math.pow(1 - u, VASA_BILGE_K), 1 / VASA_BILGE_K);
  }
  const u = (z - LOWER_GUN) / (UPPER - LOWER_GUN);
  return 1 - TUMBLE * Math.pow(u, 1.6);
}

/** Her ends' fineness: the plan's share at x, z (finer low down). */
export const VASA_END_POWER = { fwd: 0.75, fwdLow: 0.9, aft: 0.7, aftLow: 1.3 };

function lengthShare(x: number, z: number): number {
  const low = 1 - Math.min(1, Math.max(0, z) / DRAUGHT);
  const p = VASA_END_POWER;
  if (x > MID_F) {
    const e = stemX(z);
    if (x >= e) return 0;
    const u = (x - MID_F) / (e - MID_F);
    return Math.pow(Math.max(0, 1 - u * u), p.fwd + p.fwdLow * low);
  }
  if (x < MID_A) {
    const e = sternX(z);
    if (x <= e) return 0;
    const u = (MID_A - x) / (MID_A - e);
    return Math.pow(Math.max(0, 1 - u * u), p.aft + p.aftLow * low);
  }
  return 1;
}

/** Her hull's half-breadth at x, z (0 outside it). */
export function vasaHB(x: number, z: number): number {
  return HB * sectionShare(z) * lengthShare(x, z);
}

/** The bottom of her section at x: the keel, the sternpost's rake aft of
 *  her after perpendicular, the stem forward of her forefoot. */
function bottomZ(x: number): number {
  const solve = (f: (z: number) => boolean, lo: number, hi: number) => {
    for (let k = 0; k < 40; k += 1) {
      const m = (lo + hi) / 2;
      if (f(m)) lo = m;
      else hi = m;
    }
    return hi;
  };
  if (x < AP) return solve((z) => sternX(z) > x, 0, STERN_TOP_Z);
  if (x <= stemX(0)) return 0;
  return solve((z) => stemX(z) < x, 0, STEM_HEAD_Z);
}

/** Offsets' heights (normalised from the section's bottom to its deck). */
const LEVELS = [
  0, 0.03, 0.08, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.93, 1,
];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const out: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = round(
      VASA_STERN_X + ((VASA_STEM_X - VASA_STERN_X) * i) / (STATION_COUNT - 1),
      0.001
    );
    const top = vasaSheerZ(x);
    const end = i === 0 || i === STATION_COUNT - 1;
    const zb = end ? top - 0.3 : Math.min(bottomZ(x), top - 0.3);
    const offsets: [number, number][] = LEVELS.map((s) => {
      const z = zb + (top - zb) * s;
      return [round(z, 0.001), round(end ? 0 : vasaHB(x, z), 0.001)];
    });
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Her space (R5): one, from stern to stem, cut at her lower gun deck.

/** Her one space's id. */
export const VASA_HOLD = "hold";
/** Her hull's volume to her upper deck (m³, from her stations: recomputed
 *  by her test). */
export const VASA_HULL_M3 = 3488;
/** What the sea cannot fill in her (m³, header): her hull's oak, her
 *  stone, her guns, her stores. */
export const VASA_SOLID_M3 = { timber: 716, stone: 46, guns: 9, stores: 40 };
const SOLID_M3 =
  VASA_SOLID_M3.timber +
  VASA_SOLID_M3.stone +
  VASA_SOLID_M3.guns +
  VASA_SOLID_M3.stores;
/** Her space's share the sea can fill (header). */
export const VASA_PERMEABILITY = round(1 - SOLID_M3 / VASA_HULL_M3, 0.001);
/** Open area down from her gun decks into her hold (m² per metre of her
 *  length; ours, header). */
export const VASA_HATCH_M2_PER_M = 0.1;

const COMPARTMENTS: Compartment[] = [
  {
    id: VASA_HOLD,
    label: "Her hold and gun decks",
    kind: "hold",
    fromX: VASA_STERN_X,
    toX: VASA_STEM_X,
    aftBulkheadTopZ: vasaSheerZ(VASA_STERN_X),
    fwdBulkheadTopZ: vasaSheerZ(VASA_STEM_X),
    permeability: VASA_PERMEABILITY,
    tweenDeck: {
      z: LOWER_GUN,
      // Open from side to side: one room over the deck.
      wallsY: [],
      downM2PerM: VASA_HATCH_M2_PER_M,
      doorM2PerM: 0,
    },
  },
];

// ---------------------------------------------------------------------------
// Her castles (R1, ours from the museum and her model): the forecastle
// over her bow; the quarterdeck from her mainmast aft; the poop over it;
// and the top of her carved stern, the galleries and taffrail to about
// 19 m. Flat-topped boxes (the sim's), each narrowing with her tumblehome.

export const VASA_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "forecastle",
    fromX: 17,
    toX: round(VASA_STEM_X - 0.5, 0.01),
    topZ: 13.2,
  },
  { id: "quarterdeck", fromX: VASA_STERN_X, toX: -12, topZ: 14.2 },
  {
    id: "poop",
    fromX: VASA_STERN_X,
    toX: -19,
    baseZ: 14.2,
    topZ: 16.4,
    halfBreadthM: 3.9,
  },
  {
    id: "stern",
    fromX: VASA_STERN_X,
    toX: round(VASA_STERN_X + 3, 0.01),
    baseZ: 16.4,
    topZ: 19.0,
    halfBreadthM: 3.2,
  },
];

// ---------------------------------------------------------------------------
// Her gunports (R4).

/** Her waterline at rest (m over the keel; her draught). */
const WATERLINE_Z = DRAUGHT;
/** The lower ports' sills over her waterline (ours, 1.0–1.4 m). */
export const VASA_LOWER_SILL_M = 1.2;
/** The upper ports' sills over her waterline (ours). */
export const VASA_UPPER_SILL_M = 3.4;
/** A gunport, 0.6 m square (ours). */
export const VASA_PORT_M = 0.6;
/** Ports a side on each gun deck (ours: 48 24-pounders on two decks [WP]). */
export const VASA_PORTS_A_SIDE = 12;
/** Her ports' run along her side amidships (ours, 34 m). */
const PORTS_FROM_X = -17;
const PORTS_TO_X = 17;
const PORT_M2_PER_M =
  (VASA_PORTS_A_SIDE * VASA_PORT_M * VASA_PORT_M) / (PORTS_TO_X - PORTS_FROM_X);

function gunports(sillM: number): PortholeRow[] {
  return (["port", "starboard"] as const).map((side) => ({
    z: round(WATERLINE_Z + sillM + VASA_PORT_M / 2, 0.001),
    fromX: PORTS_FROM_X,
    toX: PORTS_TO_X,
    side,
    openM2PerM: round(PORT_M2_PER_M, 1e-4),
    followsSheer: true,
    heightM: VASA_PORT_M,
  }));
}

export const VASA_GUNPORTS: readonly PortholeRow[] = [
  ...gunports(VASA_LOWER_SILL_M),
  ...gunports(VASA_UPPER_SILL_M),
];

// ---------------------------------------------------------------------------
// Her mass (R2).

/** Her estimate's items (header): [t, m over the keel]. */
export const VASA_MASS_ESTIMATE: readonly (readonly [
  what: string,
  massT: number,
  z: number,
])[] = [
  ["hull timber under her upper deck", 680, 4.2],
  ["castles, upper works and carvings", 120, 12.0],
  ["lower gun deck's guns", 40, 6.0],
  ["upper gun deck's guns", 30, 8.2],
  ["light guns", 5, 10.2],
  ["masts, yards, rigging and sails", 90, 15.0],
  ["ballast stone", 120, 1.2],
  ["stores, water, powder, shot and people", 125, 3.2],
];
/** The estimate's KG (m). */
export const VASA_KG_ESTIMATE =
  VASA_MASS_ESTIMATE.reduce((s, [, m, z]) => s + m * z, 0) /
  VASA_MASS_ESTIMATE.reduce((s, [, m]) => s + m, 0);
/** Her upright GM (ours, 0.2–0.45 m). */
export const VASA_GM = 0.3;
/** Her KM at 1,210 t (m, from her hull: recomputed by her test). */
export const VASA_KM = 5.861;
/** Her KG (m): KM less her GM. */
export const VASA_KG = round(VASA_KM - VASA_GM, 0.001);
/** Her centre of gravity along her (ours: over her centre of buoyancy, so
 *  she floats level). */
const LCG = -0.63;
/** The draught her hull floats at with 1,210 t (m, her test). */
export const VASA_DRAUGHT_FLOATS = 4.79;
/** The 30 men's heel at rest (deg; the sim gives 1.51°: her test). */
export const VASA_THIRTY_MEN_DEG = 1.5;

/** Her What if's extra ballast (R7, ours): 150 t of stone low in her hold,
 *  58 m³ of it at 2.6 t/m³. */
export const VASA_EXTRA_BALLAST = {
  massT: 150,
  z: 1.5,
  volumeM3: round(150 / 2.6, 0.1),
} as const;

// ---------------------------------------------------------------------------
// The wind (R3, physics with stated inputs).

/** Her four set sails (ours, 500–700 m²: 1,275 m² for all ten [WP]) and
 *  their centre over her waterline (ours, about 20 m). */
export const VASA_SAILS = { areaM2: 600, heightM: 20 } as const;
/** Her hull and castles' side over the water (ours, about 380 m²) and its
 *  centre over her waterline (ours, about 4 m). */
export const VASA_TOPSIDES = { areaM2: 380, heightM: 4 } as const;
/** Each lever is from the middle of her side under water (half her
 *  draught under her waterline). */
const UNDER = DRAUGHT / 2;
const WIND_AREA = VASA_SAILS.areaM2 + VASA_TOPSIDES.areaM2;
const WIND_LEVER =
  (VASA_SAILS.areaM2 * (VASA_SAILS.heightM + UNDER) +
    VASA_TOPSIDES.areaM2 * (VASA_TOPSIDES.heightM + UNDER)) /
  WIND_AREA;

/**
 * Her story's times (R6), shown seconds after the first event. The first
 * event (t = 0) is 3:44:30 PM (ours): a letter of the time says she set
 * sail "between 15:00 and 16:00" [VM-FAQ] ("after vespers" [CMU]); ours
 * 3:30 PM, the window's middle. She had come about 1,000 m at about
 * 2 knots (her `headway`) when the first gust came at 3:45 PM (ours);
 * she sinks at about 3:48 PM, about 18 minutes from setting sail
 * ("about 20 minutes" [VM-FAQ]); the
 * second came about a minute later (ours). A minute's run-in under sail
 * plays before (`preRollS`).
 */
export const VASA_TIMES = {
  /** The first gust begins to rise (3:45:00 PM). */
  gust1: 30,
  /** The second (3:46:00 PM). */
  gust2: 90,
  /** On her way to Älvsnabben (a run she survives): ten minutes after the
   *  second gust. */
  shelter: 90 + 600,
} as const;
/** Her clock at the first event: 3:44:30 PM. */
export const VASA_CLOCK_START_S = 15 * 3600 + 44 * 60 + 30;

/** Each gust's rise, hold and fall (ours: about half a minute in all,
 *  about 20 s near its full strength). */
const GUST_SHAPE = { riseS: 6, holdS: 14, fallS: 8 } as const;
/** The breeze and the gusts (knots; ours, R3): a light breeze of about
 *  4 m/s (3–5), the first gust about 6 m/s, the second about 8 m/s
 *  (5–10 m/s: "a wind stronger than a breeze" [WP]). */
export const VASA_BREEZE_MS = 4;
export const VASA_GUST_MS = [6, 8] as const;
const KN = 3600 / 1852;

export const VASA_GUSTS: readonly Gust[] = [
  {
    t: VASA_TIMES.gust1,
    ...GUST_SHAPE,
    kn: round(VASA_GUST_MS[0] * KN, 0.01),
  },
  {
    t: VASA_TIMES.gust2,
    ...GUST_SHAPE,
    kn: round(VASA_GUST_MS[1] * KN, 0.01),
  },
];

/**
 * The wind on her (R3): from the south-south-west [CMU], on her starboard
 * side (she heeled to port [WGBH]); ours, on her starboard beam (the angle
 * to her course is not recorded: the beam takes all of it, within the sail
 * area's range). Her four sails and her hull and castles together (areas
 * and centres above), drag coefficient 1.2 (ours, 1.0–1.4); the moment
 * falls as cos² of her heel (`heelPower` 2: a heeled sail shows less area
 * and its lever drops, as the US Navy's wind-heel lever).
 */
export const VASA_WIND = {
  fromDeg: -90,
  kn: round(VASA_BREEZE_MS * KN, 0.01),
  areaM2: WIND_AREA,
  leverM: round(WIND_LEVER, 0.01),
  cd: 1.2,
  gusts: VASA_GUSTS,
  heelPower: 2,
  sails: {
    areaM2: VASA_SAILS.areaM2,
    leverM: VASA_SAILS.heightM + UNDER,
  },
};

// ---------------------------------------------------------------------------
// Paints (R8): the model's colours (`components/shipwreck/model/
// vasaRecipe.ts`, `VASA_LOOKS`; README, "The Vasa").

export const VASA_COLOURS = {
  oak: 0x6a4a30,
  red: 0x9a2a22,
  gold: 0xc9a03a,
  blue: 0x2f4f8a,
  darkOak: 0x2c2118,
  darkerOak: 0x241b14,
} as const;

export const VASA_LIVERIES: readonly Livery[] = [
  {
    id: "colours-1628",
    label: "Her colours, 1628",
    year: 1628,
    default: true,
    sources: [
      "The Vasa Museum's 1:10 model of her as she was in 1628 and its painted stern: oiled oak, red-painted bulwarks, castles, beakhead and gunport lids' insides (a carved lion's face on each), the carvings painted and gilded in red, blue, green and gold",
      'Wikipedia, "Vasa (ship)": over 500 sculptures, painted in bright colours',
    ],
    swatches: [VASA_COLOURS.oak, VASA_COLOURS.red],
    look: {
      hull: VASA_COLOURS.oak,
      funnel: VASA_COLOURS.red,
      top: VASA_COLOURS.gold,
      band: VASA_COLOURS.red,
    },
  },
  {
    id: "museum-today",
    label: "In the museum today",
    year: 1990,
    sources: [
      "Photographs of her in the Vasa Museum, Stockholm: her oak nearly black-brown after 333 years in the Baltic and its conservation, her carvings the same dark wood (their paint long gone)",
    ],
    swatches: [VASA_COLOURS.darkOak, VASA_COLOURS.darkerOak],
    look: {
      hull: VASA_COLOURS.darkOak,
      funnel: VASA_COLOURS.darkOak,
      top: VASA_COLOURS.darkerOak,
    },
  },
  ...sailFun(),
];

// ---------------------------------------------------------------------------

export const vasa: ShipSpec = {
  id: "vasa",
  name: "Vasa",
  year: 1628,
  lbp: LBP,
  loa: VASA_HULL_LENGTH,
  beam: BEAM,
  depth: UPPER,
  draught: DRAUGHT,
  displacementT: VASA_DISPLACEMENT_T,
  // Under sail (ours, about 6 knots: ram mode).
  serviceSpeedKn: 6,
  kg: VASA_KG,
  lcg: LCG,
  tcg: 0,
  ballast: {
    massT: VASA_EXTRA_BALLAST.massT,
    z: VASA_EXTRA_BALLAST.z,
    compartmentId: VASA_HOLD,
    permeability: round(
      VASA_PERMEABILITY - VASA_EXTRA_BALLAST.volumeM3 / VASA_HULL_M3,
      0.001
    ),
  },
  stations: STATIONS,
  sheerZ: vasaSheerZ,
  sheerRefDeck: "Upper",
  superstructure: VASA_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  // Nothing opens her hull: the wind heels her, the sea comes in by her
  // open gunports.
  realNight: [],
  // A wooden hull's girder (ours, generous: she was raised whole [WP]).
  girder: { hogMaxNm: 5e8, sagMaxNm: 5e8 },
  scripted: [],
  // A sailing ship: no funnels.
  funnels: [],
  // Her three masts in her pictures: fore, main and mizzen trucks (ours,
  // as her model's rig in vasaRecipe.ts; R1's 52.5 m main truck).
  sailMasts: [
    { x: 18.5, topZ: 46.5 },
    { x: -1, topZ: 52.5 },
    { x: -15.5, topZ: 35 },
  ],
  decks: VASA_DECKS,
  portholes: VASA_GUNPORTS,
  waterDensity: VASA_WATER_DENSITY,
  // She sank in 32 m, 120 m from shore [WP].
  seaDepthM: 32,
  clockStartS: VASA_CLOCK_START_S,
  cause: "gust",
  // A minute's run-in under sail before the first event (R6).
  preRollS: 60,
  // About 2 knots under her four sails (ours, R6).
  headway: { startMs: 1.0 },
  heel: { wind: VASA_WIND },
  // A run she survives: on her way to the navy's anchorage (R6).
  shelter: { t: VASA_TIMES.shelter, name: "On her way to Älvsnabben" },
  // Her wreck sat upright [WP]: the 1.0 rest (no `wreck`) eases her
  // upright on the floor. Her bow ploughs in 1 m (ours, the Endurance's).
  bowPloughM: 1,
  liveries: VASA_LIVERIES,
};
