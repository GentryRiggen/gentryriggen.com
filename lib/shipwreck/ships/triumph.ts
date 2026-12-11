import { shownAtClock } from "./clockLapse";
import { cruiseFun } from "./funPaints";
import type {
  Compartment,
  HullStation,
  Livery,
  ScriptedEvent,
  ShipSpec,
} from "./types";

/**
 * The cruise ship Carnival Triumph, 10–14 February 2013: the "Poop
 * Cruise".
 *
 * A Destiny-class ship (Fincantieri Monfalcone, yard 5979, 1999; Bahamas
 * flag), 272.82 m overall, 230 m between perpendiculars, 35.54 m wide,
 * diesel-electric (six generators, Nos. 1–3 in the forward engine room and
 * 4–6 in the aft one, two shafts). On her way home to Galveston, about
 * 150 miles north of Progreso at 19.6 knots, a fuel pipe at generator
 * No. 6 sprayed fuel; at 05:27 on Sunday 10 February it caught fire on the
 * engine's turbocharger. The water-mist sprinklers and then CO2 put it out
 * (declared out at 13:30); nobody was hurt. She lost her main power and
 * propulsion for good, drifted for days with most toilets stopped, listed
 * about 5° to starboard, was taken in tow by tugs, carried north by the
 * current to Mobile, Alabama (the lead tug's line broke at the Mobile Bar
 * about 12:30 on Thursday 14 February; another tug took over) and docked
 * at the Alabama Cruise Terminal at about 21:15 that night. Everyone got
 * home. She is the game's first story in which nothing opens the hull
 * (`cause: "adrift"`, no openings): the sim floats her and her shelter
 * ends the run (spec R2).
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-10-shipwreck-triumph-
 * design.md, has every figure and link): the Bahamas Maritime
 * Authority's investigation report, 2014 [BMA]; Wikipedia, "Carnival
 * Triumph" [WP] and "Destiny-class cruise ship" [WPD]; gCaptain [GC];
 * NPR, 14 Feb 2013 [NPR]; cruisedeckplans [CDP]; CruiseMapper [CM]; the
 * reference photographs (Wikimedia Commons).
 *
 * Rulings (the spec's R1–R7, R14, R16) and every number chosen here
 * ("ours" where no source gives it):
 *
 * - R14, her hull: the Concordia's cruise form (`concordia.ts`), copied
 *   (never shared) and built to her particulars [BMA §2.3]: LOA 272.82 m,
 *   LBP 230 m, beam 35.54 m, draught 8.3 m [WP]. Her stern overhangs the
 *   after perpendicular by 14.2 m and her stem the forward one by 28.6 m
 *   (the Concordia's shares of her LBP, ours). The Concordia's form
 *   points (midbody, run, forefoot, flare) are moved by her LBP over the
 *   Concordia's (0.93), the transom's foot 1.5 m over her waterline as
 *   the Concordia's. Her displacement is what that hull gives at 8.3 m:
 *   `TRIUMPH_DISPLACEMENT_T` (about 54,000 t, as the spec expected from the
 *   Concordia's block coefficient), its centre over the centre of
 *   buoyancy (no trim).
 * - R14, her decks [CDP]: 1 Riviera, 2 Main, 3 Lobby, 4 Atlantic (the
 *   boats), 5 Promenade, 6 Upper, 7 Empress, 8 Verandah, 9 Lido,
 *   10 Panorama, 11 Spa, 12 Sun and 14 Sky (no 13). Deck 1 is her
 *   bulkhead deck, 11.2 m over the keel (the depth to the bulkhead deck
 *   [BMA]); the rest every 2.8 m (the Concordia's deck height, ours).
 *   Her steel side shell stands to deck 3 (16.8 m: `depth`, as the
 *   Concordia's is to hers), her boats on deck 4 above it.
 * - R14, her spaces (ours: no plan is published): 17 watertight
 *   compartments, every bulkhead to deck 1. Aft to forward: the steering
 *   gear (to the after perpendicular's 3 m forward), the stern thrusters
 *   and shaft lines, the propulsion motors, the aft engine room
 *   (generators 4–6: where the fire was), the forward engine room
 *   (generators 1–3) [BMA §2.1], then 11 stores, tanks and workrooms of
 *   about 13 m each (the two-compartment standard's floodable length, as
 *   the Concordia's) to the collision bulkhead 5% of her LBP aft of the
 *   forward perpendicular, and the fore peak (bow thrusters).
 * - R14, her upperworks: four boxes over deck 3 (decks 4–14): the stern's
 *   terraces to deck 9, the long main block to deck 11, the top tier
 *   (Lido and Spa to the Sky deck, 14 m either side of the centre line)
 *   and the low forward block to deck 8 (ours, from her photographs; the
 *   model draws the forward block full width, see the boxes).
 * - R14, her mass and stability: KG for an intact GM of 2.0 m (ours: a
 *   cruise ship's 1.5–3 m, as the Poseidon's): `TRIUMPH_KG`.
 * - R7, her clock: the fire at 05:27 [BMA] is the first event
 *   (`clockStartS`); her lights go out at it (`blackout.atT`, a rule: the
 *   fire stopped her generators [BMA]) to her emergency lights (0.25, the
 *   Concordia's).
 * - R3, the time-lapse (`clockLapse`, display only): ×6 for the fire's
 *   first 10 shown minutes (the fire put out, dawn); ×≈131 through the
 *   days adrift and the tow (a day in about 11 shown minutes); ×12 into
 *   Mobile at night from 19:15 on Thursday; ×6 at the pier from 21:15.
 *   `TRIUMPH_TIMES` gives each moment's shown second from it.
 * - R2, her end: `shelter` at shown 4,500 (half an hour on the clock after
 *   she docks): the run ends `floated`, by physics (nothing holds her up).
 * - R5, her way (`headway.path`, a look, not distances): from her
 *   19.6 knots [BMA §3.4] she slows to a stop over the first 3 shown
 *   minutes (her shafts stopped), then drifts downwind at 0.3 m/s shown
 *   with her head falling off 90° to starboard (beam on to the wind from
 *   astern: 16 knots from the south-east on her 314° course [BMA]); the
 *   tugs turn her onto the tow's course (56° to starboard of hers, about
 *   north-north-east: toward Mobile) and tow her at 1.5 m/s shown; the
 *   line snaps (she slows to 0.6 m/s for a shown minute) and a new tug
 *   takes it; from the approach (shown 3,600) she slows to a stop
 *   alongside the pier at docking (shown 4,200): `TRIUMPH_PIER`, her
 *   earth position and heading there, where the scene puts the terminal.
 * - R6, her list (`heel.muster`, a weight rule, calibrated): the water
 *   from a broken fire hydrant in her aft engine room's bilge, lying on
 *   her starboard side, and the wind on her side [BMA], as one moment:
 *   `TRIUMPH_LIST_MASS_T` moved 12 m to starboard (ours: the bilge's side
 *   in her 35.5 m beam), ramped in from shown 600 to 900 (through her
 *   first day), sized so she settles at about 5° to starboard (the sim
 *   gives `TRIUMPH_LIST_DEG`). `perDisplacement`: another ship in her
 *   story takes it scaled by her displacement over this ship's.
 * - Her sea: 40 m (ours: a number for the scene's floor and a What-if's
 *   wreck, not a place. She drifted over deep water and docked in Mobile's
 *   14 m channel; 40 m keeps every ship's keel clear at her list).
 * - Nothing scripted in her story (`scripted: []`): nobody left her by
 *   boat. In another ship's story her 24 boats (12 a side on deck 4)
 *   go down in pairs, aft to forward (`crossoverBoats`).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

const KN = 1852 / 3600;
const LBP = 230;
const LOA = 272.82;
const BEAM = 35.54;
const HALF = BEAM / 2;
/** Her draught [WP]. */
const DRAUGHT = 8.3;
/** Her form points from the Concordia's, by LBP (header, R14). */
const SCALE = LBP / 247.4;

// ---------------------------------------------------------------------------
// Decks (R14) [CDP]: 1 at her bulkhead deck, then every 2.8 m; no 13.

/** Deck 1 (Riviera), her bulkhead deck: the depth to it [BMA]. */
export const DECK1_Z = 11.2;
const DECK_STEP_M = 2.8;
/** Her deck numbers top down: 14 (Sky) to 1 (Riviera), no 13. */
const DECK_NUMBERS = [14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] as const;
/** Her decks' names [CDP]. */
export const TRIUMPH_DECK_NAMES: Readonly<Record<number, string>> = {
  1: "Riviera",
  2: "Main",
  3: "Lobby",
  4: "Atlantic",
  5: "Promenade",
  6: "Upper",
  7: "Empress",
  8: "Verandah",
  9: "Lido",
  10: "Panorama",
  11: "Spa",
  12: "Sun",
  14: "Sky",
};
/** Deck n's height over the keel (m): n − 1 deck heights over deck 1, one
 *  fewer above 12 (no deck 13). */
export function triumphDeckZ(n: number): number {
  const levels = n >= 14 ? n - 2 : n - 1;
  return round(DECK1_Z + levels * DECK_STEP_M, 0.01);
}
/** Her decks, top down. */
export const TRIUMPH_DECKS: { name: string; z: number }[] = DECK_NUMBERS.map(
  (n) => ({ name: String(n), z: triumphDeckZ(n) })
);
/** Deck 3: the top of her steel side shell, under the boat deck (4). */
export const DECK3_Z = triumphDeckZ(3);

// ---------------------------------------------------------------------------
// Hull (R14): the Concordia's cruise form at her particulars.

/** The whale tail's fins' tips over the keel (Task 2). */
export const TRIUMPH_FUNNEL_TOP_Z = 65.5;

/** Her transom and stem top (LOA 272.82 m), the perpendiculars at ±115. */
export const STERN_X = round(-LBP / 2 - 14.2, 0.01);
export const STEM_X = round(STERN_X + LOA, 0.01);
/** Where the waterline ends forward (the forefoot), m. */
const STEM_WL_X = round(128 * SCALE, 0.1);
/** The parallel midbody. */
const MID_AFT_X = round(-52 * SCALE, 0.1);
const MID_FWD_X = round(26 * SCALE, 0.1);
/** The run: the bottom rises from here aft to the transom's foot. */
const RUN_X = round(-78 * SCALE, 0.1);
const TRANSOM_FOOT_Z = DRAUGHT + 1.5;
/** The forefoot: the bottom rises from here to the stem. */
const FOREFOOT_X = round(104 * SCALE, 0.1);
/** Deck 3's flare begins forward of here. */
const FLARE_X = round(50 * SCALE, 0.1);

/** Height of the section's bottom at x. */
function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - STERN_X);
    return TRANSOM_FOOT_Z * u ** 1.6;
  }
  if (x > FOREFOOT_X) {
    if (x <= STEM_WL_X) {
      const u = (x - FOREFOOT_X) / (STEM_WL_X - FOREFOOT_X);
      return 3.0 * u ** 2;
    }
    // The raked stem: from the forefoot (3 m) up to the stem top at deck 3.
    const u = (x - STEM_WL_X) / (STEM_X - STEM_WL_X);
    return 3.0 + (DECK3_Z - 0.5 - 3.0) * u ** 0.8;
  }
  return 0;
}

/** Waterline half-breadth at x (the widest under the waterline). */
function waterlineHB(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return HALF;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_WL_X - MID_FWD_X));
    return HALF * (1 - u ** 2.1);
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return HALF * (1 - 0.32 * u ** 1.8);
}

/** Deck-3 half-breadth at x (the flare forward, the wide transom aft). */
function deckHB(x: number): number {
  if (x <= FLARE_X) {
    if (x >= MID_AFT_X) return HALF;
    const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
    return HALF * (1 - 0.18 * u ** 2);
  }
  const u = Math.min(1, (x - FLARE_X) / (STEM_X - FLARE_X));
  return HALF * Math.sqrt(Math.max(0, 1 - u ** 2.2));
}

/** Superellipse exponent: full sections amidships, finer to the ends. */
function fullness(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return 9;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_WL_X - MID_FWD_X));
    return 9 - 7.2 * u ** 0.9;
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return 9 - 6 * u;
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
  DRAUGHT,
  10,
  DECK1_Z,
  triumphDeckZ(2),
  DECK3_Z,
];

function buildStations(): HullStation[] {
  const n = 61;
  const out: HullStation[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = round(STERN_X + ((STEM_X - STERN_X) * i) / (n - 1), 0.01);
    const zb = Math.min(bottomZ(x), DECK3_Z - 0.5);
    const wl = waterlineHB(x);
    const dk = deckHB(x);
    const k = fullness(x);
    // The shaped part (superellipse) from the bottom to the waterline, or
    // 2 m over a bottom that is already above it (the run, the stem).
    const zs = Math.min(DECK3_Z, Math.max(DRAUGHT, zb + 2));
    const offsets: [number, number][] = [];
    const zs0 = [zb, ...Z_LEVELS.filter((z) => z > zb + 0.05)];
    if (zs > DRAUGHT && !zs0.includes(zs)) zs0.push(zs);
    zs0.sort((a, b) => a - b);
    for (const z of zs0) {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        // Above: straight to the deck-3 breadth (flare or tumble).
        const u = (z - zs) / (DECK3_Z - zs);
        hb = wl + (dk - wl) * Math.min(1, Math.max(0, u));
      }
      offsets.push([round(z, 0.001), round(Math.max(0, hb), 0.001)]);
    }
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

/** The top of her hull (deck 3's edge): level, as a cruise ship's is. */
function triumphSheerZ(): number {
  return DECK3_Z;
}

// ---------------------------------------------------------------------------
// Watertight subdivision (R14, ours): 17 compartments.

/** The collision bulkhead: 5% of her LBP aft of the forward perpendicular. */
const COLLISION_X = round(LBP / 2 - 0.05 * LBP, 0.01);
/** The machinery spaces' bulkheads, aft to forward (ours, the funnel
 *  over the engine rooms). */
const MACHINERY_BH = [-112, -98, -82, -62, -42];
/** The stores and workrooms between the engine rooms and the collision
 *  bulkhead: 11 spaces of equal length. */
const STORE_SPACES = 11;

/** The aft engine room (generators 4–6): where the fire was [BMA]. */
export const TRIUMPH_ENGINE_AFT = "engine-aft";

function buildCompartments(): Compartment[] {
  const from = MACHINERY_BH[MACHINERY_BH.length - 1];
  const step = (COLLISION_X - from) / STORE_SPACES;
  const stores = Array.from({ length: STORE_SPACES - 1 }, (_, k) =>
    round(from + step * (k + 1), 0.01)
  );
  const xs = [STERN_X, ...MACHINERY_BH, ...stores, COLLISION_X, STEM_X];
  const named: readonly [string, string, Compartment["kind"]][] = [
    ["steering-gear", "Steering gear", "stern"],
    ["stern-thrusters", "Stern thrusters and shafts", "shaft"],
    ["motor-room", "Propulsion motor room", "engine"],
    [TRIUMPH_ENGINE_AFT, "Back engine room", "engine"],
    ["engine-fwd", "Front engine room", "engine"],
  ];
  const out: Compartment[] = [];
  for (let i = 0; i < xs.length - 1; i += 1) {
    const last = i === xs.length - 2;
    const n = i + 1;
    const [id, label, kind]: readonly [string, string, Compartment["kind"]] =
      named[i] ??
      (last
        ? ["fore-peak", "Front peak and bow thrusters", "peak"]
        : [`stores-${n}`, `Stores and workrooms ${n}`, "hold"]);
    out.push({
      id,
      label,
      kind,
      // Her stores and workrooms along the middle: tapped on the hull.
      ...(named[i] || last ? {} : { noChip: true }),
      fromX: xs[i],
      toX: xs[i + 1],
      aftBulkheadTopZ: i === 0 ? DECK3_Z : DECK1_Z,
      fwdBulkheadTopZ: last ? DECK3_Z : DECK1_Z,
    });
  }
  return out;
}
const COMPARTMENTS = buildCompartments();

// ---------------------------------------------------------------------------
// The time-lapse (R3) and her story's moments.

/** A clock time on Day d of her story (h, m) as seconds after the fire
 *  (05:27 on Day 1, Sunday 10 February 2013). */
function onDay(d: number, h: number, m = 0): number {
  return (d - 1) * 86400 + h * 3600 + m * 60 - (5 * 3600 + 27 * 60);
}

/** Her clock lapse (R3): [shown s, clock s after the fire]. */
export const TRIUMPH_CLOCK_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [600, 3600],
  [3600, onDay(5, 19, 15)],
  [4200, onDay(5, 21, 15)],
  [4500, onDay(5, 21, 15) + 1800],
];

const at = (clockS: number) =>
  round(shownAtClock({ clockLapse: TRIUMPH_CLOCK_LAPSE }, clockS), 0.1);

/**
 * Her story's moments in shown seconds (from the lapse), one source for the
 * words, the scene and the sounds (spec R7–R10, [BMA], [GC], [NPR]):
 *
 * - `sprinklers`: the water-mist sprinklers start, 05:27:47.
 * - `flamesOut`: the flames gone, 05:45 (R7, after the CO2 at 05:39).
 * - `smokeThins`: the smoke thins, about 07:00 (R7).
 * - `fireOut`: the fire declared out, 13:30 on Day 1.
 * - `toilets`: the toilets stop, Day 1 08:00 (R8).
 * - `poopDeck`: the poop deck's caption, Day 1 10:00 (ours).
 * - `stink`: stink lines from Day 1 noon (R8).
 * - `bags`: red bags by the rails from Day 1 afternoon, 14:00 (R8).
 * - `tents`: Tent City from Day 1 evening, 18:00 (R8).
 * - `onions`: onion sandwiches for lunch, Day 2 12:30 (R8, ours).
 * - `flies`: flies over the aft decks from Day 2, 08:00 (R8).
 * - `tugsArrive`: the tugs reach her late on Day 2, 22:00 [BMA].
 * - `toMobile`: the current has carried her north, so Mobile: Day 3
 *   01:00 (ours: after the tugs, before the tow).
 * - `towStarts`: the tow begins, Day 3 06:00 (ours: the morning after).
 * - `lineSnaps`: the lead tug's line breaks, Day 5 12:30 [GC].
 * - `newTug`: another tug takes it, a shown minute later.
 * - `approach`: into Mobile at night, 19:15 on Day 5.
 * - `docked`: alongside the terminal, 21:15 on Day 5 [NPR].
 */
export const TRIUMPH_TIMES = {
  sprinklers: at(47),
  flamesOut: at(onDay(1, 5, 45)),
  smokeThins: at(onDay(1, 7)),
  fireOut: at(onDay(1, 13, 30)),
  toilets: at(onDay(1, 8)),
  poopDeck: at(onDay(1, 10)),
  stink: at(onDay(1, 12)),
  bags: at(onDay(1, 14)),
  tents: at(onDay(1, 18)),
  onions: at(onDay(2, 12, 30)),
  flies: at(onDay(2, 8)),
  tugsArrive: at(onDay(2, 22)),
  toMobile: at(onDay(3, 1)),
  towStarts: at(onDay(3, 6)),
  lineSnaps: at(onDay(5, 12, 30)),
  newTug: at(onDay(5, 12, 30)) + 60,
  approach: 3600,
  docked: 4200,
} as const;

/** Her lights go out at the fire (R7: shown 5 s). */
export const TRIUMPH_LIGHTS_OUT_T = 5;

/** Her shelter (R2): the run ends here, half an hour after she docks. */
export const TRIUMPH_SHELTER_T = 4500;

// ---------------------------------------------------------------------------
// Her way and the tow (R5): a look, integrated from a speed and a course.

/** Her speed before the fire [BMA §3.4]. */
const V0 = round(19.6 * KN, 0.001);
/** Drift and tow speeds (shown m/s, a look: R5). */
const DRIFT_MS = 0.3;
const TOW_MS = 1.5;
const SNAPPED_MS = 0.6;
/** The tow's course and her heading under tow (deg, + to port). */
const TOW_YAW = -56;
/** Her heading adrift: beam on to the wind from astern. */
const DRIFT_YAW = -90;

/** [shown s, m/s] her speed along her course (linear). */
const SPEED: readonly (readonly [number, number])[] = [
  [0, V0],
  [180, 0],
  [240, DRIFT_MS],
  [TRIUMPH_TIMES.towStarts, DRIFT_MS],
  [TRIUMPH_TIMES.towStarts + 120, TOW_MS],
  [TRIUMPH_TIMES.lineSnaps, TOW_MS],
  [TRIUMPH_TIMES.lineSnaps + 10, SNAPPED_MS],
  [TRIUMPH_TIMES.newTug, SNAPPED_MS],
  [TRIUMPH_TIMES.newTug + 30, TOW_MS],
  [TRIUMPH_TIMES.approach, TOW_MS],
  [TRIUMPH_TIMES.docked, 0],
];
/** [shown s, deg] the way she moves (adrift: downwind, along her old
 *  course; under tow: the tow's). */
const COURSE: readonly (readonly [number, number])[] = [
  [TRIUMPH_TIMES.towStarts, 0],
  [TRIUMPH_TIMES.towStarts + 120, TOW_YAW],
];
/** [shown s, deg] her heading. */
const HEADING: readonly (readonly [number, number])[] = [
  [180, 0],
  [900, DRIFT_YAW],
  [TRIUMPH_TIMES.towStarts, DRIFT_YAW],
  [TRIUMPH_TIMES.towStarts + 120, TOW_YAW],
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

function buildPath(): PathPoint[] {
  const out: PathPoint[] = [[-60, round(-V0 * 60, 0.1), 0, 0]];
  const end = TRIUMPH_TIMES.docked;
  const keep = new Set<number>([end]);
  for (let t = 0; t <= end; t += 60) keep.add(t);
  let x = 0;
  let y = 0;
  const dt = 0.5;
  for (let t = 0; t <= end + 1e-9; t += dt) {
    const k = Math.round(t * 2) / 2;
    if (keep.has(k))
      out.push([k, round(x, 0.1), round(y, 0.1), round(lerp(HEADING, k), 0.1)]);
    const v = lerp(SPEED, t + dt / 2);
    const c = (lerp(COURSE, t + dt / 2) * Math.PI) / 180;
    x += v * Math.cos(c) * dt;
    y += v * Math.sin(c) * dt;
  }
  return out;
}

/** Her way (R5): [shown s, earth x, earth y, heading deg]. */
export const TRIUMPH_PATH: readonly PathPoint[] = buildPath();

/**
 * Where she lies at the Alabama Cruise Terminal (R5, R10): her midships'
 * earth position and heading (deg, + to port) at docking, the path's end.
 * The terminal's pier is on her starboard side (ours).
 */
export const TRIUMPH_PIER = {
  x: TRIUMPH_PATH[TRIUMPH_PATH.length - 1][1],
  y: TRIUMPH_PATH[TRIUMPH_PATH.length - 1][2],
  yawDeg: TRIUMPH_PATH[TRIUMPH_PATH.length - 1][3],
  side: "starboard",
} as const;

// ---------------------------------------------------------------------------
// The What if "The fire never starts" (R11): no leak, no fire, home on
// time. Her schedule had her in Galveston on Monday 11 February at about
// 07:00 [WP]; the run docks her there then.

/**
 * Her clock lapse with no fire (R11): her own first 10 shown minutes at ×6
 * (dawn on Sunday), the day and the night at the same ×≈131 to 05:00 on
 * Monday, ×12 into Galveston at dawn, docking at 07:00, then ×6 at the
 * pier. A night at sea in about 10 shown minutes, the arrival in 10.
 */
export const TRIUMPH_CALM_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [600, 3600],
  [1220, onDay(2, 5)],
  [1820, onDay(2, 7)],
  [2120, onDay(2, 7, 30)],
];

const calmAt = (clockS: number) =>
  round(shownAtClock({ clockLapse: TRIUMPH_CALM_LAPSE }, clockS), 0.1);

/**
 * The calm run's moments in shown seconds (from its lapse; ours unless
 * marked): her lights stay on where the real ones went out, the sunrise
 * (06:25, R4's estimate), the pools and the slide at Sunday noon, the
 * toilets all working (a wink), a quiet night at sea, Galveston's lights
 * ahead at 05:00 on Monday, docking at 07:00 [WP], and her shelter half an
 * hour later: the run ends.
 */
export const TRIUMPH_CALM_TIMES = {
  lightsOn: TRIUMPH_LIGHTS_OUT_T,
  sunrise: calmAt(onDay(1, 6, 25)),
  pools: calmAt(onDay(1, 12)),
  flush: calmAt(onDay(1, 15)),
  quietNight: calmAt(onDay(1, 21)),
  approach: 1220,
  docked: 1820,
  shelter: 2120,
} as const;

/** Her cruising look-speed after the first shown minutes (m/s, R5's
 *  "a look": at ×131 no real speed fits the screen). */
const CALM_CRUISE_MS = 5;

/** [shown s, m/s] her speed with no fire: on at 19.6 knots, then a cruising
 *  look, slowing to a stop alongside the pier at docking. */
const CALM_SPEED: readonly (readonly [number, number])[] = [
  [0, V0],
  [600, V0],
  [700, CALM_CRUISE_MS],
  [TRIUMPH_CALM_TIMES.approach, CALM_CRUISE_MS],
  [TRIUMPH_CALM_TIMES.docked, 0],
];

function buildCalmPath(): PathPoint[] {
  const out: PathPoint[] = [[-60, round(-V0 * 60, 0.1), 0, 0]];
  const end = TRIUMPH_CALM_TIMES.docked;
  let x = 0;
  const dt = 0.5;
  for (let t = 0; t <= end + 1e-9; t += dt) {
    const k = Math.round(t * 2) / 2;
    if (k % 60 === 0 || k === end) out.push([k, round(x, 0.1), 0, 0]);
    x += lerp(CALM_SPEED, t + dt / 2) * dt;
  }
  return out;
}

/** Her way with no fire (R11, a look as R5): straight on along her course
 *  to Galveston, stopping alongside the pier at docking. */
export const TRIUMPH_CALM_PATH: readonly PathPoint[] = buildCalmPath();

/** Where the calm run ends: Galveston's cruise terminal. */
export const TRIUMPH_CALM_SHELTER = {
  t: TRIUMPH_CALM_TIMES.shelter,
  name: "Galveston, Texas",
} as const;

// ---------------------------------------------------------------------------
// Boats: 12 orange-canopied lifeboats a side on deck 4 (photographs, [BMA]
// App. I), their middles from x −74 to +74 (0.23–0.82 of her length from
// the bow, measured off her starboard broadside: Task 2, the model).

export interface TriumphBoat {
  /** Index in `boat-lowered` events. */
  index: number;
  side: "port" | "starboard";
  /** Ship-frame x of the boat's middle (m). */
  x: number;
}

const BOATS_A_SIDE = 12;
function buildBoats(): TriumphBoat[] {
  const out: TriumphBoat[] = [];
  for (const side of ["starboard", "port"] as const)
    for (let k = 0; k < BOATS_A_SIDE; k += 1)
      out.push({
        index: out.length,
        side,
        x: round(-74 + (148 * k) / (BOATS_A_SIDE - 1), 0.1),
      });
  return out;
}
export const TRIUMPH_BOATS: readonly TriumphBoat[] = buildBoats();

/** Her boats in another ship's story: in pairs, aft to forward, 2 minutes
 *  apart (ours, as the cruise ships'). */
const CROSSOVER_BOATS: readonly ScriptedEvent[] = TRIUMPH_BOATS.map((b) => ({
  t: (b.index % BOATS_A_SIDE) * 120,
  kind: "boat-lowered" as const,
  index: b.index,
})).sort((a, b) => a.t - b.t || (a.index ?? 0) - (b.index ?? 0));

// ---------------------------------------------------------------------------
// Mass and stability (R6, R14).

/** What her hull displaces at 8.3 m (t), and its centre (header). */
export const TRIUMPH_DISPLACEMENT_T = 54020;
const LCG = -5.42;
/** For an intact GM of 2.0 m (ours, header): KM is 16.72 m. */
export const TRIUMPH_KG = 14.72;

/**
 * Her list's weight (R6): moved 12 m to starboard (9,660 t·m), calibrated
 * by running her story: the sim settles her at 4.98° to starboard by
 * shown 1,200 and holds it to the pier (760 t gave 4.72°).
 */
export const TRIUMPH_LIST_MASS_T = 805;
/** The list the sim settles her at with it (degrees, + to starboard). */
export const TRIUMPH_LIST_DEG = 4.98;

// ---------------------------------------------------------------------------
// Her paints (R16; the model paints them in Task 2's recipe).

/** Her Carnival colours (sRGB, by eye from her photographs). */
export const TRIUMPH_COLOURS = {
  white: 0xf2f2ee,
  red: 0xc8102e,
  navy: 0x1b2a5c,
  blue: 0x1f5fae,
} as const;

/** Her funnel in each real paint: the whale tail's red over navy; in
 *  2019 a blue trunk with a red top (ours, no logo). */
export const TRIUMPH_FUNNEL_PAINTS = {
  carnival2013: { funnel: TRIUMPH_COLOURS.red, top: TRIUMPH_COLOURS.navy },
  sunrise2019: { funnel: TRIUMPH_COLOURS.blue, top: TRIUMPH_COLOURS.red },
} as const;

/** Her paints (R16): 2013 (default), as Carnival Sunrise in 2019, then the
 *  cruise fun paints. */
export const TRIUMPH_LIVERIES: readonly Livery[] = [
  {
    id: "carnival-2013",
    label: "Her Carnival colours, 2013",
    year: 2013,
    default: true,
    sources: [
      "Wikimedia Commons, Carnival Triumph photographs: white hull and decks, a thin red stripe over a thin navy one, navy boot-top, the red whale-tail funnel with a navy and white swoosh",
    ],
    swatches: [TRIUMPH_COLOURS.white, TRIUMPH_COLOURS.red],
    funnelPaint: TRIUMPH_FUNNEL_PAINTS.carnival2013,
    look: {
      hull: TRIUMPH_COLOURS.white,
      funnel: TRIUMPH_FUNNEL_PAINTS.carnival2013.funnel,
      top: TRIUMPH_FUNNEL_PAINTS.carnival2013.top,
      band: TRIUMPH_COLOURS.red,
    },
  },
  {
    id: "sunrise-2019",
    label: "Her Carnival Sunrise colours, 2019",
    year: 2019,
    sources: [
      "Wikipedia, Carnival Triumph: renamed Carnival Sunrise on 23 May 2019 after a refit in Cádiz",
      "The spec's R16: the same white with a blue-and-red funnel (our own drawing, no logo)",
    ],
    swatches: [TRIUMPH_COLOURS.white, TRIUMPH_COLOURS.blue],
    funnelPaint: TRIUMPH_FUNNEL_PAINTS.sunrise2019,
    look: {
      hull: TRIUMPH_COLOURS.white,
      funnel: TRIUMPH_FUNNEL_PAINTS.sunrise2019.funnel,
      top: TRIUMPH_FUNNEL_PAINTS.sunrise2019.top,
      band: TRIUMPH_COLOURS.blue,
    },
  },
  ...cruiseFun(),
];

// ---------------------------------------------------------------------------

export const triumph: ShipSpec = {
  id: "triumph",
  name: "Carnival Triumph",
  year: 2013,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DECK3_Z,
  draught: DRAUGHT,
  displacementT: TRIUMPH_DISPLACEMENT_T,
  // Her service speed, 21 knots (ram mode) [WP].
  serviceSpeedKn: 21,
  kg: TRIUMPH_KG,
  lcg: LCG,
  stations: STATIONS,
  sheerZ: triumphSheerZ,
  sheerRefDeck: "3",
  superstructure: [
    // The stern's terraces (to deck 9), the main block (to deck 11), the
    // top tier (the Lido and Spa decks to the Sky deck) and the low
    // forward block (to deck 8): ours, from her photographs. The model
    // draws her forward block full width to the Sky deck and her bridge to
    // deck 10 (Task 2, measured off her broadside); these boxes stay as
    // Task 1 calibrated her story and crossovers on them (widening them
    // turned two crossover fates).
    { fromX: STERN_X + 1, toX: -100, topZ: triumphDeckZ(9) },
    { fromX: -100, toX: 100, topZ: triumphDeckZ(11) },
    { fromX: -75, toX: 92, topZ: triumphDeckZ(14), halfBreadthM: 14 },
    { fromX: 100, toX: 116, topZ: triumphDeckZ(8) },
  ],
  compartments: COMPARTMENTS,
  // Nothing opened her hull (R1, R2).
  realNight: [],
  girder: { hogMaxNm: 9e9, sagMaxNm: 10e9 },
  // Nobody left her by boat: nothing scripted.
  scripted: [],
  crossoverBoats: CROSSOVER_BOATS,
  // One funnel, the whale tail, aft of midships (0.675 of her length from
  // the bow, the photographs: 0.64–0.71), on a raised deck one level over
  // the Lido's roof (its foot at deck 12's height); its fins' tips 65.5 m
  // over the keel (Task 2, measured off her broadside: about 26 m over the
  // Lido's roof). It never falls.
  funnels: [
    {
      x: round(STEM_X - 0.675 * LOA, 0.1),
      baseZ: triumphDeckZ(12),
      topZ: TRIUMPH_FUNNEL_TOP_Z,
      dummy: false,
      falls: false,
    },
  ],
  decks: TRIUMPH_DECKS,
  seaDepthM: 40,
  clockStartS: 5 * 3600 + 27 * 60, // 05:27, the fire [BMA]
  clockLapse: TRIUMPH_CLOCK_LAPSE,
  cause: "adrift",
  headway: { startMs: V0, path: TRIUMPH_PATH },
  shelter: { t: TRIUMPH_SHELTER_T, name: "Mobile, Alabama" },
  heel: {
    muster: {
      fromT: 600,
      toT: 900,
      massT: TRIUMPH_LIST_MASS_T,
      y: -12,
      perDisplacement: true,
    },
  },
  blackout: {
    compartmentId: TRIUMPH_ENGINE_AFT,
    depthM: 2.0,
    emergencyLight: 0.25,
    atT: TRIUMPH_LIGHTS_OUT_T,
  },
  boxWaterAtSide: true,
  funnelPaint: TRIUMPH_FUNNEL_PAINTS.carnival2013,
  liveries: TRIUMPH_LIVERIES,
};
