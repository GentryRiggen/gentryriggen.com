import { iceCreamFun } from "./funPaints";
import type {
  Compartment,
  HullStation,
  Livery,
  Opening,
  ShipSpec,
} from "./types";

/**
 * The Ice Cream Ship: made up, every bit of her (ours): a hull of waffle
 * cone, pink icing for a deck, three giant scoops, a milkshake and a
 * striped straw. On a hot day she melts.
 *
 * What is real: in the Second World War the US Navy had a floating ice
 * cream factory, a concrete barge with no engine that could make about 10
 * gallons every seven minutes and cost about a million dollars [W].
 *
 * Source: Wikipedia, "Ice cream barge" [W].
 *
 * Ship frame: metres, origin on the keel at midships, x forward, y to
 * port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

const LBP = 40;
const BEAM = 14;
const HB = BEAM / 2;
const DRAUGHT = 2.6;
const DEPTH = 7.4;

export const ICECREAM_STERN_X = -22;
export const ICECREAM_STEM_X = 23;

export const ICECREAM_DECKS: { name: string; z: number }[] = [
  { name: "Icing", z: DEPTH },
  { name: "Waffle", z: 3.4 },
];

/** Her icing deck's edge at x: a jaunty bow. */
export function icecreamSheerZ(x: number): number {
  const u = x > 0 ? x / ICECREAM_STEM_X : x / ICECREAM_STERN_X;
  return DEPTH + (x > 0 ? 1.5 : 0.5) * u ** 3;
}

const stemX = (z: number) =>
  15.5 + 7.5 * Math.min(1.2, z / (DEPTH + 1.5)) ** 0.8;
const sternX = (z: number) => -15 - 7 * Math.min(1.2, z / (DEPTH + 0.5)) ** 0.8;

/** Her hull's half-breadth at x, z (0 outside it): flared like a cone. */
export function icecreamHB(x: number, z: number): number {
  if (z < 0) return 0;
  const e = x > 0 ? stemX(z) : sternX(z);
  const u = x / e;
  if (u >= 1) return 0;
  let w = 4.7 + (HB - 4.7) * Math.min(1, z / DEPTH) ** 0.75;
  w *= (1 - u ** (x > 0 ? 2.5 : 3.4)) ** 0.62;
  const r = 0.8;
  if (z < r) w -= r - Math.sqrt(r * r - (r - z) ** 2);
  return Math.max(0, w);
}

function bottomZ(x: number): number {
  const inside = (z: number) => x > sternX(z) && x < stemX(z);
  if (inside(0)) return 0;
  let lo = 0;
  let hi = DEPTH + 1.5;
  for (let k = 0; k < 40; k += 1) {
    const m = (lo + hi) / 2;
    if (inside(m)) hi = m;
    else lo = m;
  }
  return hi;
}

const LEVELS = [0, 0.03, 0.08, 0.15, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
const STATION_COUNT = 57;
const STATIONS: HullStation[] = Array.from(
  { length: STATION_COUNT },
  (_, i) => {
    const x = round(
      ICECREAM_STERN_X +
        ((ICECREAM_STEM_X - ICECREAM_STERN_X) * i) / (STATION_COUNT - 1),
      0.001
    );
    const top = icecreamSheerZ(x);
    const end = i === 0 || i === STATION_COUNT - 1;
    const zb = end ? top - 0.2 : Math.min(bottomZ(x), top - 0.2);
    return {
      x,
      offsets: LEVELS.map((s): [number, number] => {
        const z = zb + (top - zb) * s;
        return [round(z, 0.001), round(end ? 0 : icecreamHB(x, z), 0.001)];
      }),
    };
  }
);

// ---------------------------------------------------------------------------
// Inside her: four rooms with waffle walls between.

const ROOMS: readonly [string, string, Compartment["kind"], number][] = [
  ["freezer", "The freezer", "stern", -10.5],
  ["scoops", "The scoop room", "hold", 0.5],
  ["cones", "The cone room", "hold", 11],
  ["sprinkles", "The sprinkle room", "peak", ICECREAM_STEM_X],
];
let from = ICECREAM_STERN_X;
const COMPARTMENTS: Compartment[] = ROOMS.map(([id, label, kind, toX]) => {
  const c: Compartment = {
    id,
    label,
    kind,
    fromX: from,
    toX,
    aftBulkheadTopZ: icecreamSheerZ(from),
    fwdBulkheadTopZ: icecreamSheerZ(toX),
    permeability: 0.8,
  };
  from = toX;
  return c;
});

// ---------------------------------------------------------------------------
// Her top: what the model draws and the camera keeps out of.

export interface Scoop {
  id: "strawberry" | "chocolate" | "mint";
  x: number;
  r: number;
}
/** Three scoops, half sunk in her icing. */
export const ICECREAM_SCOOPS: readonly Scoop[] = [
  { id: "strawberry", x: -10.2, r: 5.2 },
  { id: "chocolate", x: 0.4, r: 6.4 },
  { id: "mint", x: 10.6, r: 4.8 },
];
/** The milkshake and the straw stand forward of them. */
export const ICECREAM_SHAKE = { x: 17.2, y: 0, r: 1.5, h: 4.6 } as const;
/** A scoop's middle, over her keel. */
export function scoopZ(s: Scoop): number {
  return DEPTH + 0.28 * s.r;
}
export const ICECREAM_CHERRY_Z = DEPTH + 1.28 * 6.4 + 1.5;

// ---------------------------------------------------------------------------
// Her hot day.

/** The soggy places (ours, fitted so she is under in about eight minutes):
 *  the first drip at once, then one after another. */
const SOGGY: readonly [string, number, number, number][] = [
  // room, x, m², s
  ["cones", 5, 0.03, 0],
  ["sprinkles", 14, 0.42, 34],
  ["scoops", -5, 0.42, 48],
  ["cones", 6.5, 0.5, 62],
  ["freezer", -14, 0.42, 78],
  ["sprinkles", 13, 0.4, 96],
  ["scoops", -3, 0.5, 112],
  ["freezer", -13, 0.4, 130],
];
export const ICECREAM_HOLES: readonly Opening[] = SOGGY.map(
  ([compartmentId, x, areaM2, t], i) => ({
    compartmentId,
    areaM2,
    zLow: 0.6,
    zHigh: 1.7,
    x,
    side: i % 2 ? "port" : "starboard",
    ...(t > 0 ? { t } : {}),
  })
);

/** Her two banana boats put off, one a side. */
export const ICECREAM_BOAT_TIMES = [120, 138] as const;

export const ICECREAM_COLOURS = {
  waffle: 0xd8984c,
  ridge: 0xa9662a,
  icing: 0xff9cc8,
} as const;

export const ICECREAM_LIVERIES: readonly Livery[] = [
  {
    id: "waffle",
    label: "Waffle and pink icing",
    year: 2026,
    default: true,
    sources: ["Ours: a made-up ship"],
    swatches: [ICECREAM_COLOURS.waffle, ICECREAM_COLOURS.icing],
    look: {
      hull: ICECREAM_COLOURS.waffle,
      funnel: ICECREAM_COLOURS.icing,
      top: 0xd21f3c,
      band: 0xffffff,
    },
  },
  ...iceCreamFun(),
];

/** Her weight: her hull's at 2.6 m in sea water (her test). */
export const ICECREAM_DISPLACEMENT_T = 757;

export const icecream: ShipSpec = {
  id: "icecream",
  name: "Ice Cream Ship",
  year: 2026,
  lbp: LBP,
  loa: ICECREAM_STEM_X - ICECREAM_STERN_X,
  beam: BEAM,
  depth: DEPTH,
  draught: DRAUGHT,
  displacementT: ICECREAM_DISPLACEMENT_T,
  serviceSpeedKn: 8,
  // Biscuit, not steel (ours; ram mode).
  ramHull: { holeMJ: 0.4, mjPerM3: 6 },
  kg: 4.2,
  lcg: -0.12,
  tcg: 0.02,
  stations: STATIONS,
  sheerZ: icecreamSheerZ,
  sheerRefDeck: "Icing",
  // Her frozen middle: one low box under the scoops (the scoops only float
  // in the scene).
  superstructure: [
    {
      id: "scoop-house",
      fromX: -13,
      toX: 13,
      baseZ: DEPTH,
      topZ: DEPTH + 2.4,
      halfBreadthM: 3.6,
    },
  ],
  compartments: COMPARTMENTS,
  realNight: ICECREAM_HOLES,
  girder: { hogMaxNm: 3e8, sagMaxNm: 3e8 },
  scripted: ICECREAM_BOAT_TIMES.map((t, index) => ({
    t,
    kind: "boat-lowered" as const,
    index,
  })),
  // A motor somewhere under the scoops: no funnel and no steam.
  funnels: [],
  motorBoat: true,
  decks: ICECREAM_DECKS,
  seaDepthM: 26,
  // The hottest part of the day.
  clockStartS: 14 * 3600,
  cause: "melt",
  preRollS: 30,
  gash: {
    side: "starboard",
    zLow: 0.6,
    zHigh: 1.7,
    areaM2: SOGGY.reduce((a, s) => a + s[2], 0),
  },
  boxWaterAtSide: true,
  endS: 1500,
  liveries: ICECREAM_LIVERIES,
};
