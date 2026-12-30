import type { RescueTime } from "./people/rescue";
import { leanFromUpright } from "./lean";
import { ramFate, ramSank, type RamFate } from "./ram/fate";
import { rammerHitXFor } from "./ram/hit";
import { rammerTurnAtS } from "./ram/motion";
import { ramAimKind } from "./ram/aimGeometry";
import { RAM_SPEED_FRACTION, isRamSpec, ramSeaOf } from "./ram/ramSpec";
import { walkMapFor } from "./walk/registry";
import { waterOverGlassM } from "./walk/upsideDown";
import { WALK_IN_WATER_DEPTH_M } from "./walk/types";
import { getShip, hasNoSteam, isSailingShip } from "./ships";
import {
  GIANT_NOTE,
  doubleHullNote,
  fullNameOf,
  isGiant,
  MADE_UP,
  madeUpWords,
  SAILING_TODAY,
  shortNameOf,
} from "./ships/names";
import { storyClockS, storyDayText } from "./ships/clockLapse";
import { DORIA_TIMES } from "./ships/doria";
import { titanic } from "./ships/titanic";
import {
  ENDURANCE_BOATS,
  ENDURANCE_LEAD_TIMES,
  ENDURANCE_TIMES,
} from "./ships/endurance";
import { TRIUMPH_CALM_TIMES, TRIUMPH_TIMES } from "./ships/triumph";
import {
  CAR_CALM_MOMENT_KINDS,
  CAR_CALM_MOMENT_T,
  CAR_FIRE_MOMENT_KINDS,
  CAR_FIRE_MOMENT_T,
  CARS_LEAN_DEG,
  carFireMomentCaption,
  type CarFireMomentKind,
} from "./felicity/moments";
import { FELICITY_TIMES } from "./ships/felicity";
import {
  LEAKY_HISTORY,
  isLeakyMoment,
  leakyCaption,
  leakyCrossoverEnd,
  leakyEnd,
  leakyMoments,
  leakyRunIn,
  leakWhere,
  yachtBonked,
  yachtBonks,
  yachtRammedEnd,
  yachtRamsEnd,
  type LeakyEndFacts,
  type LeakyMomentKind,
} from "./leaky/words";
import {
  REVENGE_HISTORY,
  REVENGE_NOTE,
  barCaption,
  barCrossoverEnd,
  barEnd,
  barMoments,
  barRunIn,
  isBarMoment,
  type BarMomentKind,
} from "./sandbarWords";
import {
  ARABIA_HISTORY,
  ARABIA_NOTE,
  isSnagMoment,
  snagCaption,
  snagCrossoverEnd,
  snagEnd,
  snagMoments,
  snagRunIn,
  type SnagMomentKind,
} from "./snagWords";
import {
  ICECREAM_HISTORY,
  ICECREAM_NOTE,
  isMeltMoment,
  meltCaption,
  meltCrossoverEnd,
  meltEnd,
  meltMoments,
  meltRunIn,
  type MeltMomentKind,
} from "./meltWords";
import { KRAKEN_STORY, KRAKEN_TRUTH, krakenEnd } from "./kraken/words";
import { VASA_MAST_TRUCK_Z } from "./ships/vasa";
import { LEXINGTON_TIMES, LEX_EXPLOSION } from "./ships/lexington";
import {
  hullOpenings,
  type Opening,
  type ShipId,
  type ShipSpec,
} from "./ships/types";
import type { SimEvent } from "./sim/events";
import { eventsBetween, type SimFrame, type SimTrack } from "./sim/track";
import type { WaveVariant } from "./sim/wave";
import {
  TOY_HISTORY,
  isToyMoment,
  isToyStorm,
  toyEnd,
  toyMomentCaption,
  toyMoments,
  toyRunIn,
  toyWaveCaption,
  type ToyMomentKind,
} from "./toys/words";
import type { OutcomeId } from "./types";

/**
 * Words and times for the HUD, the captions, the timeline and the end card.
 * Every time comes from the track (`t` / `realT` seconds after the
 * collision); nothing here is a fixed historical clock.
 */

/** The collision, 11:40 PM, as seconds after midnight. */
export const CLOCK_START_S = 23 * 3600 + 40 * 60;

/** "1:47 AM" for seconds after the first event (the collision by default). */
export function clockText(
  secondsAfter: number,
  startS: number = CLOCK_START_S
): string {
  const s = (((startS + Math.floor(secondsAfter)) % 86400) + 86400) % 86400;
  const h24 = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

export { storyClockS } from "./ships/clockLapse";

/**
 * The clock for a run at the sim's `realT`: `clockText`, except for a story
 * with a time-lapse (`clockLapse`), whose clock names the day: "Day 2 ·
 * 7:12 AM" (the Carnival Triumph's days), or its date when the story has
 * one (`clockDate`, the Endurance's month): "Wed 27 Oct · 5:00 PM".
 */
export function storyClockText(
  ship: Pick<ShipSpec, "clockStartS"> &
    Partial<Pick<ShipSpec, "clockLapse" | "clockDate">>,
  realT: number
): string {
  if (!ship.clockLapse) return clockText(realT, ship.clockStartS);
  const clock = clockText(storyClockS(ship, realT), ship.clockStartS);
  return `${storyDayText(ship, realT)} \u00b7 ${clock}`;
}

/** Words that differ by what sank her and when. */
export interface ShipStory {
  /** "the iceberg" / "the torpedo" / "the mine". */
  cause: string;
  /** "Just hit the iceberg" / "Just hit by the torpedo". */
  justHit: string;
  /** Before the first event (a torpedo's run-in): "Just before the torpedo". */
  justBefore: string;
  /** "night" / "afternoon" / "morning": the story's time of day. */
  period: string;
  /** The title screen's first button: "The real night". */
  realLabel: string;
}

/** A ship as the story's words need it: what sank her, and which she is. */
type StoryShip = Pick<ShipSpec, "cause"> &
  Partial<
    Pick<
      ShipSpec,
      | "id"
      | "story"
      | "rammer"
      | "clockStartS"
      | "clockLapse"
      | "fireNeverStarts"
      | "iceLetsGo"
      | "leaksPlugged"
      | "kraken"
      | "heel"
    >
  >;

/**
 * The shown second the first gust begins (a `"gust"` story, the Vasa's:
 * `heel.wind.gusts`), else 0. Her clock's words count from it.
 */
export function firstGustT(ship: Partial<Pick<ShipSpec, "heel">>): number {
  return ship.heel?.wind?.gusts?.[0]?.t ?? 0;
}

/** The story a ship's words tell: a crossover's wreck, else her own. */
function storyIdFor(ship: StoryShip): ShipId | undefined {
  return ship.story ?? ship.id;
}

/**
 * The stories whose own ship really stayed afloat (spec R14, R15): the
 * Olympic's Hawke crash, the Carnival Triumph's days adrift and the Queen
 * Mary's giant wave. Another ship in one of them is told that the real
 * ship floated, never that she "did not".
 */
export const STORY_SURVIVED: readonly ShipId[] = [
  "olympic",
  "triumph",
  "mary",
  "tokio",
];

/**
 * The collision stories told at night (the Empress's Storstad crash, spec
 * R14; the Andrea Doria's fog off Nantucket): the others (the Olympic's
 * Hawke crash) are an afternoon.
 */
const NIGHT_COLLISIONS: readonly ShipId[] = ["empress", "doria"];

/**
 * Who strikes her in a collision story, as the words name her: "HMS
 * Hawke" (the Olympic's afternoon, or no rammer), else the ship of the
 * game that does ("the Storstad" in the Empress's night, "the Empress of
 * Ireland" when the Storstad is struck in it, "the Fitzgerald" in ram
 * mode).
 */
export function rammerName(ship: Partial<Pick<ShipSpec, "rammer">>): string {
  const kind = ship.rammer?.kind;
  if (kind === undefined || kind === "hawke") return "HMS Hawke";
  return `the ${shortNameOf(getShip(kind))}`;
}

/** `rammerName` at the start of a sentence ("The Storstad"). */
function RammerName(ship: Partial<Pick<ShipSpec, "rammer">>): string {
  const n = rammerName(ship);
  return n.charAt(0).toUpperCase() + n.slice(1);
}

/** Is this a story with a ship of the game as its rammer (the Storstad
 *  crash: the Empress's night, or a ship in it), not ram mode and not HMS
 *  Hawke? */
export function isShipRammerStory(
  ship: Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): boolean {
  const kind = ship.rammer?.kind;
  return kind !== undefined && kind !== "hawke" && !isRamSpec(ship);
}

/**
 * The river crash: the American Heritage's Atlantic Asphalt crash (spec
 * R13), or a ship in it. A ship-rammer story told on a sunny afternoon at
 * a wharf, with its own words (no fog), and the only one where the
 * rammer's steering can be kept working (R9: `RammerSpec.passBy`).
 */
const RIVER_CRASHES: readonly ShipId[] = ["heritage"];

/** Is this the river crash (the American Heritage's story, or a ship in
 *  it), not ram mode? */
export function isRiverCrash(
  ship: Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): boolean {
  const story = ship.story ?? ship.id;
  return (
    isShipRammerStory(ship) &&
    story !== undefined &&
    RIVER_CRASHES.includes(story)
  );
}

/**
 * The crashes whose What if can keep the ships apart (`RammerSpec.passBy`):
 * the river crash (the Heritage's R9, "Steering works") and the Andrea
 * Doria's fog (her R9, "They pass the right way").
 */
const PASS_BY_STORIES: readonly ShipId[] = ["heritage", "doria"];

/** Can this crash's What if keep the ships apart (`passBy`)? */
export function canPassBy(
  ship: Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): boolean {
  const story = ship.story ?? ship.id;
  return (
    isShipRammerStory(ship) &&
    story !== undefined &&
    PASS_BY_STORIES.includes(story)
  );
}

/**
 * The Andrea Doria's night (her spec's R11): the Stockholm out of the fog
 * at sea, or a ship in her story (the Stockholm struck by the Doria in the
 * swap). Its own words: at sea, through the night to the morning.
 */
export function isDoriaStory(
  ship: Partial<Pick<ShipSpec, "id" | "story" | "rammer" | "cause">>
): boolean {
  return (
    ship.cause === "collision" &&
    (ship.story ?? ship.id) === "doria" &&
    isShipRammerStory(ship)
  );
}

/**
 * The fire in Hong Kong harbour (the Queen Elizabeth's day and night as
 * the Seawise University, or a ship in it): a fire ship moored in the
 * harbour, not at a pier: its own words (harbour, sea, Sunday), the
 * Normandie's physics.
 */
export function isHarbourFire(
  ship: Partial<Pick<ShipSpec, "id" | "story" | "cause">>
): boolean {
  return ship.cause === "fire" && (ship.story ?? ship.id) === "elizabeth";
}

/**
 * The Queen Mary's giant wave (her December 1942 afternoon, or a ship in
 * it): a wave story she survived, with its own words (the gale, the
 * troops, her lean and her roll back up); the Poseidon's are a night's.
 * The Tokio Express's toy spill is one too (`toys/words.ts` has its own
 * words where the two differ).
 */
export function isGiantWave(
  ship: Partial<Pick<ShipSpec, "id" | "story" | "cause">>
): boolean {
  return (
    ship.cause === "wave" &&
    ((ship.story ?? ship.id) === "mary" || isToyStorm(ship))
  );
}

/**
 * Her deep tanks filled with sea water (her What if, `tanksFullSpec`):
 * the starboard tanks carry ballast. False for every other spec.
 */
function hasFullTanks(ship: Partial<Pick<ShipSpec, "id" | "compartments">>) {
  return (
    ship.id === "doria" &&
    (ship.compartments ?? []).some(
      (c) => c.id === "deep-stbd" && (c.cargoT ?? 0) > 0
    )
  );
}

/** Her rammer's steering works and she steams past (R9 of the Heritage). */
function passesBy(ship: Partial<Pick<ShipSpec, "rammer">>): boolean {
  return ship.rammer?.passBy === true;
}

/** Which side of her lies against the wharf (a ship moored at one), else
 *  null. */
function wharfSideOf(
  ship: Partial<Pick<ShipSpec, "moored">>
): "port" | "starboard" | null {
  return ship.moored?.side ?? null;
}

export function storyOf(
  ship: StoryShip,
  /** Torpedo and mine ships: how many hit (a What if may have more than one). */
  hits = 1
): ShipStory {
  if (storyIdFor(ship) === "carpathia") {
    // Her clock counts from the first torpedo (more may come later).
    const torpedo = hits > 1 ? "the first torpedo" : "the torpedo";
    return {
      cause: torpedo,
      justHit: hits > 1 ? "Just hit by a torpedo" : "Just hit by the torpedo",
      justBefore: "Just before the torpedo",
      period: "morning",
      realLabel: "The real morning",
    };
  }
  if (ship.cause === "mine") {
    const mine = hits > 1 ? "the mines" : "the mine";
    return {
      cause: mine,
      justHit: `Just hit by ${mine}`,
      justBefore: `Just before ${mine}`,
      period: "morning",
      realLabel: "The real morning",
    };
  }
  // The Queen Mary's giant wave came on a December afternoon (her R6).
  if (
    ship.cause === "wave" &&
    (storyIdFor(ship) === "mary" || storyIdFor(ship) === "tokio")
  )
    return {
      cause: "the giant wave",
      justHit: "Just hit by the giant wave",
      justBefore: "Just before the giant wave",
      period: "afternoon",
      realLabel: "The real afternoon",
    };
  if (ship.cause === "wave")
    return {
      cause: "the wave",
      justHit: "Just hit by the wave",
      justBefore: "Just before the wave",
      period: "night",
      realLabel: "The big wave",
    };
  if (ship.cause === "rocks")
    return {
      cause: "the rocks",
      justHit: "Just hit the rocks",
      justBefore: "Just before the rocks",
      period: "night",
      realLabel: "The real night",
    };
  if (ship.cause === "collision") {
    // Whoever strikes her: HMS Hawke, the Storstad, or ram mode's ship.
    const by = rammerName(ship);
    const story = storyIdFor(ship);
    const night = story !== undefined && NIGHT_COLLISIONS.includes(story);
    // Steering works (R9 of the Heritage): she steams past.
    const By = by.charAt(0).toUpperCase() + by.slice(1);
    return {
      cause: by,
      justHit: passesBy(ship) ? `${By} steams past` : `Just hit by ${by}`,
      justBefore: `Just before ${by}`,
      period: night ? "night" : "afternoon",
      realLabel: night ? "The real night" : "The real afternoon",
    };
  }
  if (ship.cause === "bomb")
    return {
      cause: "the big bomb",
      justHit: "The planes are coming",
      justBefore: "Just before the planes",
      period: "morning",
      realLabel: "The real morning",
    };
  if (ship.cause === "fire")
    return {
      cause: "the fire",
      justHit: isHarbourFire(ship)
        ? "The fires have started"
        : "The fire has started",
      justBefore: "Just before the fire",
      period: isHarbourFire(ship) ? "day and night" : "afternoon and night",
      realLabel: "The real fire",
    };
  // Adrift (the Carnival Triumph's story): a fire, then days with no power.
  // Her What if (R11): no fire, a trip home on time.
  if (ship.cause === "adrift" && ship.fireNeverStarts)
    return {
      cause: "the trip home",
      justHit: "Sailing home",
      justBefore: "Sailing home",
      period: "trip home",
      realLabel: "The real days adrift",
    };
  if (ship.cause === "adrift")
    return {
      cause: "the fire",
      justHit: "The fire has started",
      justBefore: "Just before the fire",
      period: "days adrift",
      realLabel: "The real days adrift",
    };
  // The car fire (the Felicity Ace's story, her R1): a fire, then days
  // burning and adrift, and the tow. Her What if (R10): no fire, on to
  // port.
  if (ship.cause === "carfire")
    return ship.fireNeverStarts
      ? {
          cause: "the trip",
          justHit: "Sailing on",
          justBefore: "Sailing on",
          period: "trip",
          realLabel: "The real days",
        }
      : {
          cause: "the fire",
          justHit: "The fire has started",
          justBefore: "Just before the fire",
          period: "days",
          realLabel: "The real days",
        };
  // Leaky (the $1 Yacht's morning, her R2): nothing hit her. She went in
  // the water, and the water went in her.
  if (ship.cause === "leaky")
    return {
      cause: ship.leaksPlugged ? "the launch" : "the first drip",
      justHit: ship.leaksPlugged ? "Afloat!" : "Drip, drip, drip",
      justBefore: "Going into the lake",
      period: "morning",
      realLabel: "The real morning",
    };
  if (ship.kraken) return KRAKEN_STORY;
  // The hot day (the Ice Cream Ship's).
  if (ship.cause === "melt")
    return {
      cause: "the first drip",
      justHit: "Drip, drip, drip",
      justBefore: "Out in the sunshine",
      period: "afternoon",
      realLabel: "The hot day",
    };
  // The snag (the Arabia's evening).
  if (ship.cause === "snag")
    return {
      cause: "the tree",
      justHit: "At the hidden tree",
      justBefore: "Paddling up the river",
      period: "evening",
      realLabel: "The real evening",
    };
  // The sandbar (the Queen Anne's Revenge's evening).
  if (ship.cause === "sandbar")
    return {
      cause: "the sandbar",
      justHit: "At the sandbar",
      justBefore: "Sailing in",
      period: "evening",
      realLabel: "The real evening",
    };
  // The wind (the Vasa's afternoon, R6): the first gust on her sails.
  if (ship.cause === "gust")
    return {
      cause: "the first gust",
      justHit: "A gust fills her sails",
      justBefore: "Sailing out in a light breeze",
      period: "afternoon",
      realLabel: "The real afternoon",
    };
  // The airstrike (the Lexington's day, her R8): the planes' attack late
  // in the morning, then a long afternoon into the night.
  if (ship.cause === "airstrike")
    return {
      cause: "the planes",
      justHit: "The planes attack!",
      justBefore: "The planes are coming",
      period: "day",
      realLabel: "The real day",
    };
  // Crushed (the Endurance's month in the pack): the ice's first squeeze.
  if (ship.cause === "crushed")
    return {
      cause: "the ice",
      justHit: "The ice heels her over",
      justBefore: "Just before the ice moves",
      period: "days in the ice",
      realLabel: "The real days in the ice",
    };
  if (ship.cause === "storm")
    return {
      cause: "the storm",
      justHit: "Her first report",
      justBefore: "Before her first report",
      period: "storm",
      realLabel: "The real storm",
    };
  const torpedo = hits > 1 ? "the torpedoes" : "the torpedo";
  return ship.cause === "torpedo"
    ? {
        cause: torpedo,
        justHit: `Just hit by ${torpedo}`,
        justBefore: `Just before ${torpedo}`,
        period: "afternoon",
        realLabel: "The real afternoon",
      }
    : {
        cause: "the iceberg",
        justHit: "Just hit the iceberg",
        justBefore: "Just before the iceberg",
        period: "night",
        realLabel: "The real night",
      };
}

/** "Two" for 2 (small counts in words, then digits). */
function countWord(n: number): string {
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six"];
  return words[n] ?? String(n);
}

/**
 * The caption for a torpedo's run-in before the hit (the pre-roll), or
 * null for a ship without one. `hits`: how many torpedoes (default one).
 */
export function runInCaption(
  ship: Pick<ShipSpec, "cause"> &
    Partial<
      Pick<
        ShipSpec,
        | "torpedo"
        | "preRollS"
        | "name"
        | "rammer"
        | "id"
        | "story"
        | "headway"
        | "leaksPlugged"
      >
    >,
  hits = 1,
  /** A wave or collision ship: shown seconds (negative) into the run-in. */
  t = -Infinity,
  /** A wave ship: which wave is coming (default the real one). */
  wave: WaveVariant = "real"
): string | null {
  // The toy spill: the storm, then the wave.
  if (ship.cause === "wave" && storyIdFor(ship) === "tokio")
    return toyRunIn(ship, 1 + t / (ship.preRollS ?? 60), wave);
  // The Queen Mary's giant wave: the war, the gale, then the wave.
  if (ship.cause === "wave" && storyIdFor(ship) === "mary")
    return giantWaveRunIn(ship, t, wave);
  // A wave ship: all lit up on New Year's Eve, then the wave is seen.
  if (ship.cause === "wave") {
    const late = t >= -(ship.preRollS ?? 60) * 0.4;
    if (!late)
      return `It's New Year's Eve. The ${ship.name ?? "Poseidon"} is lit up from end to end.`;
    return wave === "real"
      ? "A giant wave is coming!"
      : wave === "smaller"
        ? "A smaller wave is coming!"
        : "A wave is coming from ahead!";
  }
  // A rocks ship sails in close to the island, all lit up, before the rock.
  if (ship.cause === "rocks")
    return "She sails close to the island, all lit up.";
  // Leaky (the $1 Yacht's morning): the crane lowers her into the lake.
  if (ship.cause === "leaky") return leakyRunIn(ship, t);
  // The wind (the Vasa's afternoon, R6): out across the harbour under
  // sail, crowds on the shore.
  if (ship.cause === "gust") return gustRunIn(ship, t);
  if (ship.cause === "melt")
    return meltRunIn(
      { id: ship.id ?? "icecream", name: ship.name ?? "ship" },
      t,
      ship.preRollS
    );
  // The snag (the Arabia's evening): up the river under steam.
  if (ship.cause === "snag")
    return snagRunIn(
      { id: ship.id ?? "arabia", name: ship.name ?? "ship" },
      t,
      ship.preRollS
    );
  // The sandbar (the Queen Anne's Revenge's evening): in under sail.
  if (ship.cause === "sandbar")
    return barRunIn(
      { id: ship.id ?? "revenge", name: ship.name ?? "ship" },
      t,
      ship.preRollS
    );
  // The airstrike (the Lexington's day): the planes coming in over the
  // sea, from carriers far out of sight (planes only, no people, R11).
  if (ship.cause === "airstrike") return strikeRunIn(ship, t);
  // A collision ship steams down the Solent with the cruiser beside her,
  // then the cruiser turns in (from her helm going over: `rammerTurnAtS`).
  // Ram mode's rammer steams straight at her; the Storstad comes out of
  // the fog at the stopped Empress.
  if (ship.cause === "collision") {
    if (ship.rammer && isRamSpec(ship))
      return ramRunInCaption(ship, ship.rammer, t);
    if (ship.rammer && isRiverCrash(ship))
      return riverRunInCaption(ship, ship.rammer, t);
    if (ship.rammer && isDoriaStory(ship))
      return doriaRunInCaption(ship, ship.rammer, t);
    if (ship.rammer && isShipRammerStory(ship))
      return fogRunInCaption(ship, ship.rammer, t);
    const turn = ship.rammer ? rammerTurnAtS(ship.rammer) : 0;
    return t >= turn
      ? "HMS Hawke turns toward her!"
      : `She ${goesNow(ship)} past the town of Cowes, with the navy ship HMS Hawke beside her.`;
  }
  if (ship.cause !== "torpedo") return null;
  const side = ship.torpedo?.side ?? "starboard";
  return hits > 1
    ? `${countWord(hits)} torpedoes are coming! Their white trails of bubbles streak toward her ${side} side.`
    : `A torpedo is coming! Its white trail of bubbles streaks toward her ${side} side.`;
}

/**
 * The Queen Mary's run-in (her R6, R10): a minute before the wave, in
 * three lines: the war and her troops (or the ship in her place), the
 * winter gale, then the wave coming at her right side (the gale's wave
 * comes from her starboard beam, R3). "Troops", never "soldiers".
 */
function giantWaveRunIn(
  ship: Partial<Pick<ShipSpec, "id" | "name" | "preRollS">>,
  t: number,
  wave: WaveVariant
): string {
  const pre = ship.preRollS ?? 60;
  if (t < -pre * (2 / 3))
    return ship.id === "mary"
      ? "December 1942, in the Second World War. The Queen Mary, painted grey, is carrying about 10,000 troops across the Atlantic to Scotland."
      : `December 1942, in the Second World War. The ${ship.name ?? "ship"} is crossing the Atlantic to Scotland, in the Queen Mary's place.`;
  if (t < -pre / 3)
    return "A winter gale is blowing, far out at sea. The waves are as big as houses.";
  return wave === "smaller"
    ? "A big wave is coming at her right side!"
    : wave === "ahead"
      ? "A giant wave is coming straight at her bow!"
      : "A giant wave is coming at her right side! It's as tall as a nine-storey building!";
}

/**
 * The wind's run-in (the Vasa's afternoon, R6, R9), in three parts as the
 * scene plays them: the salute's puff and the crowds; her four sails of
 * ten, out from below the Tre Kronor castle; her open gunports and the
 * light breeze. "The gun ports were open, and a salute was fired"; "four
 * of Vasa's ten sails were raised"; "moored below the Tre Kronor castle"
 * [VM-ACC]. A ship in her place sets no sails.
 */
function gustRunIn(
  ship: Partial<Pick<ShipSpec, "id" | "name" | "preRollS">>,
  t: number
): string {
  const pre = ship.preRollS ?? 60;
  const own = ship.id === "vasa";
  if (t < -pre * (2 / 3))
    return own
      ? "BOOM! The brand-new warship Vasa fires a salute. It's Sunday 10 August 1628, and crowds in Stockholm have come to watch her very first voyage."
      : `It's Sunday 10 August 1628 in Stockholm harbour. The ${ship.name ?? "ship"} sets off in the Vasa's place, with crowds watching from the shore.`;
  if (!own) return "A light breeze is blowing across the harbour.";
  if (t < -pre / 3)
    return "She has sailed out from below the king's castle, Tre Kronor. Four of her ten sails are up.";
  return "Her gunports are open, not far above the water, and a light breeze is blowing.";
}

/**
 * The airstrike's run-in (the Lexington's day, her R7, R11), in three
 * parts as the scene plays them: her morning at sea, the planes coming
 * from carriers far out of sight (the first battle in which the carriers
 * never saw each other [WPcs]), then the torpedo planes low and the dive
 * bombers high. Planes only, no people, no nation named.
 */
function strikeRunIn(
  ship: Partial<Pick<ShipSpec, "id" | "name" | "preRollS">>,
  t: number
): string {
  const pre = ship.preRollS ?? 90;
  const own = ship.id === "lexington";
  if (t < -pre * (2 / 3))
    return own
      ? "It's Friday 8 May 1942, a sunny late morning in the Coral Sea. The aircraft carrier Lexington, Lady Lex, steams fast with her planes on her deck."
      : `It's Friday 8 May 1942, a sunny late morning in the Coral Sea. The ${ship.name ?? "ship"} steams along in the Lexington's place.`;
  if (t < -pre / 3)
    return "Planes are coming! They have flown a long way, from aircraft carriers far out of sight. In this battle the carriers never saw each other.";
  return "Torpedo planes skim in low over the waves, and dive bombers tip over high above her!";
}

/** Ram mode's last words before the blow (s before it): she can't stop. */
export const RAM_LATE_S = 8;

/** "the Fitzgerald" (a ship's short name, R18). */
function theShip(spec: Pick<ShipSpec, "id" | "name">): string {
  return `the ${shortNameOf(spec)}`;
}

/** "The Fitzgerald". */
function TheShip(spec: Pick<ShipSpec, "id" | "name">): string {
  return `The ${shortNameOf(spec)}`;
}

/** "right" for starboard, "left" for port (plain words, R12). */
function sideWord(side: "port" | "starboard"): string {
  return side === "port" ? "left" : "right";
}

/**
 * "The Poseidon is a made-up ship from a film." when either ship is one
 * (R3), else null.
 */
function madeUpNote(...ships: Pick<ShipSpec, "id" | "name">[]): string | null {
  const made = ships.find((s) => MADE_UP.has(s.id));
  return made ? `${TheShip(made)} is ${madeUpWords(made.id)}.` : null;
}

/**
 * "The real Icon of the Seas has never sunk: she is sailing today. This
 * was pretend." for a real ship sailing today (R6), else null.
 */
function sailingTodayNote(
  ...ships: Pick<ShipSpec, "id" | "name">[]
): string | null {
  const real = ships.find((s) => SAILING_TODAY.has(s.id));
  if (real)
    return `The real ${real.name} has never sunk: she is sailing today. This was pretend.`;
  // The Carnival Triumph (R13, R17) sails today under her new name: in
  // another ship's story or a crash, she says so.
  if (ships.some((s) => s.id === "triumph"))
    return "The real Carnival Triumph has never sunk: she sails today as the Carnival Sunrise. This was pretend.";
  // The Queen Mary (her R6) never sank: she is a hotel at Long Beach.
  if (ships.some((s) => s.id === "mary"))
    return "The real Queen Mary never sank: today she is a hotel at Long Beach, California. This was pretend.";
  return null;
}

/** The Tokio Express in another ship's story: what really happened to her. */
function tokioNote(ship: Pick<ShipSpec, "id">): string | null {
  return ship.id === "tokio"
    ? "The real Tokio Express never sank: a giant wave knocked 62 containers off her, and she sailed on."
    : null;
}

/** The Vasa in another ship's story (her R10): where she really went. */
function vasaNote(ship: Pick<ShipSpec, "id">): string | null {
  return ship.id === "vasa"
    ? "The real Vasa never sailed out of Stockholm harbour: she sank there in 1628, on her very first voyage."
    : null;
}

/** The Lexington in another ship's story (her R14): who she really was. */
function lexingtonNote(ship: Pick<ShipSpec, "id">): string | null {
  return ship.id === "lexington"
    ? "The real Lexington was an aircraft carrier: planes sank her in the Coral Sea in 1942."
    : null;
}

/** A ship, as far as how she goes: her funnels, or her id to find them. */
type GoingShip = Partial<Pick<ShipSpec, "id" | "funnels" | "motorBoat">>;

/** Has she no boilers (no funnels)? */
function noSteam(ship: GoingShip): boolean {
  const funnels = ship.funnels ?? (ship.id ? getShip(ship.id).funnels : null);
  return funnels !== null && hasNoSteam({ funnels });
}

/**
 * How a ship goes, in a sentence about her: "sailed" for one with no
 * engines (the Vasa: no funnels), "motored" for a motor boat (the $1
 * Yacht), else "steamed".
 */
function goesWord(ship: GoingShip): "sailed" | "motored" | "steamed" {
  if (!noSteam(ship)) return "steamed";
  const motorBoat =
    ship.motorBoat ?? (ship.id ? getShip(ship.id).motorBoat : undefined);
  return isSailingShip({ funnels: [], motorBoat }) ? "sailed" : "motored";
}

/** "sails", "motors" or "steams" (present tense of `goesWord`). */
function goesNow(ship: GoingShip): string {
  return { sailed: "sails", motored: "motors", steamed: "steams" }[
    goesWord(ship)
  ];
}

/**
 * Ram mode's run-in (R18): the rammer steams straight at her side, then
 * can't stop in time (an accident, never an attack). The first line names
 * a made-up ship as one (R3). Aimed (2.0): a slanting blow "comes up from
 * behind" or "comes from ahead" and turns in at her side, and a slow one
 * goes "slowly". In the Empress's sea (2.0) the night's fog lies on the
 * river first (as her story's run-in), then the rammer comes out of it.
 */
function ramRunInCaption(
  ship: Partial<Pick<ShipSpec, "id" | "name" | "headway" | "story">>,
  rammer: NonNullable<ShipSpec["rammer"]>,
  t: number
): string {
  const r = getShip(rammer.kind as ShipId);
  if (t >= -RAM_LATE_S) return `Oh no! ${TheShip(r)} can't stop in time!`;
  const target = { id: ship.id ?? "titanic", name: ship.name ?? "Titanic" };
  const side = sideWord(rammer.side);
  // Slow: nearer the Slow choice's share of her service speed than Half's.
  const slow =
    rammer.speedKn <
    (r.serviceSpeedKn * (RAM_SPEED_FRACTION.slow + RAM_SPEED_FRACTION.half)) /
      2;
  const kind = ramAimKind(rammer.angleDeg);
  const how =
    kind === "square"
      ? slow
        ? `${goesNow(r)} slowly toward`
        : `${goesNow(r)} straight at`
      : `comes${slow ? " slowly" : ""} ${kind === "astern" ? "up from behind" : "from ahead"} and turns in at`;
  const stopped = ship.headway?.startMs === 0;
  const fog = (ship.story ?? ship.id) === "empress";
  const line = !fog
    ? stopped
      ? `${TheShip(target)} has stopped. ${TheShip(r)} ${how} her ${side} side.`
      : `${TheShip(r)} ${how} ${theShip(target)}'s ${side} side.`
    : t < -FOG_SEEN_S
      ? `Thick fog lies on the river in the middle of the night. ${TheShip(target)} ${stopped ? "has stopped to wait" : `${goesNow(target)} on through it`}.`
      : `${TheShip(r)} comes out of the fog! She ${how} ${theShip(target)}'s ${side} side.`;
  const note = madeUpNote(r, target);
  return note ? `${line} ${note}` : line;
}

/** The river crash's run-in: shown seconds before the blow when the
 *  rammer comes up the river and her steering breaks (R13 of the Heritage). */
export const RIVER_TURN_S = 20;

/** How the river's run-in names a rammer first: "A big tanker, the
 *  Atlantic Asphalt,". */
const RIVER_RAMMER_WORDS: Partial<Record<ShipId, string>> = {
  asphalt: "A big tanker",
  heritage: "A paddlewheel riverboat",
};

/**
 * The river crash's run-in (the American Heritage's afternoon, spec R13):
 * a sunny day on the big river, her tied up at the wharf with her
 * passengers getting off; the rammer comes up the river, her steering
 * breaks and she turns toward the bank; she can't stop in time. With her
 * steering working (R9: `passBy`) she stays out in the river and steams
 * safely past. An accident in plain words, never an attack.
 */
function riverRunInCaption(
  ship: Partial<Pick<ShipSpec, "id" | "name">>,
  rammer: NonNullable<ShipSpec["rammer"]>,
  t: number
): string {
  const r = getShip(rammer.kind as ShipId);
  const id = ship.id ?? "heritage";
  if (t < -RIVER_TURN_S) {
    const her = `The ${ship.name ?? "American Heritage"}`;
    return id === "heritage"
      ? `A sunny day on the big river. ${her} is tied up at the wharf, and her passengers are getting off.`
      : `A sunny day on the big river. ${her} is tied up at the wharf.`;
  }
  const kind = RIVER_RAMMER_WORDS[r.id];
  const who = kind ? `${kind}, the ${r.name},` : `The ${r.name}`;
  if (rammer.passBy)
    return t >= -RAM_LATE_S
      ? `${TheShip(r)} steams safely past.`
      : `${who} comes up the river. Her steering works, so she stays out in the river.`;
  if (t >= -RAM_LATE_S) return `${TheShip(r)} can't stop in time!`;
  return `${who} comes up the river. Her steering breaks, and she turns toward the bank!`;
}

/** The fog's run-in: shown seconds before the blow when the rammer is
 *  seen coming out of the fog (her lights, then her bow). */
export const FOG_SEEN_S = 18;

/** How the fog's run-in names a rammer first: "A coal ship, the Storstad". */
const RAMMER_KIND_WORDS: Partial<Record<ShipId, string>> = {
  storstad: "A coal ship, the Storstad,",
};

/**
 * The Storstad crash's run-in (the Empress's night, spec R14): thick fog
 * on the river, her stopped to wait; the rammer comes out of the fog
 * straight at her side; she can't stop in time. An accident in plain
 * words, never an attack.
 */
function fogRunInCaption(
  ship: Partial<Pick<ShipSpec, "id" | "name">>,
  rammer: NonNullable<ShipSpec["rammer"]>,
  t: number
): string {
  const r = getShip(rammer.kind as ShipId);
  if (t >= -RAM_LATE_S) return `${TheShip(r)} can't stop in time!`;
  const target = {
    id: ship.id ?? "empress",
    name: ship.name ?? "Empress of Ireland",
  };
  if (t < -FOG_SEEN_S)
    return `Thick fog lies on the river in the middle of the night. ${TheShip(target)} has stopped to wait.`;
  const who = RAMMER_KIND_WORDS[r.id] ?? TheShip(r);
  return `${who} comes out of the fog, straight at her ${sideWord(rammer.side)} side!`;
}

/** The Doria's run-in: shown seconds before the blow when the two ships
 *  see each other on radar and turn (her spec's R11). */
export const DORIA_RADAR_S = 20;

/**
 * The Andrea Doria's run-in (her spec's R11): her last night before New
 * York in thick fog at sea; both ships see each other on radar but guess
 * wrong, one turning left and the other right, toward each other; the
 * Stockholm out of the fog at her side. With "They pass the right way"
 * (her R9: `passBy`) both turn right and pass safely. An accident in
 * plain words: nobody attacks, no blame.
 */
function doriaRunInCaption(
  ship: Partial<Pick<ShipSpec, "id" | "name">>,
  rammer: NonNullable<ShipSpec["rammer"]>,
  t: number
): string {
  const r = getShip(rammer.kind as ShipId);
  if (t < -DORIA_RADAR_S)
    return ship.id === "doria"
      ? "It's her last night at sea before New York. Thick fog lies on the sea."
      : `A night at sea near New York. Thick fog lies all around ${theShip({ id: ship.id ?? "doria", name: ship.name ?? "Andrea Doria" })}.`;
  if (rammer.passBy)
    return t >= -RAM_LATE_S
      ? `${TheShip(r)} slides safely past in the fog.`
      : "Both ships see each other on radar. This time they both turn right, so they will pass safely.";
  if (t >= -RAM_LATE_S)
    return `${TheShip(r)} comes out of the fog, straight at her ${sideWord(rammer.side)} side!`;
  return "Both ships see each other on radar, but they guess wrong. One turns left, the other turns right, toward each other!";
}

/** A first hole this soon after the first event counts as the first moment (s). */
const FIRST_HIT_SLACK_S = 1;

/**
 * Shown seconds of a run's first torpedo hit: its earliest hole (0 for a
 * run with none, or a hit at the first event). The Carpathia's What if
 * with only the U-boat's return is hit at 10:50 AM, 95 minutes in.
 */
export function firstHitS(openings: readonly Pick<Opening, "t">[]): number {
  if (openings.length === 0) return 0;
  const first = Math.max(0, Math.min(...openings.map((o) => o.t ?? 0)));
  // A hole within a second of the strike is the strike itself (the rock
  // reaches the Concordia's first hole at 0.75 s): her clock counts from 0.
  return first <= FIRST_HIT_SLACK_S ? 0 : first;
}

/** "1 h 05 min" or "12 min" for whole minutes. */
function hm(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h === 0 ? `${m} min` : `${h} h ${String(m).padStart(2, "0")} min`;
}

/**
 * "2 h 07 min after the iceberg" (or "Just hit the iceberg"). A storm
 * ship counts from her first report: "2 h 10 min into the storm".
 */
export function sinceText(
  secondsAfter: number,
  ship: StoryShip = titanic,
  hits = 1,
  /** Shown seconds of the first hit (`firstHitS`): a later first torpedo
   *  counts down to it ("20 min before the torpedo"), then from it. */
  firstHit = 0
): string {
  const story = storyOf(ship, hits);
  // Adrift, or the car fire: her story clock (days, by her time-lapse)
  // since the fire.
  if (ship.cause === "adrift" || ship.cause === "carfire") {
    const going = ship.cause === "adrift" ? "sailing home" : "at sea";
    const min = Math.max(0, Math.floor(storyClockS(ship, secondsAfter) / 60));
    if (min < 1) return story.justHit;
    const days = Math.floor(min / 1440);
    const rest = hm(min % 1440);
    // Her What if (R11): no fire to count from, only the trip home.
    if (ship.fireNeverStarts)
      return days === 0
        ? `${rest} ${going}`
        : `${days} ${days === 1 ? "day" : "days"} ${rest} ${going}`;
    // The car fire: the day's number, as the captions count them.
    if (ship.cause === "carfire" && days >= 1) {
      const day =
        1 +
        Math.floor(
          ((ship.clockStartS ?? 0) + storyClockS(ship, secondsAfter)) / 86400
        );
      return secondsAfter < FELICITY_TIMES.fireDown
        ? `Day ${day}: still on fire`
        : `Day ${day} since the fire`;
    }
    return days === 0
      ? `${rest} since the fire started`
      : `${days} ${days === 1 ? "day" : "days"} ${rest} since the fire`;
  }
  // Crushed: her story clock (weeks, by her time-lapse) in the ice.
  if (ship.cause === "crushed") {
    // Her What if (R8): out along the lead once it opens.
    if (ship.iceLetsGo && secondsAfter >= ENDURANCE_LEAD_TIMES.lead)
      return secondsAfter >= ENDURANCE_LEAD_TIMES.openWater
        ? "Free of the ice!"
        : "Steaming out of the ice";
    const min = Math.max(0, Math.floor(storyClockS(ship, secondsAfter) / 60));
    if (min < 1) return "Stuck in the ice";
    const days = Math.floor(min / 1440);
    const rest = hm(min % 1440);
    return days === 0
      ? `${rest} in the ice`
      : `${days} ${days === 1 ? "day" : "days"} ${rest} in the ice`;
  }
  // An air raid counts from the planes (7:55 AM), not the first near miss.
  if (ship.cause === "bomb") {
    const min = Math.max(0, Math.floor(secondsAfter / 60));
    return min < 1 ? story.justHit : `${hm(min)} since the planes came`;
  }
  // The wind (the Vasa's): from the first gust, not from t = 0.
  if (ship.cause === "gust") {
    const g = secondsAfter - firstGustT(ship);
    if (g < 0) return story.justBefore;
    const min = Math.floor(g / 60);
    return min < 1 ? story.justHit : `${hm(min)} after ${story.cause}`;
  }
  const s = secondsAfter - firstHit;
  if (s < 0) {
    const left = Math.ceil(-s / 60);
    return firstHit > 0 && left > 1
      ? `${hm(left)} before ${story.cause}`
      : story.justBefore;
  }
  // On her story clock (the Andrea Doria's night runs faster after its
  // first ten minutes).
  const total = Math.max(
    0,
    Math.floor(
      (storyClockS(ship, secondsAfter) - storyClockS(ship, firstHit)) / 60
    )
  );
  if (total < 1) return story.justHit;
  const since =
    ship.cause === "storm"
      ? `into ${story.cause}`
      : ship.cause === "airstrike"
        ? "since the planes came"
        : ship.cause === "fire"
          ? "since the fire started"
          : passesBy(ship)
            ? "since they passed"
            : ship.cause === "leaky"
              ? "in the water"
              : `after ${story.cause}`;
  return `${hm(total)} ${since}`;
}

/** "2 hours 40 minutes" (whole minutes). */
export function durationWords(seconds: number): string {
  const total = Math.max(0, Math.round(seconds / 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hs = h === 1 ? "1 hour" : `${h} hours`;
  const ms = m === 1 ? "1 minute" : `${m} minutes`;
  if (h === 0) return ms;
  if (m === 0) return hs;
  return `${hs} ${ms}`;
}

/**
 * What a caption may know about the run beyond its own event: whether the
 * stern has gone under by then (`sternUnder`) and whether all of her has
 * (`sunk`). The Titanic's words never need it.
 */
export interface CaptionContext {
  sternUnder?: boolean;
  sunk?: boolean;
  /** The run ends with her still afloat (a break can leave her bow up). */
  endsFloated?: boolean;
  /** False when an event of the same kind came before it in the run. */
  first?: boolean;
  /** How many torpedoes hit (torpedo ships; default one). */
  hits?: number;
  /** The run's holes (`PlaybackState.openings`): where and when each
   *  torpedo strikes (the Carpathia's words). */
  openings?: readonly Opening[];
  /** A rocks ship: she ran aground (the run has an `aground` event). */
  aground?: boolean;
  /** A rocks ship: how far she leans at the end of the run (degrees). */
  restListDeg?: number;
  /** A wave ship: the run's wave and whether anything was open to it. */
  wave?: { variant: WaveVariant; smashed: boolean };
  /** A collision ship: her trim at the event (degrees, + bow down). */
  trimDeg?: number;
  /** Her lights went out before this event (the Storstad crash: no
   *  "flicker" after they are out). */
  lightsOut?: boolean;
  /** A collision ship: part of her rests on the sea floor at the event. */
  onFloor?: boolean;
  /** A fire ship: the run's water and whether her sea cocks are open
   *  (`PlaybackState.fireRun`). */
  fire?: { water: "little" | "real" | "lot"; seaCocks: boolean };
  /** Her list at the event (degrees, + to starboard). */
  listDeg?: number;
}

/** The calm caption for an event, without the clock (null: no caption). */
export function captionText(
  event: Pick<CaptionEvent, "kind" | "index"> & Partial<Pick<SimEvent, "t">>,
  ship: ShipSpec = titanic,
  ctx: CaptionContext = {}
): string | null {
  // A ship with no steam (the Vasa or the $1 Yacht in another ship's
  // story) has none to let off and no funnels to fall (the Carpathia's
  // convoy still steams away).
  if (
    noSteam(ship) &&
    (event.kind === "steam-start" ||
      event.kind === "funnel-falls" ||
      (event.kind === "steam-stop" && storyIdFor(ship) !== "carpathia"))
  )
    return null;
  if (ship.cause === "wave")
    return isGiantWave(ship)
      ? giantWaveCaption(event, ship, ctx)
      : waveCaption(event, ship, ctx);
  if (ship.cause === "fire")
    return isHarbourFire(ship)
      ? harbourFireCaption(event, ctx)
      : fireCaption(event, ctx);
  if (ship.cause === "adrift") return adriftCaption(event, ship);
  if (ship.cause === "crushed") return crushedCaption(event, ship);
  if (ship.cause === "gust") return gustCaption(event, ship, ctx);
  // (The kraken's own lines are the fight's: `kraken/words.ts`.)
  if (ship.kraken) return null;
  if (ship.cause === "melt")
    return meltCaption(event, ship, {
      ...ctx,
      dry: ctx.openings?.length === 0,
    });
  if (ship.cause === "snag")
    return snagCaption(event, ship, {
      ...ctx,
      dry: ctx.openings?.length === 0,
    });
  if (ship.cause === "sandbar")
    return barCaption(event, ship, {
      ...ctx,
      dry: ctx.openings?.length === 0,
    });
  if (ship.cause === "bomb") return bombCaption(event, ship, ctx);
  if (ship.cause === "airstrike") return airstrikeCaption(event, ship, ctx);
  if (ship.cause === "carfire") return carFireCaption(event, ship);
  if (ship.cause === "leaky")
    return leakyCaption(
      event.kind,
      event.index,
      ship,
      depthWords(ship.seaDepthM),
      { ...ctx, dry: ctx.openings?.length === 0 }
    );
  // The Storstad crash (the Empress's night, or a ship in it): its own
  // words and moments, whoever strikes whom.
  // The river crash (the American Heritage's afternoon, or a ship in
  // it): its own words in the sun at the wharf.
  if (ship.cause === "collision" && isRiverCrash(ship))
    return riverCaption(event, ship, ctx);
  // The Andrea Doria's night (her spec's R11), or a ship in it: at sea.
  if (isDoriaStory(ship)) return doriaCaption(event, ship, ctx);
  // Ram mode in the Empress's sea (2.0) gets the river's words too, with
  // ram mode's bump (`storstadCaption`'s "collision").
  if (
    ship.cause === "collision" &&
    (isShipRammerStory(ship) || ramSeaOf(ship) === "empress")
  )
    return storstadCaption(event, ship, ctx);
  // A moment is only a wave, fire, air-raid or Storstad-crash ship's: no
  // other ship's story has one.
  if (isMoment(event.kind)) return null;
  const e = event as Pick<SimEvent, "kind" | "index"> &
    Partial<Pick<SimEvent, "t">>;
  const first = e.index === 0 || e.index === undefined;
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} m`;
  // The sea is shallower than she is long: her ends touch the floor while
  // the rest of her is still up.
  const shallow = ship.seaDepthM < ship.lbp;
  if (ship.cause === "storm") return stormCaption(e, ship, ctx);
  if (storyIdFor(ship) === "carpathia") return carpathiaCaption(e, ship, ctx);
  if (ship.cause === "mine") return mineCaption(e, ship, ctx);
  if (ship.cause === "rocks") return rocksCaption(e, ship, ctx);
  if (ship.cause === "collision") return collisionCaption(e, ship, ctx);
  if (ship.cause === "torpedo") {
    const hits = ctx.hits ?? 1;
    switch (e.kind) {
      case "collision":
        return hits > 1
          ? `${countWord(hits)} torpedoes hit the starboard side. Water rushes in.`
          : "A torpedo hits the starboard side, just behind the bridge. Water rushes in.";
      case "explosion":
        return "A second, bigger explosion booms from deep inside the ship.";
      case "steam-start":
        return "Steam and smoke pour out of the funnels.";
      case "steam-stop":
        return "The steam stops.";
      case "rocket":
        // She fired none.
        return null;
      case "boat-lowered":
        return first
          ? "The first lifeboat is lowered. She leans so far that it swings out wide from her side."
          : null;
      case "last-boat":
        return "The last lifeboat pulls clear of the ship.";
      case "forecastle-under":
        return "The front deck goes under the water.";
      case "bridge-under":
        return "The sea reaches the bridge.";
      case "funnel-falls":
        return first ? "The front funnel falls." : null;
      case "lights-flicker":
        // Her lights failed early, then went out: one caption is enough.
        return null;
      case "lights-out":
        return "The power fails. The lights go out.";
      case "breakup":
        return "The ship breaks in two.";
      case "bow-under":
        return "The bow slips under the water.";
      case "stern-under":
        return "The stern goes under. She has sunk.";
      case "bow-lands":
        if (!shallow)
          return `The bow ploughs into the sea floor, ${depth} down.`;
        return ctx.sternUnder
          ? `The bow ploughs into the sea floor, only ${depth} down.`
          : `The bow ploughs into the sea floor, only ${depth} down. Her stern is still up out of the water!`;
      case "stern-lands":
        if (!shallow) return "The stern lands on the sea floor.";
        return ctx.sunk
          ? `She has sunk. She lies on the sea floor, ${depth} down.`
          : `The stern touches the sea floor, only ${depth} down.`;
      case "floating-steady":
        return "The water stops rising. She is staying afloat!";
      case "hatch-fails":
      case "sheltered":
      case "radio":
        // A storm's events: she had no storm.
        return null;
      case "torpedo-hit":
        // A ship with her own hits only (`spec.torpedo`): the Lusitania's
        // torpedoes all land in the collision caption.
        return null;
      default:
        return null;
    }
  }
  switch (e.kind) {
    case "collision":
      return "The iceberg scrapes along her right side. Water starts coming in.";
    case "steam-start":
      return "The engines stop. Steam roars out of the funnels.";
    case "steam-stop":
      return "The steam stops. The night goes quiet.";
    case "rocket":
      return first
        ? "The first distress rocket goes up, calling for help."
        : null;
    case "boat-lowered":
      return first ? "The first lifeboat is lowered." : null;
    case "last-boat":
      return "The last lifeboat leaves the ship.";
    case "forecastle-under":
      return "The front deck goes under the water.";
    case "bridge-under":
      return "The sea reaches the bridge.";
    case "funnel-falls":
      return first ? "The front funnel falls." : null;
    case "lights-flicker":
      return "The lights flicker.";
    case "lights-out":
      return "The lights go out.";
    case "breakup":
      return "The ship breaks in two.";
    case "bow-under":
      return "The bow slips under the water.";
    case "stern-under":
      return "The stern goes under. She has sunk.";
    case "bow-lands":
      return `The bow ploughs into the sea floor, ${depth} down.`;
    case "stern-lands":
      return "The stern lands on the sea floor.";
    case "floating-steady":
      return "The water stops rising. She is staying afloat!";
    case "hatch-fails":
    case "sheltered":
    case "radio":
      // A storm's events: she had no storm.
      return null;
    case "torpedo-hit":
      // No torpedoes on an iceberg night.
      return null;
    default:
      return null;
  }
}

/**
 * A storm ship's captions (the Fitzgerald's): her first report, her
 * radars, her last message, the first hatch cover, the dive, the wreck, or
 * shelter. Calm, no people, no blame, nothing of the song.
 */
function stormCaption(
  e: Pick<SimEvent, "kind" | "index">,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} m`;
  switch (e.kind) {
    case "collision":
      return "Her captain radios the Arthur M. Anderson, the ship behind her: a railing is down, two vents are broken, and she is leaning. The storm is building.";
    case "radio":
      if (e.index === 0)
        return "Both of her radars stop working. The Anderson keeps watch and helps her find the way.";
      if (e.index === 1)
        return "Her captain radios the Anderson: \u201cWe are holding our own.\u201d";
      return null;
    case "hatch-fails":
      // Once: the covers go one after another within seconds.
      return ctx.first === false
        ? null
        : "Huge waves sweep over her deck. A hatch cover gives way, and the lake pours into her hold.";
    case "bow-under":
      return "Her bow dips under a giant wave and does not come back up. She dives.";
    case "lights-out":
      return "Her lights go out.";
    case "bow-lands":
      return ctx.sternUnder
        ? `Her bow strikes the bottom of the lake, only ${depth} down.`
        : `Her bow strikes the bottom of the lake, only ${depth} down, while her stern is still at the surface.`;
    case "breakup":
      return "The ship breaks in two.";
    case "stern-under":
      return "Her stern slips under the waves. She has sunk.";
    case "stern-lands":
      return `Her stern turns over as it sinks, and lands upside down on the bottom, ${depth} down.`;
    case "sheltered":
      return "She reaches the shelter of Whitefish Bay, where the waves are smaller. She made it!";
    // Her lights fail as she dives (one caption is enough), the bow says
    // the forecastle, and the rest never happen in a storm: no rockets,
    // boats lowered or explosions, no steam, a welded funnel that stays,
    // and no steady float while the next big wave can always come; no
    // torpedoes in a storm.
    case "torpedo-hit":
    case "lights-flicker":
    case "forecastle-under":
    case "bridge-under":
    case "explosion":
    case "steam-start":
    case "steam-stop":
    case "rocket":
    case "boat-lowered":
    case "last-boat":
    case "funnel-falls":
    case "floating-steady":
    default:
      return null;
  }
}

const ORDINAL = [
  "",
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
];

/**
 * Where a hit strikes her, in a few words, from the spaces its holes open:
 * "by her boiler room", "into her engine room", "by hold 5".
 */
function hitWhere(ship: ShipSpec, ids: readonly string[]): string {
  const comps = ship.compartments.filter((c) => ids.includes(c.id));
  if (comps.some((c) => c.kind === "boiler")) return "by her boiler room";
  if (comps.some((c) => c.kind === "engine")) return "into her engine room";
  const c = comps[0];
  if (!c) return "";
  if (c.kind === "peak") return "right at her bow";
  if (c.kind === "stern") return "right at her stern";
  const n = /(\d+)/.exec(c.label)?.[1];
  return n ? `by hold ${n}` : `by her ${c.label.toLowerCase()}`;
}

/**
 * The Carpathia's captions (17 July 1918): torpedoes into her port side,
 * rockets to call the patrol ships, her boats away and her convoy gone, a
 * long wait while she settles slowly, the U-boat's return at 10:50 AM and
 * her end, bow first, upright on the floor. No people, no wireless (R14:
 * the hit wrecked it). A What if whose first torpedo comes late (the
 * U-boat's return alone) has no hit at 9:15 AM, and her historical events
 * before that hit go uncaptioned: nothing has happened to her yet.
 */
function carpathiaCaption(
  e: Pick<SimEvent, "kind" | "index"> & Partial<Pick<SimEvent, "t">>,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const first = e.index === 0 || e.index === undefined;
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} m`;
  const side = ship.torpedo?.side ?? "port";
  const openings = ctx.openings;
  // No hole at the first event: her first torpedo comes later.
  const lateHit = openings !== undefined && firstHitS(openings) > 0;
  const before = lateHit && (e.t ?? 0) < firstHitS(openings);
  const sailed = goesWord(ship) === "sailed";
  const at = (t: number) =>
    (openings ?? [])
      .filter((o) => (o.t ?? 0) === t)
      .map((o) => o.compartmentId);
  const where = (t: number) => {
    const w = hitWhere(ship, at(t));
    return w ? `, ${w}` : "";
  };
  switch (e.kind) {
    case "collision":
      return lateHit
        ? `A calm summer morning at sea. She ${goesNow(ship)} along with her convoy.`
        : `A torpedo hits her ${side} side${where(0)}. Water rushes in.`;
    case "torpedo-hit": {
      const n = e.index ?? 2;
      const fin = ship.torpedo?.finisher;
      const finisher =
        fin !== undefined && e.t !== undefined && Math.abs(e.t - fin.t) < 1;
      const w = e.t !== undefined ? where(e.t) : "";
      if (n <= 1)
        // The only hit of the run (the U-boat's return alone): index 1.
        return `A torpedo hits her ${side} side${w}. Water rushes in.`;
      if (finisher)
        return `The U-boat comes back. Its last torpedo hits her ${side} side${w}.`;
      return `A ${ORDINAL[n] ?? "another"} torpedo hits her ${side} side${w}.`;
    }
    case "steam-start":
      // A sailing ship (the Vasa in her story) has no steam to let off.
      return before || sailed ? null : "Steam roars out of her funnel.";
    case "steam-stop":
      return before
        ? null
        : sailed
          ? "Her convoy steams away fast, as ships in a convoy must."
          : "The steam stops. Her convoy steams away fast, as ships in a convoy must.";
    case "rocket":
      return first && !before
        ? "A rocket goes up, calling the patrol ships for help."
        : null;
    case "boat-lowered":
      return first && !before ? "The first lifeboat is lowered." : null;
    case "last-boat":
      // The long quiet middle: tell a player at ×1 what is happening.
      return before
        ? null
        : "The last lifeboat pulls clear. Her boats wait nearby while she settles slowly, down at the front.";
    case "explosion":
      // Her torpedoes' own captions say it.
      return null;
    case "forecastle-under":
      return "Her front deck goes under the water.";
    case "bridge-under":
      return "The sea reaches the bridge.";
    case "funnel-falls":
      return first ? "Her tall funnel falls." : null;
    case "lights-flicker":
      // Her lights went out with the engine room: one caption is enough.
      return null;
    case "lights-out":
      return goesWord(ship) === "sailed"
        ? "Her lanterns go out."
        : "Her engines stop, and the lights go out.";
    case "breakup":
      return "The ship breaks in two.";
    case "bow-under":
      return "Her bow slips under the water. She is going down bow first.";
    case "stern-under":
      return "Her stern goes under. She has sunk.";
    case "bow-lands":
      return ctx.sternUnder
        ? `Her bow ploughs into the sea floor, only ${depth} down.`
        : `Her bow ploughs into the sea floor, only ${depth} down. Her stern is still up out of the water!`;
    case "stern-lands":
      return ctx.sunk
        ? `She has sunk. She rests upright on the sea floor, ${depth} down.`
        : `Her stern touches the sea floor, only ${depth} down.`;
    case "floating-steady":
      return "The water stops rising. She is staying afloat!";
    case "hatch-fails":
    case "sheltered":
    case "radio":
      // A storm's events, and her wireless was wrecked (R14).
      return null;
    default:
      return null;
  }
}

/**
 * A mine ship's captions (the Britannic's morning): the mine, the boats
 * from her davits, the sea creeping up her front, the whistle at 9:00, the
 * roll onto her side, the floor. Calm, no people, no blame, and nothing of
 * the boats drawn into her propellers (R15: the parent line only).
 */
function mineCaption(
  e: Pick<SimEvent, "kind" | "index">,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} m`;
  const shallow = ship.seaDepthM < ship.lbp;
  // The first of its kind in the run (the track's order: her boats are
  // lowered aft first, not by number).
  const first = ctx.first ?? (e.index === 0 || e.index === undefined);
  const hits = ctx.hits ?? 1;
  switch (e.kind) {
    case "collision":
      return hits > 1
        ? `${countWord(hits)} mines explode against her starboard side. Water rushes in.`
        : "A mine explodes against her starboard side, near the front. Water rushes in.";
    case "boat-lowered":
      return first
        ? "The first lifeboat is lowered from her giant crane-like davits."
        : null;
    case "last-boat":
      return "The last lifeboat pulls clear of the ship.";
    case "forecastle-under":
      return "The front deck goes under the water.";
    case "bridge-under":
      return "The sea reaches the bridge.";
    case "radio":
      // Her whistle at 9:00 AM (the ship's signal, index 0).
      // A sailing ship (the Vasa in her story) has no engines or whistle.
      return e.index === 0
        ? goesWord(ship) === "sailed"
          ? "Her crew take in her sails and ring her bell."
          : "Her engines stop. Two long blasts on her whistle."
        : null;
    case "funnel-falls":
      return first ? "She leans over, and her funnels begin to fall." : null;
    case "lights-out":
      return "The power fails. The lights go out.";
    case "breakup":
      return "The ship breaks in two.";
    case "stern-under":
      return "The stern goes under. She has sunk.";
    case "bow-lands":
      if (!shallow) return `The bow ploughs into the sea floor, ${depth} down.`;
      return ctx.sternUnder
        ? `The bow ploughs into the sea floor, only ${depth} down.`
        : `The bow ploughs into the sea floor, only ${depth} down. Her stern is still up out of the water!`;
    case "stern-lands":
      if (!shallow) return "The stern lands on the sea floor.";
      return ctx.sunk
        ? `She has sunk. She lies on the sea floor, ${depth} down.`
        : `The stern touches the sea floor, only ${depth} down.`;
    case "floating-steady":
      return "The water stops rising. She is staying afloat!";
    case "sheltered":
      return "She reaches the shore of Kea. She made it!";
    // The mine is her collision (the scripted blast at the same moment is
    // for the sound and the scene); she had no rockets, no steam venting
    // and no hatch covers; her lights flicker just before they go out (one
    // caption is enough); her front deck and bridge going under say the bow.
    case "explosion":
    case "steam-start":
    case "steam-stop":
    case "rocket":
    case "lights-flicker":
    case "bow-under":
    case "hatch-fails":
    default:
      return null;
  }
}

/**
 * A rocks ship's captions (the Costa Concordia's night): the scrape, the
 * blackout and her emergency lights, the drift back, the boats, the touch
 * on the rocks by the harbour and her rest. Calm: no people, no blame, no
 * deaths, nothing of who steered her.
 */
function rocksCaption(
  e: Pick<SimEvent, "kind" | "index">,
  ship: Partial<Pick<ShipSpec, "id" | "funnels">>,
  ctx: CaptionContext
): string | null {
  const first = ctx.first ?? (e.index === 0 || e.index === undefined);
  switch (e.kind) {
    case "collision":
      return "She scrapes rocks! A long tear opens in her left side.";
    case "lights-out":
      // A sailing ship (the Vasa in her story) has no engines to stop.
      return goesWord(ship) === "sailed"
        ? "Her lanterns go out, and the wind pushes her back toward the island."
        : "Her lights go out. Her engines and rudder stop. Small emergency lights come on, and the wind pushes her back toward the island.";
    case "boat-lowered":
      return first
        ? "The first lifeboat is lowered. She is leaning to the right, to starboard."
        : null;
    case "last-boat":
      return "The last lifeboat pulls clear of the ship.";
    case "aground":
      return "Her stern touches the rocks by the harbour. She is aground.";
    case "floating-steady":
      if (!ctx.aground) return "The water stops rising. She is staying afloat!";
      return (ctx.restListDeg ?? 90) >= 45
        ? "She lies on her side on the rocks, half out of the water, right by the harbour."
        : "She rests on the rocks, leaning over, right by the harbour.";
    // Blown out to sea (What if): no rocks to hold her.
    case "stern-lands":
      // On the rocks it is the touch above.
      return ctx.aground ? null : "Her stern touches the sea floor.";
    case "bow-under":
      return "Her bow goes under the water.";
    case "stern-under":
      return "The stern goes under. She has sunk.";
    case "bow-lands":
      return "Her bow lands on the sea floor.";
    // She had no rockets, steam, falling funnel or breakup, and her lights
    // go out once (no flicker); the scrape is her collision.
    case "explosion":
    case "steam-start":
    case "steam-stop":
    case "rocket":
    case "lights-flicker":
    case "forecastle-under":
    case "bridge-under":
    case "funnel-falls":
    case "breakup":
    case "hatch-fails":
    case "sheltered":
    case "radio":
    case "torpedo-hit":
    default:
      return null;
  }
}

/** Her trim this many degrees or more counts as settled at one end. */
const SETTLED_TRIM_DEG = 0.1;

/**
 * A collision ship's captions (the Olympic's Hawke crash, R8): the navy
 * ship's bump at her back end, water in two rooms, her settling, her
 * anchoring off Cowes. An accident in plain words: nobody attacks, nobody
 * is hurt. A What if that sinks her gets the plain sinking captions.
 */
function collisionCaption(
  e: Pick<SimEvent, "kind" | "index">,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const first = ctx.first ?? (e.index === 0 || e.index === undefined);
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} m`;
  const shallow = ship.seaDepthM < ship.lbp;
  switch (e.kind) {
    case "collision": {
      if (isRamSpec(ship)) return ramBumpCaption(ship, ctx);
      const holes = ctx.openings ?? ship.realNight;
      const rooms = [...new Set(holes.map((o) => o.compartmentId))];
      const x = rammerHitXFor(ship, rooms);
      const where =
        x < -ship.lbp / 6
          ? "her back end"
          : x > ship.lbp / 6
            ? "her front end"
            : "her side";
      const bump = `The navy ship HMS Hawke turns the wrong way and bumps hard into ${where}.`;
      if (rooms.length === 0) return `${bump} Her side holds.`;
      const n = countWord(rooms.length).toLowerCase();
      return `${bump} Water comes into ${n} ${rooms.length === 1 ? "room" : "rooms"} there.`;
    }
    case "floating-steady": {
      // A What if in 20 m of sea: her end on the floor, the rest still up.
      if (ctx.onFloor)
        return "The water stops rising. She rests on the sea floor, still partly above the water.";
      const trim = ctx.trimDeg ?? 0;
      if (trim <= -SETTLED_TRIM_DEG)
        return "The water stops rising. She has settled a little at the stern, and her walls are holding.";
      if (trim >= SETTLED_TRIM_DEG)
        return "The water stops rising. She has settled a little at the front, and her walls are holding.";
      return "The water stops rising. Her walls are holding, and she is staying afloat!";
    }
    case "sheltered":
      if (ctx.onFloor)
        return "She stays where she is, resting on the sea floor off Cowes, still partly above the water.";
      return `She drops her anchor in ${ship.shelter?.name ?? "Cowes Roads"}, off the town of Cowes. She is safe!`;
    // A What if that sinks her.
    case "lights-flicker":
      return "The lights flicker.";
    case "lights-out":
      return "The lights go out.";
    case "forecastle-under":
      return "The front deck goes under the water.";
    case "bridge-under":
      return "The sea reaches the bridge.";
    case "funnel-falls":
      return first ? "The front funnel falls." : null;
    case "breakup":
      return "The ship breaks in two.";
    case "bow-under":
      return "The bow slips under the water.";
    case "stern-under":
      return ctx.endsFloated
        ? "Her stern goes under."
        : "The stern goes under. She has sunk.";
    case "bow-lands":
      if (!shallow) return `The bow ploughs into the sea floor, ${depth} down.`;
      return ctx.sternUnder
        ? `The bow ploughs into the sea floor, only ${depth} down.`
        : `The bow ploughs into the sea floor, only ${depth} down. Her stern is still up out of the water!`;
    case "stern-lands":
      if (!shallow) return "The stern lands on the sea floor.";
      return ctx.sunk
        ? `She has sunk. She lies on the sea floor, ${depth} down.`
        : `The stern touches the sea floor, only ${depth} down.`;
    // Nothing scripted in her story (R9: nobody left her): no rockets,
    // boats, steam or blasts; no storm, torpedoes or rocks.
    case "explosion":
    case "steam-start":
    case "steam-stop":
    case "rocket":
    case "boat-lowered":
    case "last-boat":
    case "hatch-fails":
    case "radio":
    case "torpedo-hit":
    case "aground":
    case "capsized":
    default:
      return null;
  }
}

/**
 * How many of her main rooms (a side bunker counted with the room it runs
 * beside) a run's holes open: the Storstad's gash is "two big rooms".
 */
function mainRoomsOpened(
  ship: Pick<ShipSpec, "compartments">,
  holes: readonly Pick<Opening, "compartmentId">[]
): number {
  const rooms = new Set<string>();
  for (const o of holes) {
    const c = ship.compartments.find((k) => k.id === o.compartmentId);
    if (!c) continue;
    if (!c.span || c.span.side === "centre") {
      rooms.add(c.id);
      continue;
    }
    const mid = (c.fromX + c.toX) / 2;
    const main = ship.compartments.find(
      (k) =>
        (!k.span || k.span.side === "centre") && k.fromX <= mid && mid < k.toX
    );
    rooms.add(main ? main.id : c.id);
  }
  return rooms.size;
}

/** Is ship-frame x between her first and last funnels (the Empress's
 *  "between the funnels")? */
function betweenFunnels(ship: Pick<ShipSpec, "funnels">, x: number): boolean {
  const xs = ship.funnels.filter((f) => !f.dummy).map((f) => f.x);
  if (xs.length < 2) return false;
  return x < Math.max(...xs) && x > Math.min(...xs);
}

/**
 * The Storstad crash's captions (the Empress's night, spec R14, or a ship
 * in it, or the Storstad struck by the Empress): the bump out of the fog,
 * water pouring into two big rooms, the rammer backing away, her lean to
 * one side, her lights, her rolling onto her side and going under, and her
 * rest on the river bed. An accident in plain words: nobody attacks, and
 * nothing of people.
 */
function storstadCaption(
  e: Pick<CaptionEvent, "kind"> & { index?: number },
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const first = ctx.first ?? (e.index === 0 || e.index === undefined);
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} m`;
  const shallow = ship.seaDepthM < ship.lbp;
  const R = RammerName(ship);
  const lean = (ctx.listDeg ?? 1) >= 0 ? "right" : "left";
  switch (e.kind) {
    case "collision": {
      // Ram mode in her sea (2.0): ram mode's bump and water words.
      if (isRamSpec(ship)) return ramBumpCaption(ship, ctx);
      const rammer = ship.rammer!;
      const holes = ctx.openings ?? ship.realNight;
      const where = betweenFunnels(ship, rammer.hitX)
        ? `${sideWord(rammer.side)} side, between her funnels`
        : `${sideWord(rammer.side)} side`;
      const bump = `Bump! ${R}'s bow crashes into her ${where}.`;
      if (holes.length === 0) return `${bump} Her side holds.`;
      const n = mainRoomsOpened(ship, holes);
      const rooms = `${countWord(n).toLowerCase()} big ${n === 1 ? "room" : "rooms"}`;
      return rammer.staysIn
        ? `${bump} Her bow stays in the hole, like a plug, but water still squeezes into ${rooms}.`
        : `${bump} Water pours into ${rooms}.`;
    }
    case "backs-out":
      return `${R} backs away into the fog. Now the water rushes in through the big hole.`;
    case "leaning":
      return `She leans over to her ${lean} side.`;
    case "on-her-side":
      return `She rolls over onto her ${lean} side.`;
    case "lights-flicker":
      return ctx.lightsOut ? null : "The lights flicker.";
    case "lights-out":
      return "The lights go out.";
    case "forecastle-under":
      return "The front deck goes under the water.";
    case "bridge-under":
      return "The river reaches the bridge.";
    case "funnel-falls":
      return first ? "A funnel falls into the river." : null;
    case "breakup":
      return "The ship breaks in two.";
    case "bow-under":
      return "The bow slips under the water.";
    case "stern-under":
      return ctx.endsFloated
        ? "Her stern goes under."
        : "The stern slips under. She has sunk.";
    case "bow-lands":
      if (!shallow)
        return `The bow touches the bottom of the river, ${depth} down.`;
      return ctx.sternUnder
        ? `The bow touches the bottom of the river, only ${depth} down.`
        : `The bow touches the bottom of the river, only ${depth} down. Her stern is still above the water!`;
    case "stern-lands":
      if (!ctx.sunk) return `The stern touches the bottom, only ${depth} down.`;
      return (ctx.restListDeg ?? 0) >= 45
        ? `She lies on her side on the river bed, ${depth} down.`
        : `She lies on the river bed, ${depth} down.`;
    case "floating-steady":
      if (ctx.onFloor)
        return "The water stops rising. She rests on the river bed, still partly above the water.";
      return "The water stops rising. Her walls are holding, and she is staying afloat!";
    case "capsized":
      return "She turns upside down.";
    // Nothing scripted in her story: no rockets, steam or blasts; no
    // storm, torpedoes or rocks.
    default:
      return null;
  }
}

/**
 * The Andrea Doria's captions (her spec's R11, or a ship in her story):
 * the Stockholm's strong ice bow into her side, the sea pouring into her
 * empty fuel tanks on that side and her lean, the boats on her high side
 * that can't come down and the low side's that go down, the ships racing
 * to help, the Île de France lighting up the night, everyone taken off,
 * the Île de France steaming away at dawn, the planes in the morning, and
 * her rolling over and sinking. Plain and exciting: no blame, no numbers
 * of people lost.
 */
function doriaCaption(
  e: Pick<CaptionEvent, "kind"> & { index?: number },
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const own = ship.id === "doria";
  const full = hasFullTanks(ship);
  const depth = `${ship.seaDepthM.toLocaleString("en-US")}\u00a0m`;
  const R = RammerName(ship);
  const lean = (ctx.listDeg ?? 1) >= 0 ? "right" : "left";
  switch (e.kind) {
    case "collision": {
      if (passesBy(ship))
        return `${R} passes safely, left side to left side. Nothing touches her!`;
      const rammer = ship.rammer!;
      // Her bow was built strong to push through ice (the Stockholm's).
      const bow = rammer.kind === "stockholm" ? "strong ice bow" : "bow";
      const bump = `Bump! ${R}'s ${bow} crashes into her ${sideWord(rammer.side)} side.`;
      const holes = ctx.openings ?? ship.realNight;
      if (holes.length === 0) return `${bump} Her side holds.`;
      const tanks = holes.some((o) => o.compartmentId === "deep-stbd");
      if (own && tanks && !full)
        return `${bump} Sea water pours into her empty fuel tanks!`;
      const n = Math.max(1, mainRoomsOpened(ship, holes));
      const rooms = `${countWord(n).toLowerCase()} big ${n === 1 ? "room" : "rooms"}`;
      return rammer.staysIn
        ? `${bump} Her bow stays in the hole, like a plug, but water still squeezes into ${rooms}.`
        : `${bump} Sea water pours into ${rooms}.`;
    }
    case "backs-out":
      return `${R} backs away into the fog. Now the sea rushes in through the big hole.`;
    case "leaning":
      return own && !full
        ? `Her empty fuel tanks on the ${lean} fill up with sea water, but the ones on the other side stay empty. She leans over to the ${lean}!`
        : `She leans over to her ${lean} side.`;
    case "boat-lowered":
      if (ctx.first === false) return null;
      return own && !full
        ? "She leans so far that the lifeboats on her high side can't come down. The boats on her low side go down to the water, one by one."
        : "The crew lower the first lifeboat.";
    case "last-boat":
      return own
        ? "All eight boats on her low side are down in the water."
        : "All her lifeboats are in the water.";
    case "doria-sos":
      return "She calls for help on her radio: SOS! Ships near and far turn around and race to help her.";
    case "doria-help":
      return "The first rescue ships come out of the fog and send their boats to her.";
    case "doria-ile":
      return "The big French liner Île de France arrives and turns on all her lights. Now everyone can see!";
    case "doria-all-off":
      return "The last people climb down into the boats. Nobody is left on board.";
    case "doria-ile-leaves":
      return "The sun is up. The Île de France steams away for New York, full of the people she rescued.";
    case "doria-planes":
      return "Planes fly over her, taking photos for the newspapers.";
    case "on-her-side":
      return `She rolls over onto her ${lean} side.`;
    // Her lights in the morning daylight: only their going out is said.
    case "lights-out":
      return "Her last lights go out.";
    case "forecastle-under":
      return "Her front deck goes under the water.";
    case "bridge-under":
      return "The sea reaches her bridge.";
    case "funnel-falls":
      return ctx.first === false ? null : "Her big funnel dips into the sea.";
    case "breakup":
      return "The ship breaks in two.";
    case "bow-under":
      return "Her bow slips under the water.";
    case "stern-under":
      return ctx.endsFloated
        ? "Her stern goes under."
        : "Her stern slips under. She is gone.";
    case "bow-lands":
      return ctx.sternUnder
        ? `Her bow touches the sea floor, ${depth} down.`
        : `Her bow touches the sea floor, only ${depth} down. Her stern is still above the water!`;
    case "stern-lands":
      if (!ctx.sunk) return `Her stern touches the sea floor, ${depth} down.`;
      return (ctx.restListDeg ?? 0) >= 45
        ? `She lies on her side on the sea floor, ${depth} down.`
        : `She lies on the sea floor, ${depth} down.`;
    case "floating-steady":
      if (passesBy(ship))
        return "She sails on through the night toward New York.";
      if (ctx.onFloor)
        return "The water stops rising. She rests on the sea floor, still partly above the water.";
      return full
        ? "The water stops rising. With her tanks full, she leans only a little, and she is staying afloat!"
        : "The water stops rising. Her walls are holding, and she is staying afloat!";
    case "capsized":
      return "She turns upside down.";
    default:
      return null;
  }
}

/**
 * Which way she leans in the river crash: "toward the river" or "toward
 * the wharf" for a ship moored at it, else "to her left/right side".
 */
function riverLeanWords(
  ship: Partial<Pick<ShipSpec, "moored">>,
  listDeg: number
): string {
  const side = listDeg >= 0 ? "starboard" : "port";
  const wharf = wharfSideOf(ship);
  if (wharf === null) return `to her ${sideWord(side)} side`;
  return side === wharf ? "toward the wharf" : "toward the river";
}

/**
 * The river crash's captions (the American Heritage's afternoon, spec
 * R13, or a ship in it, or the Atlantic Asphalt struck by the riverboat):
 * the bump into her side, the rammer pushing again before she drifts
 * away, the river coming in and her lean toward the river, her lying down
 * on her side at the wharf. With the rammer's steering working (R9) she
 * steams safely past instead. An accident in plain words: nobody attacks,
 * and nothing of anyone hurt.
 */
function riverCaption(
  e: Pick<CaptionEvent, "kind"> & { index?: number },
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const depth = `${ship.seaDepthM.toLocaleString("en-US")}\u00a0m`;
  const R = RammerName(ship);
  const lean = riverLeanWords(ship, ctx.listDeg ?? 0);
  const onSide = leanFromUpright(ctx.listDeg ?? 0) >= STORSTAD_SIDE_DEG;
  switch (e.kind) {
    case "collision": {
      if (passesBy(ship))
        return `${R} steams safely past. Nothing touches her.`;
      const rammer = ship.rammer!;
      const holes = ctx.openings ?? ship.realNight;
      const bump = `Bump! ${R}'s bow crashes into her ${sideWord(rammer.side)} side.`;
      if (holes.length === 0) return `${bump} Her side holds.`;
      const n = Math.max(1, mainRoomsOpened(ship, holes));
      const rooms = `${countWord(n).toLowerCase()} big ${n === 1 ? "room" : "rooms"}`;
      return rammer.staysIn
        ? `${bump} Her bow stays pressed in, like a plug, but river water still squeezes into ${rooms}.`
        : `${bump} River water starts to come into ${rooms}.`;
    }
    case "backs-out":
      return `${R} pushes into her again, then slowly drifts away. Now the river rushes in through the big hole.`;
    case "leaning":
      return `Water comes in, and she leans over ${lean}.`;
    case "on-her-side":
      return wharfSideOf(ship) === null
        ? `She lies down on her side.`
        : `She lies down on her side at the wharf.`;
    case "lights-flicker":
      return ctx.lightsOut ? null : "The lights flicker.";
    case "lights-out":
      return "The lights go out inside her.";
    case "bow-lands":
      return `Her bow touches the river bed, only ${depth} down.`;
    case "stern-lands":
      return `Her stern touches the river bed, only ${depth} down.`;
    case "bow-under":
      return "The bow slips under the water.";
    case "stern-under":
      return ctx.endsFloated
        ? "Her stern goes under."
        : "The stern slips under. She has sunk.";
    case "breakup":
      return "The ship breaks in two.";
    case "floating-steady":
      if (passesBy(ship))
        return ctx.onFloor
          ? "She stays at the wharf, safe and dry, resting on the shallow river bed."
          : "She stays tied up at the wharf, safe and dry.";
      if (ctx.onFloor)
        return onSide
          ? "The water stops rising. She lies on her side at the wharf, with part of her still above the water."
          : "The water stops rising. She rests on the river bed, still partly above the water.";
      return "The water stops rising. Her walls are holding, and she is staying afloat!";
    case "capsized":
      return "She turns upside down.";
    // Nothing scripted in her story: no rockets, steam, blasts or boats.
    default:
      return null;
  }
}

/** Her lean when she is said to lean over (the Storstad crash, degrees). */
const STORSTAD_LEAN_DEG = 8;
/** Past this lean she is said to roll onto her side (degrees). */
const STORSTAD_SIDE_DEG = 45;

/**
 * The Storstad crash's moments (empty for any other story): the rammer
 * backing out of the hole (`rammer.holdS` after the blow, unless she stays
 * in, and only when there is a hole), her lean past `STORSTAD_LEAN_DEG`,
 * and her roll past `STORSTAD_SIDE_DEG` onto her side. The first frame at
 * or past each.
 */
export function collisionMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "cause"> &
    Partial<Pick<ShipSpec, "id" | "story" | "rammer">>,
  /** The run's holes: no hole, nothing to back out of. */
  openings: readonly Pick<Opening, "compartmentId">[] = []
): WaveMoment[] {
  if (!track || ship.cause !== "collision" || track.frames.length === 0)
    return [];
  if (!isShipRammerStory(ship)) return [];
  const frames = track.frames;
  const out: WaveMoment[] = [];
  const hold = ship.rammer?.holdS ?? 0;
  if (hold > 0 && !ship.rammer?.staysIn && openings.length > 0) {
    const f = frames.find((x) => x.t >= hold);
    if (f) out.push({ kind: "backs-out", t: f.t, realT: f.realT });
  }
  const leans = frames.find(
    (f) => leanFromUpright(f.listDeg) >= STORSTAD_LEAN_DEG
  );
  if (leans) out.push({ kind: "leaning", t: leans.t, realT: leans.realT });
  const side = frames.find(
    (f) => leanFromUpright(f.listDeg) >= STORSTAD_SIDE_DEG
  );
  if (side) out.push({ kind: "on-her-side", t: side.t, realT: side.realT });
  return out.sort((a, b) => a.t - b.t);
}

/**
 * Ram mode's blow (R18): the bump, then the water words from what really
 * floods: rooms holed under her waterline, a hole all above it, or a dent.
 */
function ramBumpCaption(ship: ShipSpec, ctx: CaptionContext): string {
  const r = getShip(ship.rammer!.kind as ShipId);
  const bump = `Bump! ${TheShip(r)}'s bow hits her.`;
  const holes = ctx.openings ?? ship.realNight;
  // The $1 Yacht, so light and so thin (`ramHull`, `smallCraft`).
  if (ship.ramHull)
    return yachtBonked(
      TheShip(r),
      holes.length === 0 ? null : wetRooms(ship, holes)
    );
  if (r.smallCraft && holes.length === 0) return yachtBonks(TheShip(ship));
  if (holes.length === 0) return `${bump} It only dents her side.`;
  const wet = wetRooms(ship, holes);
  if (wet === 0)
    return `${bump} The hole is high up, above the water, so no water comes in.`;
  return `${bump} Water comes into ${countWord(wet).toLowerCase()} ${wet === 1 ? "room" : "rooms"}.`;
}

/** How many rooms a run's holes open under her waterline. */
function wetRooms(
  ship: Pick<ShipSpec, "draught">,
  holes: readonly Pick<Opening, "compartmentId" | "zLow">[]
): number {
  const rooms = new Set<string>();
  for (const o of holes) if (o.zLow < ship.draught) rooms.add(o.compartmentId);
  return rooms.size;
}

/**
 * The moments of a wave ship's night that the sim has no event for, found
 * in her frames: her roll passing 30° and 90° (when she goes on to
 * capsize), the air starting to leak out while she floats keel up, and the
 * ballroom filling.
 */
export const WAVE_MOMENT_KINDS = [
  "rolling",
  "on-her-side",
  "keel-up-flooding",
  "ballroom-full",
] as const;
/**
 * The moments of a fire ship's afternoon and night (the fire at Pier 88,
 * R12), found in her frames: the fire spreading, the hoses, the water
 * pooling up high, her lean, the fire out, and the river coming in.
 */
export const FIRE_MOMENT_KINDS = [
  "fire-spreads",
  "hoses-on",
  "water-pools",
  "leaning",
  "fire-out",
  "river-in",
] as const;
export type FireMomentKind = (typeof FIRE_MOMENT_KINDS)[number];
/**
 * The moments of the Queen Mary's giant wave (her R6), found in her
 * frames: her lean at its furthest, her roll back upright after a big
 * lean, and the gale blowing on once she is upright and dry. Every ship
 * in her wave has them (the sim's numbers, never a rule).
 */
export const GIANT_WAVE_MOMENT_KINDS = [
  "leans-most",
  "rolls-back",
  "steams-on",
] as const;
export type GiantWaveMomentKind = (typeof GIANT_WAVE_MOMENT_KINDS)[number];
/**
 * The moments of an air raid (the Arizona's morning, spec R9, R11), from
 * her data and frames: each formation of planes after the first, each near
 * miss, the fires after the blast, and (her own story only, once she rests
 * on the bottom) today's memorial.
 */
/**
 * The moments of the Storstad crash (the Empress's night, spec R14), from
 * her frames: the rammer backing out of the hole, her lean, and her roll
 * onto her side ("leaning" and "on-her-side" are the fire's and the
 * wave's kinds too: the words are each story's own).
 */
export const COLLISION_MOMENT_KINDS = [
  "backs-out",
  "leaning",
  "on-her-side",
] as const;
export type CollisionMomentKind = (typeof COLLISION_MOMENT_KINDS)[number];
export const BOMB_MOMENT_KINDS = [
  "planes-pass",
  "near-miss",
  "fires-burn",
  "memorial",
] as const;
export type BombMomentKind = (typeof BOMB_MOMENT_KINDS)[number];
/**
 * The moments of her days adrift (the Carnival Triumph's story, spec R7,
 * R8), at fixed times of her story clock (`TRIUMPH_TIMES`): the sprinklers,
 * the flames out, the toilets, the poop deck, the stink, Tent City, onion
 * sandwiches, the flies, the tugs, the current and Mobile, the tow, the
 * line snapping and the new tug, the lights of Mobile, and docking.
 */
export const ADRIFT_MOMENT_KINDS = [
  "sprinklers",
  "flames-out",
  "toilets",
  "poop-deck",
  "stink",
  "tents",
  "onions",
  "flies",
  "tugs-arrive",
  "to-mobile",
  "tow-starts",
  "line-snaps",
  "new-tug",
  "mobile-lights",
  "docked",
] as const;
/**
 * The moments of her What if "The fire never starts" (R11), at fixed
 * times of its calm clock (`TRIUMPH_CALM_TIMES`): her lights staying on,
 * the sunrise, the pools and the slide, the toilets all working, a quiet
 * night at sea, Galveston's lights ahead, and docking on time.
 */
export const CALM_MOMENT_KINDS = [
  "calm-lights",
  "calm-sunrise",
  "calm-pools",
  "calm-flush",
  "calm-night",
  "galveston-lights",
  "calm-docked",
] as const;
export type AdriftMomentKind =
  (typeof ADRIFT_MOMENT_KINDS)[number] | (typeof CALM_MOMENT_KINDS)[number];
/**
 * The moments of her month in the ice (the Endurance's story, spec R6),
 * at fixed times of her story clock (`ENDURANCE_TIMES`): the floes tipping
 * her over and letting her go, the squeeze and the leak, the pumps and
 * the coffer-dam, her planks opening, the penguins, her rudder torn off,
 * everyone onto the ice, the tents up, her stern light, her masts falling,
 * Ocean Camp, her bow buried, and the floe opening round her.
 */
export const CRUSHED_MOMENT_KINDS = [
  "ice-heel",
  "ice-upright",
  "ice-squeeze",
  "ice-pumps",
  "ice-leak-held",
  "ice-planks",
  "ice-penguins",
  "ice-rudder",
  "ice-everyone-off",
  "ice-tents",
  "ice-stern-light",
  "ice-masts",
  "ice-ocean-camp",
  "ice-buried",
  "ice-floe-opens",
] as const;
/**
 * The moments of her What if "The ice lets go" (R8), at fixed times of
 * its clock (`ENDURANCE_LEAD_TIMES`): steam up, the lead opening, full
 * ahead, and open water.
 */
export const LEAD_MOMENT_KINDS = [
  "lead-steam",
  "lead-opens",
  "lead-sails",
  "lead-open-water",
] as const;
export type CrushedMomentKind =
  (typeof CRUSHED_MOMENT_KINDS)[number] | (typeof LEAD_MOMENT_KINDS)[number];
/**
 * The moments of the Andrea Doria's night (her spec's R11), at fixed
 * times of her story clock (`DORIA_TIMES`): her SOS and the ships racing
 * to help, the first rescue ships, the Île de France lit up, the last
 * people off, the Île de France steaming away at dawn, and the planes.
 */
export const DORIA_MOMENT_KINDS = [
  "doria-sos",
  "doria-help",
  "doria-ile",
  "doria-all-off",
  "doria-ile-leaves",
  "doria-planes",
] as const;
export type DoriaMomentKind = (typeof DORIA_MOMENT_KINDS)[number];
/**
 * The moments of the wind's afternoon (the Vasa's, her R6), from the
 * run's gusts (`SimTrack.gusts`) and frames: each gust coming, her lean at
 * its furthest in a gust and her coming back up (the sim's numbers, never
 * a rule), the sea first coming in through her gunports, her going over
 * onto her side, and her mast tops still out of the water once she rests
 * on the harbour floor.
 */
export const GUST_MOMENT_KINDS = [
  "gust",
  "gust-leans",
  "gust-back",
  "sea-in",
  "goes-over",
  "mast-tops",
] as const;
export type GustMomentKind = (typeof GUST_MOMENT_KINDS)[number];
/**
 * The moments of the airstrike's day (the Lexington's, or a ship in it;
 * her R3–R5), from her story's times (`LEXINGTON_TIMES`) and the run's
 * frames and holes: the second torpedo (only when the run has the
 * torpedoes), the near miss and the two bombs (every run's: her bombs
 * opened no plating [WDR], so the sim has no events for them), her lean
 * after the hits and her coming back level (the sim's numbers), the
 * planes gone, and the fire spreading after the first blast.
 */
export const STRIKE_MOMENT_KINDS = [
  "strike-torpedo",
  "strike-near-miss",
  "strike-bomb",
  "strike-leans",
  "strike-planes-gone",
  "strike-level",
  "strike-fire",
] as const;
export type StrikeMomentKind = (typeof STRIKE_MOMENT_KINDS)[number];
export type WaveMomentKind =
  | (typeof WAVE_MOMENT_KINDS)[number]
  | FireMomentKind
  | GiantWaveMomentKind
  | ToyMomentKind
  | BombMomentKind
  | CollisionMomentKind
  | AdriftMomentKind
  | CrushedMomentKind
  | DoriaMomentKind
  | GustMomentKind
  | StrikeMomentKind
  | CarFireMomentKind
  | LeakyMomentKind
  | BarMomentKind
  | SnagMomentKind
  | MeltMomentKind;

/** A moment: an event's shape, found from the frames. */
export interface WaveMoment {
  t: number;
  realT: number;
  kind: WaveMomentKind;
  index?: number;
}

/** What a caption is for: a sim event or a wave ship's moment. */
export type CaptionEvent = SimEvent | (WaveMoment & { index?: number });

/** A line of the Felicity Ace's two weeks (`felicity/moments.ts`)? */
function isCarFireMoment(kind: string): kind is CarFireMomentKind {
  return (
    (CAR_FIRE_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (CAR_CALM_MOMENT_KINDS as readonly string[]).includes(kind)
  );
}

export function isMoment(kind: CaptionEvent["kind"]): kind is WaveMomentKind {
  return (
    (WAVE_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (FIRE_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (GIANT_WAVE_MOMENT_KINDS as readonly string[]).includes(kind) ||
    isToyMoment(kind) ||
    (BOMB_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (COLLISION_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (ADRIFT_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (CALM_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (CRUSHED_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (LEAD_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (DORIA_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (GUST_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (STRIKE_MOMENT_KINDS as readonly string[]).includes(kind) ||
    isCarFireMoment(kind) ||
    isLeakyMoment(kind) ||
    isBarMoment(kind) ||
    isSnagMoment(kind) ||
    isMeltMoment(kind)
  );
}

export { leanFromUpright };

/**
 * Real seconds into her keel-up float when "water is coming in" is said,
 * and when the ballroom is said to be full (shown time runs 6 times slower
 * than this once she is keel up: 2.5 minutes is 25 shown seconds).
 */
const KEEL_UP_NOTE_S = 150;
const BALLROOM_NOTE_S = 300;
/** The ballroom counts as full at this share. */
const BALLROOM_FULL = 0.9;

/**
 * A wave ship's moments, from her frames (empty for any other ship). The
 * first frame at or past each mark; none if the run never gets there.
 */
export function waveMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id" | "cause" | "superstructure"> &
    Partial<Pick<ShipSpec, "story">>
): WaveMoment[] {
  if (!track || ship.cause !== "wave" || track.frames.length === 0) return [];
  const out: WaveMoment[] = [];
  const frames = track.frames;
  const mark = (kind: WaveMomentKind, f: { t: number; realT: number }) =>
    out.push({ kind, t: f.t, realT: f.realT });
  if (isGiantWave(ship)) {
    // The toy spill tells her rolls itself, in time with the boxes.
    const toys = isToyStorm(ship) ? toyMoments(track, ship) : [];
    const skip = toys.length > 0 ? ["leans-most", "rolls-back"] : [];
    out.push(...toys);
    out.push(...giantWaveMoments(track).filter((m) => !skip.includes(m.kind)));
  }
  // She rolls on only when she goes past her side: a lean that she
  // recovers from is no "rolling over".
  const rollsOver = frames.some((f) => leanFromUpright(f.listDeg) >= 90);
  if (rollsOver) {
    const a = frames.find((f) => leanFromUpright(f.listDeg) >= 30);
    if (a) mark("rolling", a);
    const b = frames.find((f) => leanFromUpright(f.listDeg) >= 90);
    if (b) mark("on-her-side", b);
  }
  const keelUp = track.events.find((e) => e.kind === "capsized");
  if (keelUp) {
    const f = frames.find((x) => x.realT >= keelUp.realT + KEEL_UP_NOTE_S);
    if (f) mark("keel-up-flooding", f);
    const room = ship.superstructure.findIndex((b) => b.id === "ballroom");
    // A map with a walkable keel-up room (`upsideDown`) says the ballroom is
    // full when its ruled water reaches the waist (the walk's end), not from
    // the sim's box, which her real night floods by 18 s.
    const ud = walkMapFor(ship.id)?.upsideDown;
    if (ud) {
      const f2 = frames.find(
        (x) =>
          x.realT >= keelUp.realT &&
          waterOverGlassM(ud, x.t) >= WALK_IN_WATER_DEPTH_M
      );
      if (f2) mark("ballroom-full", f2);
    } else if (room >= 0) {
      const f2 = frames.find((x) => x.realT >= keelUp.realT + BALLROOM_NOTE_S);
      if (f2 && (f2.boxWater?.[room] ?? 0) >= BALLROOM_FULL)
        mark("ballroom-full", f2);
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/** The giant wave's blow and her roll after it come within this long of
 *  the wave (shown s): her peak is 9 s after it, a light ship's roll past
 *  her side and back about 20 s (sim README, her crossovers). */
const GIANT_WAVE_ROLL_S = 60;
/** Her lean at its furthest is worth a caption from this far (deg): the
 *  gale's own wind lists her about 2° (her R3). */
const LEAN_WORTH_SAYING_DEG = 5;
/** A lean this far or more is "far over": her roll back is told. */
const FAR_OVER_DEG = 20;
/** Back within this (deg), she is upright again. */
const UPRIGHT_AGAIN_DEG = 10;
/** The gale blows on this long after the wave (shown s). */
const STEAMS_ON_S = 90;
/** Dry enough to steam on (t of water aboard): not sinking. */
const STEAMS_ON_DRY_T = 100;

/**
 * The giant wave's moments (the Queen Mary's, her R6), from the frames:
 * her lean at its furthest in the wave's first minute, her roll back
 * upright after a lean of `FAR_OVER_DEG` or more, and the gale blowing on
 * once she is upright and dry (never while the sea is in her).
 */
function giantWaveMoments(track: SimTrack): WaveMoment[] {
  const out: WaveMoment[] = [];
  const frames = track.frames;
  let peak: (typeof frames)[number] | null = null;
  for (const f of frames) {
    if (f.t < 0 || f.t > GIANT_WAVE_ROLL_S) continue;
    if (!peak || leanFromUpright(f.listDeg) > leanFromUpright(peak.listDeg))
      peak = f;
  }
  const most = peak ? leanFromUpright(peak.listDeg) : 0;
  if (peak && most >= LEAN_WORTH_SAYING_DEG)
    out.push({ kind: "leans-most", t: peak.t, realT: peak.realT });
  if (peak && most >= FAR_OVER_DEG) {
    const back = frames.find(
      (f) => f.t > peak.t && leanFromUpright(f.listDeg) <= UPRIGHT_AGAIN_DEG
    );
    if (back) out.push({ kind: "rolls-back", t: back.t, realT: back.realT });
  }
  const sinking = track.events.find(
    (e) => e.kind === "bow-under" || e.kind === "stern-under"
  );
  const on = frames.find(
    (f) =>
      f.t >= STEAMS_ON_S &&
      leanFromUpright(f.listDeg) <= UPRIGHT_AGAIN_DEG &&
      (f.waterAboardT ?? 0) < STEAMS_ON_DRY_T
  );
  if (on && (!sinking || sinking.t > on.t))
    out.push({ kind: "steams-on", t: on.t, realT: on.realT });
  return out;
}

/** A gust's lean is worth a caption from this far (deg). */
const GUST_LEAN_WORTH_DEG = 5;
/** Back within this of her lean as the gust came (deg): she is back up. */
const GUST_BACK_DEG = 1.5;
/** A gust's lean is looked for this long after it ends (shown s). */
const GUST_AFTER_S = 30;
/** Water aboard (t) that counts as the sea coming in (the scene's too). */
const SEA_IN_T = 0.5;
/** Past this lean (deg) she is going over onto her side (the scene's
 *  boats set off then too). */
const GOES_OVER_DEG = 45;

/**
 * The wind's moments (the Vasa's afternoon, or a ship in it; empty for any
 * other story), from the run's own gusts (`SimTrack.gusts`: none in the
 * What if "No gusts") and frames. Each gust as it comes; her lean at its
 * furthest in a gust of `GUST_LEAN_WORTH_DEG` or more, and her coming back
 * up, both only while the sea is still outside her; the sea first coming
 * in; her heel past `GOES_OVER_DEG`; and (the Vasa herself, whose masts
 * stand taller than her harbour is deep) her mast tops out of the water
 * once she rests on the floor.
 */
export function gustMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id" | "cause"> & Partial<Pick<ShipSpec, "seaDepthM">>
): WaveMoment[] {
  if (!track || ship.cause !== "gust" || track.frames.length === 0) return [];
  const frames = track.frames;
  const out: WaveMoment[] = [];
  const at = (kind: GustMomentKind, f: SimFrame, index?: number) =>
    out.push({
      kind,
      t: f.t,
      realT: f.realT,
      ...(index !== undefined ? { index } : {}),
    });
  const gone = track.sankAtT ?? Infinity;
  const seaIn = frames.find((f) => f.waterAboardT > SEA_IN_T) ?? null;
  const dryUntil = seaIn?.t ?? Infinity;
  const gusts = track.gusts ?? [];
  gusts.forEach((g, i) => {
    const start = frames.find((f) => f.t >= g.t);
    if (!start || start.t >= gone) return;
    at("gust", start, i);
    const end = Math.min(
      g.t + g.riseS + g.holdS + g.fallS + GUST_AFTER_S,
      gusts[i + 1]?.t ?? Infinity
    );
    let peak: SimFrame | null = null;
    for (const f of frames) {
      if (f.t < g.t || f.t > end) continue;
      if (!peak || leanFromUpright(f.listDeg) > leanFromUpright(peak.listDeg))
        peak = f;
    }
    if (!peak || peak.t >= dryUntil) return;
    const from = leanFromUpright(start.listDeg);
    if (leanFromUpright(peak.listDeg) - from < GUST_LEAN_WORTH_DEG / 2) return;
    if (leanFromUpright(peak.listDeg) < GUST_LEAN_WORTH_DEG) return;
    at("gust-leans", peak, i);
    const back = frames.find(
      (f) => f.t > peak.t && leanFromUpright(f.listDeg) <= from + GUST_BACK_DEG
    );
    if (back && back.t < dryUntil) at("gust-back", back, i);
  });
  if (seaIn && seaIn.t < gone) at("sea-in", seaIn);
  const over = frames.find((f) => leanFromUpright(f.listDeg) >= GOES_OVER_DEG);
  if (over && over.t < gone) at("goes-over", over);
  // Her mast tops: only the Vasa's own masts, once she rests on the floor.
  const rest = track.events.find((e) => e.kind === "stern-lands");
  if (
    ship.id === "vasa" &&
    track.sankAtT !== null &&
    rest &&
    VASA_MAST_TRUCK_Z > (ship.seaDepthM ?? Infinity)
  ) {
    const f = frames.find((x) => x.t >= Math.max(rest.t, track.sankAtT!) + 3);
    if (f) at("mast-tops", f);
  }
  return out.sort((a, b) => a.t - b.t);
}

/**
 * Every event and moment in (from, to], in time order: what the captions
 * walk through (`eventsBetween` plus a wave ship's moments).
 */
export function captionEventsBetween(
  track: SimTrack,
  ship: Pick<ShipSpec, "id" | "cause" | "superstructure"> &
    Partial<Pick<ShipSpec, "story" | "rammer" | "kraken">>,
  from: number,
  to: number,
  /** The run's holes (the Storstad crash: a rammer backs out of one). */
  openings: readonly Pick<Opening, "compartmentId">[] = []
): CaptionEvent[] {
  const evs: CaptionEvent[] = eventsBetween(track, from, to);
  for (const m of collisionMoments(track, ship, openings))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of waveMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of fireMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of bombMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of adriftMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of crushedMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of doriaMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of gustMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of strikeMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of carFireMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of leakyMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of snagMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of meltMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  for (const m of ship.kraken ? [] : barMoments(track, ship))
    if (m.t > from && m.t <= to) evs.push(m);
  return evs.sort((a, b) => a.t - b.t);
}

/** Her lean after the torpedoes worth saying (degrees). */
export const STRIKE_LEAN_WORTH_DEG = 2;
/** Back within this of level counts as level again (degrees). */
export const STRIKE_LEVEL_DEG = 0.5;
/** Shown seconds after the last bomb that her lean is said. */
const STRIKE_LEAN_AFTER_S = 20;
/** Shown seconds after the first blast that the fire is said to spread
 *  (about 20 minutes on her clock, ×8 through the afternoon). */
export const STRIKE_FIRE_AFTER_S = 150;

/**
 * The airstrike's moments (empty for any other story): see
 * `STRIKE_MOMENT_KINDS`. Her lean is said once the bombs have fallen, at
 * the run's own lean then; "level again" is the first frame back within
 * `STRIKE_LEVEL_DEG` after it (none if she never leaned, or never came
 * back), before the first blast.
 */
export function strikeMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "cause">
): WaveMoment[] {
  if (!track || ship.cause !== "airstrike" || track.frames.length === 0)
    return [];
  const T = LEXINGTON_TIMES;
  const frames = track.frames;
  const end = track.sankAtT ?? track.endT;
  const out: WaveMoment[] = [];
  const at = (kind: StrikeMomentKind, t: number, index?: number) => {
    const f = frames.find((x) => x.t >= t);
    if (!f || f.t > end) return null;
    out.push({
      kind,
      t: f.t,
      realT: f.realT,
      ...(index !== undefined ? { index } : {}),
    });
    return f;
  };
  // The second torpedo: a hole the run opens at its time.
  if (track.holes?.some((h) => Math.abs(h.t - T.torpedo2) < 1))
    at("strike-torpedo", T.torpedo2);
  at("strike-near-miss", T.nearMiss);
  at("strike-bomb", T.bomb1, 0);
  at("strike-bomb", T.bomb2, 1);
  const leanAt = frames.find((x) => x.t >= T.bomb2 + STRIKE_LEAN_AFTER_S);
  if (leanAt && leanFromUpright(leanAt.listDeg) >= STRIKE_LEAN_WORTH_DEG) {
    at("strike-leans", leanAt.t);
    const blast = track.events.find((e) => e.kind === "explosion");
    const back = frames.find(
      (x) =>
        x.t > leanAt.t &&
        leanFromUpright(x.listDeg) <= STRIKE_LEVEL_DEG &&
        x.t < (blast?.t ?? Infinity)
    );
    if (back) at("strike-level", back.t);
  }
  at("strike-planes-gone", T.attackOver);
  const blast = track.events.find(
    (e) => e.kind === "explosion" && (e.index ?? 0) === LEX_EXPLOSION.firstBlast
  );
  if (blast) at("strike-fire", blast.t + STRIKE_FIRE_AFTER_S);
  return out.sort((a, b) => a.t - b.t);
}

/**
 * Each adrift moment's shown second (`TRIUMPH_TIMES`, from her clock
 * lapse; a ship in her story copies the lapse, so the same times).
 */
export const ADRIFT_MOMENT_T: Readonly<
  Record<(typeof ADRIFT_MOMENT_KINDS)[number], number>
> = {
  sprinklers: TRIUMPH_TIMES.sprinklers,
  "flames-out": TRIUMPH_TIMES.flamesOut,
  toilets: TRIUMPH_TIMES.toilets,
  "poop-deck": TRIUMPH_TIMES.poopDeck,
  stink: TRIUMPH_TIMES.stink,
  tents: TRIUMPH_TIMES.tents,
  onions: TRIUMPH_TIMES.onions,
  flies: TRIUMPH_TIMES.flies,
  "tugs-arrive": TRIUMPH_TIMES.tugsArrive,
  "to-mobile": TRIUMPH_TIMES.toMobile,
  "tow-starts": TRIUMPH_TIMES.towStarts,
  "line-snaps": TRIUMPH_TIMES.lineSnaps,
  "new-tug": TRIUMPH_TIMES.newTug,
  "mobile-lights": TRIUMPH_TIMES.approach,
  docked: TRIUMPH_TIMES.docked,
};

/** Each calm moment's shown second (`TRIUMPH_CALM_TIMES`, her What if). */
export const CALM_MOMENT_T: Readonly<
  Record<(typeof CALM_MOMENT_KINDS)[number], number>
> = {
  "calm-lights": TRIUMPH_CALM_TIMES.lightsOn,
  "calm-sunrise": TRIUMPH_CALM_TIMES.sunrise,
  "calm-pools": TRIUMPH_CALM_TIMES.pools,
  "calm-flush": TRIUMPH_CALM_TIMES.flush,
  "calm-night": TRIUMPH_CALM_TIMES.quietNight,
  "galveston-lights": TRIUMPH_CALM_TIMES.approach,
  "calm-docked": TRIUMPH_CALM_TIMES.docked,
};

/**
 * An adrift story's moments (empty for any other): the first frame at or
 * past each one's time, while she floats whole (nothing after a sinking).
 * Her What if "The fire never starts" has its own (`CALM_MOMENT_KINDS`).
 */
export function adriftMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "cause"> & Partial<Pick<ShipSpec, "fireNeverStarts">>
): WaveMoment[] {
  if (!track || ship.cause !== "adrift" || track.frames.length === 0) return [];
  const frames = track.frames;
  const out: WaveMoment[] = [];
  const times: Readonly<Partial<Record<AdriftMomentKind, number>>> =
    ship.fireNeverStarts ? CALM_MOMENT_T : ADRIFT_MOMENT_T;
  for (const kind of Object.keys(times) as AdriftMomentKind[]) {
    const t = times[kind]!;
    if (track.sankAtT !== null && t >= track.sankAtT) continue;
    const f = frames.find((x) => x.t >= t);
    if (f) out.push({ kind, t: f.t, realT: f.realT });
  }
  return out.sort((a, b) => a.t - b.t);
}

/**
 * The car fire's moments (empty for any other story): a line a day at its
 * time while she floats, and her lean's the first frame past
 * `CARS_LEAN_DEG` (the run's own; none if she never leans so far).
 */
export function carFireMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "cause"> & Partial<Pick<ShipSpec, "fireNeverStarts">>
): WaveMoment[] {
  if (!track || ship.cause !== "carfire" || track.frames.length === 0)
    return [];
  const { frames, sankAtT } = track;
  const out: WaveMoment[] = [];
  const add = (kind: CarFireMomentKind, f: SimFrame | undefined) => {
    if (f && (sankAtT === null || f.t < sankAtT))
      out.push({ kind, t: f.t, realT: f.realT });
  };
  const times = ship.fireNeverStarts ? CAR_CALM_MOMENT_T : CAR_FIRE_MOMENT_T;
  for (const [kind, t] of Object.entries(times))
    add(
      kind as CarFireMomentKind,
      frames.find((x) => x.t >= t)
    );
  if (!ship.fireNeverStarts)
    add(
      "cars-leans",
      frames.find((x) => leanFromUpright(x.listDeg) >= CARS_LEAN_DEG)
    );
  return out.sort((a, b) => a.t - b.t);
}

/**
 * Each moment of her month in the ice: its shown second (`ENDURANCE_TIMES`,
 * from her clock lapse; a ship in her story copies the lapse, so the same
 * times). A few wait a little after the moment itself, so a caption is not
 * gone before it can be read: the penguins come out at about 7 PM, as her
 * planks open [S]; her light is said once the tents are up.
 */
export const CRUSHED_MOMENT_T: Readonly<
  Record<(typeof CRUSHED_MOMENT_KINDS)[number], number>
> = {
  "ice-heel": ENDURANCE_TIMES.heel,
  "ice-upright": ENDURANCE_TIMES.upright,
  "ice-squeeze": ENDURANCE_TIMES.squeeze,
  "ice-pumps": ENDURANCE_TIMES.pumps,
  "ice-leak-held": ENDURANCE_TIMES.cofferDam,
  "ice-planks": ENDURANCE_TIMES.planks,
  "ice-penguins": ENDURANCE_TIMES.penguins + 20,
  "ice-rudder": ENDURANCE_TIMES.climax,
  "ice-everyone-off": ENDURANCE_TIMES.abandon,
  "ice-tents": ENDURANCE_TIMES.camp,
  "ice-stern-light": ENDURANCE_TIMES.camp + 40,
  "ice-masts": ENDURANCE_TIMES.mastsFall,
  "ice-ocean-camp": ENDURANCE_TIMES.oceanCamp,
  "ice-buried": ENDURANCE_TIMES.oceanCamp + 200,
  "ice-floe-opens": ENDURANCE_TIMES.release - 6,
};

/** Each moment of her What if "The ice lets go" (`ENDURANCE_LEAD_TIMES`). */
export const LEAD_MOMENT_T: Readonly<
  Record<(typeof LEAD_MOMENT_KINDS)[number], number>
> = {
  "lead-steam": ENDURANCE_LEAD_TIMES.steam,
  "lead-opens": ENDURANCE_LEAD_TIMES.lead,
  "lead-sails": ENDURANCE_LEAD_TIMES.sails,
  "lead-open-water": ENDURANCE_LEAD_TIMES.openWater,
};

/** Her own moments only: her masts are her rig's (another ship's do not
 *  fall in the scene). */
const OWN_CRUSHED_MOMENTS: readonly CrushedMomentKind[] = ["ice-masts"];

/**
 * The ice's moments (empty for any other story): the first frame at or
 * past each one's time, while she floats (nothing after she is under).
 * Her What if "The ice lets go" has its own (`LEAD_MOMENT_KINDS`).
 */
export function crushedMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "cause"> &
    Partial<Pick<ShipSpec, "id" | "story" | "iceLetsGo">>
): WaveMoment[] {
  if (!track || ship.cause !== "crushed" || track.frames.length === 0)
    return [];
  const own = (ship.story ?? ship.id) === ship.id;
  const frames = track.frames;
  const out: WaveMoment[] = [];
  const times: Readonly<Partial<Record<CrushedMomentKind, number>>> =
    ship.iceLetsGo ? LEAD_MOMENT_T : CRUSHED_MOMENT_T;
  for (const kind of Object.keys(times) as CrushedMomentKind[]) {
    if (!own && OWN_CRUSHED_MOMENTS.includes(kind)) continue;
    const t = times[kind]!;
    if (track.sankAtT !== null && t >= track.sankAtT) continue;
    const f = frames.find((x) => x.t >= t);
    if (f) out.push({ kind, t: f.t, realT: f.realT });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Each moment of the Andrea Doria's night: its shown second
 *  (`DORIA_TIMES`, from her clock lapse; a ship in her story copies it). */
export const DORIA_MOMENT_T: Readonly<Record<DoriaMomentKind, number>> = {
  "doria-sos": DORIA_TIMES.sos,
  "doria-help": DORIA_TIMES.helpArrives,
  "doria-ile": DORIA_TIMES.ileDeFrance,
  "doria-all-off": DORIA_TIMES.allOff,
  "doria-ile-leaves": DORIA_TIMES.ileLeaves,
  "doria-planes": DORIA_TIMES.planes,
};

/**
 * The Andrea Doria's moments (empty for any other story, and when the
 * ships pass safely): the first frame at or past each one's time, while
 * she floats (nothing once she is gone).
 */
export function doriaMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "cause"> &
    Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): WaveMoment[] {
  if (!track || track.frames.length === 0) return [];
  if (!isDoriaStory(ship) || passesBy(ship)) return [];
  const frames = track.frames;
  const out: WaveMoment[] = [];
  for (const kind of DORIA_MOMENT_KINDS) {
    const t = DORIA_MOMENT_T[kind];
    if (track.sankAtT !== null && t >= track.sankAtT) continue;
    const f = frames.find((x) => x.t >= t);
    if (f) out.push({ kind, t: f.t, realT: f.realT });
  }
  return out;
}

/** The fires are said to burn this long after the blast (real s). */
export const FIRES_BURN_S = 90;
/**
 * Today's memorial fades in over her (spec R11): at 8:20 AM (25 minutes
 * after the alarm), or two minutes after she comes to rest if that is
 * later. Only in her own story, only once she rests on the bottom.
 */
export const MEMORIAL_T = 25 * 60;
export const MEMORIAL_AFTER_REST_S = 120;

/** The first frame at or after real time `realT` (frames in time order). */
function frameAtReal<F extends { realT: number }>(
  frames: readonly F[],
  realT: number
): F | undefined {
  let lo = 0;
  let hi = frames.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].realT < realT) lo = mid + 1;
    else hi = mid;
  }
  return frames[lo];
}

/** When today's memorial fades in over her (real s), or null: not in this run. */
export function memorialRealT(
  track: Pick<SimTrack, "events"> | null,
  ship: Pick<ShipSpec, "id" | "cause"> & Partial<Pick<ShipSpec, "story">>
): number | null {
  if (!track || ship.cause !== "bomb") return null;
  if (ship.id !== "arizona" || (ship.story && ship.story !== ship.id))
    return null;
  const rest = track.events.find((e) => e.kind === "stern-lands");
  const bow = track.events.find((e) => e.kind === "bow-lands");
  if (!rest || !bow) return null;
  return Math.max(
    MEMORIAL_T,
    Math.max(rest.realT, bow.realT) + MEMORIAL_AFTER_REST_S
  );
}

/**
 * An air raid's moments (empty for any other ship): the first frame at or
 * past each. The formations and near misses come from `ship.bomb` (they
 * happen in every run); the fires from the blast (`explosion`).
 */
export function bombMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id" | "cause"> &
    Partial<Pick<ShipSpec, "bomb" | "story">>
): WaveMoment[] {
  const bomb = ship.bomb;
  if (!track || ship.cause !== "bomb" || !bomb || track.frames.length === 0)
    return [];
  const frames = track.frames;
  const out: WaveMoment[] = [];
  const mark = (kind: BombMomentKind, realT: number, index?: number) => {
    const f = frameAtReal(frames, realT);
    if (f) out.push({ kind, t: f.t, realT: f.realT, index });
  };
  // The first formation is the alarm itself (the run's first event).
  bomb.passes.forEach((p, i) => {
    if (i > 0) mark("planes-pass", p, i);
  });
  bomb.nearMisses.forEach((m, i) => mark("near-miss", m.t, i));
  const blast = track.events.find((e) => e.kind === "explosion");
  if (blast) mark("fires-burn", blast.realT + FIRES_BURN_S);
  const today = memorialRealT(track, ship);
  if (today !== null) mark("memorial", today);
  return out.sort((a, b) => a.t - b.t);
}

/** When the fire has spread over her top decks (s after it started). */
export const FIRE_SPREADS_S = 10 * 60;
/** When the fireboats and hoses are all at work (s after it started). */
export const HOSES_ON_S = 20 * 60;
/** The hoses' water aboard when it is said to pool up high (t). */
const POOLS_T = 500;
/** Her lean when she is said to be leaning (degrees). */
const LEANING_DEG = 3;
/** River water aboard (beyond the hoses') when it is said to come in (t). */
const RIVER_IN_T = 300;
/** Past this lean she has rolled over: no "the fire is out" after it. */
const ROLLED_DEG = 45;

/** A fire's moments so far, per frames array (they only ever grow). */
const fireMomentCache = new WeakMap<
  readonly SimTrack["frames"][number][],
  {
    n: number;
    hoseT: number;
    lastRealT: number | null;
    hosesSeen: boolean;
    found: Set<FireMomentKind>;
    out: WaveMoment[];
  }
>();

/**
 * A fire ship's moments (R12), from her frames (empty for any other
 * ship): the first frame at or past each. Times are shown seconds; the
 * hoses' water is summed from `SimFrame.hoseM3s`. Kept per frames array
 * and carried on as it grows (the captions ask on every playback step).
 */
export function fireMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "cause"> &
    Partial<Pick<ShipSpec, "waterDensity" | "clockLapse">>
): WaveMoment[] {
  if (!track || ship.cause !== "fire" || track.frames.length === 0) return [];
  const frames = track.frames;
  let c = fireMomentCache.get(frames);
  if (!c) {
    c = {
      n: 0,
      hoseT: 0,
      lastRealT: null,
      hosesSeen: false,
      found: new Set(),
      out: [],
    };
    fireMomentCache.set(frames, c);
  }
  if (c.n === frames.length) return c.out;
  const rho = (ship.waterDensity ?? 1025) / 1000;
  const mark = (kind: FireMomentKind, f: { t: number; realT: number }) => {
    if (c!.found.has(kind)) return;
    c!.found.add(kind);
    c!.out.push({ kind, t: f.t, realT: f.realT });
  };
  for (let i = c.n; i < frames.length; i += 1) {
    const f = frames[i];
    const rate = (f.hoseM3s ?? []).reduce((a, b) => a + b, 0);
    // On her story clock (lapse physics: the Queen Elizabeth's day runs
    // fast after its first ten minutes; the hoses pour by clock seconds).
    const clock = storyClockS(ship, f.realT);
    if (c.lastRealT !== null)
      c.hoseT += rate * Math.max(0, clock - c.lastRealT) * rho;
    c.lastRealT = clock;
    const lean = leanFromUpright(f.listDeg);
    if (rate > 0) c.hosesSeen = true;
    if (clock >= FIRE_SPREADS_S) mark("fire-spreads", f);
    if (rate > 0 && clock >= HOSES_ON_S) mark("hoses-on", f);
    if (c.hoseT >= POOLS_T) mark("water-pools", f);
    if (lean >= LEANING_DEG && lean < ROLLED_DEG) mark("leaning", f);
    if (c.hosesSeen && rate === 0 && lean < ROLLED_DEG) mark("fire-out", f);
    if (f.waterAboardT - c.hoseT >= RIVER_IN_T && lean < ROLLED_DEG)
      mark("river-in", f);
  }
  c.n = frames.length;
  c.out.sort((a, b) => a.t - b.t);
  return c.out;
}

/**
 * A fire ship's captions (the fire at Pier 88, R12): sparks light a pile
 * of life jackets; the fire spreads; the hoses; the water pools up high;
 * she leans toward the river; the fire is out but the water stays; the
 * river comes in low on her side; in the night she rolls onto her side in
 * the mud. Calm and plain: an accident, no names, no blame, never "sank".
 */
function fireCaption(
  e: Pick<CaptionEvent, "kind">,
  ctx: CaptionContext
): string | null {
  const cocks = ctx.fire?.seaCocks === true;
  switch (e.kind) {
    case "collision":
      return "Sparks from a worker's tool set a pile of life jackets on fire. A fire starts on her top decks!";
    case "fire-spreads":
      return "The wind blows the fire forward. It spreads over her top decks.";
    case "hoses-on":
      return "Fireboats and fire hoses spray water on her, lots and lots of it.";
    case "water-pools":
      return "The water has nowhere to go. It pools up high on her top decks.";
    case "leaning":
      return (ctx.listDeg ?? -1) > 0
        ? "She starts to lean toward the pier."
        : "She starts to lean toward the river.";
    case "fire-out":
      return "The fire is out, but the water is still in her.";
    case "river-in":
      return cocks
        ? "Her sea cocks are open. River water pours in low down and fills her bottom."
        : "River water comes in through doors and windows low on her side.";
    case "lights-out":
      return "Her lights go out.";
    case "bow-lands":
    case "stern-lands":
      return cocks
        ? "She settles onto the soft mud of the river bottom."
        : "Her bottom touches the soft mud of the river.";
    case "aground":
      return "In the night, she rolls over onto her side in the mud!";
    case "floating-steady":
      return (ctx.restListDeg ?? 0) >= ROLLED_DEG
        ? "She lies on her side in the mud by the pier, half out of the water."
        : null;
    // Nothing else happens in her story: no boats, rockets or steam.
    default:
      return null;
  }
}

/**
 * The fire in Hong Kong harbour's captions (the Queen Elizabeth's day and
 * night): fires break out in several places at once on a Sunday morning;
 * they spread; fireboats spray her; the water pools up high; she leans
 * to one side; the sea comes in low on her side; in the dark early on
 * Monday she rolls over onto her side in the shallow harbour. Plain and
 * calm: no blame, no names (the parent line and the help say the fire
 * was thought to be set on purpose), never "sank". Her lights were off
 * for the refit: no lights caption.
 */
function harbourFireCaption(
  e: Pick<CaptionEvent, "kind">,
  ctx: CaptionContext
): string | null {
  const cocks = ctx.fire?.seaCocks === true;
  switch (e.kind) {
    case "collision":
      return "On a Sunday morning in Hong Kong harbour, fires break out in several places at once on her top decks!";
    case "fire-spreads":
      return "The fires join up and spread. Thick smoke pours out of her.";
    case "hoses-on":
      return "Fireboats race out and spray water on her from both sides, lots and lots of it.";
    case "water-pools":
      return "The water has nowhere to go. It pools up high on her top decks.";
    case "leaning":
      return (ctx.listDeg ?? 1) > 0
        ? "She starts to lean to her right side."
        : "She starts to lean to her left side.";
    case "fire-out":
      return "The fireboats stop spraying, but the water is still in her.";
    case "river-in":
      return cocks
        ? "Her sea cocks are open. Sea water pours in low down and fills her bottom."
        : "Sea water comes in through doors and windows low on her side.";
    case "bow-lands":
    case "stern-lands":
      return cocks
        ? "She settles onto the mud of the harbour floor."
        : "Her bottom touches the mud of the harbour floor.";
    case "aground":
      return "In the dark, early on Monday, she rolls over onto her side!";
    case "floating-steady":
      return (ctx.restListDeg ?? 0) >= ROLLED_DEG
        ? "She lies on her side in the shallow harbour, half out of the water, still burning."
        : null;
    default:
      return null;
  }
}

/**
 * Her days adrift's captions (the Carnival Triumph's story, spec R7, R8,
 * R12): plain, kind and a little silly, for a six-year-old. The fire is
 * put out and nobody is hurt (it says so); no blame, nothing gross (stink
 * lines and flies, never poop). Another ship in her story hears the same
 * days with her own name.
 */
function adriftCaption(
  e: Pick<CaptionEvent, "kind">,
  ship: Pick<ShipSpec, "id" | "name"> &
    Partial<Pick<ShipSpec, "fireNeverStarts">>
): string | null {
  const she = ship.id === "triumph" ? "the Carnival Triumph" : theShip(ship);
  if (ship.fireNeverStarts) return calmCaption(e, she);
  switch (e.kind) {
    case "collision":
      return goesWord(ship) === "sailed"
        ? "Early in the morning, a fire starts at the back of the ship!"
        : "Early in the morning, a fuel pipe leaks in her back engine room, and an engine catches fire!";
    case "lights-out":
      return "Her power goes out. Only small emergency lights stay on.";
    case "sprinklers":
      return "Sprinklers spray a fine mist of water, and the crew fight the fire.";
    case "flames-out":
      return "The fire is out. Nobody was hurt.";
    case "toilets":
      return "Uh oh. With no power, the toilets stopped working. PEE-YEW!";
    case "poop-deck":
      return "The deck at the back of a ship is really called the poop deck! Sailors have called it that for hundreds of years.";
    case "stink":
      return "It is getting a little stinky on board.";
    case "tents":
      return "Inside it is hot and dark, so people make tents out of bedsheets on the top decks. They call it Tent City.";
    case "onions":
      return "Lunch was onion sandwiches. Hmm.";
    case "flies":
      return "Buzz, buzz. A few flies have found the ship.";
    case "tugs-arrive":
      return "Tugboats arrive! Toot toot!";
    case "to-mobile":
      return `The sea's current has pushed ${she} north, so the tugs will tow her to Mobile, Alabama.`;
    case "tow-starts":
      return "The tugs take her lines and start to pull. Slowly, slowly, she is going home.";
    case "line-snaps":
      return "Twang! The front tug's tow line snaps.";
    case "new-tug":
      return "A new tug takes the line, and on they go.";
    case "mobile-lights":
      return "It's night, and the lights of Mobile, Alabama, are ahead.";
    case "docked":
      return "It's Valentine's Day! She is tied up safe in Mobile, and everyone cheers. Hooray!";
    case "sheltered":
      return "Everyone gets off the ship and goes home.";
    case "bow-under":
    case "stern-under":
      return "She is going under.";
    // Nothing else happens in her story: no boats, rockets or steam.
    default:
      return null;
  }
}

/**
 * The car fire's captions (the Felicity Ace's story, her R1, R5, R10):
 * plain and kind. Her crew are safe in the lifeboat before anything else
 * happens, and it says so. Another ship in her story hears the same days
 * with her own name, and no cars.
 */
function carFireCaption(
  e: Pick<CaptionEvent, "kind" | "index">,
  ship: ShipSpec
): string | null {
  const own = ship.id === "felicity";
  const She = TheShip(ship);
  if (isCarFireMoment(e.kind)) return carFireMomentCaption(e.kind, ship);
  if (ship.fireNeverStarts)
    return e.kind === "collision"
      ? `No fire today. ${She} sails on across the Atlantic.`
      : e.kind === "sheltered"
        ? own
          ? "She ties up at Davisville, Rhode Island, with every car safe and shiny."
          : "She ties up at Davisville, Rhode Island."
        : null;
  switch (e.kind) {
    case "collision":
      return own
        ? "Early in the morning, in the middle of the Atlantic, a fire starts in her car decks!"
        : "Early in the morning, in the middle of the Atlantic, a fire starts deep inside her!";
    case "lights-out":
      return own
        ? "All 22 crew get away in a lifeboat, and a tanker picks them up. Nobody is hurt. With nobody aboard, her lights go out."
        : "Everyone gets away in a lifeboat, and a tanker picks them up. Nobody is hurt. With nobody aboard, her lights go out.";
    // (She goes under stern first, her bow a moment later: one line.)
    case "bow-under":
      return null;
    case "stern-under":
      return own
        ? "Glug, glug, glug! Down she goes, with every one of her cars. Nobody was hurt."
        : "Glug, glug, glug! Down she goes, under the waves.";
    case "bow-lands":
    case "stern-lands":
      if (e.index !== 0 && e.index !== undefined) return null;
      return own
        ? `She settles on the sea floor ${depthWords(ship.seaDepthM)} down. It must be the deepest car park in the world!`
        : `She settles on the sea floor ${depthWords(ship.seaDepthM)} down.`;
    case "breakup":
      return "She breaks in two!";
    case "floating-steady":
      return "The water inside her stops rising. She is staying afloat!";
    case "sheltered":
      return `The sea stays calm, and the tugs tow ${own ? "her" : theShip(ship)} on toward ${ship.shelter?.name ?? "the islands"}, still afloat.`;
    // Nothing else happens in her story: no rockets, boats or steam.
    default:
      return null;
  }
}

/**
 * The ice's captions (the Endurance's month in the pack, spec R6): the
 * floes tipping her over, the squeeze, the leak and the pumps, the
 * penguins, her boats and food onto the ice, her rudder torn off,
 * everyone onto the ice and safe in their tents, her stern light, her
 * masts, Ocean Camp, and her last dive. Plain and exciting for a
 * six-year-old: the men are safe on the ice, and it says so before she
 * goes. Another ship in her story hears the same month with her own name.
 */
function crushedCaption(
  e: Pick<CaptionEvent, "kind" | "index">,
  ship: Pick<ShipSpec, "id" | "name"> &
    Partial<Pick<ShipSpec, "iceLetsGo" | "story">>
): string | null {
  const She = TheShip(ship);
  if (ship.iceLetsGo) return leadCaption(e, She, goesWord(ship));
  // Her own boats by name; a ship in her story lowers her own.
  const own = ship.id === "endurance";
  const boat =
    own && e.index !== undefined ? ENDURANCE_BOATS[e.index] : undefined;
  switch (e.kind) {
    case "collision":
      return `${She} is frozen fast in the pack ice of the Weddell Sea, near Antarctica. The ice around her is starting to move.`;
    case "ice-heel":
      return "Crunch! The ice squeezes her, and in five seconds it tips her right over on her side. Everyone holds on!";
    case "ice-upright":
      return "The floes open and let her go, and she stands up straight again. Phew!";
    case "ice-squeeze":
      return "The ice pushes hard on her back end and twists it. Water starts to leak in.";
    case "ice-pumps":
      return "The crew start the pumps to push the water back out. The carpenter builds a little wooden wall inside her to hold back the leak.";
    case "ice-leak-held":
      return "By morning the pumps are keeping up with the leak. The crew pump in turns, day and night.";
    case "ice-planks":
      return "Crack! The ice squeezes harder than ever. Her planks split open with gaps as wide as a grown-up's hand, and the water comes in faster.";
    case "ice-penguins":
      return "Look! Eight emperor penguins pop out of a crack in the ice to watch.";
    case "boat-lowered":
      return boat
        ? `The crew lower the ${boat}, one of her three boats, onto the ice, with food, tents and sledges.`
        : "The crew lower a boat onto the ice, with food, tents and sledges.";
    case "last-boat":
      return own
        ? "All three boats are safe on the ice."
        : "Her boats are safe on the ice.";
    case "ice-rudder":
      return "Crack, crack! The ice breaks her sides and pushes her deck up from below. It tears off her rudder, and water pours in.";
    case "ice-everyone-off":
      return own
        ? "\u201cEveryone onto the ice!\u201d calls Shackleton. All 28 men climb down safely."
        : "\u201cEveryone onto the ice!\u201d calls the captain. Everyone climbs down safely.";
    case "ice-tents":
      return "Everyone is safe on a big, flat floe, and the tents are up.";
    case "ice-stern-light":
      return "Her electric light still shines from her back end, all night long.";
    case "lights-out":
      return "A squeeze of the ice cuts her wires, and her light goes out.";
    case "ice-masts":
      return "Crash! The ice pulls down her masts.";
    case "ice-ocean-camp":
      return "The crew move to a new camp on a bigger floe. They call it Ocean Camp, and they will camp on the ice for weeks.";
    case "ice-buried":
      return "The ice has piled over her bow. Only her back end still shows.";
    case "ice-floe-opens":
      return "The ice around her opens up. It is letting her go.";
    case "bow-under":
      return own
        ? "\u201cShe's going, boys!\u201d calls Shackleton. Her bow dips under, and her back end rises up into the air."
        : `${She} is going! She starts to slide under.`;
    case "stern-under":
      return `${She} gives one quick dive, and the ice closes over her. Everyone is safe on the ice.`;
    case "bow-lands":
    case "stern-lands":
      return "She settles on the sea floor, far, far below.";
    case "floating-steady":
      return "She stays afloat among the floes.";
    // Her lights were out before she tipped: no flicker.
    default:
      return null;
  }
}

/**
 * The wind's captions (the Vasa's afternoon, or a ship in it, her R6):
 * each gust, her lean (the run's own number) and her coming back up, the
 * sea through her open gunports, her going over, sinking in front of the
 * crowds (gently: most got away) and her mast tops out of the water. Calm,
 * and no electric lights in 1628 (nothing on the dynamo's flicker). A
 * ship in her afternoon sets no sails: the gusts blow, the words say what
 * they did to her.
 */
function gustCaption(
  e: Pick<CaptionEvent, "kind" | "index">,
  ship: Pick<ShipSpec, "id" | "name" | "seaDepthM"> &
    Partial<Pick<ShipSpec, "heel">>,
  ctx: CaptionContext
): string | null {
  const She = TheShip(ship);
  const own = ship.id === "vasa";
  const lean = Math.round(leanFromUpright(ctx.listDeg ?? 0));
  const side = sideWord((ctx.listDeg ?? 0) < 0 ? "port" : "starboard");
  switch (e.kind) {
    case "collision":
      return own
        ? "She sails out past the cliffs of Södermalm with four of her ten sails up, leaning a little in the light breeze."
        : `${She} heads out across the harbour in the light breeze.`;
    case "gust": {
      const gusts = ship.heel?.wind?.gusts ?? [];
      const i = e.index ?? 0;
      const stronger = i > 0 && (gusts[i]?.kn ?? 0) > (gusts[i - 1]?.kn ?? 0);
      if (i === 0)
        return own
          ? "Whoosh! A gust of wind fills her sails."
          : "Whoosh! A gust of wind blows across the harbour.";
      return stronger
        ? "Here comes another gust, stronger this time!"
        : "Here comes another gust!";
    }
    case "gust-leans":
      return `The gust leans her ${lean}° over to her ${side}!`;
    case "gust-back":
      return (e.index ?? 0) === 0
        ? "She comes back up. Phew!"
        : "She comes back up again. Phew!";
    case "sea-in":
      return own
        ? "Oh no! She leans so far that the sea pours in through her open gunports!"
        : "Oh no! She leans so far that the sea starts to pour in!";
    case "goes-over":
      return "She can't come back up this time. Over she goes, onto her side!";
    case "bow-under":
    case "stern-under":
      return own
        ? "She sinks, right in front of the crowds watching from the shore. Most of the people aboard get away: the little boats that followed her pick them up."
        : `${She} sinks. Most of the people aboard get away: the little boats that followed her pick them up.`;
    case "bow-lands":
    case "stern-lands":
      // Leaning on her side, an end can touch the floor before the last
      // of her goes under: the floor is told once she has sunk.
      return ctx.sunk
        ? `She settles on the harbour floor, ${depthWords(ship.seaDepthM)} down, in the cold, dark water.`
        : null;
    case "mast-tops":
      return "The tops of her masts still stick up out of the water, and people who can't swim hold on to them until a boat comes.";
    case "capsized":
      return "She has turned right over.";
    case "sheltered":
      return own
        ? "She sails on safely out of the harbour, on her way to Älvsnabben!"
        : `${She} goes on safely out of the harbour!`;
    case "floating-steady":
      return "She stays afloat.";
    // Her deck going under comes after the sea is in her: no new words.
    default:
      return null;
  }
}

/**
 * Her What if "The ice lets go" (R8): the same evening in the pool, steam
 * up the next day, a long lead of open water ahead, and out she goes. It
 * never happened: the end card says so.
 */
function leadCaption(
  e: Pick<CaptionEvent, "kind">,
  She: string,
  goes: ReturnType<typeof goesWord> = "steamed"
): string | null {
  switch (e.kind) {
    case "collision":
      return `${She} is frozen fast in the pack ice of the Weddell Sea, near Antarctica. What if the ice let her go?`;
    case "lead-steam":
      return goes === "sailed"
        ? "The crew get her sails ready, just in case the ice opens."
        : goes === "motored"
          ? "The crew warm up her motors, just in case the ice opens."
          : "The crew light the fires and get up steam, just in case the ice opens.";
    case "lead-opens":
      return "Crack! A long lane of open water opens right in front of her.";
    case "lead-sails":
      return goes === "sailed"
        ? "Sails up! She pushes out along the lane, past the floes."
        : goes === "motored"
          ? "Full speed ahead! She pushes out along the lane, past the floes."
          : "Full steam ahead! She pushes out along the lane, past the floes.";
    case "lead-open-water":
      return "Faster and faster! The lane leads all the way out to the open sea.";
    case "sheltered":
      return "She is free! She sails north toward South Georgia, the island she left almost a year ago. Hooray!";
    case "bow-under":
    case "stern-under":
      return "She is going under.";
    default:
      return null;
  }
}

/**
 * Her What if "The fire never starts" (R11): the same Sunday morning with
 * no leak, a sunny day and a quiet night at sea, and home to Galveston,
 * Texas, on time on Monday morning. Calm and a little silly.
 */
function calmCaption(
  e: Pick<CaptionEvent, "kind">,
  she: string
): string | null {
  const She = she.charAt(0).toUpperCase() + she.slice(1);
  switch (e.kind) {
    case "collision":
      return `Early Sunday morning, ${she} is sailing home to Galveston, Texas. Everyone is fast asleep.`;
    case "calm-lights":
      return "This time no fuel pipe leaks, so there is no fire! Her lights stay on and her engines hum along.";
    case "calm-sunrise":
      return "Good morning! The sun comes up over the Gulf of Mexico.";
    case "calm-pools":
      return "People splash in the pools and zoom down the twisty water slide. Wheee!";
    case "calm-flush":
      return "Every toilet on board works just fine. Flush!";
    case "calm-night":
      return "A quiet night at sea. Her lights twinkle on the water, and everyone sleeps.";
    case "galveston-lights":
      return "Before dawn, the lights of Galveston, Texas, are ahead.";
    case "calm-docked":
      return `${She} ties up in Galveston at 7 in the morning, right on time!`;
    case "sheltered":
      return "Everyone gets off the ship and goes home. What a nice trip!";
    case "bow-under":
    case "stern-under":
      return "She is going under.";
    default:
      return null;
  }
}

/**
 * The airstrike's words (the Lexington's day, or a ship in it; her R3–R6,
 * R11): the planes' torpedoes and bombs, her lean and the oil moved to
 * level her, the blasts of fuel vapour inside her and the fire, abandon
 * ship, the Phelps's torpedoes, the end. Planes, bombs and torpedoes
 * only: no people drawn or named, no nation. Her explosions are numbered
 * as `LEX_EXPLOSION` (0–4 her blasts, 5–7 the Phelps's torpedoes, 8 as
 * she sinks). Facts [SHR] [WDR] [WP]: the bombs by her port forward
 * 5-inch guns and by her funnel; the 12:47 vapour blast set off by a
 * spark; the second big blast at 2:42 PM, after which the fires were out
 * of control; the 3:25 PM blast through her side; her own torpedo
 * warheads in the fire at 5:27 PM; "three extremely heavy explosions" as
 * she went. A ship in her place has no airplane fuel aboard: her blasts
 * are only the story's (crossover.ts), said as such.
 */
function airstrikeCaption(
  e: Pick<CaptionEvent, "kind" | "index">,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const She = TheShip(ship);
  const own = ship.id === "lexington";
  const torpedoes =
    ctx.openings === undefined ||
    ctx.openings.some((o) => o.from === "torpedo");
  const first = e.index === 0 || e.index === undefined;
  switch (e.kind) {
    case "collision":
      return torpedoes
        ? "SPLASH! A torpedo from a low plane hits her left side with a BOOM!"
        : "The torpedo planes drop their torpedoes, and every one misses!";
    case "strike-torpedo":
      return "BOOM! A second torpedo hits her left side, further back.";
    case "strike-near-miss":
      return "A bomb whistles down and just misses. SPLASH: a tall column of water beside her!";
    case "strike-bomb":
      return (e.index ?? 0) === 0
        ? own
          ? "A bomb hits her! It bursts by the guns on her left side, near the front."
          : "A bomb hits her, near the front!"
        : own
          ? "Another bomb hits, up by her huge funnel. Smoke pours out."
          : "Another bomb hits her, near the middle.";
    case "strike-leans": {
      const deg = Math.round(leanFromUpright(ctx.listDeg ?? 0));
      const side = (ctx.listDeg ?? 0) < 0 ? "left" : "right";
      return `Water has come in where the torpedoes hit. She leans ${deg}\u00b0 to the ${side}.`;
    }
    case "strike-planes-gone":
      return "The planes fly away. The attack is over, and she is still steaming fast!";
    case "strike-level":
      return ship.heel?.muster
        ? "Oil is pumped from her left side over to her right, and she's level again! It looks like she will be fine."
        : "She's level again! It looks like she will be fine.";
    case "strike-fire":
      return "The fire spreads below her decks. Thick black smoke pours out of her.";
    case "explosion": {
      const i = e.index ?? 0;
      if (i === LEX_EXPLOSION.firstBlast)
        return own
          ? "BOOM! The torpedoes had cracked her airplane fuel tanks. Fumes leaked out, and a spark set them off deep inside her!"
          : "BOOM! A big explosion deep inside her, just when the Lexington's did. Fires start below her decks.";
      if (i === 1)
        return "Another explosion booms inside her. The fires spread.";
      if (i === 2)
        return "Another huge blast! Now the fires are spreading too fast to put out.";
      if (i === 3)
        return own
          ? "A blast blows a hole in her side, high above the water."
          : "Another blast booms inside her.";
      if (i < LEX_EXPLOSION.firstPhelps)
        return own
          ? "BOOM! The torpedoes kept for her own planes blow up in the fire."
          : "Another big explosion booms inside her.";
      if (i === LEX_EXPLOSION.firstPhelps)
        return "The destroyer Phelps fires torpedoes to sink her, so she won't be left burning on the sea. A torpedo hits!";
      if (i < LEX_EXPLOSION.sinking)
        return "Another torpedo from the Phelps hits her.";
      return "Three huge explosions rumble deep inside her as she goes down.";
    }
    case "boat-lowered":
      return first
        ? "Abandon ship! Ropes hang down her sides into the warm sea, and the ships around her come close to pick everyone up."
        : null;
    case "last-boat":
      return "Everyone is off her and safe on the other ships. She burns on, alone.";
    case "bow-under":
      return "Her bow slips under the water.";
    case "stern-under":
      return `${She} sinks, still burning, into the dark sea.`;
    case "bow-lands":
    case "stern-lands":
      return first
        ? `She settles on the sea floor${leanFromUpright(ctx.listDeg ?? 0) < 20 ? ", upright," : ""} ${depthWords(ship.seaDepthM)} down.`
        : null;
    case "floating-steady":
      return "The water inside her stops rising. She is staying afloat!";
    case "sheltered":
      return `${She} is back with the fleet, still afloat!`;
    default:
      return null;
  }
}

/**
 * An air raid's captions (the Arizona's morning, spec R9): the planes, the
 * near misses' splashes, the big bomb, her magazine's blast, the fires,
 * her settling on the harbour bottom, and today's memorial. Planes and
 * bombs only: never people, never a nation, nothing grim.
 */
function bombCaption(
  e: Pick<CaptionEvent, "kind" | "index">,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const own = ship.id === "arizona";
  const turret =
    own &&
    ctx.openings?.some(
      (o) =>
        o.compartmentId === ship.bomb?.spot &&
        (o.t ?? 0) >= (ship.bomb?.hitT ?? 0)
    );
  switch (e.kind) {
    case "collision":
      return "Planes! Rows of propeller planes come in low over the harbour.";
    case "planes-pass":
      return (
        [
          "",
          "More planes fly over, three in a row. Listen to the engines drone!",
          "Another group of planes dives toward the ships.",
          "Here comes another group of planes, high up.",
        ][Math.min(3, e.index ?? 1)] || "More planes fly over."
      );
    case "near-miss":
      return [
        "A bomb whistles down and misses! SPLASH: a tall column of water beside her.",
        "Another near miss! The splash soaks her deck.",
        "One more just misses her. The blast shakes a few of her plates loose, and a little water leaks in.",
      ][Math.min(2, e.index ?? 0)];
    case "torpedo-hit":
      return turret
        ? "A big bomb hits her near turret 2, at the front, and goes down through her decks!"
        : "A big bomb hits her and goes down through her decks!";
    case "explosion":
      return "BOOM! The bomb sets off the gunpowder stored for her big guns. A giant orange fireball, and a tower of black smoke! Her front mast tips forward.";
    case "fires-burn":
      return "Fires burn on her, and black smoke rises high over the harbour.";
    case "bow-lands":
      return ship.seaDepthM < 20
        ? `Her front settles onto the harbour bottom. The water here is only ${ship.seaDepthM.toLocaleString("en-US")} m deep.`
        : "Her front touches the bottom.";
    case "stern-lands":
      return "She settles on the harbour bottom, upright. The water comes up over her decks.";
    case "floating-steady":
      return ctx.endsFloated === false
        ? null
        : "She stays afloat at her mooring.";
    case "capsized":
      return "She rolls over!";
    case "breakup":
      return "She breaks in two!";
    case "stern-under":
      return "She sinks to the harbour bottom.";
    case "memorial":
      return "Today, a white memorial stands across her. Her outline still shows under the clear water, and a few drops of oil still rise from her.";
    // Daylight: no lights to go out. No boats, rockets or steam.
    default:
      return null;
  }
}

/**
 * A wave ship's captions (the Poseidon's): the wave, her roll, the lights,
 * the air holding her, the ballroom filling, her sinking and her rest.
 * Calm: no people, no deaths, nothing of the film.
 */
function waveCaption(
  e: Pick<CaptionEvent, "kind">,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const variant = ctx.wave?.variant ?? "real";
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} metres`;
  switch (e.kind) {
    case "collision":
      if (variant === "smaller") return "A smaller wave hits her side!";
      if (variant === "ahead") return "The wave hits her bow!";
      return ctx.wave?.smashed === false
        ? "The wave hits her side!"
        : "The wave hits her side! Windows break.";
    case "rolling":
      return "She's rolling over\u2026";
    case "on-her-side":
      return "She's on her side\u2026";
    case "lights-out":
      return "Her lights go out. Only her emergency lights are on.";
    case "capsized":
      return "She's upside down! Air caught inside is holding her up.";
    case "keel-up-flooding":
      return "Water is coming in through the broken windows. Air is bubbling out.";
    case "ballroom-full":
      return "The ballroom has filled with water.";
    case "bow-under":
      return "Not enough air is left. She's sinking.";
    case "stern-under":
      return "She slips under the waves, upside down.";
    case "bow-lands":
      return `She rests upside down on the ocean floor, ${depth} down.`;
    case "sheltered":
      return variant === "ahead"
        ? "She rides over the wave."
        : "She stands up again!";
    // No sound of boats, rockets or steam; nobody aboard to show. Her
    // lights flicker only as the sea takes her, and her stern lands with
    // her bow.
    case "explosion":
    case "steam-start":
    case "steam-stop":
    case "rocket":
    case "boat-lowered":
    case "last-boat":
    case "forecastle-under":
    case "bridge-under":
    case "funnel-falls":
    case "lights-flicker":
    case "breakup":
    case "stern-lands":
    case "floating-steady":
    case "hatch-fails":
    case "radio":
    case "torpedo-hit":
    case "aground":
    default:
      return null;
  }
}

/**
 * The Queen Mary's giant wave's captions (her R6, R10), for her or any
 * ship in her wave: the wave striking her right side, her lean at its
 * furthest (the run's own number), her roll back upright, the gale blowing
 * on, and "She made it!". Plain and exciting; no blame; nobody in danger.
 * A ship the wave sends under (the Edmund Fitzgerald's hatches) gets plain
 * words for that too.
 */
function giantWaveCaption(
  e: Pick<CaptionEvent, "kind" | "index">,
  ship: ShipSpec,
  ctx: CaptionContext
): string | null {
  const variant = ctx.wave?.variant ?? "real";
  if (isToyMoment(e.kind)) return toyMomentCaption(e.kind, e.index);
  if (isToyStorm(ship)) {
    const spilled = ship.id === "tokio" && !ship.lashed && variant === "real";
    const own = toyWaveCaption(e.kind, ship, spilled);
    if (own) return own;
  }
  const lean = Math.round(leanFromUpright(ctx.listDeg ?? 0));
  const side = (ctx.listDeg ?? -1) < 0 ? "left" : "right";
  switch (e.kind) {
    case "collision":
      if (variant === "smaller") return "The wave crashes into her right side!";
      if (variant === "ahead")
        return "The giant wave meets her bow. Up she climbs!";
      return "CRASH! The giant wave slams into her right side!";
    case "leans-most":
      if (lean >= 90) return `She rolls right past her side, ${lean}° over!`;
      if (lean >= FAR_OVER_DEG)
        return `She leans ${lean}° over to her ${side}! Her decks are as steep as a slide.`;
      return `She leans ${lean}° to her ${side}, then rocks back.`;
    case "rolling":
      return "She's rolling over…";
    case "on-her-side":
      return "She's on her side…";
    case "rolls-back":
      return "Slowly, slowly, she rolls back upright!";
    case "steams-on":
      return `The worst is over. She ${goesNow(ship)} on through the gale toward Scotland.`;
    case "sheltered":
      return ship.id === "mary"
        ? "She made it! The Queen Mary sails on to Scotland."
        : "She made it through the giant wave!";
    case "hatch-fails":
      return "A hatch cover gives way, and the sea pours in.";
    case "lights-out":
      return "Her lights go out.";
    case "capsized":
      return "She's upside down!";
    case "bow-under":
      return "Too much sea has come in. She's sinking.";
    case "stern-under":
      return "She slips under the waves.";
    case "bow-lands":
      return `She rests on the ocean floor, ${ship.seaDepthM.toLocaleString("en-US")} metres down.`;
    default:
      return null;
  }
}

/** What the track says about the run at an event's time (for its caption). */
export function captionContext(
  track: SimTrack | null,
  t: number,
  event?: CaptionEvent
): CaptionContext {
  if (!track) return {};
  const ctx: CaptionContext = {
    sternUnder: track.events.some(
      (e) => e.kind === "stern-under" && e.t <= t + 0.01
    ),
    sunk: track.sankAtT !== null && track.sankAtT <= t + 0.5,
    endsFloated: track.outcome === "floated",
    aground: track.events.some((e) => e.kind === "aground"),
    restListDeg: Math.abs(track.frames[track.frames.length - 1]?.listDeg ?? 0),
    lightsOut: track.events.some(
      (e) => e.kind === "lights-out" && e.t < t - 0.01
    ),
  };
  const f = frameAt(track, t);
  if (f) {
    ctx.trimDeg = f.trimDeg;
    ctx.onFloor = f.groundedParts.length > 0;
    ctx.listDeg = f.listDeg;
  }
  if (event)
    ctx.first = track.events.find((e) => e.kind === event.kind) === event;
  return ctx;
}

/** The track's last frame at or before shown time t (null: none yet). */
function frameAt(
  track: SimTrack,
  t: number
): SimTrack["frames"][number] | null {
  const fr = track.frames;
  let lo = 0;
  let hi = fr.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (fr[mid].t <= t + 0.01) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found >= 0 ? fr[found] : null;
}

/** A caption with its clock ("12:45 AM — The first lifeboat is lowered."). */
export function captionFor(
  e: CaptionEvent,
  ship: ShipSpec = titanic,
  ctx: CaptionContext = {}
): string | null {
  const text = captionText(e, ship, ctx);
  return text ? `${storyClockText(ship, e.realT)} — ${text}` : null;
}

export type MarkKind =
  | "iceberg"
  | "aground"
  | "rocket"
  | "boat"
  | "lights"
  | "break"
  | "sinks"
  | "afloat"
  | "hatch"
  | "shelter"
  | "torpedo"
  | "capsized"
  | "bomb"
  | "rescue"
  | "wave"
  | "gust"
  | "sandbar"
  | "snag"
  | "icecream"
  | "ports"
  | "fire";

export interface TimelineMark {
  kind: MarkKind;
  /** Shown time to jump to. */
  t: number;
  realT: number;
  label: string;
}

const MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  rocket: ["rocket", "First rocket"],
  "boat-lowered": ["boat", "First lifeboat"],
  "lights-out": ["lights", "Lights out"],
  breakup: ["break", "Breaks in two"],
  "stern-under": ["sinks", "Sinks"],
  "floating-steady": ["afloat", "Stays afloat"],
  "hatch-fails": ["hatch", "A hatch cover gives way"],
  // Her own shelter's name stands in for this (`timelineMarks`).
  sheltered: ["shelter", "She made it"],
  "torpedo-hit": ["torpedo", "Torpedo"],
  aground: ["aground", "Stern on the rocks"],
  capsized: ["capsized", "Upside down"],
};

/**
 * The river crash's marks (the American Heritage's afternoon, R13): her
 * touching the river bed at the wharf (the sim's `aground`), not "Stern
 * on the rocks"; "Stays afloat" only for a run that ends afloat (resting
 * on the river bed is not).
 */
function riverMarkOf(
  kind: SimEvent["kind"],
  track: Pick<SimTrack, "outcome">
): [MarkKind, string] | undefined {
  if (kind === "aground") return ["aground", "On the river bed"];
  if (kind === "floating-steady")
    return track.outcome === "floated" ? MARK_OF[kind] : undefined;
  return MARK_OF[kind];
}

/**
 * A fire's marks (R9, R10): her roll past 45° (the sim's `aground`) is
 * "Rolls over"; her lights. Her rest on the mud (`floating-steady`) is
 * not "Stays afloat", so it has none.
 */
const FIRE_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  "lights-out": ["lights", "Lights out"],
  aground: ["capsized", "Rolls over"],
};

/**
 * Adrift's marks (the Carnival Triumph's story): her lights at the fire
 * and her shelter, Mobile. No "Stays afloat" (her end is the shelter).
 */
const ADRIFT_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  "lights-out": ["lights", "Lights out"],
  sheltered: ["shelter", "Mobile, Alabama"],
};

/**
 * The car fire's marks (the Felicity Ace's story): her crew away (her
 * lights go out as they leave), her sinking, or (a What if) the port or
 * the lee she reached, by her shelter's name.
 */
const CAR_FIRE_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> =
  {
    "lights-out": ["boat", "Everyone is off, safe"],
    breakup: ["break", "Breaks in two"],
    "stern-under": ["sinks", "Sinks"],
    sheltered: ["shelter", "She made it"],
  };

/**
 * The ice's marks (the Endurance's month in the pack): her boats onto the
 * ice, her stern light going out, and her sinking (or staying afloat).
 */
const CRUSHED_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  "boat-lowered": ["boat", "Boats onto the ice"],
  "lights-out": ["lights", "Her light goes out"],
  "stern-under": ["sinks", "Sinks"],
  "floating-steady": ["afloat", "Stays afloat"],
  // Her What if (R8): the open water (her shelter's name).
  sheltered: ["shelter", "Open water"],
};

/**
 * The wind's marks (the Vasa's afternoon): her sinking, or her sailing on
 * (her shelter's name); the gusts and the sea coming in come from her
 * moments (`gustMarks`).
 */
const GUST_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  "stern-under": ["sinks", "Sinks"],
  capsized: ["capsized", "Upside down"],
  sheltered: ["shelter", "She made it"],
};

/**
 * The sandbar's marks (the Queen Anne's Revenge's evening): the crunch, the
 * boats, and her end. "At the sandbar" for a What if that opens nothing.
 */
const BAR_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  collision: ["sandbar", "At the sandbar"],
  "boat-lowered": ["boat", "Everybody gets off"],
  "lights-out": ["lights", "Lights out"],
  "stern-under": ["sinks", "Sinks"],
  sheltered: ["shelter", "Safe"],
};

/** The snag's marks (the Arabia's evening): the tree, the boats, her end. */
const SNAG_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  collision: ["snag", "At the hidden tree"],
  "boat-lowered": ["boat", "Boats to the shore"],
  "lights-out": ["lights", "Lights out"],
  "stern-under": ["sinks", "Sinks"],
  sheltered: ["shelter", "Safe"],
};

/** The hot day's marks (the Ice Cream Ship's). */
const MELT_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  collision: ["icecream", "The first drip"],
  "boat-lowered": ["boat", "Everybody gets off"],
  "stern-under": ["sinks", "Sinks"],
  sheltered: ["shelter", "Safe"],
};

/** The kraken's run (`kraken/`): the boats, and how it ends. */
const KRAKEN_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  "boat-lowered": ["boat", "Everybody gets off"],
  "stern-under": ["sinks", "Sinks"],
  sheltered: ["shelter", "The kraken is gone"],
};

/** "First gust", "Second gust", … */
const GUST_ORDINALS = ["First", "Second", "Third", "Fourth"];

/**
 * The wind's marks (the Vasa's afternoon, or a ship in it): each gust
 * that blew, the sea first coming in (her gunports, for her), and her
 * sinking or sailing on (her shelter's name), in time order.
 */
function gustMarks(
  track: SimTrack,
  ship: Pick<ShipSpec, "clockStartS" | "id" | "cause"> &
    Partial<
      Pick<ShipSpec, "shelter" | "seaDepthM" | "clockLapse" | "clockDate">
    >
): TimelineMark[] {
  const out: TimelineMark[] = [];
  const add = (kind: MarkKind, name: string, t: number, realT: number) =>
    out.push({
      kind,
      t,
      realT,
      label: `${name}, ${storyClockText(ship, realT)}`,
    });
  for (const m of gustMoments(track, ship)) {
    if (m.kind === "gust") {
      const n = GUST_ORDINALS[m.index ?? 0] ?? "Another";
      add("gust", `${n} gust`, m.t, m.realT);
    } else if (m.kind === "sea-in")
      add(
        "ports",
        ship.id === "vasa" ? "Sea through the gunports" : "The sea comes in",
        m.t,
        m.realT
      );
  }
  const seen = new Set<MarkKind>();
  for (const e of track.events) {
    const m = GUST_MARK_OF[e.kind];
    if (!m || seen.has(m[0])) continue;
    seen.add(m[0]);
    const name = e.kind === "sheltered" ? (ship.shelter?.name ?? m[1]) : m[1];
    add(m[0], name, e.t, e.realT);
  }
  return out.sort((a, b) => a.t - b.t);
}

/**
 * The giant wave's marks (the Queen Mary's afternoon, her R6): the wave
 * and her riding it out ("She made it", the sim's `sheltered` once she is
 * steady again: not Whitefish Bay); a ship the wave sends under sinks.
 */
const GIANT_WAVE_MARK_OF: Partial<
  Record<SimEvent["kind"], [MarkKind, string]>
> = {
  collision: ["wave", "Giant wave"],
  sheltered: ["shelter", "She made it"],
  "lights-out": ["lights", "Lights out"],
  "hatch-fails": ["hatch", "A hatch cover gives way"],
  capsized: ["capsized", "Upside down"],
  "stern-under": ["sinks", "Sinks"],
};

/**
 * An air raid's marks (spec R9): the big bomb; her rest on the harbour
 * bottom (her stern landing); "Stays afloat" when the bomb misses. No
 * lights in daylight.
 */
/**
 * The airstrike's marks (the Lexington's day, or a ship in it): the
 * planes' attack, the first big blast (12:47 PM), abandon ship, the
 * Phelps's first torpedo, and her end: sunk, afloat at midnight (not
 * sunk that evening) or back with the fleet (no blasts).
 */
function strikeMarkOf(
  e: Pick<SimEvent, "kind" | "index">
): [MarkKind, string] | undefined {
  switch (e.kind) {
    case "collision":
      return ["bomb", "Planes attack"];
    case "explosion":
      return (e.index ?? 0) === LEX_EXPLOSION.firstBlast
        ? ["fire", "Big blast"]
        : (e.index ?? 0) === LEX_EXPLOSION.firstPhelps
          ? ["torpedo", "The Phelps"]
          : undefined;
    case "boat-lowered":
      return ["boat", "Abandon ship"];
    case "stern-under":
      return ["sinks", "Sinks"];
    case "floating-steady":
      return ["afloat", "Stays afloat"];
    case "sheltered":
      return ["shelter", "Back with the fleet"];
    default:
      return undefined;
  }
}

const BOMB_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  "torpedo-hit": ["bomb", "Big bomb"],
  "stern-lands": ["sinks", "On the bottom"],
  "floating-steady": ["afloat", "Stays afloat"],
  capsized: ["capsized", "Rolls over"],
};

/**
 * The Andrea Doria's marks (her spec's R11): her low side's boats going
 * down, her sinking (or staying afloat); the Île de France and her roll
 * onto her side come from her moments (`doriaMarks`). No lights mark:
 * they go out in the morning daylight.
 */
const DORIA_MARK_OF: Partial<Record<SimEvent["kind"], [MarkKind, string]>> = {
  "boat-lowered": ["boat", "Boats go down"],
  "stern-under": ["sinks", "Sinks"],
  "floating-steady": ["afloat", "Stays afloat"],
  capsized: ["capsized", "Upside down"],
};

/**
 * Her story's marks: her events', the Île de France arriving and her roll
 * onto her side (the first frame past `STORSTAD_SIDE_DEG`), in time
 * order, none past where her story ends. Nothing when the ships pass.
 */
function doriaMarks(
  track: SimTrack,
  ship: Pick<ShipSpec, "clockStartS"> &
    Partial<
      Pick<
        ShipSpec,
        "cause" | "id" | "story" | "rammer" | "clockLapse" | "clockDate"
      >
    >
): TimelineMark[] {
  if (passesBy(ship)) return [];
  const out: TimelineMark[] = [];
  const seen = new Set<MarkKind>();
  const end = storyEndT(track, true) ?? Infinity;
  const gone = track.sankAtT ?? Infinity;
  const add = (kind: MarkKind, name: string, t: number, realT: number) => {
    if (seen.has(kind) || t > end) return;
    seen.add(kind);
    out.push({
      kind,
      t,
      realT,
      label: `${name}, ${storyClockText(ship, realT)}`,
    });
  };
  for (const e of track.events) {
    const m = DORIA_MARK_OF[e.kind];
    if (m) add(m[0], m[1], e.t, e.realT);
  }
  const ile = track.frames.find((f) => f.t >= DORIA_TIMES.ileDeFrance);
  if (ile && ile.t < gone) add("rescue", "Île de France", ile.t, ile.realT);
  const side = track.frames.find(
    (f) => leanFromUpright(f.listDeg) >= STORSTAD_SIDE_DEG
  );
  if (side) add("capsized", "Rolls over", side.t, side.realT);
  return out.sort((a, b) => a.t - b.t);
}

/**
 * A torpedo this long after the first event earns its own mark (the
 * Carpathia's 10:50 AM torpedo, after the long wait); hits seconds apart
 * at the start sit on the start of the bar.
 */
export const LATE_HIT_MARK_S = 600;

/** The timeline's event icons: the first of each kind, in time order. */
export function timelineMarks(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "clockStartS"> &
    Partial<
      Pick<
        ShipSpec,
        | "shelter"
        | "cause"
        | "id"
        | "story"
        | "rammer"
        | "clockLapse"
        | "clockDate"
        | "kraken"
      >
    > = titanic
): TimelineMark[] {
  if (!track) return [];
  if (isDoriaStory(ship)) return doriaMarks(track, ship);
  if (ship.cause === "gust")
    return gustMarks(track, {
      ...ship,
      id: ship.id ?? "vasa",
      cause: "gust",
    });
  const seen = new Set<MarkKind>();
  const out: TimelineMark[] = [];
  const river = ship.cause === "collision" && isRiverCrash(ship);
  for (const e of track.events) {
    const m = isGiantWave(ship)
      ? GIANT_WAVE_MARK_OF[e.kind]
      : ship.cause === "fire"
        ? FIRE_MARK_OF[e.kind]
        : ship.cause === "adrift"
          ? ADRIFT_MARK_OF[e.kind]
          : ship.cause === "carfire"
            ? CAR_FIRE_MARK_OF[e.kind]
            : ship.cause === "crushed"
              ? CRUSHED_MARK_OF[e.kind]
              : ship.cause === "sandbar"
                ? (ship.kraken ? KRAKEN_MARK_OF : BAR_MARK_OF)[e.kind]
                : ship.cause === "snag"
                  ? SNAG_MARK_OF[e.kind]
                  : ship.cause === "melt"
                    ? MELT_MARK_OF[e.kind]
                    : ship.cause === "bomb"
                      ? BOMB_MARK_OF[e.kind]
                      : ship.cause === "airstrike"
                        ? strikeMarkOf(e)
                        : river
                          ? riverMarkOf(e.kind, track)
                          : MARK_OF[e.kind];
    if (!m || seen.has(m[0])) continue;
    if (
      e.kind === "torpedo-hit" &&
      ship.cause !== "bomb" &&
      e.t < LATE_HIT_MARK_S
    )
      continue;
    seen.add(m[0]);
    // Her shelter's own name (Cowes Roads, Whitefish Bay). A wave ship
    // with none (the Poseidon, out on the open sea) rode the wave out:
    // what she did, as her end says.
    const name =
      e.kind !== "sheltered" || isGiantWave(ship)
        ? m[1]
        : (ship.shelter?.name ??
          (ship.cause === "wave" ? rideOutMark(track) : m[1]));
    out.push({
      kind: m[0],
      t: e.t,
      realT: e.realT,
      label: `${name}, ${storyClockText(ship, e.realT)}`,
    });
  }
  // The snag: where she sits down on the river's bed.
  if (ship.cause === "snag") {
    const m = snagMoments(track, {
      id: ship.id ?? "arabia",
      cause: "snag",
    }).find((e) => e.kind === "snag-settles");
    if (m)
      out.push({
        kind: "aground",
        t: m.t,
        realT: m.realT,
        label: `On the river bed, ${storyClockText(ship, m.realT)}`,
      });
    out.sort((a, b) => a.t - b.t);
  }
  // The sandbar: her mast coming down, and where she sits down.
  if (ship.cause === "sandbar" && !ship.kraken) {
    const bar = barMoments(track, {
      id: ship.id ?? "revenge",
      cause: "sandbar",
    });
    for (const m of bar) {
      const mark: [MarkKind, string] | null =
        m.kind === "bar-mast"
          ? ["break", "The mast falls"]
          : m.kind === "bar-settles"
            ? ["aground", "Down in the shallows"]
            : null;
      if (mark)
        out.push({
          kind: mark[0],
          t: m.t,
          realT: m.realT,
          label: `${mark[1]}, ${storyClockText(ship, m.realT)}`,
        });
    }
    out.sort((a, b) => a.t - b.t);
  }
  // The salvors' tugs coming, the long fire's one turning point.
  if (ship.cause === "carfire") {
    const tugs = carFireMoments(track, ship as Pick<ShipSpec, "cause">).find(
      (m) => m.kind === "cars-tugs"
    );
    if (tugs)
      out.push({
        kind: "rescue",
        t: tugs.t,
        realT: tugs.realT,
        label: `Tugboats arrive, ${storyClockText(ship, tugs.realT)}`,
      });
    out.sort((a, b) => a.t - b.t);
  }
  return out;
}

/**
 * Lays marks in rows so their icons do not overlap: `minGap` is the least
 * fraction of the timeline between two icons in a row. Marks with a higher
 * `priority` are placed first (the end of the story wins over the lights
 * going out when they crowd together); then the rest in time order. Returns
 * the row (0 or 1) for each mark, or -1 to fold it into its neighbour.
 */
export function markRows(
  fractions: readonly number[],
  minGap: number,
  priority: readonly number[] = [],
  maxRows: 1 | 2 = 2
): number[] {
  const order = fractions.map((_, i) => i);
  // Stable: equal priorities keep time order.
  order.sort((a, b) => (priority[b] ?? 0) - (priority[a] ?? 0) || a - b);
  const placed: number[][] = [[], []];
  const rows = fractions.map(() => -1);
  for (const i of order) {
    const f = fractions[i];
    for (let r = 0; r < maxRows; r += 1) {
      if (placed[r].every((g) => Math.abs(f - g) >= minGap)) {
        placed[r].push(f);
        rows[i] = r;
        break;
      }
    }
  }
  return rows;
}

/** Which icons win a crowded spot: the end of the story first. */
export const MARK_PRIORITY: Record<MarkKind, number> = {
  sinks: 3,
  aground: 3,
  afloat: 3,
  shelter: 3,
  break: 2,
  hatch: 1,
  torpedo: 2,
  capsized: 2,
  bomb: 2,
  rescue: 2,
  wave: 2,
  gust: 2,
  sandbar: 2,
  snag: 2,
  icecream: 2,
  ports: 2,
  fire: 2,
  iceberg: 1,
  rocket: 1,
  boat: 1,
  lights: 0,
};

/**
 * Where the story ends (shown s), once the run is done: the moment she
 * stopped taking water if she floats (the run then just holds her pose to
 * 6:00 AM), otherwise the last frame (both halves at rest on the floor).
 */
export function storyEndT(
  track: SimTrack | null,
  done: boolean
): number | null {
  if (!track || !done || track.frames.length === 0) return null;
  const last = track.frames[track.frames.length - 1].t;
  if (track.outcome === "floated") {
    const steady = track.events.find((e) => e.kind === "floating-steady");
    return Math.min(last, steady ? steady.t + 20 : last);
  }
  return last;
}

/**
 * Where a run's story ends: hers (`storyEndT`), or in a ram run the later
 * of hers and her rammer's (R19), so a rammer still afloat on screen is
 * never called sunk before she is. Null until the run is done.
 */
export function runEndT(
  track: SimTrack | null,
  rammerTrack: SimTrack | null,
  done: boolean
): number | null {
  const end = storyEndT(track, done);
  if (end === null || !rammerTrack) return end;
  const theirs = storyEndT(rammerTrack, done);
  return theirs === null ? end : Math.max(end, theirs);
}

/**
 * True at the run's end (`runEndT`), where the end card shows: a hair
 * before it counts, as the last tick may stop there.
 */
export function isAtRunEnd(s: {
  track: SimTrack | null;
  rammerTrack: SimTrack | null;
  done: boolean;
  t: number;
  /** The big ship that comes after it (1.84): the end is hers then. */
  rescue?: RescueTime | null;
}): boolean {
  const end = runEndT(s.track, s.rammerTrack, s.done);
  return end !== null && s.t >= Math.max(end, s.rescue?.to ?? 0) - 0.05;
}

/** The ending to record: sank in one piece, broke in two, floated or ran aground. */
export function outcomeOf(track: SimTrack): OutcomeId {
  if (track.outcome === "floated") return "floated";
  // A rocks ship that rests on the rocks (a rule, not a sinking).
  if (track.outcome === "aground") return "aground";
  // A wave ship still afloat keel up when her night ends.
  if (track.outcome === "capsized") return "capsized";
  return track.brokeAtT !== null ? "broke-in-two" : "sank";
}

/**
 * Ruling R16: no "New ending found!" badge on the Fitzgerald's real run
 * (a 1975 loss with all hands and living families: not a prize). Her
 * What-if endings, and every other ship's, keep the badge.
 */
export const NO_BADGE_REAL_RUN: readonly ShipId[] = ["fitzgerald"];

/** Whether the end card shows "New ending found!" for this run. */
export function showsNewEnding(
  ship: ShipId,
  mode: "real" | "whatif",
  isNew: boolean
): boolean {
  return isNew && !(mode === "real" && NO_BADGE_REAL_RUN.includes(ship));
}

export interface EndWords {
  outcome: OutcomeId;
  title: string;
  lines: string[];
}

/** Optional facts about the run for the end card. */
export interface EndContext {
  /** Whether her portholes were open (torpedo ships; default true). */
  portholesOpen?: boolean;
  /** How many torpedoes hit (torpedo ships; default one). */
  hits?: number;
  /** The What-if storm (storm ships; default "real"). */
  storm?: "real" | "calmer" | "worse";
  /** Shown seconds of the first hit (`firstHitS`; default 0). */
  firstHitS?: number;
  /** Mine ships: every watertight door shut (default false). */
  doorsClosed?: boolean;
  /** Mine ships: her engines stopped at the mine, no run for the shore. */
  enginesStopped?: boolean;
  /** Mine ships: the mine at her real spot and nowhere else; collision
   *  ships: her real holes and no others (default false). */
  realSpot?: boolean;
  /** Rocks ships: blown out to sea by the wind (the What-if toggle). */
  toSea?: boolean;
  /** Fire ships: how much water the firefighters poured (default "real"). */
  fireWater?: "little" | "real" | "lot";
  /** Fire ships: her sea cocks were opened (default false). */
  seaCocks?: boolean;
  /** The Storstad crash: the rammer kept her bow in the hole (the What-if
   *  toggle "Storstad backs out" off; default false). */
  bowStays?: boolean;
  /** The Andrea Doria's What if: her deep tanks filled with sea water
   *  (default false: empty, the real night). */
  tanksFull?: boolean;
  /** The run's holes in her hull (a giant's double hull note; default
   *  her real night's). */
  openings?: readonly Opening[];
  /** Wave ships: the What-if wave (default "real"). */
  wave?: WaveVariant;
  /** The wind (the Vasa's): her extra ballast stowed (default false). */
  ballast?: boolean;
  /** The wind (the Vasa's): the gusts blew (default true). */
  gusts?: boolean;
  /** The airstrike (the Lexington's): her fuel lines emptied and filled
   *  with CO2 (default false). */
  fuelPurged?: boolean;
  /** The airstrike: the planes' torpedoes hit her (default true). */
  aerialTorpedoes?: boolean;
  /** The airstrike: her escort's torpedoes sank her (default true). */
  scuttle?: boolean;
  /** The car fire (the Felicity Ace's): calm seas on her last morning
   *  under tow (default false: rough, as it was). */
  calmTow?: boolean;
  /** The sandbar (the Queen Anne's Revenge's): in at high tide, slowly, or
   *  around it (each default false). */
  highTide?: boolean;
  slowIn?: boolean;
  steerClear?: boolean;
}

/**
 * Mine ships: how long after the mine she really sank (s), for the Run
 * for Kea lesson: the Britannic 55 minutes [WP] (her sim's 54:01).
 */
const REAL_SANK_S: Partial<Record<ShipId, number>> = { britannic: 55 * 60 };
/** How close to it a run with only her engines stopped counts as "little". */
const LITTLE_S = 120;

/**
 * Run for Kea off and nothing else changed from her real morning, and she
 * sank within LITTLE_S of the real time (R20b: her way was mostly off by
 * 8:18, so stopping her engines changes her end by seconds): the card names
 * what mattered (Task 2b).
 */
const ENGINES_LESSON =
  "Stopping her engines changed little. Her open portholes and the door that did not shut mattered most.";
function enginesLesson(ship: ShipSpec, at: number, ctx: EndContext): string[] {
  const real = REAL_SANK_S[ship.id];
  const onlyEngines =
    ship.cause === "mine" &&
    ctx.enginesStopped === true &&
    ctx.realSpot === true &&
    (ctx.hits ?? 1) === 1 &&
    ctx.portholesOpen !== false &&
    ctx.doorsClosed !== true;
  return onlyEngines && real !== undefined && Math.abs(at - real) <= LITTLE_S
    ? [ENGINES_LESSON]
    : [];
}

/** The end card's name for a ship, where it differs (R1: "HMHS Britannic"). */
const END_NAME: Partial<Record<ShipId, string>> = {
  britannic: "HMHS Britannic",
};

/** "her portholes shut, her doors closed and her engines stopped". */
function andList(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/**
 * A rocks ship's ends (the Costa Concordia's): her rest on the rocks (on
 * her side when she leans far, else leaning), her stay afloat, her safe
 * sail past the island when nothing opens, and, blown out to sea, her
 * sinking by the stern. Calm: nothing of who steered her.
 */
function rocksEnd(
  track: SimTrack,
  ship: ShipSpec,
  holes: number,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  if (outcome === "floated") {
    if (holes === 0)
      return {
        outcome,
        title: "She sailed safely past the island.",
        lines: [
          "With no tear in her side, her engines kept running and she never touched the rocks.",
          "On the real night a rock tore open her left side, and five of her rooms filled with water.",
        ],
      };
    return {
      outcome,
      title: "She stayed afloat.",
      lines: [
        "The water stayed in the rooms the rocks opened, and she floated on.",
        "On the real night the rock opened five of her rooms at once. Her power failed, and the wind pushed her back onto the rocks.",
      ],
    };
  }
  if (outcome === "aground") {
    const rest = track.events.find((e) => e.kind === "floating-steady");
    const at = rest?.realT ?? track.endT;
    const list = Math.abs(track.frames[track.frames.length - 1]?.listDeg ?? 0);
    const when = `at ${storyClockText(ship, at)}, ${durationWords(at)} after the rocks`;
    const onSide = list >= 45;
    return {
      outcome,
      title: onSide
        ? "She lies on her side by the harbour."
        : "She ran aground by the harbour.",
      lines: [
        onSide
          ? `She came to rest on her side by Giglio's harbour ${when}.`
          : `She came to rest on the rocks by Giglio's harbour ${when}, leaning ${Math.round(list)}\u00b0.`,
        "The sea there is shallow and rocky, so she rested on the bottom instead of sinking.",
      ],
    };
  }
  // Sank (blown out to sea, or any run that went under): she sank by the
  // stern, and nothing held her up as the rocks did by the harbour.
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const sunk = `she sank by the stern at ${storyClockText(ship, at)}, ${durationWords(at)} after the rocks.`;
  return {
    outcome,
    title: ctx.toSea ? "Blown out to sea, she sank." : "She sank.",
    lines: [
      ctx.toSea ? `Out in the open sea ${sunk}` : `Out of her depth, ${sunk}`,
      "Nothing there held her up, as the rocks did by the harbour.",
    ],
  };
}

/** A mine ship's floating end (the Britannic's What if). */
function mineAfloat(
  track: SimTrack,
  ship: ShipSpec,
  ctx: EndContext
): EndWords {
  const mines = (ctx.hits ?? 1) > 1 ? "the mines" : "the mine";
  const safe = track.events.find((e) => e.kind === "sheltered");
  const fixes = [
    ...(ctx.portholesOpen === false ? ["her portholes shut"] : []),
    ...(ctx.doorsClosed ? ["her doors closed"] : []),
    ...(ctx.enginesStopped ? ["her engines stopped"] : []),
  ];
  const held =
    fixes.length > 0
      ? `With ${andList(fixes)}, the water stayed in the rooms ${mines} opened, and she floated on.`
      : `The water stayed in the rooms ${mines} opened, and she floated on.`;
  const lesson =
    "She was built to float with six of her front compartments full of water. On the real morning, open portholes and a watertight door that did not shut let the sea into more of her.";
  if (safe) {
    const at = storyClockText(ship, safe.realT).replace(" ", "\u00a0");
    return {
      outcome: "floated",
      title: "She reached Kea.",
      lines: [
        `She reached the shore of the island of Kea at ${at} and was safe there.`,
        lesson,
      ],
    };
  }
  return {
    outcome: "floated",
    title: "She stayed afloat.",
    lines: [held, lesson],
  };
}

/** "93 m (305 feet)" for a shallow sea, "3,800 m (2.4 miles)" for a deep one. */
function depthWords(seaDepthM: number): string {
  const m = seaDepthM.toLocaleString("en-US");
  if (seaDepthM >= 1609.344) {
    return `${m} m (${(seaDepthM / 1609.344).toFixed(1)} miles)`;
  }
  // No break inside "93 m" or "305 feet".
  return `${m}\u00a0m (${Math.round(seaDepthM / 0.3048).toLocaleString("en-US")}\u00a0feet)`;
}

/** She leaned this far or less: the wave only rocked her (degrees). */
const RODE_OVER_DEG = 15;

/**
 * A wave ship's end mark when she rides the wave out (the Poseidon's, as
 * `waveEnd` words it): she stood up again, or the wave went under her.
 */
function rideOutMark(track: Pick<SimTrack, "frames">): string {
  return track.frames.some((f) => leanFromUpright(f.listDeg) > RODE_OVER_DEG)
    ? "Stands up again"
    : "Rides over the wave";
}

/**
 * A wave ship's ends (the Poseidon's), from the run's own outcome and
 * times, never from the wave chosen: she sank keel up after floating on
 * her trapped air, she was still floating upside down when the night
 * ended, she leaned far over and stood up again, or the wave went under
 * her. Calm: no people, no deaths.
 */
function waveEnd(
  track: SimTrack,
  ship: ShipSpec,
  outcome: OutcomeId
): EndWords {
  if (outcome === "floated") {
    const far = track.frames.some(
      (f) => leanFromUpright(f.listDeg) > RODE_OVER_DEG
    );
    return far
      ? {
          outcome,
          title: "She leaned far over, then stood up again.",
          lines: [
            "The wave pushed her far over, but she swung back upright.",
            "On the real night the giant wave was taller still. It rolled her all the way over.",
          ],
        }
      : {
          outcome,
          title: "She rode over the wave.",
          lines: [
            "The wave hardly leaned her, so it only lifted her.",
            "On the real night the giant wave hit her side. That rolled her right over.",
          ],
        };
  }
  if (outcome === "capsized") {
    const last = track.frames[track.frames.length - 1];
    const endAt = last?.realT ?? track.endT;
    return {
      outcome,
      title: "Upside down, she was still floating.",
      lines: [
        `Air caught inside her was still holding her up at ${storyClockText(ship, endAt)}, like a cup pushed upside down into the bath.`,
      ],
    };
  }
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const up = track.events.find((e) => e.kind === "capsized");
  const when = storyClockText(ship, at);
  const depth = `${ship.seaDepthM.toLocaleString("en-US")} metres`;
  return {
    outcome,
    title: up
      ? `Upside down, she floated for ${durationWords(at - up.realT)}, then sank at ${when}.`
      : `She sank at ${when}.`,
    lines: [
      "Air caught inside her held her up, like a cup pushed upside down into the bath. As it leaked out, the sea took its place and she went down.",
      `She rests upside down on the ocean floor, ${depth} down.`,
    ],
  };
}

/** Her reported lean in the giant wave (deg): "listed briefly about 52
 *  degrees" [WP-RW], a retold account, not a log reading (her spec). */
export const MARY_REPORTED_LEAN_DEG = 52;
/** Where she reached Scotland (her spec's ruling: Gourock, where her
 *  crossings ran to and whence she sailed on 23 December 1942 [OLM]). */
const MARY_LANDFALL =
  "She steamed on, and a couple of days later she reached Gourock, on the River Clyde in Scotland.";

/**
 * The Queen Mary's own end (her R6): she always rides the wave out (her
 * hull is tight, R5), so "She made it!" with the run's own lean beside the
 * reported 52° (the game's physics against what those aboard said; never
 * "a few degrees more and she would have capsized": her righting lever
 * still rises at 70°). Her What ifs say what the other wave did.
 */
function giantWaveEnd(
  track: SimTrack,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const lean = Math.round(mostLean(track));
  const wave = ctx.wave ?? "real";
  const reported = `The troops and crew aboard said she leaned about ${MARY_REPORTED_LEAN_DEG}°. Nobody could measure it exactly: this game works her lean out from the wave and her shape.`;
  if (lean >= FAR_OVER_DEG)
    return {
      outcome,
      title: "She made it!",
      lines: [
        `The giant wave leaned her ${lean}° over to her left side, and then she rolled slowly back upright.`,
        reported,
        MARY_LANDFALL,
      ],
    };
  return {
    outcome,
    title: "She made it!",
    lines: [
      wave === "ahead"
        ? `The wave came at her bow, so she climbed up and over it, leaning only ${lean}°.`
        : `A wave half as tall leaned her only ${lean}°, and she rocked back upright.`,
      `On the real afternoon the giant wave hit her right side and leaned her far over: about ${MARY_REPORTED_LEAN_DEG}°, said those aboard.`,
      MARY_LANDFALL,
    ],
  };
}

/** How far she leaned at most in the run (degrees from upright). */
function mostLean(track: SimTrack): number {
  let most = 0;
  for (const f of track.frames)
    most = Math.max(most, leanFromUpright(f.listDeg));
  return most;
}

/** The end card title of the fire's real night (R10). */
export const FIRE_ROLLED_TITLE = "She rolled over at the pier";
/** The end card title of a fire run that settles upright on the mud (R17). */
export const FIRE_UPRIGHT_TITLE = "She sat down on the river bottom, upright";

/**
 * A fire ship's ends (the Normandie's fire at Pier 88, R10, R17), from the
 * run's own outcome and lean, never from the choices: she rolled over onto
 * her side in the mud, she sat down on the river bottom upright, or she
 * stayed upright at the pier. Plain words: an accident; never "sank".
 */
function fireEnd(
  track: SimTrack,
  ship: ShipSpec,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const real =
    "On the real night the firefighters poured so much water on her top decks that she rolled over onto her side.";
  if (outcome === "floated")
    return {
      outcome,
      title: "She stayed upright at the pier!",
      lines: [
        ctx.fireWater === "little"
          ? "With less water poured on her, not enough pooled up high to roll her over."
          : "Not enough water pooled up high on one side to roll her over.",
        real,
      ],
    };
  const rolled = mostLean(track) >= ROLLED_DEG;
  if (!rolled)
    return {
      outcome,
      title: FIRE_UPRIGHT_TITLE,
      lines: [
        ctx.seaCocks
          ? "With her sea cocks open, the river filled her bottom. She sat down on the mud of the river bottom, upright, so she could not roll over."
          : "The water made her so heavy that she sat down on the mud of the river bottom, upright.",
        "That was her designer's idea on the real night: set her down upright on the river bottom.",
      ],
    };
  const over = track.events.find((e) => e.kind === "aground");
  const at = storyClockText(ship, over?.realT ?? track.endT).replace(
    " ",
    "\u00a0"
  );
  return {
    outcome,
    title: FIRE_ROLLED_TITLE,
    lines: [
      ctx.fireWater === "lot"
        ? "The firefighters poured even more water on her top decks, and it pooled up high on one side."
        : "The firefighters poured so much water on her top decks that it pooled up high on one side.",
      `She leaned over more and more, and at ${at} she rolled onto her side in the shallow river mud.`,
    ],
  };
}

/** The end card titles of the fire in Hong Kong harbour. */
export const HARBOUR_ROLLED_TITLE = "She rolled over in the harbour";
export const HARBOUR_UPRIGHT_TITLE =
  "She sat down on the harbour floor, upright";

/**
 * The fire in Hong Kong harbour's ends (the Queen Elizabeth's), from the
 * run's own outcome and lean, never from the choices: she rolled over
 * onto her side, she sat down on the harbour floor upright, or she stayed
 * upright at her moorings. Plain words; never "sank".
 */
function harbourFireEnd(
  track: SimTrack,
  ship: ShipSpec,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const real =
    "On the real night the fireboats poured so much water on her top decks that she rolled over onto her side early on Monday.";
  if (outcome === "floated")
    return {
      outcome,
      title: "She stayed upright in the harbour!",
      lines: [
        ctx.fireWater === "little"
          ? "With less water sprayed on her, not enough pooled up high to roll her over."
          : "Not enough water pooled up high on one side to roll her over.",
        real,
      ],
    };
  const rolled = mostLean(track) >= ROLLED_DEG;
  if (!rolled)
    return {
      outcome,
      title: HARBOUR_UPRIGHT_TITLE,
      lines: [
        ctx.seaCocks
          ? "With her sea cocks open, the sea filled her bottom. She sat down on the mud of the harbour floor, upright, so she could not roll over."
          : "The water made her so heavy that she sat down on the mud of the harbour floor, upright.",
        real,
      ],
    };
  const over = track.events.find((e) => e.kind === "aground");
  // The clock time alone (her day is the next one in every run that goes
  // over: "early on Monday").
  const overT = over?.realT ?? track.endT;
  const at = clockText(storyClockS(ship, overT), ship.clockStartS).replace(
    " ",
    "\u00a0"
  );
  const day = storyClockS(ship, overT) >= 13 * 3600 ? " on Monday" : "";
  return {
    outcome,
    title: HARBOUR_ROLLED_TITLE,
    lines: [
      ctx.fireWater === "lot"
        ? "The fireboats sprayed even more water on her top decks, and it pooled up high on one side."
        : "The fireboats sprayed so much water on her top decks that it pooled up high on one side.",
      `She leaned over more and more, and at ${at}${day} she rolled onto her side in the shallow harbour.`,
    ],
  };
}

/** The end card title of the Arizona's real morning (spec R9). */
export const BOMB_SETTLED_TITLE = "She settled on the harbour bottom";

/** Whole minutes from the big bomb to her rest on the bottom, or null. */
function bombMinutes(track: SimTrack, ship: ShipSpec): number | null {
  const hit = ship.bomb?.hitT;
  const rest = track.events.find((e) => e.kind === "stern-lands");
  const bow = track.events.find((e) => e.kind === "bow-lands");
  if (hit === undefined || !rest || !bow) return null;
  return Math.max(1, Math.round((Math.max(rest.realT, bow.realT) - hit) / 60));
}

/**
 * An air raid's ends (the Arizona's morning, spec R9, R12), from the run's
 * own outcome: she settled upright on the shallow harbour bottom, she
 * stayed afloat (the big bomb missed, or the water stayed where it hit),
 * or she rolled over. Calm and plain; the loss of life is only in the
 * parent line.
 */
function bombEnd(
  track: SimTrack,
  ship: ShipSpec,
  outcome: OutcomeId
): EndWords {
  const blast = track.events.some((e) => e.kind === "explosion");
  const hit = track.events.some((e) => e.kind === "torpedo-hit");
  const real =
    "On the real morning, at 8:06\u00a0AM, the big bomb set off her forward magazine, and she settled on the harbour bottom.";
  if (outcome === "floated")
    return {
      outcome,
      title: "She stayed afloat!",
      lines: [
        hit
          ? "The water stayed in the rooms the big bomb opened, and she floated on at her mooring."
          : "The big bomb missed! The near misses only shook a few plates loose, and the little water that leaked in could not sink her.",
        real,
      ],
    };
  const mins = bombMinutes(track, ship);
  const lean = mostLean(track);
  if (outcome === "aground" || (lean < 45 && outcome === "sank"))
    return {
      outcome,
      title: BOMB_SETTLED_TITLE,
      lines: [
        blast
          ? `The blast tore open her front, and water rushed in from room to room through open doors.${mins === null ? "" : ` ${mins} minutes after the big bomb`} she was resting on the bottom of the shallow harbour, upright, her decks under the water.`
          : `The big bomb opened a hole low in her, and water spread from room to room through open doors.${mins === null ? "" : ` ${mins} minutes after it`} she was resting on the harbour bottom, upright.`,
        ship.id === "arizona" && !(ship.story && ship.story !== ship.id)
          ? "She is still there today, under a white memorial."
          : real,
      ],
    };
  return {
    outcome,
    title: "She rolled over in the harbour",
    lines: [
      "Water filled her low down on one side, and she rolled over onto her side in the shallow water.",
      real,
    ],
  };
}

/**
 * Her wreck found (her R13): on 4 March 2018 by the research ship Petrel,
 * about 3,000 m down, her main section upright, her planes on the sea
 * floor nearby [PR] [WP]; the Petrel's underwater robot (an ROV) read her
 * nameplate [WP].
 */
export const LEX_FOUND =
  "In 2018 the research ship Petrel sent an underwater robot down on a long cable and found her, about 3,000\u00a0m down, sitting upright on the sea floor. Her planes sit on the sand beside her, their stars still showing.";

/** Her real day, for a What if's end ([WDR] [WP]). */
const LEX_REAL =
  "On the real day, at 12:47\u00a0PM, fumes from her cracked fuel tanks blew up inside her, and the fires spread all afternoon. That evening the destroyer Phelps sank her with torpedoes, at 7:52\u00a0PM.";

/** What an airstrike What if changed, in words ("her fuel lines emptied"). */
function strikeChoices(ctx: EndContext): string[] {
  return [
    ...(ctx.fuelPurged === true ? ["her fuel lines emptied"] : []),
    ...(ctx.aerialTorpedoes === false ? ["only the bombs"] : []),
    ...(ctx.scuttle === false ? ["no Phelps"] : []),
  ];
}

/**
 * The airstrike's ends (the Lexington's day; her R8): back with the fleet
 * (no vapour: her fuel lines emptied, or no torpedoes to crack her
 * tanks), afloat and burning at midnight (not sunk that evening: no claim
 * she could have been saved), or sunk. Each from the run: the end card
 * says what happened, never more. The loss of life is only in the parent
 * line.
 */
function airstrikeEnd(
  track: SimTrack,
  ship: ShipSpec,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const blasts = track.events.some((e) => e.kind === "explosion");
  const home = track.events.some((e) => e.kind === "sheltered");
  if (outcome === "floated" && !blasts)
    return {
      outcome,
      title: home ? "Back with the fleet!" : "She stayed afloat!",
      lines: [
        ctx.aerialTorpedoes === false
          ? "With no torpedoes, her fuel tanks never cracked, so there were no fumes to blow up. The bombs did only a little damage, and she steamed on with the fleet."
          : "The torpedoes leaned her over, and oil pumped across her stood her up again. With her fuel lines emptied and filled with a gas that can't burn, there were no fumes to blow up, and she steamed on with the fleet.",
        ctx.fuelPurged === true
          ? `${LEX_REAL} After this battle, the navy did just this on its carriers.`
          : LEX_REAL,
      ],
    };
  if (outcome === "floated")
    return {
      outcome,
      title: "Still afloat at midnight",
      lines: [
        "Nobody sank her that evening. At midnight she was still afloat, burning and drifting, with no one aboard. No one can say whether she could have been saved.",
        LEX_REAL,
      ],
    };
  // One day: the time is enough (the Andrea Doria's end card's way).
  const at = track.sankAtT ?? track.endT;
  const choices = strikeChoices(ctx);
  return {
    outcome,
    title: `${END_NAME[ship.id] ?? ship.name} sank at ${clockOnly(ship, at)}`,
    lines: [
      choices.length > 0
        ? `With ${andList(choices)}, she still sank.`
        : "After the fires had burned all afternoon, the Phelps's torpedoes flooded her, room after room, until she went down.",
      LEX_FOUND,
    ],
  };
}

/** The end card's words. `holes` is how many compartments were opened. */
export function endWords(
  track: SimTrack,
  ship: ShipSpec,
  holes: number,
  ctx: EndContext = {}
): EndWords {
  const outcome = outcomeOf(track);
  // (A tale, whichever ship: before any real story's words.)
  if (ship.kraken) return { outcome, ...krakenEnd(ship) };
  // Another ship in her wreck: her own words, never the story ship's.
  if (ship.story && ship.story !== ship.id) {
    const crossed = crossoverEnd(track, ship, holes, ctx, outcome);
    // A giant that floated (the Icon, 1.35.1): that the crash only
    // scratched her (never after a fire, days adrift or the ice: no
    // crash), so a Surprise! that barely floods her is the point.
    // When every hole only opened a side tank, her double hull says why
    // (Seas upgrades R5).
    const tanks = doubleHullNote(
      ship,
      ctx.openings ?? hullOpenings(ship.realNight)
    );
    const end =
      outcome === "floated" &&
      isGiant(ship) &&
      ship.cause !== "fire" &&
      ship.cause !== "adrift" &&
      ship.cause !== "carfire" &&
      ship.cause !== "crushed" &&
      ship.cause !== "leaky" &&
      ship.cause !== "sandbar" &&
      ship.cause !== "snag" &&
      ship.cause !== "melt"
        ? {
            ...crossed,
            lines: [
              ...crossed.lines,
              tanks ? `${GIANT_NOTE} ${tanks}` : GIANT_NOTE,
            ],
          }
        : crossed;
    // A real ship sailing today (R6): her note says this was pretend. The
    // Vasa (her R10) never left Stockholm harbour.
    const today =
      sailingTodayNote(ship) ??
      tokioNote(ship) ??
      vasaNote(ship) ??
      lexingtonNote(ship) ??
      (ship.id === "revenge"
        ? REVENGE_NOTE
        : ship.id === "arabia"
          ? ARABIA_NOTE
          : ship.id === "icecream"
            ? ICECREAM_NOTE
            : null);
    if (!today) return end;
    const last = end.lines.length - 1;
    return {
      ...end,
      lines: end.lines.map((l, i) => (i === last ? `${l} ${today}` : l)),
    };
  }
  if (isToyStorm(ship) && outcome === "floated")
    return { outcome, ...toyEnd(track, ship, ctx.wave ?? "real") };
  if (ship.cause === "wave" && isGiantWave(ship) && outcome === "floated")
    return giantWaveEnd(track, ctx, outcome);
  if (ship.cause === "wave") return waveEnd(track, ship, outcome);
  if (ship.cause === "fire")
    return isHarbourFire(ship)
      ? harbourFireEnd(track, ship, ctx, outcome)
      : fireEnd(track, ship, ctx, outcome);
  if (ship.cause === "adrift") return adriftEnd(track, ship, outcome);
  if (ship.cause === "carfire") return carFireEnd(track, ship, outcome);
  if (ship.cause === "leaky")
    return {
      outcome,
      ...leakyEnd(track, ship, {
        ...leakyFacts(track, ship, holes),
        where: leakWhere(ctx.openings ?? []),
      }),
    };
  if (ship.cause === "crushed") return crushedEnd(track, ship, outcome);
  if (ship.cause === "gust") return gustEnd(track, ship, ctx, outcome);
  if (ship.cause === "melt") return { outcome, ...meltEnd(track, ctx) };
  if (ship.cause === "snag") return { outcome, ...snagEnd(track, ctx) };
  if (ship.cause === "sandbar") return { outcome, ...barEnd(track, ctx) };
  if (ship.cause === "bomb") return bombEnd(track, ship, outcome);
  if (ship.cause === "airstrike")
    return airstrikeEnd(track, ship, ctx, outcome);
  if (ship.cause === "rocks") return rocksEnd(track, ship, holes, ctx, outcome);
  if (ship.cause === "collision" && isRiverCrash(ship))
    return riverEnd(track, ship, holes, ctx, outcome);
  if (isDoriaStory(ship)) return doriaEnd(track, ship, holes, ctx, outcome);
  if (ship.cause === "collision" && isShipRammerStory(ship))
    return storstadEnd(track, ship, holes, ctx, outcome);
  if (ship.cause === "collision")
    return collisionEnd(track, ship, holes, ctx, outcome);
  if (outcome === "floated" && ship.cause === "mine")
    return mineAfloat(track, ship, ctx);
  const torpedo = ship.cause === "torpedo";
  const mine = ship.cause === "mine";
  const storm = ship.cause === "storm";
  const torpedoes = (ctx.hits ?? 1) > 1 ? "the torpedoes" : "the torpedo";
  if (outcome === "floated") {
    if (storm) {
      const safe = track.events.find((e) => e.kind === "sheltered");
      const at = storyClockText(ship, safe?.realT ?? track.endT);
      const sea =
        ctx.storm === "calmer"
          ? "In a calmer storm"
          : ctx.storm === "worse"
            ? "Even in a worse storm"
            : "In the storm";
      return {
        outcome,
        title: `She made it to ${ship.shelter?.name ?? "shelter"}.`,
        lines: [
          `${sea}, she held on and reached the shelter of ${ship.shelter?.name ?? "the bay"} at ${at.replace(" ", "\u00a0")}, where the waves are smaller.`,
          "On the real night the biggest waves came just after 7:10\u00a0PM, and she never reached the bay. Experts still argue about why she sank. What if lets you switch each cause off.",
        ],
      };
    }
    if (storyIdFor(ship) === "carpathia")
      return {
        outcome,
        title: "She stayed afloat!",
        lines: [
          `The water stayed in the rooms ${torpedoes} opened, and she floated on.`,
          "On the real morning two torpedoes hit her at 9:15\u00a0AM, and she stayed afloat for an hour and a half, until the U-boat came back at 10:50\u00a0AM with a third.",
        ],
      };
    if (torpedo) {
      return {
        outcome,
        title: "She stayed afloat!",
        lines: [
          ctx.portholesOpen === false
            ? `With her portholes shut, the water stayed in the rooms ${torpedoes} opened, and she floated on.`
            : `The water stayed in the rooms ${torpedoes} opened, and she floated on.`,
          `On the real afternoon the torpedo hit beside her front boiler room. Water in her starboard coal bunkers made her lean over, and the sea poured in through open portholes.`,
        ],
      };
    }
    return {
      outcome,
      title: "She stayed afloat!",
      lines: [
        `With ${holes} ${holes === 1 ? "hole" : "holes"}, her bulkheads held. The water filled only the rooms that were opened, and she floated on.`,
        `${ship.name} was built to float with any four of her front compartments full of water. On the real night, six were opened.`,
      ],
    };
  }
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const fromHit = Math.max(0, at - (ctx.firstHitS ?? 0));
  const hit = storm
    ? `her ${storyClockText(ship, 0).replace(" ", "\u00a0")} report`
    : storyIdFor(ship) === "carpathia"
      ? `${storyOf(ship, ctx.hits ?? 1).cause} hit`
      : torpedo
        ? `${torpedoes} hit`
        : mine
          ? (ctx.hits ?? 1) > 1
            ? "the mines"
            : "the mine"
          : "hitting the iceberg";
  const broke = outcome === "broke-in-two" ? "broke in two and sank" : "sank";
  const bowLands = track.events.find((e) => e.kind === "bow-lands");
  const bowFirst =
    bowLands !== undefined && (sank === undefined || bowLands.t < sank.t);
  return {
    outcome,
    title: `${END_NAME[ship.id] ?? ship.name} sank at ${storyClockText(ship, at)}`,
    lines: [
      `She ${broke} ${durationWords(fromHit)} after ${hit}. She lies ${depthWords(ship.seaDepthM)} down.`,
      ...(bowFirst && ship.seaDepthM < ship.lbp
        ? [
            storm
              ? "The lake there is not as deep as she was long: her bow hit the bottom while her stern was still at the surface."
              : "The sea there is not as deep as she was long: her bow hit the floor while her stern was still up out of the water.",
          ]
        : []),
      ...enginesLesson(ship, at, ctx),
    ],
  };
}

/** Her real days adrift, for her end cards (spec R12). */
const ADRIFT_REAL =
  "The fire was put out, and nobody was hurt. With no power she floated for days with no toilets (PEE-YEW!), and people camped on her decks.";
const ADRIFT_HOME =
  "Tugs pulled her to Mobile, Alabama, and she docked on Valentine's Day night. Everyone cheered!";
/** Her What if "The fire never starts" (R11), for its end cards: the
 *  honest why. */
const CALM_WHY =
  "In real life the fire started because a fuel pipe leaked. With no leak, everyone would have been home on Monday morning.";

/**
 * Her own days adrift's end (the Carnival Triumph's, spec R12): everyone
 * got home. Nothing opens her hull, so she always floats; were she ever
 * to go under, the plain words.
 */
function adriftEnd(
  track: SimTrack,
  ship: ShipSpec,
  outcome: OutcomeId
): EndWords {
  if (outcome === "floated" && ship.fireNeverStarts)
    return {
      outcome,
      title: "She got home on time!",
      lines: [
        "No fire, no tugs, no stinky days: she sailed straight home to Galveston, Texas, and tied up at 7 on Monday morning.",
        CALM_WHY,
      ],
    };
  if (outcome === "floated")
    return {
      outcome,
      title: "Everyone got home!",
      lines: [ADRIFT_REAL, ADRIFT_HOME],
    };
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  return {
    outcome,
    title: `${ship.name} sank at ${storyClockText(ship, at)}`,
    lines: [
      `She sank ${durationWords(storyClockS(ship, at))} after ${ship.fireNeverStarts ? "her trip home began" : "the fire"}. She lies ${depthWords(ship.seaDepthM)} down.`,
      "In real life she never sank: tugs towed her home to Mobile, Alabama.",
    ],
  };
}

/** What started it, honestly (the Felicity Ace's, her design's sources). */
const CAR_FIRE_WHY =
  "Batteries in electric cars were suspected, but nobody has proved what started the fire.";
/** Her real story, for a What if's end ([WP], [ML]). */
const CAR_FIRE_REAL =
  "In real life she burned for days in the middle of the Atlantic, then leaned over and sank while tugs were towing her. All 22 crew got away safely.";

/**
 * Her own story's end (the Felicity Ace's, her R5, R10): on to port with
 * every car (no fire), still afloat on a calm tow (no claim of what came
 * next), or sunk under tow with every car. Nobody was hurt, and it says so.
 */
function carFireEnd(
  track: SimTrack,
  ship: ShipSpec,
  outcome: OutcomeId
): EndWords {
  if (outcome === "floated" && ship.fireNeverStarts)
    return {
      outcome,
      title: "Every car got there!",
      lines: [
        "No fire: she sailed on across the Atlantic and tied up at Davisville, Rhode Island, with all 3,965 cars.",
        `${CAR_FIRE_REAL} ${CAR_FIRE_WHY}`,
      ],
    };
  if (outcome === "floated")
    return {
      outcome,
      title: "Still afloat!",
      lines: [
        "With calm seas, no more water got into her, and the tugs towed her on toward shelter. What then? Nobody knows: her cars were already toast.",
        CAR_FIRE_REAL,
      ],
    };
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  return {
    outcome,
    title: `Glug! She sank on ${storyClockText(ship, at).replace(" · ", " at ")}`,
    lines: [
      `She sank under tow, ${dayCountWords(storyClockS(ship, at))} after the fire began. All 22 crew were safe: nobody was hurt.`,
      `3,965 toasted cars, worth about $400 million, are now parked ${depthWords(ship.seaDepthM)} down. No parking ticket has ever been given there.`,
      CAR_FIRE_WHY,
    ],
  };
}

/** What a leaky story's end cards say of the run (`leaky/words.ts`). */
function leakyFacts(
  track: SimTrack,
  ship: ShipSpec,
  holes: number
): LeakyEndFacts {
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  return {
    lasted: durationWords(storyClockS(ship, at)),
    depth: depthWords(ship.seaDepthM),
    holes,
  };
}

/** "13 days" for a time-lapse story's long stretch (whole days), else its
 *  hours and minutes. */
function dayCountWords(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  if (days < 1) return durationWords(seconds);
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** The ice's story in a line (the Endurance's, spec R6): the camp, the
 *  three boats, the James Caird's voyage and the rescue [S], [WP]. */
const CRUSHED_JOURNEY =
  "They camped on the ice for months, then sailed three little boats to Elephant Island. Six of them sailed the James Caird to South Georgia for help, and every one of the 28 came home.";
/** Her What if "The ice lets go" (R8), for its end cards: the honest why. */
const ICE_WHY =
  "In real life no lane ever opened. The ice held her until it crushed her, so the men had to be very brave: they camped on the ice, sailed small boats to safety, and every one of the 28 came home.";

/** "bow first" or "stern first": which end of her went under first. */
function endFirst(track: SimTrack): string {
  const bow = track.events.find((e) => e.kind === "bow-under");
  const stern = track.events.find((e) => e.kind === "stern-under");
  return bow && (!stern || bow.t <= stern.t) ? "bow first" : "stern first";
}

/**
 * The ice's end (the Endurance's month in the pack, spec R6): everyone
 * survived, first; then how she went and the crew's journey home. Her
 * What if "The ice lets go" (R8): she sailed out, and the honest why.
 */
function crushedEnd(
  track: SimTrack,
  ship: ShipSpec,
  outcome: OutcomeId
): EndWords {
  if (outcome === "floated" && ship.iceLetsGo)
    return {
      outcome,
      title: "She sailed out of the ice!",
      lines: [
        "A long lane of open water opened in front of her. With steam up, she pushed out along it into the open sea, on her way to South Georgia.",
        ICE_WHY,
      ],
    };
  if (outcome === "floated")
    return {
      outcome,
      title: "Everyone survived!",
      lines: [
        `The ice squeezed her and let her go, and here the ${ship.name} stayed afloat among the floes.`,
        "In real life the ice crushed her and she sank. The crew camped on the ice, sailed small boats to safety, and every one of the 28 came home.",
      ],
    };
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  return {
    outcome,
    title: "Everyone survived!",
    lines: [
      `The ice squeezed the ${ship.name} for weeks, and everyone moved safely onto the ice. When it let her go, she sank ${endFirst(track)}: ${storyClockText(ship, at)}. She lies ${depthWords(ship.seaDepthM)} down.`,
      CRUSHED_JOURNEY,
    ],
  };
}

/** What a wind What if changed, in words ("her gunports shut"). */
function gustChoices(ctx: EndContext): string[] {
  return [
    ...(ctx.portholesOpen === false ? ["her gunports shut"] : []),
    ...(ctx.ballast === true ? ["more ballast in her hold"] : []),
    ...(ctx.gusts === false ? ["no gusts"] : []),
  ];
}

/**
 * Her epilogue (R10): found by Anders Franzén in 1956; she broke the
 * surface on 24 April 1961 with her hull largely intact after 333 years
 * [WP], [VM]; no shipworm in the Baltic's brackish water [WP]; the Vasa
 * Museum, about 1.5 million visitors a year [VM].
 */
export const VASA_RAISED =
  "She lay 32 m down for 333 years, until Anders Franzén found her in 1956. On 24 April 1961 she came up again, mostly in one piece: no shipworms live in the Baltic to eat her wood. Today she is in the Vasa Museum in Stockholm, and more than a million people visit her every year.";

/**
 * Her lesson (R10): top-heavy, and the stability test before she sailed:
 * "Thirty men ran back and forth across the upper deck … the admiral
 * stopped the test after they had made only three trips" [WP].
 */
export const VASA_TEST =
  "She was too tall, with too little weight down low. Before she sailed, 30 men ran back and forth across her deck to test her, and she rocked so much that the test was stopped after only three runs.";

/** The real afternoon, for a What if's end. */
const VASA_REAL =
  "In real life the second gust leaned her so far that the sea poured in through her open gunports, and she sank.";

/** "about 2½ minutes" (to the nearest half minute). */
function aboutMinutes(seconds: number): string {
  const halves = Math.max(1, Math.round(seconds / 30));
  const whole = Math.floor(halves / 2);
  const n = halves % 2 === 1 ? `${whole === 0 ? "" : whole}\u00bd` : `${whole}`;
  return `about ${n} ${halves <= 2 ? "minute" : "minutes"}`;
}

/** Her lean at its furthest in a gust (deg, the run's own), or 0. */
function gustLean(track: SimTrack, index: number): number {
  const m = gustMoments(track, { id: "vasa", cause: "gust" }).find(
    (x) => x.kind === "gust-leans" && (x.index ?? 0) === index
  );
  const f = m ? track.frames.find((x) => x.t >= m.t) : undefined;
  return f ? Math.round(leanFromUpright(f.listDeg)) : 0;
}

/**
 * The wind's end (the Vasa's afternoon, R6, R7, R10): she sank in her own
 * harbour, or (a What if) sailed on, said honestly with the run's own
 * lean and times. Gentle: most got away; about 30 did not (said once).
 */
function gustEnd(
  track: SimTrack,
  ship: ShipSpec,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const choices = gustChoices(ctx);
  const lean = Math.round(mostLean(track));
  if (outcome === "floated") {
    const shut = ctx.portholesOpen === false;
    const how =
      ctx.gusts === false
        ? `the light breeze leaned her only ${lean}°`
        : lean >= 10 && shut
          ? `the gusts leaned her as far as ${lean}°, but no water could get in`
          : lean >= 10
            ? `the gusts leaned her as far as ${lean}°`
            : `the gusts leaned her only ${lean}°`;
    const lead = choices.length > 0 ? `With ${andList(choices)}, ` : "Here ";
    return {
      outcome,
      title: "She sailed on!",
      lines: [
        `${lead}${how}, and she sailed on out of the harbour, on her way to Älvsnabben.`,
        ctx.ballast === true
          ? `${VASA_REAL} Her captain said she already had all the ballast there was room for, and more would have put her gunports even nearer the water.`
          : VASA_REAL,
        VASA_TEST,
      ],
    };
  }
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const gusts = track.gusts ?? [];
  const last = gusts[gusts.length - 1];
  const first = gustLean(track, 0);
  const went =
    choices.length > 0
      ? `With ${andList(choices)}, she still sank, ${aboutMinutes(at - firstGustT(ship))} after the first gust.`
      : gusts.length >= 2 && first > 0 && last
        ? `The first gust leaned her ${first}°, and she came back up. The second leaned her so far that the sea poured in through her open gunports, and she sank ${aboutMinutes(at - last.t)} later, right in her own harbour.`
        : `She sank ${aboutMinutes(at - firstGustT(ship))} after the first gust, right in her own harbour.`;
  return {
    outcome,
    title: `${END_NAME[ship.id] ?? ship.name} sank at ${storyClockText(ship, at)}`,
    lines: [
      `${went} Most of the people aboard got away; about 30 did not.`,
      VASA_RAISED,
    ],
  };
}

/** Another ship in the ice's story (the Endurance's). */
function crushedCrossoverEnd(
  track: SimTrack,
  ship: ShipSpec,
  name: string,
  realName: string,
  different: string,
  outcome: OutcomeId
): EndWords {
  if (outcome === "floated" && ship.iceLetsGo)
    return {
      outcome,
      title: `The ${name} sailed out of the ice!`,
      lines: [
        "A long lane of open water opened in front of her, and she pushed out along it into the open sea, on her way to South Georgia.",
        ICE_WHY.replace(
          "In real life no lane ever opened. The ice held her",
          `In real life no lane ever opened for the ${realName}. The ice held her`
        ),
      ],
    };
  if (outcome === "floated")
    return {
      outcome,
      title: `The ${name} stayed afloat!`,
      lines: [
        "The ice squeezed her for weeks and let her go, and she floated among the floes.",
        `The real ${realName} sank when the ice let her go. Everyone was safe on the ice, and all 28 of her crew came home. ${different}`,
      ],
    };
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  return {
    outcome,
    title: "Everyone survived!",
    lines: [
      `The ice squeezed the ${name} for weeks, and everyone moved safely onto the ice. When it let her go, she sank ${endFirst(track)}: ${storyClockText(ship, at)}. She lies ${depthWords(ship.seaDepthM)} down.`,
      `Just like the real ${realName}, she sank, and everyone was safe. ${different}`,
    ],
  };
}

/** Her trim this many degrees or more says which end rests on the floor. */
const FLOOR_END_TRIM_DEG = 0.5;

/**
 * A run in the Hawke crash's 20 m of sea that ended `floated` with part of
 * her on the floor, or broken in two (a What if: the sim's floated outcome
 * for a hull still partly above the water). The words that fit it (R13),
 * or null when she floats free.
 */
function floorRest(
  track: SimTrack,
  ship: ShipSpec,
  ctx: EndContext
): { title: string; line: string } | null {
  const last = track.frames[track.frames.length - 1];
  const grounded = (last?.groundedParts.length ?? 0) > 0;
  if (track.brokeAtT === null && !grounded) return null;
  const sea = `The sea off Cowes is only ${depthWords(ship.seaDepthM)} deep`;
  if (track.brokeAtT !== null) {
    const at = Math.max(0, track.brokeAtT - (ctx.firstHitS ?? 0));
    return {
      title: "broke in two on the sea floor",
      line: `She broke in two ${durationWords(at)} after HMS Hawke hit her. ${sea}, so she rests on the bottom, still partly above the water.`,
    };
  }
  const trim = last?.trimDeg ?? 0;
  const end =
    trim <= -FLOOR_END_TRIM_DEG
      ? "stern"
      : trim >= FLOOR_END_TRIM_DEG
        ? "bow"
        : null;
  return {
    title: "came to rest on the sea floor",
    line: end
      ? `${sea}, so her ${end} came to rest on the bottom while the rest of her stayed above the water.`
      : `${sea}, so she settled onto the bottom, still partly above the water.`,
  };
}

/**
 * A collision ship's ends (the Olympic's Hawke crash, R7): her real
 * afternoon, home to Southampton; a What if that floats; one that sinks.
 * No "sank" or "broke" words in her real run.
 */
function collisionEnd(
  track: SimTrack,
  ship: ShipSpec,
  holes: number,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const real =
    "On the real afternoon only two rooms at her back end filled. She anchored off Cowes, and the next morning tugs pulled her home to Southampton.";
  if (outcome === "floated") {
    const rest = floorRest(track, ship, ctx);
    if (rest)
      return { outcome, title: `She ${rest.title}.`, lines: [rest.line, real] };
    if (ctx.realSpot)
      return {
        outcome,
        title: "She made it home!",
        lines: [
          "The water filled two rooms at her back end, and she settled a little by the stern. Her walls held.",
          "She anchored off Cowes, and the next morning tugs pulled her home to Southampton.",
        ],
      };
    return {
      outcome,
      title: "She stayed afloat!",
      lines: [
        holes === 0
          ? "With no holes in her side, she steamed on safely."
          : `With ${holes} ${holes === 1 ? "hole" : "holes"}, her walls held. The water filled only the rooms HMS Hawke opened, and she floated on.`,
        real,
      ],
    };
  }
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const fromHit = Math.max(0, at - (ctx.firstHitS ?? 0));
  const broke = outcome === "broke-in-two" ? "broke in two and sank" : "sank";
  return {
    outcome,
    title: `${END_NAME[ship.id] ?? ship.name} sank at ${storyClockText(ship, at)}`,
    lines: [
      `She ${broke} ${durationWords(fromHit)} after HMS Hawke hit her. She lies ${depthWords(ship.seaDepthM)} down.`,
      real,
    ],
  };
}

/** Her real night, for her end card (the Empress's, spec R14). */
const EMPRESS_REAL =
  "On the real night she sank in about 14 minutes. She lies on her side on the river bed.";

/**
 * The Storstad crash's ends (the Empress's own night, spec R14): the sim's
 * outcome words, then her real night. What made her real night so fast
 * (the water through her open doors and portholes on her low side) for
 * her real run; what a What if changed for one. No numbers of people.
 */
function storstadEnd(
  track: SimTrack,
  ship: ShipSpec,
  holes: number,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const by = rammerName(ship);
  const fixes = [
    ...(ctx.bowStays ? [`${by}'s bow kept in the hole`] : []),
    ...(ctx.portholesOpen === false ? ["her portholes shut"] : []),
    ...(ctx.doorsClosed ? ["her doors closed"] : []),
  ];
  if (outcome === "floated") {
    const rest = track.frames[track.frames.length - 1];
    const onFloor = (rest?.groundedParts.length ?? 0) > 0;
    return {
      outcome,
      title: onFloor
        ? "She came to rest on the river bed."
        : "She stayed afloat!",
      lines: [
        holes === 0
          ? "With no hole in her side, she waited safely for the fog to clear."
          : onFloor
            ? "The river there is not very deep, so she settled onto the bottom with part of her still above the water."
            : fixes.length > 0
              ? `With ${andList(fixes)}, her walls held, and the water stayed in the rooms ${by} opened.`
              : `Her walls held, and the water stayed in the rooms ${by} opened.`,
        EMPRESS_REAL,
      ],
    };
  }
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const fromHit = Math.max(0, at - (ctx.firstHitS ?? 0));
  const broke = outcome === "broke-in-two" ? "broke in two and sank" : "sank";
  const last = track.frames[track.frames.length - 1];
  const onSide = leanFromUpright(last?.listDeg ?? 0) >= 45;
  const lies = `She lies ${onSide ? "on her side " : ""}on the river bed, ${depthWords(ship.seaDepthM)} down.`;
  const real = ctx.realSpot === true && fixes.length === 0;
  return {
    outcome,
    title: `${ship.name} sank at ${storyClockText(ship, at)}`,
    lines: [
      `She ${broke} ${durationWords(fromHit)} after ${by} hit her. ${lies}`,
      real
        ? "Water poured in through the big hole. Then it came in through doors and portholes left open on her low side, until she rolled over."
        : fixes.length > 0
          ? `With ${andList(fixes)}, she lasted longer. ${EMPRESS_REAL}`
          : EMPRESS_REAL,
    ],
  };
}

/** The rescue of her real night (her spec's facts: [WP-AD] [MARAD]). */
export const DORIA_RESCUE =
  "Five ships came and saved about 1,660 people: the Île de France, the Stockholm herself, the Pvt. William H. Thomas, the Cape Ann and the Edward H. Allen.";

/** Her real night, for a What if's end card. */
const DORIA_REAL =
  "On the real night five ships saved about 1,660 people, and the next morning she rolled over and sank at 10:09\u00a0AM.";

/** "10:01 AM" on her clock, without the day (her lapse's clock). */
function clockOnly(
  ship: Pick<ShipSpec, "clockStartS"> & Partial<Pick<ShipSpec, "clockLapse">>,
  realT: number
): string {
  return clockText(storyClockS(ship, realT), ship.clockStartS).replace(
    " ",
    "\u00a0"
  );
}

/**
 * The Andrea Doria's ends (her own night, her spec's R11): her real run
 * leads with the rescue (about 1,660 saved by five ships), then her
 * sinking and why; "They pass the right way" sails her on to New York;
 * "Tanks filled with sea water" says what the physics gave (how far she
 * leaned); any other What if, the sim's outcome then her real night.
 * Durations on her clock (her time-lapse), never shown seconds. No
 * numbers of people lost.
 */
function doriaEnd(
  track: SimTrack,
  ship: ShipSpec,
  holes: number,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const by = rammerName(ship);
  if (passesBy(ship))
    return {
      outcome,
      title: "She made it to New York!",
      lines: [
        "Both ships turned right in the fog and passed safely, left side to left side. The next morning she sailed into New York, right on time.",
        DORIA_REAL,
      ],
    };
  const full = ctx.tanksFull === true || hasFullTanks(ship);
  const fixes = [
    ...(full ? ["her fuel tanks full of sea water"] : []),
    ...(ctx.bowStays ? [`${by}'s bow kept in the hole`] : []),
  ];
  const last = track.frames[track.frames.length - 1];
  if (outcome === "floated") {
    const onFloor = (last?.groundedParts.length ?? 0) > 0;
    const most = Math.round(mostLean(track));
    return {
      outcome,
      title: onFloor
        ? "She came to rest on the sea floor."
        : "She stayed afloat!",
      lines: [
        holes === 0
          ? "With no hole in her side, she sailed on to New York."
          : onFloor
            ? "The sea there is not as deep as she is long, so she settled onto the bottom with part of her still above the water."
            : full
              ? `With her fuel tanks full of sea water, she sat lower and steadier. She leaned only about ${most}\u00b0, her walls held, and she stayed afloat.`
              : fixes.length > 0
                ? `With ${andList(fixes)}, her walls held, and the water stayed in the rooms ${by} opened.`
                : `Her walls held, and the water stayed in the rooms ${by} opened.`,
        DORIA_REAL,
      ],
    };
  }
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const fromHit = Math.max(
    0,
    storyClockS(ship, at) - storyClockS(ship, ctx.firstHitS ?? 0)
  );
  const onSide = leanFromUpright(last?.listDeg ?? 0) >= 45;
  const side = (last?.listDeg ?? 0) >= 0 ? "right" : "left";
  const lies = `She lies ${onSide ? `on her ${side} side, ` : ""}${depthWords(ship.seaDepthM)} down.`;
  const broke = outcome === "broke-in-two" ? "broke in two and sank" : "sank";
  const real = ctx.realSpot === true && fixes.length === 0;
  if (real)
    return {
      outcome,
      title: "About 1,660 people were saved!",
      lines: [
        DORIA_RESCUE,
        `She stayed afloat for ${durationWords(fromHit)} after ${by} hit her. At ${clockOnly(ship, at)} she rolled over and ${broke}. ${lies}`,
        "Why did she lean so far? Her fuel tanks were nearly empty. Sea water filled the ones on her right side, but the left ones stayed light.",
      ],
    };
  return {
    outcome,
    title: `${ship.name} sank at ${clockOnly(ship, at)}`,
    lines: [
      `She ${broke} ${durationWords(fromHit)} after ${by} hit her. ${lies}`,
      fixes.length > 0
        ? `She had ${andList(fixes)}. ${DORIA_REAL}`
        : DORIA_REAL,
    ],
  };
}

/** Her real afternoon, for her end card (the American Heritage's, R13). */
const HERITAGE_REAL =
  "On the real afternoon she lay down on her side at the wharf about 22 minutes after the tanker hit her.";

/** Past this lean she lies on her side (the river crash's end, degrees):
 *  the spec's R5 "past 60°". */
const RIVER_SIDE_DEG = 60;

/** The shown time she first leaned past `RIVER_SIDE_DEG`, or null. */
function onSideAt(track: SimTrack): number | null {
  const f = track.frames.find(
    (x) => leanFromUpright(x.listDeg) >= RIVER_SIDE_DEG
  );
  return f ? f.realT : null;
}

/**
 * The river crash's ends (the American Heritage's own afternoon, spec
 * R13): the sim's outcome in words, then her real afternoon. Her steering
 * working (R9), her side holding, her settling upright on the shallow
 * river bed, or lying down on her side at the wharf (her real end: why,
 * for her real run; what a What if changed, for one). No numbers of
 * people, no blame.
 */
function riverEnd(
  track: SimTrack,
  ship: ShipSpec,
  holes: number,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const by = rammerName(ship);
  const By = by.charAt(0).toUpperCase() + by.slice(1);
  if (passesBy(ship))
    return {
      outcome,
      title: "She stayed safe at the wharf!",
      lines: [
        `${By}'s steering worked, so she stayed out in the river and steamed safely past. The ${ship.name} stayed tied up at the wharf, and her passengers walked off.`,
        HERITAGE_REAL,
      ],
    };
  const fixes = [
    ...(ctx.bowStays ? [`${by}'s bow kept in the hole`] : []),
    ...(ctx.portholesOpen === false ? ["her main deck's doors shut"] : []),
    ...(ctx.doorsClosed ? ["her inside doors shut"] : []),
  ];
  const last = track.frames[track.frames.length - 1];
  const lean = leanFromUpright(last?.listDeg ?? 0);
  const onFloor = (last?.groundedParts.length ?? 0) > 0;
  if (outcome === "floated" && !onFloor)
    return {
      outcome,
      title: "She stayed afloat!",
      lines: [
        holes === 0
          ? "With no hole in her side, she stayed tied up at the wharf."
          : fixes.length > 0
            ? `With ${andList(fixes)}, her walls held, and the water stayed in the rooms ${by} opened.`
            : `Her walls held, and the water stayed in the rooms ${by} opened.`,
        HERITAGE_REAL,
      ],
    };
  if ((outcome === "floated" || outcome === "aground") && lean < RIVER_SIDE_DEG)
    return {
      outcome,
      title: "She settled on the river bed",
      lines: [
        fixes.length > 0
          ? `With ${andList(fixes)}, she stayed upright. The river at the wharf is not very deep, so she sat down on the bottom with most of her still above the water.`
          : "The river at the wharf is not very deep, so she sat down on the bottom, upright, with most of her still above the water.",
        HERITAGE_REAL,
      ],
    };
  if (outcome === "floated" || outcome === "aground") {
    const at = onSideAt(track) ?? track.endT;
    const fromHit = Math.max(0, at - (ctx.firstHitS ?? 0));
    const real = ctx.realSpot === true && fixes.length === 0;
    return {
      outcome,
      title: `She lay down on her side at ${storyClockText(ship, at).replace(" ", "\u00a0")}`,
      lines: [
        `${durationWords(fromHit)} after ${by} hit her, she lay down on her side at the wharf. The river there is only ${depthWords(ship.seaDepthM)} deep, so part of her is still above the water.`,
        real
          ? "The river came in through the big hole. Then it spread through doors left open inside her and on her main deck, until she leaned over toward the river."
          : fixes.length > 0
            ? `With ${andList(fixes)}, she lasted longer. ${HERITAGE_REAL}`
            : HERITAGE_REAL,
      ],
    };
  }
  if (outcome === "capsized")
    return {
      outcome,
      title: "She turned upside down",
      lines: [
        "She floats upside down, held up by air trapped inside her.",
        HERITAGE_REAL,
      ],
    };
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  const fromHit = Math.max(0, at - (ctx.firstHitS ?? 0));
  return {
    outcome,
    title: `${ship.name} sank at ${storyClockText(ship, at)}`,
    lines: [
      `She ${outcome === "broke-in-two" ? "broke in two and sank" : "sank"} ${durationWords(fromHit)} after ${by} hit her. She lies on the river bed, ${depthWords(ship.seaDepthM)} down.`,
      HERITAGE_REAL,
    ],
  };
}

/**
 * A crossover's end card (another ship in her wreck, `ShipSpec.story`):
 * what happened to her, and that the real ship of that story was another
 * ship. None of the story ship's own lines (her real night, her harbour,
 * her engines' lesson) are hers to say.
 */
function crossoverEnd(
  track: SimTrack,
  ship: ShipSpec,
  holes: number,
  ctx: EndContext,
  outcome: OutcomeId
): EndWords {
  const real = getShip(ship.story!);
  const realName = END_NAME[real.id] ?? real.name;
  const name = END_NAME[ship.id] ?? ship.name;
  const many = (ctx.hits ?? 1) > 1;
  const what =
    ship.cause === "torpedo"
      ? many
        ? "the torpedoes"
        : "the torpedo"
      : ship.cause === "mine"
        ? many
          ? "the mines"
          : "the mine"
        : ship.cause === "rocks"
          ? "the rocks"
          : ship.cause === "wave"
            ? "the wave"
            : ship.cause === "storm"
              ? "the storm"
              : ship.cause === "collision"
                ? rammerName(ship)
                : ship.cause === "bomb"
                  ? "the big bomb"
                  : ship.cause === "adrift" || ship.cause === "carfire"
                    ? "the fire"
                    : ship.cause === "crushed"
                      ? "the ice"
                      : ship.cause === "gust"
                        ? "the gusts"
                        : ship.cause === "airstrike"
                          ? "the planes"
                          : ship.cause === "leaky"
                            ? "the leaks"
                            : "the iceberg";
  // She is the story's own rammer, struck instead (the Storstad in the
  // Empress's night, spec R9): in real life she struck, and floated.
  const swapped = real.rammer?.kind === ship.id;
  const different = swapped
    ? `In real life it was the ${name}'s bow that hit the ${realName}, and the ${name} stayed afloat.`
    : `The ${name} is a different ship from the ${realName}: her own size, weight and walls between her rooms decided what happened.`;
  // The fire at Pier 88 (R19): the water poured on her top decks, physics
  // only; no rooms opened, nothing "sank".
  if (ship.cause === "fire")
    return fireCrossoverEnd(
      track,
      name,
      realName,
      different,
      outcome,
      isHarbourFire(ship)
    );
  // The river crash with the rammer's steering working (R9 of the
  // Heritage): nothing touched her.
  if (ship.cause === "collision" && isRiverCrash(ship) && passesBy(ship)) {
    const By = what.charAt(0).toUpperCase() + what.slice(1);
    return {
      outcome,
      title: `The ${name} stayed safe at the wharf!`,
      lines: [
        `${By}'s steering worked, so she steamed safely past and never touched her.`,
        swapped
          ? `In real life it was the ${name}'s steering that broke, and she hit the ${realName}.`
          : `On the real afternoon the tanker's steering broke, and the ${realName} lay down on her side at the wharf.`,
      ],
    };
  }
  // The Andrea Doria's fog with both ships turning the right way (her R9):
  // nothing touched her.
  if (isDoriaStory(ship) && passesBy(ship))
    return {
      outcome,
      title: `The ${name} sailed on safely!`,
      lines: [
        "Both ships turned right in the fog and passed safely, left side to left side.",
        swapped
          ? `In real life the ${name} and the ${realName} turned toward each other in the fog, and the ${name}'s bow hit her.`
          : `On the real night the two ships turned toward each other, and the Stockholm hit the ${realName}.`,
      ],
    };
  // Adrift (the Carnival Triumph's days, her R13): nothing opened her hull;
  // tugs towed her to Mobile, as they towed the real ship.
  if (ship.cause === "adrift" && outcome === "floated" && ship.fireNeverStarts)
    return {
      outcome,
      title: `The ${name} got home on time!`,
      lines: [
        "No fire, no tugs, no stinky days: she sailed straight home to Galveston, Texas, and tied up on Monday morning.",
        CALM_WHY,
      ],
    };
  if (ship.cause === "adrift" && outcome === "floated")
    return {
      outcome,
      title: `The ${name} got home!`,
      lines: [
        "The fire was put out, and nobody was hurt. With no power she drifted for days, until tugs towed her to Mobile, Alabama.",
        `Just like the real ${realName}, she stayed afloat. ${different}`,
      ],
    };
  // The car fire (the Felicity Ace's days, her R12): nothing hit her. On
  // to port with no fire; else still afloat after the last rough morning,
  // or on a calm tow (her shelter reached).
  if (ship.cause === "carfire" && outcome === "floated") {
    const calm = track.events.some((e) => e.kind === "sheltered");
    return ship.fireNeverStarts
      ? {
          outcome,
          title: `The ${name} got there!`,
          lines: [
            "No fire: she went on across the Atlantic and tied up at Davisville, Rhode Island.",
            `The real ${realName} burned for days and sank under tow. ${different}`,
          ],
        }
      : {
          outcome,
          title: `The ${name} stayed afloat!`,
          lines: [
            calm
              ? "With calm seas, no more water got into her, and the tugs towed her on."
              : "The fire burned out, and the rough seas got in through her side, but she floated on.",
            `The real ${realName} leaned over and sank under tow. ${different}`,
          ],
        };
  }
  // The hot day (the Ice Cream Ship's).
  if (ship.cause === "melt") {
    const end = meltCrossoverEnd(track, name, ctx);
    return {
      outcome,
      title: end.title,
      lines: [end.line, `${end.real} ${different}`],
    };
  }
  // The snag (the Arabia's evening).
  if (ship.cause === "snag") {
    const end = snagCrossoverEnd(track, name, ctx);
    return {
      outcome,
      title: end.title,
      lines: [end.line, `${end.real} ${different}`],
    };
  }
  // The sandbar (the Queen Anne's Revenge's evening).
  if (ship.cause === "sandbar") {
    const end = barCrossoverEnd(track, name, ctx);
    return {
      outcome,
      title: end.title,
      lines: [end.line, `${end.real} ${different}`],
    };
  }
  // Leaky (the $1 Yacht's quarry, her R9): the lake grew for her.
  if (ship.cause === "leaky")
    return {
      outcome,
      ...leakyCrossoverEnd(
        track,
        ship,
        name,
        leakyFacts(track, ship, holes),
        different
      ),
    };
  // The ice (the Endurance's month in the pack): weeks, not minutes.
  if (ship.cause === "crushed")
    return crushedCrossoverEnd(track, ship, name, realName, different, outcome);
  // The wind (the Vasa's afternoon): nothing opened her hull.
  // She sets no sails (sim README, "The Vasa's crossovers"): the gusts
  // push only on her hull, so her lean is the run's own.
  if (ship.cause === "gust" && outcome === "floated") {
    const lean = Math.round(mostLean(track));
    return {
      outcome,
      title: `The ${name} ${goesWord(ship)} on!`,
      lines: [
        lean < 10
          ? `With no sails up for the wind to push, the gusts leaned her only ${lean}°, and she went on out of the harbour.`
          : `The gusts leaned her ${lean}°, but she came back up and went on out of the harbour.`,
        `The real ${realName} sank in a few minutes, leaned over by the gusts on her tall sails. ${different}`,
      ],
    };
  }
  // The airstrike (the Lexington's day, her R14): back with the fleet
  // when nothing blew up in her, else afloat at midnight (not sunk that
  // evening). Honest: no claim she could have been saved.
  if (ship.cause === "airstrike" && outcome === "floated") {
    const home = track.events.some((e) => e.kind === "sheltered");
    return home
      ? {
          outcome,
          title: `The ${name} made it back to the fleet!`,
          lines: [
            ctx.aerialTorpedoes === false
              ? "With no torpedoes, only the bombs hit her, and nothing blew up inside her. She steamed on with the fleet."
              : "The planes' torpedoes and bombs hit her, but nothing blew up inside her, and she steamed on with the fleet.",
            `The real ${realName} sank that evening. ${different}`,
          ],
        }
      : {
          outcome,
          title: `The ${name} was still afloat at midnight`,
          lines: [
            "Nobody sank her that evening. At midnight she was still afloat, burning and drifting. No one can say whether she could have been saved.",
            `The real ${realName} was sunk that evening. ${different}`,
          ],
        };
  }
  // The Queen Mary's giant wave (her R6): how far the wave leaned her.
  if (isGiantWave(ship) && outcome === "floated")
    return giantWaveCrossoverEnd(track, ship, name, realName, different, ctx);
  // The story's own ship stayed afloat (the Olympic): say so (R14, R15).
  // The Storstad struck by the Empress: she really stayed afloat.
  const survived = STORY_SURVIVED.includes(real.id) || swapped;
  const vsReal =
    survived && !swapped
      ? `The real ${realName} stayed afloat. ${different}`
      : different;
  const rest =
    survived && !swapped && outcome === "floated"
      ? floorRest(track, ship, ctx)
      : null;
  if (rest)
    return {
      outcome,
      title: `The ${name} ${rest.title}`,
      lines: [rest.line, vsReal],
    };
  if (outcome === "floated" && swapped)
    return {
      outcome,
      title: `The ${name} stayed afloat!`,
      lines: [
        `The water stayed in the ${holes === 1 ? "room" : "rooms"} ${what} opened, and she floated on.`,
        `Just like the real ${name}, she stayed afloat. ${different}`,
      ],
    };
  if (outcome === "floated" && survived)
    return {
      outcome,
      title: `The ${name} stayed afloat!`,
      lines: [
        `The water stayed in the ${holes === 1 ? "room" : "rooms"} ${what} opened, and she floated on.`,
        `Just like the real ${realName}, she stayed afloat. ${different}`,
      ],
    };
  if (outcome === "floated") {
    const safe = track.events.find((e) => e.kind === "sheltered");
    if (ship.cause === "storm")
      return {
        outcome,
        title: `The ${name} made it to ${ship.shelter?.name ?? "shelter"}!`,
        lines: [
          `She held on through the storm and reached the shelter of ${ship.shelter?.name ?? "the bay"} at ${storyClockText(ship, safe?.realT ?? track.endT).replace(" ", "\u00a0")}, where the waves are smaller.`,
          `The real ${realName} sank in that storm. ${different}`,
        ],
      };
    return {
      outcome,
      title: `The ${name} stayed afloat!`,
      lines: [
        ship.cause === "wave"
          ? `She rode out ${what} and floated on.`
          : `The water stayed in the ${holes === 1 ? "room" : "rooms"} ${what} opened, and she floated on.`,
        `The real ${realName} did not. ${different}`,
      ],
    };
  }
  if (outcome === "aground" && ship.cause === "bomb")
    return {
      outcome,
      title: `The ${name} settled on the harbour bottom`,
      lines: [
        "The harbour is shallow: she came to rest on the bottom, upright, with her top still out of the water.",
        vsReal,
      ],
    };
  // At the wharf in the river (the Heritage's story): the shallow river
  // bed, not rocks.
  if (outcome === "aground" && isRiverCrash(ship)) {
    const last = track.frames[track.frames.length - 1];
    const onSide = leanFromUpright(last?.listDeg ?? 0) >= RIVER_SIDE_DEG;
    return {
      outcome,
      title: onSide
        ? `The ${name} lay down on her side at the wharf`
        : `The ${name} settled on the river bed`,
      lines: [
        onSide
          ? "The river at the wharf is not very deep, so she came to rest on her side on the bottom, part of her still above the water."
          : "The river at the wharf is not very deep, so she sat down on the bottom, still partly above the water.",
        vsReal,
      ],
    };
  }
  if (outcome === "aground")
    return {
      outcome,
      title: `The ${name} ran aground`,
      lines: [
        "She came to rest on the rocks by the shore, still partly out of the water, so she never sank all the way.",
        vsReal,
      ],
    };
  if (outcome === "capsized")
    return {
      outcome,
      title: `The ${name} turned upside down`,
      lines: [
        "She floats upside down, held up by air trapped inside her.",
        vsReal,
      ],
    };
  const sank = track.events.find((e) => e.kind === "stern-under");
  const at = sank?.realT ?? track.sankAtT ?? track.endT;
  // On her story's clock (a time-lapse story's hours, not shown seconds).
  const fromHit = Math.max(
    0,
    storyClockS(ship, at) - storyClockS(ship, ctx.firstHitS ?? 0)
  );
  const after =
    ship.cause === "storm"
      ? `the storm's ${storyClockText(ship, 0).replace(" ", "\u00a0")} report`
      : ship.cause === "rocks"
        ? "hitting the rocks"
        : ship.cause === "iceberg"
          ? "hitting the iceberg"
          : ship.cause === "adrift" || ship.cause === "carfire"
            ? "the fire"
            : ship.cause === "gust"
              ? "the first gust"
              : ship.cause === "airstrike"
                ? "the planes came"
                : ship.cause === "collision"
                  ? `${what} hit her`
                  : `${what} hit`;
  const broke = outcome === "broke-in-two" ? "broke in two and sank" : "sank";
  // The Andrea Doria's night is one night and a morning: the time is
  // enough (a month in the ice keeps its day).
  const when = isDoriaStory(ship)
    ? clockOnly(ship, at)
    : storyClockText(ship, at);
  return {
    outcome,
    title: `${END_NAME[ship.id] ?? fullNameOf(ship)} sank at ${when}`,
    lines: [
      `She ${broke} ${ship.cause === "carfire" ? dayCountWords(fromHit) : durationWords(fromHit)} after ${after}. She lies ${depthWords(ship.seaDepthM)} down.`,
      vsReal,
    ],
  };
}

/**
 * Another ship that rode out the Queen Mary's giant wave (her R6): her own
 * lean decides (physics: the wave's blow on her own side against her own
 * stability, sim README "The Queen Mary's crossovers"). A small lean is
 * told why: a giant too heavy to push, or a ship whose sides were lower
 * than the breaking crest's curl.
 */
function giantWaveCrossoverEnd(
  track: SimTrack,
  ship: ShipSpec,
  name: string,
  realName: string,
  different: string,
  ctx: EndContext
): EndWords {
  const lean = Math.round(mostLean(track));
  const wave = ctx.wave ?? "real";
  const vsReal = `The real ${realName} leaned far over too, and rolled back upright. ${different}`;
  if (lean >= 90)
    return {
      outcome: "floated",
      title: `The ${name} rolled past her side, and back!`,
      lines: [
        `The giant wave rolled her ${lean}°, right past her side, but she swung back upright.`,
        vsReal,
      ],
    };
  if (lean >= FAR_OVER_DEG)
    return {
      outcome: "floated",
      title: `The ${name} rolled back upright!`,
      lines: [
        `The giant wave leaned her ${lean}° over to her left side, and she rolled back upright.`,
        vsReal,
      ],
    };
  const why =
    wave === "ahead"
      ? `The wave came at her bow, so she climbed over it, leaning only ${lean}°.`
      : wave === "smaller"
        ? `The smaller wave leaned her only ${lean}°.`
        : isGiant(ship)
          ? `She is so big and heavy that the giant wave leaned her only ${lean}°.`
          : `The wave's curling top broke high, over her lower sides, so it leaned her only ${lean}°.`;
  return {
    outcome: "floated",
    title: `The ${name} rode out the giant wave!`,
    lines: [why, vsReal],
  };
}

/** Another ship in the fire at Pier 88 (R19): her own lean decides. */
function fireCrossoverEnd(
  track: SimTrack,
  name: string,
  realName: string,
  different: string,
  outcome: OutcomeId,
  harbour = false
): EndWords {
  // The fire at Pier 88, or in Hong Kong harbour (the Queen Elizabeth's).
  const where = harbour ? "in the harbour" : "at the pier";
  const floor = harbour ? "harbour floor" : "river bottom";
  const vsReal = `The real ${realName} rolled over ${where}. ${different}`;
  if (outcome === "floated")
    return {
      outcome,
      title: `The ${name} stayed upright ${where}!`,
      lines: [
        "The firefighters' water pooled on her top decks, but not enough to roll her over.",
        vsReal,
      ],
    };
  if (mostLean(track) >= ROLLED_DEG)
    return {
      outcome,
      title: `The ${name} rolled over ${where}`,
      lines: [
        harbour
          ? "The water the fireboats sprayed pooled up high on one side, and she rolled onto her side in the shallow harbour."
          : "The water the firefighters poured pooled up high on one side, and she rolled onto her side in the shallow river mud.",
        vsReal,
      ],
    };
  const lean = Math.round(
    leanFromUpright(track.frames[track.frames.length - 1]?.listDeg ?? 0)
  );
  const by = harbour ? "on the harbour floor" : "by the pier";
  return {
    outcome,
    title: `The ${name} sat down on the ${floor}`,
    lines: [
      lean >= 3
        ? `The water made her so heavy that she sat down on the mud ${by}, leaning ${lean}\u00b0, still mostly out of the water.`
        : `The water made her so heavy that she sat down on the mud ${by}, upright, still mostly out of the water.`,
      vsReal,
    ],
  };
}

export { ramFate, ramSank, type RamFate } from "./ram/fate";

/**
 * The ending a ram run records and its end card shows, for the struck
 * ship (`ramFate`): "floor" is sunk there (she rests on the 20 m bottom,
 * so the card says "Look at the wreck" and finds no `floated` ending):
 * `broke-in-two` if she broke, else `sank`; "capsized" (rolled past 90°,
 * floating so) is `capsized`, never `floated`. Any other fate is the
 * sim's own ending (`outcomeOf`): "filling" records `floated` (she was
 * still afloat when the run ended), though her card says she was still
 * filling.
 */
export function ramOutcomeOf(track: SimTrack): OutcomeId {
  const fate = ramFate(track);
  if (fate === "capsized") return "capsized";
  if (fate !== "floor") return outcomeOf(track);
  return track.brokeAtT !== null ? "broke-in-two" : "sank";
}

/** What became of a ship that did not stay afloat in ram mode, for the
 *  end card's title: "sank", or "turned over" (capsized). */
function ramGoneWords(fate: RamFate): string {
  return fate === "capsized" ? "turned over" : "sank";
}

/**
 * Ram mode's end card (R18): which ship sank, both, one or neither, from
 * both ships' tracks (`ramFate`), then a line for each, that it was an
 * accident and nobody was hurt, and a made-up ship named as one (R3).
 * `outcome` is the struck ship's (`outcomeOf`), as every run records.
 */
export function ramEndWords(
  target: SimTrack,
  rammer: SimTrack,
  ship: ShipSpec,
  rammerSpec: ShipSpec,
  ctx: EndContext = {}
): EndWords {
  const outcome = ramOutcomeOf(target);
  const tFate = ramFate(target);
  const rFate = ramFate(rammer);
  const tSank = ramSank(tFate);
  const rSank = ramSank(rFate);
  const T = TheShip(ship);
  const R = TheShip(rammerSpec);
  // A capsized ship (rolled past 90°, floating so) is no ship afloat: it
  // "turned over" (1.39).
  const tGone = ramGoneWords(tFate);
  // Afloat at the end but her water still rising: not "stayed afloat".
  const tFilling = tFate === "filling";
  const rGone = ramGoneWords(rFate);
  const title =
    tSank && rSank
      ? tGone === rGone
        ? `Both ships ${tGone}`
        : `${T} ${tGone}, and ${theShip(rammerSpec)} ${rGone}`
      : tSank
        ? `${T} ${tGone}`
        : rSank
          ? tFilling
            ? `${R} ${rGone}, and ${theShip(ship)} was still filling with water`
            : `${R} ${rGone}, ${theShip(ship)} stayed afloat`
          : tFilling
            ? `${T} was still filling with water`
            : "Both ships stayed afloat!";
  // The $1 Yacht in it: the same facts in her own words.
  const yacht = ramYachtEnd(target, ship, rammerSpec, tFate, rFate);
  if (yacht) {
    const extra = [
      "It was an accident, and nobody was hurt.",
      madeUpNote(rammerSpec, ship),
      sailingTodayNote(ship, rammerSpec),
    ].filter((l): l is string => !!l);
    return { outcome, title: yacht.title, lines: [...yacht.lines, ...extra] };
  }
  const sea = `${ramSeaName(ship)} is only ${depthWords(ship.seaDepthM)} deep, so part of her is still above the water.`;
  const lines: string[] = [];
  // The struck ship.
  if (tFate === "sank") {
    const sank = target.events.find((e) => e.kind === "stern-under");
    const at = sank?.realT ?? target.sankAtT ?? target.endT;
    const fromHit = Math.max(0, at - (ctx.firstHitS ?? 0));
    const broke = outcome === "broke-in-two" ? "broke in two and sank" : "sank";
    lines.push(
      `${T} ${broke} ${durationWords(fromHit)} after ${theShip(rammerSpec)}'s bow hit her. She lies ${depthWords(ship.seaDepthM)} down.`
    );
  } else if (tFate === "floor") {
    lines.push(
      `${T} ${target.brokeAtT !== null ? "broke in two and settled" : "filled with water and settled"} onto the bottom. ${sea}`
    );
  } else if (tFate === "capsized") {
    lines.push(
      `${T} filled with water on one side and rolled right over. She floats on her side or upside down, held up by the air trapped in her decks.`
    );
  } else if (tFilling) {
    lines.push(
      `Water was still pouring into ${theShip(ship)} when time ran out. She was still floating, but getting lower, so she was not safe yet.`
    );
  } else {
    const holes = ship.realNight;
    const wet = wetRooms(ship, holes);
    lines.push(
      holes.length === 0
        ? `${R}'s bow only dented her side, and she floated on.`
        : wet === 0
          ? `The hole in her side was above the water, so she floated on.`
          : `The water stayed in the ${wet === 1 ? "room" : "rooms"} ${theShip(rammerSpec)}'s bow opened, and ${theShip(ship)} floated on.`
    );
  }
  // The rammer.
  const rSea = `${ramSeaName(ship)} is only ${depthWords(rammerSpec.seaDepthM)} deep, so part of her is still above the water.`;
  lines.push(
    rFate === "sank"
      ? `${R}'s crumpled front filled with water, and she sank${tSank ? " too" : ""}.`
      : rFate === "capsized"
        ? `${R}'s crumpled front filled with water, and she rolled right over${tSank ? " too" : ""}.`
        : rFate === "floor"
          ? `${R}'s crumpled front filled with water, and she settled onto the bottom${tSank ? " too" : ""}. ${rSea}`
          : rammerSpec.realNight.length === 0
            ? `${R}'s bow was only dented, and she floated on.`
            : // The wall behind held only when her crush opened one room.
              new Set(rammerSpec.realNight.map((o) => o.compartmentId)).size ===
                1
              ? `${R}'s front was crumpled and took in some water, but the wall behind it held, and she floated on.`
              : `${R}'s front was crumpled and took in water, but she floated on.`
  );
  lines.push("It was an accident, and nobody was hurt.");
  const note = madeUpNote(rammerSpec, ship);
  if (note) lines.push(note);
  const today = sailingTodayNote(ship, rammerSpec);
  if (today) lines.push(today);
  return { outcome, title, lines };
}

/** The $1 Yacht's ram run in her own words (struck and sunk or afloat, or
 *  bouncing off), or null for any other run or fate. */
function ramYachtEnd(
  target: SimTrack,
  ship: ShipSpec,
  rammerSpec: ShipSpec,
  tFate: RamFate,
  rFate: RamFate
): { title: string; lines: string[] } | null {
  if (rFate !== "afloat") return null;
  if (ship.ramHull) {
    if (tFate !== "sank" && tFate !== "afloat") return null;
    return yachtRammedEnd(
      TheShip(rammerSpec),
      tFate === "sank" ? durationWords(target.sankAtT ?? target.endT) : null,
      depthWords(ship.seaDepthM),
      ship.realNight.length > 0
    );
  }
  return rammerSpec.smallCraft &&
    tFate === "afloat" &&
    ship.realNight.length === 0
    ? yachtRamsEnd(TheShip(ship))
    : null;
}

/** Where a ram run's sea is, as the end card names it: "The sea off
 *  Cowes" (the Hawke crash's), or "The river there" (the Empress's). */
function ramSeaName(
  ship: Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): string {
  return ramSeaOf(ship) === "empress" ? "The river there" : "The sea off Cowes";
}

/**
 * Ram mode's "What really happened" (R18): this crash never happened; the
 * Olympic's real afternoon with HMS Hawke, or (in the Empress's sea, 2.0)
 * the Empress's real night with the Storstad. The Storstad in her own sea
 * replaces the struck ship instead; the Storstad into the Empress there
 * did happen, and the note says so (only the aim was the player's).
 */
export function ramHistoryNote(
  ship: Pick<ShipSpec, "id" | "name"> &
    Partial<Pick<ShipSpec, "story" | "rammer">>,
  rammer: Pick<ShipSpec, "id" | "name">
): string {
  if (ramSeaOf(ship) === "empress") {
    const empress = getShip("empress");
    const storstad = getShip("storstad");
    const night = `the ${empress.name}'s night in the fog`;
    if (ship.id === "empress" && rammer.id === "storstad")
      return `${TheShip(storstad)} really did bump into the ${empress.name} that night. This time you aimed her yourself. ${historyNote(empress)}`;
    if (rammer.id === "storstad")
      return `This never really happened: it was ${night} with ${theShip(storstad)} bumping into ${theShip(ship)} instead of the ${empress.name}. ${historyNote(empress)}`;
    const into = ship.id === "empress" ? "her" : theShip(ship);
    return `This never really happened: it was ${night} with ${theShip(rammer)} bumping into ${into} instead of ${theShip(storstad)}. ${historyNote(empress)}`;
  }
  const olympic = getShip("olympic");
  const who =
    ship.id === "olympic"
      ? `the ${olympic.name}'s afternoon with ${theShip(rammer)} bumping into her`
      : `the ${olympic.name}'s afternoon with ${theShip(rammer)} bumping into ${theShip(ship)}`;
  return `This never really happened: it was ${who} instead of HMS Hawke. ${historyNote(olympic)}`;
}

/** The "What really happened" note (history, labelled as such). */
export const HISTORY_NOTE =
  "What really happened: the real Titanic sank at 2:20 AM. The ship Carpathia raced through the night, arrived at 4:10 AM and picked up the people in the lifeboats.";

/** Each ship's "What really happened" note. */
export function historyNote(
  ship: Pick<ShipSpec, "id" | "name"> &
    Partial<Pick<ShipSpec, "story" | "kraken">>
): string {
  if (ship.kraken) return KRAKEN_TRUTH;
  // Another ship in her wreck: whose story it was, then its history.
  if (ship.story && ship.story !== ship.id) {
    const real = getShip(ship.story);
    // The story's own rammer, struck instead (the Storstad in the
    // Empress's night, spec R9): the other way round from history.
    if (real.rammer?.kind === ship.id)
      return `This never really happened: in real life it was the ${ship.name} that bumped into the ${END_NAME[real.id] ?? real.name}. ${historyNote(real)}`;
    return `This was the ${END_NAME[real.id] ?? real.name}'s ${storyOf(real).period} with the ${ship.name} in it instead. ${historyNote(real)}`;
  }
  // Her end card says the people and her raising (R10): the note says
  // only how she went, so nothing is said twice.
  if (ship.id === "vasa")
    return "What really happened: on Sunday 10 August 1628 the brand-new warship Vasa set sail from Stockholm on her very first voyage. She sank after only about 1,300 m, 120 m from the island of Beckholmen.";
  if (ship.id === "endurance")
    return "What really happened: she sank on 21 November 1915, and everyone survived. In 2022 the Endurance22 explorers found her 3,008\u00a0m down, upright, her name still gold. She is a protected monument.";
  if (ship.id === "winterhaven") return LEAKY_HISTORY;
  if (ship.id === "revenge") return REVENGE_HISTORY;
  if (ship.id === "arabia") return ARABIA_HISTORY;
  if (ship.id === "icecream") return ICECREAM_HISTORY;
  if (ship.id === "felicity")
    return "What really happened: the fire began on 16 February 2022, and the crew were flown to the island of Faial. Tugs sprayed the ship and took her in tow, but on 1 March she leaned over in rough seas and sank. Nobody has ever visited her wreck.";
  if (ship.id === "triumph")
    return "What really happened: a fuel pipe leaked, and the fire started by accident. Nobody was hurt, and all 4,229 people on board got home. The ship was fixed and sailed again, and in 2019 she got a new name, Carnival Sunrise. She is still sailing today.";
  if (ship.id === "heritage")
    return "What really happened: it was an accident. The tanker's steering broke. Everyone got off onto the wharf or was helped out of the river by the crews of boats nearby, and nobody died. The Atlantic Asphalt floated and was fine. Investigators are still checking why her steering broke. The American Heritage still lies on her side at the wharf, and workers are taking her apart.";
  if (ship.id === "doria")
    return "What really happened: it was an accident in thick fog. The real Andrea Doria sank at 10:09\u00a0AM, 11 hours after the crash. The Stockholm's bow was crushed, but she floated and reached New York under her own power with 545 of the people she rescued aboard. She got a new bow and sailed for about 70 more years under many names, the last one Astoria. Now she is being taken apart at Ghent, in Belgium. The Andrea Doria lies on her right side about 75\u00a0m down, and divers call her the Mount Everest of diving.";
  if (ship.id === "empress")
    return "What really happened: it was an accident in thick fog. The Storstad's bow was crumpled, but she stayed afloat and steamed on to the city of Quebec. The real Empress of Ireland sank in about 14 minutes. She lies on her side on the river bed, and divers visit her today.";
  if (ship.id === "olympic")
    return "What really happened: nobody was hurt. The real Olympic went to Belfast, where she was built, to be mended. The shipyard borrowed a propeller shaft from her sister the Titanic, still being built there, so the Titanic sailed a little later.";
  // Her end card says where she was found (R13): the note says only how
  // she went.
  if (ship.id === "lexington")
    return "What really happened: on 8 May 1942, in the Battle of the Coral Sea, planes hit the aircraft carrier Lexington with two torpedoes and two bombs. Oil pumped across her stood her up straight again, but at 12:47\u00a0PM fumes from her cracked fuel tanks blew up inside her, and the fires spread. Everyone left her from 5:07\u00a0PM, and that evening the destroyer Phelps sank her with torpedoes. She went down at 7:52\u00a0PM.";
  if (ship.id === "arizona")
    return "What really happened: planes attacked the ships in Pearl Harbor that Sunday morning. At 8:06\u00a0AM a big bomb set off the Arizona's forward magazine, and she settled on the harbour bottom in about nine minutes. She is still there today, under a white memorial that people visit by boat.";
  if (ship.id === "elizabeth")
    return "What really happened: on Sunday 9 January 1972 fires broke out in several places at once. They were thought to be set on purpose, but no one was ever caught. Nobody died. On 10 January the fireboats' water rolled her onto her right side, and the fire burned on until 13 January. Her wreck was in a James Bond film, then was partly cut up for scrap. The rest lies buried under a container port.";
  if (ship.id === "normandie")
    return "What really happened: the fire started by accident at about 2:30\u00a0PM. It was out by the evening, but the water stayed in her, and at about 2:45\u00a0AM she rolled onto her side. She was never fixed: she was taken apart for scrap.";
  // Her epilogue (R6): she never sank; she is a hotel at Long Beach.
  if (ship.id === "mary")
    return "What happened next: she never sank. She sailed on until 1967, and ever since she has been a hotel and museum at Long Beach, California. You can even sleep aboard her today!";
  if (ship.id === "tokio") return TOY_HISTORY;
  if (ship.id === "poseidon")
    return "What really happened: nothing. The Poseidon is a made-up ship. Real ships have met waves nearly this big, and this shows what physics says could happen to a ship turned upside down.";
  if (ship.id === "carpathia")
    return "What really happened: the real Carpathia sank at about 11:00\u00a0AM, ten minutes after the U-boat's third torpedo. At about 1\u00a0PM the warship HMS Snowdrop came and picked up her lifeboats.";
  if (ship.id === "britannic")
    return "What really happened: the real Britannic was steaming up the Kea Channel when the mine went off. She sank at 9:07\u00a0AM, 55 minutes after the mine. British warships came and picked up the people in the lifeboats.";
  if (ship.id === "concordia")
    return "What really happened: the real Costa Concordia scraped the rocks at 9:45\u00a0PM. Her power failed, the wind pushed her back toward the island, and she came to rest on her side by the harbour at about 12:41\u00a0AM. Rescue boats came out from the island.";
  if (ship.id === "fitzgerald")
    return "What really happened: the real Edmund Fitzgerald sank in the storm just after 7:10\u00a0PM, about 17 miles from the shelter of Whitefish Bay. She very nearly made it. Experts still argue about why she sank.";
  return ship.id === "lusitania"
    ? "What really happened: the real Lusitania sank at 2:28\u00a0PM, just 18 minutes after the torpedo. Boats came out from the Irish coast and picked up the people in the lifeboats."
    : HISTORY_NOTE;
}
