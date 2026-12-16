import { motorYachtFun } from "./funPaints";
import type {
  BulkheadDoor,
  Compartment,
  HullStation,
  Livery,
  Opening,
  PortholeRow,
  ShipSpec,
} from "./types";

/**
 * The $1 Yacht: the motor yacht Winter Haven, sold for one dollar, lowered
 * by crane into Fantasy Lake (a flooded quarry at Rolesville, North
 * Carolina) for a MrBeast video in 2023, and sunk within minutes, stern
 * first, leaning a little to starboard. Everybody swam. She lies by buoy 9,
 * 35 ft (10.7 m) down, and divers visit her. Nobody's likeness, logo or
 * words are used anywhere in the game: the video is named as a plain fact.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-15-shipwreck-dollar-
 * yacht-design.md, has every link): the video's summary and captions [FT];
 * TIME [TIME]; a dive on her [SCB]; the lake's 2025 scuba map (buoy 9,
 * 35 ft) [MAP]; the lake's history [HIST]; pictures of her [PH].
 *
 * No source gives her builder, particulars or plans. Known from the
 * pictures [PH]: a white fibreglass motor yacht, one long row of big dark
 * windows low in each side, a flat deck over them, a raised saloon forward
 * with a flybridge on it, thin rails, an open after deck with a notched
 * platform at the stern, and how she sank: by the stern, to starboard.
 *
 * Rulings. Every number here is OURS unless it says otherwise:
 *
 * - Her hull (ours, scaled from the people and the boat beside her, and
 *   usual for such a boat): 17.0 m long, 4.6 m beam, 0.825 m draught, about
 *   22 t. A V bottom with a hard chine, a wide square transom, a raked
 *   stem; her flat deck 2.5 m over the keel aft and 2.9 m at the bow. Her
 *   platform at the stern is the model's, not hull.
 * - Her inside (ours): three rooms, the bow cabin, the long cabin behind
 *   the big windows, and the stern with her motors. Their bulkheads were
 *   never watertight in a pleasure boat: doors, pipes and wires go through
 *   them (`doors`, `kind: "leak"`, so they go with her everywhere).
 * - Where the water got in (ours; NO SOURCE SAYS): worn-out fittings low
 *   in her stern. `realNight` holds four leaks along her after third. Then
 *   her after deck's openings, and the big windows as they go under: old
 *   seals, and one pane open (it stands open in the pictures [PH]).
 * - How long she took (ours): the video is edited; the only record is that
 *   she sank "within the first few minutes" [TIME]. Her leaks' size is
 *   calibrated to put her under in three to four minutes (sim README).
 * - Her lean (ours): her gear stands a little to starboard (`tcg`), which
 *   tips her that way once the water in her takes her stiffness; nothing
 *   scripted.
 * - The hour (ours): a spring morning in 2023, 10:00 AM. The video came
 *   out on 10 June 2023; the day she was launched is not published.
 * - The lake is fresh (998 kg/m³) and flat calm; 10.7 m deep where she
 *   lies [MAP].
 * - She is far smaller than any other ship here, so the sim steps her
 *   more finely (`smallCraft`), in every story.
 *
 * Coordinates: x forward from midships (m), z over the keel amidships.
 */

const round = (v: number, step: number) => Math.round(v / step) * step;

// ---------------------------------------------------------------------------
// Particulars (ours).

export const WINTERHAVEN_LOA = 17;
const LBP = 16;
const BEAM = 4.6;
const HB = BEAM / 2;
const DRAUGHT = 0.825;
/** Her transom and her stem head. */
export const WINTERHAVEN_STERN_X = -8.5;
export const WINTERHAVEN_STEM_X = 8.5;
/** Where her stem leaves the keel, and meets the water. */
const FOREFOOT_X = 4.5;
/** Her flat deck's edge over the keel, aft and amidships. */
export const WINTERHAVEN_DECK_Z = 2.5;
const STEM_HEAD_Z = 2.9;
/** Where her deck starts to rise to the bow. */
const SHEER_FROM_X = 2;

/** Her deck edge's height at x: flat, rising a little over her bow. */
export function winterhavenSheerZ(x: number): number {
  if (x <= SHEER_FROM_X) return WINTERHAVEN_DECK_Z;
  const u = (x - SHEER_FROM_X) / (WINTERHAVEN_STEM_X - SHEER_FROM_X);
  return WINTERHAVEN_DECK_Z + (STEM_HEAD_Z - WINTERHAVEN_DECK_Z) * u * u;
}

// ---------------------------------------------------------------------------
// Hull.

/** Her chine's height, and its share of her half-beam. */
const CHINE_Z = 0.78;
const CHINE_SHARE = 0.84;
/** Her side is full from here up. */
const SIDE_Z = 1.4;
/** Her transom's share of her half-beam. */
const TRANSOM_SHARE = 0.94;

/** The section's share of her half-beam at height z over its own bottom. */
function sectionShare(z: number): number {
  if (z <= 0) return 0.05;
  if (z <= CHINE_Z)
    return 0.05 + (CHINE_SHARE - 0.05) * Math.pow(z / CHINE_Z, 1.1);
  if (z < SIDE_Z)
    return (
      CHINE_SHARE + ((1 - CHINE_SHARE) * (z - CHINE_Z)) / (SIDE_Z - CHINE_Z)
    );
  return 1;
}

/** The bottom of her section at x: the keel, then her curved, raked stem. */
function bottomZ(x: number): number {
  if (x <= FOREFOOT_X) return 0;
  const u = (x - FOREFOOT_X) / (WINTERHAVEN_STEM_X - FOREFOOT_X);
  return STEM_HEAD_Z * Math.pow(u, 2.2);
}

/** Her plan's share at x: the wide stern, the body, the pointed bow. */
function planShare(x: number, z: number): number {
  if (x < -2) {
    const u = (-2 - x) / (-2 - WINTERHAVEN_STERN_X);
    return 1 - (1 - TRANSOM_SHARE) * u * u;
  }
  if (x <= 0.5) return 1;
  const u = Math.min(1, (x - 0.5) / (WINTERHAVEN_STEM_X - 0.5));
  // Finer low down, fuller at her deck (a flared bow).
  const low = 1 - Math.min(1, Math.max(0, z) / WINTERHAVEN_DECK_Z);
  return Math.pow(Math.max(0, 1 - Math.pow(u, 2)), 0.65 + 0.75 * low);
}

/** Her hull's half-breadth at x, z (0 outside it). */
export function winterhavenHB(x: number, z: number): number {
  const zb = bottomZ(x);
  if (z < zb || x < WINTERHAVEN_STERN_X || x > WINTERHAVEN_STEM_X) return 0;
  return HB * sectionShare(z - zb) * planShare(x, z);
}

/** Offsets' heights, as shares of the section from its bottom to its deck. */
const LEVELS = [0, 0.04, 0.1, 0.17, 0.24, 0.31, 0.38, 0.45, 0.56, 0.7, 0.85, 1];
const STATION_COUNT = 60;

function buildStations(): HullStation[] {
  const out: HullStation[] = [];
  const add = (x: number, isEnd: boolean) => {
    const top = winterhavenSheerZ(x);
    const zb = Math.min(bottomZ(x), top - 0.1);
    out.push({
      x: round(x, 0.001),
      offsets: LEVELS.map((s): [number, number] => {
        const z = zb + (top - zb) * s;
        return [round(z, 0.001), round(isEnd ? 0 : winterhavenHB(x, z), 0.001)];
      }),
    });
  };
  // Her flat transom: a closed end, then her full stern right behind it.
  add(WINTERHAVEN_STERN_X, true);
  const from = WINTERHAVEN_STERN_X + 0.02;
  for (let i = 0; i < STATION_COUNT; i += 1)
    add(
      from + ((WINTERHAVEN_STEM_X - from) * i) / (STATION_COUNT - 1),
      i === STATION_COUNT - 1
    );
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Her rooms (ours).

/** Her rooms' bulkheads: the motors' forward one, the bow cabin's after one. */
export const WINTERHAVEN_BH = { stern: -3, bow: 3.5 } as const;
/** What the sea can fill of them (ours: a light fibreglass boat, little in
 *  her; her motors and tanks are in the stern). */
const PERMEABILITY = { stern: 0.9, cabin: 0.96, bow: 0.96 } as const;

const DECK = WINTERHAVEN_DECK_Z;
const COMPARTMENTS: Compartment[] = [
  {
    id: "stern",
    label: "The back, by her motors",
    kind: "stern",
    fromX: WINTERHAVEN_STERN_X,
    toX: WINTERHAVEN_BH.stern,
    aftBulkheadTopZ: DECK,
    fwdBulkheadTopZ: DECK,
    permeability: PERMEABILITY.stern,
  },
  {
    id: "cabin",
    label: "The middle, with the big windows",
    kind: "hold",
    fromX: WINTERHAVEN_BH.stern,
    toX: WINTERHAVEN_BH.bow,
    aftBulkheadTopZ: DECK,
    fwdBulkheadTopZ: DECK,
    permeability: PERMEABILITY.cabin,
  },
  {
    id: "bow",
    label: "The front, where the beds are",
    kind: "peak",
    fromX: WINTERHAVEN_BH.bow,
    toX: WINTERHAVEN_STEM_X,
    aftBulkheadTopZ: DECK,
    fwdBulkheadTopZ: STEM_HEAD_Z,
    permeability: PERMEABILITY.bow,
  },
];

/** The gaps in her bulkheads (ours): round a cabin door, pipes, wires. */
const BULKHEAD_GAP_M2 = 0.12;
const BULKHEAD_LEAKS: readonly BulkheadDoor[] = [
  {
    id: "stern-cabin",
    aftId: "stern",
    fwdId: "cabin",
    x: WINTERHAVEN_BH.stern,
    zLow: 0.4,
    zHigh: 2.2,
    areaM2: BULKHEAD_GAP_M2,
    kind: "leak",
  },
  {
    id: "cabin-bow",
    aftId: "cabin",
    fwdId: "bow",
    x: WINTERHAVEN_BH.bow,
    zLow: 0.4,
    zHigh: 2.2,
    areaM2: BULKHEAD_GAP_M2,
    kind: "leak",
  },
];

// ---------------------------------------------------------------------------
// Where the water got in (ours: no source says).

/** Each leak's open area (m²; calibrated, sim README) and heights. */
export const WINTERHAVEN_LEAK_M2 = 0.042;
const LEAK_Z = { low: 0.25, high: 0.45 } as const;
/** Her four leaks, along her after third. */
const LEAK_XS = [-8, -6.7, -5.4, -4.1];
export const WINTERHAVEN_LEAKS: readonly Opening[] = LEAK_XS.map((x, i) => ({
  compartmentId: "stern",
  areaM2: WINTERHAVEN_LEAK_M2,
  zLow: LEAK_Z.low,
  zHigh: LEAK_Z.high,
  x,
  side: i % 2 === 0 ? "starboard" : "port",
}));

/** The ways in through her deck (ours): her after deck's hatch, the cabin's
 *  door at the top of its steps, a hatch over the bow. Part of her, in
 *  every run (`casings`); the lake reaches them only once her deck is
 *  going under. Each half on either side. */
const HATCH_M2 = 0.2;
const HATCHES: readonly Opening[] = (
  [
    ["stern", -5, 2.3],
    ["cabin", -1.6, 2.3],
    ["bow", 5.5, 2.4],
  ] as const
).flatMap(([compartmentId, x, zLow]) =>
  (["port", "starboard"] as const).map((side) => ({
    compartmentId,
    areaM2: HATCH_M2,
    zLow,
    zHigh: zLow + 0.2,
    x,
    side,
  }))
);

/** Her big side windows: where the model draws them, and the height the
 *  sea meets them (by eye from the pictures [PH]). */
export const WINTERHAVEN_WINDOWS = {
  fromX: -6.2,
  toX: 2.8,
  zLow: 1.45,
  zHigh: 2.15,
} as const;
/** What leaks past them once they are under (m² per metre of row, ours):
 *  old seals, a cracked pane, one left open. */
const WINDOW_LEAK_M2_PER_M = 0.12;
const WINDOW_ROWS: readonly PortholeRow[] = (
  ["port", "starboard"] as const
).map((side) => ({
  z: (WINTERHAVEN_WINDOWS.zLow + WINTERHAVEN_WINDOWS.zHigh) / 2,
  fromX: WINTERHAVEN_WINDOWS.fromX,
  toX: WINTERHAVEN_WINDOWS.toX,
  side,
  openM2PerM: WINDOW_LEAK_M2_PER_M,
  heightM: WINTERHAVEN_WINDOWS.zHigh - WINTERHAVEN_WINDOWS.zLow,
}));

// ---------------------------------------------------------------------------
// Her upperworks (by eye from the pictures [PH]).

/** Her saloon forward on the flat deck, and the flybridge on it. */
export const WINTERHAVEN_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "saloon",
    fromX: -1.2,
    toX: 4.6,
    topZ: 4.4,
    halfBreadthM: 1.75,
    // The solid wings aft, the raked windscreen forward.
    outline: [
      [-2.3, 2.5],
      [-1.2, 4.4],
      [3.6, 4.4],
      [4.6, 2.5],
    ],
  },
  {
    id: "flybridge",
    fromX: -1,
    toX: 3.2,
    baseZ: 4.4,
    topZ: 5.3,
    halfBreadthM: 1.5,
    // Her solid sides sweep up to the brow over the windscreen.
    outline: [
      [-1.1, 4.4],
      [-1.1, 5],
      [0.5, 5.15],
      [1.9, 5.4],
      [2.8, 5.35],
      [4.1, 4.4],
    ],
  },
];

export const WINTERHAVEN_DECKS: ShipSpec["decks"] = [
  { name: "Flybridge", z: 4.4 },
  { name: "Deck", z: WINTERHAVEN_DECK_Z },
  { name: "Cabin", z: 0.5 },
];

// ---------------------------------------------------------------------------
// Mass (ours).

/** What her hull displaces at 0.825 m in fresh water (t: her test works it
 *  out again from her stations). */
export const WINTERHAVEN_DISPLACEMENT_T = 22;
const LCG = -1.68;
/** Her centre of gravity (ours): her motors, tanks and batteries low in
 *  her, her saloon light. */
const KG = 1.2;
/** Her gear a little to starboard (ours, header; − is starboard). */
const TCG = -0.08;

// ---------------------------------------------------------------------------
// The lake and the story's times.

/** How deep she lies by buoy 9 [MAP]: 35 ft. */
export const WINTERHAVEN_LAKE_DEPTH_M = 10.7;
/** Fresh water (kg/m³). */
const FRESH_WATER = 998;

/** Her story's times (shown s after she floats; ours). */
export const WINTERHAVEN_TIMES = {
  /** The crane's last few metres, before the first event (a look only). */
  launchS: 15,
  /** Anything still afloat then is made fast to the rock ledge. */
  ledge: 2400,
} as const;

/**
 * "Plug the leaks" (R7; `leaksPluggedSpec`, ours): her motors start, and
 * she drives across the lake to its far side at about 5 knots.
 */
export const WINTERHAVEN_PLUGGED = {
  /** Her way ([shown s, m/s]). */
  profile: [
    [0, 0],
    [12, 0],
    [30, 2.6],
    [100, 2.6],
    [120, 0],
  ],
  shelter: { t: 135, name: "the far side of the lake" },
} as const;

// ---------------------------------------------------------------------------
// Paints (R10). No logo of anybody's.

export const WINTERHAVEN_COLOURS = {
  white: 0xeceae2,
  scuff: 0x9a958a,
  glass: 0x1c2226,
} as const;

export const WINTERHAVEN_LIVERIES: readonly Livery[] = [
  {
    id: "white-scuffs-2023",
    label: "White, with scuffs",
    year: 2023,
    default: true,
    sources: [
      "Pictures of her afloat and sinking, 2023: white fibreglass, dark windows, scuffs along her side, her name in dark letters across her stern (our own drawing)",
    ],
    swatches: [WINTERHAVEN_COLOURS.white, WINTERHAVEN_COLOURS.scuff],
    look: {
      hull: WINTERHAVEN_COLOURS.white,
      funnel: WINTERHAVEN_COLOURS.white,
      top: WINTERHAVEN_COLOURS.glass,
      band: WINTERHAVEN_COLOURS.glass,
    },
  },
  ...motorYachtFun(),
];

// ---------------------------------------------------------------------------

export const winterhaven: ShipSpec = {
  id: "winterhaven",
  // Read after "the" in every sentence; on its own it is "The $1 Yacht"
  // (`fullNameOf`, ships/names.ts).
  name: "$1 Yacht",
  // The year she sank: the year she was built is not known.
  year: 2023,
  lbp: LBP,
  loa: WINTERHAVEN_LOA,
  beam: BEAM,
  depth: WINTERHAVEN_DECK_Z,
  draught: DRAUGHT,
  displacementT: WINTERHAVEN_DISPLACEMENT_T,
  // A cruising motor yacht's easy speed (ours; ram mode).
  serviceSpeedKn: 12,
  // Ours, no source: thin fibreglass. About what she carries herself at 9
  // knots (½ · 23 t · (4.6 m/s)²) breaks her, and after that she tears about
  // eight times as easily as steel: a liner's bow goes right in, and a small
  // ship's only cracks her over the water.
  ramHull: { holeMJ: 0.25, mjPerM3: 6 },
  kg: KG,
  lcg: LCG,
  tcg: TCG,
  stations: STATIONS,
  sheerZ: winterhavenSheerZ,
  sheerRefDeck: "Deck",
  superstructure: WINTERHAVEN_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  doors: BULKHEAD_LEAKS,
  portholes: WINDOW_ROWS,
  realNight: WINTERHAVEN_LEAKS,
  casings: HATCHES,
  // A leak of hers anywhere else (the What if's front, middle and back).
  gash: {
    side: "starboard",
    zLow: LEAK_Z.low,
    zHigh: LEAK_Z.high,
    areaM2: WINTERHAVEN_LEAK_M2 * LEAK_XS.length,
  },
  // Far stronger than any load 22 t can make (ours): she sank whole.
  girder: { hogMaxNm: 2e7, sagMaxNm: 2e7 },
  scripted: [],
  // Motors, but no funnel and no steam.
  funnels: [],
  motorBoat: true,
  decks: WINTERHAVEN_DECKS,
  seaDepthM: WINTERHAVEN_LAKE_DEPTH_M,
  waterDensity: FRESH_WATER,
  clockStartS: 10 * 3600,
  cause: "leaky",
  preRollS: WINTERHAVEN_TIMES.launchS,
  // No pump aboard that works (ours).
  pumpsM3s: 0,
  shelter: { t: WINTERHAVEN_TIMES.ledge, name: "the rock ledge" },
  // A 10 m fall, shown in real time.
  descentTimeScale: 1,
  bowPloughM: 0.3,
  smallCraft: {
    stepS: 0.25,
    levelTolM3: 0.002,
    sternCrushM: 0.3,
    floorSinkM: 0.1,
  },
  boxWaterAtSide: true,
  liveries: WINTERHAVEN_LIVERIES,
};
