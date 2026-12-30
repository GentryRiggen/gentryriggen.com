import type { SimEvent, SimEventKind } from "@/lib/shipwreck/sim/events";
import type { SimFrame } from "@/lib/shipwreck/sim/track";
import type { ShipId, StormSpec } from "@/lib/shipwreck/ships/types";
import { rampAt } from "@/lib/shipwreck/sim/waves";
import { hitTimeS } from "@/lib/shipwreck/sim/run";
import { normandie } from "@/lib/shipwreck/ships/normandie";
import { elizabeth } from "@/lib/shipwreck/ships/elizabeth";
import { storyClockS } from "@/lib/shipwreck/ships/clockLapse";
import { ARIZONA_BOMB } from "@/lib/shipwreck/ships/arizona";
import { DORIA_TIMES } from "@/lib/shipwreck/ships/doria";
import { VASA_GUSTS, VASA_WIND } from "@/lib/shipwreck/ships/vasa";
import {
  LEX_EXPLOSION,
  LEXINGTON_TIMES,
  lexington,
} from "@/lib/shipwreck/ships/lexington";
import {
  TRIUMPH_CALM_TIMES,
  TRIUMPH_TIMES,
} from "@/lib/shipwreck/ships/triumph";
import {
  felicity,
  FELICITY_CALM_SHELTER,
  FELICITY_TIMES,
} from "@/lib/shipwreck/ships/felicity";
import { alarmLevel, fireState } from "@/lib/shipwreck/felicity/fireState";
import { fireGlowAt } from "@/components/shipwreck/scene/triumphDeckLayout";
import {
  ENDURANCE_SCENE_CUES,
  squeezeAt,
} from "@/components/shipwreck/scene/enduranceIce";
import {
  firstWaterT,
  gustDarkness,
  gustShare,
  heelPastT,
  SALUTE_T,
} from "@/components/shipwreck/scene/vasaMoments";
import {
  MAST_CRACK_T,
  MAST_SPLASH_T,
} from "@/components/shipwreck/scene/revenge/mastFall";
import { REVENGE_TIMES } from "@/lib/shipwreck/ships/revenge";
import { SNAG_TIMES } from "@/lib/shipwreck/ships/snag";
import {
  anyHoseOn,
  fireOutT,
  flameIntensity,
  HARBOUR_FIRE,
} from "@/components/shipwreck/scene/fireEffects";
import {
  blastTimes,
  bombsFor,
  explosionsOf,
  fireAt,
  isPhelpsHit,
  LEVEL_PASSES,
} from "@/components/shipwreck/scene/coralMoments";

/** Every one-shot the night can make. No voices of any kind. */
export type Cue =
  | "scrape"
  | "rocket"
  | "davit"
  | "creak"
  | "creakFar"
  | "rush"
  | "funnel"
  | "powerDown"
  | "breakup"
  | "plunge"
  | "thud"
  | "torpedo"
  | "boom"
  | "mine"
  | "whistle"
  | "hardHit"
  | "bowDown"
  | "gull"
  | "splash"
  | "plunk"
  | "swell"
  | "hatch"
  | "waveCrash"
  | "planes"
  | "bombFall"
  | "glug"
  | "twang"
  | "tugHorn"
  | "applause"
  | "crack"
  | "timbers"
  | "mastCrash"
  | "penguin"
  | "cannon"
  | "gust"
  | "alarmWee"
  | "alarmHonk"
  | "alarmChirp"
  | "tyrePop"
  | "chaChing"
  | "craneCreak"
  | "drip"
  | "bubble"
  | "gulp"
  | "burp"
  | "cheer"
  | "boxClank"
  | "toyRattle"
  | "duckSqueak";

/** A sound at its own moment in a run (the $1 Yacht's, `leakyCues.ts`; each
 *  person's splash, `peopleCues.ts`). */
export interface SceneCue {
  t: number;
  cue: Cue;
  level: number;
  /** One of many (a drip): kept to the cue's own gap at a fast speed. */
  isFill?: boolean;
}

/** Which event makes which cue (events not listed make none). */
export const EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  collision: "scrape",
  rocket: "rocket",
  "boat-lowered": "davit",
  "last-boat": "davit",
  "forecastle-under": "rush",
  "bridge-under": "rush",
  "funnel-falls": "funnel",
  "lights-out": "powerDown",
  breakup: "breakup",
  "bow-under": "plunge",
  "stern-under": "plunge",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/**
 * The Lusitania's afternoon: her torpedo is a muffled thud (no scrape), the
 * second explosion a deeper, longer rumble, and she fired no rockets.
 */
export const LUSITANIA_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  collision: "torpedo",
  explosion: "boom",
  rocket: undefined,
};

/**
 * The Edmund Fitzgerald's afternoon: the run opens at 3:30 PM with the damage
 * already done, so no scrape, only a quiet storm swell. Each hatch cover that
 * gives way sounds (rate limited), and her end is the shared breakup, dive
 * and landing. No rocket, no whistle (her funnel never falls).
 */
export const FITZGERALD_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  collision: "swell",
  "hatch-fails": "hatch",
  "lights-out": "powerDown",
  breakup: "breakup",
  "bow-under": "plunge",
  "stern-under": "plunge",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/**
 * The Britannic's morning: the mine is one deep, short boom (no scrape, no
 * rockets), the shared funnel, breakup and plunge cues for her end, and her
 * 09:00 signal (her only `radio`, index 0) is two long blasts of her whistle.
 */
export const BRITANNIC_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  // The run's own t = 0 `collision` is the mine; the scripted `explosion`
  // sounds it, so the shared scrape stays silent. No rockets.
  explosion: "mine",
  radio: "whistle",
  "boat-lowered": "davit",
  "last-boat": "davit",
  "forecastle-under": "rush",
  "bridge-under": "rush",
  "funnel-falls": "funnel",
  "lights-out": "powerDown",
  breakup: "breakup",
  "bow-under": "plunge",
  "stern-under": "plunge",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/**
 * The event after which the Britannic is gone: her scripted events (the
 * 9:00 whistle, a late boat) are still in a What if's list, but make no cue.
 */
export const BRITANNIC_GONE_EVENT: SimEventKind = "stern-under";

/**
 * The scripted extras that go quiet once she is gone. Her seabed thuds and
 * breakup are real sim events that follow `stern-under`, so they still sound.
 */
const BRITANNIC_SCRIPTED: ReadonlySet<SimEventKind> = new Set<SimEventKind>([
  "radio",
  "boat-lowered",
  "last-boat",
]);

/**
 * The Carpathia's morning (open Atlantic): her first torpedo (the run's
 * t = 0 `collision`) and the 10:50 one are a hard double thud, the second,
 * 8 s later in the engine room (`torpedo-hit`, hit 2), the deep rumble. She
 * fires her rockets by daylight. Her going down is bow first. No voices.
 */
export const CARPATHIA_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  collision: "hardHit",
  rocket: "rocket",
  "boat-lowered": "davit",
  "last-boat": "davit",
  "forecastle-under": "rush",
  "bridge-under": "rush",
  "funnel-falls": "funnel",
  "lights-out": "powerDown",
  breakup: "breakup",
  "bow-under": "bowDown",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/**
 * The events a ship with no engines (`CueInput.sails`) makes no cue for in
 * a steamship's story: no funnel to fall, no steam whistle (the Britannic's
 * 9:00 signal; the Vasa rings her bell, as her caption says).
 */
const SAILING_SILENT: ReadonlySet<SimEventKind> = new Set<SimEventKind>([
  "funnel-falls",
  "radio",
]);

/** The Carpathia's hit that is the engine room's deep rumble (hit 2). */
export const CARPATHIA_ENGINE_HIT = 2;

/**
 * Her cue for an event in `list` (the run's events, in time order): the
 * engine-room hit's rumble, her other hits' thud, and her going-down cue
 * on whichever of `bow-under` and `stern-under` comes first, so a What-if
 * that takes her stern first sounds it too (the later one is quiet). The
 * rest from `CARPATHIA_EVENT_CUES`.
 */
export function carpathiaCueFor(
  e: SimEvent,
  list: readonly SimEvent[]
): Cue | undefined {
  if (e.kind === "torpedo-hit")
    return e.index === CARPATHIA_ENGINE_HIT ? "boom" : "hardHit";
  if (e.kind === "bow-under" || e.kind === "stern-under") {
    const first = list.find(
      (x) => x.kind === "bow-under" || x.kind === "stern-under"
    );
    return first === e ? "bowDown" : undefined;
  }
  return CARPATHIA_EVENT_CUES[e.kind];
}

/** Her gulls are this many times rarer, far from any coast. */
export const CARPATHIA_GULL_RARITY = 2.5;

/**
 * The Poseidon's events make no cue yet (her wave, her roll and her long
 * float are for her own sound design): silent, never the Titanic's.
 */
export const POSEIDON_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {};

/**
 * The Olympic's afternoon (R20): the Titanic's sounds, the Hawke's blow
 * the iceberg's crunch (the `collision` scrape). Nobody left her, so no
 * rockets and no davits even if a run ever scripts them (a crossover into
 * her story inherits her empty list). A What if that sinks her keeps the
 * Titanic's going-down cues.
 */
export const OLYMPIC_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  rocket: undefined,
  "boat-lowered": undefined,
  "last-boat": undefined,
};

/**
 * The Storstad crash (the Empress's night, spec R14): the Olympic's
 * collision sounds, the Storstad's blow the same crunch. Nobody is shown
 * leaving her, so no rockets or davits; her going down keeps the
 * Titanic's cues. (A fog horn is a follow-up.)
 */
export const EMPRESS_EVENT_CUES: Partial<Record<SimEventKind, Cue>> =
  OLYMPIC_EVENT_CUES;

/**
 * The Andrea Doria's night (her spec's R11): the Stockholm's blow the
 * shared crunch, her low side's boats the davits, her lights, her roll
 * and her going down the Titanic's cues. She fired no rockets. Her
 * story's own sounds come at its times (`DORIA_CUES`), and her list
 * creaks (`LIST_CREAK_SHIPS`).
 */
export const DORIA_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  rocket: undefined,
};

/**
 * The Andrea Doria's own sounds at her story's times (every run of her
 * story where the ships meet): a liner's long whistle as the Île de
 * France arrives at 2 AM and as she steams away at dawn, and the
 * photographers' plane flying over in the morning.
 */
export const DORIA_CUES: readonly { t: number; cue: Cue }[] = [
  { t: DORIA_TIMES.ileDeFrance, cue: "whistle" },
  { t: DORIA_TIMES.ileLeaves, cue: "whistle" },
  { t: DORIA_TIMES.planes, cue: "planes" },
];

/**
 * The Atlantic Asphalt crash (the American Heritage's afternoon, spec
 * R13): the Olympic's collision sounds, the tanker's blow the same
 * crunch; nobody is shown leaving her, so no rockets or davits. Her list
 * creaks (`LIST_CREAK_SHIPS`) as she lies down at the wharf.
 */
export const HERITAGE_EVENT_CUES: Partial<Record<SimEventKind, Cue>> =
  OLYMPIC_EVENT_CUES;

/**
 * The fire at Pier 88 (R21): the fire starting is no crash (no scrape at
 * t = 0), nobody took to the boats and nothing was fired; her lights going
 * out and her settling into the mud keep the Titanic's cues. Her fire and
 * hoses are beds (`BedState.fire`, `hose`), and her list creaks
 * (`LIST_CREAK_SHIPS`).
 */
export const NORMANDIE_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  collision: undefined,
  rocket: undefined,
  "boat-lowered": undefined,
  "last-boat": undefined,
};

/**
 * The Carnival Triumph's days adrift: the fire starting is no crash (no
 * scrape at t = 0), nobody took to the boats and nothing was fired; her
 * power going out keeps the shared cue. Her own sounds come at her story's
 * times (`TRIUMPH_CUES`): her fire is a gentle bed (`BedState.fire`).
 */
export const TRIUMPH_EVENT_CUES: Partial<Record<SimEventKind, Cue>> =
  NORMANDIE_EVENT_CUES;

/**
 * The Endurance's month in the ice: no crash at the first event, but the
 * floes' groan (a creak); her boats lowered to the ice and her light going
 * out keep the shared cues; no rockets. Her ice's own sounds come at her
 * story's times (`ENDURANCE_SCENE_CUES`: the floes' cracks, her masts'
 * crash, the penguins' calls), and her timbers groan while the floes
 * squeeze her (`squeezeAt`).
 */
export const ENDURANCE_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  collision: "creak",
  rocket: undefined,
};

/**
 * The air raid (the Arizona's morning, spec R11): each formation is a
 * propeller drone flying over (`planes`, scheduled from `ARIZONA_BOMB`,
 * the first at the alarm), each near miss and the big bomb a falling
 * whistle and a splash (`bombFall`), her magazine the deep `boom`, her
 * settling the shared thuds. No lights in daylight; no guns, no voices.
 */
export const ARIZONA_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  collision: "planes",
  "torpedo-hit": "bombFall",
  explosion: "boom",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/**
 * The Carnival Triumph's own sounds at her story's times (spec R18, every
 * run of her story): a slow glug when the toilets stop, the tugs' horns as
 * they arrive and at the pier, the tow line's twang as it snaps, and the
 * applause (clapping and party toots, no voices) when she is in.
 */
export const TRIUMPH_CUES: readonly { t: number; cue: Cue }[] = [
  { t: TRIUMPH_TIMES.toilets, cue: "glug" },
  { t: TRIUMPH_TIMES.tugsArrive, cue: "tugHorn" },
  { t: TRIUMPH_TIMES.lineSnaps, cue: "twang" },
  { t: TRIUMPH_TIMES.newTug, cue: "tugHorn" },
  { t: TRIUMPH_TIMES.docked, cue: "tugHorn" },
  { t: TRIUMPH_TIMES.docked + 2, cue: "applause" },
];

/**
 * The Felicity Ace's days burning: no crash at the start, nobody's boats
 * creak and nothing is fired; her list creaks (`LIST_CREAK_SHIPS`) and her
 * going down keeps the shared cues.
 */
export const FELICITY_EVENT_CUES: Partial<Record<SimEventKind, Cue>> =
  NORMANDIE_EVENT_CUES;
/** Her story's own sounds: the tugs' horns as they come and take the tow. */
export const FELICITY_CUES: readonly { t: number; cue: Cue }[] = [
  { t: FELICITY_TIMES.tugsArrive, cue: "tugHorn" },
  { t: FELICITY_TIMES.towStarts, cue: "tugHorn" },
];
/** With no fire: a cheer as she ties up at Davisville with every car. */
export const FELICITY_CALM_CUES: readonly { t: number; cue: Cue }[] = [
  { t: FELICITY_CALM_SHELTER.t, cue: "applause" },
];
/** Her fire's bed (0..1) at its height: under the alarms. */
export const FELICITY_FIRE_BED = 0.75;
/** The car alarms take turns, in this order (wee-oo, honk honk, chirps). */
const ALARM_TURNS: readonly Cue[] = [
  "alarmWee",
  "alarmHonk",
  "alarmChirp",
  "alarmHonk",
  "alarmWee",
  "alarmChirp",
  "alarmChirp",
];
/** Wall seconds between alarms at the chorus's height and when few go. */
export const ALARM_FAST_S = 0.55;
export const ALARM_SLOW_S = 4;
/** Wall seconds between tyre pops at the fire's height. */
export const TYRE_POP_S = 1.7;

/** Her What if with no fire (R11): only the cheer as she ties up on time. */
export const TRIUMPH_CALM_CUES: readonly { t: number; cue: Cue }[] = [
  { t: TRIUMPH_CALM_TIMES.docked + 2, cue: "applause" },
];

/** Her fire's bed (0..1): gentle, half the Normandie's at its height. */
export const TRIUMPH_FIRE_BED = 0.5;

/** When her fire is out (her story's hoses stop: 8 PM). */
const PIER_FIRE_OUT_T = fireOutT(normandie.hoses);

/**
 * The Queen Elizabeth's fire in Hong Kong harbour: as the Normandie's (no
 * crash at the start, no boats, nothing fired; her list creaks), her fire
 * and the fireboats' hoses beds. Her fire roars on all night, on her story
 * clock (`storyClockS`).
 */
export const ELIZABETH_EVENT_CUES: Partial<Record<SimEventKind, Cue>> =
  NORMANDIE_EVENT_CUES;
const HARBOUR_HOSES_OFF_T = storyClockS(elizabeth, fireOutT(elizabeth.hoses));

/**
 * The Queen Mary's gale: no event makes a cue (her `collision` marks the
 * wave's coming, not a blow on her). The giant wave's crash is her storm's
 * group breaking on her (as every storm's waves), her heel creaks
 * (`LIST_CREAK_SHIPS`), and the gale's wind and seas are her beds.
 */
export const MARY_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {};

/**
 * The Vasa's afternoon: nothing strikes her (no scrape at the first
 * moment), no rockets, no electric lights in 1628; the sea's rush through
 * her gunports and her settling keep the shared cues. Her gusts and salute
 * come with her scene.
 */
export const VASA_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  collision: undefined,
  rocket: undefined,
  "lights-out": undefined,
};

/**
 * The Vasa's own sounds at shown times, from her run (`noGusts`: the "No
 * gusts" What if, the breeze alone): the salute as she gets under way;
 * each gust's wind; the sea rushing in at her gunports when it first comes
 * aboard; her timbers groaning as she goes over. Her gulls and her heel's
 * creaks come with the shared scheduler.
 */
export function vasaSceneCues(
  frames: readonly SimFrame[],
  noGusts = false
): { t: number; cue: Cue }[] {
  const out: { t: number; cue: Cue }[] = [{ t: SALUTE_T, cue: "cannon" }];
  if (!noGusts) for (const g of VASA_GUSTS) out.push({ t: g.t, cue: "gust" });
  const water = firstWaterT(frames);
  if (water !== null) out.push({ t: water, cue: "rush" });
  const over = heelPastT(frames);
  if (over !== null) out.push({ t: over, cue: "timbers" });
  return out.sort((a, b) => a.t - b.t);
}

const VASA_GUST_LOUD = gustDarkness(VASA_WIND);
/**
 * How hard the Vasa's wind blows over her breeze at shown `t` (0..1): each
 * gust's share, the stronger gust louder (her wind bed swells with it).
 */
export function vasaGustWind(t: number, noGusts = false): number {
  if (noGusts) return 0;
  let w = 0;
  VASA_GUSTS.forEach((g, k) => {
    w = Math.max(w, gustShare(g, t) * VASA_GUST_LOUD[k]);
  });
  return w;
}

/**
 * The Lexington's Coral Sea (spec R10, reusing the Arizona's sounds): the
 * first aerial torpedo's hit a muffled `torpedo` (her `collision`), her
 * gasoline vapour's blasts the deep `boom` (the Phelps's torpedoes are
 * `torpedo`s: `lexingtonCueFor`), her settling the shared thuds. No
 * rockets, no lights going out; no guns, no voices.
 */
export const LEXINGTON_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  collision: "torpedo",
  explosion: "boom",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/**
 * The $1 Yacht's morning: a splash as the crane lets her go, a bubble as
 * one end goes under, one great gulp as the last of her does, a bump on
 * the bottom. No crash, rockets, boats, whistles or lights going out. Her
 * drips, her people's splashes and the rest come from her run
 * (`leakyCues.ts`, `CueInput.scene`).
 */
export const WINTERHAVEN_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  collision: "splash",
  "bow-under": "bubble",
  "stern-under": "gulp",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/** Her event's cue: the Phelps's torpedoes thud, her blasts boom. */
export function lexingtonCueFor(e: SimEvent): Cue | undefined {
  if (e.kind === "explosion" && e.index !== undefined && isPhelpsHit(e.index))
    return "torpedo";
  return LEXINGTON_EVENT_CUES[e.kind];
}

/**
 * The Lexington's attack at its story times (every run of her story): each
 * pass of planes a drone flying over, the second aerial torpedo's hit, each
 * bomb's whistle and splash or blast.
 */
export const LEXINGTON_SCENE_CUES: readonly { t: number; cue: Cue }[] = [
  { t: LEXINGTON_TIMES.planes, cue: "planes" as Cue },
  ...LEVEL_PASSES.map((p) => ({ t: p.t, cue: "planes" as Cue })),
  { t: LEXINGTON_TIMES.torpedo2, cue: "torpedo" as Cue },
  ...bombsFor(lexington).map((b) => ({ t: b.t, cue: "bombFall" as Cue })),
].sort((a, b) => a.t - b.t);

/**
 * Her fire's bed (0..1) at shown `t` from the run's events: it grows from
 * the first blast with the fire (`fireAt`) and stops as she goes under:
 * at her last blast, or at her stern going under for a ship in her story
 * that outlives that blast's time (no last blast in her run).
 */
export function lexingtonFireBed(
  events: readonly SimEvent[],
  t: number
): number {
  const ex = explosionsOf(events);
  const sunk = ex.find((e) => e.index === LEX_EXPLOSION.sinking);
  if (sunk) return t >= sunk.t ? 0 : fireAt(blastTimes(ex), t).k;
  const under = events.find((e) => e.kind === "stern-under");
  if (under && t >= under.t) return 0;
  return fireAt(blastTimes(ex), t).k;
}

/**
 * The Queen Anne's Revenge's evening: the sand grinding under her (its own
 * scrape), no rockets, no electric lights in 1718. Her timbers, her mast
 * and the sea's rush come at her story's times (`revengeSceneCues`); her
 * guns are the player's (`gunVoices.ts`).
 */
export const REVENGE_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  collision: undefined,
  rocket: undefined,
  "lights-out": undefined,
};

/** What came of the sandbar in this run (`atSandbar`). */
export interface BarCues {
  strikes: boolean;
  holed: boolean;
}

/** Her crunch, her mast and her planks, at shown times; none she misses. */
export function revengeSceneCues(bar: BarCues): { t: number; cue: Cue }[] {
  if (!bar.strikes) return [];
  if (!bar.holed) return [{ t: 0, cue: "scrape" }];
  return [
    { t: 0, cue: "hardHit" },
    { t: 0.1, cue: "scrape" },
    { t: 1.6, cue: "timbers" },
    { t: MAST_CRACK_T, cue: "crack" },
    { t: MAST_SPLASH_T - 0.4, cue: "mastCrash" },
    { t: MAST_SPLASH_T + 7, cue: "rush" },
    { t: REVENGE_TIMES.slides, cue: "timbers" },
  ];
}

/**
 * The steamboat Arabia's evening: the crack of the tree and the river
 * rushing in come at her story's times (`arabiaSceneCues`); oil lamps, so
 * no lights to fail, and nothing was fired.
 */
export const ARABIA_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  ...EVENT_CUES,
  collision: undefined,
  rocket: undefined,
  "lights-out": undefined,
};

/**
 * The Ice Cream Ship's hot day: its drips and splats come at the melt's own
 * times (`meltCues.ts`); a gulp as the sea closes over her.
 */
export const ICECREAM_EVENT_CUES: Partial<Record<SimEventKind, Cue>> = {
  "boat-lowered": "davit",
  "bow-under": "bubble",
  "stern-under": "gulp",
  "bow-lands": "thud",
  "stern-lands": "thud",
};

/** The snag through her, and the river after it; none she steers round. */
export function arabiaSceneCues(snag: BarCues): { t: number; cue: Cue }[] {
  if (!snag.strikes) return [];
  if (!snag.holed) return [{ t: 0, cue: "thud" }];
  return [
    { t: 0, cue: "hardHit" },
    { t: SNAG_TIMES.through * 0.6, cue: "crack" },
    { t: SNAG_TIMES.through, cue: "timbers" },
    { t: 5, cue: "rush" },
    { t: 34, cue: "timbers" },
    { t: 70, cue: "glug" },
  ];
}

/** The event-to-cue map for a ship (the Titanic's is `EVENT_CUES`). */
export function eventCuesFor(ship: ShipId): Partial<Record<SimEventKind, Cue>> {
  if (ship === "normandie") return NORMANDIE_EVENT_CUES;
  if (ship === "arizona") return ARIZONA_EVENT_CUES;
  if (ship === "poseidon") return POSEIDON_EVENT_CUES;
  if (ship === "lusitania") return LUSITANIA_EVENT_CUES;
  if (ship === "fitzgerald") return FITZGERALD_EVENT_CUES;
  if (ship === "britannic") return BRITANNIC_EVENT_CUES;
  if (ship === "carpathia") return CARPATHIA_EVENT_CUES;
  if (ship === "olympic") return OLYMPIC_EVENT_CUES;
  if (ship === "empress") return EMPRESS_EVENT_CUES;
  if (ship === "heritage") return HERITAGE_EVENT_CUES;
  if (ship === "triumph") return TRIUMPH_EVENT_CUES;
  if (ship === "felicity") return FELICITY_EVENT_CUES;
  if (ship === "endurance") return ENDURANCE_EVENT_CUES;
  if (ship === "doria") return DORIA_EVENT_CUES;
  if (ship === "elizabeth") return ELIZABETH_EVENT_CUES;
  if (ship === "mary" || ship === "tokio") return MARY_EVENT_CUES;
  if (ship === "vasa") return VASA_EVENT_CUES;
  if (ship === "revenge") return REVENGE_EVENT_CUES;
  if (ship === "arabia") return ARABIA_EVENT_CUES;
  if (ship === "icecream") return ICECREAM_EVENT_CUES;
  if (ship === "lexington") return LEXINGTON_EVENT_CUES;
  if (ship === "winterhaven") return WINTERHAVEN_EVENT_CUES;
  return EVENT_CUES;
}

/** The wind's loudness (0..1) from the storm's sea at shown time `t`. */
export const WIND_FULL_KN = 60;
export function windAt(
  storm: StormSpec | undefined,
  scale: number,
  t: number
): number {
  if (!storm) return 0;
  return Math.min(1, (storm.windKn / WIND_FULL_KN) * rampAt(storm, t) * scale);
}

/** Seconds (wall clock) before the same cue may sound again. */
export const CUE_GAP_S: Record<Cue, number> = {
  scrape: 4,
  rocket: 0.6,
  davit: 0.8,
  creak: 1,
  creakFar: 3,
  rush: 2,
  funnel: 1,
  powerDown: 2,
  breakup: 4,
  plunge: 4,
  thud: 2,
  // Under the stagger between a multi-torpedo run's hits (3 s).
  torpedo: 2,
  boom: 4,
  mine: 4,
  // Two long blasts take about 9 s.
  whistle: 12,
  // Under the 8 s between her first two hits.
  hardHit: 2,
  bowDown: 30,
  gull: 4,
  splash: 2,
  // Her people going in (1.78), often two or three close together.
  plunk: 0.3,
  swell: 6,
  hatch: 3,
  waveCrash: 2,
  // A fly-over lasts about 8 s; formations come minutes apart.
  planes: 6,
  bombFall: 2,
  // Her own (the Carnival Triumph's), each at its story time.
  glug: 4,
  twang: 2,
  // Two blasts take about 3 s.
  tugHorn: 4,
  applause: 6,
  // The Endurance's own, at her story's times (`ENDURANCE_SCENE_CUES`).
  crack: 0.5,
  timbers: 2,
  mastCrash: 2,
  penguin: 2,
  // The Vasa's own, at her story's times (`vasaSceneCues`).
  cannon: 4,
  gust: 6,
  // The Felicity Ace's cars: a chorus, so each kind may overlap the rest.
  alarmWee: 2.2,
  alarmHonk: 1.4,
  alarmChirp: 1.1,
  tyrePop: 0.5,
  // The $1 Yacht's, from her run (`leakyCues.ts`).
  chaChing: 2,
  craneCreak: 1.5,
  drip: 0.7,
  bubble: 1.2,
  gulp: 6,
  burp: 6,
  cheer: 4,
  // The toy spill's, from her run (`toyCues.ts`).
  boxClank: 0.3,
  toyRattle: 2,
  duckSqueak: 0.35,
};

/** The Endurance's timbers groan once the squeeze passes this (0..1)... */
export const ICE_GROAN_FROM = 0.25;
/** ...every this many seconds when it is light, 2 s at its worst. */
export const ICE_GROAN_SLOW_S = 7;

/** Short cues are skipped from this speed up; beds and long cues stay. */
export const THIN_FROM_SPEED = 30;
const SHORT: ReadonlySet<Cue> = new Set<Cue>([
  "rocket",
  "davit",
  "creak",
  "creakFar",
  "powerDown",
  "gull",
]);

/** Trim (degrees) the hull starts to complain at, and where it is loudest. */
export const CREAK_FROM_DEG = 2;
export const CREAK_FULL_DEG = 25;
/**
 * Ships whose list creaks too (her roll, not just her trim): the strain is
 * the larger of the trim's and the list's, which runs from
 * LIST_CREAK_FROM_DEG to full at LIST_CREAK_FULL_DEG. In every view.
 */
export const LIST_CREAK_SHIPS: readonly ShipId[] = [
  "concordia",
  "normandie",
  "heritage",
  "doria",
  "elizabeth",
  "mary",
  "tokio",
  "vasa",
  "felicity",
  "revenge",
  "arabia",
];
export const LIST_CREAK_FROM_DEG = 5;
export const LIST_CREAK_FULL_DEG = 40;
/** Seconds between hull creaks at the quietest and loudest trim. */
export const CREAK_SLOW_S = 7;
export const CREAK_FAST_S = 1.2;
/** Seconds between the distant creaks heard under water. */
export const FAR_CREAK_S = 5;

/** Seconds between the distant gulls (a floor and a spread). */
export const GULL_MIN_S = 9;
export const GULL_SPREAD_S = 8;
/** Gulls stop once she is listing past this strain (0..1). */
export const GULL_UNTIL_STRAIN = 0.5;

/** What the scheduler reads from the playback store each change. */
export interface CueInput {
  t: number;
  playing: boolean;
  /** The speed playback really runs at (1 in the slow-mo windows). */
  speed: number;
  /** Bumped by every seek and camera change. */
  snapId: number;
  underwater: boolean;
  /** Wall clock, seconds. */
  now: number;
  /** The ship on the stage (the Titanic when left out). */
  ship?: ShipId;
  /** Walking the deck (left out: not walking). */
  walk?: WalkCueInput;
  /** The run's torpedo hits (each lands at `hitTimeS`; the first is the
   *  collision event). */
  hits?: number;
  /** The run's storm (with `stormScale`): wind, and its wave groups' crashes. */
  storm?: StormSpec;
  stormScale?: number;
  /** 0..1 of her starting speed (the scene's wake amount); the Britannic's
   *  engines follow it. Left out without a scene. */
  way?: number;
  /** The rammer steams past and never touches her (the American
   *  Heritage's "Steering works", R9): no crunch at the collision event.
   *  Left out: false. */
  noBlow?: boolean;
  /** The Carnival Triumph's What if with no fire (her R11): no fire bed,
   *  no glug, no tugs; only the cheer when she ties up on time. */
  noFire?: boolean;
  /** Her own cars are aboard (the Felicity Ace on the stage): their alarms
   *  and tyres sound in her story. Left out: no cars. */
  cars?: boolean;
  /** The Endurance's What if with the ice letting go (her R8): no cracks,
   *  no groaning timbers, no masts crashing. */
  iceFree?: boolean;
  /** The Vasa's What if with no gusts (the breeze alone): no gust's wind. */
  noGusts?: boolean;
  /** What came of the sandbar (the Queen Anne's Revenge's evening). */
  bar?: BarCues;
  /** What came of the snag (the steamboat Arabia's evening). */
  snag?: BarCues;
  /**
   * The ship on the stage has no steam (`hasNoSteam`: the Vasa or the $1
   * Yacht in a steamship's story): no steam, engines or machinery hum, and no
   * falling funnel or steam whistle. Left out: false.
   */
  sails?: boolean;
  /** The run's own sounds at their moments, in time order (the $1 Yacht's
   *  lake: `leakyCues.ts`; people splashing in: `peopleCues.ts`). Left out:
   *  none. */
  scene?: readonly SceneCue[];
}

/** What the walk tells the sound (from the scene runtime). */
export interface WalkCueInput {
  /** "boat": riding a lifeboat (no splash). */
  phase: "off" | "deck" | "water" | "boat";
  /** Bumped each time they go into the sea. */
  splash: number;
  /** Standing in a room inside her (not on her open deck). */
  inside?: boolean;
  /**
   * 0..1 the water around them inside her (0 dry, 1 at a metre): the
   * deepest of their room and the rooms open to it.
   */
  wet?: number;
}

/** Inside her (LIST_CREAK_SHIPS): the hull groans around you over this heel. */
export const INSIDE_CREAK_FROM_DEG = 15;
/** ...every INSIDE_CREAK_MIN_S to INSIDE_CREAK_MIN_S + INSIDE_CREAK_SPREAD_S. */
export const INSIDE_CREAK_MIN_S = 4;
export const INSIDE_CREAK_SPREAD_S = 4;

/** The held sounds, written by the scheduler and read by the beds. */
export interface BedState {
  /** Steam is venting (between steam-start and steam-stop, while playing). */
  steam: boolean;
  /** 0..1 how much power the ship has: the machinery hum. */
  power: number;
  /** 0..1 the hull's strain, from her trim (and her list: LIST_CREAK_SHIPS). */
  strain: number;
  underwater: boolean;
  speed: number;
  /** Which ship's afternoon or night the beds make (Titanic if absent). */
  ship?: ShipId;
  /** 0..1 how hard the wind blows (the storm's, rising with its sea; the
   *  Vasa's gusts over her breeze). */
  wind?: number;
  /** 0..1 the water around the walker inside her (left out: none). */
  wet?: number;
  /** 0..1 of her starting speed (the Britannic's engines follow it). */
  way?: number;
  /** 0..1 the fire at Pier 88 burning (her story only; left out: none). */
  fire?: number;
  /** 0..1 the hoses running (any ship with hoses; left out: none). */
  hose?: number;
  /** The ship on the stage has no engines (`CueInput.sails`): no engines
   *  or machinery hum under the story's beds. Left out: false. */
  sails?: boolean;
}

export interface CueScheduler {
  readonly bed: BedState;
  /** Call on every store change; allocates nothing. */
  update(
    events: readonly SimEvent[],
    frames: readonly SimFrame[],
    i: CueInput
  ): void;
  /** Forget everything (a new run). */
  reset(): void;
}

/** The frame nearest `t` (binary search, no allocation). */
export function frameNear(
  frames: readonly SimFrame[],
  t: number
): SimFrame | null {
  const n = frames.length;
  if (n === 0) return null;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  return frames[lo];
}

/**
 * Turns the playback's time into cues. Events that pass during normal
 * playback fire their cue; a seek (or a restart) just moves the pointer, so
 * skipped events never sound. At ×30 and up the short cues are dropped, and
 * every cue is rate limited by the wall clock.
 */
export function createCueScheduler(
  emit: (cue: Cue, level: number) => void
): CueScheduler {
  const bed: BedState = {
    steam: false,
    power: 1,
    strain: 0,
    underwater: false,
    speed: 1,
  };
  const lastAt: Record<Cue, number> = {
    scrape: -Infinity,
    rocket: -Infinity,
    davit: -Infinity,
    creak: -Infinity,
    creakFar: -Infinity,
    rush: -Infinity,
    funnel: -Infinity,
    powerDown: -Infinity,
    breakup: -Infinity,
    plunge: -Infinity,
    thud: -Infinity,
    torpedo: -Infinity,
    boom: -Infinity,
    mine: -Infinity,
    whistle: -Infinity,
    hardHit: -Infinity,
    bowDown: -Infinity,
    gull: -Infinity,
    splash: -Infinity,
    plunk: -Infinity,
    swell: -Infinity,
    hatch: -Infinity,
    waveCrash: -Infinity,
    planes: -Infinity,
    bombFall: -Infinity,
    glug: -Infinity,
    twang: -Infinity,
    tugHorn: -Infinity,
    applause: -Infinity,
    crack: -Infinity,
    timbers: -Infinity,
    mastCrash: -Infinity,
    penguin: -Infinity,
    cannon: -Infinity,
    gust: -Infinity,
    alarmWee: -Infinity,
    alarmHonk: -Infinity,
    alarmChirp: -Infinity,
    tyrePop: -Infinity,
    chaChing: -Infinity,
    craneCreak: -Infinity,
    drip: -Infinity,
    bubble: -Infinity,
    gulp: -Infinity,
    burp: -Infinity,
    cheer: -Infinity,
    boxClank: -Infinity,
    toyRattle: -Infinity,
    duckSqueak: -Infinity,
  };
  let events: readonly SimEvent[] | null = null;
  let next = 0;
  let lastT = 0;
  let lastSnap = -1;
  let steamOn = false;
  /** The Britannic has passed her `BRITANNIC_GONE_EVENT`. */
  let gone = false;
  let nextCreakAt = 0;
  let nextInsideCreakAt = 0;
  let insideCreaks = 0;
  let nextGullAt = 0;
  let gulls = 0;
  let nextAlarmAt = 0;
  let alarms = 0;
  let nextPopAt = 0;
  let pops = 0;
  /** The walk's splash count last seen (null before the first update). */
  let lastSplash: number | null = null;
  /** The Vasa's own cues, worked out once per run (and its gusts). */
  let vasa: {
    frames: readonly SimFrame[];
    noGusts: boolean;
    cues: { t: number; cue: Cue }[];
  } | null = null;

  /**
   * Plays a cue unless thinned by speed or within its gap. `scheduled`: a
   * cue at its own sim time (a torpedo's later hit), which the wall-clock
   * gap must not drop at a fast speed.
   */
  function fire(cue: Cue, level: number, i: CueInput, scheduled = false) {
    if (i.speed >= THIN_FROM_SPEED && SHORT.has(cue)) return;
    if (!scheduled && i.now - lastAt[cue] < CUE_GAP_S[cue]) return;
    lastAt[cue] = i.now;
    emit(cue, level);
  }

  /**
   * Puts the pointer after `t` and works out the held state, silently. At
   * the very start of a run (`atStart`) events exactly at `t` stay ahead,
   * so the collision at t = 0 still sounds once playback moves.
   */
  function reposition(list: readonly SimEvent[], t: number, atStart: boolean) {
    next = 0;
    steamOn = false;
    gone = false;
    while (
      next < list.length &&
      (atStart ? list[next].t < t : list[next].t <= t)
    ) {
      const k = list[next].kind;
      if (k === "steam-start") steamOn = true;
      else if (k === "steam-stop") steamOn = false;
      else if (k === BRITANNIC_GONE_EVENT) gone = true;
      next += 1;
    }
  }

  return {
    bed,
    reset() {
      events = null;
      next = 0;
      lastT = 0;
      lastSnap = -1;
      lastSplash = null;
      steamOn = false;
      nextCreakAt = 0;
      nextGullAt = 0;
      nextAlarmAt = 0;
      nextPopAt = 0;
      vasa = null;
    },
    update(list, frames, i) {
      const ship = i.ship ?? "titanic";
      const cues = eventCuesFor(ship);
      const jump = 1 + 0.5 * i.speed;
      const isNewRun = list !== events || list.length < next;
      const seeked =
        isNewRun ||
        i.t < lastT ||
        (i.snapId !== lastSnap && i.t - lastT > jump);
      events = list;
      lastSnap = i.snapId;
      if (seeked) {
        reposition(list, i.t, isNewRun && i.t <= 0);
        nextCreakAt = i.now;
        nextGullAt =
          i.now +
          (GULL_MIN_S / 2) * (ship === "carpathia" ? CARPATHIA_GULL_RARITY : 1);
      } else if (i.playing) {
        while (next < list.length && list[next].t <= i.t) {
          const e = list[next];
          next += 1;
          if (e.kind === "steam-start") steamOn = true;
          else if (e.kind === "steam-stop") steamOn = false;
          const cue =
            ship === "britannic" && gone && BRITANNIC_SCRIPTED.has(e.kind)
              ? undefined
              : cues[e.kind];
          if (e.kind === BRITANNIC_GONE_EVENT) gone = true;
          const hit =
            (i.noBlow && e.kind === "collision") ||
            (i.sails && SAILING_SILENT.has(e.kind))
              ? undefined
              : ship === "carpathia"
                ? carpathiaCueFor(e, list)
                : ship === "lexington"
                  ? lexingtonCueFor(e)
                  : cue;
          if (hit) fire(hit, i.underwater ? 0.5 : 1, i);
        }
        // A multi-torpedo run's later hits land staggered after t = 0.
        const n = i.hits ?? 0;
        if (ship === "lusitania" && n > 1)
          for (let k = 1; k < n; k += 1) {
            const tk = hitTimeS(k, n);
            if (tk > lastT && tk <= i.t) fire("torpedo", 1, i, true);
          }
        // The air raid's later formations fly over, and its near misses
        // whistle down beside her (every run of her story has them).
        if (ship === "arizona") {
          for (let k = 1; k < ARIZONA_BOMB.passes.length; k += 1) {
            const tk = ARIZONA_BOMB.passes[k];
            if (tk > lastT && tk <= i.t) fire("planes", 1, i, true);
          }
          for (const m of ARIZONA_BOMB.nearMisses)
            if (m.t > lastT && m.t <= i.t)
              fire("bombFall", i.underwater ? 0.5 : 1, i, true);
        }
        // The Coral Sea attack: the planes' passes, the second torpedo,
        // the bombs whistling down.
        if (ship === "lexington")
          for (const c of LEXINGTON_SCENE_CUES)
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.5 : 1, i, true);
        // The Carnival Triumph's own sounds at her story's times.
        if (ship === "triumph")
          for (const c of i.noFire ? TRIUMPH_CALM_CUES : TRIUMPH_CUES)
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.5 : 1, i, true);
        // The Felicity Ace's tugs (or the cheer at Davisville).
        if (ship === "felicity")
          for (const c of i.noFire ? FELICITY_CALM_CUES : FELICITY_CUES)
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.5 : 1, i, true);
        // The Endurance's ice: its cracks, her masts' crash, the penguins.
        if (ship === "endurance" && !i.iceFree)
          for (const c of ENDURANCE_SCENE_CUES)
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.4 : 1, i, true);
        // The Vasa's afternoon: her salute, the gusts, the sea at her
        // gunports, her timbers as she goes over.
        if (ship === "vasa") {
          const noGusts = !!i.noGusts;
          if (!vasa || vasa.frames !== frames || vasa.noGusts !== noGusts)
            vasa = { frames, noGusts, cues: vasaSceneCues(frames, noGusts) };
          for (const c of vasa.cues)
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.4 : 1, i, true);
        }
        // The Queen Anne's Revenge: the sandbar, her mast, her planks.
        if (ship === "revenge" && i.bar)
          for (const c of revengeSceneCues(i.bar))
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.5 : 1, i, true);
        // The steamboat Arabia: the tree, her planks, the river coming in.
        if (ship === "arabia" && i.snag)
          for (const c of arabiaSceneCues(i.snag))
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.5 : 1, i, true);
        // The Andrea Doria's night: the Île de France's whistle, the plane.
        if (ship === "doria" && !i.noBlow)
          for (const c of DORIA_CUES)
            if (c.t > lastT && c.t <= i.t)
              fire(c.cue, i.underwater ? 0.4 : 1, i, true);
        // The $1 Yacht's lake: drips, jumps and the rest, from the run.
        if (i.scene)
          for (const c of i.scene) {
            if (c.t <= lastT) continue;
            if (c.t > i.t) break;
            fire(c.cue, c.level * (i.underwater ? 0.5 : 1), i, !c.isFill);
          }
        // Her wave groups break on her, one per sea, centred on the group's
        // biggest crest at `t`.
        const groups = i.storm?.groups;
        if (groups)
          for (let g = 0; g < groups.length; g += 1) {
            const grp = groups[g];
            for (let k = 0; k < grp.count; k += 1) {
              const tk = grp.t + (k - (grp.count - 1) / 2) * grp.periodS;
              if (tk > lastT && tk <= i.t)
                fire("waveCrash", i.underwater ? 0.5 : 1, i);
            }
          }
      }
      lastT = i.t;

      const f = frameNear(frames, i.t);
      const trim = f ? Math.abs(f.trimDeg) : 0;
      bed.power = f ? f.power : 1;
      bed.strain = Math.min(
        1,
        Math.max(0, (trim - CREAK_FROM_DEG) / (CREAK_FULL_DEG - CREAK_FROM_DEG))
      );
      if (f && LIST_CREAK_SHIPS.includes(ship)) {
        // Her roll creaks too (the Concordia lies over, barely trimmed).
        const list = Math.abs(f.listDeg || 0);
        bed.strain = Math.max(
          bed.strain,
          Math.min(
            1,
            Math.max(
              0,
              (list - LIST_CREAK_FROM_DEG) /
                (LIST_CREAK_FULL_DEG - LIST_CREAK_FROM_DEG)
            )
          )
        );
      }
      // The Endurance's timbers groan while the floes squeeze her.
      const squeeze = ship === "endurance" && !i.iceFree ? squeezeAt(i.t) : 0;
      // (No steam on a quiet lake, whoever is in it.)
      bed.steam = steamOn && i.playing && !i.sails && ship !== "winterhaven";
      bed.sails = !!i.sails;
      bed.underwater = i.underwater;
      bed.speed = i.speed;
      bed.ship = ship;
      bed.way = i.way;
      bed.wind =
        ship === "vasa"
          ? vasaGustWind(i.t, i.noGusts)
          : windAt(i.storm, i.stormScale ?? 1, i.t);
      // The Felicity Ace's fire, and her car alarms: a silly chorus on the
      // wall clock, thick or thin by how many cars still have a voice.
      const carClock = ship === "felicity" ? storyClockS(felicity, i.t) : 0;
      const carFire =
        ship === "felicity" && !i.noFire ? fireState(carClock, felicity) : null;
      if (carFire && i.cars && i.playing && !i.sails) {
        const chorus = alarmLevel(carClock, felicity);
        if (chorus > 0 && i.now >= nextAlarmAt) {
          const far = (alarms * 0.618) % 1;
          fire(
            ALARM_TURNS[alarms % ALARM_TURNS.length],
            (0.35 + 0.65 * far) * (i.underwater ? 0.3 : 1),
            i
          );
          alarms += 1;
          nextAlarmAt =
            i.now +
            (ALARM_SLOW_S + (ALARM_FAST_S - ALARM_SLOW_S) * Math.sqrt(chorus)) *
              (0.6 + 0.8 * ((alarms * 0.37) % 1));
        }
        if (carFire.flames > 0.1 && i.now >= nextPopAt) {
          fire("tyrePop", 0.4 + 0.6 * ((pops * 0.618) % 1), i);
          pops += 1;
          nextPopAt =
            i.now +
            (TYRE_POP_S / carFire.flames) * (0.4 + 1.2 * ((pops * 0.37) % 1));
        }
      }
      // The fire at Pier 88 roars and crackles as it burns; the hoses rush.
      // The Carnival Triumph's is gentle: her fire at the stern, put out.
      bed.fire =
        ship === "normandie"
          ? flameIntensity(i.t, PIER_FIRE_OUT_T)
          : ship === "triumph" && !i.noFire
            ? TRIUMPH_FIRE_BED * fireGlowAt(i.t)
            : ship === "elizabeth"
              ? flameIntensity(
                  storyClockS(elizabeth, i.t),
                  HARBOUR_HOSES_OFF_T,
                  HARBOUR_FIRE
                )
              : ship === "lexington"
                ? lexingtonFireBed(list, i.t)
                : carFire
                  ? FELICITY_FIRE_BED * carFire.flames
                  : 0;
      bed.hose = f && anyHoseOn(f.hoseM3s) ? 1 : 0;

      const offshore = ship === "carpathia";
      const rare = offshore ? CARPATHIA_GULL_RARITY : 1;
      // Her afternoon (or the Britannic's morning, the Vasa's harbour): a
      // gull now and then, far off, while she is upright.
      if (
        (ship === "lusitania" ||
          ship === "britannic" ||
          ship === "vasa" ||
          ship === "revenge" ||
          offshore) &&
        i.playing &&
        !i.underwater &&
        bed.strain < GULL_UNTIL_STRAIN &&
        i.now >= nextGullAt
      ) {
        fire("gull", 0.5 + 0.5 * ((gulls * 0.37) % 1), i);
        gulls += 1;
        nextGullAt =
          i.now + (GULL_MIN_S + ((gulls * 0.618) % 1) * GULL_SPREAD_S) * rare;
      }

      // Walking (real time, playing or not): a splash on going in.
      const w = i.walk;
      if (w && w.phase !== "off") {
        if (lastSplash !== null && w.splash > lastSplash && w.phase === "water")
          fire("splash", 1, i);
      }
      if (w) lastSplash = w.splash;

      // Inside her: water sloshing nearby (the wash bed follows how wet it
      // is around them) and the hull groaning around them over 15°. Only
      // her; the Titanic's beds and cues are as they were.
      const insideHer =
        !!w &&
        w.phase === "deck" &&
        !!w.inside &&
        LIST_CREAK_SHIPS.includes(ship);
      bed.wet = insideHer ? Math.min(1, Math.max(0, w!.wet ?? 0)) : 0;
      if (insideHer && f && Math.abs(f.listDeg || 0) > INSIDE_CREAK_FROM_DEG) {
        if (i.now >= nextInsideCreakAt) {
          fire("creakFar", 0.7, i);
          insideCreaks += 1;
          nextInsideCreakAt =
            i.now +
            INSIDE_CREAK_MIN_S +
            ((insideCreaks * 0.618) % 1) * INSIDE_CREAK_SPREAD_S;
        }
      }

      // Groans as she tilts: faster and louder with the trim; far-off
      // creaks when the camera is under the sea.
      if (i.playing && i.now >= nextCreakAt) {
        if (squeeze > ICE_GROAN_FROM && !i.underwater) {
          fire("timbers", squeeze, i, true);
          nextCreakAt =
            i.now + ICE_GROAN_SLOW_S - (ICE_GROAN_SLOW_S - 2) * squeeze;
        } else if (i.underwater) {
          fire("creakFar", 0.6, i);
          nextCreakAt = i.now + FAR_CREAK_S;
        } else if (bed.strain > 0) {
          fire("creak", bed.strain, i);
          nextCreakAt =
            i.now + CREAK_SLOW_S - (CREAK_SLOW_S - CREAK_FAST_S) * bed.strain;
        } else nextCreakAt = i.now + 1;
      }
    },
  };
}
