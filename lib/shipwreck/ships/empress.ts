import type { RammerSpec } from "../ram/types";
import { linerFun } from "./funPaints";
import type {
  BulkheadDoor,
  Compartment,
  HullStation,
  Livery,
  Opening,
  PortholeRow,
  ShipSpec,
} from "./types";

/**
 * RMS Empress of Ireland on the night of 29 May 1914: the Storstad crash.
 *
 * Canadian Pacific's Liverpool–Quebec liner, outbound from Quebec, stopped
 * in fog on the St. Lawrence off Pointe-au-Père. The Norwegian collier
 * Storstad, laden with coal, came out of the fog and struck her starboard
 * side between the funnels at about 1:55 AM. Both boiler rooms flooded, she
 * lay over to starboard and was gone in about 14 minutes; she lies on her
 * starboard side in 40 m. The sim decides every minute of it (spec R5): no
 * rule sinks or rolls her.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-07-shipwreck-empress-
 * design.md, has every figure): Lord Mersey's report, Commission of
 * Inquiry, Empress of Ireland (1914), titanicinquiry.org, parts 1–5
 * [Inq1]–[Inq5]; Wikipedia, "RMS Empress of Ireland" [WE] and "Sinking of
 * the RMS Empress of Ireland" [WSk]; PBS, Lost Liners [PBS]; Canadian
 * Register of Historic Places [PC].
 *
 * Her particulars [Inq1]: 550 ft between perpendiculars, 65½ ft moulded
 * breadth, 40 ft moulded to the upper deck amidships; the designed load
 * line 27½ ft over the keel; full-length steel shelter, upper, main and
 * lower decks (shelter 21 ft, upper 13 ft and main 5 ft over the load
 * line at their lowest, the lower deck 3 ft under it amidships), a steel
 * orlop 8 ft under the lower deck fore and aft of the machinery, the
 * lower promenade deck about 390 ft long 8½ ft over the shelter deck, the
 * upper promenade 8 ft over that, the boat deck 45½ ft over the designed
 * waterline; a cellular double bottom 4 ft 6 in deep. Ten transverse
 * watertight bulkheads, every one to the upper deck, at (from the bow)
 * 34½, 75, 124½, 176, 263½, 351, 420½, 443, 483½ and 517 ft (the stern
 * 31½ ft abaft No. 10): eleven compartments. The forward boiler room
 * between Nos. 4 and 5, the after one between Nos. 5 and 6 (87½ ft each,
 * 175 ft together), the engine room between 6 and 7; cross bunkers at the
 * ends of each boiler room and side bunkers along them, "not water tight".
 * 24 watertight doors, every one worked by hand, none from the bridge. The
 * lowest side scuttles: a partial range forward, in the third-class
 * quarters on the lower deck, 10-inch, their lower edges 5 ft over the
 * designed waterline (at the after end of the range: higher forward with
 * the sheer). Her last voyage [Inq4]: 27 ft mean draught (8.23 m), GM
 * "just over 40 in" (about 1.02 m). Service speed about 18 knots [WE].
 *
 * Rulings (the spec's R1–R5, R7) and every number chosen here ("ours"
 * where no source gives it):
 *
 * - R1, her hull: the Lusitania's liner kit lofted to her size (Lpp
 *   167.64 m, beam 19.96 m), fuller for an 18-knot ship (Froude number
 *   0.23): parallel middle body from x −22 to +16 m, a 2 m bilge radius,
 *   a nearly plumb stem 0.7 m ahead of the forward perpendicular at the
 *   shelter deck and a counter 5.4 m abaft the after one (LOA 570 ft
 *   [WE]): ours. Block coefficient 0.655 at 8.23 m (ours, from those
 *   lines). Sheer (ours, the Lusitania's scaled to her length): 2.2 m
 *   forward and 0.95 m aft at the shelter deck, lowest 6 m abaft
 *   midships. Deck heights are the inquiry's spacings, anchored on the
 *   upper deck at 40 ft (the spec's 12.19 m; the inquiry's load-line
 *   heights put it 6 in higher). Her hull's top is the shelter deck
 *   (`depth`, 14.63 m, the side plated up to it: scuttles between the
 *   upper and shelter decks [Inq1]); the bulkheads stop at the upper deck,
 *   12.19 m, 3.96 m over her waterline on the night.
 * - R1, her bunkers: each boiler room is a centre space and a side bunker
 *   each side (wing cells, the Lusitania's way), each bunker about 2 m
 *   wide (`EMPRESS_WING_Y` 8.0 m off the centre line: three boilers
 *   abreast fill the rest; Gentry's ruling, from her layout). The bunkers
 *   are "not water tight" [Inq1]: `BUNKER_LEAK_M2` of coal doors and gaps
 *   each (ours: the inquiry's water "was able to escape only through
 *   bunker doors into the boiler rooms and relatively slowly" to port
 *   [Inq4]). Permeability 0.7 (ours): hours out of Quebec with 2,300 t of
 *   coal aboard [Inq4] her bunkers were nearly full below the lower deck
 *   (coal about 40% voids), and the sim's wing cell runs on up to the
 *   shelter deck through her side rooms, nearly empty.
 * - R1, mass and stability: her displacement is what this hull gives at
 *   8.23 m in her water, 18,090 t (ours; no displacement is published),
 *   its centre over the centre of buoyancy (no trim), KG for GM 1.02 m.
 * - R2, her night: 1:55 AM [Inq2], water 1,020 kg/m³ (ours: the brackish
 *   estuary off Rimouski), 40 m of water [WE] [PBS], calm, stopped (no
 *   `headway`) [Inq3]. No shelter: she sinks or floats on physics.
 * - R3, her hole: at bulkhead 5, starboard, 14 ft (4.27 m) wide, from
 *   26 ft (7.92 m) under her waterline to 20 ft (6.10 m) over it (46 ft
 *   tall) [Inq4] [PBS]: 33.8 m² under the water (the inquiry's "at least
 *   350 sq ft", 32.5 m²) and 26.0 m² over it. Split at the bulkhead: half
 *   forward (the forward boiler room), half aft (the after one); each half
 *   into the starboard side bunker's shell and, behind it, the boiler room
 *   itself (the Storstad's bow went in at least 25 ft [PBS], through the
 *   bunker): `HOLE_ROOM_SHARE` of each half's area into the room, the rest
 *   into the bunker (ours, calibrated). Each part is two openings, under
 *   and over her waterline (the sim samples an opening at a few heights).
 * - R3, the ships coming apart: the Storstad's bow stayed in the hole
 *   "about five seconds" [WSk] (`BOW_OUT_S`), the gap round her crumpled
 *   stem `BOW_IN_SHARE` of the hole (ours, R10's 15%); then the rest
 *   opens (timed openings, `t`). R10's "Storstad backs out" off keeps only
 *   the first part.
 * - R3, her doors, from the inquiry [Inq4]: the vertical door between the
 *   after boiler room and the engine room "was effectively closed"; the
 *   one between the boiler rooms was tried and would not close (both
 *   rooms flood anyway); the doors above the main deck on the port side
 *   were closed, those tried on the starboard side (the third-class
 *   dining saloon's, the second-class quarters' at the after end of the
 *   boiler rooms) would not close, and "nearly all the watertight doors on
 *   the starboard side between main and upper decks remained open". So
 *   open on the real night: the starboard main-deck door in each of
 *   bulkheads 3 to 9 ("at least one horizontal sliding watertight door
 *   was fitted in each of the bulkheads numbered 3 to 9" [Inq4]), 6 ft ×
 *   2½ ft (ours), in the alleyway `DOOR_Y` off the centre line (ours: it
 *   sits lower on her list, `BulkheadDoor.y`); every door below the main
 *   deck and every port door shut (not listed). Which spaces each joins
 *   is ours: the boiler rooms' centre spaces, else the space itself.
 * - R3, her main deck: over every space but the peaks and the boiler
 *   rooms, the rooms between the main and upper decks (cabins and
 *   alleyways) are the sim's tween rooms (`tweenDeck`), a side room each
 *   side outboard of walls 4 m off the centre line and a middle one
 *   (ours). Water through a starboard door or scuttle lies there under
 *   its own level surface, so its weight stays on her low side (the
 *   inquiry: water reaching the main deck "could find its way freely over
 *   that deck, thus wholly destroying the vessel's stability" [Inq4]). It
 *   goes down through `TWEEN_DOWN_M2_PER_M` (stairways and closed hatches;
 *   over the engine room `ENGINE_DOWN_M2_PER_M`, its casing) and across
 *   the walls through `TWEEN_DOOR_M2_PER_M` (cabin doors, shut at 2 AM):
 *   ours, calibrated.
 * - R4, her portholes, open area `PORTHOLE_OPEN_M2_PER_M` (ours: a 10-inch
 *   scuttle every 2 m or so, about one in three open; no count published)
 *   on each of three rows, each side, following the sheer: the lowest row
 *   from bulkhead 4 to bulkhead 1 (the third-class quarters forward
 *   [Inq1], where "some ports at this level were open" [Inq4]), the
 *   scuttles' middles 5 ft 5 in over the designed waterline at the after
 *   end; the alleyway scuttles between the main and upper decks near her
 *   after end ("water pour through port holes in alleyways and elsewhere
 *   near the after end" [Inq4]), bulkhead 10 to 6, 1.5 m over the main
 *   deck (ours); and those between the upper and shelter decks ("water
 *   entered through open ports" there [Inq4]), bulkhead 9 to 2, 1.4 m
 *   over the upper deck (ours).
 * - Lights: no rule of hers. The sim's dynamo rule (the engine room's
 *   water `DYNAMO_FLOOD_M` deep) puts them out as the water through the
 *   open No. 6 main-deck door comes down the casing, at about 5.6 min
 *   (the accounts' "five or six minutes" [WSk]).
 * - R5: tuned only what no source gives (each value above marked ours,
 *   calibrated); each value and its sensitivity is in the sim README's
 *   "The Empress's calibration".
 * - R7, the blow: the Storstad's bow at bulkhead 5, starboard, 79° off her
 *   course (7 points, the Empress's account, which the inquiry preferred
 *   [Inq2]), 10 knots [Inq2], a straight 30 s run-in (`rammer`). Her bow's
 *   tip, crush and approach are the ram model's for that blow on this
 *   spec, the Empress stopped (`ramOpenings(empress, bowOf(storstad),
 *   …)`; pinned by `storstad.test.ts`): 6.2 m crushed (the inquiry's
 *   "at least 25 ft" into her side is 7.6 m).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

const FT = 0.3048;
const LBP = 550 * FT; // 167.64
const HALF_LBP = LBP / 2; // 83.82: the forward (+) and after (-) perpendiculars
const BEAM = 65.5 * FT; // 19.96 (65½ ft moulded)
const HALF_BEAM = BEAM / 2;
/** LOA 570 ft [WE]: a nearly plumb stem and a counter stern (ours). */
const STEM_X = 84.5; // the stem head at the shelter deck
const STERN_X = round(STEM_X - 570 * FT, 0.01); // -89.24, the counter's end

/** Lowest point of the sheer, a little aft of midships (ours). */
const SHEER_LOW_X = -6;
const SHEER_FWD = 2.2; // shelter deck rise at the forward perpendicular
const SHEER_AFT = 0.95; // and at the after perpendicular

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

function sheerShape(x: number): number {
  if (x >= SHEER_LOW_X) {
    const u = Math.min(1.2, (x - SHEER_LOW_X) / (HALF_LBP - SHEER_LOW_X));
    return SHEER_FWD * u * u;
  }
  const u = Math.min(1.2, (SHEER_LOW_X - x) / (SHEER_LOW_X + HALF_LBP));
  return SHEER_AFT * u * u;
}

/**
 * Heights of her decks above the keel at their lowest point [Inq1],
 * anchored on the upper deck at 40 ft (header): shelter 8 ft over it, main
 * and lower 8 ft apart under it, the orlop 8 ft under the lower deck, the
 * tank top over the 4 ft 6 in double bottom; the lower promenade 8½ ft
 * over the shelter deck, the upper promenade 8 ft over that, the boat deck
 * 32½ ft over the upper deck (45½ ft over the designed waterline).
 */
const DECK_UPPER = round(40 * FT, 0.01); // 12.19
const DECK_SHELTER = round(48 * FT, 0.01); // 14.63
const DECK_MAIN = round(32 * FT, 0.01); // 9.75
const DECK_LOWER = round(24 * FT, 0.01); // 7.32
const DECK_ORLOP = round(16 * FT, 0.01); // 4.88
const TANK_TOP = round(4.5 * FT, 0.01); // 1.37
const DECK_LOWER_PROM = round(56.5 * FT, 0.01); // 17.22
const DECK_UPPER_PROM = round(64.5 * FT, 0.01); // 19.66
const DECK_BOAT = round(72.5 * FT, 0.01); // 22.10

export const EMPRESS_DECKS = [
  { name: "Boat", z: DECK_BOAT },
  { name: "Upper promenade", z: DECK_UPPER_PROM },
  { name: "Lower promenade", z: DECK_LOWER_PROM },
  { name: "Shelter", z: DECK_SHELTER },
  { name: "Upper", z: DECK_UPPER },
  { name: "Main", z: DECK_MAIN },
  { name: "Lower", z: DECK_LOWER },
  { name: "Orlop", z: DECK_ORLOP },
  { name: "Tank top", z: TANK_TOP },
];

/** The shelter deck edge: the top of the hull. */
function empressSheerZ(x: number): number {
  return DECK_SHELTER + sheerShape(x);
}

/** A deck's height at x (every deck follows the shelter deck's sheer). */
function deckZ(deck: number, x: number): number {
  return round(deck + sheerShape(x), 0.01);
}

// ---------------------------------------------------------------------------
// Hull form: the Lusitania's kit (a liner's hollow entrance and run, a
// round forefoot, a counter over the rudder), fuller for her 18 knots.

const PARALLEL_FWD = 16;
const PARALLEL_AFT = -22;
const BILGE_R = 2.0;
const COUNTER_LOW = 7.0; // the run ends at the sternpost below this height
const COUNTER_HIGH = 10.5; // and at the counter's end above this one

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Forward end of the hull at height z (nearly plumb stem, round forefoot). */
function stemX(z: number): number {
  const rake = HALF_LBP + 0.04 * z;
  if (z >= 3) return rake;
  const u = 1 - z / 3;
  return rake - 2.6 * u * u;
}

/** After end of the hull at height z: the sternpost low, the counter high. */
function sternX(z: number): number {
  return (
    -HALF_LBP - (-STERN_X - HALF_LBP) * smoothstep(COUNTER_LOW, COUNTER_HIGH, z)
  );
}

function bilge(z: number): number {
  if (z >= BILGE_R) return 1;
  const d = BILGE_R - z;
  return (
    (HALF_BEAM - BILGE_R + Math.sqrt(BILGE_R * BILGE_R - d * d)) / HALF_BEAM
  );
}

/**
 * Fullness exponent p of the ends' half-breadth, 1 - u^p: hollow low
 * down, fuller at the waterline and with flare up to the deck.
 */
const ENTRANCE_P = [0.8, 1.8, 2.6];
const RUN_P = [0.7, 1.8, 2.7];
function fullness(p: readonly number[], z: number): number {
  return (
    p[0] +
    (p[1] - p[0]) * smoothstep(0, 8.2, z) +
    (p[2] - p[1]) * smoothstep(8.2, DECK_SHELTER, z)
  );
}

/** Half-breadth of the moulded hull at (x, z), 0 outside it. */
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

/** Lowest z at which the hull exists at x. */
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

/** Normalised heights of the offsets, dense at the bilge and the waterline. */
const LEVELS = [
  0, 0.01, 0.035, 0.07, 0.12, 0.2, 0.3, 0.4, 0.5, 0.57, 0.65, 0.75, 0.87, 1,
];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const stations: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = STERN_X + ((STEM_X - STERN_X) * i) / (STATION_COUNT - 1);
    const top = empressSheerZ(x);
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
// Watertight subdivision [Inq1]: ten bulkheads, every one to the upper
// deck, at the inquiry's spacings from the bow (the forward
// perpendicular): x = (275 ft − distance) in metres.

const bulkhead = (fromBowFt: number) => round((275 - fromBowFt) * FT, 0.01);

/** The bulkheads' ship-frame x, No. 1 (collision) to No. 10. */
export const EMPRESS_BH = {
  1: bulkhead(34.5), // 73.30: collision bulkhead
  2: bulkhead(75), // 60.96
  3: bulkhead(124.5), // 45.87
  4: bulkhead(176), // 30.18: forward boiler room's fore end
  5: bulkhead(263.5), // 3.51: between the boiler rooms
  6: bulkhead(351), // -23.16: after boiler room | engine room
  7: bulkhead(420.5), // -44.35: engine room | cold stores
  8: bulkhead(443), // -51.21
  9: bulkhead(483.5), // -63.55
  10: bulkhead(517), // -73.76: steering compartment
} as const;
const BH = EMPRESS_BH;

/**
 * The side bunkers' inner (bunker) bulkhead, this far off the centre line
 * (m): each side bunker about 2 m wide at her waterline, three boilers
 * abreast in the 16 m between them (header).
 */
export const EMPRESS_WING_Y = 8.0;
/** Her side bunkers' share for water (header): ours. */
const BUNKER_PERMEABILITY = 0.7;
/** Coal doors and gaps in each bunker bulkhead ("not water tight"
 *  [Inq1]): ours. */
const BUNKER_LEAK_M2 = 0.02;

/** Top of a bulkhead at x: the upper deck there. */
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

/** A boiler room with its side bunkers: centre, port wing, starboard wing. */
function boilerRoom(
  id: string,
  label: string,
  fromX: number,
  toX: number
): Compartment[] {
  const y = EMPRESS_WING_Y;
  const leak = { crossFlowM2: BUNKER_LEAK_M2 };
  const wing = { permeability: BUNKER_PERMEABILITY, ...leak };
  return [
    compartment(id, label, "boiler", fromX, toX, {
      span: { side: "centre", y },
      ...leak,
    }),
    compartment(`${id}-port`, `${label} left bunker`, "boiler", fromX, toX, {
      span: { side: "port", y },
      ...wing,
    }),
    compartment(`${id}-stbd`, `${label} right bunker`, "boiler", fromX, toX, {
      span: { side: "starboard", y },
      ...wing,
    }),
  ];
}

/** The main deck's rooms walls (m, + to port): her side cabins and
 *  alleyways each side, the middle between (ours). */
const TWEEN_WALLS: readonly number[] = [-4, 4];
/** Open area down from the main deck (stairways, hatches, trunks) and
 *  across its walls (cabin and alleyway doors), m² per metre of length
 *  (ours, calibrated). */
export const TWEEN_DOWN_M2_PER_M = 0.005;
export const TWEEN_DOOR_M2_PER_M = 0.002;
export const ENGINE_DOWN_M2_PER_M = 0.05;

/** A space with the main deck over it: the rooms between the main and
 *  upper decks over it are the sim's tween rooms (`tweenDeck`). */
function underMain(
  id: string,
  label: string,
  kind: Compartment["kind"],
  fromX: number,
  toX: number,
  down = TWEEN_DOWN_M2_PER_M
): Compartment {
  return compartment(id, label, kind, fromX, toX, {
    tweenDeck: {
      z: deckZ(DECK_MAIN, (fromX + toX) / 2),
      wallsY: TWEEN_WALLS,
      downM2PerM: down,
      doorM2PerM: TWEEN_DOOR_M2_PER_M,
    },
  });
}

const COMPARTMENTS: Compartment[] = [
  {
    ...compartment("aft-peak", "Steering room", "stern", STERN_X, BH[10]),
    aftBulkheadTopZ: round(empressSheerZ(STERN_X), 0.01),
  },
  underMain("hold6", "Back hold", "hold", BH[10], BH[9]),
  underMain("hold5", "Hold 5", "hold", BH[9], BH[8]),
  underMain("stores", "Cold stores", "shaft", BH[8], BH[7]),
  underMain(
    "engine",
    "Engine room",
    "engine",
    BH[7],
    BH[6],
    ENGINE_DOWN_M2_PER_M
  ),
  ...boilerRoom("br2", "Back boiler room", BH[6], BH[5]),
  ...boilerRoom("br1", "Front boiler room", BH[5], BH[4]),
  underMain("deep-tank", "Deep tanks", "hold", BH[4], BH[3]),
  underMain("hold2", "Hold 2", "hold", BH[3], BH[2]),
  underMain("hold1", "Hold 1", "hold", BH[2], BH[1]),
  {
    ...compartment("fore-peak", "Front peak", "peak", BH[1], STEM_X),
    fwdBulkheadTopZ: round(empressSheerZ(STEM_X), 0.01),
  },
];

// ---------------------------------------------------------------------------
// Her night (R2, R3).

/** Her draught on the night (27 ft mean [Inq4]). */
const DRAUGHT = round(27 * FT, 0.01); // 8.23

/** Where the Storstad's stem struck: bulkhead 5, starboard (R3, R7). */
export const EMPRESS_HIT_X = BH[5];
/** The hole [Inq4] [PBS]: 14 ft wide, 26 ft under her waterline, 20 ft
 *  over it. */
const HOLE_WIDTH = round(14 * FT, 0.01); // 4.27
const HOLE_LOW = round(DRAUGHT - 26 * FT, 0.01); // 0.31
const HOLE_HIGH = round(DRAUGHT + 20 * FT, 0.01); // 14.33
/** The share of each half of the hole that opens the boiler room behind
 *  the bunker (the rest opens the bunker's shell): ours, calibrated. */
export const HOLE_ROOM_SHARE = 0.5;

/** The share of the hole open while the Storstad's bow is in it (the gap
 *  round her crumpled stem): ours, as R10's "Storstad backs out" toggle. */
export const BOW_IN_SHARE = 0.15;
/** Seconds her bow stayed in the hole before the ships came apart: "about
 *  five seconds" [WSk]. */
export const BOW_OUT_S = 5;

function holeParts(): Opening[] {
  const out: Opening[] = [];
  const half = HOLE_WIDTH / 2;
  const bands = [
    [HOLE_LOW, DRAUGHT],
    [DRAUGHT, HOLE_HIGH],
  ] as const;
  const stages = [
    [0, BOW_IN_SHARE],
    [BOW_OUT_S, 1 - BOW_IN_SHARE],
  ] as const;
  for (const [t, share] of stages)
    for (const [room, x] of [
      ["br1", round(BH[5] + half / 2, 0.01)],
      ["br2", round(BH[5] - half / 2, 0.01)],
    ] as const)
      for (const [zLow, zHigh] of bands) {
        const area = half * (zHigh - zLow) * share;
        for (const [id, part] of [
          [`${room}-stbd`, 1 - HOLE_ROOM_SHARE],
          [room, HOLE_ROOM_SHARE],
        ] as const) {
          if (part <= 0) continue;
          out.push({
            compartmentId: id,
            areaM2: round(area * part, 0.01),
            zLow,
            zHigh,
            x,
            side: "starboard",
            ...(t > 0 ? { t } : {}),
          });
        }
      }
  return out;
}

const REAL_NIGHT: Opening[] = holeParts();

/**
 * The Storstad as she struck her (R7, header). `bowXM`, `crushM` and
 * `approachM` are the ram model's for this blow (`storstad.test.ts`
 * checks them within 1%).
 */
const RAMMER: RammerSpec = {
  kind: "storstad",
  hitX: EMPRESS_HIT_X,
  side: "starboard",
  angleDeg: 79,
  speedKn: 10,
  approachS: 30,
  path: "straight",
  bowXM: 67.57,
  crushM: 6.22,
  approachM: 6.22,
  // Her bow stayed in the hole about five seconds before the ships came
  // apart (R3): the scene holds it there as the sim's hole opens.
  holdS: BOW_OUT_S,
  // Then she fell away into the fog (the ships lost sight of each other
  // [Inq2]): drifting out from her side at about half a knot (ours, a
  // look: 0.25 m/s puts her about 200 m off as the Empress goes).
  driftMs: 0.25,
};

/** The whole hole's area (m²): 33.8 under her waterline, 26.0 over it. */
export const EMPRESS_HOLE_M2 = round(HOLE_WIDTH * (HOLE_HIGH - HOLE_LOW), 0.01);

/**
 * The starboard doors that would not close (R3, header): each a door in
 * the transverse bulkhead between two neighbouring spaces.
 */
const PASSAGE_DOOR_M2 = round(6 * FT * 2.5 * FT, 0.01); // 1.39
/** Where across her the starboard passage doors are: in the alleyway
 *  inboard of the side cabins (m off the centre line, ours). */
const DOOR_Y = 6.5;
/** The starboard doors above the main deck left open [Inq4], bulkhead by
 *  bulkhead: [bulkhead, the space abaft it, the space forward of it]. */
const OPEN_DOORS: readonly (readonly [keyof typeof BH, string, string])[] = [
  [3, "deep-tank", "hold2"],
  [4, "br1", "deep-tank"],
  [5, "br2", "br1"],
  [6, "engine", "br2"],
  [7, "stores", "engine"],
  [8, "hold5", "stores"],
  [9, "hold6", "hold5"],
];
const DOORS: BulkheadDoor[] = OPEN_DOORS.map(([n, aftId, fwdId]) => ({
  id: `bh${n}-main-stbd`,
  aftId,
  fwdId,
  x: BH[n],
  y: -DOOR_Y,
  zLow: deckZ(DECK_MAIN, BH[n]),
  zHigh: round(deckZ(DECK_MAIN, BH[n]) + 6 * FT, 0.01),
  areaM2: PASSAGE_DOOR_M2,
  kind: "door",
}));

/**
 * Her open scuttles (R4, header), on each of her three rows: a 10-inch
 * scuttle (0.051 m²) about every 2 m, about one in three open (ours).
 */
export const PORTHOLE_OPEN_M2_PER_M = 0.0085;
/** The row's middle (m over the keel) at its after end: the lower edge
 *  5 ft over the designed waterline (27½ ft), plus half a scuttle. */
const PORT_Z_AFT = round((27.5 + 5) * FT + 0.127, 0.01); // 10.03
/** The higher rows, open [Inq4]: the alleyway scuttles between the main
 *  and upper decks near her after end (bulkhead 10 to 6, her second-class
 *  quarters), their middles this far over the main deck; and the scuttles
 *  between the upper and shelter decks (bulkhead 9 to 2), this far over
 *  the upper deck (ours, her profile). Open area as the lowest row's. */
const ALLEY_PORT_OVER_MAIN = 1.5;
const UPPER_PORT_OVER_UPPER = 1.4;
const PORTHOLES: PortholeRow[] = (["port", "starboard"] as const).flatMap(
  (side): PortholeRow[] => {
    const row = (z: number, fromX: number, toX: number): PortholeRow => ({
      z: round(z, 0.01),
      fromX,
      toX,
      side,
      openM2PerM: PORTHOLE_OPEN_M2_PER_M,
      followsSheer: true,
    });
    const mid = (from: number, to: number) => (from + to) / 2;
    return [
      row(
        PORT_Z_AFT + sheerShape(mid(BH[4], BH[1])) - sheerShape(BH[4]),
        BH[4],
        BH[1]
      ),
      row(
        deckZ(DECK_MAIN, mid(BH[10], BH[6])) + ALLEY_PORT_OVER_MAIN,
        BH[10],
        BH[6]
      ),
      row(
        deckZ(DECK_UPPER, mid(BH[9], BH[2])) + UPPER_PORT_OVER_UPPER,
        BH[9],
        BH[2]
      ),
    ];
  }
);

/**
 * Her superstructure (ours, from her profile and [Inq1]'s decks): a
 * forecastle and a poop one tier high; the shelter deck's house under the
 * lower promenade deck (390 ft [Inq1]), plated at her side (it has
 * scuttles [Inq1]); on it the promenade house to the upper promenade deck,
 * inboard of the lower promenade's open walk; on that the boat deck's
 * house, inboard of the upper promenade's walk. The walks' breadth
 * (`PROMENADE_WALK_M`, ours) leaves the houses narrower than her hull.
 * Flat tops at each deck's height at the box's middle.
 */
const FORECASTLE_AFT = 64;
const HOUSE_AFT = -70;
const HOUSE_FWD = round(HOUSE_AFT + 390 * FT, 0.1); // 48.9
const PROM_HOUSE_AFT = -58;
const PROM_HOUSE_FWD = 44;
const BOAT_HOUSE_AFT = -40;
const BOAT_HOUSE_FWD = 38;
const POOP_FWD = -76;
/** The open promenade walk outside each upper house (m, ours). */
const PROMENADE_WALK_M = 3;
const LOWER_PROM_Z = deckZ(DECK_LOWER_PROM, (HOUSE_AFT + HOUSE_FWD) / 2);
const UPPER_PROM_Z = deckZ(
  DECK_UPPER_PROM,
  (PROM_HOUSE_AFT + PROM_HOUSE_FWD) / 2
);
const SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    fromX: STERN_X,
    toX: POOP_FWD,
    topZ: deckZ(DECK_LOWER_PROM, (STERN_X + POOP_FWD) / 2),
  },
  { fromX: HOUSE_AFT, toX: HOUSE_FWD, topZ: LOWER_PROM_Z },
  {
    fromX: PROM_HOUSE_AFT,
    toX: PROM_HOUSE_FWD,
    baseZ: LOWER_PROM_Z,
    topZ: UPPER_PROM_Z,
    halfBreadthM: round(HALF_BEAM - PROMENADE_WALK_M, 0.01),
  },
  {
    fromX: BOAT_HOUSE_AFT,
    toX: BOAT_HOUSE_FWD,
    baseZ: UPPER_PROM_Z,
    topZ: deckZ(DECK_BOAT, (BOAT_HOUSE_AFT + BOAT_HOUSE_FWD) / 2),
    halfBreadthM: round(HALF_BEAM - 2 * PROMENADE_WALK_M, 0.01),
  },
  {
    fromX: FORECASTLE_AFT,
    toX: STEM_X,
    topZ: deckZ(DECK_LOWER_PROM, (FORECASTLE_AFT + STEM_X) / 2),
  },
];

/** Her funnels: over the middle of each boiler room (the forward one's
 *  uptakes, the after one's [Inq1]: "between the funnels" is bulkhead 5). */
const FUNNEL_X = [
  round((BH[4] + BH[5]) / 2, 0.1),
  round((BH[5] + BH[6]) / 2, 0.1),
];

/**
 * Her paint (R11): Canadian Pacific's Atlantic colours of 1914, a black
 * hull with a red boot-top, white upperworks and buff funnels with black
 * tops (the chequered funnel came later); "EMPRESS OF IRELAND" in gilt on
 * her bows and counter, no logos (`empressRecipe.ts`). Just for fun, the
 * liners' fun paints but White Star's (buff and black, as hers).
 */
const CP_BUFF = 0xbb7f3a;
const CP_TOP = 0x141416;
export const EMPRESS_LIVERIES: readonly Livery[] = [
  {
    id: "canadian-pacific-1914",
    label: "Her Canadian Pacific colours, 1914",
    year: 1914,
    default: true,
    sources: [
      "The spec's R11: black hull, red boot-top, white superstructure, buff funnels with black tops (Canadian Pacific's Atlantic funnels of the time)",
    ],
    swatches: [CP_BUFF, 0x121315],
    funnelPaint: { funnel: CP_BUFF, top: CP_TOP },
    look: { hull: 0x121315, funnel: CP_BUFF, top: CP_TOP },
  },
  ...linerFun(["fun-white-star"], "canadian-pacific-1914"),
];

export const empress: ShipSpec = {
  id: "empress",
  name: "Empress of Ireland",
  year: 1914,
  lbp: round(LBP, 0.01),
  loa: round(STEM_X - STERN_X, 0.01),
  beam: round(BEAM, 0.01),
  depth: DECK_SHELTER,
  draught: DRAUGHT,
  // What her hull displaces at 8.23 m in 1,020 kg/m³ water (header, R1).
  displacementT: 18090,
  // About 18 knots [WE].
  serviceSpeedKn: 18,
  // GM 1.02 m ("just over 40 in" [Inq4]) over this hull's KM.
  kg: 6.86,
  lcg: -0.84,
  tcg: 0,
  stations: buildStations(),
  sheerZ: empressSheerZ,
  sheerRefDeck: "Shelter",
  superstructure: SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: REAL_NIGHT,
  // The Carpathia's (her size, mild steel, the same yard era): ours.
  girder: { hogMaxNm: 2.0e9, sagMaxNm: 1.8e9 },
  // Nothing scripted: her lights go out by the sim's dynamo rule, and her
  // boats are her model's (`EMPRESS_BOAT_COUNT`), never lowered on screen.
  scripted: [],
  funnels: FUNNEL_X.map((x) => {
    const baseZ = round(deckZ(DECK_BOAT, x) + 0.8, 0.01);
    // About 16 m over the boat deck (ours, her photographs). Look only.
    return { x, baseZ, topZ: round(baseZ + 16, 0.01), dummy: false };
  }),
  decks: EMPRESS_DECKS,
  funnelPaint: EMPRESS_LIVERIES[0].funnelPaint,
  liveries: EMPRESS_LIVERIES,
  seaDepthM: 40,
  clockStartS: 1 * 3600 + 55 * 60, // 1:55 AM [Inq2]
  cause: "collision",
  waterDensity: 1020,
  portholes: PORTHOLES,
  doors: DOORS,
  // The Storstad's run-in before the blow (R7).
  preRollS: 30,
  rammer: RAMMER,
  // She lands as physics leaves her (no rule eases her over or upright):
  // `minListDeg` 360 is never reached, so she keeps her landing list.
  wreck: { restDeg: 0, minListDeg: 360 },
  // A What-if hole where the real night opened none (R10): her real
  // gash's height and area, on her starboard side.
  gash: {
    side: "starboard",
    zLow: HOLE_LOW,
    zHigh: HOLE_HIGH,
    areaM2: EMPRESS_HOLE_M2,
  },
};
