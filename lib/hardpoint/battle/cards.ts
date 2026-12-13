import type {
  Board,
  CardSpec,
  Lane,
  SlotIndex,
  UnitId,
  Upgrades,
} from "./types";

/**
 * Which enemy slots a mech can hit. Data, so new units add easily.
 *
 * - `lanes`: its own lane only, or any lane.
 * - `ignoresGuard`: a back slot can be hit even when a front mech guards it.
 *   Otherwise a lane's back slot is hittable only when its front is empty.
 */
export interface Pattern {
  lanes: "own" | "any";
  ignoresGuard: boolean;
}

export interface UnitDef {
  id: UnitId;
  name: string;
  /** For the small board cards, where the full name won't fit. */
  short: string;
  cost: number;
  atk: number;
  hull: number;
  /** `null`: can't attack (and never returns fire). */
  pattern: Pattern | null;
  /** Rough worth for the AI's trades. */
  value: number;
  /** One line for the card's info panel. */
  rule: string;
}

export const UNITS: Record<UnitId, UnitDef> = {
  scout: {
    id: "scout",
    name: "Scout",
    short: "Scout",
    cost: 1,
    atk: 2,
    hull: 2,
    pattern: { lanes: "own", ignoresGuard: false },
    value: 2,
    rule: "Hits the front of its lane, or the back if the front is empty.",
  },
  decoy: {
    id: "decoy",
    name: "Holo Decoy",
    short: "Decoy",
    cost: 1,
    atk: 0,
    hull: 1,
    pattern: null,
    value: 1,
    rule: "A fake. Can't attack, but it looks like a Scout and guards.",
  },
  brawler: {
    id: "brawler",
    name: "Brawler",
    short: "Brawler",
    cost: 3,
    atk: 3,
    hull: 4,
    pattern: { lanes: "own", ignoresGuard: false },
    value: 4,
    rule: "Hits the front of its lane, or the back if nothing guards it.",
  },
  lancer: {
    id: "lancer",
    name: "Lancer",
    short: "Lancer",
    cost: 3,
    atk: 4,
    hull: 2,
    pattern: { lanes: "own", ignoresGuard: true },
    value: 4,
    rule: "Hits either slot of its lane, even past a guard.",
  },
  artillery: {
    id: "artillery",
    name: "Artillery",
    short: "Artillery",
    cost: 5,
    atk: 4,
    hull: 6,
    pattern: { lanes: "any", ignoresGuard: false },
    value: 6,
    rule: "Hits the front of any lane, or the back of an unguarded one.",
  },
};

export const UNIT_IDS = Object.keys(UNITS) as UnitId[];

export const STARTER_DECK: readonly UnitId[] = [
  "scout",
  "scout",
  "scout",
  "decoy",
  "decoy",
  "brawler",
  "brawler",
  "brawler",
  "lancer",
  "lancer",
  "artillery",
  "artillery",
];

/**
 * Upgrade tracks: each step of Guns adds `gunsStep` attack, each step of
 * Plating adds `platingStep` hull, up to `maxSteps` steps per track. A Decoy
 * can't be upgraded (it can't attack and any hit pops it).
 */
export const UPGRADES = {
  gunsStep: 1,
  platingStep: 2,
  maxSteps: 2,
} as const;

export const NO_UPGRADES: Upgrades = { guns: 0, plating: 0 };

export function canUpgrade(unit: UnitId): boolean {
  return UNITS[unit].pattern !== null;
}

/** A card's attack and hull with its upgrades. */
export function statsOf(card: CardSpec): { atk: number; hull: number } {
  const def = UNITS[card.unit];
  return {
    atk: def.atk + card.guns * UPGRADES.gunsStep,
    hull: def.hull + card.plating * UPGRADES.platingStep,
  };
}

/** Rough worth of a card for the AI, upgrades included. */
export function valueOf(card: CardSpec): number {
  return UNITS[card.unit].value + card.guns + card.plating;
}

/** Plain, unupgraded cards. */
export function specsOf(units: readonly UnitId[]): CardSpec[] {
  return units.map((unit) => ({ unit, ...NO_UPGRADES }));
}

/** The tunable numbers of a battle. */
export const RULES = {
  walkerHull: 20,
  startPower: 2,
  maxPower: 6,
  openingHand: 3,
  /** Extra opening cards for the side going second (it skips turn one's draw). */
  secondSideExtra: 1,
  /** Extra power on the second side's first turn. */
  secondSidePower: 1,
  handMax: 6,
  fatigueStart: 2,
  gunDamage: 1,
} as const;

export const SLOTS: readonly SlotIndex[] = [0, 1, 2, 3, 4, 5];
export const LANES: readonly Lane[] = [0, 1, 2];

export function laneOf(slot: SlotIndex): Lane {
  return (slot % 3) as Lane;
}

export function isFront(slot: SlotIndex): boolean {
  return slot < 3;
}

export function frontOf(lane: Lane): SlotIndex {
  return lane as SlotIndex;
}

export function backOf(lane: Lane): SlotIndex {
  return (lane + 3) as SlotIndex;
}

/** Anything that knows which slots are taken (a real or a redacted board). */
export type Occupancy = readonly (object | null)[];

function lanesFor(pattern: Pattern, lane: Lane): readonly Lane[] {
  return pattern.lanes === "own" ? [lane] : LANES;
}

/**
 * Enemy slots a mech with `pattern` standing in `lane` can hit right now.
 * Depends only on which enemy slots are filled, never on what fills them.
 */
export function reachableSlots(
  pattern: Pattern | null,
  lane: Lane,
  enemy: Occupancy
): SlotIndex[] {
  if (!pattern) return [];
  const out: SlotIndex[] = [];
  for (const l of lanesFor(pattern, lane)) {
    const front = frontOf(l);
    const back = backOf(l);
    if (enemy[front]) out.push(front);
    if (enemy[back] && (pattern.ignoresGuard || !enemy[front])) out.push(back);
  }
  return out;
}

/**
 * May bombard the enemy Walker: its own lane holds no enemy mech at all.
 * Own lane for every unit, Artillery included (its reach is for mechs).
 */
export function canBombard(
  pattern: Pattern | null,
  lane: Lane,
  enemy: Occupancy
): boolean {
  if (!pattern) return false;
  return !enemy[frontOf(lane)] && !enemy[backOf(lane)];
}

/** Units sharing a cost: what a face-down card with that cost could be. */
export function unitsCosting(cost: number): UnitId[] {
  return UNIT_IDS.filter((id) => UNITS[id].cost === cost);
}

export type GlyphCell = "hit" | "maybe" | "none";

/**
 * The 3x2 pattern glyph: which enemy cells a unit in `lane` aims at, front
 * row first. "maybe": only when that lane's front is empty.
 */
export function glyphCells(pattern: Pattern | null, lane: Lane): GlyphCell[] {
  const cells: GlyphCell[] = ["none", "none", "none", "none", "none", "none"];
  if (!pattern) return cells;
  for (const l of lanesFor(pattern, lane)) {
    cells[l] = "hit";
    cells[l + 3] = pattern.ignoresGuard ? "hit" : "maybe";
  }
  return cells;
}

export function emptyBoard(): Board {
  return [null, null, null, null, null, null];
}
