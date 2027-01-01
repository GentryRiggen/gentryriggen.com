/**
 * Every game on the site, newest first. The side-projects table, the
 * per-game commands and `help` all read this list, so a new game is one entry.
 */

import { BUG_SAFARI_VERSION } from "@/lib/bug-safari/version";
import { FLOODGATE_VERSION } from "@/lib/floodgate/version";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { PLANE_BUILDER_VERSION } from "@/lib/plane-builder/version";
import { PLANET_SMASHER_VERSION } from "@/lib/planet-smasher/version";
import { SHIP_BUILDER_VERSION } from "@/lib/ship-builder/version";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";

export interface Game {
  /** Route segment, shown as the folder name in the table. */
  id: string;
  name: string;
  emoji: string;
  /** About six words, for the table. */
  tagline: string;
  href: string;
  version: string;
  /** The short command shown in `help`. */
  command: string;
  /** Other words that launch it (lower case). The id always works too. */
  aliases: readonly string[];
  /** First line of the command's output. */
  blurb: string;
  /** Shown before the link while the page navigates. */
  launch: string;
  /** One line for `help`. */
  help: string;
}

export const GAMES: readonly Game[] = [
  {
    id: "floodgate",
    name: "Floodgate",
    emoji: "🌊",
    tagline: "dig a valley, let the river loose",
    href: "/floodgate",
    version: FLOODGATE_VERSION,
    command: "floodgate",
    aliases: ["flood", "river", "dam"],
    blurb:
      "Floodgate: a real river in a valley you dig with your finger. Lead it, hold it back, or let it all go 🌊",
    launch: "Opening the gate...",
    help: "Dig a valley and lead a river",
  },
  {
    id: "tides-out",
    name: "Tide's Out",
    emoji: "🏁",
    tagline: "drain the sea, drive a buggy on it",
    href: "/tides-out",
    version: TIDES_OUT_VERSION,
    command: "tides-out",
    aliases: ["buggy", "tide", "plug"],
    blurb:
      "Tide's Out: pull the ocean's plug, then drive anything from a beach buggy to a toilet across the bottom of the sea 🏁",
    launch: "Pulling the plug...",
    help: "Drain the sea and drive on the bottom",
  },
  {
    id: "bug-safari",
    name: "Bug Safari",
    emoji: "🐞",
    tagline: "find real bugs, look close, let them go",
    href: "/bug-safari",
    version: BUG_SAFARI_VERSION,
    command: "bug-safari",
    aliases: ["bugs", "bug"],
    blurb:
      "Bug Safari: find 26 real bugs, look at them up close, learn their secrets and let them go 🐞",
    launch: "Getting the magnifying glass...",
    help: "Find real bugs and let them go",
  },
  {
    id: "wingworks",
    name: "Wingworks",
    emoji: "🛩️",
    tagline: "build a plane from parts, then fly it",
    href: "/wingworks",
    version: WINGWORKS_VERSION,
    command: "wingworks",
    aliases: ["wings", "hangar"],
    blurb:
      "Wingworks: build your own plane from snap-together parts, then fly it yourself around the islands 🛩️",
    launch: "Opening the hangar doors...",
    help: "Build a plane and fly it",
  },
  {
    id: "hardpoint",
    name: "Hardpoint",
    emoji: "🤖",
    tagline: "a mech card battler, ten commanders",
    href: "/hardpoint",
    version: HARDPOINT_VERSION,
    command: "hardpoint",
    aliases: ["mechs", "mech"],
    blurb:
      "Hardpoint, a mech card battler I'm building: cloaked mechs, three lanes and ten commanders to topple 🤖",
    launch: "Powering up the Walker...",
    help: "Play my mech card battler",
  },
  {
    id: "shipwreck",
    name: "Shipwreck",
    emoji: "🚢",
    tagline: "sink history's famous ships, realistically",
    href: "/shipwreck",
    version: SHIPWRECK_VERSION,
    command: "shipwreck",
    aliases: ["titanic"],
    blurb:
      "A realistic sinking-ship simulator: the Titanic, the Concordia and more 🚢",
    launch: "Checking the bulkheads...",
    help: "Watch famous ships go down",
  },
  {
    id: "planet-smasher",
    name: "Planet Smasher",
    emoji: "🌍",
    tagline: "wreck worlds with nukes and black holes",
    href: "/planet-smasher",
    version: PLANET_SMASHER_VERSION,
    command: "planets",
    aliases: ["smash"],
    blurb: "A planet-smashing game I made for my boys 🌍☄️",
    launch: "Launching the asteroids...",
    help: "Play my planet-smashing game",
  },
  {
    id: "plane-builder",
    name: "Plane Builder",
    emoji: "✈️",
    tagline: "upgrade a slingshot plane to the finish",
    href: "/plane-builder",
    version: PLANE_BUILDER_VERSION,
    command: "planes",
    aliases: [],
    blurb: "A plane-flying game I made for my boys ✈️",
    launch: "Taking off in a moment...",
    help: "Play my plane-flying game",
  },
  {
    id: "ship-builder",
    name: "Ship Builder",
    emoji: "⚓",
    tagline: "build a ship block by block, then sail it",
    href: "/ship-builder",
    version: SHIP_BUILDER_VERSION,
    command: "ships",
    aliases: [],
    blurb: "A ship-building game I made for my boys ⚓",
    launch: "Setting sail in a moment...",
    help: "Play my ship-building game",
  },
];

/** The game a lower-case command launches, if any. */
export function gameForCommand(lower: string): Game | undefined {
  return GAMES.find(
    (game) =>
      game.command === lower ||
      game.id === lower ||
      game.aliases.includes(lower)
  );
}
