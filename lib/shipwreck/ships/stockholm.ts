import { doria } from "./doria";
import { linerFun } from "./funPaints";
import type { Compartment, HullStation, Livery, ShipSpec } from "./types";

/**
 * MS Stockholm (1948), the Swedish American Line's motor liner that struck
 * the Andrea Doria (the Doria spec's R7). A ship of the game with no wreck
 * of her own (`noWreck`, as the Storstad): her default story is the
 * Doria's night, where the blow swaps and the Doria strikes her
 * (`crossover`). In the Doria's story and in ram mode she is the rammer.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-12-shipwreck-doria-
 * design.md): Wikipedia, "MS Stockholm (1946)" [WP-St]; S. Halpern's
 * collision analysis (2008) [Hal]; andreadoria.org [ADo]; The Great Ocean
 * Liners [GOL].
 *
 * Her particulars: Götaverken, Gothenburg, launched 1946, maiden voyage
 * 1948; 160 m overall, 21 m beam, 7.9 m draught, 12,165 GRT [WP-St]
 * (Halpern: 525 ft, 69 ft, 25 ft [Hal]); 17 knots service [WP-St], 18.5
 * knots at the blow [Hal]. Her bow ice-strengthened, built to follow an
 * icebreaker [ADo]. After the blow: her bow crushed (about 75 ft by
 * [ADo]), down by the head 3 ft 7 in and 4° to starboard [Hal] [ADo]; she
 * reached New York under her own power [WP-St].
 *
 * Rulings (ours where no source gives it):
 *
 * - Her hull: a 1940s motor liner's lines lofted to her size: 150 m
 *   between perpendiculars (ours), a raked stem 6 m ahead of the forward
 *   perpendicular at her forecastle (ours: "sharply raked" [WP-AD]) and a
 *   cruiser stern to 160 m overall [WP-St]; an 18-knot entrance and run
 *   (Froude number 0.25), parallel middle body from x −16 to +10 m, a
 *   1.4 m bilge radius. Sheer (ours): 3.6 m forward, 1.4 m aft.
 * - Her decks (ours, 2.6–2.8 m apart): the tank top 1.4 m over the keel,
 *   the Lower and Main Decks (the Main Deck her bulkhead deck, 10.2 m,
 *   2.3 m over her waterline), the Upper Deck 12.8 m, the top of her
 *   hull; the Promenade and Boat Decks in her houses. Her stem head is the
 *   Upper Deck's sheer at her stem, 8.5 m over her waterline (the ram
 *   model's stand-in had 9 m).
 * - Mass: what her hull displaces at 7.9 m in sea water (ours, none is
 *   published), its centre over the centre of buoyancy; KG for a GM of
 *   1.0 m (ours).
 * - Subdivision (ours): eight compartments, the collision bulkhead 9 m
 *   behind the forward perpendicular, every bulkhead to the Main Deck.
 * - Her houses (ours, her profile): the Promenade Deck's house over most of
 *   her length and the Boat Deck's over that, one funnel amidships.
 * - Her story's sea, place and time are the Doria's (never played as her
 *   own: `specFor` sends her to the Doria's story).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

const LBP = 150; // ours
const HALF_LBP = LBP / 2;
const BEAM = 21.04; // [WP-St]
const HALF_BEAM = BEAM / 2;
const LOA = 160.08; // [WP-St]
const DRAUGHT = 7.9; // [WP-St]
const STEM_X = HALF_LBP + 6; // her stem head (ours)
const STERN_X = round(STEM_X - LOA, 0.01);

const TANK_TOP = 1.4;
const DECK_LOWER = 4.6;
const DECK_MAIN = 10.2;
const DECK_UPPER = 12.8;
const DECK_PROM = 15.4;
const DECK_BOAT = 18.0;

const SHEER_FWD = 3.6;
const SHEER_AFT = 1.4;

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

function sheerShape(x: number): number {
  const u = Math.min(1.2, Math.abs(x) / HALF_LBP);
  return (x >= 0 ? SHEER_FWD : SHEER_AFT) * u * u;
}

export const STOCKHOLM_DECKS = [
  { name: "Boat", z: DECK_BOAT },
  { name: "Promenade", z: DECK_PROM },
  { name: "Upper", z: DECK_UPPER },
  { name: "Main", z: DECK_MAIN },
  { name: "Lower", z: DECK_LOWER },
  { name: "Tank top", z: TANK_TOP },
];

/** The Upper Deck's edge: the top of her hull. */
function stockholmSheerZ(x: number): number {
  return DECK_UPPER + sheerShape(x);
}

function deckZ(deck: number, x: number): number {
  return round(deck + sheerShape(x), 0.01);
}

// ---------------------------------------------------------------------------
// Hull form (header, ours).

const PARALLEL_FWD = 10;
const PARALLEL_AFT = -16;
const BILGE_R = 1.4;
const STEM_RAKE = (STEM_X - HALF_LBP) / (DECK_UPPER + SHEER_FWD - DRAUGHT);
const CRUISER_LOW = 4;
const CRUISER_HIGH = 10;

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function stemX(z: number): number {
  const rake = HALF_LBP + STEM_RAKE * (z - DRAUGHT);
  if (z >= 2.5) return rake;
  const u = 1 - z / 2.5;
  return rake - 3 * u * u;
}

function sternX(z: number): number {
  return (
    -HALF_LBP - (-STERN_X - HALF_LBP) * smoothstep(CRUISER_LOW, CRUISER_HIGH, z)
  );
}

function bilge(z: number): number {
  if (z >= BILGE_R) return 1;
  const d = BILGE_R - z;
  return (
    (HALF_BEAM - BILGE_R + Math.sqrt(BILGE_R * BILGE_R - d * d)) / HALF_BEAM
  );
}

const ENTRANCE_P = [0.8, 1.6, 2.4];
const RUN_P = [0.7, 1.5, 2.5];
function fullness(p: readonly number[], z: number): number {
  return (
    p[0] +
    (p[1] - p[0]) * smoothstep(0, DRAUGHT, z) +
    (p[2] - p[1]) * smoothstep(DRAUGHT, DECK_UPPER + SHEER_FWD, z)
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
  0, 0.01, 0.035, 0.07, 0.12, 0.2, 0.3, 0.4, 0.5, 0.57, 0.65, 0.75, 0.87, 1,
];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const stations: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = STERN_X + ((STEM_X - STERN_X) * i) / (STATION_COUNT - 1);
    const top = stockholmSheerZ(x);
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
// Watertight subdivision (header, ours): seven bulkheads to the Main Deck.

export const STOCKHOLM_BH = {
  1: HALF_LBP - 9, // 66: collision bulkhead
  2: 44,
  3: 22,
  4: -4, // hold 3 | engine room
  5: -30, // engine room | shaft tunnel
  6: -54,
  7: -70,
} as const;
const BH = STOCKHOLM_BH;

function topAt(x: number): number {
  return deckZ(DECK_MAIN, x);
}

function compartment(
  id: string,
  label: string,
  kind: Compartment["kind"],
  fromX: number,
  toX: number
): Compartment {
  return {
    id,
    label,
    kind,
    fromX,
    toX,
    aftBulkheadTopZ: topAt(fromX),
    fwdBulkheadTopZ: topAt(toX),
  };
}

const COMPARTMENTS: Compartment[] = [
  {
    ...compartment("aft-peak", "Steering room", "stern", STERN_X, BH[7]),
    aftBulkheadTopZ: round(stockholmSheerZ(STERN_X), 0.01),
  },
  compartment("hold4", "Back hold", "hold", BH[7], BH[6]),
  compartment("shaft", "Shaft tunnel", "shaft", BH[6], BH[5]),
  compartment("engine", "Engine room", "engine", BH[5], BH[4]),
  compartment("hold3", "Hold 3", "hold", BH[4], BH[3]),
  compartment("hold2", "Hold 2", "hold", BH[3], BH[2]),
  compartment("hold1", "Hold 1", "hold", BH[2], BH[1]),
  {
    ...compartment("fore-peak", "Front peak", "peak", BH[1], STEM_X),
    fwdBulkheadTopZ: round(stockholmSheerZ(STEM_X), 0.01),
  },
];

// ---------------------------------------------------------------------------
// Her houses (header, ours).

const PROM_AFT = -60;
const PROM_FWD = 46;
const BOAT_AFT = -34;
const BOAT_FWD = 34;
const PROM_Z = deckZ(DECK_PROM, (PROM_AFT + PROM_FWD) / 2);
const SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  { fromX: PROM_AFT, toX: PROM_FWD, topZ: PROM_Z },
  {
    fromX: BOAT_AFT,
    toX: BOAT_FWD,
    baseZ: PROM_Z,
    topZ: deckZ(DECK_BOAT, (BOAT_AFT + BOAT_FWD) / 2),
    halfBreadthM: round(HALF_BEAM - 2, 0.01),
  },
];

const FUNNEL_X = -6;

/**
 * Her paint (R13): the Swedish American Line's white hull, light-yellow
 * funnel, masts, goalposts and derricks, and her name in navy on her bows
 * (the crowns on a blue disc are a logo: left off). The model
 * (`components/shipwreck/model/stockholmRecipe.ts`) draws it. Just for fun,
 * the liners' fun paints.
 */
const SAL_YELLOW = 0xf0cf5a;
const WHITE = 0xf3f3ef;
export const STOCKHOLM_LIVERIES: readonly Livery[] = [
  {
    id: "swedish-american-1956",
    label: "Her Swedish American Line colours, 1956",
    year: 1956,
    default: true,
    sources: [
      "The spec's colours row ([GOL]): white hull, light-yellow funnel; the crowns on a blue disc left off (a logo)",
    ],
    swatches: [WHITE, SAL_YELLOW],
    funnelPaint: { funnel: SAL_YELLOW, top: SAL_YELLOW },
    look: { hull: WHITE, funnel: SAL_YELLOW, top: SAL_YELLOW },
  },
  ...linerFun([], "swedish-american-1956"),
];

export const stockholm: ShipSpec = {
  id: "stockholm",
  name: "Stockholm",
  year: 1948,
  lbp: LBP,
  loa: round(STEM_X - STERN_X, 0.01),
  beam: BEAM,
  depth: DECK_UPPER,
  draught: DRAUGHT,
  // What her hull displaces at 7.9 m in sea water (header).
  displacementT: 15260,
  // 17 knots service [WP-St]: what she rams at in ram mode.
  serviceSpeedKn: 17,
  // GM 1.0 m over this hull's KM (header, ours).
  kg: 7.04,
  lcg: -1.59,
  tcg: 0,
  stations: buildStations(),
  sheerZ: stockholmSheerZ,
  sheerRefDeck: "Upper",
  superstructure: SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  // No wreck of her own: nothing opened, nothing scripted; the Doria's
  // sea and time as placeholders (never played: `specFor` sends her to
  // the Doria's story).
  realNight: [],
  noWreck: { story: "doria" },
  // A welded motor liner's section of her size (ours).
  girder: { hogMaxNm: 1.6e9, sagMaxNm: 1.5e9 },
  scripted: [],
  funnels: [
    {
      x: FUNNEL_X,
      baseZ: round(deckZ(DECK_BOAT, FUNNEL_X), 0.01),
      // About 9 m over her Boat Deck (ours). Look only.
      topZ: round(deckZ(DECK_BOAT, FUNNEL_X) + 9, 0.01),
      dummy: false,
    },
  ],
  decks: STOCKHOLM_DECKS,
  funnelPaint: STOCKHOLM_LIVERIES[0].funnelPaint,
  liveries: STOCKHOLM_LIVERIES,
  seaDepthM: doria.seaDepthM,
  clockStartS: doria.clockStartS,
  cause: "collision",
};
