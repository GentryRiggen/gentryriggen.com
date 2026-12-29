import { riverFun } from "./funPaints";
import { snagPath, snagRiver } from "./snag";
import type {
  BulkheadDoor,
  Compartment,
  HullStation,
  Livery,
  Opening,
  ShipSpec,
  SnagSpec,
} from "./types";

/**
 * The steamboat Arabia, Missouri River near Parkville, 5 September 1856: she
 * ran on to a snag (a sunken tree) and was on the river bed in minutes. All
 * her people got ashore. The river moved away, and in 1987 she was found
 * under a cornfield, half a mile from the water.
 *
 * Sources: the Arabia Steamboat Museum, 1856.com, "The Arabia's story" [AS]
 * and "About the museum" [AM]; E. Warner, "Treasure Ship", American Heritage,
 * April/May 2002 [AH] (with the Daily Missouri Democrat of 1856); Wikipedia,
 * "Arabia (steamboat)" [W] and "Arabia Steamboat Museum" [WM].
 *
 * What is known: built in 1853 at John S. Pringle's yard, West Brownsville,
 * Pennsylvania [AS]; 171 ft (52 m) long and 29 ft (8.8 m) wide, two 28 ft
 * (8.5 m) paddle wheels, 222 tons [W]; 54 ft (16.5 m) over her wheels [AH].
 * Upstream at about 5 mph [W], bound from St. Louis for Sioux City [AH].
 * Late afternoon, her passengers at dinner; she leaned to port; "two minutes
 * . . . from the striking until she sunk" [AH]. The water stopped below her
 * upper deck [AH]. About 150 people aboard [AS] (130 passengers in [WM]),
 * all taken ashore by boat [AH]. A mule tied up below deck was lost [AH].
 * About 200 tons of cargo [AS][AH].
 *
 * What is ours (no plan of her is published):
 * - Her hull's depth (2.1 m, "six feet in the hold" for boats of her size),
 *   her draught loaded (1.35 m), her deck heights, her hull's lines, weight
 *   (`ARABIA_DISPLACEMENT_T`, her hull's at that draught in fresh water) and
 *   stability (`ARABIA_GM`: a shallow, wide boat with her cargo low in her
 *   hold is stiff).
 * - Two chimneys, a texas and a pilothouse, as side-wheelers of the 1850s
 *   had; a cabin of 1850s river boats, not a drawing of hers.
 * - 5:15 PM (no source gives the minute); the river 4.7 m (15 ft) deep, so
 *   that it comes to rest under her upper deck as [AH] says.
 * - Where the trunk went in: her port bow (she leaned to port); the hole's
 *   size, fitted to "two minutes".
 * - The tree: a walnut in [AH], a sycamore in [W]: we say only a tree.
 * - Openings through her hold's walls: ours, always open that evening. Her
 *   What if shuts them. Some river boats had a wall behind the bow for just
 *   this.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

const LBP = 50.5;
const BEAM = 8.8;
const HB = BEAM / 2;
const DRAUGHT = 1.35;
const AP = -LBP / 2;
const FP = LBP / 2;

const MAIN = 2.1;
const BOILER = 5.7;
const HURRICANE = 8.6;

export const ARABIA_DECKS: { name: string; z: number }[] = [
  { name: "Hurricane", z: HURRICANE },
  { name: "Boiler", z: BOILER },
  { name: "Main", z: MAIN },
];

export const ARABIA_STEM_X = 26.4;
export const ARABIA_STERN_X = -25.7;

/** Her main deck's edge at x: a long, low sheer. */
export function arabiaSheerZ(x: number): number {
  const u = x > 0 ? x / ARABIA_STEM_X : x / ARABIA_STERN_X;
  return MAIN + (x > 0 ? 0.75 : 0.35) * u * u;
}

function stemX(z: number): number {
  return FP - 1.5 * (1 - Math.min(1, z / DRAUGHT)) ** 2 + 0.75 * (z - DRAUGHT);
}
function sternX(z: number): number {
  return AP + 7 * (1 - Math.min(1, z / DRAUGHT)) ** 1.6 - 0.4 * (z - DRAUGHT);
}

const MID_F = 9;
const MID_A = -11;

/** Her hull's half-breadth at x, z (0 outside it): flat-bottomed and
 *  wall-sided, sharp forward. */
export function arabiaHB(x: number, z: number): number {
  if (z < 0) return 0;
  let w = HB;
  if (x > MID_F) {
    const e = stemX(z);
    if (x >= e) return 0;
    const u = (x - MID_F) / (e - MID_F);
    w = HB * (1 - u ** 2.1) ** 0.95;
  } else if (x < MID_A) {
    const e = sternX(z);
    if (x <= e) return 0;
    const u = (MID_A - x) / (MID_A - e);
    w = HB * Math.sqrt(1 - u ** 2.6);
  }
  const r = 0.5;
  if (z < r) w -= r - Math.sqrt(r * r - (r - z) ** 2);
  return Math.max(0, w);
}

function bottomZ(x: number): number {
  let lo = 0;
  let hi = 3.2;
  const inside = (z: number) => x > sternX(z) && x < stemX(z);
  if (inside(0)) return 0;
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
      ARABIA_STERN_X +
        ((ARABIA_STEM_X - ARABIA_STERN_X) * i) / (STATION_COUNT - 1),
      0.001
    );
    const top = arabiaSheerZ(x);
    const end = i === 0 || i === STATION_COUNT - 1;
    const zb = end ? top - 0.2 : Math.min(bottomZ(x), top - 0.2);
    return {
      x,
      offsets: LEVELS.map((s): [number, number] => {
        const z = zb + (top - zb) * s;
        return [round(z, 0.001), round(end ? 0 : arabiaHB(x, z), 0.001)];
      }),
    };
  }
);

// ---------------------------------------------------------------------------
// Her hold (ours): three rooms, wide openings between them.

export const ARABIA_BH = { 1: 15, 2: -10 } as const;
/** Barrels, crates and china fill some of it (ours). */
const HOLD_PERMEABILITY = 0.72;

function room(
  id: string,
  label: string,
  fromX: number,
  toX: number
): Compartment {
  return {
    id,
    label,
    kind: "hold",
    fromX,
    toX,
    aftBulkheadTopZ: arabiaSheerZ(fromX),
    fwdBulkheadTopZ: arabiaSheerZ(toX),
    permeability: HOLD_PERMEABILITY,
  };
}
const COMPARTMENTS: Compartment[] = [
  room("aft-hold", "Back of her hold", ARABIA_STERN_X, ARABIA_BH[2]),
  room("main-hold", "Middle of her hold", ARABIA_BH[2], ARABIA_BH[1]),
  room("fore-hold", "Front of her hold", ARABIA_BH[1], ARABIA_STEM_X),
];
const opening = (
  id: string,
  aftId: string,
  fwdId: string,
  x: number
): BulkheadDoor => ({
  id,
  aftId,
  fwdId,
  x,
  y: 0,
  zLow: 0.1,
  zHigh: 1.9,
  areaM2: 5,
  kind: "door",
});
const DOORS: BulkheadDoor[] = [
  opening("fore-way", "main-hold", "fore-hold", ARABIA_BH[1]),
  opening("aft-way", "aft-hold", "main-hold", ARABIA_BH[2]),
];

// ---------------------------------------------------------------------------
// Her upper works (ours).

export const ARABIA_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "engine-house",
    fromX: -21,
    toX: 3,
    baseZ: MAIN,
    topZ: BOILER,
    halfBreadthM: 4.1,
  },
  {
    id: "cabin",
    fromX: -21,
    toX: 13,
    baseZ: BOILER,
    topZ: HURRICANE,
    halfBreadthM: 3.9,
  },
  {
    id: "texas",
    fromX: -8,
    toX: 5.5,
    baseZ: HURRICANE + 0.25,
    topZ: 11.1,
    halfBreadthM: 2.2,
  },
  {
    id: "pilothouse",
    fromX: 1.2,
    toX: 4.8,
    baseZ: 11.3,
    topZ: 14,
    halfBreadthM: 1.6,
  },
];

/** Her paddle wheels: 28 ft [W]; where and how wide, ours. */
export const ARABIA_WHEEL = {
  x: -3.2,
  r: 4.27,
  /** Its shaft over her keel: the buckets dip about 1.2 m. */
  z: 4.45,
  y0: 4.75,
  y1: 7.55,
} as const;
/** Half her width over the wheels' guards: 54 ft [AH]. */
export const ARABIA_GUARD_HB = 8.23;

export const ARABIA_CHIMNEY = { x: 10.6, y: 2.35, r: 0.55, topZ: 18.4 };

// ---------------------------------------------------------------------------
// Her evening.

export const ARABIA_SNAG: SnagSpec = {
  lbpM: LBP,
  beamM: BEAM,
  draughtM: DRAUGHT,
  floorM: 4.7,
  // About 5 mph upstream [W], and the What if's 1.5 (ours).
  speedMs: 2.24,
  slowMs: 0.67,
  hitXM: 23.2,
};

/** 5:15 PM (ours: "at dinner", late afternoon [AH]). */
export const ARABIA_CLOCK_START_S = 17 * 3600 + 15 * 60;

/** The hole the trunk made (ours, fitted to "two minutes"). */
export const ARABIA_HOLE_M2 = 1.9;
const HOLE_X = 20.5;
const hole = (share: number, t: number): Opening => ({
  compartmentId: "fore-hold",
  areaM2: ARABIA_HOLE_M2 * share,
  zLow: 0.2,
  zHigh: 1.15,
  x: HOLE_X,
  side: "port",
  ...(t > 0 ? { t } : {}),
});

/** Her yawls put off, one a side (ours: "the boat" in [AH]). */
export const ARABIA_BOAT_TIMES = [150, 175] as const;

const STACK_PAINT = { funnel: 0x1b1a19, top: 0x1b1a19 };

export const ARABIA_LIVERIES: readonly Livery[] = [
  {
    id: "steamboat-1856",
    label: "Steamboat white, 1856",
    year: 1856,
    default: true,
    sources: [
      "Ours: nobody painted her or took her photograph. White upper works, a red and gold trim and black chimneys, as Missouri River side-wheelers of the 1850s had",
    ],
    swatches: [0xf1ede2, 0x1b1a19],
    funnelPaint: STACK_PAINT,
    look: { hull: 0xe9e4d6, funnel: 0x1b1a19, top: 0x1b1a19, band: 0x8e2f26 },
  },
  ...riverFun(),
];

/** Her weight: her hull's at 1.35 m in fresh water (her test). */
export const ARABIA_DISPLACEMENT_T = 466;
export const ARABIA_KM = 5.24;
export const ARABIA_GM = 2.7;
const LCG = -0.354;

export const arabia: ShipSpec = {
  id: "arabia",
  name: "Arabia",
  year: 1853,
  lbp: LBP,
  loa: round(ARABIA_STEM_X - ARABIA_STERN_X, 0.01),
  beam: BEAM,
  depth: MAIN,
  draught: DRAUGHT,
  displacementT: ARABIA_DISPLACEMENT_T,
  serviceSpeedKn: 4.4,
  kg: round(ARABIA_KM - ARABIA_GM, 0.001),
  lcg: LCG,
  // A hair to port (ours): she leaned that way [AH].
  tcg: 0.03,
  stations: STATIONS,
  sheerZ: arabiaSheerZ,
  sheerRefDeck: "Main",
  superstructure: ARABIA_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: [hole(0.6, 0), hole(0.4, 5)],
  girder: { hogMaxNm: 3e8, sagMaxNm: 3e8 },
  scripted: ARABIA_BOAT_TIMES.map((t, index) => ({
    t,
    kind: "boat-lowered" as const,
    index,
  })),
  funnels: [
    {
      x: ARABIA_CHIMNEY.x,
      baseZ: HURRICANE + 0.2,
      topZ: ARABIA_CHIMNEY.topZ,
      dummy: false,
    },
  ],
  funnelPaint: STACK_PAINT,
  decks: ARABIA_DECKS,
  seaDepthM: ARABIA_SNAG.floorM,
  clockStartS: ARABIA_CLOCK_START_S,
  cause: "snag",
  snag: ARABIA_SNAG,
  waterDensity: 1000,
  seabed: snagRiver(ARABIA_SNAG),
  preRollS: 36,
  headway: { startMs: ARABIA_SNAG.speedMs, path: snagPath(ARABIA_SNAG) },
  gash: { side: "port", zLow: 0.2, zHigh: 1.15, areaM2: 1 },
  doors: DOORS,
  boxWaterAtSide: true,
  endS: 900,
  liveries: ARABIA_LIVERIES,
};
