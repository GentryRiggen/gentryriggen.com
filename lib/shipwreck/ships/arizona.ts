import { warshipFun } from "./funPaints";
import type {
  BombSpec,
  BulkheadDoor,
  Compartment,
  HullStation,
  Livery,
  Opening,
  ShipSpec,
} from "./types";

/**
 * USS Arizona (BB-39), a Pennsylvania-class battleship (1916, rebuilt
 * 1929–31), and the morning of 7 December 1941 at Pearl Harbor: moored at
 * the quays along Ford Island, she was bombed from the air. The air-raid
 * alarm sounded at about 7:55 AM; she took near misses, and at 8:06 AM an
 * armour-piercing bomb (a 41 cm shell made into a 797 kg bomb) struck near
 * her No. 2 turret. About seven seconds later her forward magazines
 * exploded. The blast tore her forward hull open, and she settled on the
 * harbour bottom, upright, her decks awash, and burned for two days.
 * 1,177 of the 1,512 men aboard were lost. Her wreck is a war grave and
 * the USS Arizona Memorial (1962) stands across it.
 *
 * No rule sinks her: the blast's holes (stated areas, R4) and her open
 * watertight doors (a Sunday morning in port, R5) let the harbour in, and
 * the floor (R6) stops her. The words keep it calm: planes and bombs are
 * shown, never people (the design, docs/superpowers/specs/2026-12-07-
 * shipwreck-arizona-design.md).
 *
 * Sources: Wikipedia, "USS Arizona (BB-39)" [WP-A] and "USS Arizona
 * Memorial" [WP-M]. Every number not in them is a ruling with its range
 * here (R1–R9) and in the sim README ("The Arizona's data and sources").
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Overall, 608 ft [WP-A]. */
const LOA = 185.3;
/** Between perpendiculars: her 600 ft waterline (R1, ours: LOA less her
 *  cruiser stern's overhang, 2–3 m). */
const LBP = 182.9;
/** Beam over her torpedo bulges (R1, ours: 97 ft at the waterline as built
 *  [WP-A]; the 1929–31 bulges added about 9 ft, 106 ft in all). */
const BEAM = 32.4;
const HALF = BEAM / 2;
/** Her draught in 1941 (R2, ours 8.9–9.6 m: 29 ft 3 in at deep load as
 *  built [WP-A], deeper after her rebuild's weight). */
export const DRAUGHT = 9.3;
/** Her displacement on trials after the rebuild, 37,654 long tons [WP-A]. */
export const DISPLACEMENT_T = 38258;
/** Keel to her main deck at the side amidships (R1, ours 12.5–14 m). */
const DEPTH = 13.0;

// ---------------------------------------------------------------------------
// Decks (R1, ours: no deck plan with heights was found): her main deck
// 13.0 m over the keel amidships, the decks under it about 2.4 m apart to
// her hold over a 1.6 m double bottom; the superstructure deck (her
// secondary guns' deck after the rebuild [WP-A]) 3.2 m over the main deck
// and the bridge decks over that.

export const ARIZONA_DECKS: { name: string; z: number }[] = [
  { name: "Bridge", z: 22.0 },
  { name: "Superstructure", z: 16.2 },
  { name: "Main", z: DEPTH },
  { name: "Second", z: 10.6 },
  { name: "Third", z: 8.2 },
  { name: "First platform", z: 5.8 },
  { name: "Second platform", z: 3.4 },
  { name: "Hold", z: 1.6 },
];
const deckAt = (name: string) => ARIZONA_DECKS.find((d) => d.name === name)!.z;
const SUPER_Z = deckAt("Superstructure");
const BRIDGE_Z = deckAt("Bridge");

// ---------------------------------------------------------------------------
// Hull (R1, ours: no lines plan is public). A battleship's full hull: a long
// parallel middle body, her bulges full at the waterline (block
// coefficient about 0.68 from 38,258 t on 182.9 × 32.4 × 9.3 m in sea
// water), a plain upright stem and a rounded cruiser stern.

const AP_X = -LBP / 2;
const FP_X = LBP / 2;
/** The cruiser stern's overhang aft of the rudder post. */
export const STERN_X = round(AP_X - (LOA - LBP), 0.01);
/** The stem's top (an upright stem: at the forward perpendicular). */
export const STEM_X = round(STERN_X + LOA, 0.01);
const MID_AFT_X = -48;
const MID_FWD_X = 30;
/** The run: the bottom rises from here aft to the stern's foot. */
const RUN_X = -70;
const STERN_FOOT_Z = 6.0;
/** The forefoot: the bottom rounds up into the stem from here. */
const FOREFOOT_X = 80;

/**
 * Her main deck's edge (`sheerZ`, R1 from her photographs): level
 * amidships at 13.0 m, rising 3.2 m to the stem and 0.6 m to the stern.
 */
export function arizonaSheerZ(x: number): number {
  if (x > 10) return DEPTH + 3.2 * ((x - 10) / (STEM_X - 10)) ** 2;
  if (x < -50) return DEPTH + 0.6 * ((-50 - x) / (-50 - STERN_X)) ** 2;
  return DEPTH;
}

function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - STERN_X);
    return STERN_FOOT_Z * u ** 1.8;
  }
  if (x > FOREFOOT_X) {
    const u = (x - FOREFOOT_X) / (STEM_X - FOREFOOT_X);
    return (arizonaSheerZ(STEM_X) - 1) * u ** 2.2;
  }
  return 0;
}

const FWD_POWER = 1.7;
const AFT_POWER = 1.5;
const AFT_TAPER = 0.72;
const FULL_MID = 3.2;
const FULL_END = 2.2;

function waterlineHB(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return HALF;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_X + 0.5 - MID_FWD_X));
    return HALF * (1 - u ** FWD_POWER);
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return HALF * (1 - AFT_TAPER * u ** AFT_POWER);
}

/** Main-deck half-breadth: a little inside the bulges amidships (her
 *  tumblehome over them), fining to the stem and the round stern. */
function deckHB(x: number): number {
  const inside = HALF - 1.6;
  if (x <= MID_FWD_X) {
    if (x >= MID_AFT_X) return inside;
    const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
    return inside * Math.sqrt(Math.max(0.05, 1 - u ** 2.6));
  }
  const u = Math.min(1, (x - MID_FWD_X) / (STEM_X - MID_FWD_X));
  return inside * Math.sqrt(Math.max(0, 1 - u ** 2.2));
}

function fullness(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return FULL_MID;
  const u =
    x > MID_FWD_X
      ? Math.min(1, (x - MID_FWD_X) / (FP_X - MID_FWD_X))
      : Math.min(1, (MID_AFT_X - x) / (MID_AFT_X - AP_X));
  return FULL_MID - (FULL_MID - FULL_END) * u;
}

const Z_LEVELS = [0, 0.2, 0.5, 1, 1.7, 2.6, 3.8, 5.2, 6.8, 8.2, DRAUGHT, 11];

function buildStations(): HullStation[] {
  const n = 61;
  const out: HullStation[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = round(STERN_X + ((STEM_X - STERN_X) * i) / (n - 1), 0.01);
    const top = arizonaSheerZ(x);
    const zb = Math.min(bottomZ(x), top - 0.5);
    const wl = waterlineHB(x);
    const dk = deckHB(x);
    const k = fullness(x);
    // The widest point: the bulges at the waterline.
    const zs = Math.min(top, Math.max(DRAUGHT, zb + 2));
    const zs0 = [
      zb,
      ...Z_LEVELS.filter((z) => z > zb + 0.05 && z < top - 0.05),
    ];
    if (zs > DRAUGHT && zs < top && !zs0.includes(zs)) zs0.push(zs);
    zs0.push(top);
    zs0.sort((a, b) => a - b);
    const offsets: [number, number][] = [];
    for (const z of zs0) {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        const u = (z - zs) / (top - zs);
        hb = wl + (Math.min(dk, wl) - wl) * Math.min(1, Math.max(0, u));
      }
      offsets.push([round(z, 0.001), round(Math.max(0, hb), 0.001)]);
    }
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Watertight subdivision (R3, ours: no published plan was found): ten
// spaces, bulkheads at her turrets' magazines and her machinery, every
// bulkhead to the main deck: her armoured second deck (10.6 m) closed each
// space's top, which the sim cannot model, so the bulkheads stand to the
// deck over it (with the second deck as their tops she spilled forward to
// aft on any trim and rolled over in ram mode). Her four turrets [WP-A]: No. 1 and No. 2 forward (No. 2
// superfiring), No. 3 and No. 4 aft (No. 3 superfiring), each over its
// magazines and shell rooms.

const BULKHEAD_Z = deckAt("Main");
const COMP: readonly [
  id: string,
  label: string,
  kind: Compartment["kind"],
  toX: number,
][] = [
  ["steering", "Steering gear", "stern", -78],
  ["mag4", "Turret 4 magazine", "hold", -60],
  ["mag3", "Turret 3 magazine", "hold", -42],
  ["engines", "Engine rooms", "engine", -16],
  ["boilers-aft", "After boiler room", "boiler", 4],
  ["boilers-fwd", "Forward boiler room", "boiler", 24],
  ["mag2", "Turret 2 magazine", "hold", 44],
  ["mag1", "Turret 1 magazine", "hold", 62],
  ["stores", "Forward stores", "hold", 78],
  ["fore-peak", "Fore peak", "peak", STEM_X],
];
/** Magazines and shell rooms: packed full (ours, 0.6–0.8). */
const MAGAZINE_PERMEABILITY = 0.7;

function buildCompartments(): Compartment[] {
  const out: Compartment[] = [];
  let from = STERN_X;
  COMP.forEach(([id, label, kind, toX], i) => {
    out.push({
      id,
      label,
      kind,
      fromX: from,
      toX,
      aftBulkheadTopZ: i === 0 ? arizonaSheerZ(STERN_X) : BULKHEAD_Z,
      fwdBulkheadTopZ:
        i === COMP.length - 1
          ? arizonaSheerZ(STEM_X)
          : i === COMP.length - 2
            ? arizonaSheerZ(toX)
            : BULKHEAD_Z,
      ...(id.startsWith("mag") ? { permeability: MAGAZINE_PERMEABILITY } : {}),
    });
    from = toX;
  });
  return out;
}
const COMPARTMENTS = buildCompartments();
const compOf = (id: string) => COMPARTMENTS.find((c) => c.id === id)!;
const mid = (c: { fromX: number; toX: number }) =>
  round((c.fromX + c.toX) / 2, 0.01);

// ---------------------------------------------------------------------------
// Her superstructure (R1 from her photographs after the rebuild): the
// superstructure deck's house amidships (her 5-inch guns, the boats and
// the funnel's casing), the bridge and conning tower forward round her
// foremast, the after house round her mainmast.

export const ARIZONA_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "upper",
    fromX: -34,
    toX: 30,
    topZ: SUPER_Z,
    halfBreadthM: 13.5,
  },
  {
    id: "bridge",
    fromX: 14,
    toX: 30,
    baseZ: SUPER_Z,
    topZ: BRIDGE_Z,
    halfBreadthM: 6,
  },
  {
    id: "after-house",
    fromX: -30,
    toX: -16,
    baseZ: SUPER_Z,
    topZ: 19.4,
    halfBreadthM: 5,
  },
];

/**
 * Where her parts stand along her, from her Booklet of General Plans
 * [NARA 75840422, outboard profile; 75840424, decks] (the model and the
 * scene read them). Her upper deck runs from the stem back to frame 90
 * (x −17), a deck over the main deck, and turrets 1 and 2 stand on it.
 * Turrets 3 and 4 are drawn 7 to 10 m aft of the plans' places (ours), so
 * each still stands over its magazine in the sim's spaces.
 */
export const ARIZONA_TURRETS = [
  { id: 1, x: 48.4, deckZ: SUPER_Z, raised: false },
  { id: 2, x: 34.2, deckZ: SUPER_Z, raised: true },
  { id: 3, x: -44.5, deckZ: DEPTH, raised: true },
  { id: 4, x: -60.5, deckZ: arizonaSheerZ(-60.5), raised: false },
] as const;
export const ARIZONA_BREAK_X = -17;
/** Her tripod masts [WP-A]: the foremast over her bridge, the mainmast aft
 *  of the funnel, each with its three-tier fighting top (its foot's height
 *  and the masthead's from the outboard profile). */
export const ARIZONA_MASTS = {
  fore: { x: 16, topZ: 52, fightingTopZ: 39.4 },
  main: { x: -23.5, topZ: 54, fightingTopZ: 39.2 },
} as const;

/** One funnel (its place and height from the outboard profile). */
const FUNNELS: ShipSpec["funnels"] = [
  { x: 5, baseZ: SUPER_Z, topZ: 33, dummy: false },
];

// ---------------------------------------------------------------------------
// The raid (R4, R7). The alarm at about 7:55 AM [WP-A] is shown t = 0.
// Formations of planes pass over her from then (scene); three near misses
// [WP-A] burst close beside her before the big bomb (ours: their times
// and places), each springing a few of her plates (a small leak, ours
// 0.01–0.05 m²). At 8:06 AM [WP-A] the armour-piercing bomb strikes near
// turret 2, and about seven seconds later [WP-A] her forward magazines
// explode.

const at = (h: number, m: number, s = 0) => (h - 7) * 3600 + (m - 55) * 60 + s;
/** The big bomb (8:06 AM) and the magazines (seven seconds later). */
export const ARIZONA_HIT_T = at(8, 6);
export const ARIZONA_BLAST_T = ARIZONA_HIT_T + 7;
/** Each near miss's sprung plates (m², ours). */
export const NEAR_MISS_LEAK_M2 = 0.03;

const NEAR_MISSES: BombSpec["nearMisses"] = [
  { t: at(8, 0, 30), x: -58, side: "starboard", offM: 12 },
  { t: at(8, 3), x: 12, side: "starboard", offM: 9 },
  { t: at(8, 5), x: 66, side: "port", offM: 14 },
];

const NEAR_MISS_LEAKS: Opening[] = NEAR_MISSES.map((n) => {
  const c = COMPARTMENTS.find((k) => n.x >= k.fromX && n.x < k.toX)!;
  return {
    compartmentId: c.id,
    areaM2: NEAR_MISS_LEAK_M2,
    zLow: 3.0,
    zHigh: 5.0,
    x: n.x,
    side: n.side,
    t: n.t,
  };
});

/**
 * The magazines' blast (R4, ours: [WP-A] says only that the forward part
 * of the ship collapsed): her side and bottom torn open about turret 2's
 * magazines, turret 1's and the forward boiler room, both sides, from the
 * keel nearly to the waterline. Areas are a calibration (R4, README): the
 * blast's holes are far larger than any torpedo's, so the sea is in at
 * once; how fast she settles is her doors' (below).
 */
export const BLAST_M2 = {
  mag2: 36,
  mag1: 24,
  "boilers-fwd": 12,
  stores: 8,
} as const;
const BLAST: Opening[] = (
  Object.entries(BLAST_M2) as [keyof typeof BLAST_M2, number][]
).flatMap(([id, area]) =>
  (["starboard", "port"] as const).map((side) => ({
    compartmentId: id,
    areaM2: round(area / 2, 0.01),
    zLow: 0.4,
    zHigh: 7.5,
    x: mid(compOf(id)),
    side,
    t: ARIZONA_BLAST_T,
  }))
);

/**
 * Her doors (R5). The blast tore the bulkheads either side of turret 2's
 * magazines (`damage`, only with the blast). Her other watertight doors
 * stood open on a Sunday morning in harbour (ours: ships in port kept
 * many fittings open; each 1.0–3.5 m², a calibration so she settles in
 * about nine minutes, README). No What if shuts them.
 */
export const OPEN_DOOR_M2 = 3.0;
const TEAR_M2 = 10;

function bulkheadX(aftId: string): number {
  return compOf(aftId).toX;
}

function door(
  aftId: string,
  fwdId: string,
  kind: BulkheadDoor["kind"],
  areaM2: number
): BulkheadDoor {
  return {
    id: `${aftId}-${fwdId}`,
    aftId,
    fwdId,
    x: bulkheadX(aftId),
    zLow: kind === "damage" ? 1.6 : 1.8,
    zHigh: kind === "damage" ? 8.2 : 3.8,
    areaM2,
    kind,
  };
}

const DOORS: BulkheadDoor[] = [
  door("steering", "mag4", "door", OPEN_DOOR_M2),
  door("mag4", "mag3", "door", OPEN_DOOR_M2),
  door("mag3", "engines", "door", OPEN_DOOR_M2),
  door("engines", "boilers-aft", "door", OPEN_DOOR_M2),
  door("boilers-aft", "boilers-fwd", "door", OPEN_DOOR_M2),
  door("boilers-fwd", "mag2", "damage", TEAR_M2),
  door("mag2", "mag1", "damage", TEAR_M2),
];

export const ARIZONA_BOMB: BombSpec = {
  hitT: ARIZONA_HIT_T,
  hitX: ARIZONA_TURRETS[1].x,
  side: "starboard",
  blastT: ARIZONA_BLAST_T,
  spot: "mag2",
  magazines: ["mag1", "mag2", "mag3", "mag4"],
  // A big bomb anywhere else (ours): through her decks, bursting low in
  // the space and opening her bottom.
  hole: { areaM2: 4, zLow: 0.4, zHigh: 2.4 },
  nearMisses: NEAR_MISSES,
  // Formations over the harbour (ours, from the alarm on): the big bomb's
  // formation is the last before it.
  passes: [at(7, 56), at(7, 59, 30), at(8, 2, 30), at(8, 5, 40)],
};

// ---------------------------------------------------------------------------
// Paints (R8, from her photographs: no written colour source). In 1941:
// Measure 1, dark grey all over below her funnel's top and light grey
// above it. As commissioned in 1916: the navy's peacetime light grey.

const MEASURE_1 = 0x4f555c;
const LIGHT_GREY = 0x8c9298;
const PEACE_GREY = 0x9a9fa3;

export const ARIZONA_LIVERIES: readonly Livery[] = [
  {
    id: "dark-grey-1941",
    label: "Her dark grey, 1941",
    year: 1941,
    default: true,
    sources: [
      "Photographs of her in 1941 (no written colour source, R8): US Navy Measure 1, dark grey below the funnel top, light grey above",
    ],
    swatches: [MEASURE_1, LIGHT_GREY],
    funnelPaint: { funnel: MEASURE_1, top: 0x1e2023 },
    look: { hull: MEASURE_1, funnel: MEASURE_1, top: 0x1e2023 },
  },
  {
    id: "light-grey-1916",
    label: "Her light grey, 1916",
    year: 1916,
    sources: [
      "Photographs of her as commissioned, 1916 (no written colour source, R8): the US Navy's peacetime light grey all over",
    ],
    swatches: [PEACE_GREY, 0x6c7176],
    funnelPaint: { funnel: PEACE_GREY, top: 0x1e2023 },
    look: { hull: PEACE_GREY, funnel: PEACE_GREY, top: 0x1e2023 },
  },
  ...warshipFun("dark-grey-1941"),
];

/**
 * Her condition that morning (R2, ours): 38,258 t at 9.3 m; KG 12.6 m, so
 * GM about 2.5 m upright (a battleship's 2–3 m). Moored: no way, no drift.
 */
export const KG_1941 = 12.6;
/** About 40 ft of water and soft mud at her berth (R6, ours 12–14 m: her
 *  main deck awash on the bottom, as the wreck lies). */
const SEA_DEPTH_M = 13.2;

export const arizona: ShipSpec = {
  id: "arizona",
  name: "Arizona",
  year: 1916,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DEPTH,
  draught: DRAUGHT,
  displacementT: DISPLACEMENT_T,
  // Her speed after the rebuild, 20.7 knots on trials [WP-A] (ram mode).
  serviceSpeedKn: 21,
  kg: KG_1941,
  lcg: -4,
  stations: STATIONS,
  sheerZ: arizonaSheerZ,
  sheerRefDeck: "Main",
  superstructure: ARIZONA_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: [...NEAR_MISS_LEAKS, ...BLAST],
  // A battleship's girder, far stronger than she needed here: she did not
  // break (ours).
  girder: { hogMaxNm: 25e9, sagMaxNm: 25e9 },
  scripted: [],
  funnels: FUNNELS,
  decks: ARIZONA_DECKS,
  seaDepthM: SEA_DEPTH_M,
  clockStartS: 7 * 3600 + 55 * 60,
  cause: "bomb",
  doors: DOORS,
  bomb: ARIZONA_BOMB,
  // Her power and pumps went with the blast (ours): none.
  pumpsM3s: 0,
  // The raid's end: by then she has settled on the bottom, or (What if)
  // floats at her berth (ours, 30 minutes after the alarm).
  endS: at(8, 25),
  funnelPaint: ARIZONA_LIVERIES[0].funnelPaint,
  liveries: ARIZONA_LIVERIES,
};

/** For the data tests. */
export { compOf as arizonaComp };
