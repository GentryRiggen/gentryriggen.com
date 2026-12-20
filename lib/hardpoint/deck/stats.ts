/**
 * A deck at a glance (0.84.0): what the "See deck" view counts. Facts
 * only (how many, what they cost), never a judgement of the deck. Pure.
 */

import { costOf, isArsenal, isCombo, isOrder } from "../battle/cards";
import type { CardId } from "../battle/types";
import { type DeckList, copiesIn, manaCurve, sortedCards } from "./rules";

export interface DeckStats {
  /** Cards in the deck, copies counted. */
  size: number;
  mechs: number;
  orders: number;
  /** The average cost to play, to one decimal place (0 for no cards). */
  averageCost: number;
  /** How many cost each of `CURVE_COSTS` (the last is that or more). */
  curve: number[];
  /** Special (Arsenal) cards, copies counted. */
  special: number;
  /** Combo cards, copies counted. */
  combo: number;
}

/** One card of a deck and how many copies of it it holds. */
export interface DeckLine {
  id: CardId;
  copies: number;
}

export function deckStats(cards: DeckList): DeckStats {
  const orders = cards.filter(isOrder).length;
  const total = cards.reduce((sum, id) => sum + costOf(id), 0);
  return {
    size: cards.length,
    mechs: cards.length - orders,
    orders,
    averageCost:
      cards.length === 0 ? 0 : Math.round((total / cards.length) * 10) / 10,
    curve: manaCurve(cards),
    special: cards.filter(isArsenal).length,
    combo: cards.filter(isCombo).length,
  };
}

/** The deck's mechs and orders, each card once, cheapest first, then by name. */
export function deckGroups(cards: DeckList): {
  mechs: DeckLine[];
  orders: DeckLine[];
} {
  const counts = copiesIn(cards);
  const lines = [...new Set(sortedCards(cards))].map((id) => ({
    id,
    copies: counts.get(id) ?? 0,
  }));
  return {
    mechs: lines.filter((line) => !isOrder(line.id)),
    orders: lines.filter((line) => isOrder(line.id)),
  };
}
