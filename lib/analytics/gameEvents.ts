/**
 * The anonymous gameplay events (the `gameEvents` Firestore collection).
 *
 * Players are children, so an event is self-contained and carries no user id,
 * no session id, no free text and nothing that fingerprints a device: just
 * what happened, as enums and small whole numbers. This file is the single
 * source of truth for the shape: firestore.rules mirrors it (checked by
 * firestore-tests/gameEvents.test.ts, which feeds every event and every enum
 * value through the real rules) and the admin dashboard parses with it.
 */

import { hasOwn } from "@/lib/game-kit/compat";
import { CAMERA_IDS } from "@/lib/shipwreck/types";

export type GameSite =
  | "plane-builder"
  | "ship-builder"
  | "shipwreck"
  | "bug-safari"
  | "tides-out"
  | "floodgate";

export type PropSpec =
  /**
   * `optional`: older clients (a cached service worker) never send it, so the
   * key may be missing; when present it must still be one of the values.
   */
  | { kind: "enum"; values: readonly string[]; optional?: boolean }
  /** A whole number; `step` (when set) means a multiple of it, or -1 if `min` is -1. */
  | { kind: "int"; min: number; max: number; step?: number };

const WORLDS = [
  "meadow",
  "canyon",
  "mountains",
  "beach",
  "jungle",
  "city",
  "glacier",
  "volcano",
  "storm",
  "islands",
] as const;

const OBSTACLE_KINDS = [
  "tree",
  "barn",
  "balloon",
  "wall",
  "arch",
  "bird",
  "peak",
  "palm",
  "skyscraper",
  "iceberg",
  "cloud",
] as const;

const PART_CATEGORIES = [
  "decks",
  "cabins",
  "command",
  "funnels",
  "masts",
  "lifeboats",
  "decor",
  "lights",
  "propulsion",
  "naval",
  "cargo",
  "sails",
  "weapons",
] as const;

/**
 * The built-in ship templates. A closed list on purpose: a free-form id could
 * carry text a child typed (or anything an attacker likes) onto the dashboard.
 * A test keeps it equal to the template registry and to firestore.rules.
 */
export const TEMPLATE_IDS = [
  "ever-given",
  "little-hopper",
  "wonder-of-the-seas",
  "ocean-breeze",
  "titanic",
  "olympic",
  "britannic",
  "lusitania",
  "carpathia",
  "arleigh-burke",
  "coast-guard-cutter",
  "small-sloop",
  "whydah-gally",
  "queen-annes-revenge",
  "black-pearl-galleon",
] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

export function isTemplateId(id: string): id is TemplateId {
  return (TEMPLATE_IDS as readonly string[]).includes(id);
}

/**
 * The ships Shipwreck has. A literal list so public pages do not pull in the
 * ship data; lib/shipwreck/__tests__/analytics.test.ts keeps it equal to
 * SHIP_IDS, and gameRulesSync checks the rules mention each one.
 */
const SHIPWRECK_SHIPS = [
  "titanic",
  "olympic",
  "lusitania",
  "empress",
  "storstad",
  "fitzgerald",
  "carpathia",
  "britannic",
  "concordia",
  "poseidon",
  "triumph",
  "icon",
  "legend",
  "wonder",
  "heritage",
  "asphalt",
  "normandie",
  "arizona",
  "endurance",
  "doria",
  "stockholm",
  "elizabeth",
  "mary",
  "vasa",
  "lexington",
  "felicity",
  "winterhaven",
  "tokio",
  "revenge",
  "arabia",
  "icecream",
] as const;

/** The most spots any ship's What if? offers (the Fitzgerald's 25). */
export const SHIPWRECK_MAX_OPENED = 25;

/** The cameras a Shipwreck player can pick. */
const SHIPWRECK_CAMERAS = CAMERA_IDS;

/**
 * Bug Safari's bugs, the places on its map, and the things to finish. Literal
 * lists, so public pages don't pull in the bugs' words;
 * lib/bug-safari/__tests__/analytics.test.ts keeps them equal to the game's.
 */
const BUG_SAFARI_BUGS = [
  "ladybug",
  "monarch",
  "bumblebee",
  "grasshopper",
  "mantis",
  "hermitcrab",
  "fiddlercrab",
  "sandhopper",
  "tigerbeetle",
  "globeskimmer",
  "dragonfly",
  "damselfly",
  "strider",
  "divingbeetle",
  "caddisfly",
  "pillbug",
  "stagbeetle",
  "snail",
  "jumpingspider",
  "stickinsect",
  "firefly",
  "lunamoth",
  "cricket",
  "orbweaver",
  "cicada",
  "morpho",
  "hercules",
  "leafcutter",
  "orchidmantis",
  "giraffeweevil",
  "earthworm",
  "gardenant",
  "earwig",
  "centipede",
  "millipede",
  "slug",
  "housefly",
  "molecricket",
  "inchworm",
  "shieldbug",
  "thornbug",
  "acornweevil",
  "mosquito",
  "scorpion",
  "tarantula",
  "fogbeetle",
  "velvetmite",
  "honeypotant",
  "antlion",
  "dungbeetle",
  "jewelbeetle",
  "whirligig",
  "waterboatman",
  "dragonflynymph",
  "waterscorpion",
  "springtail",
  "rosymaplemoth",
  "elephanthawkmoth",
  "atlasmoth",
  "cockchafer",
  "lacewing",
  "glowworm",
  "headlightbeetle",
  "railroadworm",
  "leafinsect",
  "deadleafbutterfly",
  "tortoisebeetle",
  "peacockspider",
  "wolfspider",
] as const;
const BUG_SAFARI_PLACES = [
  "backyard",
  "desert",
  "tricks",
  "dress",
  "race",
  "shake",
  "stomp",
  "eyes",
  "dip",
  "lamp",
  "fwoop",
  "flash",
  "seek",
  "snack",
  "dance",
  "purple",
  "meadow",
  "beach",
  "pond",
  "log",
  "night",
  "jungle",
  "garden",
  "book",
  "rescue",
  "raise",
] as const;
const BUG_SAFARI_DONE = ["rescue", "monarch", "luna", "stick"] as const;

/**
 * Tide's Out's jobs, secrets and things to open. Literal lists, so public
 * pages don't pull in the game; lib/tides-out/__tests__/analytics.test.ts
 * keeps them equal to ids.ts.
 */
const TIDES_OUT_OPENS = [
  "coral",
  "wrecks",
  "smokers",
  "ice",
  "trench",
  "garage",
  "secrets",
] as const;
const TIDES_OUT_JOBS = [
  "coral-treasure",
  "coral-race",
  "coral-air",
  "coral-rescue",
  "coral-hunt",
  "coral-wave",
  "wrecks-race",
  "wrecks-treasure",
  "wrecks-chase",
  "wrecks-air",
  "wrecks-hunt",
  "wrecks-wave",
  "smokers-air",
  "smokers-treasure",
  "smokers-race",
  "smokers-rescue",
  "smokers-chase",
  "smokers-wave",
  "ice-race",
  "ice-treasure",
  "ice-hunt",
  "ice-rescue",
  "ice-chase",
  "ice-wave",
  "trench-hunt",
  "trench-treasure",
  "trench-race",
  "trench-chase",
  "trench-air",
  "trench-wave",
] as const;
const TIDES_OUT_SECRETS = [
  "bottle",
  "sock",
  "tooth",
  "goldduck",
  "bell",
  "wheel",
  "cannon",
  "cat",
  "obsidian",
  "trident",
  "boot",
  "dragon",
  "mammoth",
  "snowglobe",
  "penguin",
  "crown",
  "lamp",
  "telephone",
  "ufo",
  "skull",
] as const;

/**
 * Floodgate's valleys, modes and buried things: literal again, and kept equal
 * to the game's by lib/floodgate/__tests__/analytics.test.ts.
 */
const FLOODGATE_VALLEYS = ["creek", "canyon", "volcano", "beach"] as const;
const FLOODGATE_FINDS = [
  "trex",
  "minecart",
  "mammoth",
  "pot",
  "submarine",
  "pharaoh",
  "rocket",
  "stonehead",
  "treasure",
  "anchor",
  "whale",
  "bottle",
] as const;
const FLOODGATE_DARES = [
  "creek-1",
  "creek-2",
  "creek-3",
  "creek-4",
  "creek-5",
  "creek-6",
  "canyon-1",
  "canyon-2",
  "canyon-3",
  "canyon-4",
  "canyon-5",
  "canyon-6",
  "volcano-1",
  "volcano-2",
  "volcano-3",
  "volcano-4",
  "volcano-5",
  "volcano-6",
  "beach-1",
  "beach-2",
  "beach-3",
  "beach-4",
  "beach-5",
  "beach-6",
] as const;
const VALLEY = { kind: "enum", values: FLOODGATE_VALLEYS } as const;

/** The longest course is under 10 km; crash positions are 50 m buckets. */
export const CRASH_BUCKET_METERS = 50;
const MAX_CRASH_X = 12_000;

/** Tenths of a course flown (0 to 10). */
const TENTHS = { kind: "int", min: 0, max: 10 } as const;
const FLAG = { kind: "int", min: 0, max: 1 } as const;
const WORLD = { kind: "enum", values: WORLDS } as const;

/**
 * Each event: the site it belongs to, the share of occurrences that are sent
 * (high-volume events are sampled), and the fixed schema of its `props`.
 */
export const GAME_EVENTS = {
  // ---- Plane Builder ----------------------------------------------------
  flight_end: {
    site: "plane-builder",
    sample: 1,
    props: {
      world: WORLD,
      outcome: {
        kind: "enum",
        values: [
          "finish",
          "crash",
          "landed",
          "stalled",
          "timeout",
          "out_of_fuel",
        ],
      },
      /** How far along the course the flight got, in tenths. */
      dist: TENTHS,
      /** Crash position, bucketed to 50 m; -1 when the flight did not crash. */
      crashX: {
        kind: "int",
        min: -1,
        max: MAX_CRASH_X,
        step: CRASH_BUCKET_METERS,
      },
      obstacle: {
        kind: "enum",
        values: [...OBSTACLE_KINDS, "none"],
      },
      /** The sum of the six upgrade tiers (each 0 to 8). */
      tiers: { kind: "int", min: 0, max: 48 },
      daily: FLAG,
    },
  },
  upgrade_bought: {
    site: "plane-builder",
    sample: 1,
    props: {
      part: {
        kind: "enum",
        values: ["launcher", "wings", "engine", "fuel", "body", "multiplier"],
      },
      tier: { kind: "int", min: 1, max: 8 },
    },
  },
  world_unlocked: { site: "plane-builder", sample: 1, props: { world: WORLD } },
  daily_played: {
    site: "plane-builder",
    sample: 1,
    props: {
      world: WORLD,
      twist: {
        kind: "enum",
        values: ["tailwind", "headwind", "doubleCoins", "noBoost"],
      },
      finished: FLAG,
    },
  },
  quit_mid_flight: {
    site: "plane-builder",
    sample: 1,
    props: { world: WORLD, dist: TENTHS },
  },
  // ---- Ship Builder -----------------------------------------------------
  trial_run: {
    site: "ship-builder",
    sample: 1,
    props: {
      kind: { kind: "enum", values: ["weather", "storm", "iceberg", "boom"] },
      outcome: {
        kind: "enum",
        values: ["steady", "recovered", "capsized", "afloat", "sank"],
      },
      sea: { kind: "enum", values: ["calm", "choppy", "stormy", "wild"] },
    },
  },
  challenge_result: {
    site: "ship-builder",
    sample: 1,
    props: {
      id: {
        kind: "enum",
        values: ["outlast", "evacuation", "shipshape", "smooth"],
      },
      stars: { kind: "int", min: 0, max: 3 },
    },
  },
  template_used: {
    site: "ship-builder",
    sample: 1,
    props: { template: { kind: "enum", values: TEMPLATE_IDS } },
  },
  /** Fires on every placement, so only one in twenty is sent. */
  part_placed: {
    site: "ship-builder",
    sample: 0.05,
    props: { category: { kind: "enum", values: PART_CATEGORIES } },
  },
  walk_started: {
    site: "ship-builder",
    sample: 1,
    props: { start: { kind: "enum", values: ["bow", "middle", "stern"] } },
  },
  escape_ending: {
    site: "ship-builder",
    sample: 1,
    props: {
      ending: { kind: "enum", values: ["deck", "swim", "frozen"] },
      boat: { kind: "enum", values: ["davit", "raft", "none"] },
    },
  },
  drive_started: {
    site: "ship-builder",
    sample: 1,
    props: { density: { kind: "enum", values: ["few", "some", "many"] } },
  },
  ship_shared: { site: "ship-builder", sample: 1, props: {} },
  // ---- Shipwreck (a simulator: only modes, outcomes and whole numbers) ----
  /** A run began: the real night, or What if? with `opened` openings made. */
  shipwreck_start: {
    site: "shipwreck",
    sample: 1,
    props: {
      mode: { kind: "enum", values: ["real", "whatif"] },
      // What if? is multi-select, so `opened` is how many spots were chosen:
      // compartments (Titanic 16, Lusitania 12, Britannic 16) or, for the
      // storm-sunk Fitzgerald, hatches, vents and shoal strips (25). The most
      // any ship offers is SHIPWRECK_MAX_OPENED; analytics.test.ts fails if
      // one exceeds it. The Carpathia's finishing torpedo counts as one spot
      // opened (her nine spots plus the finisher, 10 at most).
      opened: { kind: "int", min: 0, max: SHIPWRECK_MAX_OPENED },
      ship: { kind: "enum", values: SHIPWRECK_SHIPS, optional: true },
    },
  },
  /**
   * A run ended: she sank (minutes after the collision) or floated (minutes
   * until the player left, or 6:00 AM).
   */
  shipwreck_end: {
    site: "shipwreck",
    sample: 1,
    props: {
      mode: { kind: "enum", values: ["real", "whatif"] },
      outcome: { kind: "enum", values: ["sank", "floated"] },
      minutes: { kind: "int", min: 0, max: 600 },
      ship: { kind: "enum", values: SHIPWRECK_SHIPS, optional: true },
    },
  },
  /** A camera was picked. Players switch often, so only one in four is sent. */
  shipwreck_camera: {
    site: "shipwreck",
    sample: 0.25,
    props: { camera: { kind: "enum", values: SHIPWRECK_CAMERAS } },
  },
  // ---- Bug Safari (the youngest players: what is played, never who) -------
  /** Somewhere on the map was opened, once per page load each. */
  bs_open: {
    site: "bug-safari",
    sample: 1,
    props: { where: { kind: "enum", values: BUG_SAFARI_PLACES } },
  },
  /** A bug was met for the first time; `kinds` is how many that makes. */
  bs_found: {
    site: "bug-safari",
    sample: 1,
    props: {
      bug: { kind: "enum", values: BUG_SAFARI_BUGS },
      kinds: { kind: "int", min: 1, max: 69 },
    },
  },
  /** All five were saved from the water, or a baby grew up and went free. */
  bs_done: {
    site: "bug-safari",
    sample: 1,
    props: { what: { kind: "enum", values: BUG_SAFARI_DONE } },
  },
  // ---- Tide's Out (children again: what is played, never who) -----------
  /** A sea, the garage or the secrets were opened, once per page load each. */
  to_open: {
    site: "tides-out",
    sample: 1,
    props: { what: { kind: "enum", values: TIDES_OUT_OPENS } },
  },
  /** A job ended, with the stars that go earned. */
  to_job: {
    site: "tides-out",
    sample: 1,
    props: {
      job: { kind: "enum", values: TIDES_OUT_JOBS },
      stars: { kind: "int", min: 0, max: 3 },
    },
  },
  to_secret: {
    site: "tides-out",
    sample: 1,
    props: { secret: { kind: "enum", values: TIDES_OUT_SECRETS } },
  },
  // ---- Floodgate (children again: what is played, never who) ------------
  /** A valley was opened, once per page load for each way to play it. */
  fg_open: {
    site: "floodgate",
    sample: 1,
    props: {
      valley: VALLEY,
      mode: { kind: "enum", values: ["play", "hold", "dare"] },
    },
  },
  /** The water got to a goal; `n` is how many are awake there now. */
  fg_goal: {
    site: "floodgate",
    sample: 1,
    props: { valley: VALLEY, n: { kind: "int", min: 1, max: 5 } },
  },
  /** Every goal of a valley is awake. */
  fg_awake: {
    site: "floodgate",
    sample: 1,
    props: { valley: VALLEY },
  },
  fg_find: {
    site: "floodgate",
    sample: 1,
    props: { find: { kind: "enum", values: FLOODGATE_FINDS } },
  },
  /** A flood year stood in Floodgate: how many there have been, 1 to 6 (until
   * 2.0, a game of Hold it!: the floods held). */
  fg_hold: {
    site: "floodgate",
    sample: 1,
    props: { valley: VALLEY, held: { kind: "int", min: 0, max: 30 } },
  },
  /** A dare was won, with the drops it earned. */
  fg_dare: {
    site: "floodgate",
    sample: 1,
    props: {
      dare: { kind: "enum", values: FLOODGATE_DARES },
      drops: { kind: "int", min: 1, max: 3 },
    },
  },
} as const satisfies Record<
  string,
  { site: GameSite; sample: number; props: Record<string, PropSpec> }
>;

export type GameEventName = keyof typeof GAME_EVENTS;
export const GAME_EVENT_NAMES = Object.keys(GAME_EVENTS) as GameEventName[];

type PropValue<S> = S extends { kind: "enum"; values: readonly (infer V)[] }
  ? V
  : S extends { kind: "int" }
    ? number
    : S extends { kind: "slug" }
      ? string
      : never;

type OptionalKeys<N extends GameEventName> = {
  [
    K in keyof (typeof GAME_EVENTS)[N]["props"]
  ]: (typeof GAME_EVENTS)[N]["props"][K] extends {
    optional: true;
  }
    ? K
    : never;
}[keyof (typeof GAME_EVENTS)[N]["props"]];

export type GameEventProps<N extends GameEventName> = {
  -readonly [
    K in Exclude<keyof (typeof GAME_EVENTS)[N]["props"], OptionalKeys<N>>
  ]: PropValue<(typeof GAME_EVENTS)[N]["props"][K]>;
} & {
  -readonly [K in OptionalKeys<N>]?: PropValue<
    (typeof GAME_EVENTS)[N]["props"][K]
  >;
};

/** A validated event, as stored (besides the server timestamp). */
export interface GameEvent<N extends GameEventName = GameEventName> {
  site: GameSite;
  name: N;
  props: Record<string, string | number>;
  /** The UTC day the event happened, `yyyy-mm-dd`. */
  day: string;
}

/** Events allowed per page load, so a runaway loop costs nothing. */
export const MAX_EVENTS_PER_PAGE_LOAD = 50;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isValidProp(spec: PropSpec, value: unknown): boolean {
  switch (spec.kind) {
    case "enum":
      return typeof value === "string" && spec.values.includes(value);
    case "int": {
      if (typeof value !== "number" || !Number.isInteger(value)) return false;
      if (value < spec.min || value > spec.max) return false;
      return !spec.step || value === -1 || value % spec.step === 0;
    }
  }
}

/** True when `props` has exactly this event's keys, each with a legal value. */
export function isValidGameProps(
  name: string,
  props: unknown
): props is Record<string, string | number> {
  if (!hasOwn(GAME_EVENTS, name)) return false;
  if (typeof props !== "object" || props === null) return false;
  const specs: Record<string, PropSpec> =
    GAME_EVENTS[name as GameEventName].props;
  const given = props as Record<string, unknown>;
  const keys = Object.keys(given);
  if (!keys.every((key) => hasOwn(specs, key))) return false;
  const missingOk = Object.entries(specs).every(
    ([key, spec]) =>
      hasOwn(given, key) || (spec.kind === "enum" && spec.optional === true)
  );
  return missingOk && keys.every((key) => isValidProp(specs[key], given[key]));
}

export function isGameEventName(name: unknown): name is GameEventName {
  return typeof name === "string" && hasOwn(GAME_EVENTS, name);
}

/** Builds the event for `name`, or null if the props break the schema. */
export function buildGameEvent<N extends GameEventName>(
  name: N,
  props: GameEventProps<N>,
  now: Date = new Date()
): GameEvent<N> | null {
  if (!isValidGameProps(name, props)) return null;
  return {
    site: GAME_EVENTS[name].site,
    name,
    props: { ...props },
    day: now.toISOString().slice(0, 10),
  };
}

/** Parses a stored doc's fields; null when anything is off (skip it). */
export function parseGameEvent(data: {
  site?: unknown;
  name?: unknown;
  props?: unknown;
  day?: unknown;
}): GameEvent | null {
  if (!isGameEventName(data.name)) return null;
  if (data.site !== GAME_EVENTS[data.name].site) return null;
  if (typeof data.day !== "string" || !DAY.test(data.day)) return null;
  if (!isValidGameProps(data.name, data.props)) return null;
  return {
    site: GAME_EVENTS[data.name].site,
    name: data.name,
    props: data.props,
    day: data.day,
  };
}

/** Rounds a crash position down to its 50 m bucket (-1 for "no crash"). */
export function crashBucket(x: number | null): number {
  if (x === null || !Number.isFinite(x) || x < 0) return -1;
  return Math.min(
    MAX_CRASH_X,
    Math.floor(x / CRASH_BUCKET_METERS) * CRASH_BUCKET_METERS
  );
}

/** Tenths of the way along a course, clamped to 0 to 10. */
export function tenths(distance: number, total: number): number {
  if (!Number.isFinite(distance) || !(total > 0)) return 0;
  return Math.max(0, Math.min(10, Math.floor((distance / total) * 10)));
}
