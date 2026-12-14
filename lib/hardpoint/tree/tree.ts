/**
 * Each faction's tree as the save keeps it (0.17.0): its Scrap, the
 * Colours, Clearances (0.19.0) and unique cards (0.20.0) bought, and the
 * Colours worn. The
 * Workshop is kept where 0.15.0 kept deck editing, `career.workshop`, so
 * buying it only adds the faction there. Pure: the tree screen calls
 * `buyItem` and `equipColour`, a finished ranked battle calls `addScrap`.
 */

import { FACTION_IDS } from "../battle/factions";
import type { FactionId } from "../battle/types";
import { MAX_CLEARANCE, MIN_CLEARANCE } from "../deck/tiers";
import { type Career, hasWorkshop, isUnlocked } from "../ranked/career";
import { buyableClearance, fieldedClearance } from "../ranked/par";
import type { CardId } from "../battle/types";
import {
  type ArsenalId,
  COLOURS,
  type ClearanceId,
  type ColourId,
  type ColourKind,
  WORKSHOP_COST,
  arsenalCost,
  arsenalFaction,
  arsenalRank,
  clearanceCost,
  clearanceId,
  clearanceLevel,
  isArsenalId,
  isClearanceId,
} from "./catalog";

/** What a faction wears: one Colour per kind, or its own (null). */
export type Equipped = Record<ColourKind, ColourId | null>;

export interface FactionTree {
  /** Scrap to spend. */
  scrap: number;
  /**
   * Colours, Clearances and unique cards bought, in the order they were
   * (Clearances since 0.19.0 and unique cards since 0.20.0, in the same
   * list, so the save kept its shape).
   */
  owned: OwnedId[];
  equipped: Equipped;
}

export type Trees = Record<FactionId, FactionTree>;

/** Something a tree keeps once bought. */
export type OwnedId = ColourId | ClearanceId | ArsenalId;

/** Something in the tree to buy: the Workshop, a Colour, a Clearance or a unique card. */
export type TreeItemId = "workshop" | OwnedId;

export function noneEquipped(): Equipped {
  return { paint: null, trim: null, banner: null };
}

export function newTree(): FactionTree {
  return { scrap: 0, owned: [], equipped: noneEquipped() };
}

export function newTrees(): Trees {
  return Object.fromEntries(FACTION_IDS.map((f) => [f, newTree()])) as Trees;
}

/** `amount` Scrap paid into `faction`'s tree. */
export function addScrap(
  trees: Trees,
  faction: FactionId,
  amount: number
): Trees {
  const tree = trees[faction];
  return { ...trees, [faction]: { ...tree, scrap: tree.scrap + amount } };
}

/** An item's price. */
export function costOf(id: TreeItemId): number {
  if (id === "workshop") return WORKSHOP_COST;
  if (isArsenalId(id)) return arsenalCost(id);
  return isClearanceId(id) ? clearanceCost(id) : COLOURS[id].cost;
}

/** The unique cards a tree owns (they join its faction's pool). */
export function ownedArsenal(tree: FactionTree): CardId[] {
  return tree.owned.filter(isArsenalId);
}

/** Each faction's owned unique cards (the deck rules check them). */
export function ownedArsenals(trees: Trees): Record<FactionId, CardId[]> {
  return Object.fromEntries(
    FACTION_IDS.map((f) => [f, ownedArsenal(trees[f])])
  ) as Record<FactionId, CardId[]>;
}

/**
 * The Clearance a tree owns: C1, and one more for each bought in order
 * (a gap, which only a hand-edited save could have, stops the count).
 */
export function ownedClearance(tree: FactionTree): number {
  let level = MIN_CLEARANCE;
  while (level < MAX_CLEARANCE && tree.owned.includes(clearanceId(level + 1))) {
    level += 1;
  }
  return level;
}

/** The Clearance `faction` fields on its ladder now (owned, held to par + 2). */
export function fieldedOf(
  career: Career,
  trees: Trees,
  faction: FactionId
): number {
  return fieldedClearance(
    ownedClearance(trees[faction]),
    career.ladders[faction]
  );
}

/** Each faction's owned Clearance (Practice checks your decks against it). */
export function ownedClearances(trees: Trees): Record<FactionId, number> {
  return Object.fromEntries(
    FACTION_IDS.map((f) => [f, ownedClearance(trees[f])])
  ) as Record<FactionId, number>;
}

/** Each faction's fielded Clearance (ranked and the deck builder). */
export function fieldedClearances(
  career: Career,
  trees: Trees
): Record<FactionId, number> {
  return Object.fromEntries(
    FACTION_IDS.map((f) => [f, fieldedOf(career, trees, f)])
  ) as Record<FactionId, number>;
}

/**
 * Why an item can't be bought now, or null when it can:
 * - "locked": the faction hasn't joined you;
 * - "wrongFaction": the Colour or unique card is another faction's;
 * - "owned": it's yours already;
 * - "needsWorkshop": the Workshop comes first;
 * - "needsPrevious": the Clearance before it comes first;
 * - "needsRank": past par + 2 of your best rank on that ladder (a
 *   unique card: your best rank there is below its gate);
 * - "short": not enough Scrap.
 */
export type BuyBlock =
  | "locked"
  | "wrongFaction"
  | "owned"
  | "needsWorkshop"
  | "needsPrevious"
  | "needsRank"
  | "short";

export function buyBlock(
  career: Career,
  trees: Trees,
  faction: FactionId,
  id: TreeItemId
): BuyBlock | null {
  if (!isUnlocked(career, faction)) return "locked";
  const tree = trees[faction];
  if (id === "workshop") {
    if (hasWorkshop(career, faction)) return "owned";
  } else if (isClearanceId(id)) {
    const level = clearanceLevel(id);
    const owned = ownedClearance(tree);
    if (level <= owned) return "owned";
    if (!hasWorkshop(career, faction)) return "needsWorkshop";
    if (level > owned + 1) return "needsPrevious";
    if (level > buyableClearance(career.ladders[faction])) return "needsRank";
  } else if (isArsenalId(id)) {
    if (arsenalFaction(id) !== faction) return "wrongFaction";
    if (tree.owned.includes(id)) return "owned";
    if (!hasWorkshop(career, faction)) return "needsWorkshop";
    if (career.ladders[faction].bestRank < arsenalRank(id)) return "needsRank";
  } else {
    if (COLOURS[id].faction !== faction) return "wrongFaction";
    if (tree.owned.includes(id)) return "owned";
    if (!hasWorkshop(career, faction)) return "needsWorkshop";
  }
  return tree.scrap < costOf(id) ? "short" : null;
}

export interface Bought {
  career: Career;
  trees: Trees;
}

/**
 * Buys `id` in `faction`'s tree, or null when it can't be bought. The
 * Workshop opens the faction's deck editing; a Colour is worn at once; a
 * Clearance or a unique card joins the owned list.
 */
export function buyItem(
  career: Career,
  trees: Trees,
  faction: FactionId,
  id: TreeItemId
): Bought | null {
  if (buyBlock(career, trees, faction, id) !== null) return null;
  const tree = trees[faction];
  const scrap = tree.scrap - costOf(id);
  if (id === "workshop") {
    return {
      career: { ...career, workshop: [...career.workshop, faction] },
      trees: { ...trees, [faction]: { ...tree, scrap } },
    };
  }
  if (isClearanceId(id) || isArsenalId(id)) {
    return {
      career,
      trees: {
        ...trees,
        [faction]: { ...tree, scrap, owned: [...tree.owned, id] },
      },
    };
  }
  const kind = COLOURS[id].kind;
  return {
    career,
    trees: {
      ...trees,
      [faction]: {
        scrap,
        owned: [...tree.owned, id],
        equipped: { ...tree.equipped, [kind]: id },
      },
    },
  };
}

/**
 * Wears `id` (one you own, of `faction`), or takes off whatever is worn
 * of `kind` when `id` is null. Anything else leaves the trees alone.
 */
export function equipColour(
  trees: Trees,
  faction: FactionId,
  kind: ColourKind,
  id: ColourId | null
): Trees {
  const tree = trees[faction];
  if (id !== null) {
    const item = COLOURS[id];
    if (
      item.faction !== faction ||
      item.kind !== kind ||
      !tree.owned.includes(id)
    ) {
      return trees;
    }
  }
  return {
    ...trees,
    [faction]: { ...tree, equipped: { ...tree.equipped, [kind]: id } },
  };
}
