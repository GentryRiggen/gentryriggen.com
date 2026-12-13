import type {
  Board,
  CardId,
  CardSpec,
  Doctrine,
  Lane,
  OrderId,
  SlotIndex,
  Track,
  UnitId,
  Upgrades,
} from "./types";

/**
 * Which enemy slots a mech can hit. Data, so new units add easily.
 *
 * - `lanes`: its own lane only, or any lane.
 * - `ignoresGuard`: a back slot can be hit even when a front mech guards it.
 *   Otherwise a lane's back slot is hittable only when its front is empty.
 * - `revealedOnly`: only mechs face-up to it (the Drone Bay's drones).
 * - `bombards`: may fire at the enemy Walker through a clear lane.
 * - `remote`: its shots can't be answered by return fire (drones aren't
 *   the bay).
 */
export interface Pattern {
  lanes: "own" | "any";
  ignoresGuard: boolean;
  revealedOnly: boolean;
  bombards: boolean;
  remote: boolean;
}

/**
 * What a mech does the moment it is deployed:
 * - "lane": shows every enemy mech in its lane (the Spotter).
 * - "stealth": shows any Stalker in its lane (the Scout's ping).
 */
export type DeployScan = "lane" | "stealth";

export interface UnitDef {
  kind: "mech";
  id: UnitId;
  name: string;
  /** Which doctrine it belongs to, for deck building (0.12.0). */
  doctrine: Doctrine;
  /** For the small board cards, where the full name won't fit. */
  short: string;
  cost: number;
  atk: number;
  hull: number;
  /** `null`: can't attack (and never returns fire). */
  pattern: Pattern | null;
  /** Where it may be deployed: any empty slot, or the back row only. */
  deploy: "any" | "back";
  /**
   * Truly hidden until revealed: the opponent sees an empty slot (no cost),
   * and firing doesn't give it away. A Scout's ping, a Spotter, being hit
   * or bumped into reveals it.
   */
  stealth: boolean;
  scan: DeployScan | null;
  /**
   * Legs built in (the Strider): once a turn it may step one slot, by the
   * move rules.
   */
  legs: boolean;
  /** Rough worth for the AI's trades. */
  value: number;
  /** One line for the card's info panel. */
  rule: string;
}

/** The usual shapes, so each unit only spells out what is different. */
const LANE: Pattern = {
  lanes: "own",
  ignoresGuard: false,
  revealedOnly: false,
  bombards: true,
  remote: false,
};
const PLAIN = {
  kind: "mech",
  deploy: "any",
  stealth: false,
  scan: null,
  legs: false,
} as const;

export const UNITS: Record<UnitId, UnitDef> = {
  scout: {
    id: "scout",
    doctrine: "assault",
    name: "Scout",
    short: "Scout",
    cost: 1,
    atk: 2,
    hull: 2,
    pattern: LANE,
    ...PLAIN,
    scan: "stealth",
    value: 2,
    rule: "Hits the front of its lane, or an open back. Pings for Stalkers.",
  },
  decoy: {
    id: "decoy",
    doctrine: "shadow",
    name: "Holo Decoy",
    short: "Decoy",
    cost: 1,
    atk: 0,
    hull: 1,
    pattern: null,
    ...PLAIN,
    value: 1,
    rule: "A fake. Can't attack, but it looks like a Scout and guards.",
  },
  spotter: {
    id: "spotter",
    doctrine: "siege",
    name: "Spotter",
    short: "Spotter",
    cost: 2,
    // 1 attack until 0.7.0: even played well, a deck with Spotters lost
    // about 30% to the starter deck in the sims.
    atk: 2,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    scan: "lane",
    value: 2.5,
    rule: "Deployed, shows every enemy mech in its lane. Hits like a Scout.",
  },
  stalker: {
    id: "stalker",
    doctrine: "shadow",
    name: "Stalker",
    short: "Stalker",
    cost: 2,
    atk: 3,
    hull: 2,
    pattern: { ...LANE, ignoresGuard: true },
    ...PLAIN,
    stealth: true,
    value: 3.5,
    rule: "Unseen by the enemy, even when it fires. Hits its lane past guards.",
  },
  strider: {
    id: "strider",
    doctrine: "assault",
    name: "Strider",
    short: "Strider",
    cost: 2,
    atk: 2,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    legs: true,
    value: 2.8,
    rule: "Legs built in: steps one slot a turn. Hits like a Scout.",
  },
  brawler: {
    id: "brawler",
    doctrine: "neutral",
    name: "Brawler",
    short: "Brawler",
    cost: 3,
    atk: 3,
    hull: 4,
    pattern: LANE,
    ...PLAIN,
    value: 4,
    rule: "Hits the front of its lane, or the back if nothing guards it.",
  },
  lancer: {
    id: "lancer",
    doctrine: "assault",
    name: "Lancer",
    short: "Lancer",
    cost: 3,
    atk: 4,
    hull: 2,
    pattern: { ...LANE, ignoresGuard: true },
    ...PLAIN,
    value: 4,
    rule: "Hits either slot of its lane, even past a guard.",
  },
  dronebay: {
    id: "dronebay",
    doctrine: "siege",
    name: "Drone Bay",
    short: "Drones",
    cost: 4,
    // 1/3 in the first cut and 2/3 in 0.6.0: the sims had it the weakest
    // card by far, then still a drag on any deck.
    atk: 2,
    hull: 4,
    pattern: {
      lanes: "any",
      ignoresGuard: true,
      revealedOnly: true,
      bombards: false,
      remote: true,
    },
    ...PLAIN,
    deploy: "back",
    value: 4,
    rule: "Back row. Drones hit any revealed mech, no hit back, no Walker.",
  },
  artillery: {
    id: "artillery",
    doctrine: "siege",
    name: "Artillery",
    short: "Artillery",
    cost: 5,
    atk: 4,
    hull: 6,
    pattern: { ...LANE, lanes: "any" },
    ...PLAIN,
    value: 6,
    rule: "Hits the front of any lane, or the back of an unguarded one.",
  },
};

export const UNIT_IDS = Object.keys(UNITS) as UnitId[];

/**
 * What an order aims at:
 * - "enemyLane": one enemy lane (both its slots).
 * - "enemyMech": one revealed enemy mech that can still fire.
 * - "ownMech": one of your mechs.
 * - "ownMechOrWalker": one of your mechs, or your Walker.
 */
export type OrderAim =
  "enemyLane" | "enemyMech" | "ownMech" | "ownMechOrWalker";

export interface OrderDef {
  kind: "order";
  id: OrderId;
  name: string;
  /** Which doctrine it belongs to, for deck building (0.12.0). */
  doctrine: Doctrine;
  short: string;
  cost: number;
  aim: OrderAim;
  /** Rough worth, for recruit picks (the AI scores each play on its own). */
  value: number;
  /** One line for the card and the info panel. */
  rule: string;
  /** A few words for the small card face. */
  blurb: string;
}

/** The tunable numbers of the orders. */
export const ORDER_RULES = {
  scanDraw: 1,
  repairMech: 4,
  repairWalker: 3,
  overchargeAtk: 2,
  /** 1 in the first cut: the sims had a Barrage worth far less than a Brawler. */
  barrageDamage: 2,
} as const;

/**
 * Orders (0.9.0): one-shot tactics. Played from the hand for power at a
 * legal target, they resolve at once and go to the discard pile, face-up
 * for both sides. They can't be upgraded.
 */
export const ORDERS: Record<OrderId, OrderDef> = {
  scan: {
    kind: "order",
    id: "scan",
    doctrine: "shadow",
    name: "Scan",
    short: "Scan",
    cost: 1,
    aim: "enemyLane",
    value: 2,
    rule: `Shows every enemy mech in a lane, Stalkers too. Draw ${ORDER_RULES.scanDraw} card.`,
    blurb: "Show a lane, draw 1",
  },
  emp: {
    kind: "order",
    id: "emp",
    doctrine: "shadow",
    name: "EMP",
    short: "EMP",
    cost: 2,
    aim: "enemyMech",
    value: 3,
    rule: "A revealed enemy mech can't fire, step or hit back till its next turn ends.",
    blurb: "Jam a revealed mech",
  },
  fieldRepair: {
    kind: "order",
    id: "fieldRepair",
    doctrine: "neutral",
    name: "Field Repair",
    short: "Repair",
    cost: 2,
    aim: "ownMechOrWalker",
    value: 2.5,
    rule: `Up to ${ORDER_RULES.repairMech} hull back on a mech of yours, or ${ORDER_RULES.repairWalker} on your Walker.`,
    blurb: `+${ORDER_RULES.repairMech} mech or +${ORDER_RULES.repairWalker} Walker`,
  },
  overcharge: {
    kind: "order",
    id: "overcharge",
    doctrine: "assault",
    name: "Overcharge",
    short: "Overch.",
    cost: 1,
    aim: "ownMech",
    value: 2,
    rule: `A ready mech of yours hits +${ORDER_RULES.overchargeAtk} harder on its next shot this turn.`,
    blurb: `+${ORDER_RULES.overchargeAtk} attack, one shot`,
  },
  barrage: {
    kind: "order",
    id: "barrage",
    doctrine: "siege",
    name: "Barrage",
    short: "Barrage",
    cost: 3,
    aim: "enemyLane",
    value: 3.5,
    rule: `${ORDER_RULES.barrageDamage} damage to every enemy mech in a lane, hidden ones too.`,
    blurb: `${ORDER_RULES.barrageDamage} damage to a lane`,
  },
};

export const ORDER_IDS = Object.keys(ORDERS) as OrderId[];

/** Every card there is: mechs, then orders. */
export const CARD_IDS: readonly CardId[] = [...UNIT_IDS, ...ORDER_IDS];

export function isOrder(id: CardId): id is OrderId {
  return Object.prototype.hasOwnProperty.call(ORDERS, id);
}

export function isUnit(id: CardId): id is UnitId {
  return Object.prototype.hasOwnProperty.call(UNITS, id);
}

/** A card's definition, mech or order. */
export function cardDef(id: CardId): UnitDef | OrderDef {
  return isOrder(id) ? ORDERS[id] : UNITS[id];
}

/** The doctrines, in the order the deck builder shows them. */
export const DOCTRINES: readonly Doctrine[] = [
  "assault",
  "shadow",
  "siege",
  "neutral",
];

export const DOCTRINE_NAMES: Readonly<Record<Doctrine, string>> = {
  assault: "Assault",
  shadow: "Shadow",
  siege: "Siege",
  neutral: "Neutral",
};

/**
 * What a deck must be (0.12.0): exactly `size` cards, at most `maxCopies`
 * of any one card, from at most `maxDoctrines` doctrines (Neutral cards
 * don't count).
 */
export const DECK_RULES = {
  size: 15,
  maxCopies: 2,
  maxDoctrines: 2,
} as const;

/** A card's doctrine. */
export function doctrineOf(id: CardId): Doctrine {
  return cardDef(id).doctrine;
}

/** What a card costs to play. */
export function costOf(id: CardId): number {
  return cardDef(id).cost;
}

/**
 * The player's first deck. One Scan took a Decoy's place in 0.9.0 (the
 * sims had the two about level; the Scan gives a new player an order to
 * try from the first battle).
 */
export const STARTER_DECK: readonly CardId[] = [
  "scout",
  "scout",
  "scout",
  "decoy",
  "scan",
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
 * Plating adds `platingStep` hull, up to `maxSteps` steps on each. Legs is a
 * single step: the mech may move one slot a turn. A Decoy can't be upgraded
 * (it can't attack and any hit pops it).
 */
export const UPGRADES = {
  gunsStep: 1,
  platingStep: 2,
  maxSteps: 2,
} as const;

/** The most steps each track has. */
export const TRACK_MAX: Readonly<Record<Track, number>> = {
  guns: UPGRADES.maxSteps,
  plating: UPGRADES.maxSteps,
  legs: 1,
};

export const UPGRADE_TRACKS: readonly Track[] = ["guns", "plating", "legs"];

export const NO_UPGRADES: Upgrades = { guns: 0, plating: 0, legs: 0 };

/** Can this card take upgrades at all? (Not a Decoy, never an order.) */
export function canUpgrade(id: CardId): boolean {
  return isUnit(id) && UNITS[id].pattern !== null;
}

/**
 * Can this unit climb `track`? Every unit that can be upgraded takes every
 * track: a Drone Bay with Legs still keeps to the back row (it only moves
 * where it could be deployed).
 */
export function canTakeTrack(id: CardId, track: Track): boolean {
  return canUpgrade(id) && TRACK_MAX[track] > 0;
}

/** Steps on every track: a face-down card's badges count as upgrades too. */
export function upgradeSteps(card: Upgrades): number {
  return card.guns + card.plating + card.legs;
}

/** A card's attack and hull with its upgrades. */
export function statsOf(card: {
  unit: UnitId;
  guns: number;
  plating: number;
}): {
  atk: number;
  hull: number;
} {
  const def = UNITS[card.unit];
  return {
    atk: def.atk + card.guns * UPGRADES.gunsStep,
    hull: def.hull + card.plating * UPGRADES.platingStep,
  };
}

/** What Legs add to a card's worth for the AI. */
const LEGS_VALUE = 0.5;

/** Rough worth of a card for the AI, upgrades included. */
export function valueOf(card: CardSpec): number {
  return (
    cardDef(card.unit).value + card.guns + card.plating + card.legs * LEGS_VALUE
  );
}

/** Plain, unupgraded cards. */
export function specsOf(units: readonly CardId[]): CardSpec[] {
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

/**
 * Anything that knows which slots are taken (a real or a redacted board).
 * A slot is face-up when its object says `revealed: true` (a redacted
 * face-down card has no `revealed` at all).
 */
export type Occupancy = readonly (object | null)[];

function isFaceUp(seen: object | null): boolean {
  return (
    seen !== null &&
    "revealed" in seen &&
    (seen as { revealed: unknown }).revealed === true
  );
}

function lanesFor(pattern: Pattern, lane: Lane): readonly Lane[] {
  return pattern.lanes === "own" ? [lane] : LANES;
}

/**
 * Enemy slots a mech with `pattern` standing in `lane` can hit right now.
 * Depends only on which enemy slots are filled (and, for drones, which are
 * face-up), never on what fills them.
 */
export function reachableSlots(
  pattern: Pattern | null,
  lane: Lane,
  enemy: Occupancy
): SlotIndex[] {
  if (!pattern) return [];
  const canSee = (slot: SlotIndex) =>
    !!enemy[slot] && (!pattern.revealedOnly || isFaceUp(enemy[slot]));
  const out: SlotIndex[] = [];
  for (const l of lanesFor(pattern, lane)) {
    const front = frontOf(l);
    const back = backOf(l);
    if (canSee(front)) out.push(front);
    if (canSee(back) && (pattern.ignoresGuard || !enemy[front])) {
      out.push(back);
    }
  }
  return out;
}

/**
 * May bombard the enemy Walker: its own lane holds no enemy mech at all.
 * Own lane for every unit, Artillery included (its reach is for mechs); a
 * Drone Bay never does.
 */
export function canBombard(
  pattern: Pattern | null,
  lane: Lane,
  enemy: Occupancy
): boolean {
  if (!pattern?.bombards) return false;
  return !enemy[frontOf(lane)] && !enemy[backOf(lane)];
}

/** May a unit be deployed into `slot` (if it is empty)? */
export function canDeployAt(unit: UnitId, slot: SlotIndex): boolean {
  return UNITS[unit].deploy === "any" || !isFront(slot);
}

/**
 * The slots next to `slot` on the same side: left and right in its row,
 * and the other row of its lane. Never diagonal.
 */
export function neighbours(slot: SlotIndex): SlotIndex[] {
  const lane = laneOf(slot);
  const row = isFront(slot) ? 0 : 3;
  const out: SlotIndex[] = [];
  if (lane > 0) out.push((row + lane - 1) as SlotIndex);
  if (lane < 2) out.push((row + lane + 1) as SlotIndex);
  out.push(isFront(slot) ? backOf(lane) : frontOf(lane));
  return out;
}

/**
 * Where a mech with Legs at `from` may step on its own `board`: an empty
 * neighbouring slot it could also be deployed in (a Drone Bay keeps to the
 * back row).
 */
export function moveSlots(
  unit: UnitId,
  from: SlotIndex,
  board: Occupancy
): SlotIndex[] {
  return neighbours(from).filter((to) => !board[to] && canDeployAt(unit, to));
}

/**
 * What a face-down card with this cost could be. A Stalker is never
 * face-down (it is unseen, or revealed), so it never counts.
 */
export function unitsCosting(cost: number): UnitId[] {
  return UNIT_IDS.filter((id) => UNITS[id].cost === cost && !UNITS[id].stealth);
}

export type GlyphCell = "hit" | "maybe" | "seen" | "none";

/**
 * The 3x2 pattern glyph: which enemy cells a unit in `lane` aims at, front
 * row first. "maybe": only when that lane's front is empty; "seen": only a
 * revealed mech there.
 */
export function glyphCells(pattern: Pattern | null, lane: Lane): GlyphCell[] {
  const cells: GlyphCell[] = ["none", "none", "none", "none", "none", "none"];
  if (!pattern) return cells;
  const hit: GlyphCell = pattern.revealedOnly ? "seen" : "hit";
  for (const l of lanesFor(pattern, lane)) {
    cells[l] = hit;
    cells[l + 3] = pattern.ignoresGuard ? hit : "maybe";
  }
  return cells;
}

export function emptyBoard(): Board {
  return [null, null, null, null, null, null];
}
