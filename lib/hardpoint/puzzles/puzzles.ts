/**
 * The puzzles (0.34.0): a fixed board and hand each, and one turn to bring
 * their Walker down. Their Walker's hull is exactly the most damage the
 * position can do, so nothing may be wasted and the order is everything.
 *
 * They sit on a small map: four arms, one per faction you play, each
 * easiest first, meeting at one last puzzle in the middle. Pure data;
 * `puzzleBattle` builds the battle. Every position was found by a search
 * that keeps only the ones the plain AI (which hits the hardest thing it
 * can) falls short on, and `__tests__/puzzles.test.ts` proves each one
 * still solves after a card changes. A name never hints at the way.
 */

import { type PresetMech, newBattle } from "../battle/engine";
import { RULES, SLOTS } from "../battle/cards";
import type {
  BattleState,
  CardId,
  FactionId,
  Side,
  UnitId,
} from "../battle/types";
import type { CommanderId } from "../commander/commanders";

interface CellOptions {
  /** Damaged: its hull now. */
  hull?: number;
  /** Face-down to the other side. */
  isDown?: boolean;
  /** Holding the line: the first hit does nothing. */
  isHeld?: boolean;
}

/** A slot: empty, a mech, or a mech with something about it. */
type Cell = null | UnitId | readonly [UnitId, CellOptions];
type Row = readonly [Cell, Cell, Cell];

export interface PuzzleDef {
  id: string;
  /** Two or three words. It never says how. */
  name: string;
  /** Who you play as. */
  faction: FactionId;
  /** Whose Walker it is. */
  commander: CommanderId;
  /** Their faction, when its trait matters as theirs. */
  foe: FactionId;
  /** Their Walker's hull: the most this position can do. */
  walker: number;
  power: number;
  hand: readonly CardId[];
  /** Your Overdrive is ready (no puzzle has one unless it needs it). */
  hasOverdrive?: boolean;
  /** Their board as you see it: back row first. */
  theirs: readonly [Row, Row];
  /** Yours: front row first. */
  yours: readonly [Row, Row];
}

/** Each arm of the map, from its open end in. */
export const PUZZLE_ARMS: readonly FactionId[] = [
  "brass",
  "rattlers",
  "quiet",
  "overwatch",
];

/** How many puzzles an arm has. */
export const ARM_LENGTH = 4;

/** Arms in order, easiest first, then the one in the middle. */
export const PUZZLES: readonly PuzzleDef[] = [
  // Barrage the lane that opens two guns, not the one with the big mech.
  {
    id: "b1",
    name: "Morning Coffee",
    faction: "brass",
    commander: "okoro",
    foe: "quiet",
    walker: 8,
    power: 4,
    hand: ["barrage"],
    theirs: [
      [null, null, null],
      [null, "shade", "decoy"],
    ],
    yours: [
      [["brawler", { hull: 2 }], null, "cathedral"],
      [null, "mortar", ["militia", { hull: 1 }]],
    ],
  },
  {
    id: "b2",
    name: "Scrap Day",
    faction: "brass",
    commander: "brix",
    foe: "rattlers",
    walker: 9,
    power: 4,
    hand: ["barrage"],
    theirs: [
      [null, null, null],
      [["brawler", { hull: 2 }], null, "lancer"],
    ],
    yours: [
      [null, null, ["cathedral", { hull: 1 }]],
      ["artillery", "mortar", ["brawler", { hull: 2 }]],
    ],
  },
  {
    id: "b3",
    name: "Sunday Service",
    faction: "brass",
    commander: "wren",
    foe: "quiet",
    walker: 6,
    power: 0,
    hand: [],
    theirs: [
      [null, "militia", null],
      ["militia", null, "decoy"],
    ],
    yours: [
      ["militia", "cathedral", null],
      ["artillery", ["artillery", { hull: 4 }], null],
    ],
  },
  {
    id: "b4",
    name: "Old Friends",
    faction: "brass",
    commander: "vane",
    foe: "brass",
    walker: 8,
    power: 0,
    hand: [],
    hasOverdrive: true,
    theirs: [
      [["bulwark", { hull: 3 }], ["brawler", { hull: 3 }], "militia"],
      ["militia", null, null],
    ],
    yours: [
      ["cathedral", ["artillery", { hull: 4 }], null],
      ["mortar", "militia", "artillery"],
    ],
  },
  // The Overcharge belongs on a shot at the Walker.
  {
    id: "r1",
    name: "Joyride",
    faction: "rattlers",
    commander: "harrow",
    foe: "overwatch",
    walker: 13,
    power: 1,
    hand: ["overcharge"],
    theirs: [
      [null, null, null],
      ["hunterKiller", "picket", null],
    ],
    yours: [
      [null, "strider", "brawler"],
      [null, "wrecker", "scout"],
    ],
  },
  // Two sets of legs swap lanes under an All-In.
  {
    id: "r2",
    name: "Rush Hour",
    faction: "rattlers",
    commander: "varga",
    foe: "overwatch",
    walker: 12,
    power: 5,
    hand: ["allIn"],
    theirs: [
      [["brawler", { isDown: true }], "dronebay", null],
      [null, null, null],
    ],
    yours: [
      ["wrecker", "strider", "lancer"],
      [null, null, null],
    ],
  },
  // A Scout spends itself, and the Strider steps into the gap it leaves.
  {
    id: "r3",
    name: "Bad Neighbours",
    faction: "rattlers",
    commander: "pell",
    foe: "overwatch",
    walker: 11,
    power: 1,
    hand: ["scout"],
    theirs: [
      [["brawler", { isDown: true }], "brawler", null],
      [null, null, null],
    ],
    yours: [
      [["strider", { hull: 1 }], null, "scout"],
      ["wrecker", null, "militia"],
    ],
  },
  {
    id: "r4",
    name: "Stained Glass",
    faction: "rattlers",
    commander: "rook",
    foe: "brass",
    walker: 6,
    power: 1,
    hand: ["scout"],
    theirs: [
      ["mortar", ["brawler", { hull: 2 }], null],
      [null, null, ["cathedral", { hull: 4 }]],
    ],
    yours: [
      [null, ["wrecker", { hull: 2 }], ["strider", { hull: 2 }]],
      [null, null, ["brawler", { hull: 3 }]],
    ],
  },
  {
    id: "q1",
    name: "Bird Watching",
    faction: "quiet",
    commander: "harrow",
    foe: "overwatch",
    walker: 8,
    power: 0,
    hand: [],
    theirs: [
      [["picket", { hull: 1 }], null, null],
      [null, null, ["picket", { hull: 1 }]],
    ],
    yours: [
      ["shade", null, ["brawler", { hull: 1 }]],
      [["stalker", { hull: 1 }], null, ["militia", { hull: 1 }]],
    ],
  },
  {
    id: "q2",
    name: "Quiet Night In",
    faction: "quiet",
    commander: "brix",
    foe: "rattlers",
    walker: 5,
    power: 0,
    hand: [],
    theirs: [
      [null, null, "wrecker"],
      [
        ["wrecker", { hull: 1 }],
        ["scout", { hull: 1 }],
        ["scout", { hull: 1 }],
      ],
    ],
    yours: [
      [null, "shade", "shade"],
      [null, ["militia", { hull: 1 }], ["stalker", { hull: 1 }]],
    ],
  },
  // One Wraith is still unseen; the other needs the lights out.
  {
    id: "q3",
    name: "Unscheduled Visit",
    faction: "quiet",
    commander: "varga",
    foe: "overwatch",
    walker: 8,
    power: 0,
    hand: [],
    hasOverdrive: true,
    theirs: [
      [null, ["hunterKiller", { hull: 2 }], ["dronebay", { hull: 1 }]],
      [["spotter", { hull: 1 }], null, null],
    ],
    yours: [
      ["brawler", "wraith", ["shade", { isDown: true }]],
      [null, null, ["wraith", { isDown: true }]],
    ],
  },
  {
    id: "q4",
    name: "House of Mirrors",
    faction: "quiet",
    commander: "okoro",
    foe: "quiet",
    walker: 10,
    power: 0,
    hand: [],
    hasOverdrive: true,
    theirs: [
      ["stalker", null, null],
      [null, "decoy", ["militia", { hull: 1 }]],
    ],
    yours: [
      [["wraith", { hull: 1 }], null, ["shade", { hull: 3, isDown: true }]],
      ["wraith", ["shade", { hull: 2, isDown: true }], "militia"],
    ],
  },
  {
    id: "o1",
    name: "Parking Ticket",
    faction: "overwatch",
    commander: "brix",
    foe: "rattlers",
    walker: 4,
    power: 0,
    hand: [],
    theirs: [
      [null, null, ["strider", { hull: 1 }]],
      ["wrecker", null, null],
    ],
    yours: [
      ["spotter", null, "picket"],
      [null, ["hunterKiller", { hull: 1 }], ["militia", { hull: 1 }]],
    ],
  },
  // The gun first, then look: the drones need something to see.
  {
    id: "o2",
    name: "Exit Interview",
    faction: "overwatch",
    commander: "rattle",
    foe: "rattlers",
    walker: 6,
    power: 0,
    hand: [],
    hasOverdrive: true,
    theirs: [
      [null, ["scout", { hull: 2 }], ["scout", { hull: 2 }]],
      [["strider", { isDown: true }], null, ["wrecker", { hull: 1 }]],
    ],
    yours: [
      ["brawler", null, "brawler"],
      ["dronebay", null, "picket"],
    ],
  },
  {
    id: "o3",
    name: "Lost Property",
    faction: "overwatch",
    commander: "wren",
    foe: "quiet",
    walker: 5,
    power: 1,
    hand: ["flare"],
    theirs: [
      [null, "decoy", ["brawler", { isDown: true }]],
      [null, null, "decoy"],
    ],
    yours: [
      [null, "brawler", "militia"],
      ["dronebay", null, "picket"],
    ],
  },
  // Something has to take the shield off before the Lance.
  {
    id: "o4",
    name: "Final Notice",
    faction: "overwatch",
    commander: "rook",
    foe: "brass",
    walker: 6,
    power: 6,
    hand: ["orbitalLance"],
    theirs: [
      ["militia", null, "militia"],
      [["brawler", { hull: 3, isHeld: true }], null, null],
    ],
    yours: [
      ["hunterKiller", "spotter", "picket"],
      ["brawler", null, "militia"],
    ],
  },
  // The middle: two of yours have to fall in the right order first.
  {
    id: "z1",
    name: "The Long Goodbye",
    faction: "rattlers",
    commander: "kessra",
    foe: "brass",
    walker: 12,
    power: 1,
    hand: ["scout"],
    hasOverdrive: true,
    theirs: [
      [null, null, null],
      ["brawler", "brawler", ["artillery", { hull: 2 }]],
    ],
    yours: [
      [["strider", { hull: 1 }], "scout", null],
      [null, "lancer", null],
    ],
  },
];

/** The last one, in the middle of the map. */
export const LAST_PUZZLE = PUZZLES[PUZZLES.length - 1].id;

export function isPuzzleId(v: unknown): v is string {
  return typeof v === "string" && PUZZLES.some((p) => p.id === v);
}

export function puzzleById(id: string): PuzzleDef {
  const found = PUZZLES.find((p) => p.id === id);
  if (!found) throw new Error(`No puzzle ${id}`);
  return found;
}

/** An arm's puzzles, from its open end in. */
export function armOf(faction: FactionId): readonly PuzzleDef[] {
  const at = PUZZLE_ARMS.indexOf(faction) * ARM_LENGTH;
  return PUZZLES.slice(at, at + ARM_LENGTH);
}

/** What opens `id`: the one before it on its arm, or (last) every arm's end. */
export function puzzlesBefore(id: string): readonly string[] {
  if (id === LAST_PUZZLE) {
    return PUZZLE_ARMS.map((f) => armOf(f)[ARM_LENGTH - 1].id);
  }
  const at = PUZZLES.findIndex((p) => p.id === id);
  return at % ARM_LENGTH === 0 ? [] : [PUZZLES[at - 1].id];
}

export type PuzzleState = "solved" | "open" | "shut";

/** Where a puzzle stands, for someone who has solved `solved`. */
export function puzzleState(
  id: string,
  solved: readonly string[]
): PuzzleState {
  if (solved.includes(id)) return "solved";
  return puzzlesBefore(id).every((p) => solved.includes(p)) ? "open" : "shut";
}

/** Their Walker's place on its hull bar: full, whatever the puzzle's hull. */
const YOUR_WALKER = { ready: 8, plain: 14 } as const;

function presets(rows: readonly [Row, Row], isBackFirst: boolean) {
  const cells = isBackFirst
    ? [...rows[1], ...rows[0]]
    : [...rows[0], ...rows[1]];
  return SLOTS.flatMap((slot): (PresetMech & CellOptions)[] => {
    const cell = cells[slot];
    if (!cell) return [];
    const [unit, options] = typeof cell === "string" ? [cell, {}] : cell;
    return [{ ...options, slot, unit, revealed: !options.isDown }];
  });
}

/** The battle a puzzle starts from: your turn, theirs never comes. */
export function puzzleBattle(puzzle: PuzzleDef): BattleState {
  const boards = {
    player: presets(puzzle.yours, false),
    enemy: presets(puzzle.theirs, true),
  };
  const state = newBattle(PUZZLES.indexOf(puzzle) + 1, {
    // Just enough to deal: no deck is left, and the hands are set below.
    decks: {
      player: Array<CardId>(RULES.openingHand).fill("militia"),
      enemy: Array<CardId>(RULES.openingHand + RULES.secondSideExtra).fill(
        "militia"
      ),
    },
    factions: { player: puzzle.faction, enemy: puzzle.foe },
    walkerHull: { player: RULES.walkerHull, enemy: puzzle.walker },
    boards,
  });
  const { player, enemy } = state.sides;
  player.walker = puzzle.hasOverdrive ? YOUR_WALKER.ready : YOUR_WALKER.plain;
  if (!puzzle.hasOverdrive) player.overdriveOff = true;
  enemy.overdriveOff = true;
  player.power = puzzle.power;
  player.maxPower = puzzle.power;
  player.hand = puzzle.hand.map((unit, i) => ({ uid: 1000 + i, unit }));
  enemy.hand = [];
  for (const side of ["player", "enemy"] as Side[]) {
    for (const preset of boards[side]) {
      const mech = state.sides[side].board[preset.slot];
      if (mech && preset.isHeld) mech.shielded = true;
    }
  }
  return state;
}
