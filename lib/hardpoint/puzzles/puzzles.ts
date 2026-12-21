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
  /** Which map it is on: the first set (0.34.0) or the second (0.88.0). */
  set: PuzzleSet;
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

/** The maps, in order. */
export type PuzzleSet = 1 | 2;
export const PUZZLE_SETS: readonly PuzzleSet[] = [1, 2];

/** Each arm of the map, from its open end in. */
export const PUZZLE_ARMS: readonly FactionId[] = [
  "brass",
  "rattlers",
  "quiet",
  "overwatch",
];

/** How many puzzles an arm has, on either map. */
export const ARM_LENGTH = 4;

/**
 * Each set: its arms in order, easiest first, then the one in the middle.
 * The second set (0.88.0) carries on from the first: each of its arms
 * opens once the same faction's arm of the first set is done.
 */
export const PUZZLES: readonly PuzzleDef[] = [
  // Barrage the lane that opens two guns, not the one with the big mech.
  {
    id: "b1",
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
    set: 1,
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
  // The second set (0.88.0): combo and special cards on richer boards,
  // found by scripts/hardpoint-puzzles/search.ts. Same proofs as the first.
  {
    id: "b5",
    set: 2,
    name: "Second Shift",
    faction: "brass",
    commander: "okoro",
    foe: "quiet",
    walker: 8,
    power: 0,
    hand: [],
    theirs: [
      [["knife", { hull: 1 }], "knife", null],
      [null, null, null],
    ],
    yours: [
      ["cathedral", null, "brawler"],
      ["breacher", null, "grudge"],
    ],
  },
  {
    id: "b6",
    set: 2,
    name: "Small Print",
    faction: "brass",
    commander: "imre",
    foe: "overwatch",
    walker: 6,
    power: 0,
    hand: [],
    theirs: [
      [null, null, "railGun"],
      [null, ["hunterKiller", { hull: 2 }], null],
    ],
    yours: [
      ["artillery", ["grudge", { hull: 3 }], null],
      [["breacher", { hull: 2 }], "grudge", null],
    ],
  },
  {
    id: "b7",
    set: 2,
    name: "Rainy Tuesday",
    faction: "brass",
    commander: "gristle",
    foe: "rattlers",
    walker: 8,
    power: 3,
    hand: ["rangingShot", "loader"],
    theirs: [
      ["militia", null, null],
      ["chainGun", null, "militia"],
    ],
    yours: [
      [null, "grudge", "artillery"],
      [null, null, "loader"],
    ],
  },
  {
    id: "b8",
    set: 2,
    name: "Closing Time",
    faction: "brass",
    commander: "brix",
    foe: "rattlers",
    walker: 6,
    power: 1,
    hand: ["rangingShot"],
    hasOverdrive: true,
    theirs: [
      ["scavenger", null, "wrecker"],
      ["chainGun", "chainGun", "chainGun"],
    ],
    yours: [
      [null, ["militia", { isDown: true }], "cathedral"],
      [null, "artillery", "grudge"],
    ],
  },
  {
    id: "r5",
    set: 2,
    name: "Wrong Exit",
    faction: "rattlers",
    commander: "pell",
    foe: "overwatch",
    walker: 8,
    power: 0,
    hand: [],
    theirs: [
      ["fireControl", null, ["dronebay", { hull: 1 }]],
      [null, "railGun", null],
    ],
    yours: [
      [null, null, null],
      [["ripsaw", { hull: 2 }], "wrecker", "ripsaw"],
    ],
  },
  {
    id: "r6",
    set: 2,
    name: "Spare Change",
    faction: "rattlers",
    commander: "vane",
    foe: "brass",
    walker: 10,
    power: 5,
    hand: ["scavenger"],
    theirs: [
      [null, "loader", "mortar"],
      [null, null, null],
    ],
    yours: [
      ["militia", null, "scavenger"],
      ["militia", "wrecker", "scout"],
    ],
  },
  {
    id: "r7",
    set: 2,
    name: "Borrowed Time",
    faction: "rattlers",
    commander: "hollis",
    foe: "quiet",
    walker: 10,
    power: 2,
    hand: ["scavenger"],
    theirs: [
      ["stalker", "knife", "sleeper"],
      [null, "knife", "stalker"],
    ],
    yours: [
      [["chainGun", { isDown: true }], ["chainGun", { isDown: true }], null],
      ["ripsaw", null, ["militia", { hull: 1 }]],
    ],
  },
  {
    id: "r8",
    set: 2,
    name: "Last Orders",
    faction: "rattlers",
    commander: "ratchet",
    foe: "rattlers",
    walker: 12,
    power: 5,
    hand: ["scavenger", "overcharge"],
    theirs: [
      [["scavenger", { hull: 1 }], "ripsaw", null],
      ["lancer", "militia", "scavenger"],
    ],
    yours: [
      ["lancer", null, "wrecker"],
      [["chainGun", { hull: 2 }], null, null],
    ],
  },
  {
    id: "q5",
    set: 2,
    name: "Pillow Talk",
    faction: "quiet",
    commander: "wren",
    foe: "quiet",
    walker: 7,
    power: 1,
    hand: ["rigged"],
    theirs: [
      [null, null, "brawler"],
      [null, null, ["militia", { hull: 1 }]],
    ],
    yours: [
      [null, ["brawler", { isDown: true }], "stalker"],
      [
        ["stalker", { hull: 1, isDown: true }],
        ["sleeper", { hull: 2 }],
        "sleeper",
      ],
    ],
  },
  {
    id: "q6",
    set: 2,
    name: "Night Bus",
    faction: "quiet",
    commander: "ratchet",
    foe: "rattlers",
    walker: 8,
    power: 1,
    hand: ["emp"],
    theirs: [
      [["scavenger", { hull: 1 }], null, "ripsaw"],
      ["scavenger", null, null],
    ],
    yours: [
      [["brawler", { isDown: true }], null, ["knife", { isDown: true }]],
      [
        ["wraith", { hull: 1, isDown: true }],
        ["sleeper", { isDown: true }],
        ["stalker", { isDown: true }],
      ],
    ],
  },
  {
    id: "q7",
    set: 2,
    name: "Empty Chairs",
    faction: "quiet",
    commander: "teller",
    foe: "quiet",
    walker: 11,
    power: 1,
    hand: ["rigged"],
    theirs: [
      [null, null, "brawler"],
      ["shade", null, "militia"],
    ],
    yours: [
      [
        "militia",
        ["shade", { hull: 3, isDown: true }],
        ["wraith", { isDown: true }],
      ],
      [["sleeper", { isDown: true }], ["sleeper", { isDown: true }], null],
    ],
  },
  {
    id: "q8",
    set: 2,
    name: "Polite Company",
    faction: "quiet",
    commander: "harrow",
    foe: "overwatch",
    walker: 9,
    power: 3,
    hand: ["turncoat", "emp"],
    theirs: [
      [null, "railGun", "spotter"],
      ["fireControl", ["picket", { hull: 1, isHeld: true }], null],
    ],
    yours: [
      [["knife", { isDown: true }], null, "stalker"],
      ["shade", "sleeper", ["brawler", { isDown: true }]],
    ],
  },
  {
    id: "o5",
    set: 2,
    name: "Bad Reception",
    faction: "overwatch",
    commander: "varga",
    foe: "overwatch",
    walker: 7,
    power: 0,
    hand: [],
    theirs: [
      ["picket", null, null],
      [null, "fireControl", null],
    ],
    yours: [
      [null, ["spotter", { isDown: true }], ["brawler", { hull: 2 }]],
      [["fireControl", { hull: 2 }], "railGun", null],
    ],
  },
  {
    id: "o6",
    set: 2,
    name: "Office Party",
    faction: "overwatch",
    commander: "brix",
    foe: "rattlers",
    walker: 8,
    power: 0,
    hand: [],
    theirs: [
      [["wrecker", { hull: 2 }], null, null],
      [null, "scavenger", null],
    ],
    yours: [
      [null, ["fireControl", { hull: 1 }], null],
      [["railGun", { hull: 2 }], ["brawler", { hull: 2 }], "dronebay"],
    ],
  },
  {
    id: "o7",
    set: 2,
    name: "Reply All",
    faction: "overwatch",
    commander: "okoro",
    foe: "quiet",
    walker: 10,
    power: 6,
    hand: ["orbitalLance"],
    theirs: [
      ["sleeper", ["militia", { hull: 1 }], "shade"],
      [null, ["sleeper", { hull: 1 }], null],
    ],
    yours: [
      ["hunterKiller", ["railGun", { hull: 3, isDown: true }], "fireControl"],
      [null, null, ["railGun", { hull: 1 }]],
    ],
  },
  {
    id: "o8",
    set: 2,
    name: "Overtime",
    faction: "overwatch",
    commander: "odell",
    foe: "brass",
    walker: 10,
    power: 0,
    hand: [],
    theirs: [
      ["loader", "loader", ["loader", { hull: 2 }]],
      ["breacher", null, "cathedral"],
    ],
    yours: [
      ["picket", "railGun", null],
      ["railGun", ["dronebay", { hull: 2 }], ["dronebay", { hull: 2 }]],
    ],
  },
  {
    id: "z2",
    set: 2,
    name: "The Last Word",
    faction: "quiet",
    commander: "rattle",
    foe: "rattlers",
    walker: 13,
    power: 3,
    hand: ["emp", "turncoat"],
    hasOverdrive: true,
    theirs: [
      [null, ["strider", { hull: 1 }], null],
      [null, null, ["scout", { hull: 1 }]],
    ],
    yours: [
      [
        "knife",
        ["sleeper", { hull: 1, isDown: true }],
        ["wraith", { hull: 1 }],
      ],
      [null, ["sleeper", { isDown: true }], null],
    ],
  },
];

/** The one in the middle of a set's map: the last of it. */
export function middleOf(set: PuzzleSet): string {
  const own = PUZZLES.filter((p) => p.set === set);
  return own[own.length - 1].id;
}

/** The first set's middle (0.34.0). */
export const LAST_PUZZLE = middleOf(1);

export function isPuzzleId(v: unknown): v is string {
  return typeof v === "string" && PUZZLES.some((p) => p.id === v);
}

export function puzzleById(id: string): PuzzleDef {
  const found = PUZZLES.find((p) => p.id === id);
  if (!found) throw new Error(`No puzzle ${id}`);
  return found;
}

/** A set's puzzles: its arms in order, then its middle. */
export function setOf(set: PuzzleSet): readonly PuzzleDef[] {
  return PUZZLES.filter((p) => p.set === set);
}

/** An arm's puzzles, from its open end in. */
export function armOf(
  faction: FactionId,
  set: PuzzleSet = 1
): readonly PuzzleDef[] {
  const at = PUZZLE_ARMS.indexOf(faction) * ARM_LENGTH;
  return setOf(set).slice(at, at + ARM_LENGTH);
}

/**
 * What opens `id`: the one before it on its arm; for the first of a
 * second-set arm, the end of that arm in the first set; for a middle,
 * every arm's end of its set.
 */
export function puzzlesBefore(id: string): readonly string[] {
  const { set } = puzzleById(id);
  if (id === middleOf(set)) {
    return PUZZLE_ARMS.map((f) => armOf(f, set)[ARM_LENGTH - 1].id);
  }
  const own = setOf(set);
  const at = own.findIndex((p) => p.id === id);
  if (at % ARM_LENGTH !== 0) return [own[at - 1].id];
  if (set === 1) return [];
  const arm = armOf(own[at].faction, (set - 1) as PuzzleSet);
  return [arm[ARM_LENGTH - 1].id];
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
