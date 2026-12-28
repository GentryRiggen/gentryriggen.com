import { sailFun } from "./funPaints";
import { SANDBAR_TIMES, sandbarFloor, sandbarPath } from "./sandbar";
import type {
  Compartment,
  HullStation,
  Livery,
  Opening,
  PortholeRow,
  SandbarSpec,
  ShipSpec,
} from "./types";

/**
 * Blackbeard's ship, the Queen Anne's Revenge, Topsail (now Beaufort)
 * Inlet, North Carolina, June 1718: she ran aground on the sandbar at the
 * inlet's mouth. Her crew all got off. The wreck was found on 21 November
 * 1996 in about 7 m of water.
 *
 * Sources: the Queen Anne's Revenge Project, NC Department of Natural and
 * Cultural Resources, qaronline.org [QAR] ("The Ship's Journey", "Bell",
 * and its news of 2017-10-06, 2017-12-01 and 2018-08-15); the NC highway
 * marker C-86 essay, ncdcr.gov [MARK]; D. Moore, _Tributaries_ 11 (2001),
 * through Wikipedia, "Queen Anne's Revenge" [WP]; J. Ducoin's 2001 report
 * for the project [DUC]; D. Herriot's deposition, _The Tryals of Major
 * Stede Bonnet_ (1719) [HER]; ANCHOR, NCpedia/UNC [UNC].
 *
 * What is known: she was built about 1710 (where is not certain) and was
 * _La Concorde_, a slave ship of René Montaudoin of Nantes, on three
 * voyages (1713, 1715, 1717) [QAR]. Blackbeard took her near Martinique on
 * 28 November 1717 [QAR]. About 200 tons French (tonneaux) [DUC]; estimated
 * at 25.6 to 29.4 m long and 7.2 to 8.3 m wide [WP, from Moore]. Up to 40
 * guns were claimed; 30 have been found [QAR]. In June 1718 (the day is not
 * certain: 10 June in [WP]) she "run a-ground off of the Bar of
 * Topsail-Inlet", and the sloop Adventure "run a-ground likewise" trying to
 * pull her off [HER]. Early charts show as little as 12 feet over the bar
 * at low tide [MARK]. Blackbeard went off in the Adventure with the
 * treasure and left her there.
 *
 * What is ours (nobody drew her or wrote her lines down):
 * - Her size within Moore's ranges: 26.5 m between perpendiculars, 29.3 m
 *   over stem and stern, 8.0 m wide, 3.9 m draught; her decks' heights; her
 *   hull form (a fuller, rounder hull than the Vasa's, from French
 *   merchantmen of about 200 tons); displacement `REVENGE_DISPLACEMENT_T`
 *   from that hull at that draught; her stability (GM `REVENGE_GM`).
 * - 30 guns aboard and run out: ten ports a side on her gun deck, five guns
 *   a side on her upper deck (the 30 found; how they stood is not known).
 * - The evening: 6:45 PM, a fresh breeze over her port quarter, 6 knots, the
 *   tide low. No source gives the hour, the wind, her speed or the tide.
 * - The bar's shape, how her seams opened and what fell: a deposition says
 *   only that she ran aground. Which way she leaned at the time is not
 *   recorded: ours leans to port, away from the wind. See
 *   `sandbar.ts` for the rules.
 * - One mast comes down: ours. (No source says so; ships that struck hard
 *   often lost one.)
 * - High tide 0.95 m over low: Beaufort's mean range today, about 3.1 feet
 *   (NOAA, station 8656483), taken as the same in 1718.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

const LBP = 26.5;
const BEAM = 8.0;
const HB = BEAM / 2;
const DRAUGHT = 3.9;
const AP = -LBP / 2;
const FP = LBP / 2;

const HOLD_PLATFORM = 2.4;
const GUN = 4.7;
const UPPER = 6.8;

export const REVENGE_DECKS: { name: string; z: number }[] = [
  { name: "Upper", z: UPPER },
  { name: "Gun", z: GUN },
  { name: "Hold", z: HOLD_PLATFORM },
];

const SHEER_LOW_X = -1;
const STEM_HEAD_Z = 7.7;
const STERN_TOP_Z = 8.0;
export const REVENGE_STEM_X = round(FP + 1.7, 0.01);
const STERN_RAKE = 0.13;
export const REVENGE_STERN_X = round(AP - STERN_RAKE * STERN_TOP_Z, 0.01);
export const REVENGE_HULL_LENGTH = round(
  REVENGE_STEM_X - REVENGE_STERN_X,
  0.01
);

const SHEER_FWD = (STEM_HEAD_Z - UPPER) / (REVENGE_STEM_X - SHEER_LOW_X) ** 2;
const SHEER_AFT = (STERN_TOP_Z - UPPER) / (REVENGE_STERN_X - SHEER_LOW_X) ** 2;

/** Her upper deck's edge at x. */
export function revengeSheerZ(x: number): number {
  const d = x - SHEER_LOW_X;
  return UPPER + (d > 0 ? SHEER_FWD : SHEER_AFT) * d * d;
}

// ---------------------------------------------------------------------------
// Her hull (ours).

const FOREFOOT = 1.9;
const STEM_RAKE = (REVENGE_STEM_X - FP) / (STEM_HEAD_Z - DRAUGHT);
/** Her widest, over the keel. */
const WIDE_Z = 4.5;

function stemX(z: number): number {
  if (z >= DRAUGHT) return FP + STEM_RAKE * (z - DRAUGHT);
  const u = Math.max(0, z) / DRAUGHT;
  return FP - FOREFOOT * (1 - u) ** 2 + STEM_RAKE * (z - DRAUGHT) * u;
}
function sternX(z: number): number {
  return AP - STERN_RAKE * Math.max(0, z);
}

const MID_A = -3.5;
const MID_F = 2.5;
const BILGE_K = 1.85;
/** Her tumblehome: 3.55 m half-breadth at her upper deck. */
const TUMBLE = (HB - 3.55) / HB;

function sectionShare(z: number): number {
  if (z <= 0) return 0;
  if (z <= WIDE_Z) {
    const u = z / WIDE_Z;
    return Math.pow(1 - Math.pow(1 - u, BILGE_K), 1 / BILGE_K);
  }
  const u = (z - WIDE_Z) / (UPPER - WIDE_Z);
  return 1 - TUMBLE * Math.pow(u, 1.5);
}

const END = { fwd: 0.62, fwdLow: 0.9, aft: 0.6, aftLow: 1.4 };

function lengthShare(x: number, z: number): number {
  const low = 1 - Math.min(1, Math.max(0, z) / DRAUGHT);
  if (x > MID_F) {
    const e = stemX(z);
    if (x >= e) return 0;
    const u = (x - MID_F) / (e - MID_F);
    return Math.pow(Math.max(0, 1 - u * u), END.fwd + END.fwdLow * low);
  }
  if (x < MID_A) {
    const e = sternX(z);
    if (x <= e) return 0;
    const u = (MID_A - x) / (MID_A - e);
    return Math.pow(Math.max(0, 1 - u * u), END.aft + END.aftLow * low);
  }
  return 1;
}

/** Her hull's half-breadth at x, z (0 outside it). */
export function revengeHB(x: number, z: number): number {
  return HB * sectionShare(z) * lengthShare(x, z);
}

function bottomZ(x: number): number {
  const solve = (f: (z: number) => boolean, hi0: number) => {
    let lo = 0;
    let hi = hi0;
    for (let k = 0; k < 40; k += 1) {
      const m = (lo + hi) / 2;
      if (f(m)) lo = m;
      else hi = m;
    }
    return hi;
  };
  if (x < AP) return solve((z) => sternX(z) > x, STERN_TOP_Z);
  if (x <= stemX(0)) return 0;
  return solve((z) => stemX(z) < x, STEM_HEAD_Z);
}

const LEVELS = [
  0, 0.03, 0.08, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.93, 1,
];
const STATION_COUNT = 55;

function buildStations(): HullStation[] {
  const out: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = round(
      REVENGE_STERN_X +
        ((REVENGE_STEM_X - REVENGE_STERN_X) * i) / (STATION_COUNT - 1),
      0.001
    );
    const top = revengeSheerZ(x);
    const end = i === 0 || i === STATION_COUNT - 1;
    const zb = end ? top - 0.25 : Math.min(bottomZ(x), top - 0.25);
    const offsets: [number, number][] = LEVELS.map((s) => {
      const z = zb + (top - zb) * s;
      return [round(z, 0.001), round(end ? 0 : revengeHB(x, z), 0.001)];
    });
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Her space: one from stern to stem (no watertight bulkheads), cut at her
// gun deck, as the Vasa's.

export const REVENGE_HOLD = "hold";
/** What the sea cannot fill in her: her timber, ballast, guns and stores
 *  (ours). */
export const REVENGE_PERMEABILITY = 0.72;

const COMPARTMENTS: Compartment[] = [
  {
    id: REVENGE_HOLD,
    label: "Her hold and gun deck",
    kind: "hold",
    fromX: REVENGE_STERN_X,
    toX: REVENGE_STEM_X,
    aftBulkheadTopZ: revengeSheerZ(REVENGE_STERN_X),
    fwdBulkheadTopZ: revengeSheerZ(REVENGE_STEM_X),
    permeability: REVENGE_PERMEABILITY,
    tweenDeck: { z: GUN, wallsY: [], downM2PerM: 0.15, doorM2PerM: 0 },
  },
];

/** Her forecastle, quarterdeck and small poop (ours). */
export const REVENGE_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "forecastle",
    fromX: 8.6,
    toX: round(REVENGE_STEM_X - 0.6, 0.01),
    topZ: 9.0,
  },
  { id: "quarterdeck", fromX: REVENGE_STERN_X, toX: -5.2, topZ: 9.2 },
  {
    id: "poop",
    fromX: REVENGE_STERN_X,
    toX: -10.0,
    baseZ: 9.2,
    topZ: 11.1,
    halfBreadthM: 2.7,
  },
];

// ---------------------------------------------------------------------------
// Her guns (ours: the 30 found, as she might have carried them).

export const REVENGE_PORT_M = 0.6;
export const REVENGE_PORTS_A_SIDE = 10;
const PORTS_FROM_X = -10.6;
const PORTS_TO_X = 9.8;
/** Her gun deck's port sills over her waterline. */
export const REVENGE_SILL_M = 1.35;

export const REVENGE_GUNPORTS: readonly PortholeRow[] = (
  ["port", "starboard"] as const
).map((side) => ({
  z: round(DRAUGHT + REVENGE_SILL_M + REVENGE_PORT_M / 2, 0.001),
  fromX: PORTS_FROM_X,
  toX: PORTS_TO_X,
  side,
  openM2PerM: round(
    (REVENGE_PORTS_A_SIDE * REVENGE_PORT_M * REVENGE_PORT_M) /
      (PORTS_TO_X - PORTS_FROM_X),
    1e-4
  ),
  followsSheer: true,
  heightM: REVENGE_PORT_M,
}));

export interface ShipGun {
  /** Its muzzle, run out (ship frame, port side; mirror y for starboard). */
  x: number;
  y: number;
  z: number;
  deck: "gun" | "upper";
}

/** Her upper deck's guns, along the waist and the quarterdeck. */
const UPPER_GUN_XS = [5.6, 2.9, 0.2, -2.5, -7.4];

/** Her fifteen guns a side, bow first: where each muzzle is, run out. */
export const REVENGE_GUNS: readonly ShipGun[] = [
  ...Array.from({ length: REVENGE_PORTS_A_SIDE }, (_, i): ShipGun => {
    const step = (PORTS_TO_X - PORTS_FROM_X) / REVENGE_PORTS_A_SIDE;
    const x = PORTS_TO_X - step * (i + 0.5);
    const mid = (PORTS_FROM_X + PORTS_TO_X) / 2;
    const z = REVENGE_GUNPORTS[0].z + revengeSheerZ(x) - revengeSheerZ(mid);
    return { x, y: revengeHB(x, z) + 0.75, z, deck: "gun" };
  }),
  ...UPPER_GUN_XS.map((x): ShipGun => {
    const deck = x < -5.2 ? 9.2 + revengeSheerZ(x) - UPPER : revengeSheerZ(x);
    return {
      x,
      y: revengeHB(x, revengeSheerZ(x)) + 0.6,
      z: deck + 0.62,
      deck: "upper",
    };
  }),
].sort((a, b) => b.x - a.x);

// ---------------------------------------------------------------------------
// Her mass (ours).

/** Her displacement: her hull's at 3.9 m (her test recomputes it). */
export const REVENGE_DISPLACEMENT_T = 446;
/** Her KM at that draught (her test). */
export const REVENGE_KM = 4.026;
/** Her upright GM (ours: a small three-master's, 0.6 to 1.0 m). */
export const REVENGE_GM = 0.8;
/** Over her centre of buoyancy: she floats level (her test). */
const LCG = -0.364;

// ---------------------------------------------------------------------------
// Her evening.

/** The bar at Topsail Inlet. */
export const REVENGE_SANDBAR: SandbarSpec = {
  lbpM: LBP,
  beamM: BEAM,
  draughtM: DRAUGHT,
  // "Just 12 feet at low tide" [MARK].
  topM: 3.66,
  // Her wreck lies in about 7 m [UNC].
  floorM: 7,
  // Beaufort's mean range (NOAA).
  tideM: 0.95,
  radiusM: 28,
  // 6 knots, and the What if's 2 (ours).
  speedMs: 3.087,
  slowMs: 1.03,
};

export const REVENGE_TIMES = {
  /** Her foremast comes down (ours). */
  mast: 9,
  boats: [105, 135],
  slides: SANDBAR_TIMES.slides,
  off: SANDBAR_TIMES.off,
} as const;

/** 6:45 PM (ours). */
export const REVENGE_CLOCK_START_S = 18 * 3600 + 45 * 60;

/** Her planks open along her bottom, forward first (ours): m² in all. */
export const REVENGE_SEAM_M2 = 0.5;
const seam = (
  x: number,
  share: number,
  t: number,
  side: "port" | "starboard"
): Opening => ({
  compartmentId: REVENGE_HOLD,
  areaM2: REVENGE_SEAM_M2 * share,
  zLow: 0.35,
  zHigh: 1.1,
  x,
  side,
  ...(t > 0 ? { t } : {}),
});
const SEAMS: readonly Opening[] = [
  seam(9, 0.4, 0, "port"),
  seam(3, 0.35, 4, "port"),
  seam(-4, 0.25, 14, "starboard"),
];

/** The wind (ours): a fresh breeze from over her starboard quarter. */
export const REVENGE_WIND = {
  fromDeg: 215,
  kn: 11,
  areaM2: 300,
  leverM: 11.5,
  cd: 1.2,
  heelPower: 2,
  sails: { areaM2: 210, leverM: 14.5 },
} as const;

// ---------------------------------------------------------------------------
// Her paints.

export const REVENGE_COLOURS = {
  oak: 0x6b4527,
  bottom: 0x4a3a2c,
  black: 0x1c1815,
  ochre: 0xc08a34,
  gold: 0xd0a13c,
} as const;

export const REVENGE_LIVERIES: readonly Livery[] = [
  {
    id: "pirate-1718",
    label: "Blackbeard's ship, 1718",
    year: 1718,
    default: true,
    sources: [
      "Ours: nobody painted or described her. Oiled oak, black wales, ochre and a little gilding, as French ships of about 1710 had",
      "Her flag: a plain skull on black. The Boston News-Letter of June 1718 says only black flags with “Deaths Heads”; what Blackbeard's really looked like is not known",
    ],
    swatches: [REVENGE_COLOURS.oak, REVENGE_COLOURS.black],
    look: {
      hull: REVENGE_COLOURS.oak,
      funnel: REVENGE_COLOURS.ochre,
      top: REVENGE_COLOURS.gold,
      band: REVENGE_COLOURS.black,
    },
  },
  ...sailFun(),
];

// ---------------------------------------------------------------------------

export const revenge: ShipSpec = {
  id: "revenge",
  name: "Queen Anne's Revenge",
  year: 1718,
  lbp: LBP,
  loa: REVENGE_HULL_LENGTH,
  beam: BEAM,
  depth: UPPER,
  draught: DRAUGHT,
  displacementT: REVENGE_DISPLACEMENT_T,
  // Under sail (ours).
  serviceSpeedKn: 6,
  kg: round(REVENGE_KM - REVENGE_GM, 0.001),
  lcg: LCG,
  tcg: 0,
  stations: STATIONS,
  sheerZ: revengeSheerZ,
  sheerRefDeck: "Upper",
  superstructure: REVENGE_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: SEAMS,
  girder: { hogMaxNm: 3e8, sagMaxNm: 3e8 },
  scripted: REVENGE_TIMES.boats.map((t, index) => ({
    t,
    kind: "boat-lowered" as const,
    index,
  })),
  funnels: [],
  sailMasts: [
    { x: 9.4, topZ: 29.5 },
    { x: -0.8, topZ: 33 },
    { x: -9.0, topZ: 24 },
  ],
  decks: REVENGE_DECKS,
  portholes: REVENGE_GUNPORTS,
  seaDepthM: REVENGE_SANDBAR.floorM,
  clockStartS: REVENGE_CLOCK_START_S,
  cause: "sandbar",
  sandbar: REVENGE_SANDBAR,
  seabed: sandbarFloor(REVENGE_SANDBAR),
  preRollS: 40,
  headway: {
    startMs: REVENGE_SANDBAR.speedMs,
    path: sandbarPath(REVENGE_SANDBAR),
    ploughs: true,
  },
  gash: { side: "port", zLow: 0.35, zHigh: 1.1, areaM2: 0.2 },
  heel: { wind: REVENGE_WIND },
  // Off the bar and full, she leans over to port on the channel's sand
  // and lies there (ours).
  aground: {
    restDeg: 21,
    minListDeg: 1.5,
    paceFromStart: true,
    pace: [
      [0, 1],
      [10, 5],
      [24, 13],
      [36, 19],
      [44, 21],
    ],
  },
  endS: 900,
  bowPloughM: 0.6,
  liveries: REVENGE_LIVERIES,
};
