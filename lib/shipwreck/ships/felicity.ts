import { shownAtClock } from "./clockLapse";
import { carCarrierFun } from "./funPaints";
import type {
  Compartment,
  HoseSpec,
  HullStation,
  Livery,
  Opening,
  ShipSpec,
} from "./types";

/**
 * The car carrier Felicity Ace, 16 February – 1 March 2022: the ship full
 * of cars that burned for two weeks off the Azores.
 *
 * A pure car and truck carrier (PCTC: a tall closed box from her
 * waterline to her top deck), built by Shin Kurushima at Ōnishi
 * (Imabari), Japan, yard no. 5306, completed 5 October 2005; Panama flag,
 * owned by Snowscape Car Carriers and operated by Mitsui O.S.K. Lines.
 * 199.99 m overall, 32.26 m beam, 9.7 m service draught; 60,118 GT,
 * 17,738 t deadweight; one diesel of 15,286 kW, one propeller, 22.3 knots
 * [WP] [VF]. She sailed from Emden on 10 February 2022 for Davisville,
 * Rhode Island, with 3,965 Volkswagen Group cars [WP]. On the morning of
 * Wednesday 16 February a fire broke out in a cargo deck about 90 nm
 * south-west of Faial [ME1]; all 22 crew left her in a lifeboat, were
 * picked up by the tanker Resilient Warrior and flown to Horta by a
 * Portuguese Navy helicopter: nobody was hurt [ME1] [JAL]. She burned
 * and drifted east for days; salvage tugs cooled her with water from
 * about 22 February [CD] [NBC]; a salvage team boarded her (no flames,
 * still hot midships) and the tug Bear took her in tow for the lee of
 * Faial [ME2] [MLB]. On Tuesday 1 March at about 09:00, under tow in
 * rough seas, she listed 45° to starboard, capsized and sank in about
 * 3,000 m [WP] [ML]. What started the fire is not known: lithium-ion
 * batteries in electric cars were suspected, never proven [WP].
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-14-shipwreck-
 * felicity-design.md, has every figure and link): Wikipedia, "Felicity
 * Ace" [WP]; Maritime Executive [ME1] [ME2]; Jalopnik [JAL]; MarineLink
 * [MLB] [ML]; NBC News [NBC]; ClickOnDetroit/AP [CD]; NPR [NPR]; Marine
 * Log [MLG]; VesselFinder, IMO 9293911 [VF]; her photographs (Wikimedia
 * Commons).
 *
 * Rulings (the spec's R1–R6, R10; "ours" where no source gives it):
 *
 * - R1, her cause: `"carfire"`, a fire in her car decks; nothing struck
 *   her.
 * - Her hull (ours, a PCTC of her size; no lines plan is public): LBP
 *   190 m (her 199.99 m overall less a 4 m transom overhang aft and the
 *   bow's 6 m forward of the forward perpendicular), beam 32.26 m, draught
 *   9.7 m [WP]. A long parallel middle, a full bluff bow over a fine
 *   forefoot, a flat run to a wide transom over her one propeller. Her
 *   hull (the sim's watertight part) stands to her freeboard deck (deck
 *   5), `FELICITY_DECK_Z[4]` 12.9 m over the keel: 3.2 m of freeboard.
 *   Over it her car decks are one closed box to her top (weather) deck,
 *   34.9 m over the keel (`FELICITY_TOP_Z`): her plated sides. Her
 *   displacement is what that hull gives at 9.7 m
 *   (`FELICITY_DISPLACEMENT_T`, about 39,000 t: her 17,738 t deadweight on
 *   about 21,400 t of lightship), its centre over the centre of buoyancy
 *   (no trim). Her load that day (cars, fuel, ballast) is not published:
 *   ours, she floats at her service draught.
 * - Her decks (ours: the car-deck count is not in the sources read, about
 *   12 for a PCTC of her size): 12 car decks, 1 to 4 in her hull under
 *   the freeboard deck (2.7 m apart from the tank top at 2.0 m), 5 the
 *   freeboard deck with room for trucks (4.5 m), 6 to 12 every 2.5 m over
 *   it, and her top deck over deck 12.
 * - Her spaces (ours: no plan is published): the steering gear aft, the
 *   engine room under her funnel, five lower car holds (decks 1–4) and the
 *   fore peak; every bulkhead to the freeboard deck. Over it her car decks
 *   (`FELICITY_CAR_DECKS`, one box) are open fore and aft from end to end,
 *   as a car carrier's are, cut in the sim into a starboard and a port
 *   room by her centre-line casings and ramps (`rooms`, a centre wall with
 *   `CASING_DOOR_M2` of gaps): water on them lies under its own level
 *   surface, the free surface that lists her (R5).
 * - Her mass and stability (ours): KG for an intact GM of about 2 m (a
 *   loaded car carrier's 1.5–3 m): `FELICITY_KG`. The weight the fire
 *   burned off her cars and her paint is left out (not known; small
 *   against her displacement).
 * - R3, her clock: clock 0 is 06:00 on Wednesday 16 February (Day 1; the
 *   fire's time is not published: ours), `clockDate` names the date.
 *   The time-lapse (`clockLapse`, display only): ×30 for the fire, the
 *   alarms and the crew leaving (to 08:30 on Day 1); ×≈506 through the
 *   burning days, the cooling and the tow (to 06:00 on Day 14); ×25 to
 *   08:30 and ×5 to 08:40 on Day 14; then ×1.1 to 09:00 and ×1 after it,
 *   so her openings, her list, her capsize and her sinking play as real
 *   physics. `FELICITY_TIMES` gives each moment's shown second from it.
 * - R5, how she sinks (honest physics, quantities ours; the manager said
 *   she lost stability from fire damage to her structure and rough seas
 *   [ML]): (a) the salvors' cooling water partly stays aboard on her car
 *   decks from Day 7 to Day 10 (`FELICITY_HOSES`, poured into her car
 *   decks' starboard room, where the tugs stood: ours); it lists her a
 *   little to starboard. (b) On Day 14 in rough seas, fire-weakened
 *   plating and openings along her starboard side, just over her
 *   waterline in her lower car holds, give way one after another
 *   (`FELICITY_DAY14`, timed openings in `realNight`). The sim's sea is
 *   flat (no waves): they take water only where her list and settling put
 *   them under. Water lying across her holds and then her car decks (free
 *   surface) lists her further, more comes in, and she lies right over
 *   (45° at 09:02, 69° at 09:16) and goes down stern first at 09:20, by
 *   physics alone. No rule tips her over.
 * - R6, her way (`headway.path`, a look, not distances): from her speed
 *   at the fire she stops in 3 shown minutes, drifts east before the wind
 *   with her head falling off to lie beam on, is turned onto the tow's
 *   course for Faial (north-east) on Day 10 and towed until she lists on
 *   Day 14, slowing to a stop as she goes over.
 * - R10, her What ifs: "The fire never starts" (`fireNeverStartsSpec`):
 *   no fire, no cooling water, no openings; she steams on and docks at
 *   Davisville, Rhode Island (`FELICITY_CALM_*`). "Calm seas on the tow"
 *   (`SimOptions.calmTow`): her Day-14 openings never give way; she rides
 *   her tow on afloat and that run ends (`calmTow.shelter`) with her
 *   headed for the lee of Faial. Her real run has no shelter.
 * - Her sea: 3,000 m [WP] [ML].
 * - Nothing scripted in her story: her crew left by lifeboat before the
 *   sim's story begins to matter (the scene draws it, Task 3); in another
 *   ship's story her one lifeboat goes down at the start.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

const KN = 1852 / 3600;
/** Between perpendiculars (ours, header). */
const LBP = 190;
/** Overall [WP]. */
const LOA = 199.99;
/** Beam [WP] [VF]. */
const BEAM = 32.26;
const HALF = BEAM / 2;
/** Her service draught [WP]. */
const DRAUGHT = 9.7;

// ---------------------------------------------------------------------------
// Decks (ours, header): 12 car decks and her top deck.

/** Her tank top (the double bottom's top) and car deck 1. */
const TANK_TOP_Z = 2.0;
/** Car deck n's height over the keel (n from 1), and her top deck. */
export const FELICITY_DECK_Z: readonly number[] = [
  2.0, 4.7, 7.4, 10.1, 12.9, 17.4, 19.9, 22.4, 24.9, 27.4, 29.9, 32.4,
];
/** How many car decks she has (ours, header). */
export const FELICITY_CAR_DECK_COUNT = FELICITY_DECK_Z.length;
/** Her freeboard deck (deck 5): the top of her hull for the sim. */
export const FELICITY_FREEBOARD_Z = FELICITY_DECK_Z[4];
/** Her top (weather) deck, the roof over deck 12. */
export const FELICITY_TOP_Z = 34.9;

/** Her decks top down (names for the lights and the diagram). */
export const FELICITY_DECKS: { name: string; z: number }[] = [
  { name: "Top", z: FELICITY_TOP_Z },
  ...FELICITY_DECK_Z.map((z, i) => ({ name: String(i + 1), z })).reverse(),
];

// ---------------------------------------------------------------------------
// Hull (ours, header): a PCTC's full lines to her freeboard deck.

const AP_X = -LBP / 2;
const FP_X = LBP / 2;
/** Her transom, 4 m abaft the after perpendicular (ours). */
export const STERN_X = round(AP_X - 4, 0.01);
/** Her stem's top: LOA forward of the transom. */
export const STEM_X = round(STERN_X + LOA, 0.01);
/** Where the waterline ends forward (the forefoot). */
const STEM_WL_X = FP_X + 1;
/** The parallel middle (ours). */
const MID_AFT_X = -22;
const MID_FWD_X = 12;
/** The run: the bottom rises from here aft to the transom's foot. */
const RUN_X = -58;
/** The transom's foot over the keel (ours: just under her waterline). */
const TRANSOM_FOOT_Z = DRAUGHT - 1.2;
/** The forefoot: the bottom rises from here to the stem. */
const FOREFOOT_X = 84;
/** Her deck's bluff round bow begins forward of here. */
const BOW_X = 62;

/** Height of the section's bottom at x. */
function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - STERN_X);
    return TRANSOM_FOOT_Z * u ** 1.7;
  }
  if (x > FOREFOOT_X) {
    if (x <= STEM_WL_X) {
      const u = (x - FOREFOOT_X) / (STEM_WL_X - FOREFOOT_X);
      return 2.5 * u ** 2;
    }
    // The bluff stem: from the forefoot up to her freeboard deck.
    const u = (x - STEM_WL_X) / (STEM_X - STEM_WL_X);
    return 2.5 + (FELICITY_FREEBOARD_Z - 0.5 - 2.5) * u ** 0.7;
  }
  return 0;
}

/** Waterline half-breadth at x. */
function waterlineHB(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return HALF;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_WL_X - MID_FWD_X));
    return HALF * (1 - u ** 1.5);
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return HALF * (1 - 0.3 * u ** 1.5);
}

/** Freeboard-deck half-breadth at x: full to the round bow and the wide
 *  transom (a car carrier's box over her hull). */
function deckHB(x: number): number {
  if (x <= BOW_X) {
    if (x >= MID_AFT_X) return HALF;
    const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
    return HALF * (1 - 0.08 * u ** 2);
  }
  const u = Math.min(1, (x - BOW_X) / (STEM_X - BOW_X));
  return HALF * Math.sqrt(Math.max(0, 1 - u ** 2.6));
}

/** Superellipse exponent: full sections amidships, finer to the ends. */
function fullness(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return 4.5;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_WL_X - MID_FWD_X));
    return 4.5 - 3.2 * u ** 0.7;
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return 4.5 - 3.5 * u ** 0.6;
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
  8.2,
  DRAUGHT,
  11,
  FELICITY_FREEBOARD_Z,
];

function buildStations(): HullStation[] {
  const n = 61;
  const out: HullStation[] = [];
  const top = FELICITY_FREEBOARD_Z;
  for (let i = 0; i < n; i += 1) {
    const x = round(STERN_X + ((STEM_X - STERN_X) * i) / (n - 1), 0.01);
    const zb = Math.min(bottomZ(x), top - 0.5);
    const wl = waterlineHB(x);
    const dk = deckHB(x);
    const k = fullness(x);
    // The shaped part (superellipse) from the bottom to the waterline, or
    // 2 m over a bottom already above it (the run, the stem).
    const zs = Math.min(top, Math.max(DRAUGHT, zb + 2));
    const zs0 = [zb, ...Z_LEVELS.filter((z) => z > zb + 0.05)];
    if (zs > DRAUGHT && !zs0.includes(zs)) zs0.push(zs);
    zs0.sort((a, b) => a - b);
    const offsets: [number, number][] = [];
    for (const z of zs0) {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        // Above: straight to the deck's breadth (the bow's flare).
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

/** Her freeboard deck's edge: level, as a car carrier's is. */
function felicitySheerZ(): number {
  return FELICITY_FREEBOARD_Z;
}

// ---------------------------------------------------------------------------
// Watertight subdivision (ours, header).

/** The collision bulkhead: 5% of her LBP aft of the forward perpendicular. */
const COLLISION_X = round(FP_X - 0.05 * LBP, 0.01);
/** Her spaces under the freeboard deck, aft to forward. */
const COMP: readonly [
  id: string,
  label: string,
  kind: Compartment["kind"],
  toX: number,
][] = [
  ["steering-gear", "Steering gear", "stern", -86],
  ["engine-room", "Engine room", "engine", -62],
  ["hold-5", "Lower car hold 5", "hold", -34],
  ["hold-4", "Lower car hold 4", "hold", -6],
  ["hold-3", "Lower car hold 3", "hold", 22],
  ["hold-2", "Lower car hold 2", "hold", 50],
  ["hold-1", "Lower car hold 1", "hold", COLLISION_X],
  ["fore-peak", "Fore peak", "peak", STEM_X],
];
/** Her lower car holds: cars and the air round them (ours: 0.9). */
const HOLD_PERMEABILITY = 0.9;
/**
 * Her lower holds cut at car deck 4 (the sim's own, as the Normandie's
 * tween decks): water through her side over deck 4 lies on it, in the room
 * on its side of her centre-line casings, and goes down to the holds
 * under it by her internal ramps' gaps and across by the casings' (m² per
 * metre of the hold's length; ours: README calibration).
 */
export const DECK4_DOWN_M2_PER_M = 0.02;
export const DECK4_ACROSS_M2_PER_M = 0.002;

function buildCompartments(): Compartment[] {
  const out: Compartment[] = [];
  let from = STERN_X;
  COMP.forEach(([id, label, kind, toX]) => {
    out.push({
      id,
      label,
      kind,
      fromX: from,
      toX,
      aftBulkheadTopZ: FELICITY_FREEBOARD_Z,
      fwdBulkheadTopZ: FELICITY_FREEBOARD_Z,
      ...(kind === "hold"
        ? {
            permeability: HOLD_PERMEABILITY,
            tweenDeck: {
              z: FELICITY_DECK_Z[3],
              wallsY: [0],
              downM2PerM: DECK4_DOWN_M2_PER_M,
              doorM2PerM: DECK4_ACROSS_M2_PER_M,
            },
          }
        : {}),
    });
    from = toX;
  });
  return out;
}
const COMPARTMENTS = buildCompartments();
const compOf = (id: string) => COMPARTMENTS.find((c) => c.id === id)!;

// ---------------------------------------------------------------------------
// Her car decks over the freeboard deck (header): one closed box, her
// plated sides from the freeboard deck to her top deck; the bridge on top
// forward.

/** Her car decks' box id: the hoses and her Day-14 water name it. */
export const FELICITY_CAR_DECKS = "car-decks";
/** Gaps through her centre-line casings and ramps (m², the whole length;
 *  ours: README calibration). Her car decks are open across, so water on
 *  them runs to her low side almost freely: free surface, the lever that
 *  lists her (R5). Not more: over about 20 m² the sim's step overshoots a
 *  film of water a few millimetres deep and makes water from nothing. */
export const CASING_DOOR_M2 = 10;

export const FELICITY_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: FELICITY_CAR_DECKS,
    fromX: STERN_X + 0.5,
    toX: STEM_X - 1,
    topZ: FELICITY_TOP_Z,
    pictureHull: true,
    rooms: { wallsY: [0], doorM2: CASING_DOOR_M2 },
  },
  {
    // The bridge on her top deck forward (her photographs).
    id: "bridge",
    fromX: 66,
    toX: 78,
    baseZ: FELICITY_TOP_Z,
    topZ: round(FELICITY_TOP_Z + 5.6, 0.01),
    halfBreadthM: HALF,
  },
];

/** Her small funnel aft on the top deck, its top red (her photographs). */
const FUNNELS: ShipSpec["funnels"] = [
  {
    x: -82,
    baseZ: FELICITY_TOP_Z,
    topZ: round(FELICITY_TOP_Z + 7, 0.01),
    dummy: false,
    falls: false,
    lengthM: 6,
  },
];

// ---------------------------------------------------------------------------
// Her clock and time-lapse (R3).

/** A clock time on Day d of her story (h, m) as seconds after 06:00 on
 *  Day 1 (Wednesday 16 February 2022). */
export function felicityClock(d: number, h: number, m = 0): number {
  return (d - 1) * 86400 + h * 3600 + m * 60 - 6 * 3600;
}
const onDay = felicityClock;

/** Her clock lapse (R3): [shown s, clock s after 06:00 on Day 1]; its
 *  rates are in the header. */
export const FELICITY_CLOCK_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [300, onDay(1, 8, 30)],
  [2500, onDay(14, 6)],
  [2860, onDay(14, 8, 30)],
  [2980, onDay(14, 8, 40)],
  [4060, onDay(14, 9)],
  [4660, onDay(14, 9, 10)],
];

const at = (clockS: number) =>
  round(shownAtClock({ clockLapse: FELICITY_CLOCK_LAPSE }, clockS), 0.1);

/**
 * Her story's moments in shown seconds (from the lapse), one source for
 * the words, the scene, the sounds and the sim (sourced where marked;
 * ours otherwise):
 *
 * - `fire`: the fire in a car deck, 06:00 on Day 1 (Wednesday 16
 *   February; its hour is not published).
 * - `crewAway`: all 22 crew away in her lifeboat, 08:00 on Day 1 [ME1].
 * - `rescued`: the tanker Resilient Warrior picks them up, 11:30 [JAL].
 * - `allDecksBurning`: every car deck alight, by Day 2 (R4).
 * - `salvorsHired`: SMIT hired, Day 3 (18 February) [WP].
 * - `tugsArrive`: salvage tugs come to her, Day 7 06:00 (22 February).
 * - `coolingFrom`, `coolingTo`: the tugs spray her to cool her, Day 7
 *   08:00 to Day 10 06:00 [CD] [NBC]; the water that stays aboard is her
 *   hoses (`FELICITY_HOSES`).
 * - `fireDown`: the flames die down, Day 7 18:00 [CD].
 * - `boarded`: the salvage team boards her by helicopter, Day 9 noon
 *   [ME2] [MLB].
 * - `towStarts`: the tug Bear takes her in tow for Faial, Day 10 06:00
 *   [ME2] [MLB].
 * - `day14`: Day 14 begins (Tuesday 1 March), the rough seas [ML].
 * - `openings`: her first starboard opening gives way, 08:40 on Day 14
 *   (ours).
 * - `listed`: about 45° to starboard, 09:00 on Day 14 [WP] (the sim's own
 *   time is in its track: `felicity.test.ts`).
 * - `lineLetGo`: the tow line let go as she goes over (cut: ours).
 */
export const FELICITY_TIMES = {
  fire: 0,
  crewAway: at(onDay(1, 8)),
  rescued: at(onDay(1, 11, 30)),
  allDecksBurning: at(onDay(2, 0)),
  salvorsHired: at(onDay(3, 12)),
  tugsArrive: at(onDay(7, 6)),
  coolingFrom: at(onDay(7, 8)),
  fireDown: at(onDay(7, 18)),
  boarded: at(onDay(9, 12)),
  coolingTo: at(onDay(10, 6)),
  towStarts: at(onDay(10, 6)),
  day14: at(onDay(14, 0)),
  openings: at(onDay(14, 8, 40)),
  listed: at(onDay(14, 9)),
  lineLetGo: at(onDay(14, 9)),
} as const;

/** The salvors' tugs and the tow, for the scene (R9; Task 3 draws them
 *  with `towMotion`): when the tugs come and spray her, when the tow line
 *  goes across and comes taut, and when it is let go. */
export const FELICITY_TOW = {
  arriveFrom: FELICITY_TIMES.tugsArrive - 30,
  arriveBy: FELICITY_TIMES.tugsArrive + 40,
  coolingFrom: FELICITY_TIMES.coolingFrom,
  coolingTo: FELICITY_TIMES.coolingTo,
  linesOn: FELICITY_TIMES.towStarts - 20,
  taut: FELICITY_TIMES.towStarts + 40,
  letGo: FELICITY_TIMES.lineLetGo,
} as const;

/** Where the What if "Calm seas on the tow" ends (`calmTow`): afloat with
 *  her tow at 09:05 on Day 14, headed for the lee of Faial (the salvors'
 *  plan [MLB]). Her real run has no shelter: she went down that morning. */
export const FELICITY_SHELTER = {
  t: at(onDay(14, 9, 5)),
  name: "the lee of Faial",
} as const;

// ---------------------------------------------------------------------------
// Her way (R6): a look, integrated from a speed and a course.

/** Her speed at the fire (ours: her service speed less a little; her
 *  speed that morning is not published). */
const V0 = round(18 * KN, 0.001);
/** Drift and tow look-speeds (shown m/s: R6, a look at ×506). */
const DRIFT_MS = 0.3;
const TOW_MS = 1.2;
/** Her heading adrift: beam on to the westerly wind, head to the north
 *  (deg, + to port; she was steaming west: ours). */
const DRIFT_YAW = -90;
/** The tow's course for Faial, north-east (deg, + to port). */
const TOW_YAW = -135;

/** [shown s, m/s] her speed along her course. */
const SPEED: readonly (readonly [number, number])[] = [
  [0, V0],
  [180, 0],
  [240, DRIFT_MS],
  [FELICITY_TIMES.towStarts, DRIFT_MS],
  [FELICITY_TIMES.towStarts + 60, TOW_MS],
  [FELICITY_TIMES.openings, TOW_MS],
  [FELICITY_TIMES.listed, 0],
];
/** [shown s, deg] the way she moves: adrift, back along her course
 *  (east, downwind); under tow, the tow's. */
const COURSE: readonly (readonly [number, number])[] = [
  [180, 0],
  [181, 180],
  [FELICITY_TIMES.towStarts, 180],
  [FELICITY_TIMES.towStarts + 60, TOW_YAW],
];
/** [shown s, deg] her heading. */
const HEADING: readonly (readonly [number, number])[] = [
  [180, 0],
  [700, DRIFT_YAW],
  [FELICITY_TIMES.towStarts, DRIFT_YAW],
  [FELICITY_TIMES.towStarts + 60, TOW_YAW],
];

function lerp(table: readonly (readonly [number, number])[], t: number) {
  if (t <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i += 1) {
    const [t1, v1] = table[i];
    if (t <= t1) {
      const [t0, v0] = table[i - 1];
      return t1 > t0 ? v0 + ((t - t0) * (v1 - v0)) / (t1 - t0) : v1;
    }
  }
  return table[table.length - 1][1];
}

type PathPoint = readonly [t: number, x: number, y: number, yawDeg: number];

/** Integrates a speed and course table into path points every 60 shown s
 *  (and at `end`). */
function integratePath(
  speed: readonly (readonly [number, number])[],
  course: readonly (readonly [number, number])[],
  heading: readonly (readonly [number, number])[],
  end: number
): PathPoint[] {
  const out: PathPoint[] = [[-60, round(-V0 * 60, 0.1), 0, 0]];
  let x = 0;
  let y = 0;
  const point = (k: number): PathPoint => [
    k,
    round(x, 0.1),
    round(y, 0.1),
    round(lerp(heading, k), 0.1),
  ];
  for (let t = 0; t < end;) {
    if (t % 60 === 0) out.push(point(t));
    const dt = Math.min(0.5, end - t);
    const v = lerp(speed, t + dt / 2);
    const c = (lerp(course, t + dt / 2) * Math.PI) / 180;
    x += v * Math.cos(c) * dt;
    y += v * Math.sin(c) * dt;
    t = Math.round((t + dt) * 10) / 10;
  }
  out.push(point(end));
  return out;
}

/** Her way (R6): [shown s, earth x, earth y, heading deg]. */
export const FELICITY_PATH: readonly PathPoint[] = integratePath(
  SPEED,
  COURSE,
  HEADING,
  FELICITY_TIMES.listed
);

/** Her way in the What if "Calm seas on the tow": the tow kept on past
 *  the morning she went down. */
export const FELICITY_CALM_TOW_PATH: readonly PathPoint[] = integratePath(
  SPEED.slice(0, -1),
  COURSE,
  HEADING,
  FELICITY_SHELTER.t
);

// ---------------------------------------------------------------------------
// How she sinks (R5): the cooling water and her Day-14 openings.

/**
 * The salvors' cooling water that stays aboard (m³/s shown, ours: README
 * calibration). Most of what the tugs sprayed ran off her; how much stayed
 * aboard is not known. Poured from Day 7 to Day 10 into her car decks'
 * starboard room (the tugs on her starboard side: ours).
 */
export const FELICITY_HOSE_M3S = 1;
export const FELICITY_HOSES: readonly HoseSpec[] = [
  {
    id: "salvage-tugs",
    side: "starboard",
    into: [FELICITY_CAR_DECKS],
    fromT: FELICITY_TIMES.coolingFrom,
    toT: FELICITY_TIMES.coolingTo,
    m3s: FELICITY_HOSE_M3S,
  },
];

/** Each Day-14 opening's area (m², ours: README calibration). */
export const FELICITY_OPENING_M2 = 2;
/** Their sills and tops over the keel (ours: just over her waterline, in
 *  her lower car holds' side under deck 5). */
export const FELICITY_OPENING_Z = { low: 10.6, high: 11.4 } as const;
/** Where they are along her starboard side, and when each gives way
 *  (ours: one after another through the rough morning). */
const OPENING_AT: readonly (readonly [holdId: string, minute: number])[] = [
  ["hold-3", 40],
  ["hold-4", 42],
  ["hold-2", 44],
  ["hold-5", 46],
];

/** Her Day-14 openings (R5b): fire-weakened plating along her starboard
 *  side, giving way through the morning of 1 March. */
export const FELICITY_DAY14: readonly Opening[] = OPENING_AT.map(
  ([id, minute]) => {
    const c = compOf(id);
    return {
      compartmentId: id,
      areaM2: FELICITY_OPENING_M2,
      zLow: FELICITY_OPENING_Z.low,
      zHigh: FELICITY_OPENING_Z.high,
      x: round((c.fromX + c.toX) / 2, 0.01),
      side: "starboard" as const,
      t: at(onDay(14, 8, minute)),
      from: "sea" as const,
    };
  }
);

/**
 * Her car decks' vents (R13's rows of small dark openings high in her
 * sides under her top deck): part of her, in every run (`casings`). They
 * reach the sea only once she lies far over (ours: their size and places;
 * a car carrier's decks are ventilated through openings like these).
 */
export const FELICITY_VENT_M2 = 2.0;
export const FELICITY_VENT_Z = { low: 32.8, high: 33.8 } as const;
const VENT_XS = [-75, -45, -15, 15, 45, 70];
export const FELICITY_VENTS: readonly Opening[] = VENT_XS.flatMap((x) =>
  (["starboard", "port"] as const).map((side) => ({
    compartmentId: FELICITY_CAR_DECKS,
    areaM2: FELICITY_VENT_M2,
    zLow: FELICITY_VENT_Z.low,
    zHigh: FELICITY_VENT_Z.high,
    x,
    side,
  }))
);

// ---------------------------------------------------------------------------
// The What if "The fire never starts" (R10): no fire, no water, no
// openings. She steams on for Davisville, Rhode Island: about 2,000 nm at
// about 17 knots (ours: her schedule is not in the sources read), so she
// ties up early on Monday 21 February (Day 6).

/** Her clock lapse with no fire: her first 6 shown minutes at ×30, the
 *  crossing at ×≈351 to 06:00 on Day 6, ×12 into Narragansett Bay, then ×6
 *  at the pier. */
export const FELICITY_CALM_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [360, onDay(1, 9)],
  [1560, onDay(6, 6)],
  [2160, onDay(6, 8)],
  [2460, onDay(6, 8, 30)],
];

const calmAt = (clockS: number) =>
  round(shownAtClock({ clockLapse: FELICITY_CALM_LAPSE }, clockS), 0.1);

/** The calm run's moments in shown seconds (ours). */
export const FELICITY_CALM_TIMES = {
  approach: calmAt(onDay(6, 6)),
  docked: calmAt(onDay(6, 8)),
  shelter: calmAt(onDay(6, 8, 30)),
} as const;

/** Her crossing look-speed (shown m/s: at ×351 no real speed fits). */
const CALM_CRUISE_MS = 5;
const CALM_SPEED: readonly (readonly [number, number])[] = [
  [0, V0],
  [360, V0],
  [460, CALM_CRUISE_MS],
  [FELICITY_CALM_TIMES.approach, CALM_CRUISE_MS],
  [FELICITY_CALM_TIMES.docked, 0],
];

/** Her way with no fire: straight on along her course to the pier. */
export const FELICITY_CALM_PATH: readonly PathPoint[] = integratePath(
  CALM_SPEED,
  [[0, 0]],
  [[0, 0]],
  FELICITY_CALM_TIMES.docked
);

/** Where the calm run ends: the car port at Davisville. */
export const FELICITY_CALM_SHELTER = {
  t: FELICITY_CALM_TIMES.shelter,
  name: "Davisville, Rhode Island",
} as const;

// ---------------------------------------------------------------------------
// Mass and stability (header).

/** What her hull displaces at 9.7 m (t), and its centre (README). */
export const FELICITY_DISPLACEMENT_T = 39100;
const LCG = -6.41;
/** For an intact GM of about 2 m (ours, header). */
export const FELICITY_KG = 12.3;

// ---------------------------------------------------------------------------
// Her paints (R14; the model paints them in Task 2's recipe).

/** Her colours (sRGB, by eye from her photographs). */
export const FELICITY_COLOURS = {
  ivory: 0xe2d7b5,
  blue: 0x23497a,
  green: 0x2f6a4a,
  red: 0xb3302a,
} as const;

/** Her funnel: ivory with a red top (her photographs; no logo). */
export const FELICITY_FUNNEL_PAINT = {
  funnel: FELICITY_COLOURS.ivory,
  top: FELICITY_COLOURS.red,
} as const;

/** Her paints (R14): her MOL colours (default), then the car carriers'
 *  fun paints. */
export const FELICITY_LIVERIES: readonly Livery[] = [
  {
    id: "mol-2005",
    label: "Her MOL colours",
    year: 2005,
    default: true,
    sources: [
      "Wikimedia Commons, Felicity Ace photographs: an ivory box over a blue lower hull, a green boot-top and a thin red line at the waterline, her name on the blue bow, a small ivory funnel with a red top (our own drawing, no logo)",
    ],
    swatches: [FELICITY_COLOURS.ivory, FELICITY_COLOURS.blue],
    funnelPaint: FELICITY_FUNNEL_PAINT,
    look: {
      hull: FELICITY_COLOURS.ivory,
      funnel: FELICITY_FUNNEL_PAINT.funnel,
      top: FELICITY_FUNNEL_PAINT.top,
      band: FELICITY_COLOURS.blue,
    },
  },
  ...carCarrierFun("mol-2005"),
];

// ---------------------------------------------------------------------------

export const felicity: ShipSpec = {
  id: "felicity",
  name: "Felicity Ace",
  year: 2022,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: FELICITY_FREEBOARD_Z,
  draught: DRAUGHT,
  displacementT: FELICITY_DISPLACEMENT_T,
  // Her service speed, 22.3 knots [WP] (ram mode).
  serviceSpeedKn: 22.3,
  kg: FELICITY_KG,
  lcg: LCG,
  stations: STATIONS,
  sheerZ: felicitySheerZ,
  sheerRefDeck: "5",
  superstructure: FELICITY_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: FELICITY_DAY14,
  // Of the order of a PCTC's section (ours): she did not break.
  girder: { hogMaxNm: 12e9, sagMaxNm: 12e9 },
  // Her crew left her by lifeboat (the scene's, Task 3): nothing scripted.
  scripted: [],
  // Her one lifeboat (by her bridge, starboard) in another ship's story.
  crossoverBoats: [{ t: 0, kind: "boat-lowered", index: 0 }],
  // In her own the scene lowers it (1.77), away by `crewAway`; the tanker
  // has picked them up a little after `rescued`.
  sceneBoats: [
    {
      index: 0,
      t: FELICITY_TIMES.crewAway - 100,
      goneT: FELICITY_TIMES.rescued + 60,
    },
  ],
  funnels: FUNNELS,
  decks: FELICITY_DECKS,
  seaDepthM: 3000,
  clockStartS: 6 * 3600, // 06:00 on Day 1 (ours)
  clockLapse: FELICITY_CLOCK_LAPSE,
  clockDate: { year: 2022, month: 2, day: 16 },
  cause: "carfire",
  headway: { startMs: V0, path: FELICITY_PATH },
  hoses: FELICITY_HOSES,
  casings: FELICITY_VENTS,
  // Nobody aboard from Day 1: no pumps, her lights out once her crew had
  // gone (a rule with a time, as the Carnival Triumph's: ours).
  pumpsM3s: 0,
  blackout: {
    compartmentId: "engine-room",
    depthM: 2,
    emergencyLight: 0.05,
    atT: FELICITY_TIMES.crewAway,
  },
  calmTow: { path: FELICITY_CALM_TOW_PATH, shelter: { ...FELICITY_SHELTER } },
  // The run's end (a rule, 8 hours of shown time: 15:52 on Day 14): a
  // ship in her story that floats on ends there, one keel up `capsized`.
  endS: 28800,
  boxWaterAtSide: true,
  funnelPaint: FELICITY_FUNNEL_PAINT,
  liveries: FELICITY_LIVERIES,
};

/** For the data tests. */
export { compOf as felicityComp, TANK_TOP_Z as FELICITY_TANK_TOP_Z };
