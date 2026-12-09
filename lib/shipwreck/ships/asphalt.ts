import { tankerFun } from "./funPaints";
import { heritage } from "./heritage";
import type { Compartment, HullStation, Livery, ShipSpec } from "./types";

/**
 * The Atlantic Asphalt, the asphalt tanker that struck the American
 * Heritage at the Thalia Street Wharf on 13 November 2026 (spec R6, R7).
 * A ship of the game with no wreck of her own (`noWreck`, as the Storstad
 * and the Icon of the Seas): her default story is the riverboat's
 * afternoon, where the blow swaps and the American Heritage strikes her
 * (R8, `crossover`). In the riverboat's story and in ram mode she is the
 * rammer.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-08-shipwreck-heritage-
 * design.md): VesselFinder, IMO 9798428 [VF]; Wikipedia, "2026 New
 * Orleans ship collision" [WC]; Maritime Executive [MX]; her owners'
 * filing [HS]; her photographs.
 *
 * Her particulars: an asphalt/bitumen tanker built in Guangzhou in 2017,
 * 160.0 m overall, 23.5 m beam, 14,485 GT, 17,764 DWT [VF]; 6.9 m on AIS
 * that afternoon [VF], empty and in ballast, upbound to load [MX] [HS];
 * one MAN 6S40ME-B, 13.3 knots [WC]. Not found: her length between
 * perpendiculars, depth (13.2 m and 8.5 m are both given), design
 * draught, KG and tank plan.
 *
 * Rulings (the spec's R6, R7; "ours" where no source gives it):
 *
 * - Her hull: LBP 152 m (ours: her stern overhang 3 m and her bulb 5 m
 *   take the rest of the 160 m [VF]), beam 23.5 m [VF], depth 13.2 m to
 *   her main deck (ours: of the two figures, the one that fits 17,764 DWT;
 *   8.5 m cannot carry it). No sheer, no camber (a modern tanker's flat
 *   deck). Full lines (a parallel middle body from x −42 to +36 m), a
 *   2 m bilge radius, a stem raked 22° over her waterline and a bulbous
 *   bow (ours: a 2017 tanker of her size; the photographs' bow wave fits):
 *   an ellipsoid 9 m long, 2.6 m deep and 2 m in half-breadth, its middle
 *   3.6 m over the keel, its tip 80.9 m forward of midships; a transom
 *   stern over the propeller, its foot 7 m over the keel. Lines ours,
 *   from the photographs.
 * - Her draught: 6.9 m [VF], empty, her ballast tanks full ([MX]: in
 *   ballast). Her displacement is what this hull gives at 6.9 m in fresh
 *   water (the Mississippi, 1,000 kg/m³), 19,973 t, its centre over the
 *   centre of buoyancy (no trim); KG 5.98 m, GM about 3.8 m (ours: a
 *   ballasted tanker's 3–5 m).
 * - Her subdivision (ours, typical of her type): a double hull, six pairs
 *   of cargo tanks (the centre spaces, 0.97 permeable, empty) inside the
 *   wing and double-bottom ballast tanks 2 m off her side (each a wing
 *   space, full: 0.05 permeable), between the pump room (x −48 to −44) and
 *   the collision bulkhead at x +66 m (10 m aft of the forward
 *   perpendicular); the engine room (x −70 to −48) aft of the pump room,
 *   the steering gear in the after peak, the fore peak forward. Every
 *   bulkhead to the main deck.
 * - Her upperworks (ours, her photographs): the accommodation block aft,
 *   two tiers on the main deck the width of her deck aft and three over
 *   them to the bridge (2.8 m tiers), the funnel abaft it; a forecastle
 *   2.6 m high forward.
 * - R7: with the ram model's crush of her bow (8.3 m, the riverboat
 *   pinned by the wharf: her fore peak alone) she floats in fresh water
 *   (`asphalt.test.ts`).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Between perpendiculars (ours, header). */
const LBP = 152;
const HALF_LBP = LBP / 2;
/** Overall [VF]. */
const LOA = 160;
/** Beam [VF]. */
const BEAM = 23.5;
const HALF_BEAM = BEAM / 2;
/** Her main deck over the keel (ours, header). */
const DEPTH = 13.2;
/** On AIS that afternoon [VF]. */
const DRAUGHT = 6.9;

const AP_X = -HALF_LBP;
const FP_X = HALF_LBP;
/** Her transom, 3 m abaft the after perpendicular (ours). */
const STERN_X = AP_X - 3;
/** The bulb's tip: LOA forward of her transom. */
export const ASPHALT_BULB_TIP_X = round(STERN_X + LOA, 0.01); // 81
/** The stem's rake over her waterline (ours). */
const STEM_RAKE = (22 * Math.PI) / 180;
const STEM_TOP_X = round(FP_X + (DEPTH - DRAUGHT) * Math.tan(STEM_RAKE), 0.01);
/** Her stem head (the model's hull ends there; the bulb reaches past it). */
export const ASPHALT_STEM_TOP_X = STEM_TOP_X;

/** The parallel middle body (ours). */
const PARALLEL_FWD = 36;
const PARALLEL_AFT = -42;
/** The bilge radius (ours). */
const BILGE_R = 2.0;
/** The transom's foot over the keel (ours). */
const STERN_FOOT_Z = 7.0;

/** Her accommodation's tier height (ours). */
const TIER = 2.8;
const DECK_MAIN = DEPTH;
const DECK_BRIDGE = round(DECK_MAIN + 5 * TIER, 0.01); // 27.2
const DECK_FORECASTLE = round(DECK_MAIN + 2.6, 0.01); // 15.8
/** Her double bottom's top (ours). */
const TANK_TOP = 2.0;

export const ASPHALT_DECKS = [
  { name: "Bridge", z: DECK_BRIDGE },
  { name: "Forecastle", z: DECK_FORECASTLE },
  { name: "Main", z: DECK_MAIN },
  { name: "Tank top", z: TANK_TOP },
];

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** The stem's x at z (the bulb apart): raked over her waterline, the
 *  forefoot rounding into the keel under it. */
function stemX(z: number): number {
  if (z >= DRAUGHT) return FP_X + (z - DRAUGHT) * Math.tan(STEM_RAKE);
  const u = 1 - z / DRAUGHT;
  return FP_X - 4 * u * u;
}

/** The stern's x at z: the run closing to the after perpendicular under
 *  the transom's foot, the transom over it. */
function sternX(z: number): number {
  return AP_X + (STERN_X - AP_X) * smoothstep(STERN_FOOT_Z, DEPTH, z);
}

/** The bilge's share of her half-breadth at z. */
function bilge(z: number): number {
  if (z >= BILGE_R) return 1;
  const d = BILGE_R - z;
  return (
    (HALF_BEAM - BILGE_R + Math.sqrt(BILGE_R * BILGE_R - d * d)) / HALF_BEAM
  );
}

/** How full her ends are (the exponent of the waterlines' curve), at the
 *  keel, the waterline and the deck: the entrance and the run (ours). */
const ENTRANCE_P = [1.6, 2.4, 2.6];
const RUN_P = [1.0, 2.2, 3.0];
function fullness(p: readonly number[], z: number): number {
  return (
    p[0] +
    (p[1] - p[0]) * smoothstep(0, DRAUGHT, z) +
    (p[2] - p[1]) * smoothstep(DRAUGHT, DEPTH, z)
  );
}

/** The bulb (header, ours): an ellipsoid forward of the forefoot. */
const BULB_Z = 3.6;
const BULB_RZ = 2.6;
const BULB_RY = 2.0;
const BULB_LEN = 9;
function bulbHB(x: number, z: number): number {
  const u = (x - (ASPHALT_BULB_TIP_X - BULB_LEN)) / BULB_LEN;
  if (u < 0 || u > 1) return 0;
  const along = Math.sqrt(Math.max(0, 1 - u * u));
  const dz = (z - BULB_Z) / (BULB_RZ * Math.max(0.05, along));
  if (Math.abs(dz) >= 1) return 0;
  return BULB_RY * along * Math.sqrt(1 - dz * dz);
}

/** The bulb as an ellipsoid (the model draws it whole): its middle at
 *  (x, 0, z), half-length `a`, half-breadth `b`, half-height `c`. */
export const ASPHALT_BULB = {
  x: ASPHALT_BULB_TIP_X - BULB_LEN,
  z: BULB_Z,
  a: BULB_LEN,
  b: BULB_RY,
  c: BULB_RZ,
} as const;

/** Her half-breadth at x, z (0 outside her hull); `bulb` false leaves the
 *  bulb out (the model draws it apart). */
export function asphaltHalfBreadth(x: number, z: number, bulb = true): number {
  return bulb ? hullHB(x, z) : hullHBWithoutBulb(x, z);
}

/** Her half-breadth at x, z (0 outside her hull). */
function hullHB(x: number, z: number): number {
  return Math.max(hullHBWithoutBulb(x, z), bulbHB(x, z));
}

/** Her hull's half-breadth at x, z, the bulb apart. */
function hullHBWithoutBulb(x: number, z: number): number {
  const fwdEnd = stemX(z);
  const aftEnd = sternX(z);
  let w = 0;
  if (x < fwdEnd && x > aftEnd) {
    w = 1;
    if (x > PARALLEL_FWD) {
      const u = (x - PARALLEL_FWD) / (fwdEnd - PARALLEL_FWD);
      w = 1 - Math.pow(u, fullness(ENTRANCE_P, z));
    } else if (x < PARALLEL_AFT) {
      const u = (PARALLEL_AFT - x) / (PARALLEL_AFT - aftEnd);
      w = 1 - Math.pow(u, fullness(RUN_P, z));
    }
    w = Math.max(0, HALF_BEAM * w * bilge(z));
  }
  return w;
}

/** The lowest z at x with hull (a bisection over a scan). */
function bottomZ(x: number): number {
  if (hullHB(x, 0) > 0.01) return 0;
  let lo = 0;
  let hi = DEPTH;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    let any = false;
    for (let k = 0; k <= 20 && !any; k += 1)
      any = hullHB(x, (mid * k) / 20) > 0.01;
    if (any) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** Offsets' heights, normalised from the station's bottom to her deck. */
const LEVELS = [
  0, 0.01, 0.03, 0.06, 0.1, 0.16, 0.24, 0.32, 0.4, 0.5, 0.6, 0.72, 0.86, 1,
];
const STATION_COUNT = 81;

function buildStations(): HullStation[] {
  const out: HullStation[] = [];
  const xEnd = Math.max(ASPHALT_BULB_TIP_X, STEM_TOP_X);
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = round(
      STERN_X + ((xEnd - STERN_X) * i) / (STATION_COUNT - 1),
      0.001
    );
    const end = i === 0 || i === STATION_COUNT - 1;
    const zb = end ? DEPTH - 0.5 : Math.min(DEPTH - 0.5, bottomZ(x));
    const offsets: [number, number][] = LEVELS.map((s) => {
      const z = zb + (DEPTH - zb) * s;
      return [round(z, 0.001), round(end ? 0 : hullHB(x, z), 0.001)];
    });
    out.push({ x, offsets });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Her subdivision (header, ours).

/** Her bulkheads' x, aft to forward. */
export const ASPHALT_BH = {
  engine: -70,
  pump: -48,
  cargoAft: -44,
  collision: 66,
} as const;
/** Her wing and double-bottom ballast tanks' inner skin, off the centre
 *  line (2 m inside her side). */
const WING_Y = HALF_BEAM - 2.0;
const CARGO_PAIRS = 6;
const CARGO_LEN = (ASPHALT_BH.collision - ASPHALT_BH.cargoAft) / CARGO_PAIRS;
/** Empty cargo tanks; full ballast tanks (header). */
const CARGO_PERMEABILITY = 0.97;
const BALLAST_PERMEABILITY = 0.05;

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
    aftBulkheadTopZ: DECK_MAIN,
    fwdBulkheadTopZ: DECK_MAIN,
    ...more,
  };
}

/** The i-th cargo bulkhead from aft (each rounded once, so neighbours
 *  share it exactly). */
function cargoBulkhead(i: number): number {
  return round(ASPHALT_BH.cargoAft + i * CARGO_LEN, 0.01);
}

function buildCompartments(): Compartment[] {
  const out: Compartment[] = [
    compartment(
      "aft-peak",
      "Steering room",
      "stern",
      STERN_X,
      ASPHALT_BH.engine
    ),
    compartment(
      "engine",
      "Engine room",
      "engine",
      ASPHALT_BH.engine,
      ASPHALT_BH.pump
    ),
    compartment(
      "pump",
      "Pump room",
      "shaft",
      ASPHALT_BH.pump,
      ASPHALT_BH.cargoAft
    ),
  ];
  // Numbered from forward, as tankers' are: No. 6 aft, No. 1 forward.
  for (let k = CARGO_PAIRS; k >= 1; k -= 1) {
    const from = cargoBulkhead(CARGO_PAIRS - k);
    const to = cargoBulkhead(CARGO_PAIRS - k + 1);
    out.push(
      compartment(`tank${k}`, `Cargo tanks ${k}`, "hold", from, to, {
        span: { side: "centre", y: WING_Y },
        permeability: CARGO_PERMEABILITY,
      }),
      compartment(`tank${k}-port`, `Left ballast tank ${k}`, "hold", from, to, {
        span: { side: "port", y: WING_Y },
        permeability: BALLAST_PERMEABILITY,
      }),
      compartment(
        `tank${k}-stbd`,
        `Right ballast tank ${k}`,
        "hold",
        from,
        to,
        {
          span: { side: "starboard", y: WING_Y },
          permeability: BALLAST_PERMEABILITY,
        }
      )
    );
  }
  out.push(
    compartment(
      "fore-peak",
      "Front peak",
      "peak",
      ASPHALT_BH.collision,
      Math.max(ASPHALT_BULB_TIP_X, STEM_TOP_X)
    )
  );
  return out;
}

// ---------------------------------------------------------------------------
// Her upperworks (header, ours).

const SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "house-low",
    fromX: STERN_X + 1,
    toX: -60,
    topZ: round(DECK_MAIN + 2 * TIER, 0.01),
    halfBreadthM: 10.5,
  },
  {
    id: "house-high",
    fromX: STERN_X + 2,
    toX: -61,
    baseZ: round(DECK_MAIN + 2 * TIER, 0.01),
    topZ: DECK_BRIDGE,
    halfBreadthM: 9,
  },
  {
    id: "forecastle",
    fromX: 64,
    toX: STEM_TOP_X,
    topZ: DECK_FORECASTLE,
  },
];

/** Her funnel abaft the house (ours), to about 20 m over her deck. */
const FUNNEL_X = -72;

// ---------------------------------------------------------------------------
// Her paint (R11; her model: `asphaltRecipe.ts`).

/** Her hull's green and her funnel's dark grey (the model's too). */
export const ASPHALT_GREEN = 0x2a6446;
export const ASPHALT_FUNNEL = 0x2a2c2e;
const GREEN = ASPHALT_GREEN;
const DARK = ASPHALT_FUNNEL;
const FUNNEL_PAINT = { funnel: DARK, top: DARK };

/** Her own colours (R11), then one fun paint (a tanker's). */
export const ASPHALT_LIVERIES: readonly Livery[] = [
  {
    id: "asphalt-2017",
    label: "Her own colours",
    year: 2017,
    default: true,
    sources: [
      "Her photographs (Commons, 2019; [VF]): a green hull with a red bottom, a white house aft, a dark funnel with a light band (its mark left off: spec R11)",
    ],
    swatches: [GREEN, 0xf2f2ee],
    funnelPaint: FUNNEL_PAINT,
    look: { hull: GREEN, funnel: DARK, top: DARK },
  },
  ...tankerFun("asphalt-2017"),
];

/** What her hull displaces at 6.9 m in fresh water (t, header). */
const DISPLACEMENT_T = 19973;

export const asphalt: ShipSpec = {
  id: "asphalt",
  name: "Atlantic Asphalt",
  year: 2017,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DEPTH,
  draught: DRAUGHT,
  displacementT: DISPLACEMENT_T,
  // 13.3 knots [WC].
  serviceSpeedKn: 13,
  // GM about 3.8 m over this hull's KM (header, ours).
  kg: 5.98,
  lcg: -0.15,
  tcg: 0,
  stations: buildStations(),
  sheerZ: () => DECK_MAIN,
  sheerRefDeck: "Main",
  superstructure: SUPERSTRUCTURE,
  compartments: buildCompartments(),
  // No wreck of her own (R6): nothing opened, nothing scripted; the
  // riverboat's river and time as placeholders (never played: `specFor`
  // sends her to the riverboat's story).
  realNight: [],
  noWreck: { story: "heritage" },
  // A welded tanker's section of her size (ours).
  girder: { hogMaxNm: 2.0e9, sagMaxNm: 2.0e9 },
  scripted: [],
  funnels: [
    {
      x: FUNNEL_X,
      baseZ: round(DECK_MAIN + 2 * TIER, 0.01),
      topZ: round(DECK_MAIN + 20, 0.01),
      dummy: false,
    },
  ],
  decks: ASPHALT_DECKS,
  funnelPaint: FUNNEL_PAINT,
  liveries: ASPHALT_LIVERIES,
  seaDepthM: heritage.seaDepthM,
  clockStartS: heritage.clockStartS,
  cause: "collision",
  waterDensity: heritage.waterDensity,
};
