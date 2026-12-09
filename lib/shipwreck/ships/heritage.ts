import { wharfFaceY } from "../moored";
import type { RammerSpec } from "../ram/types";
import { riverFun } from "./funPaints";
import type {
  BulkheadDoor,
  Compartment,
  HullStation,
  Livery,
  Opening,
  PortholeRow,
  SeabedSpec,
  ShipSpec,
} from "./types";

/**
 * The American Heritage on the afternoon of 13 November 2026: the
 * Atlantic Asphalt crash.
 *
 * American Cruise Lines' stern paddlewheel riverboat (Chesapeake
 * Shipbuilding, Salisbury MD, 2015; ex American Eagle, Queen of the
 * Mississippi), moored starboard side to the Thalia Street Wharf at New
 * Orleans with passengers getting off. At 12:26 PM the empty asphalt
 * tanker Atlantic Asphalt, upbound, lost her steering; at 12:28 her bow
 * struck the riverboat's port (river) side. The riverboat listed to port,
 * toward mid-river, and lay on her side at the wharf by about 12:50, 22
 * minutes after the blow, in about 25 ft of water; nobody died. The sim
 * decides every minute of it (spec R5): no rule rolls her over.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-08-shipwreck-heritage-
 * design.md, has every figure and link): Wikipedia, "2026 New Orleans ship
 * collision" [WC] and "American Heritage (ship)" [WH]; the NTSB's
 * investigation page and briefing [NTSB]; Marine Insight [MI]; Marine Log
 * [ML]; Maritime Executive [MX]; WorkBoat [WB]; gCaptain [GC]; NBC News
 * [NBC]; Yahoo News [YH]; CruiseMapper [CM]; cruiseline.com's deck plans
 * [CL]; the NWS Carrollton gauge [NWPS]; USGS Belle Chasse [USGS].
 *
 * Her particulars [WH]: 90 m (300 ft) long, 16 m (52 ft) beam, 3.6 m hull
 * depth, 2.3 m draught, 2,700 GT; a stern paddlewheel turned by a
 * hydraulic motor and two Z-drives, Caterpillar diesels, 12 knots; up to
 * 150 passengers; five decks: 1 (main: staterooms, dining room), 2
 * (lounges), 3, 4 and 5 (pilothouse, promenade, putting green, sun).
 * Not found: her displacement, deck heights, KG, subdivision.
 *
 * Rulings (the spec's R1–R5) and every number chosen here ("ours" where no
 * source gives it):
 *
 * - R1, her hull: LOA 90 m [WH] includes the paddlewheel's overhang (2.5 m
 *   abaft her transom, ours); LBP 86 m (ours) from the transom (the after
 *   perpendicular) to where her raked spoon bow meets her waterline; beam
 *   16 m, the main deck 3.6 m over her flat bottom (her hull depth) and
 *   2.3 m draught [WH]. A flat-bottomed, hard-chined river hull (a 0.4 m
 *   chine radius), wall-sided, parallel from x −34 to +18 m; the spoon bow
 *   a quarter ellipse in profile from the flat bottom at x +22.1 m to the
 *   stem head at the main deck, 1.5 m forward of the forward perpendicular,
 *   and round in plan; a square transom under the wheel, its foot 1.0 m
 *   over the keel, the bottom rising to it from x −34 m. No sheer (her
 *   photographs: a river boat's straight deck line). Lines ours, from the
 *   photographs.
 * - R1, the main deck's house: the main deck's staterooms and dining room
 *   in a house from her transom to x +33 m (the open foredeck forward of
 *   it), 2.9 m tall to deck 2, its walls 1.0 m inboard of her side (the
 *   main-deck walkway: ours, the photographs). The sim's hull runs up
 *   through it (its walls plated to deck 2, as the Empress's side to her
 *   shelter deck), so her stations stand 6.5 m tall over the house and
 *   3.6 m over the foredeck. `depth` is the main deck, 3.6 m [WH]; the
 *   decks follow it (`sheerRefDeck` "Main"). Decks 2–5 every 2.9 m (ours:
 *   a cruise ship's deck height): 6.5, 9.4, 12.3 and 15.2 m.
 * - R1, her subdivision (ours: no plan is published; US river passenger
 *   rules ask for a collision bulkhead and the one-compartment standard):
 *   seven bulkheads to the main deck, eight spaces: the fore peak (the
 *   collision bulkhead 6 m aft of the forward perpendicular, 7% of LBP),
 *   tanks and stores (12 m), three accommodation and service spaces under
 *   the main deck (crew cabins, galley stores, laundry: 12 m each), the
 *   engine room (her diesels and the wheel's hydraulic pumps, 15 m), the
 *   Z-drive and hydraulic room (10 m) and the after peak (6 m). Her
 *   permeabilities, SOLAS-style: accommodation 0.95, machinery 0.85,
 *   tanks and stores 0.6 (half her tanks full), the peaks 0.95. River
 *   rules ask for no watertight doors: the passage under her main deck
 *   runs through crew rooms 3 by two doors, aft into the engine room and
 *   forward into crew rooms 2, both stood ajar (`DOOR_AJAR_M2`, ours,
 *   calibrated; the What-if's doors toggle shuts them). Shut, the one
 *   space the blow opens sinks her 0.5 m, her main deck clear: she floats.
 * - R1, her main deck's rooms: over every space but the fore peak, the
 *   rooms between the main deck and deck 2 (the main-deck house) are the
 *   sim's tween rooms (`tweenDeck`): cabins outboard of walls 4 m off the
 *   centre line each side and the passage and dining room between (ours).
 *   River water through her port side lies there under its own level
 *   surface, high and on her low side (as the Empress's and the
 *   Normandie's). It goes down through `TWEEN_DOWN_M2_PER_M` (stairways
 *   and hatches to the spaces under the main deck) and across the walls
 *   through `TWEEN_DOOR_M2_PER_M` (cabin doors): ours, calibrated.
 * - R1, mass and stability: her displacement is what this hull gives at
 *   2.3 m in fresh water (the Mississippi, 1,000 kg/m³; silt ignored),
 *   its centre over the centre of buoyancy (no trim). KG from a written
 *   weight estimate (ours: a steel hull, light upperworks), in tonnes and
 *   metres over the keel: hull steel 700 at 1.9; machinery, tanks' steel
 *   and pipes 300 at 1.2; fuel, water and stores 250 at 1.0; the main-
 *   deck house and its outfit 400 at 5.0; decks 2–4 with their balconies
 *   and outfit 280 each at 8.0, 10.9 and 13.8; deck 5, the pilothouse and
 *   the stacks 150 at 16.5; people and their things 30 at 8.0: 2,670 t at
 *   KG 5.92 m. Its range, ±20% on the upperworks' weights: 5.4–6.4 m.
 *   That gives her a high initial GM (a shallow, wide river hull is
 *   stiff): `HERITAGE_KG`, calibrated inside that range.
 * - R2, her afternoon: 12:28 PM [NTSB], calm river, light wind (none in
 *   the sim). Moored starboard side to the wharf, bow upstream (ours: her
 *   port side faced the river and was struck [GC]). The floor (`seabed`):
 *   7.6 m (25 ft [YH]) at the wharf face out past her beam, falling to
 *   15 m at 60 m off and 25 m at 150 m (ours; low water [NWPS]); the wharf
 *   face is the shore line, 0.5 m off her starboard side (her fenders,
 *   ours: `wharfFaceY`, which moves it beside any ship at her wharf). No
 *   shelter: she floats or sinks on physics. No current (the sim has
 *   none; R4).
 * - R3, moored at the wharf (`moored`): the playback holds her beside it
 *   as it holds the Normandie at Pier 88 (a look). Her lines hold her
 *   there in the sim too (`headway.path`, one point: a ruling, as a drift
 *   path is), until she touches the floor: without them the sim's slow
 *   drift would carry her into deeper water. A ship at her wharf that ends
 *   sitting on the river bed is `aground`, as at Pier 88.
 * - R4, the blow: the Atlantic Asphalt's bow at 55% of her length from the
 *   bow (`HERITAGE_HIT_X`, ours: between "amidships" [MX] and "the aft
 *   section" [WB]), port side, 75° (ours: "T-boned" [NBC], turning in from
 *   downstream), 7 knots [MX], a straight 30 s run-in (`rammer`). The hole
 *   is what the ram model gives for that blow on this spec
 *   (`ramOpenings(heritage, bowOf(asphalt), …)`; pinned by
 *   `heritageHit.test.ts`): `HOLE` below. The wharf pins her, so every
 *   joule of the tanker's normal way (126.9 MJ) is lost in the blow; her
 *   bow stops where the riverboat's damage stops, its front at her
 *   centreline (7.5 m on, 7.3 m into her), and the wharf and her far side
 *   take the rest (47 MJ: `RamDamage.pinnedMJ`). Her side in the blow
 *   stands to deck 3 over deck 2's house (`ramSideTopZ`: the tanker's
 *   stem is 8.6 m over her keel), so the hole runs from her bottom to
 *   8.6 m: crew rooms 3 under her main deck, her port main-deck room over
 *   it and deck 2's house over that.
 *   Her bow stays pressed in for 40 s (`HOLD_S`, ours: her anchors
 *   dragging and the current setting her in: "it hit us again" [NBC]),
 *   the gap round her stem `BOW_IN_SHARE` of the hole while it is in
 *   (ours, the Empress's 15%); then the rest opens and she falls off
 *   slowly (`driftMs` 0.15 m/s, ours).
 * - R5: tuned only what no source gives (each value above marked ours,
 *   calibrated); each value and its neighbours are in the sim README's
 *   "The American Heritage's calibration". The space the blow opens and,
 *   through the passage doors, the engine room and crew rooms 2 sink her
 *   past her main deck's edge; the river pours into her port main-deck
 *   room through the hole and she lists to port (physics). At about 21°
 *   her port bilge meets the 7.6 m floor (a 16 m beam over 7.6 m of water:
 *   no physics on that floor gets her past about 28°). There, while her
 *   own weight, water and buoyancy are still rolling her on (the floor's
 *   push left out: `onlyWhileHeeling`; she would go on in deeper water),
 *   the rest aground (`aground`, a rule for the rest only, as the
 *   Normandie's R8) takes her on to her side as her wreck lies (about 85°
 *   [photographs]) at the pace physics rolls her from about 21° to 85°
 *   with the floor lowered (`AGROUND_ROLL_S`; `heritage.test.ts` checks
 *   both). A ship that physics holds on the floor stays as it leaves her.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Between perpendiculars (ours, header). */
const LBP = 86;
const HALF_LBP = LBP / 2;
/** Overall, the paddlewheel included [WH]. */
const LOA = 90;
/** Beam [WH]. */
const BEAM = 16;
const HALF_BEAM = BEAM / 2;
/** Her draught [WH]. */
const DRAUGHT = 2.3;

/** Her decks over her flat bottom (header): the main deck is her hull's
 *  depth [WH]; decks 2–5 every 2.9 m (ours). */
const DECK_MAIN = 3.6;
const DECK_SPACING = 2.9;
const DECK_2 = round(DECK_MAIN + DECK_SPACING, 0.01); // 6.5
const DECK_3 = round(DECK_2 + DECK_SPACING, 0.01); // 9.4
const DECK_4 = round(DECK_3 + DECK_SPACING, 0.01); // 12.3
const DECK_5 = round(DECK_4 + DECK_SPACING, 0.01); // 15.2
/** The tops of deck 5's houses and the pilothouse (ours). */
const DECK_5_TOP = round(DECK_5 + DECK_SPACING, 0.01); // 18.1
const PILOTHOUSE_TOP = round(DECK_5 + 3.2, 0.01); // 18.4

export const HERITAGE_DECKS = [
  { name: "Deck 5", z: DECK_5 },
  { name: "Deck 4", z: DECK_4 },
  { name: "Deck 3", z: DECK_3 },
  { name: "Deck 2", z: DECK_2 },
  { name: "Main", z: DECK_MAIN },
];

/** Her main deck's edge: no sheer (header). */
function heritageSheerZ(): number {
  return DECK_MAIN;
}

// ---------------------------------------------------------------------------
// Hull form (header): a flat-bottomed, hard-chined river hull, a spoon bow
// and a square transom under the wheel.

/** The transom (the after perpendicular) and the stem head at the main
 *  deck, 1.5 m forward of the forward perpendicular. */
const STERN_X = -HALF_LBP;
const STEM_X = round(HALF_LBP + 1.5, 0.01); // 44.5
/** The paddlewheel's after edge: LOA abaft the stem head. */
export const HERITAGE_WHEEL_AFT_X = round(STEM_X - LOA, 0.01); // -45.5
/** The spoon bow's profile: a quarter ellipse from the flat bottom (at
 *  `SPOON_X`) up to the stem head, through her waterline at the forward
 *  perpendicular. */
const SPOON_A = round(
  (STEM_X - HALF_LBP) / (1 - Math.sqrt(1 - (1 - DRAUGHT / DECK_MAIN) ** 2)),
  0.01
);
const SPOON_X = round(STEM_X - SPOON_A, 0.01);
/** The parallel middle body (ours). */
const PARALLEL_FWD = 18;
const PARALLEL_AFT = -34;
/** The run: the bottom rises aft of `PARALLEL_AFT` to the transom's foot. */
const TRANSOM_FOOT_Z = 1.0;
/** Her transom's half-breadth at the main deck (a slight taper aft). */
const TRANSOM_HB = 7.4;
/** The hard chine's radius (ours). */
const CHINE_R = 0.4;
/** The main-deck house (header): from her transom to its front, its walls
 *  `WALKWAY_M` inboard of her side. */
export const HOUSE_FWD_X = 33;
const WALKWAY_M = 1.0;
const HOUSE_HB = HALF_BEAM - WALKWAY_M;

/** Forward end of the hull at height z (the spoon bow). */
function stemX(z: number): number {
  const u = 1 - Math.min(DECK_MAIN, Math.max(0, z)) / DECK_MAIN;
  return SPOON_X + SPOON_A * Math.sqrt(Math.max(0, 1 - u * u));
}

/** Height of the bottom at x: flat, rising to the transom aft and in the
 *  spoon forward. */
function bottomZ(x: number): number {
  if (x < PARALLEL_AFT) {
    const u = (PARALLEL_AFT - x) / (PARALLEL_AFT - STERN_X);
    return TRANSOM_FOOT_Z * u * u;
  }
  if (x <= SPOON_X) return 0;
  // Invert the ellipse: z where stemX(z) = x.
  const v = Math.min(1, (x - SPOON_X) / SPOON_A);
  return DECK_MAIN * (1 - Math.sqrt(1 - v * v));
}

/** The hull's half-breadth at x, z (0 outside it): wall-sided over a hard
 *  chine, round in plan forward, tapering slightly to the transom. */
function hullHB(x: number, z: number): number {
  const zb = bottomZ(x);
  if (z < zb - 1e-9) return 0;
  let w = HALF_BEAM;
  if (x > PARALLEL_FWD) {
    const end = stemX(z);
    if (x >= end) return 0;
    const u = (x - PARALLEL_FWD) / (end - PARALLEL_FWD);
    w = HALF_BEAM * Math.sqrt(Math.max(0, 1 - u ** 2.2));
  } else if (x < PARALLEL_AFT) {
    const u = (PARALLEL_AFT - x) / (PARALLEL_AFT - STERN_X);
    w = HALF_BEAM - (HALF_BEAM - TRANSOM_HB) * u * u;
  }
  // The chine: a small radius over the bottom.
  const d = z - zb;
  if (d < CHINE_R) {
    const k = CHINE_R - d;
    w -= CHINE_R - Math.sqrt(Math.max(0, CHINE_R * CHINE_R - k * k));
  }
  return Math.max(0, w);
}

/** The top of her side at x: deck 2 over the main-deck house (its walls
 *  are the sim's side), the main deck over the open foredeck. Her
 *  stations' tops (the ram model's side stands higher still:
 *  `HERITAGE_RAM_SIDE_TOP_Z`). */
export function HERITAGE_SIDE_TOP_Z(x: number): number {
  return x <= HOUSE_FWD_X ? DECK_2 : DECK_MAIN;
}
const topAt = HERITAGE_SIDE_TOP_Z;

/** Deck 2's house (the `deck2` box) from her transom to here (ours). */
const DECK2_AFT_X = STERN_X + 1;
const DECK2_FWD_X = 36;

/** Her side's top in the ram model (`ShipSpec.ramSideTopZ`, R4): over
 *  deck 2's house, its walls to deck 3 stand in the blow (the tanker's
 *  stem reaches 8.6 m over her keel); elsewhere her stations' top. One
 *  field for her own story, ram mode and the swap. */
export function HERITAGE_RAM_SIDE_TOP_Z(x: number): number {
  return x >= DECK2_AFT_X && x <= DECK2_FWD_X ? DECK_3 : topAt(x);
}

/** Offsets' heights under the main deck (m over the station's bottom,
 *  normalised to the bottom..main deck), dense at the chine. */
const HULL_LEVELS = [0, 0.02, 0.05, 0.1, 0.2, 0.35, 0.5, 0.64, 0.8, 0.92, 1];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const out: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = round(
      STERN_X + ((STEM_X - STERN_X) * i) / (STATION_COUNT - 1),
      0.001
    );
    const last = i === STATION_COUNT - 1;
    const zb = last ? DECK_MAIN - 0.3 : bottomZ(x);
    const offsets: [number, number][] = HULL_LEVELS.map((s) => {
      const z = zb + (DECK_MAIN - zb) * s;
      return [round(z, 0.001), round(last ? 0 : hullHB(x, z), 0.001)];
    });
    const top = topAt(x);
    if (top > DECK_MAIN) {
      // The house: its walls `WALKWAY_M` inboard of her side, to deck 2.
      const hb = Math.min(HOUSE_HB, hullHB(x, DECK_MAIN));
      for (const z of [DECK_MAIN + 0.05, DECK_MAIN + 1.45, top])
        offsets.push([round(z, 0.001), round(hb, 0.001)]);
    }
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Her subdivision (R1, ours): seven bulkheads to the main deck.

/** Her bulkheads' x, the collision bulkhead (No. 1) aft to No. 7. */
export const HERITAGE_BH = {
  1: round(HALF_LBP - 6, 0.01), // 37: collision bulkhead
  2: 25, // tanks and stores | accommodation 1
  3: 13, // accommodation 1 | 2
  4: 1, // accommodation 2 | 3
  5: -11, // accommodation 3 | engine room
  6: -26, // engine room | Z-drive and hydraulic room
  7: -37, // Z-drive room | after peak
} as const;
const BH = HERITAGE_BH;

/** The main deck's rooms walls (m, + to port, ours): cabins outboard,
 *  the passage and the dining room between. */
const TWEEN_WALLS: readonly number[] = [-4, 4];
/** Open area down from the main deck (stairways and hatches to the spaces
 *  under it) and across its walls (cabin doors), m² per metre of length
 *  (ours, calibrated). */
export const TWEEN_DOWN_M2_PER_M = 0.005;
export const TWEEN_DOOR_M2_PER_M = 0.002;

/** Permeabilities (header, SOLAS-style). */
const ACCOMMODATION_PERMEABILITY = 0.95;
const STORES_PERMEABILITY = 0.6;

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
    tweenDeck: {
      z: DECK_MAIN,
      wallsY: TWEEN_WALLS,
      downM2PerM: TWEEN_DOWN_M2_PER_M,
      doorM2PerM: TWEEN_DOOR_M2_PER_M,
    },
    ...more,
  };
}

const accommodation = { permeability: ACCOMMODATION_PERMEABILITY };
const COMPARTMENTS: Compartment[] = [
  compartment("aft-peak", "Back peak", "stern", STERN_X, BH[7]),
  compartment("zdrive", "Z-drive and hydraulic room", "shaft", BH[7], BH[6], {
    permeability: 0.85,
  }),
  compartment("engine", "Engine room", "engine", BH[6], BH[5]),
  compartment("crew3", "Crew rooms 3", "hold", BH[5], BH[4], accommodation),
  compartment("crew2", "Crew rooms 2", "hold", BH[4], BH[3], accommodation),
  compartment("crew1", "Crew rooms 1", "hold", BH[3], BH[2], accommodation),
  compartment("stores", "Tanks and stores", "hold", BH[2], BH[1], {
    permeability: STORES_PERMEABILITY,
  }),
  // Nothing over it but the open foredeck: no main-deck rooms.
  {
    ...compartment("fore-peak", "Front peak", "peak", BH[1], STEM_X),
    tweenDeck: undefined,
  },
];

// ---------------------------------------------------------------------------
// The blow (R4).

/** Where the Atlantic Asphalt's stem struck: 55% of her length from the
 *  bow (R4, ours). */
export const HERITAGE_HIT_X = round(HALF_LBP - 0.55 * LBP, 0.01); // -4.3

/** The share of the hole open while the tanker's bow is pressed into it
 *  (the gap round her stem; ours, the Empress's), and how long her bow
 *  stayed in (R4, ours). */
export const BOW_IN_SHARE = 0.15;
export const HOLD_S = 40;

/**
 * The hole the ram model gives for the blow (R4): `ramOpenings` on her
 * spec (her side to deck 3 over deck 2's house: `ramSideTopZ`), the
 * tanker's bow (`bowOf(asphalt)`) at `HERITAGE_HIT_X`, port, 7 knots at
 * 75°, and the wharf pinning her (`RamHit.pinned`: she could not give way,
 * and the bow stopped at her centreline). Each room's part in four bands:
 * under her waterline, from it to the main deck (her hull's space), over
 * the main deck (her main deck's port room) and over deck 2 (deck 2's
 * house, the `deck2` box). [space, area m², zLow, zHigh, x]; pinned by
 * `heritageHit.test.ts` (±10%).
 */
const HOLE: readonly (readonly [string, number, number, number, number])[] = [
  ["crew3", 11.67, 0, 2.3, -2.92],
  ["crew3", 7.18, 2.3, 3.6, -2.83],
  ["crew3", 15.57, 3.6, 6.5, -2.58],
  ["deck2", 12.59, 6.5, 8.6, -2.44],
];

/** The hole as openings, staged (R4): `BOW_IN_SHARE` of each part while
 *  the tanker's bow is pressed in, the rest when she falls off. */
function holeOpenings(): Opening[] {
  const out: Opening[] = [];
  const stages = [
    [0, BOW_IN_SHARE],
    [HOLD_S, 1 - BOW_IN_SHARE],
  ] as const;
  for (const [t, share] of stages)
    for (const [id, area, zLow, zHigh, x] of HOLE)
      out.push({
        compartmentId: id,
        areaM2: round(area * share, 0.001),
        zLow,
        zHigh,
        x,
        side: "port",
        ...(t > 0 ? { t } : {}),
      });
  return out;
}
const REAL_AFTERNOON = holeOpenings();

/** The whole hole's area (m²). */
export const HERITAGE_HOLE_M2 = round(
  HOLE.reduce((a, h) => a + h[1], 0),
  0.01
);
/** Its part in her hull (deck 2's house left out): its area and heights,
 *  the What-if gash (R9) in any space. */
const HULL_HOLE = HOLE.filter(([id]) => id !== "deck2");
const GASH_M2 = round(
  HULL_HOLE.reduce((a, h) => a + h[1], 0),
  0.01
);
const HOLE_LOW = Math.min(...HULL_HOLE.map((h) => h[2]));
const HOLE_HIGH = Math.max(...HULL_HOLE.map((h) => h[3]));

/**
 * The Atlantic Asphalt as she struck her (R4, header). `bowXM`, `crushM`
 * and `approachM` are the ram model's for this blow (`heritageHit.test.ts`
 * checks them within 1%): her bulb's tip; the 7.5 m her bow drives in
 * before its front is at the riverboat's centreline; and the 8.3 m of her
 * bow crushed (her stem's overhang to the first touch and that approach:
 * her fore peak alone). The wharf and the riverboat's far side take the
 * rest of the blow.
 */
const RAMMER: RammerSpec = {
  kind: "asphalt",
  hitX: HERITAGE_HIT_X,
  side: "port",
  angleDeg: 75,
  speedKn: 7,
  approachS: 30,
  path: "straight",
  bowXM: 80.9,
  crushM: 8.28,
  approachM: 7.51,
  holdS: HOLD_S,
  // Then she falls off slowly (ours, a look).
  driftMs: 0.15,
};

// ---------------------------------------------------------------------------
// Her main deck's side openings (R5: their area and height, ours,
// calibrated): the house's doors to the walkway and its windows, a row
// each side along the house, their middles `MAIN_OPENINGS_Z` over the
// keel; open area `MAIN_OPENINGS_M2_PER_M` (doors standing open as the
// passengers got off, gaps round the rest).

export const MAIN_OPENINGS_Z = 4.0;
export const MAIN_OPENINGS_M2_PER_M = 0.01;
const MAIN_OPENINGS: PortholeRow[] = (["port", "starboard"] as const).map(
  (side) => ({
    z: MAIN_OPENINGS_Z,
    fromX: STERN_X + 1,
    toX: HOUSE_FWD_X - 1,
    side,
    openM2PerM: MAIN_OPENINGS_M2_PER_M,
  })
);

// ---------------------------------------------------------------------------
// Her upperworks (ours, her photographs): the houses of decks 2–4, inboard
// of their balconies (`BALCONY_M`), stepping back forward of the main
// deck's house over the foredeck; deck 5's house aft and the pilothouse
// forward on it. Each is a named space whose water lies on her low side
// (`boxWaterAtSide`).

const BALCONY_M = 1.5;
const UPPER_HB = HALF_BEAM - BALCONY_M;
const SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "deck2",
    fromX: DECK2_AFT_X,
    toX: DECK2_FWD_X,
    baseZ: DECK_2,
    topZ: DECK_3,
    halfBreadthM: UPPER_HB,
  },
  {
    id: "deck3",
    fromX: STERN_X + 1,
    toX: 34,
    baseZ: DECK_3,
    topZ: DECK_4,
    halfBreadthM: UPPER_HB,
  },
  {
    id: "deck4",
    fromX: STERN_X + 2,
    toX: 31,
    baseZ: DECK_4,
    topZ: DECK_5,
    halfBreadthM: UPPER_HB,
  },
  {
    id: "deck5",
    fromX: -30,
    toX: 19,
    baseZ: DECK_5,
    topZ: DECK_5_TOP,
    halfBreadthM: 5.5,
  },
  {
    id: "pilothouse",
    fromX: 20,
    toX: 27,
    baseZ: DECK_5,
    topZ: PILOTHOUSE_TOP,
    halfBreadthM: 4.5,
  },
];

/** Her two stacks, side by side on deck 5 just abaft the pilothouse (her
 *  photographs): the sim keeps one (they never fall); the model draws the
 *  pair either side of it. They fold for bridges. */
const STACK_X = 16;
const STACK_TOP = round(DECK_5_TOP + 4.5, 0.01);

// ---------------------------------------------------------------------------
// Her place (R2): the wharf face along her starboard side, the river to
// port.

/** Depth by distance off the wharf face (R2): 7.6 m [YH] out past her
 *  beam, then falling away into the river (ours). */
const PROFILE: readonly (readonly [number, number])[] = [
  [0, 7.6],
  [20, 7.6],
  [60, 15],
  [150, 25],
];
/** Moored starboard side to the Thalia Street Wharf (R2, R3). */
const MOORED = { side: "starboard", wharf: "thalia" } as const;
/** The wharf face (ship-frame y): her side and her fenders' gap. */
const WHARF_Y = wharfFaceY({ beam: BEAM, moored: MOORED })!;
const SEABED: SeabedSpec = {
  shore: [
    [-3000, WHARF_Y],
    [3000, WHARF_Y],
  ],
  // Left of the line's direction (+x, her heading) is +y, her port side:
  // the river.
  seaSide: 1,
  profile: PROFILE,
};

// ---------------------------------------------------------------------------
// Her doors (R1, R5): the passage doors under her main deck, from crew
// rooms 3 aft into the engine room and forward into crew rooms 2, ajar.

/** Their open area, each (m², ours, calibrated: R5). */
export const DOOR_AJAR_M2 = 0.33;
const DOOR = { y: 0, zLow: 0.6, zHigh: 2.5, areaM2: DOOR_AJAR_M2 } as const;
const DOORS: BulkheadDoor[] = [
  {
    id: "engine-door",
    aftId: "engine",
    fwdId: "crew3",
    x: BH[5],
    ...DOOR,
    kind: "door",
  },
  {
    id: "crew-door",
    aftId: "crew3",
    fwdId: "crew2",
    x: BH[4],
    ...DOOR,
    kind: "door",
  },
];

/** Her lines (R3): she stays where she lay at the wharf until she touches
 *  the floor (a one-point drift path). */
const AT_THE_WHARF = { startMs: 0, path: [[0, 0, 0, 0]] } as const;

/** Her wreck on her port side (about 85°, her photographs); the least list
 *  the rest takes her from (she lands at about 21°); and the time physics
 *  takes her from there to 85° in water deep enough to let it (s, ours:
 *  R5, `heritage.test.ts`). */
export const HERITAGE_REST_DEG = -85;
export const HERITAGE_AGROUND_MIN_DEG = 20;
export const AGROUND_ROLL_S = 310;

// ---------------------------------------------------------------------------
// Her paint (the spec's R10; the model is `heritageRecipe.ts`).

/** Her two stacks' paint: black, black tops (her photographs). */
const STACK_PAINT = { funnel: 0x1c1c1c, top: 0x1c1c1c };

/** Her own colours (R10), then the riverboats' fun paints. */
export const HERITAGE_LIVERIES: readonly Livery[] = [
  {
    id: "acl-2026",
    label: "Her American Cruise Lines colours, 2026",
    year: 2026,
    default: true,
    sources: [
      "The spec's R10, from her photographs: a low black hull with a red-brown bottom, white decks with red and navy stripes along their edges, two black stacks",
    ],
    swatches: [0xf2f0ea, 0x1c1c1c],
    funnelPaint: STACK_PAINT,
    look: { hull: 0x1c1c1c, funnel: 0x1c1c1c, top: 0x1c1c1c, band: 0x8b2323 },
  },
  ...riverFun(),
];

/** Her weight estimate's KG (header: 5.4–6.4 m), calibrated. */
export const HERITAGE_KG = 5.92;
/** What her hull displaces at 2.3 m in fresh water (t), and its centre. */
const DISPLACEMENT_T = 2743;
const LCG = -3.94;

export const heritage: ShipSpec = {
  id: "heritage",
  name: "American Heritage",
  year: 2015,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DECK_MAIN,
  draught: DRAUGHT,
  displacementT: DISPLACEMENT_T,
  // 12 knots [WH].
  serviceSpeedKn: 12,
  kg: HERITAGE_KG,
  lcg: LCG,
  tcg: 0,
  stations: STATIONS,
  sheerZ: heritageSheerZ,
  sheerRefDeck: "Main",
  ramSideTopZ: HERITAGE_RAM_SIDE_TOP_Z,
  superstructure: SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: REAL_AFTERNOON,
  // A welded river hull's section (ours, generous: she did not break).
  girder: { hogMaxNm: 5e8, sagMaxNm: 5e8 },
  // Nothing scripted: her people walked off onto the wharf or were helped
  // out of the river by boats nearby; no boats lowered.
  scripted: [],
  funnels: [
    {
      x: STACK_X,
      baseZ: DECK_5_TOP,
      topZ: STACK_TOP,
      dummy: false,
    },
  ],
  funnelPaint: STACK_PAINT,
  liveries: HERITAGE_LIVERIES,
  decks: HERITAGE_DECKS,
  seaDepthM: PROFILE[0][1],
  clockStartS: 12 * 3600 + 28 * 60, // 12:28 PM [NTSB]
  cause: "collision",
  waterDensity: 1000,
  portholes: MAIN_OPENINGS,
  // The tanker's run-in before the blow (R4).
  preRollS: 30,
  rammer: RAMMER,
  headway: AT_THE_WHARF,
  doors: DOORS,
  seabed: SEABED,
  moored: MOORED,
  boxWaterAtSide: true,
  // Her bilge pumps (ours: two or three of about 120 m³/h).
  pumpsM3s: 0.1,
  // Sunk (a What-if): she lands as physics leaves her.
  wreck: { restDeg: 0, minListDeg: 360 },
  // On the floor listed to port: on to her side (R5, header).
  aground: {
    restDeg: HERITAGE_REST_DEG,
    minListDeg: HERITAGE_AGROUND_MIN_DEG,
    pace: [[AGROUND_ROLL_S, -HERITAGE_REST_DEG]],
    paceFromStart: true,
    onlyWhileHeeling: true,
  },
  // A What-if hole where the real afternoon opened none (R9): her real
  // hole's part in her hull, its height and area, on her port side.
  gash: {
    side: "port",
    zLow: HOLE_LOW,
    zHigh: HOLE_HIGH,
    areaM2: GASH_M2,
  },
};

/** For the data tests. */
export const HERITAGE_RAMMER = RAMMER;
