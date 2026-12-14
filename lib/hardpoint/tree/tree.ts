/**
 * Each faction's tree as the save keeps it (0.17.0): its Scrap, the
 * Colours bought and the ones worn. The Workshop is kept where 0.15.0
 * kept deck editing, `career.workshop`, so buying it only adds the
 * faction there. Pure: the tree screen calls `buyItem` and `equipColour`,
 * a finished ranked battle calls `addScrap`.
 */

import { FACTION_IDS } from "../battle/factions";
import type { FactionId } from "../battle/types";
import { type Career, hasWorkshop, isUnlocked } from "../ranked/career";
import {
  COLOURS,
  type ColourId,
  type ColourKind,
  WORKSHOP_COST,
} from "./catalog";

/** What a faction wears: one Colour per kind, or its own (null). */
export type Equipped = Record<ColourKind, ColourId | null>;

export interface FactionTree {
  /** Scrap to spend. */
  scrap: number;
  /** Colours bought, in the order they were. */
  owned: ColourId[];
  equipped: Equipped;
}

export type Trees = Record<FactionId, FactionTree>;

/** Something in the tree to buy: the Workshop or a Colour. */
export type TreeItemId = "workshop" | ColourId;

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
  return id === "workshop" ? WORKSHOP_COST : COLOURS[id].cost;
}

/**
 * Why an item can't be bought now, or null when it can:
 * - "locked": the faction hasn't joined you;
 * - "wrongFaction": the Colour is another faction's;
 * - "owned": it's yours already;
 * - "needsWorkshop": the Workshop comes first;
 * - "short": not enough Scrap.
 */
export type BuyBlock =
  "locked" | "wrongFaction" | "owned" | "needsWorkshop" | "short";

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
 * Workshop opens the faction's deck editing; a Colour is worn at once.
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
