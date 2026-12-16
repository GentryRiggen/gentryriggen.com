/**
 * Deck rules: a deck is exactly 20 cards (15 before 0.47.0), at most 2
 * copies of any card
 * (0.12.0), all from its faction's pool or Neutral (0.14.0, replacing
 * doctrines), and no more tier 2 and tier 3 cards than its Clearance
 * allows (0.19.0, ./tiers.ts). A unique card (the Arsenal, 0.22.0) goes in
 * only once you own it. Pure: the deck builder, the save and the
 * commanders' decks all check here.
 */

import {
  CARD_IDS,
  DECK_RULES,
  cardDef,
  costOf,
  factionOf,
  isArsenal,
  isInPool,
} from "../battle/cards";
import { FACTIONS } from "../battle/factions";
import type { CardId, FactionId } from "../battle/types";
import { clearanceProblems, hasRoomFor } from "./tiers";

/** A deck's cards, in any order. */
export type DeckList = readonly CardId[];

/** Is `v` a card the game knows? */
export function isCardId(v: unknown): v is CardId {
  return typeof v === "string" && (CARD_IDS as readonly string[]).includes(v);
}

/** How many copies of each card the deck holds. */
export function copiesIn(cards: DeckList): Map<CardId, number> {
  const counts = new Map<CardId, number>();
  for (const id of cards) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

/** Copies of `id` in the deck. */
export function copiesOf(cards: DeckList, id: CardId): number {
  return cards.filter((c) => c === id).length;
}

/** "Lancers", "Holo Decoys"; Artillery and Militia stay as they are. */
export function pluralName(id: CardId): string {
  const name = cardDef(id).name;
  return /(artillery|militia)$/i.test(name) ? name : `${name}s`;
}

/** "Scouts and Lancers", "Scouts, Striders and Lancers". */
function andList(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** Cards in the deck that its faction can't use, each named once. */
export function offFaction(cards: DeckList, faction: FactionId): CardId[] {
  return CARD_IDS.filter((id) => cards.includes(id) && !isInPool(id, faction));
}

/** Unique cards in the deck that aren't in `owned`, each named once. */
export function unowned(cards: DeckList, owned: DeckList): CardId[] {
  return CARD_IDS.filter(
    (id) => cards.includes(id) && isArsenal(id) && !owned.includes(id)
  );
}

/**
 * What is wrong with a deck of `faction` at Clearance `clearance`, with
 * the unique cards in `owned` bought, in plain words, or nothing when it
 * is legal: its size first, then any card over the copy limit, then any
 * card from another faction's pool, then a unique card not yet bought,
 * then heavy cards past the Clearance's caps.
 */
export function deckProblems(
  cards: DeckList,
  faction: FactionId,
  clearance: number,
  owned: DeckList = []
): string[] {
  const problems: string[] = [];
  const unknown = cards.filter((id) => !isCardId(id));
  if (unknown.length > 0) {
    problems.push(`Unknown cards: ${unknown.length}`);
  }
  const known = cards.filter(isCardId);
  if (known.length < DECK_RULES.size) {
    problems.push(`Needs ${DECK_RULES.size} cards (has ${known.length})`);
  } else if (known.length > DECK_RULES.size) {
    problems.push(
      `Only ${DECK_RULES.size} cards: remove ${known.length - DECK_RULES.size} (has ${known.length})`
    );
  }
  for (const id of CARD_IDS) {
    if (copiesOf(known, id) > DECK_RULES.maxCopies) {
      problems.push(`Max ${DECK_RULES.maxCopies} ${pluralName(id)}`);
    }
  }
  const strangers = offFaction(known, faction);
  if (strangers.length > 0) {
    problems.push(
      `Not ${FACTIONS[faction].name} cards: remove ${andList(strangers.map(pluralName))}`
    );
  }
  const locked = unowned(known, owned);
  if (locked.length > 0) {
    problems.push(
      `Not in your Arsenal yet: ${andList(locked.map((id) => cardDef(id).name))}`
    );
  }
  problems.push(...clearanceProblems(known, clearance));
  return problems;
}

export function isDeckValid(
  cards: DeckList,
  faction: FactionId,
  clearance: number,
  owned: DeckList = []
): boolean {
  return deckProblems(cards, faction, clearance, owned).length === 0;
}

/**
 * Can `id` go in a deck of `faction` at Clearance `clearance` now? Not
 * past the deck size, the copy limit or its tier's cap, only from the
 * faction's pool or Neutral, and a unique card only once it is `owned`.
 */
export function canAdd(
  cards: DeckList,
  id: CardId,
  faction: FactionId,
  clearance: number,
  owned: DeckList = []
): boolean {
  return (
    (!isArsenal(id) || owned.includes(id)) &&
    cards.length < DECK_RULES.size &&
    copiesOf(cards, id) < DECK_RULES.maxCopies &&
    isInPool(id, faction) &&
    hasRoomFor(cards, id, clearance)
  );
}

/**
 * `cards` filled up to a whole deck: with what the faction's `starter`
 * still has to give, then its cheapest cards. What was in it stays, in
 * order. (A deck built for 15 cards grows this way, 0.47.0.)
 */
export function filledDeck(
  cards: DeckList,
  faction: FactionId,
  clearance: number,
  owned: DeckList,
  starter: DeckList
): CardId[] {
  const out = [...cards];
  const byCost = [...CARD_IDS].sort((a, b) => costOf(a) - costOf(b));
  // No more of a starter's card than the starter itself has.
  for (const id of starter) {
    if (copiesOf(out, id) >= copiesOf(starter, id)) continue;
    if (canAdd(out, id, faction, clearance, owned)) out.push(id);
  }
  for (const id of [...byCost, ...byCost]) {
    if (canAdd(out, id, faction, clearance, owned)) out.push(id);
  }
  return out;
}

/** Is a card Neutral (in every faction's pool)? */
export function isNeutral(id: CardId): boolean {
  return factionOf(id) === "neutral";
}

/** The cheapest and dearest card costs, for the mana curve. */
export const CURVE_COSTS: readonly number[] = [0, 1, 2, 3, 4, 5];

/** How many cards cost each of `CURVE_COSTS` (dearer ones count as the last). */
export function manaCurve(cards: DeckList): number[] {
  const last = CURVE_COSTS[CURVE_COSTS.length - 1];
  return CURVE_COSTS.map(
    (cost) =>
      cards.filter((id) => {
        const c = costOf(id);
        return cost === last ? c >= last : c === cost;
      }).length
  );
}

/** Deck order for showing: by cost, then by name. */
export function sortedCards(cards: DeckList): CardId[] {
  return [...cards].sort(
    (a, b) =>
      costOf(a) - costOf(b) || cardDef(a).name.localeCompare(cardDef(b).name)
  );
}
