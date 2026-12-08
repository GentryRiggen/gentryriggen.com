import { empress } from "./empress";
import { linerFunOnly } from "./funPaints";
import type { Compartment, HullStation, Livery, ShipSpec } from "./types";

/**
 * SS Storstad, the Norwegian collier that struck the Empress of Ireland
 * (spec R6). A ship of the game with no wreck of her own (`noWreck`, as
 * the Icon of the Seas): her default story is the Empress's night, where
 * the blow swaps and the Empress strikes her (R9, `crossover`). In the
 * Empress's story and in ram mode she is the rammer.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-07-shipwreck-empress-
 * design.md): Lord Mersey's report [Inq1]; Wikipedia, "SS Storstad" [WS];
 * Tyne Built Ships [TBS].
 *
 * Her particulars [Inq1] [WS]: Armstrong Whitworth, 1910, on the
 * Isherwood longitudinal system; 440 ft between perpendiculars
 * (134.1 m), 58.1 ft beam (17.71 m), 28 ft 8 in moulded depth (8.74 m,
 * to her upper deck); 6,028 GRT, 3,561 NRT, about 10,650 DWT (24.6 ft
 * registered depth [WS] [TBS], the hold's); laden with about 10,400 t of
 * coal, North Sydney to Montreal, at 25½ ft mean (7.77 m) [Inq1]; one
 * triple-expansion engine, three boilers, about 10 knots laden; seven
 * bulkheads, eight compartments, the collision bulkhead about 24 ft
 * (7.3 m) behind the stem. She had a shelter deck: her stem head "above
 * the shelter deck" broke off in the collision [Inq4].
 *
 * Rulings (ours where no source gives it):
 *
 * - Her decks: the upper deck at her moulded depth [Inq1] and over it the
 *   shelter deck [Inq4], one 8 ft tween higher (ours, the usual tween):
 *   11.18 m over the keel, the top of her hull, its sides plated up to
 *   it (a shelter-decker: her 6,028 GRT is about 1,100 tons more than
 *   her registered depth gives under the tonnage deck, ours, so much of
 *   the tween was counted). Laden she has about 1 m
 *   of freeboard to the upper deck and 3.4 m to the shelter deck.
 * - Her hull: a 10-knot collier's lines (Froude number 0.14): a long
 *   parallel middle body from x −32 to +22 m, a 1.2 m bilge radius, a stem
 *   raked about 1 m over her depth with a small round forefoot, an
 *   elliptical counter 3.5 m abaft the after perpendicular: ours. Block
 *   coefficient 0.764 at 7.77 m (ours, from those lines; a laden
 *   collier's 0.75–0.8). Sheer: Lloyd's standard for her length (ours),
 *   2.74 m forward and 1.37 m aft, lowest at midships, on every deck.
 *   Her stem's top is the shelter deck's sheer, 6.2 m over her laden
 *   waterline: in the ram model her blow holes the Empress to 14.4 m over
 *   the Empress's keel (the inquiry's 46 ft hole, to 14.3 m).
 * - Mass: what her hull displaces at 7.77 m in sea water, 14,460 t
 *   (her 10,650 DWT and a light ship of about 3,800 t, the shelter deck's
 *   steel in it), its centre over the centre of buoyancy (no trim). KG
 *   6.17 m for a GM of 0.9 m (ours: a collier laden with coal low in her
 *   holds; the shelter deck changes nothing under her waterline).
 * - Subdivision (ours but the collision bulkhead): from forward, the fore
 *   peak, holds 1 and 2, the boiler room, the engine room, holds 3 and 4,
 *   the after peak (her "No. 5 hold" [WS] suggests five hatches over
 *   these four holds). Her bulkheads to the upper deck, the shelter
 *   deck's tween open over them; the collision bulkhead alone to the
 *   shelter deck (Lloyd's practice for a shelter-decker). The holds full
 *   of coal: permeability 0.35 (ours, bulk coal's voids).
 * - Layout (R6, ours, unsourced): on the shelter deck a short forecastle
 *   round her stem head, a bridge house amidships over the boiler room
 *   with one funnel just abaft it, and a deckhouse aft inboard of her
 *   side; each one tier (8 ft).
 * - Her story's sea, place and time are the Empress's (never played as
 *   her own: `specFor` sends her to the Empress's story).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

const FT = 0.3048;
const LBP = round(440 * FT, 0.01); // 134.11
const HALF_LBP = LBP / 2; // 67.06
const BEAM = round(58.1 * FT, 0.01); // 17.71
const HALF_BEAM = BEAM / 2;
/** Moulded depth to the upper deck amidships [Inq1]. */
const DECK_UPPER = round((28 + 8 / 12) * FT, 0.01); // 8.74
/** Her shelter deck [Inq4], one 8 ft tween over the upper deck (ours):
 *  the top of her hull, the side plated up to it. */
const TIER = round(8 * FT, 0.01); // 2.44
const DECK_SHELTER = round(DECK_UPPER + TIER, 0.01); // 11.18
/** Laden, 25½ ft mean [Inq1]. */
const DRAUGHT = round(25.5 * FT, 0.01); // 7.77
/** Her stem's rake: about 1 m over her depth (ours). */
const STEM_RAKE = 0.1;
/** The counter's end, abaft the after perpendicular (ours). */
const COUNTER_M = 3.5;
const STERN_X = round(-HALF_LBP - COUNTER_M, 0.01);

/** Lloyd's standard sheer for 440 ft (ours): 0.2 L + 20 in forward, half
 *  that aft. */
const SHEER_FWD = round((0.2 * 440 + 20) * 0.0254, 0.01); // 2.74
const SHEER_AFT = round(SHEER_FWD / 2, 0.01); // 1.37

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

function sheerShape(x: number): number {
  const u = Math.min(1.2, Math.abs(x) / HALF_LBP);
  return (x >= 0 ? SHEER_FWD : SHEER_AFT) * u * u;
}

/** The forecastle's and bridge house's decks: one tier (8 ft) over the
 *  shelter deck (ours). */
const DECK_ISLAND = round(DECK_SHELTER + TIER, 0.01); // 13.62
/** A 4 ft 6 in double bottom (ours). */
const TANK_TOP = round(4.5 * FT, 0.01); // 1.37

export const STORSTAD_DECKS = [
  { name: "Forecastle", z: DECK_ISLAND },
  { name: "Bridge", z: DECK_ISLAND },
  { name: "Shelter", z: DECK_SHELTER },
  { name: "Upper", z: DECK_UPPER },
  { name: "Tank top", z: TANK_TOP },
];

/** The shelter deck's edge: the top of her hull. */
function storstadSheerZ(x: number): number {
  return DECK_SHELTER + sheerShape(x);
}

function deckZ(deck: number, x: number): number {
  return round(deck + sheerShape(x), 0.01);
}

// ---------------------------------------------------------------------------
// Hull form (header): a full collier.

const PARALLEL_FWD = 22;
const PARALLEL_AFT = -32;
const BILGE_R = 1.2;
const COUNTER_LOW = 7.6; // the run ends at the sternpost below this height
const COUNTER_HIGH = 9.6; // and at the counter's end above this one
const STEM_X = round(
  HALF_LBP + STEM_RAKE * (storstadSheerZ(HALF_LBP) - DRAUGHT),
  0.01
);

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Forward end of the hull at height z (the stem through the forward
 *  perpendicular at her waterline, raked, a small round forefoot). */
function stemX(z: number): number {
  const rake = HALF_LBP + STEM_RAKE * (z - DRAUGHT);
  if (z >= 2) return rake;
  const u = 1 - z / 2;
  return rake - 1.5 * u * u;
}

function sternX(z: number): number {
  return -HALF_LBP - COUNTER_M * smoothstep(COUNTER_LOW, COUNTER_HIGH, z);
}

function bilge(z: number): number {
  if (z >= BILGE_R) return 1;
  const d = BILGE_R - z;
  return (
    (HALF_BEAM - BILGE_R + Math.sqrt(BILGE_R * BILGE_R - d * d)) / HALF_BEAM
  );
}

/** Fullness exponent p of the ends' half-breadth, 1 - u^p. */
const ENTRANCE_P = [1.3, 2.4, 3.0];
const RUN_P = [0.9, 2.0, 2.8];
function fullness(p: readonly number[], z: number): number {
  return (
    p[0] +
    (p[1] - p[0]) * smoothstep(0, DRAUGHT, z) +
    (p[2] - p[1]) * smoothstep(DRAUGHT, DECK_SHELTER + SHEER_FWD, z)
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
  0, 0.01, 0.035, 0.07, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1,
];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const stations: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = STERN_X + ((STEM_X - STERN_X) * i) / (STATION_COUNT - 1);
    const top = storstadSheerZ(x);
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
// Watertight subdivision (header): seven bulkheads to the upper deck.

/** Her bulkheads' x, collision (No. 1) to the after peak's (No. 7). */
export const STORSTAD_BH = {
  // 24 ft behind the stem at her waterline [Inq1].
  1: round(stemX(DRAUGHT) - 7.3, 0.01), // 59.76
  2: 32, // hold 1 | hold 2 (ours)
  3: 6, // hold 2 | boiler room
  4: -10, // boiler room | engine room
  5: -22, // engine room | hold 3
  6: -44, // hold 3 | hold 4
  7: -60, // hold 4 | after peak
} as const;
const BH = STORSTAD_BH;

/** Bunker coal in her holds: bulk coal's voids (ours). */
const HOLD_PERMEABILITY = 0.35;

/** Top of a bulkhead at x: the upper deck there, the shelter deck's tween
 *  running over them; the collision bulkhead alone to the shelter deck
 *  (`COLLISION_TOP`): Lloyd's practice for a shelter-decker (ours). */
function topAt(x: number): number {
  return deckZ(DECK_UPPER, x);
}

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

const hold = { permeability: HOLD_PERMEABILITY };
const COLLISION_TOP = deckZ(DECK_SHELTER, BH[1]);
const COMPARTMENTS: Compartment[] = [
  {
    ...compartment("aft-peak", "Steering room", "stern", STERN_X, BH[7]),
    aftBulkheadTopZ: round(storstadSheerZ(STERN_X), 0.01),
  },
  compartment("hold4", "Hold 4", "hold", BH[7], BH[6], hold),
  compartment("hold3", "Hold 3", "hold", BH[6], BH[5], hold),
  compartment("engine", "Engine room", "engine", BH[5], BH[4]),
  compartment("boiler", "Boiler room", "boiler", BH[4], BH[3]),
  compartment("hold2", "Hold 2", "hold", BH[3], BH[2], hold),
  {
    ...compartment("hold1", "Hold 1", "hold", BH[2], BH[1], hold),
    fwdBulkheadTopZ: COLLISION_TOP,
  },
  {
    ...compartment("fore-peak", "Front peak", "peak", BH[1], STEM_X),
    aftBulkheadTopZ: COLLISION_TOP,
    fwdBulkheadTopZ: round(storstadSheerZ(STEM_X), 0.01),
  },
];

// ---------------------------------------------------------------------------
// Her houses on the shelter deck (R6, ours): a short forecastle round
// the stem head (it stood above the shelter deck [Inq4]), the bridge house
// amidships over the boiler room and a deckhouse aft, inboard of her side.

const FORECASTLE_AFT = 56;
const BRIDGE_FWD = 14;
const BRIDGE_AFT = -6;
const AFT_HOUSE_FWD = -46;
const AFT_HOUSE_AFT = -58;
const SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    fromX: AFT_HOUSE_AFT,
    toX: AFT_HOUSE_FWD,
    topZ: deckZ(DECK_ISLAND, (AFT_HOUSE_AFT + AFT_HOUSE_FWD) / 2),
    halfBreadthM: 5,
  },
  {
    fromX: BRIDGE_AFT,
    toX: BRIDGE_FWD,
    topZ: deckZ(DECK_ISLAND, (BRIDGE_AFT + BRIDGE_FWD) / 2),
  },
  {
    fromX: FORECASTLE_AFT,
    toX: STEM_X,
    topZ: deckZ(DECK_ISLAND, (FORECASTLE_AFT + STEM_X) / 2),
  },
];

/** Her one funnel, just abaft the bridge house over the boiler room's
 *  uptakes (ours). */
const FUNNEL_X = -8;

/**
 * Her paint (R12): a black hull with a red boot-top, a white bridge
 * house and a black funnel (her owner's marks unsourced, and no logos).
 * One paint just for fun (R12): the liners' wartime grey, which ships of
 * her kind wore in the war (not a paint of hers we know of).
 */
const BLACK = 0x121315;
export const STORSTAD_LIVERIES: readonly Livery[] = [
  {
    id: "collier-1914",
    label: "Her collier's colours, 1914",
    year: 1914,
    default: true,
    sources: [
      "The spec's R12 (ours: no colour source): black hull, red boot topping, white bridge house, black funnel",
    ],
    swatches: [BLACK, 0x6a2419],
    funnelPaint: { funnel: BLACK, top: BLACK },
    look: { hull: BLACK, funnel: BLACK, top: BLACK },
  },
  ...linerFunOnly(["fun-war-grey"], "collier-1914"),
];

export const storstad: ShipSpec = {
  id: "storstad",
  name: "Storstad",
  year: 1910,
  lbp: LBP,
  loa: round(STEM_X - STERN_X, 0.01),
  beam: BEAM,
  depth: DECK_SHELTER,
  draught: DRAUGHT,
  // What her hull displaces at 7.77 m in sea water (header).
  displacementT: 14460,
  // About 10 knots laden [WS]: what she rams at.
  serviceSpeedKn: 10,
  // GM 0.9 m over this hull's KM (header, ours).
  kg: 6.17,
  lcg: -0.76,
  tcg: 0,
  stations: buildStations(),
  sheerZ: storstadSheerZ,
  sheerRefDeck: "Shelter",
  superstructure: SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  // No wreck of her own (R6): nothing opened, nothing scripted; the
  // Empress's river and time as placeholders (never played: `specFor`
  // sends her to the Empress's story).
  realNight: [],
  noWreck: { story: "empress" },
  // A riveted collier's section of her size (ours).
  girder: { hogMaxNm: 1.3e9, sagMaxNm: 1.2e9 },
  scripted: [],
  funnels: [
    {
      x: FUNNEL_X,
      baseZ: round(deckZ(DECK_ISLAND, FUNNEL_X), 0.01),
      // About 10 m over her bridge deck (ours). Look only.
      topZ: round(deckZ(DECK_ISLAND, FUNNEL_X) + 10, 0.01),
      dummy: false,
    },
  ],
  decks: STORSTAD_DECKS,
  funnelPaint: STORSTAD_LIVERIES[0].funnelPaint,
  liveries: STORSTAD_LIVERIES,
  seaDepthM: empress.seaDepthM,
  clockStartS: empress.clockStartS,
  cause: "collision",
};
