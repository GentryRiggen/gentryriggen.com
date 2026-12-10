import {
  crossoverBoatsOf,
  cruiseBoats,
  cruiseCompartments,
  cruiseStations,
  round,
  type CruiseBoat,
  type CruiseForm,
} from "./cruiseHull";
import { cruiseFun } from "./funPaints";
import { titanic } from "./titanic";
import type {
  Compartment,
  Livery,
  ScriptedEvent,
  ShipId,
  ShipSpec,
} from "./types";

/**
 * The Icon of the Seas: a real cruise ship, sailing today (delivered by
 * Meyer Turku in November 2023, in service from January 2024), one of the
 * largest ships in the world. She has never sunk, so she has no story of
 * her own (spec R1): she plays the other ships' wrecks (any ship in any
 * wreck), ram mode and Line them up. With no wreck chosen she plays the
 * Titanic's (`noWreck`); her own story fields below are placeholders (the
 * Titanic's sea and time, nothing opened) and are never played.
 *
 * Her particulars are sourced (spec "Her particulars"): LOA 364.75 m, beam
 * 48.47 m, draught 9.25 m [WP-IC, BM]; 248,663 GT [BM] (250,800 before
 * delivery [ST]); 20 decks, 22 knots [WP-I, BM, CD]; six LNG engines and
 * three 20 MW pods [BM, ST]. Her length between
 * perpendiculars (351.3 m) is a low-confidence spec sheet's [SS]; her
 * displacement, mass centre, form, subdivision and superstructure are ours
 * (R3, R4), at her size on the Poseidon's recipe. The sim README ("The Icon
 * of the Seas's data") has every source and assumption.
 *
 * [WP-I] https://en.wikipedia.org/wiki/Icon_of_the_Seas
 * [WP-IC] https://en.wikipedia.org/wiki/Icon-class_cruise_ship
 * [BM] https://www.bairdmaritime.com/passenger/cruise/vessel-review-icon-of-the-seas-royal-caribbeans-newest-lng-powered-ship-can-house-5600-guests
 * [ST] https://www.ship-technology.com/projects/icon-of-the-seas/
 * [CD] https://cruisedig.com/ships/icon-of-the-seas
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

/** Between perpendiculars ([SS], low confidence: the Oasis class is 330 m
 *  on 362 m overall, so hers sits where that ratio puts it). */
const LBP = 351.3;
/** Overall [WP-IC, BM]. */
const LOA = 364.75;
/** Beam at the waterline, her hull [WP-IC, BM]. */
const BEAM = 48.47;
const HALF = BEAM / 2;
/** Draught, even keel [WP-IC, BM]. */
const DRAUGHT = 9.25;

// ---------------------------------------------------------------------------
// Decks (her 20 [WP-I, CD]; heights ours): deck 1, the bulkhead deck, 15.5 m
// over the keel (R4); the decks above every 2.85 m (a cruise ship's deck
// height, as the Concordia's 2.8–3.0 m), deck 20 (her top) at 69.65 m. Her
// hull's steel side shell runs to deck 2 (`depth`); the superstructure's
// tiers stand on it.

export const DECK1_Z = 15.5;
const DECK_STEP_M = 2.85;
/** Height of deck n over the keel (n = 1 … 20). */
export function deckZ(n: number): number {
  return round(DECK1_Z + (n - 1) * DECK_STEP_M, 0.01);
}
/** The top of her hull's side shell: deck 2. */
export const HULL_TOP_Z = deckZ(2);
/** Her decks, top down: 20 to 1. */
export const ICON_DECKS: { name: string; z: number }[] = Array.from(
  { length: 20 },
  (_, i) => ({ name: String(20 - i), z: deckZ(20 - i) })
);

// ---------------------------------------------------------------------------
// Hull (ours). A cruise ship's form at her particulars, as the Poseidon's:
// a long parallel midbody, a flat bottom and a round bilge, a bulbous bow
// under a near-upright stem (her LOA is only 13.45 m over her LBP), a wide
// transom stern whose run lifts the bottom clear of the water aft of her
// pods. Her fullness is set so she displaces about 110,000 t at 9.25 m
// (block coefficient 0.68 on LBP, R3: 351.3 × 48.47 × 9.25 × 0.68 × 1.025).
// The form's functions are shared with the Wonder of the Seas (cruiseHull.ts).

/** Her transom (aft end) and stem top: LOA 364.75 m. */
export const STERN_X = -181;
export const STEM_X = round(STERN_X + LOA, 0.01);
/** Where the waterline ends forward (the stem at the waterline; the FP is
 *  at LBP / 2 = 175.65 m). */
const STEM_WL_X = 176;
/** The parallel midbody (ours). */
const MID_AFT_X = -30;
const MID_FWD_X = 20;
/** The run: the bottom rises from here aft to the transom's foot. */
const RUN_X = -118;
const TRANSOM_FOOT_Z = 10.3;
/** The forefoot: the bottom rises from here to the stem. */
const FOREFOOT_X = 170;
/** The bulb's nose. */
const BULB_X = STEM_WL_X + 4;
/** Deck 2's flare begins forward of here. */
const DECK_FLARE_X = 60;

/**
 * Her fullness (ours, tuned to about 110,000 t at 9.25 m with her centre
 * of buoyancy near midships): how much her waterline narrows aft, and the
 * sections' superellipse exponent amidships and how far it falls to each
 * end.
 */
const AFT_TAPER = 0.5;
const FULL_MID = 6;
const FULL_FWD = 4.6;
const FULL_AFT = 4.6;

const Z_LEVELS = [
  0,
  0.25,
  0.6,
  1.1,
  1.8,
  2.6,
  3.6,
  5,
  6.6,
  8,
  DRAUGHT,
  11.5,
  13.5,
  DECK1_Z,
  HULL_TOP_Z,
];

/** Her form, for `cruiseStations` (cruiseHull.ts). */
const FORM: CruiseForm = {
  sternX: STERN_X,
  stemX: STEM_X,
  stemWlX: STEM_WL_X,
  beam: BEAM,
  draught: DRAUGHT,
  deck1Z: DECK1_Z,
  hullTopZ: HULL_TOP_Z,
  midAftX: MID_AFT_X,
  midFwdX: MID_FWD_X,
  runX: RUN_X,
  transomFootZ: TRANSOM_FOOT_Z,
  forefootX: FOREFOOT_X,
  bulbX: BULB_X,
  deckFlareX: DECK_FLARE_X,
  aftTaper: AFT_TAPER,
  fullMid: FULL_MID,
  fullFwd: FULL_FWD,
  fullAft: FULL_AFT,
  zLevels: Z_LEVELS,
  stations: 61,
};
const STATIONS = cruiseStations(FORM);

/** The top of her hull (deck 2's edge): level, as a cruise ship's is. */
function iconSheerZ(): number {
  return HULL_TOP_Z;
}

// ---------------------------------------------------------------------------
// Watertight subdivision (ours, R4): 15 compartments. The after peak
// bulkhead 25 m forward of her transom, the collision bulkhead 5% of LBP
// aft of the forward perpendicular (SOLAS II-1 Reg. 12: 5–8%), and 13
// spaces between, evenly 24.2 m long (the Poseidon's 13.6 m at 265 m is
// 5.1% of her length; hers is 6.9%: fewer and longer, so her 25 rooms with
// the side tanks fit the What if's 25 spots (`SHIPWRECK_MAX_OPENED`) and,
// with her five boxes, the X-ray's 32 spaces). Every bulkhead up to deck 1
// (15.5 m). Her machinery amidships aft (LNG-electric: six engines in three
// rooms [BM], three pods aft).

const AFT_PEAK_X = -156;
const COLLISION_X = round(LBP / 2 - 0.05 * LBP, 0.01);
const SPACES = 13;
const BULKHEADS: number[] = Array.from({ length: SPACES + 1 }, (_, k) =>
  round(AFT_PEAK_X + ((COLLISION_X - AFT_PEAK_X) * k) / SPACES, 0.01)
);
const WTC_LABEL: Record<number, [string, Compartment["kind"]]> = {
  1: ["Steering and pod motors", "stern"],
  2: ["Stern thrusters", "shaft"],
  3: ["Switchboard room", "engine"],
  4: ["Back engine room", "engine"],
  5: ["Middle engine room", "engine"],
  6: ["Front engine room", "engine"],
  7: ["Gas fuel tanks", "hold"],
  14: ["Bow thrusters", "hold"],
  15: ["Front peak", "peak"],
};

/**
 * Her side tanks and voids (ours, R4, as the Poseidon's): a longitudinal
 * bulkhead WING_M in from each side from WTC 3 to WTC 13 (fuel, ballast
 * and fresh water, voids), in five tanks a side, each from one transverse
 * bulkhead to another (`WING_GROUPS`, by WTC number): each its own
 * watertight space with no way in but its stated leak.
 */
const WING_M = 6;
const WING_GROUPS: readonly (readonly [number, number])[] = [
  [3, 4],
  [5, 6],
  [7, 8],
  [9, 10],
  [11, 13],
];
const WING_PERMEABILITY = 0.95;

const COMPARTMENTS = cruiseCompartments({
  sternX: STERN_X,
  stemX: STEM_X,
  bulkheads: BULKHEADS,
  labels: WTC_LABEL,
  wingY: round(HALF - WING_M, 0.01),
  wingGroups: WING_GROUPS,
  wingPermeability: WING_PERMEABILITY,
  deck1Z: DECK1_Z,
  hullTopZ: HULL_TOP_Z,
});
const comp = (id: string): Compartment => {
  const c = COMPARTMENTS.find((k) => k.id === id);
  if (!c) throw new Error(`The Icon has no compartment ${id}`);
  return c;
};

// ---------------------------------------------------------------------------
// The superstructure (ours, R4): five named spaces the sea can get into,
// each tier one box (the sim does not split her Central Park). `lower`
// holds decks 2–7 (the Royal Promenade, the theatres, the boat deck on
// deck 5), `upper` decks 8–15 (cabins with balconies, the bridge forward on
// deck 12 under the AquaDome), `top` the pool deck's houses on decks
// 16–17. Her upper works overhang her hull: 48.47 m at the waterline, about
// 65 m over her balconies [CM] (`ICON_OVERHANG_M` a side, from deck 8 up).
// Forward, on the bridge block, the AquaDome: a glass dome about 50 m wide
// [CH], from deck 13 (drawn lower than her 25 m, a wide, low teardrop as
// in her photographs); its box holds the part over deck 16 (the part under it is inside `upper`, a volume equivalent;
// the model draws the dome). Aft on top, forward of the stern's two
// balcony towers, the water park and Thrill Island (slides, pools and
// their towers, decks 16–18, its top at deck 19).
//
// [CM] https://www.cruisemapper.com/ships/Icon-Of-The-Seas-2110 (beam 65 m)
// [CH] https://www.cruisehive.com/icon-of-the-seas-aquadome/142244 (the
//      AquaDome: 82 ft tall, 164 ft wide, 363 t, decks 13–20)

/** How far her upper works stand outboard of her hull a side [CM]. */
export const ICON_OVERHANG_M = 8.25;
/** Her widest, over her balconies: 48.47 + 2 × 8.25 = 64.97 m [CM]. */
export const ICON_MAX_BEAM = round(BEAM + 2 * ICON_OVERHANG_M, 0.01);

const LOWER_TOP = deckZ(8);
const UPPER_TOP = deckZ(16);
const TOP_TOP = deckZ(18);
/**
 * The AquaDome (ours, its size [CH]): x from, to, its half-breadth, and
 * the part of it over deck 16 (its floor is deck 13, on the bridge block;
 * the part under deck 16 is in `upper`) to 1 m over deck 18 (its crown,
 * about deck 18, a little higher: the model draws it).
 */
export const AQUADOME = {
  fromX: 71,
  toX: 119,
  halfBreadthM: 27,
  overhangM: ICON_OVERHANG_M,
  baseZ: deckZ(16),
  topZ: round(deckZ(18) + 1, 0.01),
};
/** The water park and Thrill Island (ours): on top, forward of the stern's
 *  two balcony towers, decks 16–18. */
export const WATER_PARK = {
  fromX: -150,
  toX: -106,
  halfBreadthM: 27,
  overhangM: ICON_OVERHANG_M,
  baseZ: deckZ(16),
  topZ: deckZ(19),
};
/** Her two funnels (ours, side by side [photographs]): their middle, on
 *  deck 18 forward of the water park. The sim keeps one (they never fall);
 *  the model draws the pair either side of it. */
const FUNNEL_X = -92;

export const ICON_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  { id: "lower", fromX: STERN_X + 1, toX: 168, topZ: LOWER_TOP },
  {
    id: "upper",
    fromX: STERN_X + 4,
    toX: 128,
    baseZ: LOWER_TOP,
    topZ: UPPER_TOP,
    overhangM: ICON_OVERHANG_M,
  },
  {
    id: "top",
    fromX: WATER_PARK.toX,
    toX: AQUADOME.fromX,
    baseZ: UPPER_TOP,
    topZ: TOP_TOP,
    halfBreadthM: 26,
    overhangM: ICON_OVERHANG_M,
  },
  { id: "aquadome", ...AQUADOME },
  { id: "waterpark", ...WATER_PARK },
];
const box = (id: string): ShipSpec["superstructure"][number] => {
  const b = ICON_SUPERSTRUCTURE.find((s) => s.id === id);
  if (!b) throw new Error(`The Icon has no box ${id}`);
  return b;
};

// ---------------------------------------------------------------------------
// Boats (ours, the spec's figure): 36 lifeboats, 18 a side, on deck 5
// (the boat deck under the promenade's overhang), from x −128 to +96
// (aft of the bow's long foredeck and its terraces).
// Her own story lowers none (she has none); in another ship's story they go
// down in pairs, a starboard and a port one together, aft to forward
// (`crossoverBoats`, spread over the story's own lowering time).

export type IconBoat = CruiseBoat;

const BOATS_A_SIDE = 18;
export const ICON_BOATS: readonly IconBoat[] = cruiseBoats(
  BOATS_A_SIDE,
  -128,
  96
);
/** The boat deck. */
export const ICON_BOAT_DECK_Z = deckZ(5);

/** Her lifeboats in another ship's story: in pairs, 2 minutes apart. */
const CROSSOVER_BOATS: readonly ScriptedEvent[] = crossoverBoatsOf(
  ICON_BOATS,
  BOATS_A_SIDE
);

/** Her funnel's paint (ours, R11): white under a navy top, no logo. */
export const ICON_FUNNEL_PAINT = { funnel: 0xf7f8fa, top: 0x14284b };
const FUNNEL_PAINT = ICON_FUNNEL_PAINT;

/** Her own paint (ours, R11), then the cruise fun paints. */
export const ICON_LIVERIES: readonly Livery[] = [
  {
    id: "icon",
    label: "Her own colours",
    year: 2024,
    default: true,
    sources: [
      "Wikimedia Commons photographs of the Icon of the Seas, 2023–2024: a white hull and superstructure, a navy blue boot top rising into a blue wave sweep at the bow, a white funnel casing with a navy top",
      "No company marks: her name only (spec R11)",
    ],
    swatches: [0xf7f8fa, 0x1d4f91],
    funnelPaint: FUNNEL_PAINT,
    look: { hull: 0xf7f8fa, funnel: 0xf7f8fa, top: 0x14284b, band: 0x1d4f91 },
  },
  ...cruiseFun(),
];

/**
 * Her stated slow air leaks per space (m², as the Poseidon's: R8 there,
 * 0.001–0.05): her hull's ducts and door seals, her engine rooms', her
 * superstructure's.
 */
export const LEAK = { hull: 0.01, engine: 0.004, box: 0.03 };

/**
 * The Icon class (Royal Caribbean's, built by Meyer Turku): the Icon of
 * the Seas (2024), the Star of the Seas and the Legend of the Seas (2026,
 * `legend.ts`). Sisters in steel: one hull, one set of decks, rooms,
 * boxes, boats, mass and speed (this file); only their names, years and
 * paint differ. Everything that is about her shape (her model, camera,
 * X-ray, places) asks `isIconClass`, never `=== "icon"`.
 */
export const ICON_CLASS = [
  "icon",
  "legend",
] as const satisfies readonly ShipId[];
export type IconClassId = (typeof ICON_CLASS)[number];

/** Whether ship `id` is one of the Icon class (the Icon's shape). */
export function isIconClass(id: string | null | undefined): id is IconClassId {
  return (ICON_CLASS as readonly unknown[]).includes(id);
}

/** What one Icon-class ship has of her own: everything else is the class's. */
export interface IconClassShip {
  id: IconClassId;
  name: string;
  /** Her first year in service. */
  year: number;
  liveries: readonly Livery[];
  /** The story she plays with no wreck chosen (she has none of her own). */
  noWreck: NonNullable<ShipSpec["noWreck"]>;
}

/** An Icon-class ship: the class's steel, her own name, year and paint. */
export function iconClassShip(own: IconClassShip): ShipSpec {
  return {
    id: own.id,
    name: own.name,
    year: own.year,
    lbp: LBP,
    loa: LOA,
    beam: BEAM,
    depth: HULL_TOP_Z,
    draught: DRAUGHT,
    // 351.3 × 48.47 × 9.25 × 0.68 × 1.025 = 109,800 t (R3, ours: no source
    // publishes it).
    displacementT: 110000,
    // Her service speed, 22 knots [WP-I, BM, CD]: what she rams at.
    serviceSpeedKn: 22,
    // For an intact GM of 2.5 m (ours, R3: cruise ships 1.5–3 m; her KM is
    // 23.7 m), over her centre of buoyancy.
    kg: 21.2,
    lcg: -4.3,
    stations: STATIONS,
    sheerZ: iconSheerZ,
    superstructure: ICON_SUPERSTRUCTURE,
    // Her decks are flat; sheer is measured from deck 2, the top of her hull.
    sheerRefDeck: "2",
    compartments: COMPARTMENTS,
    // R1: no wreck of her own. Nothing opened, nothing scripted; the
    // Titanic's sea and time as placeholders (never played: `specFor` sends
    // her to her default story, `noWreck`).
    realNight: [],
    noWreck: own.noWreck,
    // IACS UR S11 for her size (L 351.3 m, B 48.47 m, Cb 0.68, C = 10.75):
    // wave moments 8.3 GN·m hogging and 9.8 GN·m sagging, still water about
    // the same; their sum times the Poseidon's ultimate factor of 3.2.
    girder: { hogMaxNm: 53.2e9, sagMaxNm: 62.5e9 },
    scripted: [],
    crossoverBoats: CROSSOVER_BOATS,
    funnels: [
      {
        x: FUNNEL_X,
        baseZ: TOP_TOP,
        topZ: round(deckZ(20) + 8, 0.01),
        dummy: false,
        falls: false,
      },
    ],
    decks: ICON_DECKS,
    seaDepthM: titanic.seaDepthM,
    clockStartS: titanic.clockStartS,
    cause: "iceberg",
    trappedAir: {
      leakM2: {
        peak: LEAK.hull,
        hold: LEAK.hull,
        engine: LEAK.engine,
        shaft: LEAK.hull,
        stern: LEAK.hull,
        box: LEAK.box,
      },
    },
    blackout: {
      compartmentId: "wtc5",
      depthM: 2.0,
      emergencyLight: 0.25,
      listDeg: 60,
    },
    funnelPaint: FUNNEL_PAINT,
    liveries: own.liveries,
  };
}

export const icon: ShipSpec = iconClassShip({
  id: "icon",
  name: "Icon of the Seas",
  // In service January 2024 [WP-I].
  year: 2024,
  liveries: ICON_LIVERIES,
  noWreck: { story: "titanic" },
});

/** For the data tests and the model. */
export const ICON_BULKHEADS = BULKHEADS;
export { box as iconBox, comp as iconComp };
