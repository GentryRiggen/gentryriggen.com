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
import type { Compartment, Livery, ScriptedEvent, ShipSpec } from "./types";

/**
 * The Wonder of the Seas: a real cruise ship, sailing today, the fifth of
 * Royal Caribbean's Oasis class (built by Chantiers de l'Atlantique,
 * Saint-Nazaire; maiden voyage 4 March 2022 [WP-W]), one of the largest
 * ships in the world. She has never sunk, so she has no story of her own
 * (spec `2026-12-09-shipwreck-legend-wonder-design.md`, R2): with no wreck
 * chosen she plays the Titanic's (`noWreck`); her own story fields below
 * are placeholders (the Titanic's sea and time, nothing opened) and are
 * never played.
 *
 * Her particulars (spec "Wonder of the Seas"): LOA 362.12 m (362.1 m
 * [BM-W]; 362.04 m in [WP-W]'s infobox); beam 47.42 m at the waterline,
 * 64 m over her balconies [WP-W, BM-W]; draught 9.32 m (the class's
 * 9.322 m [WP-OS]; 9.3 m [WP-W, BM-W]); 236,857 GT [BM-W]; 18 decks
 * [WP-W, BM-W]; 22 knots [WP-W, BM-W]; three 20 MW Azipods and four bow
 * thrusters [WP-W]. The class's figures [WP-OS]: depth 22.55 m, 72 m from
 * the waterline to her top, 18 lifeboats of 370 each, displacement about
 * 100,000 t (an estimate). Her length between perpendiculars (330 m) is
 * the class's waterline length (spec R5). Her form, mass centre,
 * subdivision and superstructure are ours (R5, R6), on the Icon's recipe
 * (`cruiseHull.ts`) at her size. The sim README ("The Wonder of the
 * Seas's data") has every source and assumption.
 *
 * [WP-W] https://en.wikipedia.org/wiki/Wonder_of_the_Seas
 * [BM-W] https://www.bairdmaritime.com/passenger/cruise/vessel-review-wonder-of-the-seas-royal-caribbeans-largest-ship-boasts-6800-guest-capacity
 * [WP-OS] https://en.wikipedia.org/wiki/Oasis_of_the_Seas
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

/** Between perpendiculars: the class's waterline length (spec R5). */
const LBP = 330;
/** Overall [BM-W]. */
const LOA = 362.12;
/** Beam at the waterline, her hull [WP-W]. */
const BEAM = 47.42;
const HALF = BEAM / 2;
/** Draught, even keel (the class's 9.322 m [WP-OS]). */
const DRAUGHT = 9.32;

// ---------------------------------------------------------------------------
// Decks (her 18 [WP-W, BM-W]; heights ours): her hull's steel side shell
// to 22.55 m, the class's depth [WP-OS], which we call deck 2; deck 1, the
// bulkhead deck, one deck under it; the decks above every 2.9 m (a cruise
// ship's deck height, as the Concordia's 2.8–3.0 m), deck 18 (her top) at
// 68.95 m: about the Icon's height less two decks. Her funnels' tops reach
// 72 m over her waterline [WP-OS].

const DECK_STEP_M = 2.9;
/** The top of her hull's side shell: deck 2, the class's depth [WP-OS]. */
export const WONDER_HULL_TOP_Z = 22.55;
export const WONDER_DECK1_Z = round(WONDER_HULL_TOP_Z - DECK_STEP_M, 0.01);
/** Height of deck n over the keel (n = 1 … 18). */
export function wonderDeckZ(n: number): number {
  return round(WONDER_DECK1_Z + (n - 1) * DECK_STEP_M, 0.01);
}
const DECK1_Z = WONDER_DECK1_Z;
const HULL_TOP_Z = WONDER_HULL_TOP_Z;
/** Her decks, top down: 18 to 1. */
export const WONDER_DECKS: { name: string; z: number }[] = Array.from(
  { length: 18 },
  (_, i) => ({ name: String(18 - i), z: wonderDeckZ(18 - i) })
);

// ---------------------------------------------------------------------------
// Hull (ours): the Icon's form (cruiseHull.ts) at her particulars. Her LOA
// is 32 m over her LBP: her transom 20 m abaft the after perpendicular
// (her pods' line: her wide stern runs on aft of it, under the
// AquaTheater) and her stem's top 11.1 m ahead of the forward one (her bulb
// 5 m ahead of it, her flared bow over it). Her fullness is set so she
// displaces about 100,000 t at 9.32 m (block coefficient 0.67 on LBP,
// R5: 330 × 47.42 × 9.32 × 0.67 × 1.025 = 100,159 t).

/** Her transom (aft end) and stem top: LOA 362.12 m. */
export const WONDER_STERN_X = -185;
export const WONDER_STEM_X = round(WONDER_STERN_X + LOA, 0.01);
const STERN_X = WONDER_STERN_X;
const STEM_X = WONDER_STEM_X;

export const WONDER_FORM: CruiseForm = {
  sternX: STERN_X,
  stemX: STEM_X,
  // The stem at the waterline, just ahead of the FP (LBP / 2 = 165 m).
  stemWlX: 166,
  beam: BEAM,
  draught: DRAUGHT,
  deck1Z: DECK1_Z,
  hullTopZ: HULL_TOP_Z,
  // The parallel midbody (ours, tuned for her displacement: README).
  midAftX: -20,
  midFwdX: 14,
  // The run lifts her bottom to 10.4 m at her transom, clear of the water.
  runX: -100,
  transomFootZ: 10.4,
  // The forefoot and the bulb's nose.
  forefootX: 160,
  bulbX: 170,
  deckFlareX: 60,
  // Her waterline narrows 70% to the transom (the Icon's 50%): her long
  // stern, her LCB near midships.
  aftTaper: 0.7,
  fullMid: 6,
  fullFwd: 4.6,
  fullAft: 4.6,
  zLevels: [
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
    16.5,
    DECK1_Z,
    HULL_TOP_Z,
  ],
  stations: 61,
};
const STATIONS = cruiseStations(WONDER_FORM);

/** The top of her hull (deck 2's edge): level, as a cruise ship's is. */
function wonderSheerZ(): number {
  return HULL_TOP_Z;
}

// ---------------------------------------------------------------------------
// Watertight subdivision (ours, R6, the Icon's recipe): 15 compartments.
// The after peak bulkhead 25 m forward of her transom, the collision
// bulkhead 5% of LBP aft of the forward perpendicular (SOLAS II-1 Reg. 12:
// 5–8%), and 13 spaces between, evenly 23.73 m long (7.2% of her length,
// as the Icon's 6.9%): her 25 rooms with the side tanks fit the What if's
// 25 spots (`SHIPWRECK_MAX_OPENED`) and, with her five boxes, the X-ray's
// 32 spaces. Every bulkhead up to deck 1 (19.65 m). Her machinery
// amidships aft (diesel-electric: six main engines [BM-W] in three rooms,
// three Azipods aft and four bow thrusters [WP-W]).

const AFT_PEAK_X = STERN_X + 25;
const COLLISION_X = round(LBP / 2 - 0.05 * LBP, 0.01);
const SPACES = 13;
const BULKHEADS: number[] = Array.from({ length: SPACES + 1 }, (_, k) =>
  round(AFT_PEAK_X + ((COLLISION_X - AFT_PEAK_X) * k) / SPACES, 0.01)
);
const WTC_LABEL: Record<number, [string, Compartment["kind"]]> = {
  1: ["Steering and pod motors", "stern"],
  2: ["Propulsion converters", "shaft"],
  3: ["Switchboard room", "engine"],
  4: ["Back engine room", "engine"],
  5: ["Middle engine room", "engine"],
  6: ["Front engine room", "engine"],
  7: ["Fuel tanks", "hold"],
  14: ["Bow thrusters", "hold"],
  15: ["Front peak", "peak"],
};

/** Side tanks (ours, as the Icon's): a longitudinal bulkhead 6 m in from
 *  each side from WTC 3 to WTC 13, in five tanks a side. */
const WING_M = 6;
const WING_GROUPS: readonly (readonly [number, number])[] = [
  [3, 4],
  [5, 6],
  [7, 8],
  [9, 10],
  [11, 13],
];

const COMPARTMENTS = cruiseCompartments({
  sternX: STERN_X,
  stemX: STEM_X,
  bulkheads: BULKHEADS,
  labels: WTC_LABEL,
  wingY: round(HALF - WING_M, 0.01),
  wingGroups: WING_GROUPS,
  wingPermeability: 0.95,
  deck1Z: DECK1_Z,
  hullTopZ: HULL_TOP_Z,
});
const comp = (id: string): Compartment => {
  const c = COMPARTMENTS.find((k) => k.id === id);
  if (!c) throw new Error(`The Wonder has no compartment ${id}`);
  return c;
};

// ---------------------------------------------------------------------------
// The superstructure (ours, R6): five named spaces the sea can get into,
// each tier one box. `lower` holds decks 2–7 (the theatres, the Royal
// Promenade on deck 5, the boats' recess, the Boardwalk on deck 7's top);
// `upper` decks 8–15, the two long balcony towers either side of Central
// Park and the Boardwalk, ONE box (the sim does not split her open middle:
// a volume equivalent; the model draws the slot); `top` the pool deck's
// houses on decks 16–17 under deck 18; `bridge`, the rounded block at the
// towers' front (decks 8–15, the bridge on deck 14, its wings out past her
// sides); `aquatheater`, her stern aft of x −155: the AquaTheater's bowl
// (its pool on deck 5, its seats rising to deck 7's top, open aft) and the
// mooring decks and rooms under it, decks 2–7 (one box, so `lower` and it
// do not overlap). From deck 8 up her upper works overhang her hull:
// 47.42 m at the waterline, 64 m over her balconies [WP-W, BM-W]
// (`WONDER_OVERHANG_M` a side).

/** How far her upper works stand outboard of her hull a side:
 *  (64 − 47.42) / 2 [WP-W, BM-W]. */
export const WONDER_OVERHANG_M = 8.29;
/** Her widest, over her balconies: 47.42 + 2 × 8.29 = 64 m. */
export const WONDER_MAX_BEAM = round(BEAM + 2 * WONDER_OVERHANG_M, 0.01);

const LOWER_TOP = wonderDeckZ(8);
const UPPER_TOP = wonderDeckZ(16);
const TOP_TOP = wonderDeckZ(18);

/** The AquaTheater (ours, placed by eye from photographs): her stern, a
 *  pool and two high-dive towers on deck 5 with seats rising to deck 7's
 *  top (the Boardwalk's floor), open aft, as the model draws them
 *  (`wonderLayout.ts`); its box holds the stern's decks 2–7. */
export const AQUATHEATER = {
  fromX: STERN_X + 1,
  toX: -155,
  poolDeck: "5",
} as const;
/** Central Park (ours, placed by eye): the open-air park on deck 8 in
 *  the slot between her two towers, forward of the Boardwalk, to the
 *  slot's forward wall (as the model draws it). */
export const CENTRAL_PARK = {
  fromX: -40,
  toX: 48,
  halfWidthM: 9,
  deck: "8",
} as const;
/** The Boardwalk (ours): the open slot's after part, on deck 7's top (as
 *  the model draws it: deck 7's game deck is its floor), from Central
 *  Park aft to the AquaTheater. */
export const BOARDWALK = {
  fromX: AQUATHEATER.toX,
  toX: CENTRAL_PARK.fromX,
  halfWidthM: 9,
  deck: "7",
} as const;
/** The Ultimate Abyss (ours): two slides from the top of her stern (deck
 *  16) down to the Boardwalk (deck 7's top): nine deck heights by our
 *  numbers, "ten stories" as Royal Caribbean counts it, so the words say
 *  "about ten decks". */
export const ULTIMATE_ABYSS = {
  x: -165,
  topDeck: "16",
  footDeck: "7",
} as const;
/**
 * Her two faceted glass roofs (ours, placed by eye from photographs of her,
 * 2022–2025 [WP-W]): a long, low one forward on deck 16, over the front of
 * her towers' block, and the AquaTheater's at her stern from deck 5, its
 * crown up between the towers. Each a drop in plan, `aft` and `fore` m
 * either side of `x`, `halfWidthM` across; `drumM` from its floor to the
 * shell's foot: an open band `liftM` tall (the AquaTheater's, its roof up
 * on posts so its pool, diving towers and seats show: seas spec R2) under a
 * band of windows; its shell rising `riseM` over it. Not sim spaces (the
 * forward one stands in `top`, the stern one over `aquatheater`): the
 * model draws them and the camera keeps out of them.
 */
export const WONDER_DOMES = {
  forward: {
    x: 80,
    aft: 32,
    fore: 32,
    halfWidthM: 24,
    floorDeck: "16",
    liftM: 0,
    drumM: 2.9,
    riseM: 6.5,
  },
  stern: {
    x: -168,
    aft: 11,
    fore: 18,
    halfWidthM: 15.5,
    floorDeck: "5",
    liftM: 5.8,
    drumM: 8,
    riseM: 9,
  },
} as const;
/** Her bridge: at the towers' front (ours: deck and place by eye). */
export const WONDER_BRIDGE = { x: 146, deck: "14" } as const;

/** The towers' front: the bridge block from here forward. */
const BRIDGE_FROM_X = 138;
const BRIDGE_TO_X = 152;

export const WONDER_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  { id: "lower", fromX: AQUATHEATER.toX, toX: 165, topZ: LOWER_TOP },
  {
    id: "upper",
    fromX: STERN_X + 3,
    toX: BRIDGE_FROM_X,
    baseZ: LOWER_TOP,
    topZ: UPPER_TOP,
    overhangM: WONDER_OVERHANG_M,
  },
  {
    id: "top",
    fromX: -140,
    toX: 112,
    baseZ: UPPER_TOP,
    topZ: TOP_TOP,
    halfBreadthM: 26,
    overhangM: WONDER_OVERHANG_M,
  },
  {
    id: "bridge",
    fromX: BRIDGE_FROM_X,
    toX: BRIDGE_TO_X,
    baseZ: LOWER_TOP,
    topZ: UPPER_TOP,
    overhangM: WONDER_OVERHANG_M,
  },
  {
    id: "aquatheater",
    fromX: AQUATHEATER.fromX,
    toX: AQUATHEATER.toX,
    topZ: LOWER_TOP,
  },
];
const box = (id: string): ShipSpec["superstructure"][number] => {
  const b = WONDER_SUPERSTRUCTURE.find((s) => s.id === id);
  if (!b) throw new Error(`The Wonder has no box ${id}`);
  return b;
};

/** Her two funnels (ours, from photographs): side by side, one on each
 *  tower, aft of midships, on deck 18; their tops 72 m over her waterline
 *  [WP-OS]. The sim keeps one (they never fall); the model draws the pair
 *  either side of it. */
const FUNNEL_X = -58;

// ---------------------------------------------------------------------------
// Boats: the class's 18 lifeboats of 370 each [WP-OS], 9 a side, in the
// recess on deck 5 (ours: x −110 to +90, amidships). Her own story lowers
// none (she has none); in another ship's story they go down in pairs, a
// starboard and a port one together, aft to forward (`crossoverBoats`).

export type WonderBoat = CruiseBoat;
const BOATS_A_SIDE = 9;
export const WONDER_BOATS: readonly WonderBoat[] = cruiseBoats(
  BOATS_A_SIDE,
  -110,
  90
);
/** The boat deck. */
export const WONDER_BOAT_DECK_Z = wonderDeckZ(5);
const CROSSOVER_BOATS: readonly ScriptedEvent[] = crossoverBoatsOf(
  WONDER_BOATS,
  BOATS_A_SIDE
);

/** Her funnels' paint (ours, from photographs): white under a navy top,
 *  no logo. */
export const WONDER_FUNNEL_PAINT = { funnel: 0xf7f8fa, top: 0x14284b };

/** Her own paint (ours), then the cruise fun paints. */
export const WONDER_LIVERIES: readonly Livery[] = [
  {
    id: "wonder",
    label: "Her own colours",
    year: 2022,
    default: true,
    sources: [
      "Photographs of the Wonder of the Seas, 2022–2026 [WP-W, BM-W]: a white hull and superstructure, a navy blue boot top, a blue wave sweeping up her side at the bow, white funnels with a navy top",
      "No company marks: her name only (spec R7)",
    ],
    swatches: [0xf7f8fa, 0x1d4f91],
    funnelPaint: WONDER_FUNNEL_PAINT,
    look: { hull: 0xf7f8fa, funnel: 0xf7f8fa, top: 0x14284b, band: 0x1d4f91 },
  },
  ...cruiseFun(),
];

/** Her stated slow air leaks per space (m², as the Icon's and the
 *  Poseidon's). */
const LEAK = { hull: 0.01, engine: 0.004, box: 0.03 };

export const wonder: ShipSpec = {
  id: "wonder",
  name: "Wonder of the Seas",
  // Maiden voyage 4 March 2022 [WP-W].
  year: 2022,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: HULL_TOP_Z,
  draught: DRAUGHT,
  // 330 × 47.42 × 9.32 × 0.67 × 1.025 = 100,159 t (R5), the class's
  // estimate of about 100,000 t [WP-OS]; her hull gives 100,184 t at
  // 9.32 m (block coefficient 0.670; wonderData.test.ts).
  displacementT: 100_200,
  // Her service speed, 22 knots [WP-W, BM-W]: what she rams at.
  serviceSpeedKn: 22,
  // For an intact GM of 2.52 m (ours, R5: cruise ships 1.5–3 m; her KM is
  // 22.12 m), over her centre of buoyancy (LCB −3.57 m).
  kg: 19.6,
  lcg: -3.6,
  stations: STATIONS,
  sheerZ: wonderSheerZ,
  superstructure: WONDER_SUPERSTRUCTURE,
  // Her decks are flat; sheer is measured from deck 2, the top of her hull.
  sheerRefDeck: "2",
  compartments: COMPARTMENTS,
  // R2: no wreck of her own. Nothing opened, nothing scripted; the
  // Titanic's sea and time as placeholders (never played: `specFor` sends
  // her to her default story, `noWreck`).
  realNight: [],
  noWreck: { story: "titanic" },
  // IACS UR S11 for her size (L 330 m, B 47.42 m, Cb 0.67, C = 10.75):
  // wave moments 7.07 GN·m hogging and 8.37 GN·m sagging, still water
  // about the same; their sum times the Poseidon's ultimate factor of 3.2.
  girder: { hogMaxNm: 45.2e9, sagMaxNm: 53.5e9 },
  scripted: [],
  crossoverBoats: CROSSOVER_BOATS,
  funnels: [
    {
      x: FUNNEL_X,
      baseZ: TOP_TOP,
      topZ: round(DRAUGHT + 72, 0.01),
      dummy: false,
      falls: false,
    },
  ],
  decks: WONDER_DECKS,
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
  funnelPaint: WONDER_FUNNEL_PAINT,
  liveries: WONDER_LIVERIES,
};

/** For the data tests, the places and the model. */
export const WONDER_BULKHEADS = BULKHEADS;
export { box as wonderBox, comp as wonderComp };
