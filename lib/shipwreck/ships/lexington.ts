import { shownAtClock } from "./clockLapse";
import { carrierFun } from "./funPaints";
import {
  LEX_BEAM,
  LEX_DECK,
  LEX_DRAUGHT,
  LEX_LBP,
  LEX_LOA,
  LEX_STATIONS,
  LEX_STEM_X,
  LEX_STERN_X,
  frameX,
  lexDeckZ,
  lexingtonSheerZ,
} from "./lexingtonHull";
import type {
  AirstrikeSpec,
  BulkheadDoor,
  Compartment,
  Livery,
  Opening,
  ScriptedEvent,
  ShipSpec,
} from "./types";

/**
 * USS Lexington (CV-2), "Lady Lex", and the Battle of the Coral Sea, 8 May
 * 1942: the first battle fought between aircraft carriers whose ships
 * never saw each other. Built as the battlecruiser CC-1 and finished as
 * one of the navy's first big carriers (1927). Late in the morning planes
 * from carriers out of sight hit her with two torpedoes on her port side
 * and two small bombs; she listed 6–7° to port, her crew moved oil across
 * her and brought her level, and she was landing her planes again at 25
 * knots. At 12:47 PM gasoline vapour from the torpedoes' cracked tanks blew
 * up deep inside her; more blasts followed, the fires spread beyond
 * control, and at 5:07 PM her crew abandoned ship, her captain the last
 * off. That evening the destroyer Phelps sank her with torpedoes; she went
 * down on an even keel about 7:52 PM. 216 died; 2,735 were rescued. Her
 * wreck was found in 2018, about 3,000 m down, upright.
 *
 * No rule lists, levels or sinks her: the torpedoes' holes (stated
 * areas) flood her port side protection; the oil moved across her (a
 * moment, the crew's input) levels her; the escort's torpedoes and the
 * sea over her bulkheads sink her.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-13-shipwreck-
 * lexington-design.md, has every link): Wikipedia, "USS Lexington (CV-2)"
 * [WP] and "Lexington-class aircraft carrier" [WPc]; Bureau of Ships War
 * Damage Report No. 16 [WDR]; Captain Sherman's action report [SHR]; the
 * deck log [LOG]; the 2018 finds [PR] [NT]; the profile drawing NARA
 * 76058200 (refs 01–03: her frames 4 ft apart, frame 0 at the forward
 * perpendicular, 212½ at the after one).
 *
 * Rulings (the spec's R1–R8) and every number chosen here ("ours" where
 * no source gives it, with its range):
 *
 * - R1, her hull (`lexingtonHull.ts`): 850 ft between perpendiculars and
 *   888 ft overall [WP], 105 ft 5 in at the waterline over the bulge
 *   [WP]; a battlecruiser's fine lines (ours): a short parallel body, a
 *   fine entrance to a clipper stem 6 m ahead of the forward
 *   perpendicular, the run to a cruiser stern. Block coefficient 0.55.
 *   Her hull's top is the hangar deck (16.4 m over the keel amidships,
 *   ours ±0.5 m from the drawing and the hangar's 20 ft clear height
 *   [WPc]); the hangar (its sides plated, the boat pockets open) is one
 *   long box to the flight deck (22.9 m, ours ±0.5 m); the island is a
 *   box on it.
 * - R2, her draught and displacement: 9.3 m, her class's deep load (30 ft
 *   5 in, 43,055 long tons [WPc]); her hull displaces 43,560 t there,
 *   0.4% under the deep load's 43,746 t. The War Damage Report gives her
 *   32 ft 9 in mean leaving Pearl Harbor and 41,000 tons at full load
 *   [WDR]: the two disagree with her hull at any one draught, so we take
 *   the class's published pair (ours; 9.0–9.9 m). Level, no trim.
 * - R2, her stability (`LEX_MASS_ESTIMATE`, t at m over the keel, ours):
 *   hull steel to the flight deck 22,000 at 13.8; machinery (sixteen
 *   boilers, turbo-generators, eight motors [WPc]) 6,500 at 5.0; armour
 *   (the 5–7 in belt and protective decks [WPc]) 3,200 at 8.5; flight
 *   deck, hangar framing, island and funnel 3,800 at 21.0; guns, mounts
 *   and ammunition 1,300 at 13.0; her air group (about 70 planes) 280 at
 *   23.5; fuel oil 5,000 at 3.0 (bulge and bottom tanks); aviation
 *   gasoline 450 at 6.0; stores, water, crew and gear 1,033 at 12.0. That
 *   is 43,563 t with its centre at `LEX_KG_ESTIMATE` (11.40 m), a solid
 *   GM of 3.01 m. Her KM from her hull is `LEX_KM` (14.41 m); her `kg` is
 *   set for an upright GM of `LEX_GM` (2.2 m; ours 2–3 m, a carrier's),
 *   0.81 m above the estimate's KG: the estimate's own spread (the hull
 *   steel's centre ±1 m alone moves KG ±0.5 m) and the free surface of
 *   her part-full oil and water tanks (not in the estimate; a few tenths
 *   of a metre) cover it. Taken low in the range with the wing spaces'
 *   permeability, so the torpedoes list her as they did (R3; the sim
 *   README, "The Lexington's calibration", has the list at the range's
 *   ends).
 * - R1, her spaces (ours, from the frames the damage report names; no
 *   plan was found): ten watertight spaces, the bulkheads at frames 10,
 *   30, 50, 75, 96, 118, 140, 165 and 190; the forward torpedo struck
 *   frames 60–65 by the port gasoline stowage (forward of frame 75 [WDR]),
 *   the after one about frame 85 by her boiler rooms 2, 4 and 6 [WDR].
 *   Their tops at her second deck (12.2 m, ours: the second deck to the
 *   hangar deck; through the afternoon her blasts and fires blew open her
 *   doors and hatches over it [WDR], so the decks above it no longer kept
 *   water apart). Along her belt (530 ft of her middle [WPc]) her side
 *   protection (the bulge and three to six bulkheads [WPc]) is a wing
 *   space each side outboard of `LEX_WING_Y` (ours, 10–12 m), the five
 *   spaces from frame 50 to 165: the aerial torpedoes' holes open these
 *   (the main holding bulkheads "not damaged beyond slight weeps" [WDR]).
 *   Most of her side protection's layers were full of oil or water; the
 *   share the sea could fill (her empty sluice tanks [WDR],
 *   "probably four") is `LEX_WING_PERMEABILITY` (ours, calibrated with
 *   `LEX_GM` to the list of 6–7° [WDR]: 0.4–0.6).
 *   The weeps and fractured piping into boiler rooms 2, 4 and 6 [WDR]:
 *   `LEX_WEEP_M2` across each wing's inner bulkhead (ours, 0.005–0.02
 *   m²); her pumps (the sim's, her machinery spaces) keep up with them,
 *   as hers did.
 * - R3, the attack: `LEX_TORPEDO_HOLE` (each aerial torpedo, ours: 10
 *   m², 6–15; her list after the hits moves only 6.7–7.3° over it), the
 *   near miss's fragments `LEX_NEAR_MISS_M2` (ours) into the third-deck
 *   storerooms by frame 87 [WDR]; the two bombs that hit (the port 5-inch
 *   ready-service locker, frames 55–58, and the funnel, about frame 103
 *   [WDR]) opened no hull plating [WDR]: no openings.
 * - R4, the list corrected: oil moved from her port after service tanks
 *   to her starboard sluice tanks [WDR], `heel.muster` (a moment only):
 *   `LEX_OIL_MOVED_T` tonnes across `LEX_OIL_SHIFT_M` (from about 10 m to
 *   port to about 13 m to starboard, ours), ramped in from five minutes
 *   after the hits to an hour and twenty minutes after them [WDR]. The
 *   tonnes are the crew's input, calibrated to the outcome (level at the
 *   ramp's end): 375 t, about 6% of her 6,688 long tons of fuel [WPc]
 *   (about 400 m³), and less than the sea water her port sluice tanks
 *   took in (about 720 t): the starboard sluice tanks opposite, as big
 *   and as empty [WDR], had room for it.
 * - R5, the blasts (scripted `explosion`s, `LEXINGTON_TIMES`): 12:47 (the
 *   motor generator room, gasoline vapour [WDR]), 1:19 PM [WDR], 2:42 PM
 *   (the second big one [WP]; 2:45 [WDR]), 3:25 PM ([WP]; "after 1530"
 *   [WDR]: the shell plating of a second-deck space on her port side
 *   blown out, `LEX_BLAST_HOLE`, ours where and how big) and 5:27 PM (the
 *   torpedo warheads, the after elevator blown off [WDR]). The 12:47 blast
 *   blew in the motor generator room's bulkhead at its bottom [WDR] and
 *   the 2:42 blast was in the elevator well [WDR]: each a torn bulkhead
 *   (`doors`, `kind: "damage"`, `LEX_TORN_M2`, ours where and how big)
 *   opening at its blast. Her firefighting water: no source says how
 *   much stayed aboard (the mains lost pressure [WDR]): none.
 * - R5, her way (`headway.profile`, [WDR]): 25 knots at the attack, 30 at
 *   once, 25 after three boilers were secured, "for some considerable
 *   time"; half power after the 2:45 blast (ours: 20 knots); her last
 *   machinery abandoned at 4:30 PM [WDR] (ours: stopped by 4:50).
 * - R6, the end: abandon ship at 5:07 PM [SHR] (`boat-lowered`, the
 *   escorts' boats, ours: six, 5:07 to 5:45); the destroyer's torpedoes
 *   from 7:15 PM [WP]: two on her port side "with little visible effect",
 *   then one on her starboard side [WDR] (the spec had all three to
 *   starboard, as no source it had said which; the damage report does).
 *   Each `LEX_SCUTTLE_HOLE` (ours), through her side protection into her
 *   main spaces (a destroyer's warhead, bigger than the aerial torpedoes'
 *   her protection was built for: ours), at times and places ours (7:15,
 *   7:20 and 7:46 PM). Her magazines flooded against the fire (R6b,
 *   `LEX_MAGAZINE_FLOOD`) leave her little to spare: two would sink her
 *   too, the third only settles where. She sinks at 7:52 PM as her
 *   spaces fill over her second deck one by one, bow first (sim README
 *   "The Lexington's calibration"). A last big explosion as she goes
 *   (7:52 PM, scripted [SHR] [WDR]).
 * - R7, her clock: `LEX_CLOCK_LAPSE` and lapse physics (the Andrea
 *   Doria's): ×1 through the attack, ×8 to just before 12:47, ×1 round the
 *   blast, ×8 through the afternoon, ×6 to the escort's torpedoes, ×2 for
 *   the end, ×12 to midnight (a What if's run).
 * - R8, her What ifs (`AirstrikeSpec`, `SimOptions` `fuelPurged`,
 *   `aerialTorpedoes`, `scuttle`; sim README "The Lexington's calibration").
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

const KN = 1852 / 3600;

// ---------------------------------------------------------------------------
// Mass and stability (R2).

/** What her hull displaces at 9.3 m in sea water (R2). */
export const LEX_DISPLACEMENT_T = 43563;
/** Her mass estimate (R2, ours): [what, t, m over the keel]. */
export const LEX_MASS_ESTIMATE: readonly (readonly [
  what: string,
  massT: number,
  z: number,
])[] = [
  ["hull steel", 22000, 13.8],
  ["machinery", 6500, 5.0],
  ["armour", 3200, 8.5],
  ["flight deck, hangar, island, funnel", 3800, 21.0],
  ["guns and ammunition", 1300, 13.0],
  ["air group", 280, 23.5],
  ["fuel oil", 5000, 3.0],
  ["aviation gasoline", 450, 6.0],
  ["stores, water, crew", 1033, 12.0],
];
export const LEX_KG_ESTIMATE = round(
  LEX_MASS_ESTIMATE.reduce((a, [, m, z]) => a + m * z, 0) /
    LEX_MASS_ESTIMATE.reduce((a, [, m]) => a + m, 0),
  0.01
);
/** Her KM upright at 9.3 m (from her hull; `lexington.test.ts` checks). */
export const LEX_KM = 14.406;
/** Her upright GM (ours, 2–3 m, a carrier's). */
export const LEX_GM = 2.2;
export const LEX_KG = round(LEX_KM - LEX_GM, 0.001);
/** Her centre of buoyancy along her (from her hull): no trim. */
const LEX_LCB = -5.55;

// ---------------------------------------------------------------------------
// Decks (R1).

export const LEXINGTON_DECKS: { name: string; z: number }[] = [
  { name: "Flight", z: LEX_DECK.flight },
  { name: "Hangar", z: LEX_DECK.hangar },
  { name: "Second", z: LEX_DECK.second },
  { name: "Third", z: LEX_DECK.third },
  { name: "First platform", z: LEX_DECK.firstPlatform },
  { name: "Second platform", z: LEX_DECK.secondPlatform },
  { name: "Hold", z: LEX_DECK.hold },
];

// ---------------------------------------------------------------------------
// Watertight spaces (R1).

/** Her side protection's inner bulkhead off the centre line (ours,
 *  10–12 m): the wing spaces outboard of it. */
export const LEX_WING_Y = 10;
/** The share of her side protection the sea can fill (her empty sluice
 *  tanks; the rest full of oil or water): ours, calibrated to the list. */
export const LEX_WING_PERMEABILITY = 0.6;
/** Weeps and fractured piping across each wing's inner bulkhead (m²,
 *  ours, calibrated: boiler rooms 2, 4 and 6 took water [WDR]). */
export const LEX_WEEP_M2 = 0.01;

const SPACES: readonly (readonly [
  id: string,
  label: string,
  kind: Compartment["kind"],
  toFrame: number | null,
  wings: boolean,
])[] = [
  ["steering", "Steering gear", "stern", 190, false],
  ["shafts", "Shaft alleys", "shaft", 165, false],
  ["mags-aft", "After magazines", "hold", 140, true],
  ["motors", "Motor rooms", "engine", 118, true],
  ["boilers-aft", "Turbine and boiler rooms", "boiler", 96, true],
  ["boilers-fwd", "Forward boiler rooms", "boiler", 75, true],
  ["gasoline", "Gasoline tanks and generator room", "hold", 50, true],
  ["mags-fwd", "Forward magazines", "hold", 30, false],
  ["stores", "Forward stores", "hold", 10, false],
  ["fore-peak", "Fore peak", "peak", null, false],
];

/** Her bulkheads' tops in her own story: the second deck (R1). */
function topAt(x: number, deck: number = LEX_DECK.second): number {
  return lexDeckZ(deck, x);
}

function buildCompartments(deck: number = LEX_DECK.second): Compartment[] {
  const out: Compartment[] = [];
  let from = LEX_STERN_X;
  SPACES.forEach(([id, label, kind, toFrame, wings], i) => {
    const to = toFrame === null ? LEX_STEM_X : frameX(toFrame);
    const base: Compartment = {
      id,
      label,
      kind,
      fromX: from,
      toX: to,
      aftBulkheadTopZ:
        i === 0 ? round(lexingtonSheerZ(from), 0.01) : topAt(from, deck),
      fwdBulkheadTopZ:
        toFrame === null ? round(lexingtonSheerZ(to), 0.01) : topAt(to, deck),
    };
    if (!wings) out.push(base);
    else
      out.push(
        { ...base, span: { side: "centre", y: LEX_WING_Y } },
        {
          ...base,
          id: `${id}-port`,
          label: `${label}, left side`,
          noChip: true,
          span: { side: "port", y: LEX_WING_Y },
          permeability: LEX_WING_PERMEABILITY,
          ...(kind === "boiler" ? { crossFlowM2: LEX_WEEP_M2 } : {}),
        },
        {
          ...base,
          id: `${id}-stbd`,
          label: `${label}, right side`,
          noChip: true,
          span: { side: "starboard", y: LEX_WING_Y },
          permeability: LEX_WING_PERMEABILITY,
          ...(kind === "boiler" ? { crossFlowM2: LEX_WEEP_M2 } : {}),
        }
      );
    from = to;
  });
  return out;
}
const COMPARTMENTS = buildCompartments();
/** Her spaces as built, for any story but her own and for ram mode: the
 *  same bulkheads, their tops at the hangar deck, her main deck (R1's
 *  range's top). The second deck is her own afternoon's, when her blasts
 *  and fires had blown open the doors and hatches over it [WDR]; an
 *  undamaged Lexington's decks above it still kept water apart. */
const COMPARTMENTS_INTACT = buildCompartments(LEX_DECK.hangar);
const compOf = (id: string) => COMPARTMENTS.find((c) => c.id === id)!;

// ---------------------------------------------------------------------------
// Her clock (R7). Her first event is the first torpedo, about 11:20 AM.

export const LEX_CLOCK_START_S = 11 * 3600 + 20 * 60;
/** Clock seconds after 11:20 AM of a time that day (24 h). */
function clockOf(h: number, m = 0): number {
  return h * 3600 + m * 60 - LEX_CLOCK_START_S;
}

/** Her lapse's pieces: [clock time it ends, its rate (clock s per shown s)]. */
const LAPSE_PIECES: readonly (readonly [end: number, rate: number])[] = [
  [clockOf(11, 32), 1], // the attack
  [clockOf(12, 44), 8], // landing her planes, level again
  [clockOf(12, 50), 1], // the first blast
  [clockOf(17, 0), 8], // the fire
  [clockOf(19, 10), 6], // abandon ship, the captain off
  [clockOf(20, 10), 2], // the escort's torpedoes and the end
  [clockOf(24, 0), 12], // a What if's night
];

/** Her time-lapse (R7): [shown s, clock s] pairs. About 1 h 50 min shown
 *  to 8:10 PM. */
export const LEX_CLOCK_LAPSE: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [[0, 0]];
  for (const [end, rate] of LAPSE_PIECES) {
    const [shown, clock] = out[out.length - 1];
    out.push([round(shown + (end - clock) / rate, 0.001), end]);
  }
  return out;
})();

/** The shown second of a time that day. */
const at = (h: number, m = 0, s = 0) =>
  round(shownAtClock({ clockLapse: LEX_CLOCK_LAPSE }, clockOf(h, m) + s), 0.1);

/** Shown seconds of the run-in: the planes coming in, the torpedo wakes. */
export const LEX_PRE_ROLL_S = 90;

/**
 * Each moment of her story: its shown second (from her clock). History's
 * times [SHR] [WDR] [WP] [LOG]; "ours" where none is given.
 */
export const LEXINGTON_TIMES = {
  /** The first planes sighted, 11:13 [SHR]: the run-in shows them coming. */
  planes: -LEX_PRE_ROLL_S,
  /** The first torpedo, about 11:20 [SHR] [WDR]: her forward hit. */
  torpedo1: 0,
  /** The second torpedo (ours: 40 s later), about frame 85. */
  torpedo2: 40,
  /** The near miss by frame 87 (ours: its time). */
  nearMiss: 60,
  /** The bomb on her port forward 5-inch gallery (ours: its time). */
  bomb1: 75,
  /** The bomb on her funnel (ours: its time). */
  bomb2: 110,
  /** The attack over, about 11:32 [SHR]. */
  attackOver: at(11, 32),
  /** Landing her planes again, from 11:39 [SHR]. */
  landing: at(11, 39),
  /** Level again, an hour and twenty minutes after the hits [WDR]. */
  level: at(12, 40),
  /** The first blast, 12:47 [WDR]. */
  blast1: at(12, 47),
  /** A heavy blast, 1:19 PM [WDR]. */
  blast2: at(13, 19),
  /** The second big blast, 2:42 PM [WP] (2:45 [WDR]). */
  blast3: at(14, 42),
  /** A blast that blew out her side plating, 3:25 PM [WP]. */
  blast4: at(15, 25),
  /** Her magazines flooded against the fire (ours: 4 PM; the report
   *  gives no time) [WDR]. */
  magazines: at(16, 0),
  /** Her last machinery abandoned, 4:30 PM [WDR]. */
  enginesStop: at(16, 30),
  /** Abandon ship, 5:07 PM [SHR]. */
  abandon: at(17, 7),
  /** The torpedo warheads blow up, 5:27 PM [WDR]. */
  blast5: at(17, 27),
  /** Her captain the last off, about 6:30 PM [SHR]. */
  captainOff: at(18, 30),
  /** The escort's first torpedo, about 7:15 PM [WP]. */
  phelps: at(19, 15),
  /** History's sinking, 7:52 PM [WP] (7:56 in the log [LOG]). */
  sunk: at(19, 52),
  /** A What if's shelter: with the fleet (ours: about 1:50 PM, an hour
   *  after the first blast's time). */
  shelter: at(13, 50),
  /** A What if's night: midnight (ours). */
  end: at(24, 0),
};

const T = LEXINGTON_TIMES;

// ---------------------------------------------------------------------------
// The attack (R3).

/** An aerial torpedo's hole in her side (ours: 10 m², 6–15; a lighter
 *  warhead than a submarine's, the Carpathia's 20 m²), from 6 m to 2 m
 *  under her waterline (ours: its running depth). */
export const LEX_TORPEDO_HOLE = {
  areaM2: 10,
  zLow: round(LEX_DRAUGHT - 6, 0.01),
  zHigh: round(LEX_DRAUGHT - 2, 0.01),
} as const;
/** Her forward hit, frames 60–65, and her after hit, about frame 85 [WDR]. */
export const LEX_TORPEDO_X = [
  round((frameX(60) + frameX(65)) / 2, 0.01),
  frameX(85),
] as const;
/** The near miss's fragments through her shell (m², ours 0.02–0.1). */
export const LEX_NEAR_MISS_M2 = 0.05;

const ATTACK: Opening[] = [
  {
    compartmentId: "gasoline-port",
    ...LEX_TORPEDO_HOLE,
    x: LEX_TORPEDO_X[0],
    side: "port",
    from: "torpedo",
  },
  {
    compartmentId: "boilers-fwd-port",
    ...LEX_TORPEDO_HOLE,
    x: LEX_TORPEDO_X[1],
    side: "port",
    t: T.torpedo2,
    from: "torpedo",
  },
  {
    compartmentId: "boilers-fwd-port",
    areaM2: LEX_NEAR_MISS_M2,
    zLow: round(LEX_DECK.third - 0.4, 0.01),
    zHigh: round(LEX_DECK.third + 0.4, 0.01),
    x: frameX(87),
    side: "port",
    t: T.nearMiss,
    from: "bomb",
  },
];

// ---------------------------------------------------------------------------
// The list corrected (R4).

/** The oil's shift across her (m, to starboard: ours). */
export const LEX_OIL_SHIFT_M = 23;
/** Oil moved (t): ours, calibrated so she is level at the ramp's end. */
export const LEX_OIL_MOVED_T = 375;

// ---------------------------------------------------------------------------
// The blasts (R5).

/** The 3:25 PM blast's hole in her port side plating at her second deck
 *  (ours: about frame 45, 3 m², 1–6 m²). */
export const LEX_BLAST_HOLE: Opening = {
  compartmentId: "mags-fwd",
  areaM2: 3,
  zLow: lexDeckZ(LEX_DECK.second, frameX(45)),
  zHigh: round(lexDeckZ(LEX_DECK.second, frameX(45)) + 1.4, 0.01),
  x: frameX(45),
  side: "port",
  t: T.blast4,
  from: "blast",
};

/** Each torn bulkhead's open area (m², ours 1–4). */
export const LEX_TORN_M2 = 2;

function torn(aftId: string, fwdId: string, t: number): BulkheadDoor {
  return {
    id: `${aftId}-${fwdId}`,
    aftId,
    fwdId,
    x: compOf(aftId).toX,
    zLow: LEX_DECK.third,
    zHigh: LEX_DECK.second,
    // Shut until its blast, then torn open (`shrink`: from `t` its area).
    areaM2: 0,
    shrink: { t, areaM2: LEX_TORN_M2 },
    kind: "damage",
  };
}

/** The 12:47 blast in the motor generator room (its bulkhead blown in at
 *  the bottom [WDR]) and the 2:42 blast in the elevator well (ours: the
 *  bulkheads at frames 50 and 75, between the third and second decks). */
const DOORS: BulkheadDoor[] = [
  torn("gasoline", "mags-fwd", T.blast1),
  torn("boilers-fwd", "gasoline", T.blast3),
];

// ---------------------------------------------------------------------------
// The end (R6).

/** The destroyer's torpedo's hole (ours: 15 m², 10–20: a larger warhead
 *  than the aerial torpedoes'), into her main spaces. */
export const LEX_SCUTTLE_HOLE = { areaM2: 15, zLow: 2.5, zHigh: 7 } as const;

const SCUTTLE: Opening[] = (
  [
    // Two on her port side, then one on her starboard side [WDR] (ours:
    // where and when; no source gives the times. The third's is chosen so
    // her last explosion, scripted at 7:52 PM, comes as she goes; two
    // alone sink her at about the same time, sim README "The Lexington's
    // calibration").
    ["motors", "port", at(19, 15)],
    ["boilers-aft", "port", at(19, 20)],
    ["boilers-fwd", "starboard", at(19, 46)],
  ] as const
).map(([id, side, t]) => {
  const c = compOf(id);
  return {
    compartmentId: id,
    ...LEX_SCUTTLE_HOLE,
    x: round((c.fromX + c.toX) / 2, 0.01),
    side,
    t,
    from: "scuttle" as const,
  };
});

/**
 * Her magazines flooded against the fire (R6b): "It was reported that the
 * after magazines had all been flooded. Efforts had been made to flood the
 * forward magazines but it was not known whether these measures had been
 * effective" [WDR], then a further attempt with hoses through the forward
 * ammunition trunks [WDR]. Each is her flood valves letting the sea in
 * near her bottom (ours: when, 4 PM, as the fire spread aft after the
 * 3:25 blast; how much, the after ones 0.2 m² and the forward ones a
 * quarter of that, 0.05 m², as the report doubted them; both still
 * slowly filling at nightfall). The two areas are calibrated to the
 * report's attitude before the escort fired, "nearly on an even keel
 * with a small list to port and a small trim down by the head" [WDR]
 * (the sim README, "The Lexington's calibration"). Hers alone
 * (`from: "flood"`): no other ship in her story floods hers.
 */
export const LEX_MAGAZINE_FLOOD = { aftM2: 0.2, fwdM2: 0.05 } as const;
const MAGAZINES: Opening[] = (
  [
    ["mags-aft", LEX_MAGAZINE_FLOOD.aftM2],
    ["mags-fwd", LEX_MAGAZINE_FLOOD.fwdM2],
  ] as const
).map(([id, areaM2]) => {
  const c = compOf(id);
  return {
    compartmentId: id,
    areaM2,
    zLow: 1.5,
    zHigh: 2,
    x: round((c.fromX + c.toX) / 2, 0.01),
    side: "starboard" as const,
    t: T.magazines,
    from: "flood" as const,
  };
});

/** The escorts' boats alongside as her crew went down the lines (ours:
 *  six, from 5:07 PM [SHR] to 5:45). */
const BOATS: ScriptedEvent[] = [
  [17, 7],
  [17, 12],
  [17, 18],
  [17, 25],
  [17, 34],
  [17, 45],
].map(([h, m], index) => ({
  t: at(h, m),
  kind: "boat-lowered" as const,
  index,
}));

const BLASTS = [T.blast1, T.blast2, T.blast3, T.blast4, T.blast5];

/**
 * Her explosions, numbered in order: 0–4 her gasoline vapour's blasts
 * (`BLASTS`), 5–7 the Phelps's torpedoes striking (`SCUTTLE`), 8 the
 * "three extremely heavy explosions" as she went [SHR]. A What if that
 * leaves her unscuttled drops 5–8 (`airstrikeRun`).
 */
export const LEX_EXPLOSION = {
  firstBlast: 0,
  firstPhelps: BLASTS.length,
  sinking: BLASTS.length + SCUTTLE.length,
} as const;

const SCRIPTED: ScriptedEvent[] = [
  ...BLASTS.map((t, index) => ({ t, kind: "explosion" as const, index })),
  ...BOATS,
  ...SCUTTLE.map((o, i) => ({
    t: o.t ?? T.phelps,
    kind: "explosion" as const,
    index: LEX_EXPLOSION.firstPhelps + i,
  })),
  { t: T.sunk, kind: "explosion" as const, index: LEX_EXPLOSION.sinking },
].sort((a, b) => a.t - b.t);

export const LEX_AIRSTRIKE: AirstrikeSpec = {
  blastTs: BLASTS,
  scuttleT: T.phelps,
  keptWay: [
    [0, 25 * KN],
    [60, 30 * KN],
    [at(11, 45), 25 * KN],
  ],
  shelter: { t: T.shelter, name: "With the fleet" },
};

// ---------------------------------------------------------------------------
// Superstructure (R1, ours from her photographs and the drawing): the
// hangar under the flight deck over most of her length, the island on
// her starboard side (a coarse box on the centre line for the sim).

export const LEXINGTON_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  {
    id: "hangar",
    fromX: frameX(208),
    toX: frameX(4),
    topZ: LEX_DECK.flight,
    pictureHull: true,
  },
  {
    id: "island",
    fromX: frameX(95),
    toX: frameX(80),
    baseZ: LEX_DECK.flight,
    topZ: round(LEX_DECK.flight + 12, 0.01),
    halfBreadthM: 2.5,
    pictureHull: true,
  },
];

/** Her one great funnel on her starboard side, frames about 98–118
 *  (ours, refs 04 and 08): about 24 m over her flight deck, 27 m long (the
 *  model's slab, `LEX_FUNNEL`). Look only. */
const FUNNELS: ShipSpec["funnels"] = [
  {
    x: frameX(108),
    baseZ: LEX_DECK.flight,
    topZ: round(LEX_DECK.flight + 24, 0.01),
    dummy: false,
    falls: false,
    lengthM: 27,
  },
];

// ---------------------------------------------------------------------------
// Paints (R9). No official record settles her 1942 paint: every 8 May
// photograph shows one dark tone all over [IM] (refs 07, 08, 13).

const NAVY_BLUE = 0x323b48;
const DECK_BLUE = 0x3e4858;
const DARK_GREY = 0x4e545b;
const LIGHT_GREY = 0x9aa0a6;
const TOP_BLACK = 0x1c1e21;

export const LEXINGTON_LIVERIES: readonly Livery[] = [
  {
    id: "navy-blue-1942",
    label: "Her navy blue, Coral Sea 1942",
    year: 1942,
    default: true,
    sources: [
      "[IM]: dark Navy Blue (5-N) all over from her March 1942 refit, a Deck Blue flight deck; every photograph of 8 May 1942 shows one dark tone all over (refs 07, 08, 13). No official record settles it",
    ],
    swatches: [NAVY_BLUE, DECK_BLUE],
    funnelPaint: { funnel: NAVY_BLUE, top: TOP_BLACK },
    look: { hull: NAVY_BLUE, funnel: NAVY_BLUE, top: TOP_BLACK },
  },
  {
    id: "measure-one-1941",
    label: "Her dark grey, 1941",
    year: 1941,
    sources: [
      "[NS]: Measure 1, dark grey with a false bow wave, October 1941 (ref 05)",
    ],
    swatches: [DARK_GREY, 0xd8dcdf],
    funnelPaint: { funnel: DARK_GREY, top: TOP_BLACK },
    look: { hull: DARK_GREY, funnel: DARK_GREY, top: TOP_BLACK },
  },
  {
    id: "light-grey-1938",
    label: "Her light grey, 1938",
    year: 1938,
    sources: [
      "[NS] [WPc] and ref 16 (1938): the navy's peacetime light grey all over, her funnel with a black top edge (no stripe: that was the Saratoga's), a natural teak flight deck",
    ],
    swatches: [LIGHT_GREY, 0xb08a5a],
    funnelPaint: { funnel: LIGHT_GREY, top: TOP_BLACK },
    look: { hull: LIGHT_GREY, funnel: LIGHT_GREY, top: TOP_BLACK },
  },
  ...carrierFun("navy-blue-1942"),
];

export const lexington: ShipSpec = {
  id: "lexington",
  name: "Lexington",
  year: 1927,
  lbp: LEX_LBP,
  loa: LEX_LOA,
  beam: LEX_BEAM,
  depth: LEX_DECK.hangar,
  draught: LEX_DRAUGHT,
  displacementT: LEX_DISPLACEMENT_T,
  // Designed for 33.25 knots [WPc] (ram mode).
  serviceSpeedKn: 33,
  kg: LEX_KG,
  lcg: LEX_LCB,
  tcg: 0,
  stations: LEX_STATIONS,
  sheerZ: lexingtonSheerZ,
  sheerRefDeck: "Hangar",
  superstructure: LEXINGTON_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  compartmentsIntact: COMPARTMENTS_INTACT,
  realNight: [...ATTACK, LEX_BLAST_HOLE, ...MAGAZINES, ...SCUTTLE],
  // A battlecruiser's girder, far stronger than she needed (ours): her
  // wreck's main section lies whole [PR].
  girder: { hogMaxNm: 40e9, sagMaxNm: 40e9 },
  scripted: SCRIPTED,
  funnels: FUNNELS,
  decks: LEXINGTON_DECKS,
  seaDepthM: 3000,
  clockStartS: LEX_CLOCK_START_S,
  clockLapse: LEX_CLOCK_LAPSE,
  clockDate: { year: 1942, month: 5, day: 8 },
  lapsePhysics: true,
  cause: "airstrike",
  airstrike: LEX_AIRSTRIKE,
  doors: DOORS,
  preRollS: LEX_PRE_ROLL_S,
  headway: {
    startMs: 25 * KN,
    profile: [
      [0, 25 * KN],
      [60, 30 * KN],
      [at(11, 45), 25 * KN],
      [at(14, 42), 25 * KN],
      [at(14, 50), 20 * KN],
      [at(16, 30), 20 * KN],
      [at(16, 50), 0],
    ],
  },
  heel: {
    // The oil moved across her (R4): a moment only, calibrated to her own
    // list, so another ship in her story moves none (`ownList`).
    muster: {
      fromT: at(11, 25),
      toT: T.level,
      massT: LEX_OIL_MOVED_T,
      y: -LEX_OIL_SHIFT_M,
      ownList: true,
    },
  },
  // Her way down ×3 on her clock; with the lapse's ×2 round the end, six
  // seconds of physics per shown second, as every ship's (R7).
  descentTimeScale: 3,
  endS: T.end,
  // She lands as physics leaves her (no rule eases her over or upright).
  wreck: { restDeg: 0, minListDeg: 360 },
  funnelPaint: LEXINGTON_LIVERIES[0].funnelPaint,
  liveries: LEXINGTON_LIVERIES,
};

/** For the data tests. */
export { compOf as lexingtonComp };
