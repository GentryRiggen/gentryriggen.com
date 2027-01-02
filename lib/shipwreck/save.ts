import type { PeopleMode } from "./people/mode";
import { ASKED_ONLY } from "./people/splashWindow";
import { hasOwn } from "@/lib/game-kit/compat";
import {
  RAM_ANGLE_DEG,
  clampRamAngle,
  isRamSea,
  isRamSpeed,
  type RamSea,
  type RamSpeed,
} from "./ram/ramSpec";
import type { RammerKind } from "./ram/types";
import { SHIP_IDS, defaultWreckOf, isWreckId } from "./ships";
import type { ShipId, WreckId } from "./ships/types";
import { provenStickers } from "./stickers/proof";
import { parseStyle, tidyStyle, type ShipStyle } from "./style";
import {
  CAMERA_IDS,
  OUTCOME_IDS,
  type CameraId,
  type OutcomeId,
} from "./types";

/**
 * The save is settings, a few flags, the dive's finds, the challenges'
 * stars and the sticker book, so there is no tab lock: with two tabs open
 * the last writer wins, which costs a sound toggle. Finds, stars, stickers
 * and ships sunk are the exception: `persistSave` merges each with the
 * stored save's (stickers and ships sunk as a union), so neither tab loses
 * the other's.
 */
export interface ShipwreckSave {
  /**
   * 4 since the sticker book (1.60), which added `stickers` and `sunk`; 3
   * since the ship crash challenges (1.56), which added `stars`; 2 since
   * the dive (R26), which added `found`. A v1, v2 or v3 save is read as v4
   * with nothing converted (its fields all still hold: a v3 save simply has
   * no stickers yet) and written back as v4. On load, an older save is
   * given the stickers it already proves (`withProvenStickers`). Why a bump and not just another
   * optional field: an older build (another tab, or a cached page) drops
   * fields it does not know and writes the save back, which would silently
   * lose every find or star. That build reads `v` above its own as a newer
   * build's save and never overwrites it, so finds and stars are safe.
   */
  v: typeof SAVE_VERSION;
  settings: {
    sound: boolean;
    camera: CameraId;
    /**
     * The "People" switch (1.77): false hides the people in the lifeboats,
     * on the ice and on her decks. Missing: on (every older save), so no
     * new save version; an older build that drops it only shows its own.
     */
    people?: false | "boats" | "splash";
    /**
     * The same on the ships that show nobody until asked (1.86,
     * `ASKED_ONLY`: the war graves and the Fitzgerald). Missing: nobody. An
     * older build that drops it only goes back to that.
     */
    askedPeople?: "boats" | "splash" | "everyone";
    /**
     * The Titanic's film (1.82): its jumping crowd and its music, each
     * switched in the film. Missing: the crowd as `people` says, the music
     * on. An older build that drops them only puts them back to that.
     */
    filmPeople?: boolean;
    filmMusic?: boolean;
    /** Bath time in 2D (1.95). Optional, so no new save version. Missing:
     *  3D. */
    bathFlat?: boolean;
  };
  seen: {
    realNight: boolean;
    endings: OutcomeId[];
    /**
     * Walked once (1.16): the Walk button stops pulsing. Missing: not yet
     * (an older save; nothing is reset).
     */
    walked?: boolean;
    /**
     * Played a ship crash once (1.34.1): the Ship crash card's "New!" goes.
     * Missing: not yet.
     */
    rammed?: boolean;
    /**
     * Opened "Make her yours" once (1.45): the paint brush's "New!" goes.
     * Missing: not yet.
     */
    styled?: boolean;
  };
  /** Ids of the openings tried in the last Titanic What if? run (1.0). */
  lastWhatIf: string[];
  /** The ship chosen last on the title screen (missing: the Titanic). */
  ship?: ShipId;
  /**
   * The wreck chosen for her (1.14, any ship in any wreck): the ship whose
   * story she plays. Missing: her own, or for a ship with no wreck of her
   * own (`noWreck`, the Icon of the Seas) her default story. Picking a ship
   * resets it. Never a ship with no wreck (dropped on load).
   */
  wreck?: WreckId;
  /**
   * How another ship goes down in a story (1.29): false is "Surprise" (the
   * game's physics decides), true or missing "Just like" the story's own
   * ship, at the same pace. Kept across ships and wrecks.
   */
  likeStory?: boolean;
  /**
   * Who bumps into her in the Hawke crash (ram mode, spec R20): HMS Hawke
   * (the story as it is) or any ship of the game. Missing: HMS Hawke. Kept
   * across ships and wrecks like `likeStory`, and never equal to the chosen
   * ship (she can't bump into herself: dropped, so HMS Hawke). An optional
   * field on save v2, as `likeStory` was on v1: an older v2 build that drops
   * it on a write loses only this choice (back to HMS Hawke), never a find.
   */
  rammer?: RammerKind;
  /**
   * How the blow in a ship crash is aimed (ram mode 2.0, "aim it
   * yourself"): the angle between the two courses (whole degrees,
   * `clampRamAngle`), the rammer's speed and the sea (the Hawke crash's
   * or the Empress's fog). Missing, or any part missing: square on
   * (`RAM_ANGLE_DEG`) at full speed in the Hawke's sea; the defaults are
   * never stored. Kept across ships and wrecks like `rammer`. A bad part is
   * dropped on load on its own and an angle out of range is clamped, never
   * a reset. An optional field on save v2 (as `rammer`): an older v2 build
   * that drops it on a write loses only this choice (back to square on at
   * full speed in the Hawke's sea), never a find.
   */
  ramAim?: { angleDeg?: number; speed?: RamSpeed; sea?: RamSea };
  /**
   * The last What if? of every other ship (1.1). The Titanic's stays in
   * `lastWhatIf`, where 1.0 kept it.
   */
  whatIfByShip?: Partial<Record<ShipId, ShipWhatIf>>;
  /**
   * The paint (livery id) chosen for each ship (1.4). Missing, or an id
   * the ship does not have: her default livery (`resolveLivery`).
   */
  liveryByShip?: Partial<Record<ShipId, string>>;
  /**
   * Each ship's own style (1.45, "Make her yours": her name, letters and
   * funnels). An optional field on save v2 (as `rammer`): an older v2 build
   * that drops it on a write loses only the styles, never a find. Anything
   * unreadable is dropped part by part on load (`parseStyle`), never a
   * reset. The names typed here stay on the device (never in analytics).
   */
  styleByShip?: Partial<Record<ShipId, ShipStyle>>;
  /**
   * The finds each ship's dive turned up (save v2, R26): find ids shaped
   * like `FIND_ID`, no duplicates, at most `MAX_FOUND_PER_SHIP` per ship.
   * Unknown ids are kept: whether the ship has them is the game's to check.
   * Ids this build cannot read (an unknown ship, too long or wrongly shaped,
   * past the cap) are dropped when the save is next written, the same
   * policy as `liveryByShip` and `whatIfByShip`.
   * Missing: nothing found yet.
   */
  found?: Partial<Record<ShipId, string[]>>;
  /**
   * The best stars won on each ship crash challenge (save v3, 1.56): 1, 2
   * or 3 by challenge id (`ram/challenges.ts`). Ids shaped like
   * `CHALLENGE_KEY` are kept even when this build does not know them (a
   * newer build's challenge), at most `MAX_CHALLENGE_STARS`; anything else
   * is dropped on its own when read, never the save. Missing: none won.
   */
  stars?: Record<string, StarCount>;
  /**
   * The Captain's sticker book (save v4, 1.60): the ids of the stickers
   * earned (`<ship>:<kind>` or `book:<kind>`, `stickers/proof.ts`), no
   * duplicates, at most `MAX_STICKERS`. Ids shaped like `STICKER_ID` are
   * kept even when this build's book has no such sticker (a newer build's
   * ship); anything else is dropped on its own when read. Never taken
   * away: merged across tabs as a union. Missing: none yet.
   */
  stickers?: string[];
  /**
   * The ships seen wrecked at the end of a run (save v4, 1.60: sunk,
   * broken in two or on the rocks, in any story or crash), for the book's
   * "10 wrecks" and "Every era". Ids shaped like `SUNK_ID` are kept even
   * when this build has no such ship (a newer build's: a new ship needs no
   * new save version), at most `MAX_STICKERS`; only this build's ships
   * count. A union across tabs. Missing: none yet.
   */
  sunk?: string[];
  /**
   * Bath time's plastic (1.70): the filament her toys are printed in
   * (`bath/filaments.ts`). An optional field, so no new save version; an
   * id this build does not have prints her in her own colours.
   */
  filament?: string;
  /**
   * The flag the Queen Anne's Revenge flies (1.90, `pirates/flags.ts`). An
   * optional field, so no new save version; an id this build does not have
   * flies the plain skull.
   */
  flag?: string;
  /**
   * The bathroom's surprises found (1.71, `bath/surprises.ts`). Optional,
   * so no new save version; a union across tabs and devices.
   */
  surprises?: string[];
  /** Found on the sea bed with the plug out (1.96, `unplug/finds.ts`).
   *  Optional, so no new save version. */
  seabed?: string[];
  /** The most rubber ducks grabbed riding the drain (1.97). Optional too. */
  drainBest?: number;
  /** Places seen at the end of the drain (1.100, `unplug/ends.ts`). */
  drainEnds?: string[];
}

/** The people shown: everybody jumping in unless somebody chose fewer; on
 *  a ship that waits to be asked (`ASKED_ONLY`), nobody until then. */
export function peopleModeOf(save: ShipwreckSave, ship?: ShipId): PeopleMode {
  const { people, askedPeople } = save.settings;
  if (ship && ASKED_ONLY.includes(ship)) return askedPeople ?? "off";
  return people === false ? "off" : (people ?? "everyone");
}

/** Whether the Titanic's film has its jumping crowd: its own switch, else
 *  whether the game shows people in the water at all. */
export function filmPeopleOf(save: ShipwreckSave): boolean {
  const mode = peopleModeOf(save);
  return save.settings.filmPeople ?? (mode === "everyone" || mode === "splash");
}

/** The save with another choice of the people shown, made on `ship`. */
export function withPeopleMode(
  save: ShipwreckSave,
  mode: PeopleMode,
  ship?: ShipId
): ShipwreckSave {
  const settings = { ...save.settings };
  if (ship && ASKED_ONLY.includes(ship)) {
    delete settings.askedPeople;
    if (mode !== "off") settings.askedPeople = mode;
    return { ...save, settings };
  }
  delete settings.people;
  // The film follows the latest choice.
  delete settings.filmPeople;
  if (mode === "off") settings.people = false;
  else if (mode !== "everyone") settings.people = mode;
  return { ...save, settings };
}

/** Short plain ids only, each once; a newer build's are kept. */
function parseSurprises(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const ids = raw.filter(
    (id): id is string => typeof id === "string" && LIVERY_ID.test(id)
  );
  return [...new Set(ids)].slice(0, 64);
}

/** The save with these bathroom surprises found too. */
export function withSurprises(
  save: ShipwreckSave,
  found: readonly string[]
): ShipwreckSave {
  const had = save.surprises ?? [];
  const more = found.filter((id) => !had.includes(id));
  return more.length > 0 ? { ...save, surprises: [...had, ...more] } : save;
}

/** The save with these found on the sea bed too. */
export function withSeabed(
  save: ShipwreckSave,
  found: readonly string[]
): ShipwreckSave {
  const had = save.seabed ?? [];
  const more = found.filter((id) => !had.includes(id));
  return more.length > 0 ? { ...save, seabed: [...had, ...more] } : save;
}

/** The save with this many ducks from a ride down the drain, if it's more. */
export function withDrainBest(
  save: ShipwreckSave,
  ducks: number
): ShipwreckSave {
  return ducks > (save.drainBest ?? 0) ? { ...save, drainBest: ducks } : save;
}

/** The save with these places at the end of the drain seen too. */
export function withDrainEnds(
  save: ShipwreckSave,
  seen: readonly string[]
): ShipwreckSave {
  const had = save.drainEnds ?? [];
  const more = seen.filter((id) => !had.includes(id));
  return more.length > 0 ? { ...save, drainEnds: [...had, ...more] } : save;
}

/** A challenge's stars as the save keeps them (none won: no entry). */
export type StarCount = 1 | 2 | 3;

/**
 * A ship's last What if?: the spots chosen (any number, for every ship:
 * compartments, torpedo or mine hits, or a storm ship's hatches, vents and
 * shoal strips), her portholes, her storm, her doors and her engines.
 */
export interface ShipWhatIf {
  ids: string[];
  /** Torpedo and mine ships: whether the portholes were open (default true). */
  portholesOpen?: boolean;
  /** Storm ships: the storm as it was, calmer or worse (default "real"). */
  storm?: WhatIfStorm;
  /** Mine ships (1.4): every watertight door shut (default false). */
  doorsClosed?: boolean;
  /** Mine ships (1.4): engines stopped at the mine, no run for the shore
   *  (default false). */
  enginesStopped?: boolean;
  /** Rocks ships (1.9): blown out to sea by the wind, the real tear
   *  (default false: the real night's wind, back onto the rocks). */
  toSea?: boolean;
  /** Wave ships (1.11): the wave as it was, a smaller one or one from
   *  ahead (default "real"). */
  wave?: WhatIfWave;
  /** Fire ships (1.36, the Normandie): how much water the firefighters
   *  pour (default "real"). An unknown value is dropped on load, never a
   *  reset: an optional field, so no new save version. */
  fireWater?: WhatIfFireWater;
  /** Fire ships (1.36): her sea cocks opened to set her down upright on
   *  the river bottom (default false). */
  seaCocks?: boolean;
  /** The Storstad crash (1.38, the Empress of Ireland): the Storstad keeps
   *  her bow in the hole, the What-if toggle "Storstad backs out" off
   *  (default false: she backs out, the real night). An optional field, so
   *  no new save version. */
  bowStays?: boolean;
  /** The Atlantic Asphalt crash (1.39, the American Heritage): the
   *  tanker's steering works and she steams past, the What-if toggle
   *  "Steering works" on (default false: it broke, the real afternoon). An
   *  optional field, so no new save version. */
  steeringWorks?: boolean;
  /** The Carnival Triumph's days (1.43): the fuel pipe never leaks and she
   *  sails home on time, the What-if toggle "The fire never starts" (default
   *  false: the fire, the real days). An optional field, so no new save
   *  version. */
  fireNeverStarts?: boolean;
  /** The Endurance's month in the ice (1.44): a lead opens on 19 October
   *  and she steams out into open water, the What-if toggle "The ice lets
   *  go" (default false: the real month, crushed). An optional field, so
   *  no new save version. */
  iceLetsGo?: boolean;
  /** The $1 Yacht's morning (1.67): every leak plugged, so she drives off
   *  across the lake, the What-if toggle "Plug the leaks" (default false:
   *  she leaks, the real morning). An optional field, so no new save
   *  version. */
  leaksPlugged?: boolean;
  /** The Andrea Doria's night (1.45): her deep tanks filled with sea
   *  water, the What-if toggle "Tanks filled with sea water" (default
   *  false: empty, the real night). The toggle "They pass the right way"
   *  is `steeringWorks`. An optional field, so no new save version. */
  tanksFull?: boolean;
  /** The Vasa's afternoon (1.55): 150 more tonnes of stone ballast low in
   *  her hold, the What-if toggle "More ballast" (default false: the real
   *  afternoon). Her gunports are `portholesOpen`. An optional field, so
   *  no new save version. */
  ballast?: boolean;
  /** The Vasa's afternoon (1.55): whether the gusts blow (default true;
   *  false is the toggle "No gusts", the light breeze alone). An optional
   *  field, so no new save version. */
  gusts?: boolean;
  /** The Lexington's day (1.61): her fuel lines emptied and filled with
   *  CO2, the What-if toggle "Fuel lines emptied" (default false: the real
   *  day). An optional field, so no new save version. */
  fuelPurged?: boolean;
  /** The Lexington's day (1.61): whether the planes' torpedoes hit her
   *  (default true; false is the toggle "Only the bombs"). An optional
   *  field, so no new save version. */
  aerialTorpedoes?: boolean;
  /** The Lexington's day (1.61): whether her escort's torpedoes sink her
   *  that evening (default true; false is the toggle "Not sunk that
   *  evening"). An optional field, so no new save version. */
  scuttle?: boolean;
  /** The Felicity Ace's story (1.64): calm seas on her last morning under
   *  tow, the What-if toggle "Calm seas on the tow" (default false: the
   *  real rough seas). Her other toggle, "The fire never starts", is
   *  `fireNeverStarts`. An optional field, so no new save version. */
  calmTow?: boolean;
  /** The Queen Anne's Revenge's evening (1.88): in at high tide, in
   *  slowly, or clear of the bar (each default false: the real evening).
   *  Optional fields, so no new save version. */
  highTide?: boolean;
  slowIn?: boolean;
  steerClear?: boolean;
}

/** A fire ship's What-if water (`SimOptions.fireWater`). */
export type WhatIfFireWater = "little" | "real" | "lot";
export const WHAT_IF_FIRE_WATERS: readonly WhatIfFireWater[] = [
  "little",
  "real",
  "lot",
];

/** A wave ship's What-if wave. */
export type WhatIfWave = "real" | "smaller" | "ahead" | "lashed";
export const WHAT_IF_WAVES: readonly WhatIfWave[] = [
  "real",
  "smaller",
  "ahead",
  "lashed",
];

/** A storm ship's What-if storm. */
export type WhatIfStorm = "real" | "calmer" | "worse";
export const WHAT_IF_STORMS: readonly WhatIfStorm[] = [
  "real",
  "calmer",
  "worse",
];

/** The ships a save may name: every ship the game knows (`SHIP_IDS`). */
export const SAVE_SHIP_IDS: readonly ShipId[] = SHIP_IDS;

/**
 * The save's shape version (see `ShipwreckSave.v`). The key keeps its v1
 * name: a newer shape is told by `v`, so older builds see it and keep off.
 */
export const SAVE_VERSION = 4;
export const SAVE_KEY = "shipwreck:v1";
/**
 * 1.15 remembered a first walk here, outside the save. 1.16 reads it once
 * into `seen.walked` and removes it once the save holds the flag.
 */
export const LEGACY_WALK_SEEN_KEY = "shipwreck:walk-seen";
/** Prefix of the backups of saves that could not be read in full. */
export const CORRUPT_PREFIX = "shipwreck:v1:corrupt";
const BACKUP_INDEX_KEY = `${CORRUPT_PREFIX}:index`;
export const BACKUPS_KEPT = 3;
const MAX_WHATIF = 64;
const MAX_ID_LENGTH = 48;
/** A livery id as the ships name them ("cunard-1912"). */
const LIVERY_ID = /^[a-z0-9-]{1,48}$/;
/** A dive find id ("telemotor", "bow-name"). */
const FIND_ID = /^[a-z0-9-]{1,48}$/;
/** The most finds a ship keeps (her dive has far fewer). */
export const MAX_FOUND_PER_SHIP = 32;
const NO_FINDS: readonly string[] = Object.freeze([]);
/** A challenge id ("empress-fast"). */
const CHALLENGE_KEY = /^[a-z0-9-]{1,48}$/;
/** The most challenges a save keeps stars for (the game has far fewer). */
export const MAX_CHALLENGE_STARS = 64;
/** A sticker id ("titanic:story", "book:crash"). */
const STICKER_ID = /^[a-z0-9-]{1,32}:[a-z0-9-]{1,32}$/;
/** The most stickers a save keeps (the book has far fewer). */
export const MAX_STICKERS = 512;
const NO_STICKERS: readonly string[] = Object.freeze([]);
/** A ship id in `sunk` ("titanic", or a newer build's ship). */
const SUNK_ID = /^[a-z0-9-]{1,32}$/;

export function emptySave(): ShipwreckSave {
  return {
    v: SAVE_VERSION,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: false, endings: [] },
    lastWhatIf: [],
  };
}

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function oneOf<T extends string | number>(
  v: unknown,
  list: readonly T[],
  fallback: T
): T {
  return (list as readonly unknown[]).includes(v) ? (v as T) : fallback;
}

/** A saved camera: one of the picker's (a dive or a float is never restored). */
function savedCamera(v: unknown): CameraId {
  const camera = oneOf<CameraId>(v, CAMERA_IDS, "orbit");
  return camera === "dive" || camera === "float" ? "orbit" : camera;
}

export interface ParsedSave {
  save: ShipwreckSave;
  /** Written by a newer build than this one: read it, never write over it. */
  newer: boolean;
}

/**
 * Reads a save, salvaging what it can: an unknown camera, speed or ending
 * from another build falls back to its default and the rest is kept. Null
 * only when the save as a whole is unreadable. A v1 or v2 save comes back as v3
 * with nothing converted; above `SAVE_VERSION` it is a newer build's.
 */
export function parseSaveSalvaging(raw: unknown): ParsedSave | null {
  if (!isObj(raw)) return null;
  if (typeof raw.v !== "number" || !Number.isFinite(raw.v) || raw.v < 1) {
    return null;
  }
  const settings = isObj(raw.settings) ? raw.settings : {};
  const seen = isObj(raw.seen) ? raw.seen : {};
  const endings: OutcomeId[] = [];
  for (const e of Array.isArray(seen.endings) ? seen.endings : []) {
    if (
      (OUTCOME_IDS as readonly unknown[]).includes(e) &&
      !endings.includes(e as OutcomeId)
    ) {
      endings.push(e as OutcomeId);
    }
  }
  const lastWhatIf = parseIds(raw.lastWhatIf);
  const save: ShipwreckSave = {
    v: SAVE_VERSION,
    settings: {
      sound: typeof settings.sound === "boolean" ? settings.sound : true,
      camera: savedCamera(settings.camera),
      ...(settings.people === false ||
      settings.people === "boats" ||
      settings.people === "splash"
        ? { people: settings.people }
        : {}),
      ...(settings.askedPeople === "boats" ||
      settings.askedPeople === "splash" ||
      settings.askedPeople === "everyone"
        ? { askedPeople: settings.askedPeople }
        : {}),
      ...(typeof settings.filmPeople === "boolean"
        ? { filmPeople: settings.filmPeople }
        : {}),
      ...(typeof settings.filmMusic === "boolean"
        ? { filmMusic: settings.filmMusic }
        : {}),
      ...(settings.bathFlat === true ? { bathFlat: true } : {}),
    },
    seen: {
      realNight: seen.realNight === true,
      endings,
      ...(seen.walked === true ? { walked: true } : {}),
      ...(seen.rammed === true ? { rammed: true } : {}),
      ...(seen.styled === true ? { styled: true } : {}),
    },
    lastWhatIf,
  };
  if (isShipId(raw.ship)) save.ship = raw.ship;
  if (isWreckId(raw.wreck)) save.wreck = raw.wreck;
  if (typeof raw.likeStory === "boolean") save.likeStory = raw.likeStory;
  if (isRammer(raw.rammer) && raw.rammer !== shipOf(save))
    save.rammer = raw.rammer;
  const ramAim = parseRamAim(raw.ramAim);
  if (ramAim) save.ramAim = ramAim;
  if (isObj(raw.whatIfByShip)) {
    const byShip: Partial<Record<ShipId, ShipWhatIf>> = {};
    for (const [ship, value] of Object.entries(raw.whatIfByShip)) {
      // The Titanic's What if? lives in lastWhatIf; unknown ships are dropped.
      if (!isShipId(ship) || ship === "titanic" || !isObj(value)) continue;
      const entry: ShipWhatIf = { ids: parseIds(value.ids) };
      if (typeof value.portholesOpen === "boolean")
        entry.portholesOpen = value.portholesOpen;
      if ((WHAT_IF_STORMS as readonly unknown[]).includes(value.storm))
        entry.storm = value.storm as WhatIfStorm;
      if (typeof value.doorsClosed === "boolean")
        entry.doorsClosed = value.doorsClosed;
      if (typeof value.enginesStopped === "boolean")
        entry.enginesStopped = value.enginesStopped;
      if (typeof value.toSea === "boolean") entry.toSea = value.toSea;
      if ((WHAT_IF_WAVES as readonly unknown[]).includes(value.wave))
        entry.wave = value.wave as WhatIfWave;
      if ((WHAT_IF_FIRE_WATERS as readonly unknown[]).includes(value.fireWater))
        entry.fireWater = value.fireWater as WhatIfFireWater;
      if (typeof value.seaCocks === "boolean") entry.seaCocks = value.seaCocks;
      if (typeof value.bowStays === "boolean") entry.bowStays = value.bowStays;
      if (typeof value.steeringWorks === "boolean")
        entry.steeringWorks = value.steeringWorks;
      if (typeof value.fireNeverStarts === "boolean")
        entry.fireNeverStarts = value.fireNeverStarts;
      if (typeof value.iceLetsGo === "boolean")
        entry.iceLetsGo = value.iceLetsGo;
      if (typeof value.leaksPlugged === "boolean")
        entry.leaksPlugged = value.leaksPlugged;
      if (typeof value.tanksFull === "boolean")
        entry.tanksFull = value.tanksFull;
      if (typeof value.ballast === "boolean") entry.ballast = value.ballast;
      if (typeof value.gusts === "boolean") entry.gusts = value.gusts;
      if (typeof value.fuelPurged === "boolean")
        entry.fuelPurged = value.fuelPurged;
      if (typeof value.aerialTorpedoes === "boolean")
        entry.aerialTorpedoes = value.aerialTorpedoes;
      if (typeof value.scuttle === "boolean") entry.scuttle = value.scuttle;
      if (typeof value.calmTow === "boolean") entry.calmTow = value.calmTow;
      if (typeof value.highTide === "boolean") entry.highTide = value.highTide;
      if (typeof value.slowIn === "boolean") entry.slowIn = value.slowIn;
      if (typeof value.steerClear === "boolean")
        entry.steerClear = value.steerClear;
      byShip[ship] = entry;
    }
    if (Object.keys(byShip).length > 0) save.whatIfByShip = byShip;
  }
  if (isObj(raw.liveryByShip)) {
    // Shaped like an id only: whether the ship has it is the game's to
    // check (an unknown one shows her default, never a reset).
    const byShip: Partial<Record<ShipId, string>> = {};
    for (const [ship, id] of Object.entries(raw.liveryByShip))
      if (isShipId(ship) && typeof id === "string" && LIVERY_ID.test(id))
        byShip[ship] = id;
    if (Object.keys(byShip).length > 0) save.liveryByShip = byShip;
  }
  if (isObj(raw.styleByShip)) {
    const byShip: Partial<Record<ShipId, ShipStyle>> = {};
    for (const [ship, value] of Object.entries(raw.styleByShip)) {
      if (!isShipId(ship)) continue;
      const style = parseStyle(value);
      if (style) byShip[ship] = style;
    }
    if (Object.keys(byShip).length > 0) save.styleByShip = byShip;
  }
  const found = parseFound(raw.found);
  if (found) save.found = found;
  const stars = parseStars(raw.stars);
  if (stars) save.stars = stars;
  const stickers = parseStickers(raw.stickers);
  if (stickers.length > 0) save.stickers = stickers;
  const sunk = parseSunk(raw.sunk);
  if (sunk.length > 0) save.sunk = sunk;
  if (typeof raw.filament === "string" && LIVERY_ID.test(raw.filament))
    save.filament = raw.filament;
  if (typeof raw.flag === "string" && LIVERY_ID.test(raw.flag))
    save.flag = raw.flag;
  const surprises = parseSurprises(raw.surprises);
  if (surprises.length > 0) save.surprises = surprises;
  const seabed = parseSurprises(raw.seabed);
  if (seabed.length > 0) save.seabed = seabed;
  const best = raw.drainBest;
  if (typeof best === "number" && Number.isInteger(best))
    if (best > 0 && best < 1000) save.drainBest = best;
  const ends = parseSurprises(raw.drainEnds);
  if (ends.length > 0) save.drainEnds = ends;
  return { save, newer: raw.v > SAVE_VERSION };
}

/**
 * `stickers` id by id: one of the wrong shape or a repeat is dropped on its
 * own, never the save; past `MAX_STICKERS` the rest are dropped.
 */
function parseStickers(raw: unknown): string[] {
  const ids: string[] = [];
  for (const id of Array.isArray(raw) ? raw : []) {
    if (ids.length >= MAX_STICKERS) break;
    if (typeof id === "string" && STICKER_ID.test(id) && !ids.includes(id))
      ids.push(id);
  }
  return ids;
}

/**
 * `sunk` id by id: one of the wrong shape or a repeat is dropped on its
 * own; a ship this build does not know is kept (a newer build's).
 */
function parseSunk(raw: unknown): string[] {
  const ships: string[] = [];
  for (const ship of Array.isArray(raw) ? raw : []) {
    if (ships.length >= MAX_STICKERS) break;
    if (typeof ship === "string" && SUNK_ID.test(ship) && !ships.includes(ship))
      ships.push(ship);
  }
  return ships;
}

/**
 * `found` entry by entry: an unknown ship, a value that is not a list or an
 * id of the wrong shape is dropped on its own, never the save. Null when
 * nothing is left.
 */
function parseFound(raw: unknown): Partial<Record<ShipId, string[]>> | null {
  if (!isObj(raw)) return null;
  const byShip: Partial<Record<ShipId, string[]>> = {};
  for (const [ship, value] of Object.entries(raw)) {
    if (!isShipId(ship) || !Array.isArray(value)) continue;
    const ids: string[] = [];
    for (const id of value) {
      if (ids.length >= MAX_FOUND_PER_SHIP) break;
      if (typeof id === "string" && FIND_ID.test(id) && !ids.includes(id))
        ids.push(id);
    }
    if (ids.length > 0) byShip[ship] = ids;
  }
  return Object.keys(byShip).length > 0 ? byShip : null;
}

function isStars(v: unknown): v is StarCount {
  return v === 1 || v === 2 || v === 3;
}

/**
 * `stars` entry by entry: an id of the wrong shape or a value that is not
 * 1, 2 or 3 is dropped on its own, never the save; past
 * `MAX_CHALLENGE_STARS` the rest are dropped. Null when nothing is left.
 */
function parseStars(raw: unknown): Record<string, StarCount> | null {
  if (!isObj(raw)) return null;
  const out: Record<string, StarCount> = {};
  let n = 0;
  for (const [id, value] of Object.entries(raw)) {
    if (n >= MAX_CHALLENGE_STARS) break;
    if (!CHALLENGE_KEY.test(id) || !isStars(value)) continue;
    out[id] = value;
    n += 1;
  }
  return n > 0 ? out : null;
}

function isShipId(v: unknown): v is ShipId {
  return (SAVE_SHIP_IDS as readonly unknown[]).includes(v);
}

function isRammer(v: unknown): v is RammerKind {
  return v === "hawke" || isShipId(v);
}

type StoredRamAim = NonNullable<ShipwreckSave["ramAim"]>;

/**
 * `ramAim` part by part: a missing or unreadable angle, speed or sea is
 * dropped on its own, an angle out of range is clamped, and the defaults
 * are left out. Null when nothing is left.
 */
function parseRamAim(raw: unknown): StoredRamAim | null {
  if (!isObj(raw)) return null;
  const angleDeg =
    typeof raw.angleDeg === "number" && Number.isFinite(raw.angleDeg)
      ? clampRamAngle(raw.angleDeg)
      : RAM_ANGLE_DEG;
  const speed = isRamSpeed(raw.speed) ? raw.speed : "full";
  const sea = isRamSea(raw.sea) ? raw.sea : "olympic";
  return storedRamAim(angleDeg, speed, sea);
}

/** An aim as stored: the defaults left out, null when all are defaults. */
function storedRamAim(
  angleDeg: number,
  speed: RamSpeed,
  sea: RamSea
): StoredRamAim | null {
  const aim: StoredRamAim = {};
  if (angleDeg !== RAM_ANGLE_DEG) aim.angleDeg = angleDeg;
  if (speed !== "full") aim.speed = speed;
  if (sea !== "olympic") aim.sea = sea;
  return Object.keys(aim).length > 0 ? aim : null;
}

function parseIds(raw: unknown): string[] {
  const ids: string[] = [];
  for (const id of Array.isArray(raw) ? raw : []) {
    if (
      typeof id === "string" &&
      id.length > 0 &&
      id.length <= MAX_ID_LENGTH &&
      !ids.includes(id) &&
      ids.length < MAX_WHATIF
    ) {
      ids.push(id);
    }
  }
  return ids;
}

/** The ship a save chose (the Titanic for a 1.0 save). */
export function shipOf(save: ShipwreckSave): ShipId {
  return save.ship ?? "titanic";
}

/**
 * The wreck a save chose for her ship (missing: her own, or for a ship with
 * no wreck of her own her default story: R7).
 */
export function wreckOf(save: ShipwreckSave): WreckId {
  return save.wreck ?? defaultWreckOf(shipOf(save));
}

/** Whether another ship in a story goes down just like its ship (default yes). */
export function likeStoryOf(save: ShipwreckSave): boolean {
  return save.likeStory !== false;
}

/**
 * Who bumps into her in the Hawke crash (R20): the save's rammer, or HMS
 * Hawke when none is kept or it is her own ship.
 */
export function rammerOf(save: ShipwreckSave): RammerKind {
  const r = save.rammer;
  return r && r !== shipOf(save) ? r : "hawke";
}

/**
 * The save with a rammer chosen. HMS Hawke (the default) and her own ship
 * (R2) leave no field.
 */
export function withRammer(
  save: ShipwreckSave,
  rammer: RammerKind
): ShipwreckSave {
  if (rammer === "hawke" || rammer === shipOf(save) || !isRammer(rammer)) {
    if (save.rammer === undefined) return save;
    const out = { ...save };
    delete out.rammer;
    return out;
  }
  return save.rammer === rammer ? save : { ...save, rammer };
}

/**
 * How the blow in a ship crash is aimed (ram mode 2.0): the save's angle,
 * speed and sea, square on (`RAM_ANGLE_DEG`) at full speed in the Hawke's
 * sea when none is kept.
 */
export function ramAimOf(save: ShipwreckSave): {
  angleDeg: number;
  speed: RamSpeed;
  sea: RamSea;
} {
  const aim = save.ramAim;
  return {
    angleDeg:
      aim?.angleDeg === undefined ? RAM_ANGLE_DEG : clampRamAngle(aim.angleDeg),
    speed: isRamSpeed(aim?.speed) ? aim.speed : "full",
    sea: isRamSea(aim?.sea) ? aim.sea : "olympic",
  };
}

/**
 * The save with the blow aimed: each part given replaces the kept one (an
 * angle is clamped, an unknown speed or sea ignored), each part left out
 * stays. The defaults leave no field; the same save comes back when
 * nothing changes.
 */
export function withRamAim(
  save: ShipwreckSave,
  aim: { angleDeg?: number; speed?: RamSpeed; sea?: RamSea }
): ShipwreckSave {
  const now = ramAimOf(save);
  const next = storedRamAim(
    aim.angleDeg === undefined ? now.angleDeg : clampRamAngle(aim.angleDeg),
    isRamSpeed(aim.speed) ? aim.speed : now.speed,
    isRamSea(aim.sea) ? aim.sea : now.sea
  );
  const kept = save.ramAim;
  if (
    next?.angleDeg === kept?.angleDeg &&
    next?.speed === kept?.speed &&
    next?.sea === kept?.sea &&
    (next === null) === (kept === undefined)
  )
    return save;
  if (!next) {
    const out = { ...save };
    delete out.ramAim;
    return out;
  }
  return { ...save, ramAim: next };
}

/**
 * The save with a ship chosen (and her own wreck): the rammer is kept
 * across ships, dropped only when it is the new ship herself (R2, R20). A
 * ship with no wreck of her own opens on her default story "just like" its
 * ship (R5): `likeStory` is set.
 */
export function withShip(save: ShipwreckSave, ship: ShipId): ShipwreckSave {
  const out: ShipwreckSave = { ...save, ship };
  delete out.wreck;
  if (out.rammer === ship) delete out.rammer;
  if (defaultWreckOf(ship) !== ship) out.likeStory = true;
  return out;
}

/** A ship's last What if? (the Titanic's from `lastWhatIf`). */
export function whatIfOf(save: ShipwreckSave, ship: ShipId): ShipWhatIf {
  if (ship === "titanic") return { ids: save.lastWhatIf };
  return save.whatIfByShip?.[ship] ?? { ids: [] };
}

/** The save with a ship's What if? remembered. */
export function withWhatIf(
  save: ShipwreckSave,
  ship: ShipId,
  whatIf: ShipWhatIf
): ShipwreckSave {
  if (ship === "titanic") return { ...save, lastWhatIf: [...whatIf.ids] };
  return {
    ...save,
    whatIfByShip: {
      ...save.whatIfByShip,
      [ship]: { ...whatIf, ids: [...whatIf.ids] },
    },
  };
}

/** Whether the player has walked once (the Walk button's pulse stops). */
export function hasWalked(save: ShipwreckSave): boolean {
  return save.seen.walked === true;
}

/** The save with a walk remembered (the same save when already so). */
export function withWalked(save: ShipwreckSave): ShipwreckSave {
  if (hasWalked(save)) return save;
  return { ...save, seen: { ...save.seen, walked: true } };
}

/** Whether the player has played a ship crash (ram mode) once. */
export function hasRammed(save: ShipwreckSave): boolean {
  return save.seen.rammed === true;
}

/** The save with a ship crash remembered (the same save when already so). */
export function withRammed(save: ShipwreckSave): ShipwreckSave {
  if (hasRammed(save)) return save;
  return { ...save, seen: { ...save.seen, rammed: true } };
}

/** The livery id the save chose for `ship` (unchecked), or null. */
export function liveryOf(save: ShipwreckSave, ship: ShipId): string | null {
  return save.liveryByShip?.[ship] ?? null;
}

/** The save with `ship`'s livery remembered. */
export function withLivery(
  save: ShipwreckSave,
  ship: ShipId,
  livery: string
): ShipwreckSave {
  return { ...save, liveryByShip: { ...save.liveryByShip, [ship]: livery } };
}

/** `ship`'s own style (null: hers). */
export function styleOf(save: ShipwreckSave, ship: ShipId): ShipStyle | null {
  return save.styleByShip?.[ship] ?? null;
}

/** The save with `ship`'s own style remembered (null: back to hers). */
export function withStyle(
  save: ShipwreckSave,
  ship: ShipId,
  style: ShipStyle | null
): ShipwreckSave {
  const tidy = tidyStyle(style);
  const byShip = { ...save.styleByShip };
  if (tidy) byShip[ship] = tidy;
  else delete byShip[ship];
  const next: ShipwreckSave = { ...save, styleByShip: byShip };
  if (Object.keys(byShip).length === 0) delete next.styleByShip;
  return next;
}

/** Whether the player has opened "Make her yours" once. */
export function hasStyled(save: ShipwreckSave): boolean {
  return save.seen.styled === true;
}

/** The save with "Make her yours" opened (the same save when already so). */
export function withStyled(save: ShipwreckSave): ShipwreckSave {
  if (hasStyled(save)) return save;
  return { ...save, seen: { ...save.seen, styled: true } };
}

/** The ids `ship`'s dive has found (empty when none). */
export function foundOf(save: ShipwreckSave, ship: ShipId): readonly string[] {
  const found = save.found;
  if (!found || !isShipId(ship) || !hasOwn(found, ship)) return NO_FINDS;
  return found[ship] ?? NO_FINDS;
}

/**
 * The save with `id` found on `ship`'s dive. The same save when it is
 * already found, the id is not shaped like one, the ship is unknown or she
 * already holds `MAX_FOUND_PER_SHIP`.
 */
export function withFound(
  save: ShipwreckSave,
  ship: ShipId,
  id: string
): ShipwreckSave {
  if (!isShipId(ship) || typeof id !== "string" || !FIND_ID.test(id))
    return save;
  const had = foundOf(save, ship);
  if (had.includes(id) || had.length >= MAX_FOUND_PER_SHIP) return save;
  return { ...save, found: { ...save.found, [ship]: [...had, id] } };
}

/**
 * The save with each ship's finds merged with `stored`'s (another tab's,
 * say): the stored ones first, then the save's own not among them, no
 * duplicates, at most `MAX_FOUND_PER_SHIP`. The same save when that adds
 * nothing.
 */
export function withStoredFound(
  save: ShipwreckSave,
  stored: ShipwreckSave["found"]
): ShipwreckSave {
  if (!stored) return save;
  let found: Partial<Record<ShipId, string[]>> | null = null;
  for (const ship of SAVE_SHIP_IDS) {
    const theirs = hasOwn(stored, ship) ? (stored[ship] ?? NO_FINDS) : NO_FINDS;
    if (theirs.length === 0) continue;
    const mine = foundOf(save, ship);
    const ids: string[] = [];
    for (const id of theirs)
      if (ids.length < MAX_FOUND_PER_SHIP && !ids.includes(id)) ids.push(id);
    for (const id of mine)
      if (ids.length < MAX_FOUND_PER_SHIP && !ids.includes(id)) ids.push(id);
    const same =
      ids.length === mine.length && ids.every((id, i) => id === mine[i]);
    if (same) continue;
    found = found ?? { ...save.found };
    found[ship] = ids;
  }
  return found ? { ...save, found } : save;
}

/** The best stars won on challenge `id` (0: none yet). */
export function starsOf(save: ShipwreckSave, id: string): 0 | StarCount {
  const stars = save.stars;
  if (!stars || !hasOwn(stars, id)) return 0;
  return isStars(stars[id]) ? stars[id] : 0;
}

/**
 * The save with `stars` won on challenge `id`, kept only when better than
 * the best so far. The same save when it is not, when `stars` is not 1 to
 * 3, when the id is not shaped like one, or when a new id would pass
 * `MAX_CHALLENGE_STARS`.
 */
export function withStars(
  save: ShipwreckSave,
  id: string,
  stars: number
): ShipwreckSave {
  if (!CHALLENGE_KEY.test(id) || !isStars(stars)) return save;
  const had = starsOf(save, id);
  if (stars <= had) return save;
  if (had === 0 && Object.keys(save.stars ?? {}).length >= MAX_CHALLENGE_STARS)
    return save;
  return { ...save, stars: { ...save.stars, [id]: stars } };
}

/**
 * The save with each challenge's stars merged with `stored`'s (another
 * tab's): the better of the two for each. The same save when that adds
 * nothing.
 */
export function withStoredStars(
  save: ShipwreckSave,
  stored: ShipwreckSave["stars"]
): ShipwreckSave {
  if (!stored) return save;
  let out = save;
  for (const id of Object.keys(stored))
    if (isStars(stored[id])) out = withStars(out, id, stored[id]);
  return out;
}

/** The stickers earned (empty when none). */
export function stickersOf(save: ShipwreckSave): readonly string[] {
  return save.stickers ?? NO_STICKERS;
}

/**
 * The save with `ids` earned: the new ones added after those it holds,
 * each shaped like a sticker id, at most `MAX_STICKERS`. The same save
 * when nothing is new.
 */
export function withStickers(
  save: ShipwreckSave,
  ids: readonly string[]
): ShipwreckSave {
  const had = stickersOf(save);
  let next: string[] | null = null;
  for (const id of ids) {
    const list: readonly string[] = next ?? had;
    if (
      typeof id !== "string" ||
      !STICKER_ID.test(id) ||
      list.includes(id) ||
      list.length >= MAX_STICKERS
    )
      continue;
    next = [...list, id];
  }
  return next ? { ...save, stickers: next } : save;
}

/**
 * The save with `ship` seen wrecked. The same save when already so, when
 * the id is not shaped like one or when it holds `MAX_STICKERS`.
 */
export function withSunk(save: ShipwreckSave, ship: string): ShipwreckSave {
  const had = save.sunk ?? [];
  if (
    typeof ship !== "string" ||
    !SUNK_ID.test(ship) ||
    had.includes(ship) ||
    had.length >= MAX_STICKERS
  )
    return save;
  return { ...save, sunk: [...had, ship] };
}

/**
 * The save with every sticker it proves by itself added
 * (`provenStickers`: finds, three-star challenges, names, the book-wide
 * counts). The same save when it holds them all.
 */
export function withProvenStickers(save: ShipwreckSave): ShipwreckSave {
  return withStickers(save, provenStickers(save));
}

/**
 * Back-fills a save from before the sticker book (v1 to v3) with what it
 * already proves: every ship with a dive find was on the bottom (sunk),
 * a ship crash played earns the crash sticker, and the proven stickers.
 */
export function withBackfilledStickers(save: ShipwreckSave): ShipwreckSave {
  let out = save;
  for (const ship of SAVE_SHIP_IDS)
    if (foundOf(out, ship).length > 0) out = withSunk(out, ship);
  if (hasRammed(out)) out = withStickers(out, ["book:crash"]);
  return withProvenStickers(out);
}

/**
 * The save with the stored save's stickers and ships sunk merged in (a
 * union: the save's own first, then the stored ones it lacks). The same
 * save when that adds nothing.
 */
export function withStoredStickers(
  save: ShipwreckSave,
  stored: Pick<ShipwreckSave, "stickers" | "sunk">
): ShipwreckSave {
  let out = withStickers(save, stored.stickers ?? NO_STICKERS);
  for (const ship of stored.sunk ?? []) out = withSunk(out, ship);
  return out;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Saves `text` in a new timestamped slot and keeps only the last three.
 * The index is written before any old slot is dropped; if it cannot be,
 * the new slot is taken out again (no backup the index does not list) and
 * the old ones stay.
 */
function backUp(text: string, storage: StorageLike, nowMs: number): boolean {
  try {
    let index: string[] = [];
    try {
      const stored = JSON.parse(storage.getItem(BACKUP_INDEX_KEY) ?? "[]");
      if (Array.isArray(stored)) {
        index = stored.filter((k): k is string => typeof k === "string");
      }
    } catch {
      index = [];
    }
    // The same text is already safe: do not rotate real backups out for it.
    if (index.some((k) => storage.getItem(k) === text)) return true;
    let key = `${CORRUPT_PREFIX}:${nowMs}`;
    for (let n = 1; index.includes(key); n++) {
      key = `${CORRUPT_PREFIX}:${nowMs}-${n}`;
    }
    storage.setItem(key, text);
    index.push(key);
    const dropped = index.splice(0, Math.max(0, index.length - BACKUPS_KEPT));
    try {
      storage.setItem(BACKUP_INDEX_KEY, JSON.stringify(index));
    } catch {
      try {
        storage.removeItem?.(key);
      } catch {
        // Nothing more can be done: it is still reported as not backed up.
      }
      return false;
    }
    for (const old of dropped) {
      try {
        storage.removeItem?.(old);
      } catch {
        // An old slot left behind is harmless (it is out of the index).
      }
    }
    return true;
  } catch {
    return false;
  }
}

export interface LoadResult {
  save: ShipwreckSave;
  /**
   * False when the stored save could not be read, or could not be backed up
   * before being replaced, or is from a newer build: the game then plays on
   * but must not overwrite it.
   */
  writable: boolean;
  /** The stored save is from a newer build. */
  newer: boolean;
}

/**
 * Reads the save. A missing save starts fresh. An unreadable one is backed up
 * to a timestamped slot first; if that fails (or storage cannot be read at
 * all) the main key is left alone. Never throws.
 */
export function loadSaveResult(
  nowMs: number,
  storage: StorageLike | null = browserStorage()
): LoadResult {
  if (!storage) return { save: emptySave(), writable: false, newer: false };
  let text: string | null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return { save: emptySave(), writable: false, newer: false };
  }
  if (text === null)
    return {
      save: withLegacyWalk(emptySave(), storage),
      writable: true,
      newer: false,
    };
  let parsed: ParsedSave | null = null;
  let older = false;
  try {
    const raw: unknown = JSON.parse(text);
    parsed = parseSaveSalvaging(raw);
    older = isObj(raw) && typeof raw.v === "number" && raw.v < SAVE_VERSION;
  } catch {
    parsed = null;
  }
  if (parsed) {
    // A newer build's save is played in memory and never overwritten. An
    // older one gets the stickers it already proves (v4, 1.60); a v4 save
    // any proven one it lacks (another build's finds, say).
    const save = parsed.newer
      ? parsed.save
      : older
        ? withBackfilledStickers(parsed.save)
        : withProvenStickers(parsed.save);
    return {
      save: withLegacyWalk(save, storage),
      writable: !parsed.newer,
      newer: parsed.newer,
    };
  }
  return {
    save: withLegacyWalk(emptySave(), storage),
    writable: backUp(text, storage, nowMs),
    newer: false,
  };
}

/** The save with 1.15's walked key folded in (the key is left for now). */
function withLegacyWalk(
  save: ShipwreckSave,
  storage: StorageLike
): ShipwreckSave {
  if (hasWalked(save)) return save;
  try {
    return storage.getItem(LEGACY_WALK_SEEN_KEY) === "1"
      ? withWalked(save)
      : save;
  } catch {
    return save;
  }
}

/** Like {@link loadSaveResult}, for callers that only need the save. */
export function loadSave(
  nowMs: number,
  storage: StorageLike | null = browserStorage()
): ShipwreckSave {
  return loadSaveResult(nowMs, storage).save;
}

/** Writes the save; returns false (never throws) if storage refuses. */
export function writeSave(
  save: ShipwreckSave,
  storage: StorageLike | null = browserStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    return false;
  }
  // The save now holds 1.15's walked flag: its own key can go.
  if (hasWalked(save)) {
    try {
      storage.removeItem?.(LEGACY_WALK_SEEN_KEY);
    } catch {
      /* left behind: read again next time, harmlessly */
    }
  }
  return true;
}

export interface PersistResult {
  /** Written. */
  ok: boolean;
  /** The save as written (finds and stars merged with the stored save's),
   *  or as given. */
  save: ShipwreckSave;
  /** The stored save is a newer build's: nothing was written. */
  newer: boolean;
}

/**
 * Writes the save the safe way for two tabs: reads the stored save first;
 * a newer build's is left alone (nothing written); otherwise each ship's
 * finds, each challenge's best stars, the stickers and the ships sunk are
 * merged with the stored ones (`withStoredFound`, `withStoredStars`,
 * `withStoredStickers`; junk in them is dropped per entry, as on load)
 * and the merged save is written. Stored
 * text that cannot be read at all (it went bad after load, say) is backed
 * up first, as on load; if that backup fails nothing is written. The
 * caller keeps `save` from the result. Never throws.
 */
export function persistSave(
  save: ShipwreckSave,
  storage: StorageLike | null = browserStorage(),
  nowMs: number = Date.now()
): PersistResult {
  if (!storage) return { ok: false, save, newer: false };
  let text: string | null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return { ok: false, save, newer: false };
  }
  let merged = save;
  if (text !== null) {
    let parsed: ParsedSave | null = null;
    try {
      parsed = parseSaveSalvaging(JSON.parse(text));
    } catch {
      parsed = null;
    }
    if (parsed?.newer) return { ok: false, save, newer: true };
    if (parsed)
      merged = withDrainEnds(
        withDrainBest(
          withSurprises(
            withSeabed(
              withStoredStickers(
                withStoredStars(
                  withStoredFound(save, parsed.save.found),
                  parsed.save.stars
                ),
                parsed.save
              ),
              parsed.save.seabed ?? []
            ),
            parsed.save.surprises ?? []
          ),
          parsed.save.drainBest ?? 0
        ),
        parsed.save.drainEnds ?? []
      );
    else if (!backUp(text, storage, nowMs))
      return { ok: false, save, newer: false };
  }
  return { ok: writeSave(merged, storage), save: merged, newer: false };
}
// (A change to one game, to show which tests it picks.)
