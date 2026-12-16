/**
 * The lessons of training (0.49.0): pure data, read by ./drills.ts. Each is
 * one enemy habit in two fights, the problem (played again as the rematch)
 * and the twist, set up for each faction you may train as, since each has
 * its own cards to answer it with.
 *
 * The numbers were found by playing: thousands of short fights between bots
 * for every faction, keeping the setups where the plain deck usually loses,
 * the answer turns it around and another card doesn't. `lessons.sim.test.ts`
 * (sims lane) holds them to it, so a card or rule change that breaks one
 * fails there: search for a new setup, don't loosen the test.
 *
 * What a lesson is about is only ever said here, never in the game.
 */

import type { PresetMech } from "../battle/engine";
import type { CardId, FactionId } from "../battle/types";
import type { CommanderId } from "../commander/commanders";
import type { LessonStage } from "./progress";

export type LessonId = "rush" | "wall" | "bluff" | "ghosts";

export interface FightSetup {
  yourHull: number;
  theirHull: number;
  /** How much the commander misjudges (`Commander.noise`). */
  noise: number;
  /** Their faction's trait is on. */
  hasTrait: boolean;
  deck: readonly CardId[];
  /** Their mechs already standing. */
  board: readonly PresetMech[];
}

export interface LessonSalvage {
  /** The card that turns the fight around. */
  answer: CardId;
  /**
   * What lies beside it: the first two, unless you have already salvaged
   * one, then the next.
   */
  others: readonly CardId[];
}

export interface LessonDef {
  id: LessonId;
  name: string;
  commander: CommanderId;
  /** What they say on each fight's title card: gloating, never a hint. */
  taunts: Readonly<Record<Exclude<LessonStage, "switch">, string>>;
  salvage: Readonly<Record<FactionId, LessonSalvage>>;
  fights: Readonly<
    Record<FactionId, { problem: FightSetup; twist: FightSetup }>
  >;
}

function deckOf(counts: Partial<Record<CardId, number>>): CardId[] {
  return (Object.entries(counts) as [CardId, number][]).flatMap(([id, n]) =>
    Array.from({ length: n }, () => id)
  );
}

/**
 * The deck you start training with: plain mechs and two of your faction's
 * own ideas, and none of its answers.
 */

export const PLAIN_DECK: Readonly<Record<FactionId, readonly CardId[]>> = {
  brass: deckOf({
    brawler: 2,
    breacher: 2,
    loader: 1,
    militia: 2,
    rangingShot: 1,
  }),
  rattlers: deckOf({
    brawler: 2,
    chainGun: 2,
    getaway: 1,
    militia: 2,
    overcharge: 1,
  }),
  quiet: deckOf({ brawler: 2, knife: 2, militia: 2, rigged: 1, turncoat: 1 }),
  overwatch: deckOf({ brawler: 2, dronebay: 2, fireControl: 2, militia: 2 }),
};

export const LESSONS: readonly LessonDef[] = [
  // Cheap mechs in every lane before you have put down two. What answers it
  // is something that trades well every turn, not something big.
  {
    id: "rush",
    name: "The Rush",
    commander: "brix",
    taunts: {
      problem: "Count my mechs. Take your time. Oh, too late.",
      rematch: "Back for seconds? I've been stacking scrap all day.",
      twist: "You again! Fine. This time I brought the big pile.",
    },
    salvage: {
      brass: {
        answer: "mortar",
        others: [
          "fieldRepair",
          "artillery",
          "flare",
          "brawler",
          "militia",
          "breacher",
          "loader",
          "rangingShot",
        ],
      },
      rattlers: {
        answer: "strider",
        others: [
          "fieldRepair",
          "getaway",
          "flare",
          "brawler",
          "militia",
          "overcharge",
          "chainGun",
          "ripsaw",
        ],
      },
      quiet: {
        answer: "shade",
        others: [
          "fieldRepair",
          "decoy",
          "flare",
          "brawler",
          "militia",
          "turncoat",
          "rigged",
          "knife",
        ],
      },
      overwatch: {
        answer: "picket",
        others: [
          "fieldRepair",
          "railGun",
          "flare",
          "brawler",
          "militia",
          "rerun",
          "dronebay",
          "fireControl",
        ],
      },
    },
    fights: {
      brass: {
        problem: {
          yourHull: 8,
          theirHull: 6,
          noise: 2,
          hasTrait: false,
          deck: deckOf({ militia: 2, scavenger: 1, scout: 2, strider: 4 }),
          board: [{ slot: 1, unit: "militia" }],
        },
        twist: {
          yourHull: 15,
          theirHull: 5,
          noise: 2.5,
          hasTrait: false,
          deck: deckOf({ brawler: 2, militia: 3, strider: 4 }),
          board: [
            { slot: 0, unit: "brawler" },
            { slot: 1, unit: "militia" },
            { slot: 2, unit: "militia" },
          ],
        },
      },
      rattlers: {
        problem: {
          yourHull: 11,
          theirHull: 7,
          noise: 2,
          hasTrait: false,
          deck: deckOf({ militia: 4, scavenger: 2, scout: 1, strider: 2 }),
          board: [],
        },
        twist: {
          yourHull: 16,
          theirHull: 5,
          noise: 3,
          hasTrait: false,
          deck: deckOf({ brawler: 1, lancer: 6, militia: 3, strider: 1 }),
          board: [
            { slot: 0, unit: "militia" },
            { slot: 1, unit: "lancer" },
            { slot: 2, unit: "militia" },
          ],
        },
      },
      quiet: {
        problem: {
          yourHull: 14,
          theirHull: 5,
          noise: 1,
          hasTrait: false,
          deck: deckOf({ militia: 2, scavenger: 2, scout: 4 }),
          board: [
            { slot: 0, unit: "militia" },
            { slot: 2, unit: "militia" },
          ],
        },
        twist: {
          yourHull: 15,
          theirHull: 6,
          noise: 2,
          hasTrait: false,
          deck: deckOf({ brawler: 2, militia: 5, strider: 1 }),
          board: [
            { slot: 0, unit: "brawler" },
            { slot: 1, unit: "militia" },
            { slot: 2, unit: "militia" },
          ],
        },
      },
      overwatch: {
        problem: {
          yourHull: 11,
          theirHull: 5,
          noise: 0.5,
          hasTrait: false,
          deck: deckOf({ militia: 2, scavenger: 5, strider: 1 }),
          board: [{ slot: 1, unit: "scout" }],
        },
        twist: {
          yourHull: 16,
          theirHull: 5,
          noise: 0,
          hasTrait: false,
          deck: deckOf({
            brawler: 1,
            lancer: 2,
            militia: 4,
            scout: 1,
            strider: 2,
          }),
          board: [
            { slot: 0, unit: "militia" },
            { slot: 1, unit: "militia" },
            { slot: 2, unit: "brawler" },
          ],
        },
      },
    },
  },
  // Artillery behind a Bulwark: hitting the front does nothing. What answers
  // it reaches past the plate. The twist has more walls than you have answers.
  {
    id: "wall",
    name: "The Wall",
    commander: "rook",
    taunts: {
      problem: "Walls, guns, then more walls. I'm very traditional.",
      rematch: "Same wall. Same guns. I polished the bolts.",
      twist: "I built another one. Masonry is a passion.",
    },
    salvage: {
      brass: {
        answer: "barrage",
        others: [
          "flare",
          "brawler",
          "fieldRepair",
          "militia",
          "artillery",
          "breacher",
          "loader",
          "rangingShot",
        ],
      },
      rattlers: {
        answer: "lancer",
        others: [
          "flare",
          "militia",
          "fieldRepair",
          "brawler",
          "getaway",
          "overcharge",
          "chainGun",
          "ripsaw",
        ],
      },
      quiet: {
        answer: "emp",
        others: [
          "flare",
          "brawler",
          "fieldRepair",
          "militia",
          "decoy",
          "turncoat",
          "rigged",
          "knife",
        ],
      },
      overwatch: {
        answer: "tripwire",
        others: [
          "flare",
          "brawler",
          "fieldRepair",
          "militia",
          "rerun",
          "railGun",
          "dronebay",
          "fireControl",
        ],
      },
    },
    fights: {
      brass: {
        problem: {
          yourHull: 14,
          theirHull: 6,
          noise: 0.5,
          hasTrait: true,
          deck: deckOf({ artillery: 4, bulwark: 3, loader: 1, mortar: 2 }),
          board: [
            { slot: 1, unit: "bulwark", revealed: true },
            { slot: 4, unit: "artillery", revealed: true },
          ],
        },
        twist: {
          yourHull: 12,
          theirHull: 5,
          noise: 0,
          hasTrait: false,
          deck: deckOf({
            artillery: 2,
            bulwark: 4,
            loader: 2,
            militia: 2,
            mortar: 1,
          }),
          board: [
            { slot: 0, unit: "bulwark", revealed: true },
            { slot: 2, unit: "bulwark", revealed: true },
            { slot: 4, unit: "artillery" },
          ],
        },
      },
      rattlers: {
        problem: {
          yourHull: 16,
          theirHull: 9,
          noise: 1,
          hasTrait: true,
          deck: deckOf({ artillery: 3, bulwark: 3, loader: 3 }),
          board: [
            { slot: 1, unit: "bulwark", revealed: true },
            { slot: 4, unit: "artillery", revealed: true },
          ],
        },
        twist: {
          yourHull: 12,
          theirHull: 5,
          noise: 0,
          hasTrait: true,
          deck: deckOf({
            artillery: 2,
            bulwark: 4,
            loader: 2,
            militia: 3,
            mortar: 1,
          }),
          board: [
            { slot: 0, unit: "bulwark", revealed: true },
            { slot: 2, unit: "bulwark", revealed: true },
            { slot: 5, unit: "artillery" },
          ],
        },
      },
      quiet: {
        problem: {
          yourHull: 9,
          theirHull: 7,
          noise: 1,
          hasTrait: true,
          deck: deckOf({
            artillery: 3,
            bulwark: 2,
            grudge: 1,
            loader: 2,
            militia: 1,
            mortar: 1,
          }),
          board: [
            { slot: 1, unit: "bulwark", revealed: true },
            { slot: 4, unit: "artillery", revealed: true },
          ],
        },
        twist: {
          yourHull: 10,
          theirHull: 6,
          noise: 0,
          hasTrait: false,
          deck: deckOf({
            artillery: 2,
            bulwark: 4,
            loader: 2,
            militia: 2,
            mortar: 2,
          }),
          board: [
            { slot: 0, unit: "bulwark", revealed: true },
            { slot: 2, unit: "bulwark", revealed: true },
            { slot: 3, unit: "mortar" },
            { slot: 5, unit: "mortar" },
          ],
        },
      },
      overwatch: {
        problem: {
          yourHull: 7,
          theirHull: 7,
          noise: 1,
          hasTrait: true,
          deck: deckOf({
            artillery: 2,
            bulwark: 3,
            grudge: 2,
            loader: 3,
            mortar: 1,
          }),
          board: [
            { slot: 1, unit: "bulwark", revealed: true },
            { slot: 4, unit: "artillery", revealed: true },
          ],
        },
        twist: {
          yourHull: 7,
          theirHull: 8,
          noise: 1,
          hasTrait: true,
          deck: deckOf({ artillery: 3, bulwark: 3, militia: 2, mortar: 4 }),
          board: [
            { slot: 0, unit: "bulwark", revealed: true },
            { slot: 2, unit: "bulwark", revealed: true },
            { slot: 4, unit: "artillery" },
          ],
        },
      },
    },
  },
  // Face-down cards you spend your best shots on. What answers it makes a
  // guess cheap. In the twist, some of the 1s are real.
  {
    id: "bluff",
    name: "The Bluff",
    commander: "okoro",
    taunts: {
      problem: "Three cards. Two are real. Probably. Maybe none.",
      rematch: "Ready to guess again? I do love an audience.",
      twist: "New trick tonight. Nothing up my sleeve. Promise.",
    },
    salvage: {
      brass: {
        answer: "bulwark",
        others: [
          "rangingShot",
          "militia",
          "fieldRepair",
          "flare",
          "brawler",
          "artillery",
          "breacher",
          "loader",
        ],
      },
      rattlers: {
        answer: "scavenger",
        others: [
          "flare",
          "fieldRepair",
          "brawler",
          "militia",
          "getaway",
          "overcharge",
          "chainGun",
          "ripsaw",
        ],
      },
      quiet: {
        answer: "sleeper",
        others: [
          "turncoat",
          "decoy",
          "fieldRepair",
          "flare",
          "brawler",
          "militia",
          "rigged",
          "knife",
        ],
      },
      overwatch: {
        answer: "spotter",
        others: [
          "rerun",
          "militia",
          "fieldRepair",
          "flare",
          "brawler",
          "railGun",
          "dronebay",
          "fireControl",
        ],
      },
    },
    fights: {
      brass: {
        problem: {
          yourHull: 10,
          theirHull: 5,
          noise: 2,
          hasTrait: false,
          deck: deckOf({
            brawler: 2,
            decoy: 3,
            knife: 2,
            militia: 2,
            sleeper: 2,
          }),
          board: [
            { slot: 0, unit: "decoy" },
            { slot: 2, unit: "brawler" },
          ],
        },
        twist: {
          yourHull: 13,
          theirHull: 5,
          noise: 2,
          hasTrait: true,
          deck: deckOf({
            brawler: 3,
            decoy: 2,
            knife: 2,
            militia: 2,
            sleeper: 3,
          }),
          board: [
            { slot: 0, unit: "militia" },
            { slot: 1, unit: "decoy" },
            { slot: 2, unit: "sleeper" },
          ],
        },
      },
      rattlers: {
        problem: {
          yourHull: 10,
          theirHull: 7,
          noise: 0,
          hasTrait: false,
          deck: deckOf({
            brawler: 5,
            decoy: 4,
            militia: 1,
            shade: 1,
            sleeper: 1,
          }),
          board: [],
        },
        twist: {
          yourHull: 11,
          theirHull: 6,
          noise: 1,
          hasTrait: true,
          deck: deckOf({
            brawler: 2,
            decoy: 2,
            knife: 1,
            militia: 2,
            sleeper: 2,
          }),
          board: [
            { slot: 0, unit: "militia" },
            { slot: 1, unit: "decoy" },
            { slot: 2, unit: "sleeper" },
          ],
        },
      },
      quiet: {
        problem: {
          yourHull: 12,
          theirHull: 5,
          noise: 0,
          hasTrait: false,
          deck: deckOf({
            brawler: 3,
            decoy: 4,
            militia: 1,
            shade: 1,
            sleeper: 1,
          }),
          board: [
            { slot: 0, unit: "decoy" },
            { slot: 2, unit: "brawler" },
          ],
        },
        twist: {
          yourHull: 8,
          theirHull: 5,
          noise: 0,
          hasTrait: true,
          deck: deckOf({ decoy: 3, knife: 1, militia: 4, sleeper: 3 }),
          board: [
            { slot: 0, unit: "militia" },
            { slot: 1, unit: "decoy" },
            { slot: 2, unit: "sleeper" },
          ],
        },
      },
      overwatch: {
        problem: {
          yourHull: 7,
          theirHull: 5,
          noise: 0,
          hasTrait: false,
          deck: deckOf({
            brawler: 2,
            decoy: 4,
            knife: 1,
            militia: 1,
            sleeper: 1,
          }),
          board: [
            { slot: 0, unit: "decoy" },
            { slot: 1, unit: "brawler" },
            { slot: 2, unit: "decoy" },
          ],
        },
        twist: {
          yourHull: 7,
          theirHull: 5,
          noise: 0,
          hasTrait: false,
          deck: deckOf({
            brawler: 1,
            decoy: 2,
            knife: 2,
            militia: 2,
            sleeper: 2,
          }),
          board: [
            { slot: 0, unit: "decoy" },
            { slot: 1, unit: "sleeper" },
            { slot: 2, unit: "militia" },
          ],
        },
      },
    },
  },
  // Stalkers firing from lanes that look empty. What answers it doesn't need
  // to see them. The twist puts Decoys among them.
  {
    id: "ghosts",
    name: "Ghosts",
    commander: "okoro",
    taunts: {
      problem: "Empty lanes. Empty board. Nothing to worry about at all.",
      rematch: "Still empty! Look at all this lovely nothing.",
      twist: "Some of them are fakes. Some of the fakes are fakes.",
    },
    salvage: {
      brass: {
        answer: "grudge",
        others: [
          "flare",
          "militia",
          "fieldRepair",
          "artillery",
          "loader",
          "rangingShot",
          "brawler",
          "breacher",
        ],
      },
      rattlers: {
        answer: "scout",
        others: [
          "flare",
          "militia",
          "fieldRepair",
          "brawler",
          "getaway",
          "overcharge",
          "chainGun",
          "ripsaw",
        ],
      },
      quiet: {
        answer: "stalker",
        others: [
          "flare",
          "rigged",
          "fieldRepair",
          "brawler",
          "militia",
          "decoy",
          "turncoat",
          "knife",
        ],
      },
      overwatch: {
        answer: "scan",
        others: [
          "flare",
          "brawler",
          "fieldRepair",
          "militia",
          "rerun",
          "railGun",
          "dronebay",
          "fireControl",
        ],
      },
    },
    fights: {
      brass: {
        problem: {
          yourHull: 14,
          theirHull: 5,
          noise: 2,
          hasTrait: false,
          deck: deckOf({
            decoy: 1,
            knife: 2,
            militia: 2,
            shade: 1,
            stalker: 3,
          }),
          board: [
            { slot: 3, unit: "stalker" },
            { slot: 5, unit: "stalker" },
          ],
        },
        twist: {
          yourHull: 8,
          theirHull: 5,
          noise: 1,
          hasTrait: false,
          deck: deckOf({
            decoy: 3,
            knife: 2,
            militia: 2,
            shade: 2,
            stalker: 2,
          }),
          board: [
            { slot: 0, unit: "stalker" },
            { slot: 1, unit: "decoy" },
          ],
        },
      },
      rattlers: {
        problem: {
          yourHull: 10,
          theirHull: 7,
          noise: 1,
          hasTrait: false,
          deck: deckOf({
            brawler: 2,
            decoy: 2,
            militia: 1,
            shade: 1,
            stalker: 3,
          }),
          board: [
            { slot: 0, unit: "stalker" },
            { slot: 2, unit: "stalker" },
          ],
        },
        twist: {
          yourHull: 11,
          theirHull: 10,
          noise: 2,
          hasTrait: true,
          deck: deckOf({ decoy: 3, knife: 1, shade: 3, stalker: 2 }),
          board: [
            { slot: 0, unit: "decoy" },
            { slot: 4, unit: "stalker" },
          ],
        },
      },
      quiet: {
        problem: {
          yourHull: 7,
          theirHull: 6,
          noise: 2,
          hasTrait: false,
          deck: deckOf({
            brawler: 3,
            knife: 3,
            militia: 1,
            shade: 1,
            stalker: 3,
          }),
          board: [{ slot: 1, unit: "stalker" }],
        },
        twist: {
          yourHull: 7,
          theirHull: 5,
          noise: 0.5,
          hasTrait: true,
          deck: deckOf({
            decoy: 3,
            knife: 2,
            militia: 1,
            shade: 2,
            stalker: 2,
          }),
          board: [
            { slot: 0, unit: "decoy" },
            { slot: 1, unit: "stalker" },
            { slot: 2, unit: "decoy" },
          ],
        },
      },
      overwatch: {
        problem: {
          yourHull: 12,
          theirHull: 7,
          noise: 2,
          hasTrait: true,
          deck: deckOf({ knife: 3, shade: 2, stalker: 5 }),
          board: [
            { slot: 3, unit: "stalker" },
            { slot: 4, unit: "stalker" },
            { slot: 5, unit: "stalker" },
          ],
        },
        twist: {
          yourHull: 7,
          theirHull: 5,
          noise: 0.5,
          hasTrait: true,
          deck: deckOf({
            decoy: 3,
            knife: 2,
            militia: 1,
            shade: 4,
            stalker: 2,
          }),
          board: [
            { slot: 0, unit: "decoy" },
            { slot: 4, unit: "stalker" },
          ],
        },
      },
    },
  },
];

/**
 * Switched sides (0.50.0): after Ghosts you fly Okoro's own deck, with his
 * faction's trait, and he has to make do with plain mechs and a few Flares. The same fight
 * whoever you train as: it is about how it feels from over there.
 */
export const SWITCHED: FightSetup & {
  faction: FactionId;
  /** The deck you walked off with. */
  yours: readonly CardId[];
  taunt: string;
} = {
  faction: "quiet",
  yours: deckOf({ decoy: 3, knife: 2, militia: 2, shade: 2, stalker: 4 }),
  taunt: "Is that my deck? Give it back. I need it to be me.",
  yourHull: 12,
  theirHull: 8,
  noise: 0.5,
  hasTrait: false,
  deck: deckOf({ brawler: 3, flare: 3, lancer: 3, militia: 3, scout: 2 }),
  board: [{ slot: 1, unit: "brawler" }],
};

/**
 * Graduation by whom you face: your nemesis's lieutenant, mixing two of the
 * habits you have met, against your whole starter.
 */

export const GRADUATION: Readonly<Record<FactionId, FightSetup>> = {
  brass: {
    yourHull: 16,
    theirHull: 14,
    noise: 1,
    hasTrait: true,
    deck: deckOf({
      artillery: 3,
      brawler: 2,
      bulwark: 3,
      loader: 2,
      militia: 5,
      mortar: 1,
    }),
    board: [],
  },
  rattlers: {
    yourHull: 16,
    theirHull: 9,
    noise: 1,
    hasTrait: true,
    deck: deckOf({ brawler: 3, lancer: 4, militia: 8 }),
    board: [],
  },
  quiet: {
    yourHull: 16,
    theirHull: 6,
    noise: 2,
    hasTrait: true,
    deck: deckOf({
      brawler: 2,
      decoy: 3,
      knife: 3,
      militia: 1,
      shade: 2,
      sleeper: 1,
      stalker: 5,
    }),
    board: [],
  },
  overwatch: {
    yourHull: 16,
    theirHull: 8,
    noise: 3,
    hasTrait: true,
    deck: deckOf({
      brawler: 6,
      dronebay: 2,
      fireControl: 5,
      militia: 2,
      picket: 3,
      spotter: 1,
    }),
    board: [],
  },
};
