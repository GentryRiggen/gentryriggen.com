import { stormComponents } from "../sim/waves";
import { boxShipFun } from "./funPaints";
import type {
  Compartment,
  HullStation,
  Livery,
  ShipSpec,
  StormSpec,
} from "./types";

/**
 * The container ship Tokio Express and the toy spill of 13 February 1997:
 * bound from Rotterdam to New York she was hit by a freak wave about 20
 * miles off Land's End, "tilted 60 degrees one way, then 40 degrees back",
 * and 62 containers went overboard [BBC] [WP]. One of them held 4,756,940
 * pieces of Lego, by chance many of them from sea toys: 418,000 swimming
 * flippers, 97,500 scuba tanks, 26,600 life preservers, 13,000 spear guns
 * and 4,200 octopuses [IND] [WP]. Nobody was hurt in any account of it, and
 * she did not sink: she put in at Southampton and sailed on until she was
 * scrapped in January 2000 [WP]. The toys still wash up on the beaches of
 * Cornwall [BBC] [LLS]; her captain called it a once in a 100-year wave
 * [BBC].
 *
 * Built by Blohm + Voss, Hamburg, yard no. 878, laid down 12 January 1971,
 * launched 2 November 1972, completed 12 April 1973, for Hapag-Lloyd;
 * 287.6 m overall, 32.3 m beam, 58,082 GRT, 49,532 t deadweight, 23 knots
 * after her refit, about 3,000 TEU [WP] [7S] [SFN].
 *
 * No rule rolls her (as the Queen Mary's, `mary.ts`): the wave's blow is
 * physics with stated inputs (`wave.blow`). The wave itself was never
 * measured, so its height is FITTED to the reported roll: the one number
 * here worked out backwards. Her toys, containers and counter are the
 * scene's (`lib/shipwreck/toys/`), not the sim's: the 62 boxes' weight
 * (about 1% of hers) is left aboard.
 *
 * Sources: Mario Cacciottolo, "The Cornish beaches where Lego keeps washing
 * up", BBC News, 21 July 2014 [BBC]; Joseph Gallivan, "Life's a beach to
 * comb", The Independent, 22 August 1998 [IND]; Wikipedia, "Tokio Express"
 * [WP], citing 7seasvessels.com [7S]; seefunknetz.de, "Tokio Express /
 * DNCT" [SFN]; the Lego Lost at Sea project and Tracey Williams, "Adrift"
 * (2022) [LLS]; a photograph of her off Calshot in 1988 (Wikimedia
 * Commons) [PH]. Everything else is a ruling ("ours"), listed in the sim
 * README ("The Tokio Express's data and sources").
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Overall [WP]. */
const LOA = 287.6;
/** Between perpendiculars (ours, 268–276 m: [PH] shows about 9 m of raked
 *  bow and 6 m of counter outside it). */
const LBP = 273;
/** Beam [WP]. */
const BEAM = 32.3;
const HALF = BEAM / 2;
/** Laden draught (ours, 11–13 m: her deadweight on her lines). */
export const TOKIO_DRAUGHT = 12;
/** Keel to her upper deck (ours, 24–25 m: her side in [PH]). */
const DEPTH = 24.6;

export const TOKIO_DECKS: { name: string; z: number }[] = [
  { name: "Bridge", z: 40.6 },
  { name: "Captain's", z: 37.8 },
  { name: "Officers'", z: 35 },
  { name: "Crew", z: 32.2 },
  { name: "Boat", z: 29.4 },
  { name: "Upper", z: DEPTH },
  { name: "Second", z: 21 },
  { name: "Tank top", z: 2 },
];

// ---------------------------------------------------------------------------
// Hull (a ruling: no lines plan was found). A fast ship's fine lines, a
// long flat of side, a transom stern and a flared, raked bow, from [PH];
// block coefficient about 0.63 (ours, 0.58–0.65 for a 27-knot box ship).

const AP_X = -LBP / 2;
const FP_X = LBP / 2;
export const TOKIO_STERN_X = round(AP_X - 5.6, 0.01);
export const TOKIO_STEM_X = round(TOKIO_STERN_X + LOA, 0.01);
const MID_AFT_X = -45;
const MID_FWD_X = 10;
const RUN_X = -72;
const TRANSOM_FOOT_Z = 9.4;
const STEM_FOOT_X = FP_X - 1;

/** Her deck edge: level, lifted to the forecastle forward ([PH]). */
export function tokioSheerZ(x: number): number {
  if (x > 92) return DEPTH + 2.6 * Math.min(1, (x - 92) / 40) ** 1.6;
  return DEPTH;
}

function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - TOKIO_STERN_X);
    return TRANSOM_FOOT_Z * u ** 1.5;
  }
  if (x > STEM_FOOT_X) {
    const u = (x - STEM_FOOT_X) / (TOKIO_STEM_X - STEM_FOOT_X);
    return 1 + (tokioSheerZ(TOKIO_STEM_X) - 1.5) * u ** 0.8;
  }
  return 0;
}

function waterlineHB(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return HALF;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_FOOT_X + 3 - MID_FWD_X));
    return HALF * (1 - u ** 1.45);
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - TOKIO_STERN_X);
  return HALF * (1 - 0.42 * u ** 2.2);
}

function deckHB(x: number): number {
  if (x >= MID_AFT_X && x <= 62) return HALF;
  if (x > 62) {
    const u = Math.min(1, (x - 62) / (TOKIO_STEM_X - 62));
    return HALF * Math.sqrt(Math.max(0, 1 - u ** 2.6));
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - TOKIO_STERN_X);
  return HALF * (1 - 0.12 * u ** 3);
}

function fullness(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return 5;
  const u =
    x > MID_FWD_X
      ? Math.min(1, (x - MID_FWD_X) / (FP_X - MID_FWD_X))
      : Math.min(1, (MID_AFT_X - x) / (MID_AFT_X - AP_X));
  return 5 - 3.4 * u;
}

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
  8.4,
  10,
  TOKIO_DRAUGHT,
  14,
  17,
  20.5,
];

function buildStations(): HullStation[] {
  const n = 71;
  const out: HullStation[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = round(
      TOKIO_STERN_X + ((TOKIO_STEM_X - TOKIO_STERN_X) * i) / (n - 1),
      0.01
    );
    const top = tokioSheerZ(x);
    const zb = Math.min(bottomZ(x), top - 0.5);
    const wl = waterlineHB(x);
    const dk = deckHB(x);
    const k = fullness(x);
    const zs = Math.min(top, Math.max(TOKIO_DRAUGHT, zb + 2));
    const heights = [
      zb,
      ...Z_LEVELS.filter((z) => z > zb + 0.05 && z < top - 0.05),
    ];
    if (zs > TOKIO_DRAUGHT && zs < top && !heights.includes(zs))
      heights.push(zs);
    heights.push(top);
    heights.sort((a, b) => a - b);
    const offsets: [number, number][] = heights.map((z) => {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        // Flare: most of it high up, as a container ship's bow has.
        const u = (z - zs) / (top - zs);
        hb = wl + (dk - wl) * Math.min(1, Math.max(0, u)) ** 1.25;
      }
      return [round(z, 0.001), round(Math.max(0, hb), 0.001)];
    });
    out.push({ x, offsets });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Watertight subdivision (a ruling: no plan was found): seven holds forward
// of her engine room, two abaft it, every bulkhead to the upper deck, the
// collision bulkhead 14 m abaft the forward perpendicular (SOLAS 5–8% of
// LBP). Nothing opens her hull in her own story.

const COMP: readonly [
  id: string,
  label: string,
  kind: Compartment["kind"],
  toX: number,
][] = [
  ["aft-peak", "Steering gear", "stern", -126],
  ["hold9", "Hold 9", "hold", -102],
  ["hold8", "Hold 8", "hold", -76],
  ["engine", "Engine room", "engine", -40],
  ["hold7", "Hold 7", "hold", -16],
  ["hold6", "Hold 6", "hold", 8],
  ["hold5", "Hold 5", "hold", 32],
  ["hold4", "Hold 4", "hold", 56],
  ["hold3", "Hold 3", "hold", 78],
  ["hold2", "Hold 2", "hold", 100],
  ["hold1", "Hold 1", "hold", 122],
  ["fore-peak", "Fore peak", "peak", TOKIO_STEM_X],
];

function buildCompartments(): Compartment[] {
  let from = TOKIO_STERN_X;
  return COMP.map(([id, label, kind, toX]) => {
    const c: Compartment = {
      id,
      label,
      kind,
      fromX: from,
      toX,
      aftBulkheadTopZ: tokioSheerZ(from),
      fwdBulkheadTopZ: tokioSheerZ(toX),
    };
    from = toX;
    return c;
  });
}

// ---------------------------------------------------------------------------
// Her white house stands well aft ([PH]: about 72 to 104 m from her stern),
// five decks high, sealed; her one funnel on top of it.

export const TOKIO_HOUSE = { fromX: -70, toX: -39, topZ: 43.4 } as const;

/**
 * Her deck load as the sim and her flat pictures see it: two blocks of
 * stacked containers, abaft her house and forward of it (the scene stacks
 * the boxes one by one, `toys/cargo.ts`). They give the breaking crest a
 * side to strike, and boxes full of air under the sea lift her for as long
 * as they stay dry, as any superstructure here does.
 */
export const TOKIO_STACKS = {
  aft: { fromX: -134, toX: -76 },
  fwd: { fromX: -36, toX: 114 },
  baseZ: 26.4,
  topZ: 34.2,
  halfBreadthM: 14.7,
} as const;

export const TOKIO_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "stacks-aft",
    ...TOKIO_STACKS.aft,
    topZ: TOKIO_STACKS.topZ,
    halfBreadthM: TOKIO_STACKS.halfBreadthM,
  },
  {
    id: "stacks-fwd",
    ...TOKIO_STACKS.fwd,
    topZ: TOKIO_STACKS.topZ,
    halfBreadthM: TOKIO_STACKS.halfBreadthM,
  },
  {
    id: "house",
    fromX: TOKIO_HOUSE.fromX,
    toX: TOKIO_HOUSE.toX,
    topZ: 40.6,
    halfBreadthM: 13,
  },
  {
    id: "bridge",
    fromX: -56,
    toX: -42,
    baseZ: 40.6,
    topZ: TOKIO_HOUSE.topZ,
    halfBreadthM: 11,
  },
];

// ---------------------------------------------------------------------------
// Paints. Hers in [PH]: black hull, red bottom, white house, orange funnel
// with a black top, orange foremast. No logo is drawn.

export const TOKIO_ORANGE = 0xd8601a;
export const TOKIO_FUNNEL_PAINT = { funnel: TOKIO_ORANGE, top: 0x1a1a1c };
export const TOKIO_BLACK = 0x1b1c20;
export const TOKIO_BOTTOM = 0x8c3428;

export const TOKIO_LIVERIES: readonly Livery[] = [
  {
    id: "tokio-1997",
    label: "Her real black and orange",
    year: 1997,
    default: true,
    sources: [
      "Photograph of her off Calshot, 1988 (Wikimedia Commons): black hull, red bottom, white house, orange funnel with a black top and orange foremast",
    ],
    swatches: [TOKIO_BLACK, TOKIO_ORANGE],
    funnelPaint: TOKIO_FUNNEL_PAINT,
    look: {
      hull: TOKIO_BLACK,
      funnel: TOKIO_FUNNEL_PAINT.funnel,
      top: TOKIO_FUNNEL_PAINT.top,
    },
  },
  ...boxShipFun("tokio-1997"),
];

// ---------------------------------------------------------------------------
// The storm and the wave (the scene and the blow). A winter Atlantic gale,
// Hs 7 m (ours, 6–9 m), 11.5 s, 45 kn, on her starboard side (ours: which
// side is not recorded).

const STORM: StormSpec = {
  components: stormComponents({
    hsM: 7,
    peakPeriodS: 11.5,
    dirDeg: 90,
    spreadDeg: 18,
    count: 12,
    seed: 1997,
  }),
  hsM: 7,
  windKn: 45,
};

/** The wave's height (m, crest to trough), FITTED so her first roll is the
 *  60 degrees reported [BBC]; nobody measured it. */
export const TOKIO_WAVE_M = 26;

export const TOKIO_BLOW = {
  curl: 0.46,
  cs: 2 * Math.PI,
  crestRatio: 0.78,
  lengthM: 250,
  fadeS: 5,
};

/** Her laden displacement (t): her hull's volume at 12 m. */
export const TOKIO_DISPLACEMENT_T = 68500;

export const tokio: ShipSpec = {
  id: "tokio",
  name: "Tokio Express",
  year: 1973,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DEPTH,
  draught: TOKIO_DRAUGHT,
  displacementT: TOKIO_DISPLACEMENT_T,
  // 23 knots after her 1980s refit [WP] (27 as built).
  serviceSpeedKn: 23,
  // GM about 1.2 m (ours, 0.6–2 m: a box ship with a deck load is tender).
  kg: 12.6,
  // Roll damping 7% of critical (ours; 3-8% is usual for a big box ship).
  rollZeta: 0.07,
  lcg: -6,
  tcg: 0,
  stations: buildStations(),
  sheerZ: tokioSheerZ,
  sheerRefDeck: "Upper",
  superstructure: TOKIO_SUPERSTRUCTURE,
  compartments: buildCompartments(),
  realNight: [],
  girder: { hogMaxNm: 20e9, sagMaxNm: 20e9 },
  scripted: [],
  // Her two lifeboats, either side of her house, in another ship's story.
  crossoverBoats: [
    { t: 0, kind: "boat-lowered", index: 0 },
    { t: 0, kind: "boat-lowered", index: 1 },
  ],
  funnels: [
    { x: -56, baseZ: 43.4, topZ: 55, dummy: false, falls: false, lengthM: 8 },
  ],
  decks: TOKIO_DECKS,
  // The Celtic Sea off Land's End (ours, 80–110 m on the chart).
  seaDepthM: 95,
  // The hour is not in any account: a grey mid-afternoon (ours).
  clockStartS: 15 * 3600,
  cause: "wave",
  preRollS: 60,
  storm: STORM,
  wave: {
    group: {
      t: 0,
      heightM: TOKIO_WAVE_M,
      count: 1,
      periodS: 13,
      dirDeg: 90,
    },
    blow: TOKIO_BLOW,
    smaller: { heightM: 11 },
    ahead: { dirDeg: 180 },
    spots: [],
  },
  rideOut: { afterS: 200, maxListDeg: 6 },
  endS: 300,
  funnelPaint: TOKIO_FUNNEL_PAINT,
  liveries: TOKIO_LIVERIES,
};
