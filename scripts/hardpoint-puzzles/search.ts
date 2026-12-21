/**
 * Finds puzzle boards (0.89.0): random boards for one faction, kept when
 * their best turn is exactly what the hull will be, the plain AI falls
 * short, and every mech, card and Overdrive of yours is needed for it.
 *
 *   npx jiti scripts/hardpoint-puzzles/search.ts <faction> <tries> <seed> [out.json]
 *
 * Prints the keepers as JSON, hardest last (by how often a random line of
 * play wins). Pick from them by hand into lib/hardpoint/puzzles/puzzles.ts.
 */

import { writeFileSync } from "node:fs";
import { chooseAction } from "../../lib/hardpoint/battle/ai";
import {
  UNITS,
  canDeployAt,
  costOf,
  isCombo,
  isArsenal,
  isUnit,
  poolOf,
} from "../../lib/hardpoint/battle/cards";
import {
  apply,
  applyTrusted,
  legalActions,
} from "../../lib/hardpoint/battle/engine";
import type {
  BattleState,
  CardId,
  FactionId,
  SlotIndex,
  UnitId,
} from "../../lib/hardpoint/battle/types";
import { publicView } from "../../lib/hardpoint/battle/view";
import type { CommanderId } from "../../lib/hardpoint/commander/commanders";
import {
  type PuzzleDef,
  puzzleBattle,
} from "../../lib/hardpoint/puzzles/puzzles";
import { mostDamage } from "../../lib/hardpoint/puzzles/solve";

const FACTION_IDS: FactionId[] = ["brass", "rattlers", "quiet", "overwatch"];
const COMMANDERS: Record<FactionId, CommanderId[]> = {
  brass: ["rook", "odell", "kessra", "vane"],
  rattlers: ["brix", "ratchet", "gristle", "rattle"],
  quiet: ["okoro", "teller", "hollis", "wren"],
  overwatch: ["harrow", "imre", "varga", "pell"],
};
/** Cards that do nothing in a turn that ends the puzzle. */
const USELESS = new Set<CardId>(["scan", "fieldRepair", "flare", "decoy"]);

const [faction, triesArg, seedArg, out, focusArg] = process.argv.slice(2) as [
  FactionId,
  string,
  string,
  string | undefined,
  string | undefined,
];
/** Cards one of which every hand carries (comma-separated), if given. */
const focus = (focusArg ?? "").split(",").filter(Boolean) as CardId[];
const tries = Number(triesArg ?? 200);
let seed = Number(seedArg ?? 1) >>> 0;
function random(): number {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(list: readonly T[]): T =>
  list[Math.floor(random() * list.length)];
const chance = (p: number) => random() < p;

type Cell = PuzzleDef["yours"][0][0];
type Grid = [Cell, Cell, Cell, Cell, Cell, Cell];

/** A combo or special card is three times as likely. */
function weighted(cards: readonly CardId[]): CardId {
  const bag = cards.flatMap((c) =>
    isCombo(c) || isArsenal(c) ? [c, c, c] : [c]
  );
  return pick(bag);
}

function board(units: readonly UnitId[], count: number, isMine: boolean): Grid {
  const grid: Grid = [null, null, null, null, null, null];
  for (let i = 0; i < count; i++) {
    const unit = weighted(units) as UnitId;
    const open = ([0, 1, 2, 3, 4, 5] as SlotIndex[]).filter(
      (s) => !grid[s] && canDeployAt(unit, s)
    );
    if (!open.length) continue;
    const slot = pick(open);
    const def = UNITS[unit];
    const options: { hull?: number; isDown?: boolean; isHeld?: boolean } = {};
    if (def.hull > 1 && chance(0.3)) {
      options.hull = 1 + Math.floor(random() * (def.hull - 1));
    }
    if (isMine && !def.landsFaceUp && chance(faction === "quiet" ? 0.5 : 0.1))
      options.isDown = true;
    if (!isMine && slot < 3 && chance(0.08)) options.isHeld = true;
    grid[slot] = Object.keys(options).length ? [unit, options] : unit;
  }
  return grid;
}

function randomDef(n: number): PuzzleDef {
  const foe = pick(FACTION_IDS);
  const mine = poolOf(faction).filter(
    (c): c is UnitId => isUnit(c) && !USELESS.has(c)
  );
  const theirs = poolOf(foe).filter((c): c is UnitId => isUnit(c));
  const cards = poolOf(faction).filter((c) => !USELESS.has(c));
  const hand = Array.from({ length: pick([0, 1, 1, 2, 2, 2, 3, 3]) }, () =>
    weighted(cards)
  );
  if (focus.length) hand[0] = pick(focus);
  const yours = board(mine, 2 + Math.floor(random() * 4), true);
  const theirGrid = board(theirs, 2 + Math.floor(random() * 4), false);
  return {
    id: `x${n}`,
    set: 2,
    name: `x${n}`,
    // Written by hand, and solved once, when a position is kept.
    hint: "",
    solution: [],
    faction,
    commander: pick(COMMANDERS[foe]),
    foe,
    walker: 99,
    // Enough for the whole hand, or a little short of it.
    power: Math.min(
      6,
      Math.max(
        0,
        hand.reduce((sum, c) => sum + costOf(c), 0) - pick([0, 0, 0, 1, 2])
      )
    ),
    hand,
    hasOverdrive: chance(0.3) || undefined,
    // Back row first for theirs, front first for yours.
    theirs: [
      [theirGrid[3], theirGrid[4], theirGrid[5]],
      [theirGrid[0], theirGrid[1], theirGrid[2]],
    ],
    yours: [
      [yours[0], yours[1], yours[2]],
      [yours[3], yours[4], yours[5]],
    ],
  };
}

function greedy(start: BattleState): BattleState {
  let state = start;
  while (!state.winner) {
    const action = chooseAction(publicView(state, "player"));
    if (action.type === "end") break;
    state = apply(state, action).state;
  }
  return state;
}

/** How often a random line of play wins: low is hard. */
function luck(def: PuzzleDef, runs = 300): number {
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    let state = puzzleBattle(def);
    for (;;) {
      if (state.winner) break;
      const actions = legalActions(state).filter((a) => a.type !== "end");
      if (!actions.length) break;
      state = applyTrusted(state, pick(actions)).state;
    }
    if (state.winner === "player") wins++;
  }
  return wins / runs;
}

const LIMIT = 150_000;
const best = (def: PuzzleDef) =>
  mostDamage(puzzleBattle({ ...def, walker: 99 }), LIMIT);

const without = (def: PuzzleDef): PuzzleDef[] => {
  const variants: PuzzleDef[] = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      if (!def.yours[r][c]) continue;
      const rows = def.yours.map((row) => [...row]) as unknown as [
        [Cell, Cell, Cell],
        [Cell, Cell, Cell],
      ];
      rows[r][c] = null;
      variants.push({ ...def, yours: rows });
    }
  }
  def.hand.forEach((_, i) =>
    variants.push({ ...def, hand: def.hand.filter((__, j) => j !== i) })
  );
  if (def.hasOverdrive) variants.push({ ...def, hasOverdrive: undefined });
  return variants;
};

const keepers: unknown[] = [];
const why = { big: 0, small: 0, greedy: 0, loose: 0 };
const started = Date.now();
for (let n = 0; n < tries; n++) {
  const def = randomDef(n);
  const found = best(def);
  if (!found) {
    why.big++;
    continue;
  }
  if (found.damage < 6 || found.damage > 16 || found.line.length < 4) {
    why.small++;
    continue;
  }
  const puzzle = { ...def, walker: found.damage };
  if (greedy(puzzleBattle(puzzle)).winner) {
    why.greedy++;
    continue;
  }
  let isTight = true;
  for (const v of without(def)) {
    const less = best(v);
    if (!less || less.damage >= found.damage) {
      isTight = false;
      break;
    }
  }
  if (!isTight) {
    why.loose++;
    continue;
  }
  const used = [
    ...def.hand,
    ...def.yours
      .flat()
      .map((c) => (c ? (typeof c === "string" ? c : c[0]) : null)),
  ].filter((c): c is CardId => !!c);
  keepers.push({
    puzzle,
    moves: found.line.length,
    luck: luck(puzzle),
    combo: used.filter(isCombo),
    arsenal: used.filter(isArsenal),
    line: found.line,
  });
  if (out) writeFileSync(out, JSON.stringify(keepers, null, 1));
  console.error(
    `${n}: kept ${keepers.length} (${found.damage} dmg, ${found.line.length} moves) ${Math.round((Date.now() - started) / 1000)}s`
  );
}
console.error(JSON.stringify(why));
const sorted = (keepers as { luck: number }[]).sort((a, b) => b.luck - a.luck);
const json = JSON.stringify(sorted, null, 1);
if (out) writeFileSync(out, json);
else console.log(json);
