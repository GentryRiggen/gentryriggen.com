import { linerFun } from "./funPaints";
import type {
  Compartment,
  HoseSpec,
  HullStation,
  Livery,
  Opening,
  PortholeRow,
  ShipSpec,
} from "./types";

/**
 * SS Normandie (French Line, 1935) and the fire at Pier 88, New York, 9–10
 * February 1942: sparks from a welding torch lit a pile of kapok life
 * jackets in her Grand Salon at about 2:30 PM; fireboats on her river
 * (port) side and hoses from the pier on her starboard side poured water
 * onto her burning upper decks; the water lay high up in her, she listed
 * to port, the river came in through openings low on her port side, and
 * at about 2:45 AM she rolled over onto her port side in the mud of the
 * slip. No rule rolls her over: hoses (a stated inflow), the water's level
 * surface in the rooms of her upper decks (`rooms`, `boxWaterAtSide`),
 * the river through her leaking side doors and open scuttles into the
 * rooms of her tween decks (`tweenDeck`), where it lies high on her port
 * side, and the mud do it; a rule only lays her at her surveyed rest once
 * she is on the mud and past 45° (R8).
 *
 * Sources (keys as in the spec, docs/superpowers/specs/2026-12-06-shipwreck-
 * normandie-design.md): Wikipedia, "SS Normandie" [WP-N] and "USS
 * Lafayette (AP-53)" [WP-L]; US Naval Institute Proceedings, "Peril in New
 * York" (2002) [USNI]; New York Almanack (2014) [NYA]; HistoryNet [HN];
 * American Heritage [AH]; the Naval History and Heritage Command's salvage
 * talk [NHHC]. Every number not in them is a ruling with its range here and
 * in the sim README ("The Normandie's data and sources", "calibration").
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Between perpendiculars, 962 ft [WP-N]. */
const LBP = 293.2;
/** Overall, 1,029 ft [WP-N]. */
const LOA = 313.6;
/** Beam, 117 ft 10 in [WP-N]. */
const BEAM = 35.9;
const HALF = BEAM / 2;
/** Her design (loaded) draught, 36 ft 7 in [WP-N]: the hull's lines are
 *  drawn to it (68,350 t loaded, [WP-N]). */
export const DESIGN_DRAUGHT = 11.2;
/** Her displacement loaded at the design draught in sea water [WP-N]. */
export const DESIGN_DISPLACEMENT_T = 68350;
/** Keel to the promenade (strength) deck amidships, 92 ft [WP-N]. */
const DEPTH = 28.0;

// ---------------------------------------------------------------------------
// Decks (12 [WP-N]; their heights are a ruling, no deck plan with heights
// was found): the promenade deck 28.0 m over the keel [WP-N], the hull's
// decks under it 2.8 m apart (a liner's deck height, 2.7–3.0 m) to the
// tank top on a 2 m double bottom; over it the boat deck 3.6 m up (the
// promenade deck's public rooms were tall: 3.2–4 m) and the sun deck 3.2
// m over that. Amidships; the sheer lifts them forward and aft.

export const NORMANDIE_DECKS: { name: string; z: number }[] = [
  { name: "Sun", z: 34.8 },
  { name: "Boat", z: 31.6 },
  { name: "Promenade", z: DEPTH },
  { name: "Main", z: 25.2 },
  { name: "A", z: 22.4 },
  { name: "B", z: 19.6 },
  { name: "C", z: 16.8 },
  { name: "D", z: 14.0 },
  { name: "E", z: 11.2 },
  { name: "F", z: 8.4 },
  { name: "G", z: 5.6 },
  { name: "Tank top", z: 2.0 },
];
const deckAt = (name: string) =>
  NORMANDIE_DECKS.find((d) => d.name === name)!.z;
const BOAT_Z = deckAt("Boat");
const SUN_Z = deckAt("Sun");
/** The top of the sun deck's houses (a deck's height over it). */
const SUN_TOP_Z = 37.6;

// ---------------------------------------------------------------------------
// Hull (a ruling: no lines plan is public). Yourkevitch's form [WP-N]: a
// fine hull (block coefficient about 0.57 from 68,350 t on 293.2 × 35.9 ×
// 11.2 m in sea water), a short parallel middle, a bulbous forefoot under
// the water and a clipper-like raked stem above it, a cruiser stern; the
// whaleback forecastle over her anchors is the sheer's rise forward.

/** Aft perpendicular (the rudder post) and forward perpendicular. */
const AP_X = -LBP / 2;
const FP_X = LBP / 2;
/** The cruiser stern's overhang aft of the rudder post (ours, 6–10 m). */
export const STERN_X = round(AP_X - 8.0, 0.01);
/** The stem's top: LOA from the stern. */
export const STEM_X = round(STERN_X + LOA, 0.01);
/** The parallel middle (ours). */
const MID_AFT_X = -30;
const MID_FWD_X = 18;
/** The run: the bottom rises from here aft to the cruiser stern's foot. */
const RUN_X = -100;
const STERN_FOOT_Z = 9.5;
/** The forefoot: the bottom rises from here to the bulb's foot. */
const FOREFOOT_X = 112;
const BULB_FOOT_Z = 2.5;
/** The bulb's forward end, under the waterline's end. */
const BULB_X = FP_X + 1.5;

/**
 * The promenade deck's edge (`sheerZ`, a ruling from her photographs):
 * level amidships at 28.0 m, rising 4.2 m to the whaleback at the stem
 * and 1.4 m to the stern (a parabola from x 20 m forward and −40 m aft).
 */
export function normandieSheerZ(x: number): number {
  if (x > 20) return DEPTH + 4.2 * ((x - 20) / (STEM_X - 20)) ** 2;
  if (x < -40) return DEPTH + 1.4 * ((-40 - x) / (-40 - STERN_X)) ** 2;
  return DEPTH;
}

/** Height of the section's bottom at x. */
function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - STERN_X);
    return STERN_FOOT_Z * u ** 1.6;
  }
  if (x > FOREFOOT_X) {
    if (x <= BULB_X) {
      const u = (x - FOREFOOT_X) / (BULB_X - FOREFOOT_X);
      return BULB_FOOT_Z * u ** 2;
    }
    // The raked stem: from the bulb's foot to the stem's top.
    const u = (x - BULB_X) / (STEM_X - BULB_X);
    return BULB_FOOT_Z + (normandieSheerZ(STEM_X) - 0.5 - BULB_FOOT_Z) * u;
  }
  return 0;
}

/** Her fullness (tuned to 68,350 t at 11.2 m: README). */
const FWD_POWER = 1.4;
const AFT_POWER = 1.15;
const AFT_TAPER = 0.82;
const FULL_MID = 3.1;
const FULL_END = 1.8;

/** Waterline half-breadth at x. */
function waterlineHB(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return HALF;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (BULB_X + 2 - MID_FWD_X));
    return HALF * (1 - u ** FWD_POWER);
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return HALF * (1 - AFT_TAPER * u ** AFT_POWER);
}

/** Promenade-deck half-breadth at x (flare forward, the round stern aft). */
function deckHB(x: number): number {
  if (x <= 40) {
    if (x >= MID_AFT_X) return HALF;
    const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
    return HALF * Math.sqrt(Math.max(0.02, 1 - u ** 3));
  }
  const u = Math.min(1, (x - 40) / (STEM_X - 40));
  return HALF * Math.sqrt(Math.max(0, 1 - u ** 2.4));
}

/** Superellipse exponent: full sections amidships, finer to the ends. */
function fullness(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return FULL_MID;
  const u =
    x > MID_FWD_X
      ? Math.min(1, (x - MID_FWD_X) / (FP_X - MID_FWD_X))
      : Math.min(1, (MID_AFT_X - x) / (MID_AFT_X - AP_X));
  return FULL_MID - (FULL_MID - FULL_END) * u;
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
  DESIGN_DRAUGHT,
  13,
  16,
  20,
  24,
];

function buildStations(): HullStation[] {
  const n = 71;
  const out: HullStation[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = round(STERN_X + ((STEM_X - STERN_X) * i) / (n - 1), 0.01);
    const top = normandieSheerZ(x);
    const zb = Math.min(bottomZ(x), top - 0.5);
    const wl = waterlineHB(x);
    const dk = deckHB(x);
    const k = fullness(x);
    const zs = Math.min(top, Math.max(DESIGN_DRAUGHT, zb + 2));
    const zs0 = [
      zb,
      ...Z_LEVELS.filter((z) => z > zb + 0.05 && z < top - 0.05),
    ];
    if (zs > DESIGN_DRAUGHT && zs < top && !zs0.includes(zs)) zs0.push(zs);
    zs0.push(top);
    zs0.sort((a, b) => a - b);
    const offsets: [number, number][] = [];
    for (const z of zs0) {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        // Above: straight to the deck's breadth (the flare forward).
        const u = (z - zs) / (top - zs);
        hb = wl + (dk - wl) * Math.min(1, Math.max(0, u));
      }
      offsets.push([round(z, 0.001), round(Math.max(0, hb), 0.001)]);
    }
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Watertight subdivision (a ruling, R1: no published plan was found): 13
// compartments, bulkheads at plausible machinery and hold breaks for a
// turbo-electric liner of her size: steering gear and shaft tunnels aft,
// the propulsion motor room, the turbo-generator room, four boiler rooms
// (29 boilers [WP-N]) amidships, four holds and stores forward, the fore
// peak (collision bulkhead 18.6 m aft of the forward perpendicular, 6.3%
// of LBP: SOLAS 5–8%). Every bulkhead to C deck (16.8 m), the peaks to
// the promenade deck.

const C_DECK_Z = deckAt("C");
const COMP: readonly [
  id: string,
  label: string,
  kind: Compartment["kind"],
  toX: number,
][] = [
  ["aft-peak", "Steering gear", "stern", -136],
  ["tunnels", "Shaft tunnels", "shaft", -112],
  ["motors", "Propulsion motor room", "engine", -90],
  ["generators", "Turbo-generator room", "engine", -68],
  ["br4", "Boiler room 4", "boiler", -44],
  ["br3", "Boiler room 3", "boiler", -20],
  ["br2", "Boiler room 2", "boiler", 4],
  ["br1", "Boiler room 1", "boiler", 28],
  ["hold4", "Stores and baggage", "hold", 52],
  ["hold3", "Hold 3", "hold", 76],
  ["hold2", "Hold 2", "hold", 100],
  ["hold1", "Hold 1", "hold", 128],
  ["fore-peak", "Fore peak", "peak", STEM_X],
];
/**
 * Her holds in 1942: emptied for her conversion to a troopship (no cargo,
 * little stores): permeability 0.9 (ours, 0.85–0.95), not a laden hold's.
 */
const HOLD_PERMEABILITY = 0.9;

// Her tween decks (the sim's own cut, R7 with the controller's ruling):
// every space but the peaks is cut at E deck (11.2 m, the deck just over
// her 1942 waterline, under all her river-side doors and scuttles) into
// the space under it and rooms over it to her deck edge, port and
// starboard (her cabins, crew spaces and stores, off fore-and-aft
// passages). River water through a port door or scuttle lands in the port
// room and lies there; it goes down by stairways, hatches and lift trunks
// and across by the passages' doors (stated areas, README calibration).
const TWEEN_Z = deckAt("E");
const TWEEN_WALLS: readonly number[] = [0];
/** Open area down from the tween decks (m² per metre of length; ours
 *  0–0.001: from 0.002 the river falls to her keel and steadies her). */
export const TWEEN_DOWN_M2_PER_M = 0.001;
/** Open area across the centre-line wall (m² per metre; ours 0–0.005). */
export const TWEEN_DOOR_M2_PER_M = 0.001;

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
      aftBulkheadTopZ: i === 0 ? normandieSheerZ(STERN_X) : C_DECK_Z,
      fwdBulkheadTopZ:
        i === COMP.length - 1
          ? normandieSheerZ(STEM_X)
          : i === COMP.length - 2
            ? normandieSheerZ(toX)
            : C_DECK_Z,
      ...(kind === "hold" ? { permeability: HOLD_PERMEABILITY } : {}),
      ...(kind === "peak" || kind === "stern"
        ? {}
        : {
            tweenDeck: {
              z: TWEEN_Z,
              wallsY: TWEEN_WALLS,
              downM2PerM: TWEEN_DOWN_M2_PER_M,
              doorM2PerM: TWEEN_DOOR_M2_PER_M,
            },
          }),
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
// The superstructure (a ruling from her photographs and plans, R1): named
// tiers over the promenade deck. `promenade`: the promenade deck's house
// (the Grand Salon where the fire began, the smoking room, the theatre,
// the winter garden and the enclosed promenades along both sides) to the
// boat deck; `boat`: the boat deck's house, inboard of her boats, to the
// sun deck; `sun`: the sun deck's houses round her funnels; `aft`: the
// terraced decks over her stern; `bridge`: the bridge and officers' house
// forward on the boat deck.
//
// The three burning decks are cut into rooms 3 m wide side by side
// (`rooms`, the sim's own; ours: her cabins, galleries and passages, with
// sills and furniture, keep the water on the side it came in by, and the
// split uptakes' casings run fore and aft; too narrow for the Grand Salon
// itself: README calibration). Water seeps across the walls through
// `ROOM_DOOR_M2` (door gaps and sills, ours 0–0.001 m² per wall along the
// whole deck): that seepage to the low side is what lists her on after
// the hoses stop. Their floor openings to the decks under them
// (`drainM2`: stairways, lift trunks) are left shut (ours, 0: the water
// that reached her tween decks from above is folded into the hoses'
// retained rate; any open stairway lets it fall to her keel, where it
// steadies her: README calibration).

/** Floor openings per box (m², a stated input: README calibration). */
export const DRAIN_M2 = { promenade: 0, boat: 0, sun: 0 };
/** Where across each floor they are (m, + to port): the main stairways
 *  and lifts near the centre line, side stairways and trunks outboard. */
const DRAIN_Y = [-9, 0, 9];
/** Fore-and-aft walls inside the burning decks (m, + to port). */
const ROOM_WALLS = [-15, -12, -9, -6, -3, 0, 3, 6, 9, 12, 15];
/** Open area through each wall (m², total along the box; ours 0–0.001). */
export const ROOM_DOOR_M2 = 0.0005;
const ROOMS = { wallsY: ROOM_WALLS, doorM2: ROOM_DOOR_M2 };

export const NORMANDIE_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  { id: "aft", fromX: STERN_X + 2, toX: -110, topZ: BOAT_Z, halfBreadthM: 15 },
  {
    id: "promenade",
    fromX: -110,
    toX: 96,
    topZ: BOAT_Z,
    drainM2: DRAIN_M2.promenade,
    drainY: DRAIN_Y,
    rooms: ROOMS,
  },
  {
    id: "boat",
    fromX: -96,
    toX: 84,
    baseZ: BOAT_Z,
    topZ: SUN_Z,
    halfBreadthM: 13,
    drainM2: DRAIN_M2.boat,
    drainY: DRAIN_Y,
    rooms: ROOMS,
  },
  {
    id: "sun",
    fromX: -66,
    toX: 70,
    baseZ: SUN_Z,
    topZ: SUN_TOP_Z,
    halfBreadthM: 10.5,
    drainM2: DRAIN_M2.sun,
    drainY: [-6, 0, 6],
    rooms: ROOMS,
  },
  {
    id: "bridge",
    fromX: 84,
    toX: 96,
    baseZ: BOAT_Z,
    topZ: SUN_Z,
    halfBreadthM: 11,
  },
];

// ---------------------------------------------------------------------------
// Her funnels [WP-N, USNI]: three, raked, smaller from fore to aft; the
// third a dummy (ventilation and the dog kennels). Keel to the forward
// funnel's top 56.1 m [WP-N]. Positions from her profile (a ruling); their
// feet on the sun deck. They lay down with her, flat over the water: they
// never fall (`falls: false`).

const FUNNELS: ShipSpec["funnels"] = [
  { x: 52, baseZ: SUN_Z, topZ: 56.1, dummy: false, falls: false },
  { x: 8, baseZ: SUN_Z, topZ: 55.0, dummy: false, falls: false },
  { x: -36, baseZ: SUN_Z, topZ: 53.6, dummy: true, falls: false },
];

// ---------------------------------------------------------------------------
// Her side openings that day (R7: "submerged openings (cargo ports, then
// portholes)" [WP-N, HN]). Her side doors and cargo ports on her port
// (river) side were shut but not tight (ours: worn gaskets, hoses and
// cables run through for the conversion), so they leak once the list puts
// them under; and a share of her C- and B-deck scuttles stood open for the
// workmen (her lower, D-deck scuttles, close over the water, shut). The
// sources say water came in through them, not how much: the areas are
// calibrated inside the ranges below (README calibration).

/** Each side door's leak (m²; ours 0.005–0.01: sets when she goes over). */
export const SIDE_DOOR_M2 = 0.007;
/** Their sills over the keel (ours: on E and D decks, 11.2–14.0 m). */
export const SIDE_DOOR_SILL_Z = 13.0;
const SIDE_DOOR_TOP_Z = 15.0;
/** Where they are along her port side (ours: the baggage and stores
 *  doors forward and aft of her machinery, the crew's gangway aft). */
const SIDE_DOOR_XS = [-80, 40, 64, 88];

const SIDE_DOORS: Opening[] = SIDE_DOOR_XS.map((x) => {
  const c = COMPARTMENTS.find((k) => x >= k.fromX && x < k.toX)!;
  return {
    compartmentId: c.id,
    areaM2: SIDE_DOOR_M2,
    zLow: SIDE_DOOR_SILL_Z,
    zHigh: SIDE_DOOR_TOP_Z,
    x,
    side: "port" as const,
  };
});

/**
 * Her open scuttles (portholes), both sides: rows on C and B decks over her
 * length (ours: 0.4 m scuttles about every 2 m, one in thirty open:
 * `SCUTTLE_OPEN_M2_PER_M`, 0.002–0.008 m²/m, README).
 */
export const SCUTTLE_OPEN_M2_PER_M = 0.004;
const SCUTTLE_ROWS = [17.8, 20.6];
const SCUTTLES: PortholeRow[] = SCUTTLE_ROWS.flatMap((z) =>
  (["port", "starboard"] as const).map((side) => ({
    z,
    fromX: -120,
    toX: 120,
    side,
    openM2PerM: SCUTTLE_OPEN_M2_PER_M,
    followsSheer: true,
  }))
);

// ---------------------------------------------------------------------------
// Yourkevitch's sea cocks (R17): he offered to open them to flood her low
// down and settle her on the bottom; refused [WP-N]. What if: openings low
// in her machinery spaces, both sides, from 4:00 PM (ours: he offered in
// the evening; the earliest he could have), each 0.2 m² (ours, 0.1–0.4:
// enough to settle her on the mud within a few hours).

export const SEA_COCK_M2 = 0.2;
const SEA_COCK_T = 1.5 * 3600;
const SEA_COCKS: Opening[] = (
  ["motors", "generators", "br4", "br3", "br2", "br1"] as const
).flatMap((id) =>
  (["port", "starboard"] as const).map((side) => ({
    compartmentId: id,
    areaM2: SEA_COCK_M2,
    zLow: 1.0,
    zHigh: 1.6,
    x: mid(compOf(id)),
    side,
    t: SEA_COCK_T,
  }))
);

// ---------------------------------------------------------------------------
// The hoses (R6, R7): from 2:30 PM the fireboats on her port (river) side,
// "far greater volume" [NYA], about two thirds, and the pier's hoses on
// her starboard side, one third, onto her three burning upper decks; the
// fire under control about 5:45–6:00 PM, the work wound down by 8 PM
// [WP-L, USNI]: all of them stop at 8 PM. Rates are what stays aboard
// (most hose water runs off); chosen so about 6,000 t is aboard by 8 PM
// [WP-N] (accounts differ: 3,000 t in four hours to 16,000 t [AH]).

/** Shown seconds from 2:30 PM. */
const at = (h: number, m: number) => (h - 14.5) * 3600 + m * 60;
/** Total water kept aboard from the hoses (m³/s, ours: README). */
export const HOSE_M3S = 0.31;
const BURNING = ["promenade", "boat", "sun"] as const;
export const NORMANDIE_HOSES: readonly HoseSpec[] = [
  {
    id: "fireboats",
    side: "port",
    into: BURNING,
    fromT: 0,
    toT: at(20, 0),
    m3s: round((HOSE_M3S * 2) / 3, 0.001),
  },
  {
    id: "pier",
    side: "starboard",
    into: BURNING,
    fromT: 0,
    toT: at(20, 0),
    m3s: round(HOSE_M3S / 3, 0.001),
  },
];

// ---------------------------------------------------------------------------
// Paints (R15, from her photographs: no written colour source). The French
// Line's: a black hull over a red boot-topping, white upperworks, red
// funnels with black tops (the default: the liner the boys asked for).
// USS Lafayette's, the night of the fire: navy grey all over, funnels too.

const FRENCH_LINE_FUNNEL = { funnel: 0xc8372d, top: 0x16171a };
const LAFAYETTE_FUNNEL = { funnel: 0x7b8087, top: 0x7b8087 };

export const NORMANDIE_LIVERIES: readonly Livery[] = [
  {
    id: "french-line-1935",
    label: "Her French Line colours, 1935",
    year: 1935,
    default: true,
    sources: [
      "Photographs of her 1935–1939 (no written colour source, R15): black hull, red boot-topping, white upperworks, French Line red funnels with black tops",
    ],
    swatches: [0x16171a, FRENCH_LINE_FUNNEL.funnel],
    funnelPaint: FRENCH_LINE_FUNNEL,
    look: {
      hull: 0x16171a,
      funnel: FRENCH_LINE_FUNNEL.funnel,
      top: FRENCH_LINE_FUNNEL.top,
    },
  },
  {
    id: "lafayette-1942",
    label: "USS Lafayette grey, 1942",
    year: 1942,
    sources: [
      "Wikipedia, USS Lafayette (AP-53): seized December 1941, being converted to a troopship",
      "Photographs of the fire and the wreck (no written colour source, R15): navy grey all over, the funnels too",
    ],
    swatches: [0x7b8087, 0x5f646b],
    funnelPaint: LAFAYETTE_FUNNEL,
    look: {
      hull: 0x7b8087,
      funnel: LAFAYETTE_FUNNEL.funnel,
      top: LAFAYETTE_FUNNEL.top,
    },
  },
  // Just for fun, as the other liners'. Cunard's red funnels and the
  // wartime grey are close to her own paints: left out.
  ...linerFun(["fun-cunard", "fun-war-grey"], "french-line-1935"),
];

/**
 * Her 1942 condition (R2, ours: README calibration): light, 58,000 t at
 * about 9.85 m in the Hudson; KG 11.6 m, GM 3.0 m upright (R2's 1–3 m: at
 * KG 12.1, GM 2.5, the real water puts her over at 9 PM, too soon).
 */
export const DISPLACEMENT_1942_T = 58000;
export const KG_1942 = 11.6;
/** Upright before the water (her list comes from the hoses' sides). */
const TCG = 0;
/** The slip at Pier 88 (R5, ours 12–16 m: at 12 m the mud holds her up). */
const SEA_DEPTH_M = 14;
/** Her roll from where physics left her on the mud (past 45°) to her
 *  surveyed 79° [WP-L] (R8, a rule for the rest only; s, ours). */
const AGROUND_ROLL_S = 900;

export const normandie: ShipSpec = {
  id: "normandie",
  name: "Normandie",
  year: 1935,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DEPTH,
  draught: 10.0,
  displacementT: DISPLACEMENT_1942_T,
  // Her service speed, about 29 knots [WP-N] (ram mode); the Blue Riband
  // at about 30 knots.
  serviceSpeedKn: 29,
  kg: KG_1942,
  lcg: -3.0,
  tcg: TCG,
  stations: STATIONS,
  sheerZ: normandieSheerZ,
  sheerRefDeck: "Promenade",
  superstructure: NORMANDIE_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: SIDE_DOORS,
  // Of the order of a large 1930s liner's section (UR S11 for L 293 m, B
  // 35.9 m, Cb 0.57: about 9 GN·m wave plus still water) times an ultimate
  // factor (ours): she did not break at the pier.
  girder: { hogMaxNm: 30e9, sagMaxNm: 30e9 },
  scripted: [],
  funnels: FUNNELS,
  decks: NORMANDIE_DECKS,
  portholes: SCUTTLES,
  seaDepthM: SEA_DEPTH_M,
  clockStartS: 14.5 * 3600,
  cause: "fire",
  waterDensity: 1008,
  hoses: NORMANDIE_HOSES,
  // Moored bow in, the pier on her starboard side (R3).
  moored: { side: "starboard", wharf: "pier88" },
  seaCocks: SEA_COCKS,
  // Her boilers cold and her machinery half taken apart for the
  // conversion, her own fire main disconnected [WP-N]: no pumps (ours).
  pumpsM3s: 0,
  slowOnFloor: true,
  boxWaterAtSide: true,
  aground: {
    restDeg: -79,
    minListDeg: 45,
    pace: [[AGROUND_ROLL_S, 79]],
    paceFromStart: true,
  },
  endS: at(30, 0),
  funnelPaint: FRENCH_LINE_FUNNEL,
  liveries: NORMANDIE_LIVERIES,
};

/** For the data tests. */
export { compOf as normandieComp };
