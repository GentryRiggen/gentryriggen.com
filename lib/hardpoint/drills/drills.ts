/**
 * The Proving Grounds (0.16.0): six training drills after the faction
 * pick. Each of the first five is a short battle against an 8-hull Walker
 * whose deck is scripted (a fixed board, opening hand and draw order), so
 * the naive line loses and the lesson wins. The sixth, Graduation, is a
 * full battle against your nemesis faction's lieutenant.
 *
 * Nothing here is ever shown as advice: a drill has a name and its
 * commander's taunt, and what it teaches lives only in these comments.
 * Pure data; `drillMatch` builds the battle.
 */

import { newBattle, type PresetMech } from "../battle/engine";
import type { CardId, FactionId } from "../battle/types";
import { type CommanderId, commanderById } from "../commander/commanders";
import { STARTER_BY_FACTION } from "../deck/presets";
import { MIN_CLEARANCE, fitDeck } from "../deck/tiers";
import type { Match } from "../match";
import { COUNTERED_BY } from "../ranked/career";
import { LIEUTENANTS } from "../ranked/ranks";

export type DrillId =
  "teeth" | "openDoor" | "wall" | "ghosts" | "bluff" | "graduation";

export const DRILL_IDS: readonly DrillId[] = [
  "teeth",
  "openDoor",
  "wall",
  "ghosts",
  "bluff",
  "graduation",
];

/** How many drills there are (the last is Graduation). */
export const DRILL_COUNT = DRILL_IDS.length;

/** The numbers every scripted drill shares. */
export const DRILL_RULES = {
  /** Their Walker in a scripted drill. */
  enemyWalker: 8,
  /** Yours: short too, so a drill is over in a minute or two. */
  playerWalker: 14,
  /**
   * Graduation's lieutenant: as sloppy as the ladder's first rank, with a
   * smaller Walker than it (shown on its hull bar, like every handicap).
   */
  graduationWalker: 12,
  /**
   * And sloppier than the ladder's sloppiest (3): Graduation is against
   * the faction that counters yours.
   */
  graduationNoise: 5,
} as const;

/** A scripted drill's enemy: what stands on the board, then the deck. */
interface DrillScript {
  board: readonly PresetMech[];
  /** Top first: the first four are their opening hand. */
  deck: readonly CardId[];
  /** Your deck, top first (the first three are your opening hand). */
  player: (faction: FactionId) => readonly CardId[];
}

export interface DrillDef {
  id: DrillId;
  /** "Open Door". */
  name: string;
  /** Who runs it; Graduation's is your nemesis's lieutenant. */
  commander: CommanderId | null;
  /**
   * The commander's in-character taunt on the title card. Never a hint at
   * your move.
   */
  taunt: string;
  /** Null for Graduation: both sides play their real decks. */
  script: DrillScript | null;
}

/** A faction's own card for a drill, by faction. */
type PerFaction = Readonly<Record<FactionId, readonly CardId[]>>;

function withOwn(
  own: PerFaction,
  before: readonly CardId[],
  after: readonly CardId[]
): (faction: FactionId) => CardId[] {
  return (faction) => [...before, ...own[faction], ...after];
}

export const DRILLS: readonly DrillDef[] = [
  // Teeth: a Brawler up front. What you hit, hits back.
  {
    id: "teeth",
    name: "Teeth",
    commander: "varga",
    taunt: "Bring whatever you like. Bring a mop for after.",
    script: {
      board: [{ slot: 1, unit: "brawler", revealed: true }],
      deck: [
        "decoy",
        "decoy",
        "militia",
        "decoy",
        "brawler",
        "decoy",
        "militia",
        "decoy",
      ],
      player: () => [
        "militia",
        "militia",
        "brawler",
        "militia",
        "brawler",
        "fieldRepair",
        "militia",
        "brawler",
        "militia",
        "flare",
        "militia",
        "brawler",
      ],
    },
  },
  // Open Door: leave a lane empty and they bombard through it every turn.
  // Cover your lanes, and punish theirs.
  {
    id: "openDoor",
    name: "Open Door",
    commander: "brix",
    taunt: "Knock knock. Actually, never mind. I'll let myself in.",
    script: {
      board: [],
      deck: [
        "scout",
        "militia",
        "scout",
        "decoy",
        "militia",
        "scout",
        "decoy",
        "militia",
      ],
      player: () => [
        "militia",
        "militia",
        "brawler",
        "militia",
        "brawler",
        "militia",
        "fieldRepair",
        "militia",
        "brawler",
        "militia",
        "flare",
        "militia",
      ],
    },
  },
  // The Wall: Artillery behind a guard. Guards, and what ignores them.
  {
    id: "wall",
    name: "The Wall",
    commander: "rook",
    taunt: "Walls, guns, then more walls. I'm very traditional.",
    script: {
      board: [
        { slot: 1, unit: "bulwark", revealed: true },
        { slot: 4, unit: "artillery", revealed: true, hull: 4 },
      ],
      deck: [
        "decoy",
        "decoy",
        "decoy",
        "militia",
        "decoy",
        "decoy",
        "militia",
        "decoy",
      ],
      player: withOwn(
        {
          brass: ["barrage", "mortar", "barrage"],
          rattlers: ["lancer", "militia", "lancer"],
          quiet: ["stalker", "militia", "stalker"],
          overwatch: ["spotter", "dronebay", "dronebay"],
        },
        ["militia", "brawler"],
        [
          "militia",
          "brawler",
          "militia",
          "fieldRepair",
          "militia",
          "brawler",
          "militia",
        ]
      ),
    },
  },
  // Ghosts: Stalkers chip you from lanes that look empty. Flare and pings.
  {
    id: "ghosts",
    name: "Ghosts",
    commander: "okoro",
    taunt: "Empty lanes. Empty board. Nothing to worry about at all.",
    script: {
      board: [
        { slot: 0, unit: "stalker" },
        { slot: 2, unit: "stalker" },
      ],
      deck: [
        "decoy",
        "decoy",
        "militia",
        "decoy",
        "stalker",
        "decoy",
        "decoy",
        "militia",
      ],
      player: withOwn(
        {
          brass: ["barrage", "bulwark"],
          rattlers: ["scout", "scout"],
          quiet: ["stalker", "emp"],
          overwatch: ["spotter", "scan"],
        },
        ["flare", "militia", "militia"],
        [
          "brawler",
          "flare",
          "militia",
          "brawler",
          "militia",
          "fieldRepair",
          "militia",
          "brawler",
        ]
      ),
    },
  },
  // The Bluff: three face-down cards, one of them a 1-cost Decoy. Read
  // face-down costs.
  {
    id: "bluff",
    name: "The Bluff",
    commander: "okoro",
    taunt: "Three cards. Two are real. Probably. Maybe none.",
    script: {
      board: [
        { slot: 0, unit: "brawler" },
        { slot: 1, unit: "decoy" },
        { slot: 2, unit: "bulwark" },
      ],
      deck: [
        "decoy",
        "decoy",
        "decoy",
        "decoy",
        "militia",
        "decoy",
        "decoy",
        "decoy",
      ],
      player: () => [
        "militia",
        "militia",
        "brawler",
        "militia",
        "militia",
        "brawler",
        "flare",
        "militia",
        "fieldRepair",
        "militia",
        "brawler",
        "militia",
      ],
    },
  },
  // Graduation: a full battle against your nemesis's lieutenant.
  {
    id: "graduation",
    name: "Graduation",
    commander: null,
    taunt: "",
    script: null,
  },
];

export function drillById(id: DrillId): DrillDef {
  const found = DRILLS.find((d) => d.id === id);
  if (!found) throw new Error(`No drill ${id}`);
  return found;
}

/** "Drill 2: Open Door". */
export function drillTitle(index: number): string {
  const drill = DRILLS[index];
  return drill ? `Drill ${index + 1}: ${drill.name}` : "";
}

/** Your nemesis to start with: the faction that counters yours. */
export function nemesisOf(faction: FactionId): FactionId {
  return COUNTERED_BY[faction];
}

/** Who runs drill `index` for a player of `faction`. */
export function drillCommander(index: number, faction: FactionId): CommanderId {
  return DRILLS[index]?.commander ?? LIEUTENANTS[nemesisOf(faction)];
}

/** What the drill's commander says on its title card. */
export function drillTaunt(index: number, faction: FactionId): string {
  const drill = DRILLS[index];
  if (drill?.taunt) return drill.taunt;
  return commanderById(drillCommander(index, faction)).taunt;
}

/**
 * Drill `index` for a player of `faction`, as a match: a scripted drill
 * plays both decks in order with no traits on their side, the commander
 * as sharp as the AI can be; Graduation plays your starter against the
 * lieutenant's deck at a Recruit's par (Clearance 1, 0.19.0), sloppy and
 * on a smaller Walker.
 */
export function drillMatch(
  seed: number,
  index: number,
  faction: FactionId
): Match {
  const drill = DRILLS[index] ?? DRILLS[0];
  const commander = drillCommander(index, faction);
  const them = commanderById(commander);
  const script = drill.script;
  const at = DRILL_IDS.indexOf(drill.id);
  if (!script) {
    const mine = [...STARTER_BY_FACTION[faction].cards];
    const theirs = fitDeck(them.deck, them.faction, MIN_CLEARANCE);
    return {
      commander,
      slot: faction,
      mode: "drill",
      drill: at,
      noise: DRILL_RULES.graduationNoise,
      decks: { player: mine, enemy: theirs },
      battle: newBattle(seed >>> 0, {
        decks: { player: mine, enemy: theirs },
        factions: { player: faction, enemy: them.faction },
        walkerHull: { enemy: DRILL_RULES.graduationWalker },
        steady: { player: true },
        noOverdrive: true,
      }),
    };
  }
  const mine = [...script.player(faction)];
  const theirs = [...script.deck];
  return {
    commander,
    slot: faction,
    mode: "drill",
    drill: at,
    noise: 0,
    decks: { player: mine, enemy: theirs },
    battle: newBattle(seed >>> 0, {
      decks: { player: mine, enemy: theirs },
      factions: { player: faction, enemy: null },
      walkerHull: {
        player: DRILL_RULES.playerWalker,
        enemy: DRILL_RULES.enemyWalker,
      },
      ordered: { player: true, enemy: true },
      boards: { enemy: script.board },
      noOverdrive: true,
    }),
  };
}
