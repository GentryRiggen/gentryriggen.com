import { isToyStorm } from "./toys/words";
import type { WhatIfFireWater, WhatIfStorm, WhatIfWave } from "./save";
import { getShip } from "./ships";
import type { Opening, ShipSpec } from "./ships/types";
import { FINISHER_SPOT, VENTS_SPOT, whatIfSpots } from "./sim/run";
import {
  canPassBy,
  clockText,
  isGiantWave,
  isRiverCrash,
  isShipRammerStory,
  rammerName,
} from "./story";

/**
 * Words for a What-if's spots (shared by the editor and the hull diagram):
 * a compartment's label, or a storm ship's hatch, vents and shoal strips.
 */

/** Where a storm ship's shoal strip k (from 1) is: "front, starboard". */
function shoalWhere(spec: ShipSpec, k: number): string {
  const o = spec.shoalOpenings?.[k - 1];
  if (!o) return "";
  const hold = /(\d)/.exec(o.compartmentId)?.[1];
  const part = hold === "1" ? "front" : hold === "2" ? "middle" : "back";
  return `${part}, ${o.side}`;
}

/** The U-boat's return (`FINISHER_SPOT`): its toggle's label. */
export const FINISHER_LABEL = "The U-boat comes back";

/** When a torpedo ship's later torpedo lands, on her clock ("10:50 AM"). */
export function finisherClock(spec: ShipSpec): string | null {
  const fin = spec.torpedo?.finisher;
  return fin ? clockText(fin.t, spec.clockStartS) : null;
}

/** A spot's short label: "Hatch 3", "Vents and railing", "Boiler room 1". */
export function spotLabel(spec: ShipSpec, id: string): string {
  const wave = spec.wave?.spots.find((s) => s.id === id);
  if (wave) return wave.label;
  if (id === FINISHER_SPOT && spec.torpedo?.finisher) return FINISHER_LABEL;
  if (spec.cause === "storm") {
    if (id === VENTS_SPOT) return "Vents and railing";
    const hatch = /^hatch-(\d+)$/.exec(id);
    if (hatch) return `Hatch ${hatch[1]}`;
    const shoal = /^shoal-(\d+)$/.exec(id);
    if (shoal) return `Shoal scrape ${shoal[1]}`;
  }
  return spec.compartments.find((c) => c.id === id)?.label ?? id;
}

/** A spot's spoken label, with what choosing it means. */
export function spotAria(spec: ShipSpec, id: string, on: boolean): string {
  const label = spotLabel(spec, id);
  if (spec.cause === "wave")
    return `${label}: ${on ? "the wave smashes it" : "the wave leaves it whole"}`;
  if (spec.cause === "storm") {
    if (id === VENTS_SPOT)
      return `Her two broken vents and the split by her railing: ${on ? "broken, letting water in" : "whole"}`;
    if (id.startsWith("hatch-"))
      return `${label} cover: ${on ? "leaking" : "sealed tight"}`;
    const k = Number(id.slice(6));
    return `${label}, ${shoalWhere(spec, k)}, where she may have touched Six Fathom Shoal: ${on ? "scraped" : "not touched"}`;
  }
  if (spec.cause === "torpedo" && spec.torpedo) {
    if (id === FINISHER_SPOT)
      return `${label}: ${on ? `a last torpedo at ${finisherClock(spec)}` : "no last torpedo"}`;
    return `${label}: ${on ? `a torpedo hits her ${spec.torpedo.side} side here` : "no torpedo"}`;
  }
  if (spec.cause === "torpedo")
    return `${label}: ${on ? "a torpedo hits here" : "no torpedo"}`;
  if (spec.cause === "mine")
    return `${label}: ${on ? "a mine hits here" : "no mine"}`;
  if (spec.cause === "rocks")
    return `${label}: ${on ? "the rock tears it open" : "not torn"}`;
  if (spec.cause === "collision")
    return `${label}: ${on ? `${rammerName(spec)}'s bow hits here` : "not hit"}`;
  if (spec.cause === "bomb")
    return `${label}: ${on ? "the big bomb lands here" : "no big bomb"}`;
  if (spec.cause === "leaky")
    return `${label}: ${on ? "leaking" : "nice and dry"}`;
  return `${label}: ${on ? "open" : "closed"}`;
}

/** A storm ship's spots in the editor's groups. */
export function stormSpotGroups(spec: ShipSpec): {
  hatches: string[];
  vents: string[];
  shoal: string[];
} {
  const spots = whatIfSpots(spec);
  return {
    hatches: spots.filter((id) => id.startsWith("hatch-")),
    vents: spots.filter((id) => id === VENTS_SPOT),
    shoal: spots.filter((id) => id.startsWith("shoal-")),
  };
}

/** A wave ship's What-if wave: its chip's words, spoken label and help. */
export interface WaveChoice {
  id: WhatIfWave;
  /** The chip's picture. */
  icon: "wave-big" | "wave-small" | "wave-ahead";
  label: string;
  aria: string;
  /** One short line under the chip while it is chosen. */
  help: string;
}

export const WAVE_CHOICES: readonly WaveChoice[] = [
  {
    id: "real",
    icon: "wave-big",
    label: "Real wave",
    aria: "Real wave: a giant wave, as tall as a ten-storey building, hits her side",
    help: "On the real night a giant wave hit her left side.",
  },
  {
    id: "smaller",
    icon: "wave-small",
    label: "Smaller wave",
    aria: "Smaller wave: half as tall, hits her side",
    help: "A wave half as tall hits her left side.",
  },
  {
    id: "ahead",
    icon: "wave-ahead",
    label: "Wave from ahead",
    aria: "Wave from ahead: the giant wave comes at her bow instead of her side",
    help: "The giant wave comes at her front, not her side.",
  },
];

/**
 * The Queen Mary's wave choices (her R8): the real giant wave on her right
 * side, one half as tall (14 m), and one from ahead (no blow: she climbs
 * over it). Her What if is the wave alone: nothing is smashed open.
 */
export const GIANT_WAVE_CHOICES: readonly WaveChoice[] = [
  {
    id: "real",
    icon: "wave-big",
    label: "Real wave",
    aria: "Real wave: a giant wave, as tall as a nine-storey building, hits her right side",
    help: "On the real afternoon a giant wave, 28 m tall, hit her right side.",
  },
  {
    id: "smaller",
    icon: "wave-small",
    label: "Smaller wave",
    aria: "Smaller wave: half as tall, it hits her right side",
    help: "A wave half as tall: she only leans a little.",
  },
  {
    id: "ahead",
    icon: "wave-ahead",
    label: "Wave from ahead",
    aria: "Wave from ahead: the giant wave comes at her bow instead of her side",
    help: "From ahead: she climbs over it.",
  },
];

/**
 * The Tokio Express's: her real wave, one under half as tall (no box moves),
 * the real wave with chains that hold, and one from ahead. Another ship in
 * her storm has no containers to chain down.
 */
export const TOY_WAVE_CHOICES: readonly WaveChoice[] = [
  {
    id: "real",
    icon: "wave-big",
    label: "Real wave",
    aria: "Real wave: a giant wave hits her right side",
    help: "On the real day a giant wave hit her side and tipped her far over.",
  },
  {
    id: "lashed",
    icon: "wave-big",
    label: "Extra-strong chains",
    aria: "Extra-strong chains: the same giant wave, but her containers are tied down hard",
    help: "The same giant wave. Will the containers hold?",
  },
  {
    id: "smaller",
    icon: "wave-small",
    label: "Smaller wave",
    aria: "Smaller wave: less than half as tall, it hits her right side",
    help: "A wave less than half as tall. Do the toys stay aboard?",
  },
  {
    id: "ahead",
    icon: "wave-ahead",
    label: "Wave from ahead",
    aria: "Wave from ahead: the giant wave comes at her bow instead of her side",
    help: "From ahead: she climbs over it.",
  },
];

/**
 * A wave ship's What-if waves: the Queen Mary's giant wave (her story, or
 * a ship in it) has its own words; the Poseidon's are the rest.
 */
export function waveChoicesFor(
  spec: Pick<ShipSpec, "id" | "cause"> & Partial<Pick<ShipSpec, "story">>
): readonly WaveChoice[] {
  if (isToyStorm(spec))
    return TOY_WAVE_CHOICES.filter(
      (c) => c.id !== "lashed" || spec.id === "tokio"
    );
  return isGiantWave(spec) ? GIANT_WAVE_CHOICES : WAVE_CHOICES;
}

/**
 * A wave ship whose What if is the wave alone (the Queen Mary's: no spots
 * for it to smash), so the editor shows only the wave chooser.
 */
export function isWaveOnly(spec: ShipSpec): boolean {
  return spec.cause === "wave" && whatIfSpots(spec).length === 0;
}

/** A wave What-if's choice in a few words: "7 smashed spots", "Nothing smashed". */
export function waveChoiceText(ids: readonly string[]): string {
  return ids.length === 0
    ? "Nothing smashed"
    : `${ids.length} smashed ${ids.length === 1 ? "spot" : "spots"}`;
}

/** The storm setting's words. */
export const STORM_LABEL: Record<WhatIfStorm, string> = {
  real: "Real storm",
  calmer: "Calmer",
  worse: "Worse",
};

/**
 * A storm What-if's choice in a few words: "21 leaky hatches · broken
 * vents · 3 shoal scrapes", or "No damage" (every hatch sealed tight).
 */
export function stormChoiceText(
  spec: ShipSpec,
  ids: readonly string[]
): string {
  const g = stormSpotGroups(spec);
  const h = ids.filter((id) => g.hatches.includes(id)).length;
  const v = ids.some((id) => g.vents.includes(id));
  const s = ids.filter((id) => g.shoal.includes(id)).length;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h} leaky ${h === 1 ? "hatch" : "hatches"}`);
  if (v) parts.push("broken vents");
  if (s > 0) parts.push(`${s} shoal ${s === 1 ? "scrape" : "scrapes"}`);
  return parts.length === 0 ? "No damage" : parts.join(" · ");
}

/** A mine ship's What-if toggle (the Britannic's, R14). */
export interface MineToggle {
  id: "portholes" | "doors" | "engines";
  /** Its picture. */
  icon: "porthole" | "door" | "engine";
  /** The button's words, on (the real morning) or off. */
  label: (on: boolean) => string;
  /** Its spoken label, with what tapping it does. */
  aria: (on: boolean) => string;
  /** One short line under it: what it was on the real morning. */
  help: string;
}

/**
 * The three things a mine What if can change besides where the mines hit,
 * each on for the real morning: her portholes open, a watertight door
 * stuck open, and her run for Kea. No blame: what happened, not who.
 */
export const MINE_TOGGLES: readonly MineToggle[] = [
  {
    id: "portholes",
    icon: "porthole",
    label: (on) => (on ? "Portholes open" : "Portholes shut"),
    aria: (on) =>
      on
        ? "Portholes open: tap to shut them"
        : "Portholes shut: tap to open them",
    help: "Low windows near her front were open for fresh air.",
  },
  {
    id: "doors",
    icon: "door",
    label: (on) => (on ? "Doors stuck open" : "Doors closed"),
    aria: (on) =>
      on
        ? "A watertight door stuck open: tap to close every door"
        : "Every watertight door closed: tap to leave one stuck open",
    help: "A door between two boiler rooms did not shut all the way.",
  },
  {
    id: "engines",
    icon: "engine",
    label: (on) => (on ? "Run for Kea" : "Engines stopped"),
    aria: (on) =>
      on
        ? "Running for the island of Kea: tap to stop her engines at once"
        : "Engines stopped at once: tap to run for the island of Kea",
    help: "She steamed for the shore of Kea. Moving pushes water in.",
  },
];

/** A Storstad-crash What-if toggle (the Empress's, spec R10; the
 *  American Heritage's, R9 of hers). */
export interface CollisionToggle {
  id: "steering" | "portholes" | "doors" | "backs-out" | "tanks";
  /** Its picture. */
  icon: "wheel" | "porthole" | "door" | "collision" | "tank";
  /** The button's words, on (the real night) or off. */
  label: (on: boolean) => string;
  /** Its spoken label, with what tapping it does. */
  aria: (on: boolean) => string;
  /** One short line under it: what it was on the real night. */
  help: string;
}

/** The river crash's short name for a rammer on a toggle's button, so it
 *  fits: "Tanker backs out". */
const TOGGLE_SHORT: Partial<Record<string, string>> = { asphalt: "Tanker" };

/**
 * The toggles a Storstad-crash What if offers besides where the bow hits
 * (spec R10 of the Empress), each on for the real night: her portholes
 * open (a ship with portholes), her watertight doors open (a ship with
 * doors), and the rammer backing out of the hole (off: she keeps her bow
 * in it, as the Empress's captain asked). The river crash (the American
 * Heritage's afternoon, R9 of hers) first offers the rammer's steering
 * breaking (off: "Steering works", she steams past), and words the rest
 * for the river: her main deck's side doors are her portholes. Empty for
 * any other story. No blame: what happened, not who.
 */
export function collisionToggles(spec: ShipSpec): CollisionToggle[] {
  if (spec.cause !== "collision" || !isShipRammerStory(spec)) return [];
  const by = rammerName(spec);
  const By = by.charAt(0).toUpperCase() + by.slice(1);
  const river = isRiverCrash(spec);
  const short =
    (river && spec.rammer ? TOGGLE_SHORT[spec.rammer.kind] : undefined) ??
    By.replace(/^The /, "");
  // The story's rammer struck instead (the Storstad in the Empress's
  // night, struck by the Empress): no real night to tell.
  const story = spec.story ? getShip(spec.story) : spec;
  const swapped = story.rammer?.kind !== spec.rammer?.kind;
  // Her own afternoon (the American Heritage, not a ship in her place).
  const ownRiver = river && spec.id === "heritage";
  const out: CollisionToggle[] = [];
  if (river)
    out.push({
      id: "steering",
      icon: "wheel",
      label: (on) => (on ? "Steering breaks" : "Steering works"),
      aria: (on) =>
        on
          ? `${By}'s steering breaks: tap to make it work`
          : `${By}'s steering works, and she steams safely past: tap to break it`,
      help: swapped
        ? `What if ${by}'s steering had worked? She would steam safely past.`
        : `On the real afternoon ${by}'s steering broke, and she turned toward the bank. What if it had worked?`,
    });
  // The Andrea Doria's fog (her R9): both ships turn the wrong way, as on
  // the real night; off, both turn right and pass left side to left side.
  if (!river && canPassBy(spec))
    out.push({
      id: "steering",
      icon: "wheel",
      label: (on) =>
        on ? "They turn the wrong way" : "They pass the right way",
      aria: (on) =>
        on
          ? "The two ships turn toward each other, as on the real night: tap to make them pass"
          : "The two ships turn the right way and pass safely: tap to make them turn wrong",
      help: swapped
        ? `What if both ships had turned right? ${By} would pass safely, left side to left side.`
        : "In the fog, both ships saw each other on radar but guessed wrong, and turned toward each other. What if both had turned right?",
    });
  if ((spec.portholes?.length ?? 0) > 0)
    out.push(
      ownRiver
        ? {
            id: "portholes",
            icon: "porthole",
            label: (on) => (on ? "Side doors open" : "Side doors shut"),
            aria: (on) =>
              on
                ? "Her main deck's doors and windows open: tap to shut them"
                : "Her main deck's doors and windows shut: tap to open them",
            help: "Her main deck's doors stood open as her passengers got off. When she leaned over, the river came in through them.",
          }
        : {
            id: "portholes",
            icon: "porthole",
            label: (on) => (on ? "Portholes open" : "Portholes shut"),
            aria: (on) =>
              on
                ? "Portholes open: tap to shut them"
                : "Portholes shut: tap to open them",
            help: river
              ? "When she leans over, the river can come in through low portholes left open."
              : "Some low windows were open. When she leaned over, the river came in through them.",
          }
    );
  if (spec.doors?.some((d) => d.kind === "door"))
    out.push(
      ownRiver
        ? {
            id: "doors",
            icon: "door",
            label: (on) => (on ? "Doors open" : "Doors shut"),
            aria: (on) =>
              on
                ? "Doors inside her open: tap to shut every door"
                : "Every door inside her shut: tap to leave them open",
            help: "Doors between her rooms under the main deck stood open, so water went from room to room.",
          }
        : {
            id: "doors",
            icon: "door",
            label: (on) => (on ? "Doors open" : "Doors shut"),
            aria: (on) =>
              on
                ? "Watertight doors open: tap to shut every door"
                : "Every watertight door shut: tap to leave them open",
            help: "Doors in her walls could not be shut in time, so water went from room to room.",
          }
    );
  // The Andrea Doria's own tanks (her R9): empty on the real night; off,
  // filled with sea water (`tanksFullSpec`).
  if (spec.id === "doria")
    out.push({
      id: "tanks",
      icon: "tank",
      label: (on) => (on ? "Tanks empty" : "Tanks filled with sea water"),
      aria: (on) =>
        on
          ? "Her big fuel tanks nearly empty, as on the real night: tap to fill them with sea water"
          : "Her big fuel tanks filled with sea water: tap to empty them",
      help: "Near the end of her trip her big fuel tanks were nearly empty, so she was light down low. What if they had been filled with sea water?",
    });
  if ((spec.rammer?.holdS ?? 0) > 0)
    out.push({
      id: "backs-out",
      icon: "collision",
      label: (on) => (on ? `${short} backs out` : `${short} stays in`),
      aria: (on) =>
        on
          ? `${By} backs out of the hole: tap to keep her bow in it`
          : `${By} keeps her bow in the hole: tap to let her back out`,
      help: swapped
        ? `What if ${by}'s bow stayed in the hole, like a plug?`
        : river
          ? `${By}'s bow pushed in twice, then slowly came away. What if it had stayed in, like a plug?`
          : `${By}'s bow came out of the hole after a few seconds. Her captain was asked to keep it in, like a plug.`,
    });
  return out;
}

/**
 * A Storstad-crash run's holes with the rammer's bow kept in the hole
 * (the toggle "Storstad backs out" off, spec R10): only what opens while
 * her bow is in it (the share open at the blow); what opens when she
 * backs out (later openings) never does.
 */
export function bowStaysOpenings<T extends Pick<Opening, "t">>(
  openings: readonly T[]
): T[] {
  return openings.filter((o) => (o.t ?? 0) <= 0);
}

/**
 * A rocks ship's one What-if toggle (the Costa Concordia's): the wind that
 * pushed her back onto the rocks, or blowing her out to sea instead. On is
 * the real night (back to the island).
 */
export const TO_SEA_TOGGLE = {
  icon: "wind" as const,
  /** The button's words, on (the real night's wind) or off (out to sea). */
  label: (toSea: boolean) => (toSea ? "Wind out to sea" : "Wind to the island"),
  /** Its spoken label, with what tapping it does. */
  aria: (toSea: boolean) =>
    toSea
      ? "The wind blows her out to sea: tap to blow her back to the island"
      : "The wind blows her back to the island: tap to blow her out to sea",
  /** One short line under it: what the wind did on the real night. */
  help: "On the real night the wind pushed her back toward the island.",
};

/** A fire's What-if water: its chip's words, spoken label and help. */
export interface FireWaterChoice {
  id: WhatIfFireWater;
  label: string;
  aria: string;
  /** One short line under the chips while it is chosen. */
  help: string;
}

/**
 * How much water the firefighters pour on her burning top decks (the
 * fire at Pier 88, spec R17): a quarter of the real rates, the real
 * amount, or half as much again (`FIRE_WATER`). Physics decides the rest.
 */
export const FIRE_WATER_CHOICES: readonly FireWaterChoice[] = [
  {
    id: "little",
    label: "A little water",
    aria: "A little water: the firefighters pour a quarter as much on her top decks",
    help: "Much less water lands high up on her top decks.",
  },
  {
    id: "real",
    label: "The real amount",
    aria: "The real amount: as much water as the firefighters really poured on her",
    help: "On the real night the firefighters poured tons and tons of water on her top decks.",
  },
  {
    id: "lot",
    label: "A lot of water",
    aria: "A lot of water: the firefighters pour half as much again on her top decks",
    help: "Even more water lands high up on her top decks.",
  },
];

/**
 * A fire's other What-if toggle (spec R17): open her sea cocks, valves low
 * in her hull, to let the river in down low and set her down upright on
 * the river bottom. Her designer wanted to; on the real night they stayed
 * shut. No blame: what could be done, not who said no.
 */
export const SEA_COCKS_TOGGLE = {
  icon: "sea-cocks" as const,
  /** The button's words (the same on or off: it is a switch). */
  label: "Open her sea cocks",
  /** Its spoken label, with what tapping it does. */
  aria: (on: boolean) =>
    on
      ? "Open her sea cocks: on. River water comes in low down from 4 PM. Tap to keep them shut"
      : "Open her sea cocks: off, shut as on the real night. Tap to open them",
  /** One short line under it: why. */
  help: "Her designer wanted to open valves low in her hull, so the river would fill her bottom and set her down upright on the river bottom.",
};

/**
 * The same toggle in the fire in Hong Kong harbour (the Queen Elizabeth's,
 * or a ship in it): valves low in her hull opened from 2 PM, the sea
 * filling her bottom to set her down upright on the harbour floor. Nobody
 * offered it on the real day: a What if only.
 */
export const HARBOUR_SEA_COCKS_TOGGLE = {
  ...SEA_COCKS_TOGGLE,
  aria: (on: boolean) =>
    on
      ? "Open her sea cocks: on. Sea water comes in low down from 2 PM. Tap to keep them shut"
      : "Open her sea cocks: off, shut as on the real day. Tap to open them",
  help: "What if valves low in her hull were opened, so the sea filled her bottom and set her down upright on the harbour floor?",
};

/** The sea cocks' toggle for a fire ship's story. */
export function seaCocksToggleFor(spec: Pick<ShipSpec, "id" | "story">): {
  icon: "sea-cocks";
  label: string;
  aria: (on: boolean) => string;
  help: string;
} {
  return (spec.story ?? spec.id) === "elizabeth"
    ? HARBOUR_SEA_COCKS_TOGGLE
    : SEA_COCKS_TOGGLE;
}

/**
 * The Carnival Triumph's What if (her R11), for her days or any ship in
 * them: on, the fuel pipe leaks and the fire starts, as on the real days;
 * off, "The fire never starts" and she sails home to Galveston on time.
 * No blame: a pipe leaked.
 */
export const FIRE_NEVER_STARTS_TOGGLE = {
  icon: "fire" as const,
  /** The button's words, on (the real days) or off. */
  label: (on: boolean) => (on ? "The fire starts" : "The fire never starts"),
  /** Its spoken label, with what tapping it does. */
  aria: (on: boolean) =>
    on
      ? "A fuel pipe leaks and the fire starts, as on the real days: tap so it never starts"
      : "The fire never starts, and she sails home on time: tap to let it start",
  /** One short line under it. */
  help: "What if the fuel pipe had not leaked? She would sail home on time.",
};

/**
 * The Felicity Ace's What ifs (her R10), for her story or any ship in it:
 * two switches, each on as in the real story. The fire starts (off, "The
 * fire never starts": she sails on to Davisville, Rhode Island, with
 * every car), and rough seas on the tow (off, "Calm seas on the tow":
 * `SimOptions.calmTow`, no Day-14 water; she reaches the lee of Faial
 * still afloat). Nobody knows what started the fire: no blame.
 */
export interface CarFireToggle {
  id: "fire" | "seas";
  icon: "fire" | "wave";
  /** The button's words, on (as in the real story) or off. */
  label: (real: boolean) => string;
  /** Its spoken label, with what tapping it does. */
  aria: (real: boolean) => string;
  /** One short line under it. */
  help: string;
}

export const CAR_FIRE_TOGGLES: readonly CarFireToggle[] = [
  {
    id: "fire",
    icon: "fire",
    label: (real) => (real ? "The fire starts" : "The fire never starts"),
    aria: (real) =>
      real
        ? "A fire starts in her car decks, as in the real story: tap so it never starts"
        : "The fire never starts, and she sails on with every car: tap to let it start",
    help: "What if the fire had never started? She would sail on to Rhode Island with every car.",
  },
  {
    id: "seas",
    icon: "wave",
    label: (real) => (real ? "Rough seas on the tow" : "Calm seas on the tow"),
    aria: (real) =>
      real
        ? "Rough seas on her last morning under tow, as in the real story: tap for calm seas"
        : "Calm seas on the tow: tap for rough seas, as in the real story",
    help: "On her last morning the seas were rough. What if they had stayed calm while the tugs towed her?",
  },
];

/** A car-fire What-if's choice in a few words: "Calm seas on the tow". */
export function carFireChoiceText(
  fireNeverStarts: boolean,
  calmTow: boolean
): string {
  if (fireNeverStarts) return "No fire: on to port";
  return calmTow ? "Calm seas on the tow" : "The real days";
}

/**
 * The Endurance's What if (her R8), for her month in the ice or any ship
 * in it: on, the ice holds her and crushes her, as in the real month;
 * off, "The ice lets go": a lead opens on 19 October and she steams out
 * into open water. The end card says no real lane ever opened.
 */
export const ICE_LETS_GO_TOGGLE = {
  icon: "crushed" as const,
  /** The button's words, on (the real month) or off. */
  label: (on: boolean) => (on ? "The ice holds her" : "The ice lets go"),
  /** Its spoken label, with what tapping it does. */
  aria: (on: boolean) =>
    on
      ? "The ice holds her and squeezes her, as in the real month: tap so it lets her go"
      : "The ice lets go, and she steams out into open water: tap so it holds her",
  /** One short line under it. */
  help: "What if a lane of open water had opened? With steam up, she could have sailed out.",
};

/**
 * The $1 Yacht's What if (her R7), for her morning or any ship in the
 * quarry: let her leak, as on the real morning, or plug every leak (the run
 * is `leaksPluggedSpec`'s: she floats, dry, and goes off across the lake).
 */
export const LEAK_CHOICES = [
  {
    id: "leak",
    leaks: true,
    icon: "leaky",
    label: "Let her leak",
    help: "Drip, drip, drip, like the real morning.",
  },
  {
    id: "plug",
    leaks: false,
    icon: "afloat",
    label: "Plug the leaks",
    help: "What if somebody had plugged every leak first?",
  },
] as const;

/** The little yacht's three rooms, stern to bow as her picture shows them,
 *  in a child's words; null for a bigger ship (her rooms keep their names). */
export function yachtLeakSpots(
  spec: Pick<ShipSpec, "id">
): readonly { id: string; label: string }[] | null {
  return spec.id === "winterhaven" ? YACHT_SPOTS : null;
}
const YACHT_SPOTS = [
  { id: "stern", label: "Back" },
  { id: "cabin", label: "Middle" },
  { id: "bow", label: "Front" },
] as const;

/** A leaky What if's choice in a few words: where she leaks. */
export function leaksChoiceText(
  spec: ShipSpec,
  ids: readonly string[],
  isPlugged: boolean
): string {
  if (isPlugged) return "Every leak plugged";
  if (ids.length === 0) return "No leaks";
  if (ids.length > 1) return `${ids.length} leaky rooms`;
  const at = yachtLeakSpots(spec)?.find((s) => s.id === ids[0]);
  return at
    ? `Leaking at the ${at.label.toLowerCase()}`
    : `Leaks: ${spotLabel(spec, ids[0])}`;
}

/**
 * The wind's What if (the Vasa's afternoon, or a ship in it): three
 * switches, each on as on the real afternoon. Her gunports open (the run's
 * `portholesOpen`), no extra ballast (`SimOptions.ballast`), the gusts
 * blowing (`SimOptions.gusts`). Each is a real argument of 1628: her
 * captain "left the gun ports open" [VM-ACC]; he said she had all the
 * ballast there was room for [CMU]; two gusts heeled her [VM-ACC].
 */
export interface GustToggle {
  id: "gunports" | "ballast" | "gusts";
  icon: "porthole" | "anchor" | "wind";
  /** The button's words, on (as on the real afternoon) or off. */
  label: (real: boolean) => string;
  /** Its spoken label, with what tapping it does. */
  aria: (real: boolean) => string;
  /** One short line under it. */
  help: string;
}

export const GUST_TOGGLES: readonly GustToggle[] = [
  {
    id: "gunports",
    icon: "porthole",
    label: (real) => (real ? "Gunports open" : "Gunports shut"),
    aria: (real) =>
      real
        ? "Gunports open, as on the real afternoon: tap to shut them"
        : "Gunports shut: tap to open them, as on the real afternoon",
    help: "Her gunports were open as she sailed out. Shut, the sea can't get in through them.",
  },
  {
    id: "ballast",
    icon: "anchor",
    label: (real) => (real ? "Ballast as it was" : "More ballast"),
    aria: (real) =>
      real
        ? "Ballast as it was on the real afternoon: tap to put 150 more tonnes of stone low in her hold"
        : "More ballast: 150 more tonnes of stone low in her hold. Tap for the ballast as it was",
    help: "Heavy stones low down help a ship stand up. Her captain said she had all there was room for.",
  },
  {
    id: "gusts",
    icon: "wind",
    label: (real) => (real ? "Gusts" : "No gusts"),
    aria: (real) =>
      real
        ? "Gusts of wind blow, as on the real afternoon: tap for a light breeze only"
        : "No gusts, a light breeze only: tap so the gusts blow, as on the real afternoon",
    help: "Two gusts of wind leaned her over that afternoon. What if the breeze had stayed light?",
  },
];

/**
 * The wind's switches a ship has: her gunports (the Vasa's own: a ship in
 * her afternoon has her own portholes, not gunports), more ballast (only
 * a ship with stone to add, `spec.ballast`) and the gusts (every ship).
 */
export function gustTogglesFor(
  spec: Pick<ShipSpec, "id"> & Partial<Pick<ShipSpec, "ballast">>
): readonly GustToggle[] {
  return GUST_TOGGLES.filter(
    (t) =>
      t.id === "gusts" ||
      (t.id === "gunports" && spec.id === "vasa") ||
      (t.id === "ballast" && !!spec.ballast)
  );
}

/** A wind What-if's choice in a few words: "Gunports shut · more ballast". */
export function gustChoiceText(
  portsOpen: boolean,
  ballast: boolean,
  gusts: boolean
): string {
  const changed = [
    ...(portsOpen ? [] : ["Gunports shut"]),
    ...(ballast ? ["more ballast"] : []),
    ...(gusts ? [] : ["no gusts"]),
  ];
  if (changed.length === 0) return "The real afternoon";
  const text = changed.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The sandbar's What if (the Queen Anne's Revenge's evening, or a ship in
 * it): three switches, each on as on the real evening. The low water over
 * the bar (`SimOptions.highTide`), her speed (`slowIn`) and her course
 * (`steerClear`). The bar, the tide and the speeds are her spec's
 * (`sandbar`); the sim decides what each one does.
 */
export interface SandbarToggle {
  id: "tide" | "speed" | "course";
  icon: "tide" | "wind" | "sandbar";
  /** The button's words, on (as on the real evening) or off. */
  label: (real: boolean) => string;
  /** Its spoken label, with what tapping it does. */
  aria: (real: boolean) => string;
  /** One short line under it. */
  help: string;
}

export const SANDBAR_TOGGLES: readonly SandbarToggle[] = [
  {
    id: "tide",
    icon: "tide",
    label: (real) => (real ? "Low water" : "High tide"),
    aria: (real) =>
      real
        ? "Low water over the sandbar: tap to come in at high tide"
        : "High tide, with more water over the sandbar: tap for low water, as in the story",
    help: "Twice a day the tide lifts the sea higher. Is there enough water to float over the sand?",
  },
  {
    id: "speed",
    icon: "wind",
    label: (real) => (real ? "Sailing fast" : "Sailing slowly"),
    aria: (real) =>
      real
        ? "Sailing in fast, as in the story: tap to come in slowly"
        : "Sailing in slowly, with a softer bump: tap to come in fast, as in the story",
    help: "Slow ships bump softly. What if she had crept in with only a little sail up?",
  },
  {
    id: "course",
    icon: "sandbar",
    label: (real) => (real ? "Onto the sandbar" : "Around the sandbar"),
    aria: (real) =>
      real
        ? "Straight onto the sandbar, as in the story: tap to steer around it"
        : "Around the sandbar, through the deep channel: tap to steer straight at it, as in the story",
    help: "The deep channel was only a little way to the side. What if she had steered down it?",
  },
];

/**
 * The snag's What if (the Arabia's evening, or a ship in it): three
 * switches, each on as on the real evening: her speed (`slowIn`), her way
 * (`steerClear`), and no walls across her hold (`doorsClosed`).
 */
export interface SnagToggle {
  id: "speed" | "course" | "walls";
  icon: "clock" | "snag" | "walls";
  label: (real: boolean) => string;
  aria: (real: boolean) => string;
  help: string;
}

export const SNAG_TOGGLES: readonly SnagToggle[] = [
  {
    id: "speed",
    icon: "clock",
    label: (real) => (real ? "Full speed" : "Going slowly"),
    aria: (real) =>
      real
        ? "Full speed up the river, as in the story: tap to go slowly"
        : "Going slowly, with a softer bump: tap for full speed, as in the story",
    help: "A slow ship bumps softly. What if she had crept along?",
  },
  {
    id: "course",
    icon: "snag",
    label: (real) => (real ? "Onto the tree" : "Around the tree"),
    aria: (real) =>
      real
        ? "Straight onto the hidden tree, as in the story: tap to steer around it"
        : "Around the hidden tree: tap to steer straight at it, as in the story",
    help: "A hidden tree makes a little ripple on the water. What if the pilot had spotted it?",
  },
  {
    id: "walls",
    icon: "walls",
    label: (real) => (real ? "No walls inside" : "Strong walls inside"),
    aria: (real) =>
      real
        ? "No walls inside her hold, as in the story: tap to build strong ones"
        : "Strong walls inside her that keep water in one room: tap to take them out, as in the story",
    help: "A wall across the inside keeps the water in one room. Would she still float?",
  },
];

/**
 * The hot day's What if (the Ice Cream Ship's, or a ship in it): the snag's
 * three switches with other words: the sun (`slowIn`), the giant umbrella
 * (`steerClear`) and the chocolate (`doorsClosed`).
 */
export interface MeltToggle extends Omit<SnagToggle, "icon"> {
  icon: "icecream" | "umbrella" | "sun";
}
export const MELT_TOGGLES: readonly MeltToggle[] = [
  {
    id: "speed",
    icon: "sun",
    label: (real) => (real ? "Hot sun" : "Cloudy day"),
    aria: (real) =>
      real
        ? "A blazing hot sun, as in the story: tap for a cloudy day"
        : "A cloudy day, so she melts slowly: tap for a blazing hot sun, as in the story",
    help: "Ice cream melts slower when it's cooler. Slow enough?",
  },
  {
    id: "course",
    icon: "umbrella",
    label: (real) => (real ? "No umbrella" : "Giant umbrella"),
    aria: (real) =>
      real
        ? "No umbrella, as in the story: tap to put up a giant one"
        : "A giant umbrella over the whole ship: tap to take it down, as in the story",
    help: "Everything is cooler in the shade. How about a REALLY big umbrella?",
  },
  {
    id: "walls",
    icon: "icecream",
    label: (real) => (real ? "Plain waffle" : "Dipped in chocolate"),
    aria: (real) =>
      real
        ? "Plain waffle, as in the story: tap to dip her in chocolate"
        : "Her waffle dipped in chocolate: tap for plain waffle, as in the story",
    help: "Real cones have chocolate inside. Can you guess what it's for?",
  },
];

/** A hot day What-if's choice in a few words. */
export function meltChoiceText(
  cloudy: boolean,
  umbrella: boolean,
  chocolate: boolean
): string {
  const changed = [
    ...(cloudy ? ["cloudy"] : []),
    ...(umbrella ? ["giant umbrella"] : []),
    ...(chocolate ? ["chocolate"] : []),
  ];
  if (changed.length === 0) return "The hot day";
  const text = changed.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A snag What-if's choice in a few words: "Slowly · strong walls". */
export function snagChoiceText(
  slowIn: boolean,
  steerClear: boolean,
  walls: boolean
): string {
  const changed = [
    ...(slowIn ? ["slowly"] : []),
    ...(steerClear ? ["around the tree"] : []),
    ...(walls ? ["strong walls"] : []),
  ];
  if (changed.length === 0) return "The real evening";
  const text = changed.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A sandbar What-if's choice in a few words: "High tide · slowly". */
export function sandbarChoiceText(
  highTide: boolean,
  slowIn: boolean,
  steerClear: boolean
): string {
  const changed = [
    ...(highTide ? ["high tide"] : []),
    ...(slowIn ? ["slowly"] : []),
    ...(steerClear ? ["around the sandbar"] : []),
  ];
  if (changed.length === 0) return "The real evening";
  const text = changed.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The airstrike's What if (the Lexington's day, or a ship in it; her
 * R8): three switches, each on as on the real day. Her fuel lines as
 * they were (`SimOptions.fuelPurged` off: the navy emptied them and
 * filled them with CO2 only after the Coral Sea), the planes' torpedoes
 * (`SimOptions.aerialTorpedoes`: the vapour came from the tanks they
 * cracked), and the Phelps's torpedoes that evening (`SimOptions.scuttle`).
 * Planes, bombs and torpedoes only, no people.
 */
export interface StrikeToggle {
  id: "fuel" | "torpedoes" | "scuttle";
  icon: "fire" | "torpedo" | "sinks";
  /** The button's words, on (as on the real day) or off. */
  label: (real: boolean) => string;
  /** Its spoken label, with what tapping it does. */
  aria: (real: boolean) => string;
  /** One short line under it. */
  help: string;
}

export const STRIKE_TOGGLES: readonly StrikeToggle[] = [
  {
    id: "fuel",
    icon: "fire",
    label: (real) => (real ? "Fuel lines full" : "Fuel lines emptied"),
    aria: (real) =>
      real
        ? "Fuel lines full of airplane fuel, as on the real day: tap to empty them and fill them with a gas that can't burn"
        : "Fuel lines emptied and filled with a gas that can't burn: tap to fill them with airplane fuel, as on the real day",
    help: "Fumes from her airplane fuel blew up inside her. After this battle the navy emptied fuel lines and filled them with carbon dioxide, the bubbly gas in fizzy drinks, which can't burn.",
  },
  {
    id: "torpedoes",
    icon: "torpedo",
    label: (real) => (real ? "Torpedoes hit" : "Only the bombs"),
    aria: (real) =>
      real
        ? "The planes' torpedoes hit her, as on the real day: tap so only the bombs hit"
        : "Only the bombs hit: tap so the torpedoes hit too, as on the real day",
    help: "The torpedoes cracked her fuel tanks, and fumes leaked out. What if only the bombs had hit?",
  },
  {
    id: "scuttle",
    icon: "sinks",
    label: (real) => (real ? "Sunk that evening" : "Not sunk that evening"),
    aria: (real) =>
      real
        ? "The destroyer Phelps sinks her that evening, as on the real day: tap so it doesn't"
        : "Not sunk that evening: tap so the destroyer Phelps sinks her, as on the real day",
    help: "That evening the destroyer Phelps sank her with torpedoes, so she wouldn't be left burning. What if it hadn't?",
  },
];

/** An airstrike What-if's choice in a few words: "Fuel lines emptied". */
export function strikeChoiceText(
  fuelPurged: boolean,
  aerialTorpedoes: boolean,
  scuttle: boolean
): string {
  const changed = [
    ...(fuelPurged ? ["Fuel lines emptied"] : []),
    ...(aerialTorpedoes ? [] : ["only the bombs"]),
    ...(scuttle ? [] : ["not sunk that evening"]),
  ];
  if (changed.length === 0) return "The real day";
  const text = changed.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A fire What-if's choice in a few words: "The real amount · sea cocks open". */
export function fireChoiceText(
  water: WhatIfFireWater,
  seaCocks: boolean
): string {
  const w = FIRE_WATER_CHOICES.find((c) => c.id === water)?.label ?? "";
  return seaCocks ? `${w} · sea cocks open` : w;
}

/** Two lists of spot ids name the same spots, whatever order they were tapped. */
export function sameIds(a: readonly string[], b: readonly string[]): boolean {
  const set = new Set(a);
  return set.size === new Set(b).size && b.every((id) => set.has(id));
}
