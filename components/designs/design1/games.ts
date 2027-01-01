/**
 * Every game on the site, newest first. The homepage's gallery, /llms.txt
 * and the update tests all read this list, so a new game is one entry.
 */

import { BUG_SAFARI_VERSION } from "@/lib/bug-safari/version";
import { FLOODGATE_VERSION } from "@/lib/floodgate/version";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { PLANE_BUILDER_VERSION } from "@/lib/plane-builder/version";
import { PLANET_SMASHER_VERSION } from "@/lib/planet-smasher/version";
import { SHIP_BUILDER_VERSION } from "@/lib/ship-builder/version";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";

export interface Game {
  /** Route segment. */
  id: string;
  name: string;
  emoji: string;
  /** About six words. */
  tagline: string;
  href: string;
  version: string;
}

export const GAMES: readonly Game[] = [
  {
    id: "tattletale",
    name: "Tattletale",
    emoji: "🕵️",
    tagline: "turn into a lamp, hide from Gran",
    href: "/tattletale",
    version: TATTLETALE_VERSION,
  },
  {
    id: "floodgate",
    name: "Floodgate",
    emoji: "🌊",
    tagline: "build, pull the lever, keep a town dry",
    href: "/floodgate",
    version: FLOODGATE_VERSION,
  },
  {
    id: "tides-out",
    name: "Tide's Out",
    emoji: "🏁",
    tagline: "drain the sea, drive a buggy on it",
    href: "/tides-out",
    version: TIDES_OUT_VERSION,
  },
  {
    id: "bug-safari",
    name: "Bug Safari",
    emoji: "🐞",
    tagline: "find real bugs, look close, let them go",
    href: "/bug-safari",
    version: BUG_SAFARI_VERSION,
  },
  {
    id: "wingworks",
    name: "Wingworks",
    emoji: "🛩️",
    tagline: "build a plane from parts, then fly it",
    href: "/wingworks",
    version: WINGWORKS_VERSION,
  },
  {
    id: "hardpoint",
    name: "Hardpoint",
    emoji: "🤖",
    tagline: "a mech card battler, ten commanders",
    href: "/hardpoint",
    version: HARDPOINT_VERSION,
  },
  {
    id: "shipwreck",
    name: "Shipwreck",
    emoji: "🚢",
    tagline: "sink history's famous ships, realistically",
    href: "/shipwreck",
    version: SHIPWRECK_VERSION,
  },
  {
    id: "planet-smasher",
    name: "Planet Smasher",
    emoji: "🌍",
    tagline: "wreck worlds with nukes and black holes",
    href: "/planet-smasher",
    version: PLANET_SMASHER_VERSION,
  },
  {
    id: "plane-builder",
    name: "Plane Builder",
    emoji: "✈️",
    tagline: "upgrade a slingshot plane to the finish",
    href: "/plane-builder",
    version: PLANE_BUILDER_VERSION,
  },
  {
    id: "ship-builder",
    name: "Ship Builder",
    emoji: "⚓",
    tagline: "build a ship block by block, then sail it",
    href: "/ship-builder",
    version: SHIP_BUILDER_VERSION,
  },
];
