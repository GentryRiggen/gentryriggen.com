"use client";

import { useId, useMemo, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import {
  WHAT_IF_STORMS,
  type ShipWhatIf,
  type WhatIfFireWater,
  type WhatIfStorm,
  type WhatIfWave,
} from "@/lib/shipwreck/save";
import {
  RAM_TARGET_MAX_KN,
  type RamSea,
  type RamSpeed,
  clampRamAngle,
  defaultRamCompartmentId,
  isRamSea,
} from "@/lib/shipwreck/ram/ramSpec";
import { getShip } from "@/lib/shipwreck/ships";
import { fullNameOf, shortNameOf } from "@/lib/shipwreck/ships/names";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import {
  type Opening,
  type ShipId,
  type ShipSpec,
  isDeckOpening,
} from "@/lib/shipwreck/ships/types";
import {
  FINISHER_SPOT,
  whatIfOpenings,
  whatIfRealIds,
  whatIfSpots,
} from "@/lib/shipwreck/sim/run";
import {
  isRiverCrash,
  isShipRammerStory,
  rammerName,
  storyOf,
} from "@/lib/shipwreck/story";
import {
  FINISHER_LABEL,
  FIRE_WATER_CHOICES,
  MINE_TOGGLES,
  SEA_COCKS_TOGGLE,
  seaCocksToggleFor,
  FIRE_NEVER_STARTS_TOGGLE,
  ICE_LETS_GO_TOGGLE,
  GUST_TOGGLES,
  LEAK_CHOICES,
  yachtLeakSpots,
  gustChoiceText,
  SANDBAR_TOGGLES,
  sandbarChoiceText,
  SNAG_TOGGLES,
  MELT_TOGGLES,
  meltChoiceText,
  snagChoiceText,
  gustTogglesFor,
  STRIKE_TOGGLES,
  strikeChoiceText,
  CAR_FIRE_TOGGLES,
  carFireChoiceText,
  STORM_LABEL,
  TO_SEA_TOGGLE,
  isWaveOnly,
  waveChoicesFor,
  bowStaysOpenings,
  collisionToggles,
  type CollisionToggle,
  finisherClock,
  fireChoiceText,
  leaksChoiceText,
  type MineToggle,
  spotAria,
  spotLabel,
  stormChoiceText,
  stormSpotGroups,
  waveChoiceText,
} from "@/lib/shipwreck/whatIf";
import HullDiagram from "./HullDiagram";
import Icon, { type IconName } from "./Icon";
import { snapAimAngle } from "@/lib/shipwreck/ram/aimGeometry";
import RamAim from "./RamAim";
import RamSeaButtons from "./RamSeaButtons";
import RamSpeedButtons from "./RamSpeedButtons";
import { FOCUS, PANEL, PRIMARY, ROUND, SECONDARY } from "./styles";

/**
 * The What if? ids that give a ship's real damage (`whatIfRealIds`): for
 * an iceberg ship the compartments it opened, for a torpedo ship the one
 * spot where the real hit lands, for a storm ship every hatch, her vents
 * and her graze on the shoal.
 */
export function realWhatIfIds(spec: ShipSpec): string[] {
  return whatIfRealIds(spec);
}

/** The compartments the iceberg opened on the real night. */
export const REAL_NIGHT_IDS: readonly string[] = realWhatIfIds(titanic);

export interface WhatIfChoice {
  ids: string[];
  /** Torpedo and mine ships only. */
  portholesOpen?: boolean;
  /** Storm ships only. */
  storm?: WhatIfStorm;
  /** Mine ships and the Storstad crash only: every watertight door shut. */
  doorsClosed?: boolean;
  /** Mine ships only: engines stopped at once, no run for the shore. */
  enginesStopped?: boolean;
  /** Rocks ships only: the wind blows her out to sea. */
  toSea?: boolean;
  /** Wave ships only: the wave as it was, a smaller one or one from ahead. */
  wave?: WhatIfWave;
  /** Fire ships only: how much water the firefighters pour. */
  fireWater?: WhatIfFireWater;
  /** Fire ships only: her sea cocks opened (from 4 PM). */
  seaCocks?: boolean;
  /** The Storstad crash only: the rammer keeps her bow in the hole
   *  ("Storstad backs out" off). */
  bowStays?: boolean;
  /** The river crash only (the American Heritage's afternoon, R9): the
   *  rammer's steering works and she steams past ("Steering works"). */
  steeringWorks?: boolean;
  /** The Carnival Triumph's days only (her R11): the fuel pipe never
   *  leaks, so the fire never starts ("The fire never starts"). */
  fireNeverStarts?: boolean;
  /** The Endurance's month in the ice only (her R8): a lead opens and she
   *  steams out into open water ("The ice lets go"). */
  iceLetsGo?: boolean;
  /** The $1 Yacht's morning only (her R7): every leak plugged, so she stays
   *  dry and drives off ("Plug the leaks"). */
  leaksPlugged?: boolean;
  /** The Andrea Doria's night only (her R9): her deep tanks full of sea
   *  water ("Tanks full of sea water"). */
  tanksFull?: boolean;
  /** The Vasa's afternoon only: 150 more tonnes of stone low in her hold
   *  ("More ballast"). */
  ballast?: boolean;
  /** The Vasa's afternoon only: the gusts blow (default true; off is
   *  "No gusts", the light breeze alone). */
  gusts?: boolean;
  /** The Lexington's day only: her fuel lines emptied and filled with
   *  CO2 ("Fuel lines emptied"). */
  fuelPurged?: boolean;
  /** The Lexington's day only: the planes' torpedoes hit her (default
   *  true; off is "Only the bombs"). */
  aerialTorpedoes?: boolean;
  /** The Lexington's day only: her escort's torpedoes sink her that
   *  evening (default true; off is "Not sunk that evening"). */
  scuttle?: boolean;
  /** The Felicity Ace's story only: calm seas on her last morning under
   *  tow ("Calm seas on the tow"; her fire is `fireNeverStarts`). */
  calmTow?: boolean;
  /** The Queen Anne's Revenge's evening only: in at high tide, in slowly,
   *  or around the sandbar (each default false). */
  highTide?: boolean;
  slowIn?: boolean;
  steerClear?: boolean;
  /**
   * Ram mode only (R12; `ids` is then the one compartment her bow hits):
   * the side it hits (default starboard). Never saved.
   */
  ramSide?: "port" | "starboard";
  /** Ram mode only: the struck ship stopped (default steaming). */
  ramStopped?: boolean;
  /** Ram mode only (2.0 aim): degrees between the two courses (90 square
   *  on, under 90 from astern, over 90 from ahead). */
  ramAngleDeg?: number;
  /** Ram mode only (2.0 aim): the rammer's speed. */
  ramSpeed?: RamSpeed;
  /** Ram mode only (2.0): the sea, the Hawke crash's sunny afternoon or
   *  the Empress's foggy night. Missing: the Hawke's. */
  ramSea?: RamSea;
}

interface WhatIfEditorProps {
  spec: ShipSpec;
  /** The ship's last What if?, remembered in the save. */
  initial: ShipWhatIf;
  onBack: () => void;
  onGo: (choice: WhatIfChoice) => void;
  /**
   * Ram mode (R12): the ship that bumps into her in the Hawke crash. Then
   * one compartment her bow hits (a single choice), the side and whether
   * she is steaming or stopped; `initial` is not used (not saved).
   */
  rammer?: ShipId;
  /**
   * Ram mode 2.0: the aim to start from (the save's angle, speed and sea,
   * kept across ships), and optionally the room her bow hits (a test
   * hook's; missing or unknown: her middle room). Missing: square on, full
   * speed, the Hawke's sea.
   */
  ramAim?: {
    angleDeg: number;
    speed: RamSpeed;
    sea?: RamSea;
    hitCompartmentId?: string;
    /** The struck side to start from (missing: starboard). */
    side?: "port" | "starboard";
    /** Start with her stopped (missing: moving). */
    stopped?: boolean;
  };
  /**
   * A ship crash challenge (1.56, ram mode only): its words head the
   * screen with its three stars' goals (`best` of them already won), and
   * a locked sea leaves the other sea's button off.
   */
  challenge?: {
    title: string;
    lead: string;
    stars: readonly string[];
    best: number;
    sea?: RamSea;
  };
}

/** A ram What if's words (R12): her bow, one hit, both ships' fates. */
function ramWordsOf(spec: ShipSpec, rammer: ShipId, sea: RamSea) {
  const r = `the ${shortNameOf(getShip(rammer))}`;
  const when = sea === "empress" ? "night" : "afternoon";
  return {
    lead: `Aim ${r} at her side. Will they float?`,
    group: `Where ${r}'s bow hits`,
    diagram: `${spec.name} from above, bow to the right. Drag ${r} to choose where her bow hits.`,
    note: `Drag ${r} along her side. Turn the round handle to aim. Red: the hole.`,
    real: "",
    realAria: "",
    clear: "",
    icon: "collision" as const,
    go: `Go: start the ${when} with ${r} bumping into her here`,
  };
}

/** The ram What if's two toggles' choices (R12). */
const RAM_SIDES: readonly {
  id: "port" | "starboard";
  label: string;
  aria: string;
}[] = [
  { id: "port", label: "Left side", aria: "Her left (port) side" },
  { id: "starboard", label: "Right side", aria: "Her right (starboard) side" },
];

/** Small counts in words, for the real preset's spoken label. */
const COUNT_WORD = ["no", "one", "two", "three", "four", "five", "six"];

/** The words that differ by what sank her. */
function wordsOf(spec: ShipSpec) {
  switch (spec.cause) {
    case "storm":
      return {
        lead: "Tap what lets the lake in, and choose the storm. Will she make it?",
        group: "What lets the lake in",
        diagram: `${fullNameOf(spec)}'s side, bow to the right, and her deck from above. Tap a hatch cover, her broken vents or a shoal scrape to switch it on or off.`,
        note: "Stern ← · → Bow. Red: hatch covers that leak (the rest are sealed tight), her two broken vents and the split by her railing (one spot), and scrapes on Six Fathom Shoal. Experts still argue which of them sank her: switch each one off and see.",
        real: "Like the real storm",
        realAria:
          "Like the real storm: every hatch cover leaking, the broken vents and the shoal scrapes",
        clear: "Clear: no damage, every hatch sealed tight",
        icon: "storm" as const,
        go: "Go: start the storm with these choices",
      };
    case "mine":
      return {
        lead: "Tap where mines hit, and what was open. Will she float?",
        group: "Where mines hit",
        diagram: `${fullNameOf(spec)}'s side, bow to the right, and her plan from above. Tap where mines hit.`,
        note: "Stern ← · → Bow. Mines hit her starboard side (the bottom). White lines: watertight walls and her double skin.",
        real: "Like the real morning",
        realAria:
          "Like the real morning: the mine by holds 2 and 3, portholes open, a door stuck open, running for Kea",
        clear: "Clear: no mines",
        icon: "mine" as const,
        go: "Go: start the morning with these choices",
      };
    case "torpedo":
      if (spec.torpedo) {
        // A ship with her own torpedoes (the Carpathia): her side, her
        // morning, and the U-boat's return as its own toggle.
        const side = spec.torpedo.side;
        const plan = side === "port" ? "the top" : "the bottom";
        return {
          lead: `Tap where torpedoes hit her ${side} side. Will she float?`,
          group: "Where torpedoes hit",
          diagram: `${fullNameOf(spec)}'s side, bow to the right, and her plan from above. Tap where torpedoes hit her ${side} side.`,
          note: `Stern ← · → Bow. Torpedoes come from ${side} (${plan} of the plan). White lines: watertight walls and her side coal bunkers.`,
          real: "Like the real morning",
          realAria:
            "Like the real morning: torpedoes by the boiler room and into the engine room, and the U-boat comes back",
          clear: "Clear: no torpedoes, and the U-boat stays away",
          icon: "torpedo" as const,
          go: "Go: start the morning with these torpedoes",
        };
      }
      return {
        lead: "Tap where torpedoes hit. Will she float?",
        group: "Where torpedoes hit",
        diagram: `${fullNameOf(spec)}'s side, bow to the right, and her plan from above. Tap where torpedoes hit.`,
        note: "Stern ← · → Bow. Torpedoes come from starboard (the bottom of the plan). White lines: watertight walls and her side coal bunkers.",
        real: "Like the real afternoon",
        realAria:
          "Like the real afternoon: the torpedo beside the front boiler room, portholes open",
        clear: "Clear: no torpedoes",
        icon: "torpedo" as const,
        go: "Go: start the afternoon with these torpedoes",
      };
    case "wave":
      // The Queen Mary's giant wave (her R8, or a ship in it): nothing for
      // the wave to smash, only which wave comes.
      if (isWaveOnly(spec))
        return {
          lead: "Choose the wave. Will she roll back up?",
          group: "The wave",
          diagram: "",
          note: "",
          real: `Like the real ${storyOf(spec).period}`,
          realAria: `Like the real ${storyOf(spec).period}: the giant wave hits her right side`,
          clear: "",
          icon: "wave" as const,
          go: `Go: start the ${storyOf(spec).period} with this wave`,
        };
      return {
        lead: "Tap what the wave smashes, and choose the wave. Will she turn over?",
        group: "What the wave smashes",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Tap a spot to let the wave smash it, or tap it again to leave it whole.`,
        note: "Stern ← · → Bow. Red: the giant wave smashes her left (port) side there, and the sea can pour in.",
        real: "Like the real night",
        realAria:
          "Like the real night: the giant wave smashes all seven spots on her left side",
        clear: "Clear: the wave smashes nothing",
        icon: "wave" as const,
        go: "Go: start the night with these choices",
      };
    case "rocks":
      return {
        lead: "Tap where the rock tears her left side, and choose the wind. Will she float?",
        group: "Where the rock tears her left side",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Tap a room to let the rock tear it open, or tap it again to leave it whole.`,
        note: "Stern ← · → Bow. Red: the rock tears her left (port) side there. White lines: watertight walls.",
        real: "Like the real night",
        realAria:
          "Like the real night: five rooms torn open on her left side, the wind blowing her back to the island",
        clear: "Clear: no tear, she sails safely past",
        icon: "rocks" as const,
        go: "Go: start the night with these tears",
      };
    case "fire":
      // The fire in Hong Kong harbour (the Queen Elizabeth's, or a ship in
      // it): the Normandie's choices, the sea in place of the river.
      if ((spec.story ?? spec.id) === "elizabeth")
        return {
          lead: "Choose how much water the fireboats spray, and her sea cocks. Will she roll over?",
          group: "The water and her sea cocks",
          diagram: `${fullNameOf(spec)}'s side, bow to the right. Red: the doors and windows low on her side where the sea can come in, and her sea cocks when they are open.`,
          note: "Stern ← · → Bow. The fireboats spray water on her top decks. Red: where the sea can come in low down. White lines: watertight walls.",
          real: "Like the real day",
          realAria:
            "Like the real day: the real amount of water, her sea cocks shut",
          clear: "",
          icon: "fire" as const,
          go: "Go: start the fires with these choices",
        };
      // The fire at Pier 88 (her own story or a ship in it): no spots to
      // tap, only the water poured on her and her sea cocks (spec R17).
      return {
        lead: "Choose how much water the firefighters pour, and her sea cocks. Will she roll over?",
        group: "The water and her sea cocks",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Red: the doors and windows low on her side where the river can come in, and her sea cocks when they are open.`,
        note: "Stern ← · → Bow. The firefighters pour water on her top decks. Red: where the river can come in low down. White lines: watertight walls.",
        real: "Like the real night",
        realAria:
          "Like the real night: the real amount of water, her sea cocks shut",
        clear: "",
        icon: "fire" as const,
        go: "Go: start the fire with these choices",
      };
    case "adrift":
      // Adrift (the Carnival Triumph's story, or a ship in it): nothing
      // opens her hull, so no spots to tap (her fire's toggle, R11, is
      // the What if's own).
      return {
        lead: "Nothing opened her hull: the fire was inside her engine room. What if it never started?",
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Nothing opens her hull in this story.`,
        note: "Stern ← · → Bow. White lines: watertight walls.",
        real: "Like the real days",
        realAria:
          "Like the real days: the fire, no power, the tugs and the tow home",
        clear: "",
        icon: "fire" as const,
        go: "Go: start the days with these choices",
      };
    case "crushed":
      // The ice (the Endurance's month in the pack, or a ship in it): the
      // squeeze opens her seams where it did; no spots to tap (her What
      // if, "The ice lets go", R8, is the toggle).
      return {
        lead: "The ice squeezed her until her planks opened. What if it had let her go?",
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Red: where the ice's squeeze opens her seams.`,
        note: "Stern ← · → Bow. Red: seams opened by the ice. White lines: the walls between her spaces.",
        real: "Like the real days",
        realAria:
          "Like the real days: the ice squeezes her, opens her seams, holds her and lets her go",
        clear: "",
        icon: "crushed" as const,
        go: "Go: start the days with these choices",
      };
    case "gust":
      // The wind (the Vasa's afternoon, or a ship in it): nothing opens
      // her hull; her What if is three switches (gunports, ballast, gusts).
      return {
        lead:
          spec.id === "vasa"
            ? "Two gusts of wind leaned her over until the sea came in through her open gunports. What would have saved her?"
            : `Two gusts of wind sank the Vasa here. What if the ${spec.name} met them?`,
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Nothing opens her hull in this story: the sea comes in through her gunports if she leans far enough.`,
        note: "Stern ← · → Bow.",
        real: "Like the real afternoon",
        realAria:
          "Like the real afternoon: gunports open, the real ballast, and the gusts blow",
        clear: "",
        icon: "wind" as const,
        go: "Go: start the afternoon with these choices",
      };
    case "melt":
      // The hot day (the Ice Cream Ship's, or a ship in it): three
      // switches (the sun, the umbrella, the chocolate).
      return {
        lead:
          spec.id === "icecream"
            ? "The hot sun melted her into soup. What would have saved her?"
            : `It was so hot that the Ice Cream Ship melted here. What if the ${spec.name} came along instead?`,
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. When she melts, soggy holes open all along her.`,
        note: "Stern ← · → Bow.",
        real: "Like the hot day",
        realAria:
          "Like the hot day: blazing sun, no umbrella, and no chocolate",
        clear: "",
        icon: "icecream" as const,
        go: "Go: start the hot day with these choices",
      };
    case "snag":
      // The snag (the Arabia's evening, or a ship in it): three switches
      // (her speed, her way, walls across her hold).
      return {
        lead:
          spec.id === "arabia"
            ? "A whole tree was hiding under the river, and she ran onto it. What would have saved her?"
            : `The steamboat Arabia ran onto a hidden tree here. What if the ${spec.name} came along instead?`,
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. The tree breaks through the front of her if she hits it hard enough.`,
        note: "Stern ← · → Bow.",
        real: "Like the real evening",
        realAria:
          "Like the real evening: full speed, straight onto the tree, no walls inside",
        clear: "",
        icon: "snag" as const,
        go: "Go: start the evening with these choices",
      };
    case "sandbar":
      // The sandbar (the Queen Anne's Revenge's evening, or a ship in it):
      // three switches (the tide, her speed, her course).
      return {
        lead:
          spec.id === "revenge"
            ? "She sailed onto a hidden bank of sand at low water. What would have saved her?"
            : `The Queen Anne's Revenge sailed onto a hidden sandbar here. What if the ${spec.name} came in instead?`,
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. The sand under her opens her planks if she hits it hard enough.`,
        note: "Stern ← · → Bow.",
        real: "Like the real evening",
        realAria:
          "Like the real evening: low water, sailing fast, straight onto the sandbar",
        clear: "",
        icon: "sandbar" as const,
        go: "Go: start the evening with these choices",
      };
    case "airstrike":
      // The airstrike (the Lexington's day, or a ship in it; her R8):
      // nothing to tap on her hull; her What if is three switches (her
      // fuel lines, the planes' torpedoes, her escort's torpedoes).
      return {
        lead:
          spec.id === "lexington"
            ? "Torpedoes and bombs from planes hit her; then fumes from her fuel blew up inside her. What would have saved her?"
            : `Planes hit the Lexington here. What if the ${spec.name} met them?`,
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. The planes' torpedoes strike her left side.`,
        note: "Stern ← · → Bow.",
        real: "Like the real day",
        realAria:
          "Like the real day: her fuel lines full, the torpedoes hit, and she is sunk that evening",
        clear: "",
        icon: "plane" as const,
        go: "Go: start the day with these choices",
      };
    case "carfire":
      // The car fire (the Felicity Ace's story, or a ship in it; her R10):
      // nothing to tap on her hull; her What if is two switches (the fire,
      // and the seas on her last morning under tow).
      return {
        lead:
          spec.id === "felicity"
            ? "A fire started in her car decks, and she burned, drifted and sank under tow. What could have gone differently?"
            : `A fire started in the Felicity Ace's car decks here. What if it was the ${spec.name}?`,
        group: "Her hull",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Red: where her fire-weakened side let the rough seas in.`,
        note: "Stern ← · → Bow. White lines: watertight walls.",
        real: "Like the real days",
        realAria:
          "Like the real days: the fire starts, and rough seas on her last morning under tow",
        clear: "",
        icon: "fire" as const,
        go: "Go: start the days with these choices",
      };
    case "leaky":
      // The $1 Yacht's leaks (or a ship's in her lake; her R7): plugged,
      // or where they are.
      return {
        lead: `Where is the ${spec.name} leaking? Tap to choose, or plug every leak.`,
        group: "Where she leaks",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Tap a room to make it leak, or tap it again to keep it dry.`,
        note: "Stern ← · → Bow. Red: leaks. White lines: the walls between her rooms.",
        real: "Like the real morning",
        realAria: yachtLeakSpots(spec)
          ? "Like the real morning: leaking at the back"
          : "Leaking all over, as a worn-out ship does",
        clear: "Clear: no leaks",
        icon: "leaky" as const,
        go: "Go: start the morning with these leaks",
      };
    case "bomb":
      // The air raid (the Arizona's morning, or a ship in it): where the
      // big bomb lands, or nowhere (spec R12). The near misses always
      // happen.
      return {
        lead: "Tap where the big bomb lands, or clear it so it misses. Will she float?",
        group: "Where the big bomb lands",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Tap a room to drop the big bomb there, or tap it again to take it away.`,
        note: "Stern ← · → Bow. Red: where the big bomb lands. A bomb on a magazine (where the gunpowder for her big guns was kept) sets it off. White lines: watertight walls.",
        real: "Like the real morning",
        realAria:
          "Like the real morning: the big bomb lands by turret 2 and sets off the magazine",
        clear: "Clear: the big bomb misses",
        icon: "plane" as const,
        go: "Go: start the morning with these choices",
      };
    case "collision": {
      // What struck her (HMS Hawke in the Olympic's afternoon, the
      // Storstad in the Empress's night, or a ship in either): her
      // struck side, and her real story's rooms counted for her.
      const by = rammerName(spec);
      const period = storyOf(spec).period;
      const side =
        spec.rammer?.side === "port" ? "left (port)" : "right (starboard)";
      const storstad = isShipRammerStory(spec);
      const real = whatIfRealIds(spec);
      // The Storstad's gash: the rooms it opened, a side bunker counted
      // with the room it runs beside.
      const spots = whatIfSpots(spec);
      const n = storstad
        ? spec.compartments.filter(
            (c) =>
              (!c.span || c.span.side === "centre") &&
              strikeGroupOf(spec, c.id, spots, real).some((x) =>
                real.includes(x)
              )
          ).length
        : real.length;
      const rooms = `${COUNT_WORD[n] ?? n} ${n === 1 ? "compartment" : "compartments"}`;
      // "portholes open, doors open, Storstad backs out" (a ship's name
      // keeps its capital).
      const toggles = collisionToggles(spec)
        .map((t) =>
          t.id === "backs-out" ? t.label(true) : t.label(true).toLowerCase()
        )
        .join(", ");
      return {
        lead: `Tap where ${by}'s bow hits. Will she float?`,
        group: `Where ${by}'s bow hits`,
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Tap a compartment to let ${by}'s bow open it, or tap it again to leave it whole.`,
        note: `Stern ← · → Bow. Red: ${by}'s bow opens her ${side} side there. White lines: watertight walls.`,
        real: `Like the real ${period}`,
        realAria: storstad
          ? `Like the real ${period}: ${rooms} open${toggles ? `, ${toggles}` : ""}`
          : `Like the real ${period}: ${rooms} open at her back end`,
        clear: "Clear: no holes",
        icon: "collision" as const,
        go: `Go: start the ${period} with these holes`,
      };
    }
    default:
      return {
        lead: "Tap the hull to make holes. Will she float?",
        group: "Compartments",
        diagram: `${fullNameOf(spec)}'s side, bow to the right. Tap a compartment to open or close it.`,
        note: "Stern ← · → Bow. The white lines are the watertight walls.",
        real: "Like the real night",
        realAria: "Like the real night: six compartments open",
        clear: "Clear: no holes",
        icon: "iceberg" as const,
        go: "Go: start the night with these holes",
      };
  }
}

/**
 * The side bunkers on the struck side beside room `id` that are What-if
 * spots (the Storstad's bow broke through the Empress's starboard bunkers
 * into her boiler rooms): none for a bunker itself or a room without one.
 */
function strikeWingsOf(
  spec: ShipSpec,
  id: string,
  spots: readonly string[]
): string[] {
  const room = spec.compartments.find((c) => c.id === id);
  if (!room || (room.span && room.span.side !== "centre")) return [];
  const side = spec.rammer?.side ?? "starboard";
  return spec.compartments
    .filter(
      (c) =>
        c.span?.side === side &&
        spots.includes(c.id) &&
        c.fromX < room.toX - 0.01 &&
        c.toX > room.fromX + 0.01
    )
    .map((c) => c.id);
}

/**
 * What a room's chip opens in a crash: the room and the side bunkers on
 * the struck side beside it, as on the Empress's night; or only those
 * bunkers when the real night broke them and left the room itself whole
 * (the Andrea Doria's right fuel tanks, the passage between them dry).
 */
function strikeGroupOf(
  spec: ShipSpec,
  id: string,
  spots: readonly string[],
  real: readonly string[]
): string[] {
  const wings = strikeWingsOf(spec, id, spots);
  return !real.includes(id) && wings.some((w) => real.includes(w))
    ? wings
    : [id, ...wings];
}

/** One, two or three drops: how much water a fire's choice pours. */
function WaterDrops({ n }: { n: 1 | 2 | 3 }) {
  const xs = n === 1 ? [12] : n === 2 ? [8, 16] : [5, 12, 19];
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-7 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={xs
          .map((x) => `M${x} 6c2 3 3 5 3 7a3 3 0 0 1-6 0c0-2 1-4 3-7z`)
          .join("")}
      />
    </svg>
  );
}

/** The picture on each of a wave ship's spot buttons. */
const WAVE_SPOT_ICON: Record<string, IconName> = {
  stern: "door",
  "aft-win": "windows",
  "mid-win": "windows",
  vents: "vents",
  ballroom: "dome",
  "fwd-win": "windows",
  lobby: "double-door",
};

/**
 * Tap any number of spots, then Go. The same picker for every ship: an
 * iceberg ship's compartments, a torpedo ship's hits along her starboard
 * side (with her portholes open or shut), a storm ship's hatch covers,
 * broken vents and shoal scrapes (with the storm as it was, calmer or
 * worse).
 */
export default function WhatIfEditor({
  spec,
  initial,
  onBack,
  onGo,
  rammer,
  ramAim,
  challenge,
}: WhatIfEditorProps) {
  // Ram mode (R12): another ship bumps into her in the Hawke crash.
  const ram = rammer !== undefined && spec.cause === "collision";
  const torpedo = spec.cause === "torpedo";
  const mine = spec.cause === "mine";
  // Hits along her starboard side, with a plan from above.
  const side = torpedo || mine;
  const storm = spec.cause === "storm";
  const rocks = spec.cause === "rocks";
  // A fire (the Normandie's, or a ship in it): the water and the sea cocks.
  const fire = spec.cause === "fire";
  // Adrift (the Carnival Triumph's story): nothing opens her hull either,
  // so, as a fire's, no spots to tap.
  const adrift = spec.cause === "adrift";
  // The ice (the Endurance's story): the squeeze opens her own seams, so
  // no spots to tap either; her toggle is "The ice lets go" (R8).
  const crushed = spec.cause === "crushed";
  // The wind (the Vasa's story): no spots either; her switches are her
  // gunports, her ballast and the gusts.
  const gust = spec.cause === "gust";
  // The sandbar (the Queen Anne's Revenge's story): no spots either; her
  // switches are the tide, her speed and her course.
  const bar = spec.cause === "sandbar";
  // The snag (the Arabia's story): the same, with her walls for the tide.
  const snag = spec.cause === "snag";
  // The hot day (the Ice Cream Ship's story): the snag's three switches
  // with other words (`melt.ts`).
  const melt = spec.cause === "melt";
  // The airstrike (the Lexington's story): no spots either; her switches
  // are her fuel lines, the torpedoes and her escort's torpedoes.
  const strike = spec.cause === "airstrike";
  // The car fire (the Felicity Ace's story): no spots either; her switches
  // are the fire and the seas on the tow.
  const carFire = spec.cause === "carfire";
  // Leaks (the $1 Yacht's story): her rooms are spots as any ship's, and
  // one switch plugs every leak (R7).
  const leaky = spec.cause === "leaky";
  // A wave ship: seven spots the wave smashes, and how big a wave; the
  // Queen Mary's wave has no spots (her R8): the wave chooser alone.
  const wavy = spec.cause === "wave";
  const waveOnly = isWaveOnly(spec);
  const waves = waveChoicesFor(spec);
  const noSpots =
    fire ||
    adrift ||
    crushed ||
    gust ||
    bar ||
    snag ||
    melt ||
    strike ||
    carFire ||
    waveOnly;
  // An air raid (the Arizona's): where the big bomb lands, or a miss.
  const bomb = spec.cause === "bomb";
  // Portholes to open or shut: only a torpedo ship that has them (the
  // Lusitania; a mine ship's are among her toggles).
  const hasPortholes = torpedo && (spec.portholes?.length ?? 0) > 0;
  const helpId = useId();
  // Ram mode's sea (2.0): starts from the save's.
  const [ramSea, setRamSea] = useState<RamSea>(
    () => challenge?.sea ?? (isRamSea(ramAim?.sea) ? ramAim.sea : "olympic")
  );
  const words = ram ? ramWordsOf(spec, rammer, ramSea) : wordsOf(spec);
  const spots = useMemo(() => whatIfSpots(spec), [spec]);
  const real = useMemo(() => realWhatIfIds(spec), [spec]);
  const [ids, setIds] = useState<string[]>(() => {
    const known = initial.ids.filter((id) => spots.includes(id));
    // A storm ship's saved What if may be no damage at all, and so may a
    // wave ship's (the wave is always saved with it).
    const saved =
      known.length > 0 ||
      (storm && initial.storm !== undefined) ||
      (wavy && initial.wave !== undefined);
    return saved ? known : real;
  });
  const [portholesOpen, setPortholesOpen] = useState(
    initial.portholesOpen ?? true
  );
  const [sea, setSea] = useState<WhatIfStorm>(initial.storm ?? "real");
  const [wave, setWave] = useState<WhatIfWave>(initial.wave ?? "real");
  const [water, setWater] = useState<WhatIfFireWater>(
    initial.fireWater ?? "real"
  );
  const [seaCocks, setSeaCocks] = useState(initial.seaCocks === true);
  // A mine ship's toggles, on for the real morning (R14).
  const [doorsStuck, setDoorsStuck] = useState(initial.doorsClosed !== true);
  const [runForKea, setRunForKea] = useState(initial.enginesStopped !== true);
  // A rocks ship's one toggle: the wind blows her out to sea (off: the
  // real night's wind, back to the island).
  const [toSea, setToSea] = useState(initial.toSea === true);
  // The Storstad crash's toggles (spec R10 of the Empress): her portholes
  // and doors (the mine ship's state) and the rammer backing out, each on
  // for the real night.
  const storstad =
    !ram && spec.cause === "collision" && isShipRammerStory(spec);
  const crashToggles = useMemo(
    () => (storstad ? collisionToggles(spec) : []),
    [storstad, spec]
  );
  const [backsOut, setBacksOut] = useState(initial.bowStays !== true);
  // The river crash (R9 of the Heritage): the rammer's steering breaks, as
  // on the real afternoon; off, she steams past and nothing touches her.
  const river = storstad && crashToggles.some((t) => t.id === "steering");
  const [steering, setSteering] = useState(initial.steeringWorks !== true);
  const steersPast = river && !steering;
  // The Andrea Doria's tanks (her R9): empty, as on the real night.
  const hasTanks = storstad && crashToggles.some((t) => t.id === "tanks");
  const [tanksEmpty, setTanksEmpty] = useState(initial.tanksFull !== true);
  // Adrift (the Carnival Triumph's days, her R11): the fire starts, as on
  // the real days; off, it never starts and she sails home on time.
  const [fireStarts, setFireStarts] = useState(
    initial.fireNeverStarts !== true
  );
  // The ice (the Endurance's month, her R8): it holds her, as in the real
  // month; off, it lets go and she steams out into open water.
  const [iceHolds, setIceHolds] = useState(initial.iceLetsGo !== true);
  // The leaks (the $1 Yacht's morning, her R7): she leaks, as on the real
  // morning; off, every leak is plugged.
  const [leaks, setLeaks] = useState(initial.leaksPlugged !== true);
  const isPlugged = leaky && !leaks;
  // The wind (the Vasa's afternoon): each switch on as on the real one.
  // Her gunports are the run's `portholesOpen`.
  const [realBallast, setRealBallast] = useState(initial.ballast !== true);
  const [gustsBlow, setGustsBlow] = useState(initial.gusts !== false);
  const gustOn: Record<(typeof GUST_TOGGLES)[number]["id"], boolean> = {
    gunports: portholesOpen,
    ballast: realBallast,
    gusts: gustsBlow,
  };
  const gustFlip: Record<(typeof GUST_TOGGLES)[number]["id"], () => void> = {
    gunports: () => setPortholesOpen((v) => !v),
    ballast: () => setRealBallast((v) => !v),
    gusts: () => setGustsBlow((v) => !v),
  };
  // The sandbar (the Queen Anne's Revenge's evening): each switch on as on
  // the real one.
  const [lowWater, setLowWater] = useState(initial.highTide !== true);
  const [fastIn, setFastIn] = useState(initial.slowIn !== true);
  const [ontoBar, setOntoBar] = useState(initial.steerClear !== true);
  const barOn: Record<(typeof SANDBAR_TOGGLES)[number]["id"], boolean> = {
    tide: lowWater,
    speed: fastIn,
    course: ontoBar,
  };
  const barFlip: Record<(typeof SANDBAR_TOGGLES)[number]["id"], () => void> = {
    tide: () => setLowWater((v) => !v),
    speed: () => setFastIn((v) => !v),
    course: () => setOntoBar((v) => !v),
  };
  // The snag (the Arabia's evening): her speed and her way are the
  // sandbar's switches, her walls the doors'.
  const snagOn: Record<(typeof SNAG_TOGGLES)[number]["id"], boolean> = {
    speed: fastIn,
    course: ontoBar,
    walls: doorsStuck,
  };
  const snagFlip: Record<(typeof SNAG_TOGGLES)[number]["id"], () => void> = {
    speed: () => setFastIn((v) => !v),
    course: () => setOntoBar((v) => !v),
    walls: () => setDoorsStuck((v) => !v),
  };
  // The airstrike (the Lexington's day): each switch on as on the real one.
  const [fuelFull, setFuelFull] = useState(initial.fuelPurged !== true);
  const [torpedoesHit, setTorpedoesHit] = useState(
    initial.aerialTorpedoes !== false
  );
  const [scuttled, setScuttled] = useState(initial.scuttle !== false);
  const strikeOn: Record<(typeof STRIKE_TOGGLES)[number]["id"], boolean> = {
    fuel: fuelFull,
    torpedoes: torpedoesHit,
    scuttle: scuttled,
  };
  const strikeFlip: Record<(typeof STRIKE_TOGGLES)[number]["id"], () => void> =
    {
      fuel: () => setFuelFull((v) => !v),
      torpedoes: () => setTorpedoesHit((v) => !v),
      scuttle: () => setScuttled((v) => !v),
    };
  // The car fire (the Felicity Ace's story): each switch on as in the real
  // one (her fire's is `fireStarts`); with no fire there is no tow.
  const [roughTow, setRoughTow] = useState(initial.calmTow !== true);
  const carFireOn: Record<(typeof CAR_FIRE_TOGGLES)[number]["id"], boolean> = {
    fire: fireStarts,
    seas: fireStarts && roughTow,
  };
  const carFireFlip: Record<
    (typeof CAR_FIRE_TOGGLES)[number]["id"],
    () => void
  > = {
    fire: () => setFireStarts((v) => !v),
    seas: () => setRoughTow((v) => !v),
  };
  // Ram mode's choices: where her bow hits, the side, steaming or stopped.
  // Its aim (2.0): the angle and speed start from the save's.
  const [hitId, setHitId] = useState(() => {
    const asked = ramAim?.hitCompartmentId;
    return asked &&
      spec.compartments.some(
        (c) => c.id === asked && (!c.span || c.span.side === "centre")
      )
      ? asked
      : defaultRamCompartmentId(spec);
  });
  const [ramSide, setRamSide] = useState<"port" | "starboard">(
    () => ramAim?.side ?? "starboard"
  );
  const [ramStopped, setRamStopped] = useState(() => ramAim?.stopped === true);
  // Snapped as the picture snaps it, so the picture, its preview and the
  // run agree (a saved or hooked 37° is 35° everywhere).
  const [ramAngle, setRamAngle] = useState(() =>
    snapAimAngle(clampRamAngle(ramAim?.angleDeg))
  );
  const [ramSpeed, setRamSpeed] = useState<RamSpeed>(
    () => ramAim?.speed ?? "full"
  );
  const toggleOn: Record<MineToggle["id"] | CollisionToggle["id"], boolean> = {
    portholes: portholesOpen,
    doors: doorsStuck,
    engines: runForKea,
    "backs-out": backsOut,
    steering,
    tanks: tanksEmpty,
  };
  const flip: Record<MineToggle["id"] | CollisionToggle["id"], () => void> = {
    portholes: () => setPortholesOpen((v) => !v),
    doors: () => setDoorsStuck((v) => !v),
    engines: () => setRunForKea((v) => !v),
    "backs-out": () => setBacksOut((v) => !v),
    steering: () => setSteering((v) => !v),
    tanks: () => setTanksEmpty((v) => !v),
  };
  // Plugged, no room leaks, whatever was chosen before.
  const selected = useMemo(
    () => new Set(ram ? [hitId] : isPlugged ? [] : ids),
    [ram, hitId, isPlugged, ids]
  );
  // The U-boat's return (`FINISHER_SPOT`): its own big toggle, not a chip.
  const hasFinisher = spots.includes(FINISHER_SPOT);
  const finisherOn = selected.has(FINISHER_SPOT);
  const hitIds = ids.filter((id) => id !== FINISHER_SPOT);
  // Ram mode draws its hole in the aim picture (`RamAim`), not here.
  const openings = useMemo(
    () =>
      ram
        ? []
        : fire && seaCocks
          ? [...whatIfOpenings(spec, ids), ...(spec.seaCocks ?? [])]
          : steersPast || isPlugged
            ? []
            : storstad && !backsOut
              ? bowStaysOpenings(whatIfOpenings(spec, ids))
              : whatIfOpenings(spec, ids),
    [ram, spec, ids, fire, seaCocks, storstad, backsOut, steersPast, isPlugged]
  );
  const toggle = (id: string) => {
    if (!spots.includes(id)) return;
    // Steering works: nothing hits her, so there is nothing to choose.
    if (steersPast) return;
    // Every leak is plugged: tapping a room springs one there.
    if (isPlugged) {
      setLeaks(true);
      setIds([id]);
      return;
    }
    // The Storstad crash: a room's chip opens the side bunker her bow
    // breaks through on the way in, as on the real night.
    const group = storstad ? strikeGroupOf(spec, id, spots, real) : [id];
    setIds((cur) =>
      group.some((x) => cur.includes(x))
        ? cur.filter((x) => !group.includes(x))
        : [...cur, ...group.filter((x) => !cur.includes(x))]
    );
  };
  // Bow first: the order a player reads the ship from the hit side.
  // A rocks ship's nine named spaces get chips (her stores and workrooms
  // along the middle are tapped on the hull, so Go stays on a short screen).
  const chips = storstad
    ? spec.compartments
        .filter((c) => (!c.span || c.span.side === "centre") && !c.noChip)
        .map((c) => c.id)
        .reverse()
    : storm
      ? spots
      : wavy
        ? spots
        : [...spots]
            .reverse()
            .filter(
              (id) =>
                id !== FINISHER_SPOT &&
                !spec.compartments.find((c) => c.id === id)?.noChip
            );
  const groups = storm ? stormSpotGroups(spec) : null;
  const isReal =
    ids.length === real.length &&
    ids.every((id) => real.includes(id)) &&
    (!(hasPortholes || mine) || portholesOpen) &&
    (!mine || (doorsStuck && runForKea)) &&
    (!rocks || !toSea) &&
    (!storm || sea === "real") &&
    (!wavy || wave === "real") &&
    (!fire || (water === "real" && !seaCocks)) &&
    (!adrift || fireStarts) &&
    (!crushed || iceHolds) &&
    !isPlugged &&
    (!gust || (portholesOpen && realBallast && gustsBlow)) &&
    (!bar || (lowWater && fastIn && ontoBar)) &&
    (!(snag || melt) || (fastIn && ontoBar && doorsStuck)) &&
    (!strike || (fuelFull && torpedoesHit && scuttled)) &&
    (!carFire || (fireStarts && roughTow)) &&
    (!storstad ||
      (portholesOpen && doorsStuck && backsOut && steering && tanksEmpty));
  // No damage at all is a storm ship's question too (every cover tight),
  // a rocks ship's (no tear, and she sails safely past) and an air raid's
  // (the big bomb misses, spec R12).
  const canGo =
    ram ||
    storm ||
    rocks ||
    wavy ||
    noSpots ||
    bomb ||
    steersPast ||
    leaky ||
    ids.length > 0;

  const yachtSpots = leaky ? yachtLeakSpots(spec) : null;
  // A crash's chip is hit when anything it opens is open.
  const chipOn = (id: string) =>
    storstad
      ? strikeGroupOf(spec, id, spots, real).some((x) => ids.includes(x))
      : selected.has(id);
  const chip = (id: string, short?: string) => {
    const on = chipOn(id);
    return (
      <button
        key={id}
        type="button"
        role="checkbox"
        aria-checked={on}
        aria-label={spotAria(spec, id, on)}
        data-testid={`shipwreck-chip-${id}`}
        disabled={steersPast || isPlugged}
        onClick={() => toggle(id)}
        className={`min-h-11 touch-manipulation rounded-full border px-3 text-sm font-semibold disabled:opacity-40 ${
          short ? "min-w-11 px-2" : ""
        } ${
          on
            ? "border-red-300 bg-red-500/80 text-white"
            : "border-white/15 bg-slate-900/80 text-slate-200"
        } ${FOCUS}`}
      >
        {short ?? spotLabel(spec, id)}
      </button>
    );
  };

  let count: string;
  if (ram) count = `Hits: ${spotLabel(spec, hitId)}`;
  else if (storm) count = stormChoiceText(spec, ids);
  else if (waveOnly)
    count = waves.find((w) => w.id === wave)?.label ?? "Real wave";
  else if (wavy) count = waveChoiceText(ids);
  else if (fire) count = fireChoiceText(water, seaCocks);
  else if (adrift)
    count = fireStarts ? "The real days" : "No fire: home on time";
  else if (crushed)
    count = iceHolds ? "The real days in the ice" : "The ice lets go";
  else if (gust) count = gustChoiceText(portholesOpen, !realBallast, gustsBlow);
  else if (bar) count = sandbarChoiceText(!lowWater, !fastIn, !ontoBar);
  else if (snag) count = snagChoiceText(!fastIn, !ontoBar, !doorsStuck);
  else if (melt) count = meltChoiceText(!fastIn, !ontoBar, !doorsStuck);
  else if (strike) count = strikeChoiceText(!fuelFull, torpedoesHit, scuttled);
  else if (carFire) count = carFireChoiceText(!fireStarts, !roughTow);
  else if (leaky) count = leaksChoiceText(spec, ids, isPlugged);
  else if (torpedo) {
    count =
      hitIds.length === 0
        ? finisherOn
          ? `Only the ${finisherClock(spec)} torpedo`
          : "Choose where they hit"
        : hitIds.length === 1
          ? `Hits: ${spotLabel(spec, hitIds[0])}`
          : `${hitIds.length} torpedoes`;
    if (finisherOn && hitIds.length > 0)
      count += ` · then ${finisherClock(spec)}`;
  } else if (mine)
    count =
      ids.length === 0
        ? "Choose where they hit"
        : ids.length === 1
          ? `Mine: ${spotLabel(spec, ids[0])}`
          : `${ids.length} mines`;
  else if (bomb)
    count =
      ids.length === 0
        ? "The big bomb misses"
        : ids.length === 1
          ? `Big bomb: ${spotLabel(spec, ids[0])}`
          : `${ids.length} big bombs`;
  else if (steersPast)
    count = isRiverCrash(spec)
      ? "Steering works: she steams past"
      : "They pass the right way";
  else if (storstad) {
    // A side bunker opens with its room's chip: count the chips.
    const n = chips.filter(chipOn).length;
    count = n === 0 ? "No holes yet" : `${n} ${n === 1 ? "hole" : "holes"}`;
  } else if (rocks)
    count =
      ids.length === 0
        ? "No tear: she sails past"
        : `${ids.length} ${ids.length === 1 ? "tear" : "tears"}`;
  else
    count =
      ids.length === 0
        ? "No holes yet"
        : `${ids.length} ${ids.length === 1 ? "hole" : "holes"}`;

  return (
    <div
      data-testid="shipwreck-editor"
      data-ship={spec.id}
      className={`absolute inset-0 flex flex-col overflow-y-auto bg-slate-950/55 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={
            challenge ? "Back to the challenges" : "Back to the title"
          }
          onClick={onBack}
          className={ROUND}
        >
          <Icon name="back" className="size-8" />
        </button>
        <div className="min-w-0">
          <h1
            className={
              challenge
                ? "text-xl font-semibold leading-tight text-white sm:text-3xl"
                : "text-3xl font-semibold text-white sm:text-4xl"
            }
          >
            {challenge ? challenge.title : "What if?"}
          </h1>
          <p
            className={`text-slate-300 sm:text-lg ${challenge ? "text-sm" : "text-base"}`}
          >
            {challenge ? challenge.lead : words.lead}
          </p>
        </div>
      </div>
      {challenge && (
        // The three stars' goals: what to do, and what is already won.
        <ol
          aria-label="Stars to win"
          data-testid="shipwreck-challenge-goals"
          // One row of three, so a phone keeps the aim, the speed and
          // the sea above the sticky Go.
          className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2"
        >
          {challenge.stars.map((goal, i) => {
            const won = i < challenge.best;
            return (
              <li
                key={goal}
                data-won={won}
                className={`flex min-h-9 flex-col items-center justify-center gap-0.5 rounded-2xl border px-1.5 py-1 text-center text-xs font-semibold leading-tight sm:min-h-11 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-3 sm:text-base ${
                  won
                    ? "border-amber-300/60 bg-amber-300/20 text-amber-50"
                    : "border-white/15 bg-slate-900/80 text-slate-100"
                }`}
              >
                <span
                  role="img"
                  aria-label={`${i + 1} ${i === 0 ? "star" : "stars"}${won ? ", won" : ""}:`}
                  className="inline-flex"
                >
                  {Array.from({ length: i + 1 }, (_, k) => (
                    <Icon
                      key={k}
                      name="star"
                      className={`size-4 sm:size-5 ${
                        won
                          ? "fill-amber-300 text-amber-300"
                          : "fill-transparent text-amber-300"
                      }`}
                    />
                  ))}
                </span>
                {goal}
              </li>
            );
          })}
        </ol>
      )}

      <div
        className={`mx-auto flex w-full flex-1 flex-col justify-center gap-3 py-3 sm:gap-4 sm:py-4 ${
          side ? "max-w-3xl" : "max-w-4xl"
        }`}
      >
        {/* The giant wave smashes nothing: no plan to show (her R8). */}
        {!waveOnly && (
          <div className={`${PANEL} p-2 sm:p-4`}>
            {ram ? (
              <RamAim
                spec={spec}
                rammer={rammer}
                value={{ hitId, side: ramSide, angleDeg: ramAngle }}
                stopped={ramStopped}
                speed={ramSpeed}
                sea={ramSea}
                onAim={(next) => {
                  setHitId(next.hitId);
                  setRamSide(next.side);
                  setRamAngle(next.angleDeg);
                }}
              />
            ) : (
              <HullDiagram
                spec={spec}
                // The ice that lets go never opens her seams, nor do calm
                // seas (or no fire) the Felicity Ace's side.
                openings={
                  (crushed && !iceHolds) || (carFire && !carFireOn.seas)
                    ? []
                    : openings.filter((o): o is Opening => !isDeckOpening(o))
                }
                selected={selected}
                // The fire's What if is the water and the sea cocks: her plan
                // only shows them (nothing to tap).
                onToggle={noSpots ? undefined : toggle}
                title={words.diagram}
                // A mine ship's three toggles need the room: a shorter plan.
                className={
                  mine
                    ? "block h-auto max-h-[28vh] w-full"
                    : // On a short landscape screen (an iPad mini's 744 px) the
                      // plan gives way so Go keeps its full size on screen.
                      "block h-auto w-full [@media(max-height:800px)]:max-h-[32vh]"
                }
              />
            )}
            <p className="px-1 pt-1 text-xs text-slate-400 sm:text-sm">
              {words.note}
            </p>
          </div>
        )}

        {!noSpots && !ram && (
          <div
            className={
              storm
                ? "flex flex-col items-center gap-2"
                : "flex flex-wrap justify-center gap-1.5"
            }
            role="group"
            aria-label={words.group}
          >
            {groups ? (
              <>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  <span className="mr-1 text-sm font-semibold text-slate-300">
                    Hatch covers that leak
                  </span>
                  {groups.hatches.map((id) => chip(id, id.slice(6)))}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {groups.vents.map((id) => chip(id))}
                  {groups.shoal.map((id) => chip(id))}
                </div>
              </>
            ) : wavy ? (
              chips.map((id) => {
                const on = selected.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    aria-label={spotAria(spec, id, on)}
                    data-testid={`shipwreck-chip-${id}`}
                    onClick={() => toggle(id)}
                    className={`flex min-h-16 w-24 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-2xl border px-1.5 py-1.5 text-center text-xs font-semibold leading-tight sm:w-28 sm:text-sm ${
                      on
                        ? "border-red-300 bg-red-500/80 text-white"
                        : "border-white/15 bg-slate-900/80 text-slate-200"
                    } ${FOCUS}`}
                  >
                    <Icon
                      name={WAVE_SPOT_ICON[id] ?? "wave"}
                      className="size-8"
                    />
                    {spotLabel(spec, id)}
                  </button>
                );
              })
            ) : (
              <>
                {yachtSpots
                  ? // The little yacht's three rooms, as her picture has
                    // them: big buttons in a child's words.
                    yachtSpots.map((spot) => {
                      const on = selected.has(spot.id);
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          aria-label={spotAria(spec, spot.id, on)}
                          data-testid={`shipwreck-chip-${spot.id}`}
                          onClick={() => toggle(spot.id)}
                          className={`flex min-h-16 w-24 touch-manipulation flex-col items-center justify-center rounded-2xl border px-2 py-1.5 text-center text-lg font-semibold leading-tight sm:w-36 ${
                            on
                              ? "border-red-300 bg-red-500/80 text-white dark:bg-red-500/80"
                              : "border-white/15 bg-slate-900/80 text-slate-200 dark:bg-slate-900/80"
                          } ${FOCUS}`}
                        >
                          {spot.label}
                          <span className="text-xs font-semibold opacity-90 sm:text-sm">
                            {on ? "Leaking!" : "Dry"}
                          </span>
                        </button>
                      );
                    })
                  : chips.map((id) => chip(id))}
                {/* The U-boat's return: its own big toggle, not a hull spot. */}
                {hasFinisher && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={finisherOn}
                    data-testid="shipwreck-finisher"
                    aria-label={spotAria(spec, FINISHER_SPOT, finisherOn)}
                    onClick={() => toggle(FINISHER_SPOT)}
                    className={`${finisherOn ? PRIMARY : SECONDARY} min-h-16 px-5 text-base sm:text-lg`}
                  >
                    <span
                      className="flex items-center gap-1"
                      aria-hidden="true"
                    >
                      <Icon name="torpedo" className="size-7" />
                      <Icon name="clock" className="size-7" />
                    </span>
                    <span className="flex flex-col items-start leading-tight">
                      <span>{FINISHER_LABEL}</span>
                      <span className="text-sm font-normal opacity-80">
                        {finisherOn
                          ? `A last torpedo at ${finisherClock(spec)}`
                          : "It stays away"}
                      </span>
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {fire && (
          <div
            role="group"
            aria-label={words.group}
            data-testid="whatif-fire"
            className="flex flex-col items-center gap-3"
          >
            <div className="flex flex-col items-center gap-1">
              <div
                role="radiogroup"
                aria-label="How much water the firefighters pour"
                aria-describedby={`${helpId}-water`}
                data-testid="shipwreck-fire-water"
                className="flex flex-wrap items-center justify-center gap-1.5"
              >
                {FIRE_WATER_CHOICES.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    role="radio"
                    aria-checked={water === w.id}
                    aria-label={w.aria}
                    data-testid={`whatif-water-${w.id}`}
                    onClick={() => setWater(w.id)}
                    className={`flex min-h-14 touch-manipulation items-center gap-1.5 rounded-full border px-3 text-sm font-semibold sm:px-4 sm:text-base ${
                      water === w.id
                        ? "border-sky-300 bg-sky-500 text-white"
                        : "border-white/15 bg-slate-900/80 text-slate-200"
                    } ${FOCUS}`}
                  >
                    <WaterDrops
                      n={w.id === "little" ? 1 : w.id === "real" ? 2 : 3}
                    />
                    {w.label}
                  </button>
                ))}
              </div>
              <p
                id={`${helpId}-water`}
                className="text-center text-xs leading-snug text-slate-300"
              >
                {FIRE_WATER_CHOICES.find((w) => w.id === water)?.help}
              </p>
            </div>
            <div className="flex max-w-md flex-col items-center gap-1">
              <button
                type="button"
                role="switch"
                aria-checked={seaCocks}
                data-testid="whatif-sea-cocks"
                aria-label={seaCocksToggleFor(spec).aria(seaCocks)}
                aria-describedby={`${helpId}-sea-cocks`}
                onClick={() => setSeaCocks((v) => !v)}
                className={`${seaCocks ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
              >
                <Icon
                  name={SEA_COCKS_TOGGLE.icon}
                  className="size-7 shrink-0"
                />
                {SEA_COCKS_TOGGLE.label}
                <span
                  aria-hidden="true"
                  className={`ml-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                    seaCocks
                      ? "bg-white text-sky-700"
                      : "bg-slate-700 text-slate-200"
                  }`}
                >
                  {seaCocks ? "On" : "Off"}
                </span>
              </button>
              <p
                id={`${helpId}-sea-cocks`}
                className="text-center text-xs leading-snug text-slate-300"
              >
                {seaCocksToggleFor(spec).help}
              </p>
            </div>
          </div>
        )}

        {adrift && (
          <div
            role="group"
            aria-label="The fire"
            className="flex max-w-md flex-col items-center gap-1 self-center"
          >
            <button
              type="button"
              data-testid="whatif-fire-starts"
              aria-pressed={fireStarts}
              aria-label={FIRE_NEVER_STARTS_TOGGLE.aria(fireStarts)}
              aria-describedby={`${helpId}-fire-starts`}
              onClick={() => setFireStarts((v) => !v)}
              className={`${fireStarts ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
            >
              <Icon
                name={fireStarts ? FIRE_NEVER_STARTS_TOGGLE.icon : "pool"}
                className="size-7 shrink-0"
              />
              {FIRE_NEVER_STARTS_TOGGLE.label(fireStarts)}
            </button>
            <p
              id={`${helpId}-fire-starts`}
              className="text-center text-xs leading-snug text-slate-300"
            >
              {FIRE_NEVER_STARTS_TOGGLE.help}
            </p>
          </div>
        )}

        {leaky && (
          <div
            role="group"
            aria-label="The leaks"
            className="flex flex-col items-center gap-1 self-center"
          >
            <div className="flex flex-wrap justify-center gap-2">
              {LEAK_CHOICES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`whatif-leaks-${c.id}`}
                  aria-pressed={leaks === c.leaks}
                  aria-describedby={`${helpId}-leaks`}
                  onClick={() => setLeaks(c.leaks)}
                  className={`${leaks === c.leaks ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base max-sm:gap-2 max-sm:px-4 sm:text-lg`}
                >
                  <Icon name={c.icon} className="size-7 shrink-0" />
                  {c.label}
                </button>
              ))}
            </div>
            <p
              id={`${helpId}-leaks`}
              data-testid="whatif-leaks-help"
              className="text-center text-sm leading-snug text-slate-300 dark:text-slate-300"
            >
              {LEAK_CHOICES.find((c) => c.leaks === leaks)?.help}
            </p>
          </div>
        )}

        {crushed && (
          <div
            role="group"
            aria-label="The ice"
            className="flex max-w-md flex-col items-center gap-1 self-center"
          >
            <button
              type="button"
              data-testid="whatif-ice-holds"
              aria-pressed={iceHolds}
              aria-label={ICE_LETS_GO_TOGGLE.aria(iceHolds)}
              aria-describedby={`${helpId}-ice-holds`}
              onClick={() => setIceHolds((v) => !v)}
              className={`${iceHolds ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
            >
              <Icon
                name={iceHolds ? ICE_LETS_GO_TOGGLE.icon : "afloat"}
                className="size-7 shrink-0"
              />
              {ICE_LETS_GO_TOGGLE.label(iceHolds)}
            </button>
            <p
              id={`${helpId}-ice-holds`}
              className="text-center text-xs leading-snug text-slate-300"
            >
              {ICE_LETS_GO_TOGGLE.help}
            </p>
          </div>
        )}

        {gust && (
          <div
            role="group"
            aria-label={
              spec.id === "vasa"
                ? "Her gunports, her ballast and the wind"
                : "The wind"
            }
            className="flex flex-wrap items-start justify-center gap-3"
          >
            {gustTogglesFor(spec).map((t) => (
              <div
                key={t.id}
                className="flex max-w-56 flex-col items-center gap-1"
              >
                <button
                  type="button"
                  data-testid={`whatif-gust-${t.id}`}
                  aria-pressed={gustOn[t.id]}
                  aria-label={t.aria(gustOn[t.id])}
                  aria-describedby={`${helpId}-gust-${t.id}`}
                  onClick={gustFlip[t.id]}
                  className={`${gustOn[t.id] ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
                >
                  <Icon name={t.icon} className="size-7 shrink-0" />
                  {t.label(gustOn[t.id])}
                </button>
                <p
                  id={`${helpId}-gust-${t.id}`}
                  className="text-center text-xs leading-snug text-slate-300"
                >
                  {t.help}
                </p>
              </div>
            ))}
          </div>
        )}

        {bar && (
          <div
            role="group"
            aria-label="The tide, her speed and her course"
            className="flex flex-wrap items-start justify-center gap-3"
          >
            {SANDBAR_TOGGLES.map((t) => (
              <div
                key={t.id}
                className="flex max-w-56 flex-col items-center gap-1"
              >
                <button
                  type="button"
                  data-testid={`whatif-bar-${t.id}`}
                  aria-pressed={barOn[t.id]}
                  aria-label={t.aria(barOn[t.id])}
                  aria-describedby={`${helpId}-bar-${t.id}`}
                  onClick={barFlip[t.id]}
                  className={`${barOn[t.id] ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
                >
                  <Icon name={t.icon} className="size-7 shrink-0" />
                  {t.label(barOn[t.id])}
                </button>
                <p
                  id={`${helpId}-bar-${t.id}`}
                  className="text-center text-xs leading-snug text-slate-300"
                >
                  {t.help}
                </p>
              </div>
            ))}
          </div>
        )}

        {(snag || melt) && (
          <div
            role="group"
            aria-label={
              melt
                ? "The sun, the umbrella and the chocolate"
                : "Her speed, her way and her walls"
            }
            className="flex flex-wrap items-start justify-center gap-3"
          >
            {(melt ? MELT_TOGGLES : SNAG_TOGGLES).map((t) => (
              <div
                key={t.id}
                className="flex max-w-56 flex-col items-center gap-1"
              >
                <button
                  type="button"
                  data-testid={`whatif-snag-${t.id}`}
                  aria-pressed={snagOn[t.id]}
                  aria-label={t.aria(snagOn[t.id])}
                  aria-describedby={`${helpId}-snag-${t.id}`}
                  onClick={snagFlip[t.id]}
                  className={`${snagOn[t.id] ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
                >
                  <Icon name={t.icon} className="size-7 shrink-0" />
                  {t.label(snagOn[t.id])}
                </button>
                <p
                  id={`${helpId}-snag-${t.id}`}
                  className="text-center text-xs leading-snug text-slate-300"
                >
                  {t.help}
                </p>
              </div>
            ))}
          </div>
        )}

        {strike && (
          <div
            role="group"
            aria-label={
              spec.id === "lexington"
                ? "Her fuel lines, the torpedoes and that evening"
                : "The planes and that evening"
            }
            className="flex flex-wrap items-start justify-center gap-3"
          >
            {STRIKE_TOGGLES.map((t) => (
              <div
                key={t.id}
                className="flex max-w-56 flex-col items-center gap-1"
              >
                <button
                  type="button"
                  data-testid={`whatif-strike-${t.id}`}
                  aria-pressed={strikeOn[t.id]}
                  aria-label={t.aria(strikeOn[t.id])}
                  aria-describedby={`${helpId}-strike-${t.id}`}
                  onClick={strikeFlip[t.id]}
                  className={`${strikeOn[t.id] ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
                >
                  <Icon name={t.icon} className="size-7 shrink-0" />
                  {t.label(strikeOn[t.id])}
                </button>
                <p
                  id={`${helpId}-strike-${t.id}`}
                  className="text-center text-xs leading-snug text-slate-300"
                >
                  {t.help}
                </p>
              </div>
            ))}
          </div>
        )}

        {carFire && (
          <div
            role="group"
            aria-label="The fire, and the seas on the tow"
            className="flex flex-wrap items-start justify-center gap-3"
          >
            {CAR_FIRE_TOGGLES.map((t) => {
              // With no fire there is no tow: its seas are not asked.
              const off = t.id === "seas" && !fireStarts;
              return (
                <div
                  key={t.id}
                  className="flex max-w-56 flex-col items-center gap-1"
                >
                  <button
                    type="button"
                    data-testid={`whatif-carfire-${t.id}`}
                    aria-pressed={carFireOn[t.id]}
                    aria-label={t.aria(carFireOn[t.id])}
                    aria-describedby={`${helpId}-carfire-${t.id}`}
                    disabled={off}
                    onClick={carFireFlip[t.id]}
                    className={`${carFireOn[t.id] ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base disabled:opacity-40 sm:text-lg`}
                  >
                    <Icon name={t.icon} className="size-7 shrink-0" />
                    {t.label(carFireOn[t.id])}
                  </button>
                  <p
                    id={`${helpId}-carfire-${t.id}`}
                    className="text-center text-xs leading-snug text-slate-300"
                  >
                    {t.help}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {mine && (
          <div
            role="group"
            aria-label="What was open, and her run for Kea"
            className="flex flex-wrap items-start justify-center gap-3"
          >
            {MINE_TOGGLES.map((t) => {
              const on = toggleOn[t.id];
              return (
                <div
                  key={t.id}
                  className="flex w-56 flex-col items-center gap-1"
                >
                  <button
                    type="button"
                    data-testid={`whatif-${t.id}`}
                    aria-pressed={on}
                    aria-label={t.aria(on)}
                    aria-describedby={`${helpId}-${t.id}`}
                    onClick={flip[t.id]}
                    className={`${on ? PRIMARY : SECONDARY} min-h-14 w-full whitespace-nowrap px-4 text-base sm:text-lg`}
                  >
                    <Icon name={t.icon} className="size-7 shrink-0" />
                    {t.label(on)}
                  </button>
                  <p
                    id={`${helpId}-${t.id}`}
                    className="text-center text-xs leading-snug text-slate-300"
                  >
                    {t.help}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {crashToggles.length > 0 && (
          <div
            role="group"
            aria-label="What was open, and the ships coming apart"
            className="flex flex-wrap items-start justify-center gap-3"
          >
            {crashToggles.map((t) => {
              const on = toggleOn[t.id];
              return (
                <div
                  key={t.id}
                  className="flex w-56 flex-col items-center gap-1"
                >
                  <button
                    type="button"
                    data-testid={`whatif-${t.id}`}
                    aria-pressed={on}
                    aria-label={t.aria(on)}
                    aria-describedby={`${helpId}-${t.id}`}
                    // Steering works: nothing hits her, so the rest wait.
                    disabled={steersPast && t.id !== "steering"}
                    onClick={flip[t.id]}
                    className={`${on ? PRIMARY : SECONDARY} min-h-14 w-full px-4 text-base leading-tight text-balance disabled:cursor-not-allowed disabled:opacity-40 sm:text-lg`}
                  >
                    <Icon name={t.icon} className="size-7 shrink-0" />
                    {t.label(on)}
                  </button>
                  <p
                    id={`${helpId}-${t.id}`}
                    className="text-center text-xs leading-snug text-slate-300"
                  >
                    {t.help}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {ram && (
          <div
            data-testid="whatif-ram"
            // On a phone the four groups pack into two rows: side and
            // moving, then speed and sea (1.56.1).
            className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:gap-3"
          >
            <div
              role="radiogroup"
              aria-label="Which side her bow hits"
              className="flex items-center gap-1 sm:gap-1.5"
            >
              {RAM_SIDES.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={ramSide === o.id}
                  aria-label={o.aria}
                  data-testid={`whatif-ram-side-${o.id}`}
                  onClick={() => setRamSide(o.id)}
                  className={`min-h-11 touch-manipulation rounded-full border px-2.5 text-sm font-semibold sm:min-h-14 sm:px-4 sm:text-base ${
                    ramSide === o.id
                      ? "border-sky-300 bg-sky-500 text-white"
                      : "border-white/15 bg-slate-900/80 text-slate-200"
                  } ${FOCUS}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div
              role="radiogroup"
              aria-label={`Is the ${shortNameOf(spec)} moving?`}
              className="flex items-center gap-1 sm:gap-1.5"
            >
              {[false, true].map((stop) => (
                <button
                  key={String(stop)}
                  type="button"
                  role="radio"
                  aria-checked={ramStopped === stop}
                  aria-label={
                    stop
                      ? `The ${spec.name} has stopped`
                      : `The ${spec.name} is moving at ${Math.min(RAM_TARGET_MAX_KN, spec.serviceSpeedKn)} knots`
                  }
                  data-testid={`whatif-ram-${stop ? "stopped" : "steaming"}`}
                  onClick={() => setRamStopped(stop)}
                  className={`min-h-11 touch-manipulation rounded-full border px-2.5 text-sm font-semibold sm:min-h-14 sm:px-4 sm:text-base ${
                    ramStopped === stop
                      ? "border-sky-300 bg-sky-500 text-white"
                      : "border-white/15 bg-slate-900/80 text-slate-200"
                  } ${FOCUS}`}
                >
                  {stop ? "Stopped" : "Moving"}
                </button>
              ))}
            </div>
            <RamSpeedButtons
              rammer={rammer}
              speed={ramSpeed}
              onSpeed={setRamSpeed}
            />
            <RamSeaButtons
              sea={ramSea}
              onSea={setRamSea}
              locked={challenge?.sea}
            />
          </div>
        )}

        {rocks && (
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              data-testid="whatif-to-sea"
              aria-pressed={toSea}
              aria-label={TO_SEA_TOGGLE.aria(toSea)}
              aria-describedby={`${helpId}-to-sea`}
              onClick={() => setToSea((v) => !v)}
              className={`${toSea ? PRIMARY : SECONDARY} min-h-14 whitespace-nowrap px-5 text-base sm:text-lg`}
            >
              <Icon name={TO_SEA_TOGGLE.icon} className="size-7 shrink-0" />
              {TO_SEA_TOGGLE.label(toSea)}
            </button>
            <p
              id={`${helpId}-to-sea`}
              className="text-center text-xs leading-snug text-slate-300"
            >
              {TO_SEA_TOGGLE.help}
            </p>
          </div>
        )}

        {/* The choices and Go share one row where the plan is taller. */}
        <div
          className={
            side
              ? "flex flex-wrap items-center justify-center gap-3"
              : "contents"
          }
        >
          <div
            className={
              side
                ? "contents"
                : "flex flex-wrap items-center justify-center gap-3"
            }
          >
            {storm && (
              <div
                role="radiogroup"
                aria-label="The storm"
                data-testid="shipwreck-storm"
                className="flex items-center gap-1.5"
              >
                <Icon name="storm" className="size-6 text-slate-300" />
                {WHAT_IF_STORMS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={sea === v}
                    data-testid={`shipwreck-storm-${v}`}
                    onClick={() => setSea(v)}
                    className={`min-h-14 touch-manipulation rounded-full border px-4 text-base font-semibold ${
                      sea === v
                        ? "border-sky-300 bg-sky-500 text-white"
                        : "border-white/15 bg-slate-900/80 text-slate-200"
                    } ${FOCUS}`}
                  >
                    {STORM_LABEL[v]}
                  </button>
                ))}
              </div>
            )}
            {wavy && waveOnly && (
              // The wave alone (the Queen Mary's): three big cards, each
              // with what it does, in place of the plan and its spots.
              <div
                role="radiogroup"
                aria-label="The wave"
                data-testid="shipwreck-wave"
                className="flex w-full flex-wrap items-stretch justify-center gap-2 sm:gap-3"
              >
                {waves.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    role="radio"
                    aria-checked={wave === w.id}
                    aria-label={w.aria}
                    data-testid={`whatif-wave-${w.id}`}
                    onClick={() => setWave(w.id)}
                    className={`flex min-h-28 w-40 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-3 text-center sm:w-52 ${
                      wave === w.id
                        ? "border-sky-300 bg-sky-500 text-white"
                        : "border-white/15 bg-slate-900/80 text-slate-200"
                    } ${FOCUS}`}
                  >
                    <Icon name={w.icon} className="size-12 shrink-0" />
                    <span className="text-base font-semibold sm:text-lg">
                      {w.label}
                    </span>
                    <span className="text-xs leading-snug opacity-90 sm:text-sm">
                      {w.help}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {wavy && !waveOnly && (
              <div className="flex flex-col items-center gap-1">
                <div
                  role="radiogroup"
                  aria-label="The wave"
                  aria-describedby={`${helpId}-wave`}
                  data-testid="shipwreck-wave"
                  className="flex items-center gap-1.5"
                >
                  {waves.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      role="radio"
                      aria-checked={wave === w.id}
                      aria-label={w.aria}
                      data-testid={`whatif-wave-${w.id}`}
                      onClick={() => setWave(w.id)}
                      className={`flex min-h-14 touch-manipulation items-center gap-1.5 rounded-full border px-3 text-sm font-semibold sm:px-4 sm:text-base ${
                        wave === w.id
                          ? "border-sky-300 bg-sky-500 text-white"
                          : "border-white/15 bg-slate-900/80 text-slate-200"
                      } ${FOCUS}`}
                    >
                      <Icon name={w.icon} className="size-7 shrink-0" />
                      {w.label}
                    </button>
                  ))}
                </div>
                <p
                  id={`${helpId}-wave`}
                  className="text-center text-xs leading-snug text-slate-300"
                >
                  {waves.find((w) => w.id === wave)?.help}
                </p>
              </div>
            )}
            {!ram && (
              <button
                type="button"
                data-testid="shipwreck-preset-real"
                aria-label={words.realAria}
                aria-pressed={isReal}
                onClick={() => {
                  setIds([...real]);
                  setPortholesOpen(true);
                  setSea("real");
                  setDoorsStuck(true);
                  setRunForKea(true);
                  setToSea(false);
                  setWave("real");
                  setWater("real");
                  setSeaCocks(false);
                  setBacksOut(true);
                  setSteering(true);
                  setTanksEmpty(true);
                  setFireStarts(true);
                  setIceHolds(true);
                  setLeaks(true);
                  setRealBallast(true);
                  setGustsBlow(true);
                  setFuelFull(true);
                  setTorpedoesHit(true);
                  setScuttled(true);
                  setLowWater(true);
                  setFastIn(true);
                  setOntoBar(true);
                }}
                className={`${SECONDARY} min-h-14 px-5 text-base sm:text-lg`}
              >
                <Icon name={words.icon} className="size-6" />
                {words.real}
              </button>
            )}
            {hasPortholes && (
              <button
                type="button"
                data-testid="shipwreck-portholes"
                aria-pressed={portholesOpen}
                aria-label={
                  portholesOpen
                    ? "Portholes open: tap to shut them"
                    : "Portholes shut: tap to open them"
                }
                onClick={() => setPortholesOpen(!portholesOpen)}
                className={`${portholesOpen ? PRIMARY : SECONDARY} min-h-14 px-5 text-base sm:text-lg`}
              >
                <Icon name="porthole" className="size-6" />
                {portholesOpen ? "Portholes open" : "Portholes shut"}
              </button>
            )}
            {!ram && !noSpots && (
              <button
                type="button"
                data-testid="shipwreck-preset-clear"
                aria-label={words.clear}
                onClick={() => setIds([])}
                className={`${SECONDARY} min-h-14 px-5 text-base sm:text-lg`}
              >
                <Icon name="close" className="size-6" />
                Clear
              </button>
            )}
          </div>

          <div
            data-testid="shipwreck-go-row"
            className={
              ram
                ? // A phone held upright: Go stays at the bottom while the
                  // rest scrolls (the editor pads by the safe area, and a
                  // sticky row stops above that padding). Not on a phone on
                  // its side: there it would sit over the aim picture.
                  "z-10 flex items-center justify-center gap-4 max-sm:sticky max-sm:bottom-0 max-sm:self-center max-sm:rounded-full max-sm:bg-slate-950/80 max-sm:py-1 max-sm:pl-4 max-sm:pr-1 max-sm:shadow-lg max-sm:shadow-black/40 max-sm:backdrop-blur-md"
                : "flex items-center justify-center gap-4"
            }
          >
            <p
              data-testid="shipwreck-hole-count"
              className={
                ram
                  ? "min-w-0 text-lg font-semibold leading-tight text-white sm:text-xl"
                  : "text-xl font-semibold text-white"
              }
            >
              {count}
            </p>
            <button
              type="button"
              data-testid="shipwreck-go"
              aria-label={words.go}
              disabled={!canGo}
              onClick={() =>
                onGo(
                  ram
                    ? {
                        ids: [hitId],
                        ramSide,
                        ramStopped,
                        ramAngleDeg: ramAngle,
                        ramSpeed,
                        ramSea,
                      }
                    : mine
                      ? {
                          ids,
                          portholesOpen,
                          doorsClosed: !doorsStuck,
                          enginesStopped: !runForKea,
                        }
                      : storstad
                        ? {
                            ids,
                            portholesOpen,
                            doorsClosed: !doorsStuck,
                            bowStays: !backsOut,
                            ...(river ? { steeringWorks: !steering } : {}),
                            ...(hasTanks ? { tanksFull: !tanksEmpty } : {}),
                          }
                        : hasPortholes
                          ? { ids, portholesOpen }
                          : storm
                            ? { ids, storm: sea }
                            : rocks
                              ? { ids, toSea }
                              : wavy
                                ? { ids, wave }
                                : fire
                                  ? { ids: [], fireWater: water, seaCocks }
                                  : adrift
                                    ? {
                                        ids: [],
                                        fireNeverStarts: !fireStarts,
                                      }
                                    : crushed
                                      ? { ids: [], iceLetsGo: !iceHolds }
                                      : gust
                                        ? {
                                            ids: [],
                                            portholesOpen,
                                            ballast: !realBallast,
                                            gusts: gustsBlow,
                                          }
                                        : strike
                                          ? {
                                              ids: [],
                                              fuelPurged: !fuelFull,
                                              aerialTorpedoes: torpedoesHit,
                                              scuttle: scuttled,
                                            }
                                          : carFire
                                            ? {
                                                ids: [],
                                                fireNeverStarts: !fireStarts,
                                                calmTow:
                                                  fireStarts && !roughTow,
                                              }
                                            : leaky
                                              ? {
                                                  ids: isPlugged ? [] : ids,
                                                  leaksPlugged: isPlugged,
                                                }
                                              : bar
                                                ? {
                                                    ids: [],
                                                    highTide: !lowWater,
                                                    slowIn: !fastIn,
                                                    steerClear: !ontoBar,
                                                  }
                                                : snag || melt
                                                  ? {
                                                      ids: [],
                                                      slowIn: !fastIn,
                                                      steerClear: !ontoBar,
                                                      doorsClosed: !doorsStuck,
                                                    }
                                                  : { ids }
                )
              }
              className={`${PRIMARY} shrink-0 disabled:cursor-not-allowed disabled:opacity-40 ${
                ram ? "min-w-28 sm:min-w-36" : "min-w-36"
              }`}
            >
              Go
              <Icon name="go" className="size-7" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
