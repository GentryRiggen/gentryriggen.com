import { shownAtClock } from "./clockLapse";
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
 * RMS Queen Elizabeth (Cunard, launched 1938) and the fire in Hong Kong
 * harbour, 9–10 January 1972, as the Seawise University: being refitted as
 * a floating university and cruise ship for C. Y. Tung, moored in the
 * harbour's western anchorage, she caught fire in several places at once
 * on Sunday 9 January [WP-QE] [OLM: "four different locations
 * simultaneously"]; fireboats poured water onto her burning upper decks
 * through the day and night; the water lay high up in her, she listed,
 * the sea came in through openings low on her side, and on 10 January she
 * capsized onto her starboard side [RMG] in the shallow harbour. Nobody
 * died [NAFI]. The fire burned on until 13 January [WP-1972] [RMG].
 *
 * The Normandie's machinery, reused, not copied (sim README, "The Queen
 * Elizabeth's data and sources"): the hoses (`hoses`), the water's level
 * surface in the rooms of her burning decks (`rooms`, `boxWaterAtSide`),
 * the sea through her leaking side doors and open scuttles into the rooms
 * of her tween decks (`tweenDeck`), the harbour floor, and a rule that
 * only lays her at her rest once she is on the floor and past 45°
 * (`aground`). No rule rolls her over. Her story is long (16 hours to her
 * roll, a day in all),
 * so it runs on lapse physics (`lapsePhysics`, the Andrea Doria's): every
 * clock second is a second of physics, and the track is re-timed to shown
 * seconds by `ELIZABETH_CLOCK_LAPSE`.
 *
 * Sources: Wikipedia, "RMS Queen Elizabeth" [WP-QE] and "List of
 * shipwrecks in 1972" [WP-1972]; Royal Museums Greenwich, photograph
 * rmgc-object-1135774 [RMG] (capsized on her starboard side on the 10th,
 * burning until 13 January); Ocean Liners Magazine, "Queen Elizabeth
 * (1940) meets a fiery end" (2021) [OLM]; NAFI / History.com, "Fire breaks
 * out on Queen Elizabeth" [NAFI] (no one killed; the Bond film); Zolima
 * CityMag, "Hong Kong's Ocean Giant, Part II" [ZOL] (the western anchorage;
 * Container Terminal 9). Every number not in them is a ruling with its
 * range here and in the sim README.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Overall, 1,031 ft [WP-QE]. */
const LOA = 314.2;
/** Between perpendiculars (ours: the Normandie's share of her overall
 *  length, 0.93–0.94; no figure found). */
const LBP = 294.0;
/** Beam, 118 ft [WP-QE]. */
const BEAM = 36.0;
const HALF = BEAM / 2;
/** Her draught, 38 ft 9 in [WP-QE]: the hull's lines are drawn to it. */
export const DESIGN_DRAUGHT = 11.8;
/** Keel to her main deck, the top of her black hull (ours, 27–30 m: from
 *  her profile, her 71 m keel to masthead [WP-QE]). */
const DEPTH = 28.6;

// ---------------------------------------------------------------------------
// Decks (14 [Cunard's deck plans, counted]; heights a ruling: no deck plan
// with heights was found): the main deck 28.6 m over the keel, the hull's
// decks under it 2.8 m apart (a liner's, 2.7–3.0 m) to the tank top on a
// 2 m double bottom; over it the promenade deck 3.2 m up, the boat deck
// 3.2 m over that and the sun deck 3.0 m over that. Amidships; the sheer
// lifts them forward and aft.

export const ELIZABETH_DECKS: { name: string; z: number }[] = [
  { name: "Sun", z: 38.0 },
  { name: "Boat", z: 35.0 },
  { name: "Promenade", z: 31.8 },
  { name: "Main", z: DEPTH },
  { name: "A", z: 25.8 },
  { name: "B", z: 23.0 },
  { name: "C", z: 20.2 },
  { name: "D", z: 17.4 },
  { name: "E", z: 14.6 },
  { name: "F", z: 11.8 },
  { name: "G", z: 9.0 },
  { name: "H", z: 6.2 },
  { name: "Tank top", z: 2.0 },
];
const deckAt = (name: string) =>
  ELIZABETH_DECKS.find((d) => d.name === name)!.z;
const PROM_Z = deckAt("Promenade");
const BOAT_Z = deckAt("Boat");
const SUN_Z = deckAt("Sun");
/** The top of the sun deck's houses (a deck's height over it). */
const SUN_TOP_Z = 40.8;

// ---------------------------------------------------------------------------
// Hull (a ruling: no lines plan is public). From her photographs: a raked
// straight stem (more raked than the Queen Mary's), a cruiser stern, a
// fuller hull than the Normandie's (block coefficient about 0.62), no
// bulb, a long parallel middle.

const AP_X = -LBP / 2;
const FP_X = LBP / 2;
/** The cruiser stern's overhang aft of the rudder post (ours, 6–10 m). */
export const STERN_X = round(AP_X - 8.0, 0.01);
/** The stem's top: LOA from the stern. */
export const STEM_X = round(STERN_X + LOA, 0.01);
const MID_AFT_X = -48;
const MID_FWD_X = 30;
/** The run: the bottom rises from here aft to the cruiser stern's foot. */
const RUN_X = -105;
const STERN_FOOT_Z = 9.0;
/** The forefoot: the bottom rises from here to the stem's foot. */
const FOREFOOT_X = 120;
const STEM_FOOT_X = FP_X - 2;

/**
 * Her main deck's edge (ours, from her photographs): level amidships at
 * 28.6 m, rising 3.6 m to the stem and 1.6 m to the stern (a parabola from
 * x 20 m forward and −40 m aft).
 */
export function elizabethSheerZ(x: number): number {
  if (x > 20) return DEPTH + 3.6 * ((x - 20) / (STEM_X - 20)) ** 2;
  if (x < -40) return DEPTH + 1.6 * ((-40 - x) / (-40 - STERN_X)) ** 2;
  return DEPTH;
}

/** Height of the section's bottom at x. */
function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - STERN_X);
    return STERN_FOOT_Z * u ** 1.6;
  }
  if (x > FOREFOOT_X) {
    if (x <= STEM_FOOT_X) {
      const u = (x - FOREFOOT_X) / (STEM_FOOT_X - FOREFOOT_X);
      return 1.2 * u ** 2;
    }
    // The raked stem: from its foot to its top.
    const u = (x - STEM_FOOT_X) / (STEM_X - STEM_FOOT_X);
    return 1.2 + (elizabethSheerZ(STEM_X) - 0.5 - 1.2) * u ** 0.9;
  }
  return 0;
}

const FWD_POWER = 1.5;
const AFT_POWER = 1.2;
const AFT_TAPER = 0.8;
const FULL_MID = 3.4;
const FULL_END = 1.8;

/** Waterline half-breadth at x. */
function waterlineHB(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return HALF;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_FOOT_X + 6 - MID_FWD_X));
    return HALF * (1 - u ** FWD_POWER);
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return HALF * (1 - AFT_TAPER * u ** AFT_POWER);
}

/** Main-deck half-breadth at x (flare forward, the round stern aft). */
function deckHB(x: number): number {
  if (x <= 45) {
    if (x >= MID_AFT_X) return HALF;
    const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
    return HALF * Math.sqrt(Math.max(0.02, 1 - u ** 3));
  }
  const u = Math.min(1, (x - 45) / (STEM_X - 45));
  return HALF * Math.sqrt(Math.max(0, 1 - u ** 2.3));
}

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
  13.5,
  16.5,
  20,
  24,
];

function buildStations(): HullStation[] {
  const n = 71;
  const out: HullStation[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = round(STERN_X + ((STEM_X - STERN_X) * i) / (n - 1), 0.01);
    const top = elizabethSheerZ(x);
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
// Watertight subdivision (a ruling: no published plan was found): 14
// compartments. Her machinery on the unit system, two boiler rooms and an
// engine room each (12 boilers in all, half the Queen Mary's [WP-QE]),
// the turbo-generators between them; the shaft tunnels and steering gear
// aft; holds, stores and the fore peak forward (collision bulkhead 17 m
// aft of the forward perpendicular, 5.8% of LBP: SOLAS 5–8%). Every
// bulkhead to D deck (17.4 m), the peaks to the main deck.

const D_DECK_Z = deckAt("D");
const COMP: readonly [
  id: string,
  label: string,
  kind: Compartment["kind"],
  toX: number,
][] = [
  ["aft-peak", "Steering gear", "stern", -136],
  ["tunnels", "Shaft tunnels", "shaft", -110],
  ["er-aft", "After engine room", "engine", -86],
  ["br-aft", "After boiler rooms", "boiler", -58],
  ["generators", "Turbo-generator room", "engine", -40],
  ["er-fwd", "Forward engine room", "engine", -16],
  ["br-fwd", "Forward boiler rooms", "boiler", 14],
  ["stores", "Stores and baggage", "hold", 38],
  ["hold5", "Hold 5", "hold", 58],
  ["hold4", "Hold 4", "hold", 78],
  ["hold3", "Hold 3", "hold", 98],
  ["hold2", "Hold 2", "hold", 116],
  ["hold1", "Hold 1", "hold", 130],
  ["fore-peak", "Fore peak", "peak", STEM_X],
];
/** Her holds in 1972: empty for the refit (no cargo): permeability 0.9
 *  (ours, 0.85–0.95), as the Normandie's in 1942. */
const HOLD_PERMEABILITY = 0.9;

// Her tween decks (the Normandie's cut): every space but the peaks is cut
// at F deck (11.8 m, the deck at her design waterline, under her side
// doors and scuttles) into the space under it and rooms over it to her
// deck edge, port and starboard (cabins, crew spaces, stores).
const TWEEN_Z = deckAt("F");
const TWEEN_WALLS: readonly number[] = [0];
/** Open area down from the tween decks (m² per metre of length; ours
 *  0–0.001, as the Normandie's). */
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
      aftBulkheadTopZ: i === 0 ? elizabethSheerZ(STERN_X) : D_DECK_Z,
      fwdBulkheadTopZ:
        i === COMP.length - 1
          ? elizabethSheerZ(STEM_X)
          : i === COMP.length - 2
            ? elizabethSheerZ(toX)
            : D_DECK_Z,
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
// The superstructure (a ruling from her photographs): named tiers over the
// main deck. `promenade`: the promenade deck's house (her lounges, the
// ballroom, the enclosed promenades) to the boat deck; `boat`: the boat
// deck's house inboard of her boats, to the sun deck; `sun`: the sun
// deck's houses round her funnels; `aft`: her stern's terraces; `bridge`:
// the wheelhouse and officers' house forward. The fires broke out in
// several places at once [OLM]: in the sim, as for the Normandie, the
// three high tiers burn and take the hoses' water. Each is cut into rooms
// 3 m wide side by side (the Normandie's `rooms`, sim README), seeping
// across through `ROOM_DOOR_M2`.

/** Floor openings per box (m²; shut, as the Normandie's: README). */
export const DRAIN_M2 = { promenade: 0, boat: 0, sun: 0 };
const DRAIN_Y = [-9, 0, 9];
const ROOM_WALLS = [-15, -12, -9, -6, -3, 0, 3, 6, 9, 12, 15];
/** Open area through each wall (m², along the box; ours 0–0.001). */
export const ROOM_DOOR_M2 = 0.0005;
const ROOMS = { wallsY: ROOM_WALLS, doorM2: ROOM_DOOR_M2 };

export const ELIZABETH_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  { id: "aft", fromX: STERN_X + 2, toX: -104, topZ: PROM_Z, halfBreadthM: 15 },
  {
    id: "promenade",
    fromX: -104,
    toX: 92,
    topZ: BOAT_Z,
    drainM2: DRAIN_M2.promenade,
    drainY: DRAIN_Y,
    rooms: ROOMS,
  },
  {
    id: "boat",
    fromX: -86,
    toX: 78,
    baseZ: BOAT_Z,
    topZ: SUN_Z,
    halfBreadthM: 13.5,
    drainM2: DRAIN_M2.boat,
    drainY: DRAIN_Y,
    rooms: ROOMS,
  },
  {
    id: "sun",
    fromX: -50,
    toX: 62,
    baseZ: SUN_Z,
    topZ: SUN_TOP_Z,
    halfBreadthM: 10.5,
    drainM2: DRAIN_M2.sun,
    drainY: [-6, 0, 6],
    rooms: ROOMS,
  },
  {
    id: "bridge",
    fromX: 78,
    toX: 92,
    baseZ: BOAT_Z,
    topZ: SUN_Z,
    halfBreadthM: 12,
  },
];

// ---------------------------------------------------------------------------
// Her funnels [WP-QE]: two, upright and self-supporting (no guy wires),
// larger and closer together than the Queen Mary's three. Positions and
// heights from her profile (a ruling: keel to funnel top about 59.5 m). They
// lay down with her, flat over the water: they never fall.

const FUNNELS: ShipSpec["funnels"] = [
  { x: 34, baseZ: SUN_Z, topZ: 59.5, dummy: false, falls: false },
  { x: -22, baseZ: SUN_Z, topZ: 59.5, dummy: false, falls: false },
];

// ---------------------------------------------------------------------------
// Her side openings (the Normandie's ruling): side doors and cargo ports
// on both sides (moored at buoys in the open anchorage: the sea on both
// sides of her), shut but not tight for the refit (hoses and cables run
// through), so they leak once the list puts them under; a share of her
// scuttles stood open for the workmen. Areas calibrated inside the ranges
// below (README calibration).

/** Each side door's leak (m²; ours 0.005–0.01). */
export const SIDE_DOOR_M2 = 0.007;
/** Their sills over the keel (ours: on E deck, 14.6 m). */
export const SIDE_DOOR_SILL_Z = 14.6;
const SIDE_DOOR_TOP_Z = 16.6;
/** Where they are along each side (ours: the baggage and stores doors
 *  forward and aft of her machinery, the crew's gangway aft). */
const SIDE_DOOR_XS = [-96, 28, 56, 84];

const SIDE_DOORS: Opening[] = SIDE_DOOR_XS.flatMap((x) => {
  const c = COMPARTMENTS.find((k) => x >= k.fromX && x < k.toX)!;
  return (["port", "starboard"] as const).map((side) => ({
    compartmentId: c.id,
    areaM2: SIDE_DOOR_M2,
    zLow: SIDE_DOOR_SILL_Z,
    zHigh: SIDE_DOOR_TOP_Z,
    x,
    side,
  }));
});

/**
 * Her open scuttles, both sides: rows on D and C decks over her length
 * (ours: one in thirty open, `SCUTTLE_OPEN_M2_PER_M` 0.002–0.008 m²/m).
 */
export const SCUTTLE_OPEN_M2_PER_M = 0.004;
const SCUTTLE_ROWS = [18.4, 21.2];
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
// Her time. The story clock starts at 11:00 AM on Sunday 9 January 1972
// (ours: the sources say only that the fires broke out that Sunday; 10–12
// AM). The lapse: ×1 for the first ten minutes (the fires break out), ×10
// through the day and night to 3:00 AM, ×3 from then for her capsize.

const CLOCK_START_S = 11 * 3600;
/** Clock seconds after 11:00 AM on the 9th of h:m on `day` (9 or 10). */
export function onFireDay(h: number, m = 0, day: 9 | 10 = 9): number {
  return h * 3600 + m * 60 + (day - 9) * 86400 - CLOCK_START_S;
}

export const ELIZABETH_CLOCK_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [600, 600],
  [600 + (onFireDay(3, 0, 10) - 600) / 10, onFireDay(3, 0, 10)],
  [600 + (onFireDay(3, 0, 10) - 600) / 10 + 1200, onFireDay(3, 0, 10) + 3600],
];

const at = (clockS: number) =>
  round(shownAtClock({ clockLapse: ELIZABETH_CLOCK_LAPSE }, clockS), 0.1);

/** Each moment of her story: its shown second (from her clock). */
export const ELIZABETH_TIMES = {
  /** The fireboats arrive and start pouring (ours: 11:30 AM). */
  hosesOn: at(onFireDay(11, 30)),
  /** Her lights go out as the fires reach her wiring (ours: 12:30 PM). */
  lightsOut: at(onFireDay(12, 30)),
  /** Dusk over the harbour (ours: about 6:00 PM in January). */
  dusk: at(onFireDay(18)),
  /** The fireboats pull back once she is over (ours: 7:00 AM on the 10th:
   *  past her capsize in every run that goes over). */
  hosesOff: at(onFireDay(7, 0, 10)),
  /** Dawn on the 10th (ours: about 7:00 AM). */
  dawn: at(onFireDay(7, 0, 10)),
  /** The run's end: noon on the 10th (ours). */
  end: at(onFireDay(12, 0, 10)),
};

// ---------------------------------------------------------------------------
// Her sea cocks (What if, as the Normandie's): openings low in her
// machinery spaces, both sides, from 2:00 PM (ours: the earliest a crew
// could have been sent below), each 0.25 m² (ours, 0.1–0.4: enough to
// settle her upright on the harbour floor before the water up high rolls
// her).

export const SEA_COCK_M2 = 0.25;
const SEA_COCK_T = at(onFireDay(14));
const SEA_COCKS: Opening[] = (
  ["er-aft", "br-aft", "generators", "er-fwd", "br-fwd"] as const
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
// The hoses: fireboats round her on both sides (moored in open water, they
// could reach both), from 11:30 AM until she lay over; rates are what
// stays aboard (most hose water runs off). The share that lands on her
// starboard side is a calibration (ours, 50–65%: the wind, the boats'
// places and her refit's open side doors are not recorded; she went over
// to starboard [RMG]); the total is chosen so she capsizes on the 10th
// (README calibration).

/** Total water kept aboard from the hoses (m³/s, ours: README). */
export const HOSE_M3S = 0.125;
/** The starboard share (ours: README calibration). */
export const STARBOARD_SHARE = 0.58;
const BURNING = ["promenade", "boat", "sun"] as const;
export const ELIZABETH_HOSES: readonly HoseSpec[] = [
  {
    id: "fireboats-starboard",
    side: "starboard",
    into: BURNING,
    fromT: ELIZABETH_TIMES.hosesOn,
    toT: ELIZABETH_TIMES.hosesOff,
    m3s: round(HOSE_M3S * STARBOARD_SHARE, 0.001),
  },
  {
    id: "fireboats-port",
    side: "port",
    into: BURNING,
    fromT: ELIZABETH_TIMES.hosesOn,
    toT: ELIZABETH_TIMES.hosesOff,
    m3s: round(HOSE_M3S * (1 - STARBOARD_SHARE), 0.001),
  },
];

// ---------------------------------------------------------------------------
// Paints (from her photographs: no written colour source). Cunard's (her
// famous look): a black hull over a red boot-topping, white
// upperworks, Cunard red funnels with black tops and two thin black bands.
// The Seawise University's, January 1972 (her story's, the default): white hull, white upperworks,
// her owner's funnel colours (ours: the Orient Overseas Line's creamy
// yellow with a black top, as on their ships' funnels; the plum blossom
// on it is left to her model).

const CUNARD_FUNNEL = { funnel: 0xcc5a28, top: 0x16171a };
const SEAWISE_FUNNEL = { funnel: 0xe9cf7a, top: 0x16171a };

export const ELIZABETH_LIVERIES: readonly Livery[] = [
  {
    id: "seawise-1972",
    label: "Seawise University, 1972",
    year: 1972,
    // How she looked in her story: the paint she starts in.
    default: true,
    sources: [
      "Photographs of her in Hong Kong, 1971–72: an all-white hull and upperworks",
      "Funnels: the Orient Overseas Line's creamy yellow with a black top (a ruling: no colour photograph of her funnels was checked)",
    ],
    swatches: [0xeeece4, SEAWISE_FUNNEL.funnel],
    funnelPaint: SEAWISE_FUNNEL,
    look: {
      hull: 0xeeece4,
      funnel: SEAWISE_FUNNEL.funnel,
      top: SEAWISE_FUNNEL.top,
    },
  },
  {
    id: "cunard-1946",
    label: "Her Cunard colours",
    year: 1946,
    sources: [
      "Photographs of her 1946–1968 (no written colour source): black hull, red boot-topping, white upperworks, Cunard red funnels with black tops and two thin black bands",
    ],
    swatches: [0x16171a, CUNARD_FUNNEL.funnel],
    funnelPaint: CUNARD_FUNNEL,
    look: {
      hull: 0x16171a,
      funnel: CUNARD_FUNNEL.funnel,
      top: CUNARD_FUNNEL.top,
    },
  },
  // Just for fun, as the other liners'. Cunard's red funnels are her own.
  ...linerFun(["fun-cunard"], "cunard-1946"),
];

/**
 * Her 1972 condition (ours: README calibration): light for the refit,
 * 62,000 t, no passengers, little fuel; KG chosen for a GM of 1–3 m
 * upright, as the Normandie's.
 */
export const DISPLACEMENT_1972_T = 62000;
export const KG_1972 = 13.0;
/** The harbour's floor at her moorings (ours, 12–18 m: the western
 *  anchorage; on her side she lay half out of the water). */
const SEA_DEPTH_M = 15;
/** Her roll from where physics left her on the floor (past 45°) to her
 *  rest on her starboard side (clock s, ours). */
const AGROUND_ROLL_S = 900;
/** Her rest on her side (ours, 70–85°: her wreck photographs). */
const REST_DEG = 75;
/**
 * Her moorings in the anchorage (a ruling, as the American Heritage's
 * lines): she stays where she lay until she touches the floor (a one-point
 * drift path), not carried off by the sim's slow drift over her day.
 */
const AT_HER_MOORINGS = { startMs: 0, path: [[0, 0, 0, 0]] } as const;

export const elizabeth: ShipSpec = {
  id: "elizabeth",
  name: "Queen Elizabeth",
  year: 1940,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DEPTH,
  // Her light 1972 draught for the refit (ours, as the Normandie's light
  // 1942 one): her waterline drawn and in the line-up; the sim floats her
  // by her displacement whatever it says.
  draught: 9.8,
  displacementT: DISPLACEMENT_1972_T,
  // Her service speed, about 28.5 knots [WP-QE] (ram mode).
  serviceSpeedKn: 28.5,
  kg: KG_1972,
  lcg: -3.0,
  tcg: 0,
  stations: STATIONS,
  sheerZ: elizabethSheerZ,
  sheerRefDeck: "Main",
  superstructure: ELIZABETH_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: SIDE_DOORS,
  // Of the order of a large 1930s liner's section, as the Normandie's.
  girder: { hogMaxNm: 30e9, sagMaxNm: 30e9 },
  scripted: [],
  funnels: FUNNELS,
  decks: ELIZABETH_DECKS,
  portholes: SCUTTLES,
  seaDepthM: SEA_DEPTH_M,
  clockStartS: CLOCK_START_S,
  clockLapse: ELIZABETH_CLOCK_LAPSE,
  // Her clock names the day: Sunday 9 January 1972, then Monday.
  clockDate: { year: 1972, month: 1, day: 9 },
  lapsePhysics: true,
  cause: "fire",
  // Hong Kong harbour: sea water, freshened a little by the Pearl River
  // (ours, 1015–1025).
  waterDensity: 1020,
  hoses: ELIZABETH_HOSES,
  seaCocks: SEA_COCKS,
  // Her engines and boilers cold for the refit: no pumps (ours).
  pumpsM3s: 0,
  headway: AT_HER_MOORINGS,
  // Dark but for the fire once it reaches her wiring (a rule, ours: a
  // ship in refit, no emergency lights burning).
  blackout: {
    compartmentId: "generators",
    depthM: 2.0,
    emergencyLight: 0,
    atT: ELIZABETH_TIMES.lightsOut,
  },
  slowOnFloor: true,
  boxWaterAtSide: true,
  aground: {
    restDeg: REST_DEG,
    minListDeg: 45,
    pace: [[AGROUND_ROLL_S, REST_DEG]],
    paceFromStart: true,
  },
  endS: ELIZABETH_TIMES.end,
  // Her default paint's (Seawise 1972, her story's).
  funnelPaint: SEAWISE_FUNNEL,
  liveries: ELIZABETH_LIVERIES,
};

/** For the data tests. */
export { compOf as elizabethComp };
