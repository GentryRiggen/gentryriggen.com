/**
 * What Scrap has bought, as the save keeps it: one wallet for every faction
 * (`SaveData.scrap`, since 0.61.0; each faction had its own from 0.17.0),
 * and for each faction the special cards and looks it owns and the looks it
 * wears (`SaveData.trees`). Pure: the Upgrades page and the deck builder
 * call `buyItem` and `equipColour`.
 */

import { ARSENAL } from "../battle/cards";
import { FACTION_IDS } from "../battle/factions";
import type { CardId, FactionId } from "../battle/types";
import { type Career, isUnlocked } from "../ranked/career";
import {
  type ArsenalId,
  COLOURS,
  type ColourId,
  type ColourKind,
  arsenalCost,
  arsenalFaction,
  isArsenalId,
} from "./catalog";

/** What a faction wears: one Colour per kind, or its own (null). */
export type Equipped = Record<ColourKind, ColourId | null>;

export interface FactionTree {
  /** Looks and special cards bought, in the order they were. */
  owned: OwnedId[];
  equipped: Equipped;
}

export type Trees = Record<FactionId, FactionTree>;

/** Something Scrap buys, kept for good. */
export type OwnedId = ColourId | ArsenalId;

export function noneEquipped(): Equipped {
  return { paint: null, trim: null, banner: null };
}

export function newTree(): FactionTree {
  return { owned: [], equipped: noneEquipped() };
}

export function newTrees(): Trees {
  return Object.fromEntries(FACTION_IDS.map((f) => [f, newTree()])) as Trees;
}

/** An item's price. */
export function costOf(id: OwnedId): number {
  return isArsenalId(id) ? arsenalCost(id) : COLOURS[id].cost;
}

/** The special cards a faction owns (they join its pool). */
export function ownedArsenal(tree: FactionTree): ArsenalId[] {
  return tree.owned.filter(isArsenalId);
}

/** Each faction's owned special cards (the deck rules check them). */
export function ownedArsenals(trees: Trees): Record<FactionId, CardId[]> {
  return Object.fromEntries(
    FACTION_IDS.map((f) => [f, ownedArsenal(trees[f])])
  ) as Record<FactionId, CardId[]>;
}

/** The special card to save for next, and whether you have the Scrap. */
export interface NextSpecial {
  id: ArsenalId;
  cost: number;
  isAffordable: boolean;
}

/** `faction`'s cheapest special card you don't own, or null with both. */
export function nextSpecial(
  scrap: number,
  trees: Trees,
  faction: FactionId
): NextSpecial | null {
  const id = (ARSENAL[faction] as readonly CardId[])
    .filter(isArsenalId)
    .find((card) => !trees[faction].owned.includes(card));
  if (!id) return null;
  const cost = arsenalCost(id);
  return { id, cost, isAffordable: scrap >= cost };
}

/** The parts of a save that buying reads (a whole save will do). */
export interface Wallet {
  career: Career;
  scrap: number;
  trees: Trees;
}

/**
 * Why an item can't be bought now, or null when it can:
 * - "locked": the faction hasn't joined you;
 * - "wrongFaction": it is another faction's;
 * - "owned": it's yours already;
 * - "short": not enough Scrap.
 */
export type BuyBlock = "locked" | "wrongFaction" | "owned" | "short";

export function buyBlock(
  { career, scrap, trees }: Wallet,
  faction: FactionId,
  id: OwnedId
): BuyBlock | null {
  if (!isUnlocked(career, faction)) return "locked";
  const owner = isArsenalId(id) ? arsenalFaction(id) : COLOURS[id].faction;
  if (owner !== faction) return "wrongFaction";
  if (trees[faction].owned.includes(id)) return "owned";
  return scrap < costOf(id) ? "short" : null;
}

/**
 * Buys `id` for `faction`, or null when it can't be bought. A look is worn
 * at once.
 */
export function buyItem(
  wallet: Wallet,
  faction: FactionId,
  id: OwnedId
): Pick<Wallet, "scrap" | "trees"> | null {
  if (buyBlock(wallet, faction, id) !== null) return null;
  const tree = wallet.trees[faction];
  return {
    scrap: wallet.scrap - costOf(id),
    trees: {
      ...wallet.trees,
      [faction]: {
        owned: [...tree.owned, id],
        equipped: isArsenalId(id)
          ? tree.equipped
          : { ...tree.equipped, [COLOURS[id].kind]: id },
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
