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
 *
 * Hints (0.93.0) are the player's to ask for, a tap at a time: a nudge in
 * words (`hint`, which never names the move), then the stored `solution`
 * played on the board a move at a time (0.94.0, `hints.ts`), or all of
 * it; once the last move has been watched the board goes back to the
 * start for the player to do it. The
 * solutions were found once by `solvePuzzle` and are proven by the tests;
 * nothing searches while you play.
 */

import { type PresetMech, newBattle } from "../battle/engine";
import { RULES, SLOTS } from "../battle/cards";
import type {
  Action,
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
  /** Which map it is on: the first set (0.34.0) or the second (0.89.0). */
  set: PuzzleSet;
  /** Two or three words. It never says how. */
  name: string;
  /** The first step of a Hint: points at the idea, never names the move. */
  hint: string;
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
  /** One way to win, the moves as the engine takes them (the Hint's). */
  solution: readonly Action[];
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
 * The second set (0.89.0) carries on from the first: each of its arms
 * opens once the same faction's arm of the first set is done.
 */
export const PUZZLES: readonly PuzzleDef[] = [
  // Barrage the lane that opens two guns, not the one with the big mech.
  {
    id: "b1",
    set: 1,
    name: "Morning Coffee",
    hint: "Your gun can finish a mech, not just start on one.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "lane", lane: 1 } },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "gun", slot: 1 },
      { type: "attack", from: 4, target: { kind: "walker" } },
    ],
  },
  {
    id: "b2",
    set: 1,
    name: "Scrap Day",
    hint: "Two lanes are shut. You have just enough to open both, if nothing is wasted on a mech that was going to fall anyway.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "lane", lane: 0 } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 3, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "gun", slot: 2 },
      { type: "attack", from: 5, target: { kind: "walker" } },
    ],
  },
  {
    id: "b3",
    set: 1,
    name: "Sunday Service",
    hint: "Your smallest mech can start a job the gun finishes.",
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
    solution: [
      { type: "attack", from: 0, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 1, target: { kind: "mech", slot: 4 } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "gun", slot: 0 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "b4",
    set: 1,
    name: "Old Friends",
    hint: "Your Overdrive pays its extra point only on a lane it leaves empty. Get that lane ready first, and remember their front row is Dug In.",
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
    solution: [
      { type: "attack", from: 0, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 4 } },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "gun", slot: 3 },
      { type: "overdrive", lane: 0 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  // The Overcharge belongs on a shot at the Walker.
  {
    id: "r1",
    set: 1,
    name: "Joyride",
    hint: "Some of your mechs have legs. Where they stand decides who can reach the Walker.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 2 } },
      { type: "move", from: 1, to: 0 },
      { type: "move", from: 4, to: 3 },
      { type: "attack", from: 0, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 0 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  // Two sets of legs swap lanes under an All-In.
  {
    id: "r2",
    set: 1,
    name: "Rush Hour",
    hint: "Before anything fires, ask whether everyone is standing in the right lane.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "all" } },
      { type: "move", from: 0, to: 3 },
      { type: "move", from: 1, to: 0 },
      { type: "attack", from: 0, target: { kind: "mech", slot: 3 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  // A Scout spends itself, and the Strider steps into the gap it leaves.
  {
    id: "r3",
    set: 1,
    name: "Bad Neighbours",
    hint: "The card in your hand isn't for the Walker. It's for making room.",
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
    solution: [
      { type: "deploy", card: 1000, slot: 1 },
      { type: "move", from: 3, to: 4 },
      { type: "attack", from: 1, target: { kind: "mech", slot: 4 } },
      { type: "move", from: 0, to: 1 },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 4 },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
    ],
  },
  {
    id: "r4",
    set: 1,
    name: "Stained Glass",
    hint: "Nobody has to survive this turn. A mech that trades itself away still did its job.",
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
    solution: [
      { type: "attack", from: 2, target: { kind: "mech", slot: 2 } },
      { type: "move", from: 1, to: 2 },
      { type: "attack", from: 2, target: { kind: "mech", slot: 2 } },
      { type: "deploy", card: 1000, slot: 2 },
      { type: "gun", slot: 2 },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "walker" } },
    ],
  },
  {
    id: "q1",
    set: 1,
    name: "Bird Watching",
    hint: "Each of their mechs is fragile. Work out which ones are actually in your way.",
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
    solution: [
      { type: "attack", from: 5, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "gun", slot: 3 },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "q2",
    set: 1,
    name: "Quiet Night In",
    hint: "Not every heavy shot belongs on the Walker. One of them is the key for someone else.",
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
    solution: [
      { type: "attack", from: 4, target: { kind: "mech", slot: 1 } },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "gun", slot: 2 },
      { type: "attack", from: 2, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 5, target: { kind: "walker" } },
    ],
  },
  // One Wraith is still unseen; the other needs the lights out.
  {
    id: "q3",
    set: 1,
    name: "Unscheduled Visit",
    hint: "An unseen Wraith ignores their mechs. Count how many of yours can be unseen when they fire.",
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
    solution: [
      { type: "attack", from: 5, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "gun", slot: 0 },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "overdrive" },
      { type: "attack", from: 1, target: { kind: "walker" } },
    ],
  },
  {
    id: "q4",
    set: 1,
    name: "House of Mirrors",
    hint: "Fire what is already hidden first. Save the dark for the ones that need it.",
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
    solution: [
      { type: "attack", from: 5, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "gun", slot: 1 },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "overdrive" },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "o1",
    set: 1,
    name: "Parking Ticket",
    hint: "Your drones don't have to pick the weakest target. Pick the one that blocks the most.",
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
    solution: [
      { type: "attack", from: 4, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "gun", slot: 0 },
      { type: "attack", from: 0, target: { kind: "walker" } },
    ],
  },
  // The gun first, then look: the drones need something to see.
  {
    id: "o2",
    set: 1,
    name: "Exit Interview",
    hint: "Drones only hit what they can see, and something there is still face-down.",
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
    solution: [
      { type: "attack", from: 5, target: { kind: "mech", slot: 2 } },
      { type: "gun", slot: 5 },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "overdrive" },
      { type: "attack", from: 3, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 0, target: { kind: "walker" } },
    ],
  },
  {
    id: "o3",
    set: 1,
    name: "Lost Property",
    hint: "Two of their cards are fakes. The real one has to be seen before anything can touch it.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 3, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 4 },
      { type: "attack", from: 1, target: { kind: "walker" } },
    ],
  },
  // Something has to take the shield off before the Lance.
  {
    id: "o4",
    set: 1,
    name: "Final Notice",
    hint: "Look at what's special about their front mech before you spend your big card on it.",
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
    solution: [
      { type: "attack", from: 0, target: { kind: "mech", slot: 0 } },
      { type: "order", card: 1000, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 3 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  // The middle: two of yours have to fall in the right order first.
  {
    id: "z1",
    set: 1,
    name: "The Long Goodbye",
    hint: "Some of your mechs are worth more as a door than as a gun.",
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
    solution: [
      { type: "attack", from: 1, target: { kind: "mech", slot: 1 } },
      { type: "move", from: 0, to: 1 },
      { type: "attack", from: 1, target: { kind: "mech", slot: 1 } },
      { type: "deploy", card: 1000, slot: 1 },
      { type: "gun", slot: 1 },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "overdrive" },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
    ],
  },
  // The second set (0.89.0): combo and special cards on richer boards,
  // found by scripts/hardpoint-puzzles/search.ts. Same proofs as the first.
  {
    id: "b5",
    set: 2,
    name: "Second Shift",
    hint: "Only one lane is shut, and not by much.",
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
    solution: [
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 3 },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "b6",
    set: 2,
    name: "Small Print",
    hint: "Your weakest gun does more good hitting a mech than hitting the Walker.",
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
    solution: [
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "attack", from: 1, target: { kind: "mech", slot: 1 } },
      { type: "attack", from: 3, target: { kind: "walker" } },
      { type: "gun", slot: 1 },
      { type: "attack", from: 4, target: { kind: "walker" } },
    ],
  },
  {
    id: "b7",
    set: 2,
    name: "Rainy Tuesday",
    hint: "A card that never fires can still make someone else's shot count. Look at who stands in front of the empty slot.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 2 } },
      { type: "deploy", card: 1001, slot: 4 },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "gun", slot: 2 },
      { type: "attack", from: 2, target: { kind: "walker" } },
    ],
  },
  {
    id: "b8",
    set: 2,
    name: "Closing Time",
    hint: "Your Overdrive is ready. Its extra point comes only on a lane it empties.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 1 } },
      { type: "attack", from: 1, target: { kind: "mech", slot: 1 } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 2 } },
      { type: "gun", slot: 5 },
      { type: "overdrive", lane: 2 },
      { type: "attack", from: 2, target: { kind: "walker" } },
    ],
  },
  {
    id: "r5",
    set: 2,
    name: "Wrong Exit",
    hint: "A mech that fires again after a kill wants an easy kill first.",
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
    solution: [
      { type: "attack", from: 3, target: { kind: "mech", slot: 3 } },
      { type: "move", from: 4, to: 3 },
      { type: "attack", from: 5, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 3 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "r6",
    set: 2,
    name: "Spare Change",
    hint: "Their back row is all that stands between two of your guns and the Walker.",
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
    solution: [
      { type: "deploy", card: 1000, slot: 1 },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "attack", from: 1, target: { kind: "mech", slot: 4 } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 3, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 4 },
      { type: "attack", from: 4, target: { kind: "walker" } },
    ],
  },
  {
    id: "r7",
    set: 2,
    name: "Borrowed Time",
    hint: "One of your mechs grows with every shot fired before it. Make it the last to fire.",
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
    solution: [
      { type: "deploy", card: 1000, slot: 2 },
      { type: "attack", from: 1, target: { kind: "mech", slot: 1 } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 3, target: { kind: "mech", slot: 3 } },
      { type: "attack", from: 3, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 5 } },
      { type: "gun", slot: 1 },
      { type: "attack", from: 0, target: { kind: "walker" } },
    ],
  },
  {
    id: "r8",
    set: 2,
    name: "Last Orders",
    hint: "One of your guns wants to go last. Your big hitter wants a clear lane and a little extra.",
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
    solution: [
      { type: "deploy", card: 1000, slot: 5 },
      { type: "order", card: 1001, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 0, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "move", from: 2, to: 1 },
      { type: "gun", slot: 3 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "q5",
    set: 2,
    name: "Pillow Talk",
    hint: "One of yours is meant to go down this turn, and take something with it.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 3, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "gun", slot: 2 },
      { type: "attack", from: 5, target: { kind: "walker" } },
    ],
  },
  {
    id: "q6",
    set: 2,
    name: "Night Bus",
    hint: "One of their mechs is dangerous to touch. Make it safe to touch first.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 3, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "gun", slot: 3 },
      { type: "attack", from: 0, target: { kind: "walker" } },
    ],
  },
  {
    id: "q7",
    set: 2,
    name: "Empty Chairs",
    hint: "The mech in front of yours hits back hard. Let it.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 0, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 3, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
    ],
  },
  {
    id: "q8",
    set: 2,
    name: "Polite Company",
    hint: "Their biggest gun could finish this for you, if it had nothing else to shoot at.",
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
    solution: [
      { type: "order", card: 1001, target: { kind: "mech", slot: 4 } },
      { type: "attack", from: 3, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 0, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 4, target: { kind: "mech", slot: 1 } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "gun", slot: 1 },
      { type: "order", card: 1000, target: { kind: "mech", slot: 4 } },
    ],
  },
  {
    id: "o5",
    set: 2,
    name: "Bad Reception",
    hint: "Your rail gun can reach anything revealed. Use it to open a lane, not on the Walker.",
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
    solution: [
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "mech", slot: 1 } },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "gun", slot: 3 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "o6",
    set: 2,
    name: "Office Party",
    hint: "Look at who stands behind each of their mechs before choosing what your drones take out.",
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
    solution: [
      { type: "attack", from: 5, target: { kind: "mech", slot: 3 } },
      { type: "attack", from: 3, target: { kind: "walker" } },
      { type: "gun", slot: 1 },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
    ],
  },
  {
    id: "o7",
    set: 2,
    name: "Reply All",
    hint: "Your big card does the most good where it frees your biggest shot, not where it kills the most.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 5 } },
      { type: "attack", from: 2, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "walker" } },
      { type: "attack", from: 0, target: { kind: "mech", slot: 1 } },
      { type: "gun", slot: 4 },
      { type: "attack", from: 1, target: { kind: "walker" } },
    ],
  },
  {
    id: "o8",
    set: 2,
    name: "Overtime",
    hint: "Their Loaders make some lanes worse than others. Find the lane worth opening.",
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
    solution: [
      { type: "attack", from: 4, target: { kind: "mech", slot: 4 } },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 5, target: { kind: "mech", slot: 0 } },
      { type: "attack", from: 0, target: { kind: "mech", slot: 3 } },
      { type: "gun", slot: 3 },
      { type: "attack", from: 3, target: { kind: "walker" } },
    ],
  },
  {
    id: "z2",
    set: 2,
    name: "The Last Word",
    hint: "Their front-row Scout has a loaded gun and nobody behind it.",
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
    solution: [
      { type: "order", card: 1000, target: { kind: "mech", slot: 2 } },
      { type: "order", card: 1001, target: { kind: "mech", slot: 2 } },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "gun", slot: 4 },
      { type: "attack", from: 1, target: { kind: "walker" } },
      { type: "attack", from: 4, target: { kind: "walker" } },
      { type: "overdrive" },
      { type: "attack", from: 2, target: { kind: "walker" } },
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
