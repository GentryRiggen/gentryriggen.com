/**
 * Deck rules: a deck is exactly 20 cards (15 before 0.47.0), at most 2
 * copies of any card (0.12.0), all from its faction's pool or Neutral
 * (0.14.0), and a special card (0.22.0) goes in only once you own it. That
 * is all of it since 0.60.0: Clearance no longer caps the heavy cards. Pure:
 * the deck builder, the save and the commanders' decks all check here.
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

/** Special cards in the deck that aren't in `owned`, each named once. */
export function unowned(cards: DeckList, owned: DeckList): CardId[] {
  return CARD_IDS.filter(
    (id) => cards.includes(id) && isArsenal(id) && !owned.includes(id)
  );
}

/**
 * What is wrong with a deck of `faction`, with the special cards in `owned`
 * bought, in plain words that say what to do about it, or nothing when it
 * is legal: its size first, then any card over the copy limit, then any
 * card from another faction, then a special card not yet bought.
 */
export function deckProblems(
  cards: DeckList,
  faction: FactionId,
  owned: DeckList = []
): string[] {
  const problems: string[] = [];
  const known = cards.filter(isCardId);
  const unknown = cards.length - known.length;
  if (unknown > 0) {
    problems.push(`Take out ${countOf(unknown, "unknown card")}`);
  }
  const { size, maxCopies } = DECK_RULES;
  if (known.length < size) {
    const more = known.length === 0 ? "" : "more ";
    problems.push(`Add ${countOf(size - known.length, "card", more)}`);
  } else if (known.length > size) {
    problems.push(`Take out ${countOf(known.length - size, "card")}`);
  }
  for (const id of CARD_IDS) {
    if (copiesOf(known, id) > maxCopies) {
      problems.push(`Only ${maxCopies} ${pluralName(id)} fit in a deck`);
    }
  }
  const strangers = offFaction(known, faction);
  if (strangers.length > 0) {
    problems.push(
      `Not ${FACTIONS[faction].name} cards: take out ${andList(strangers.map(pluralName))}`
    );
  }
  const locked = unowned(known, owned);
  if (locked.length > 0) {
    const names = andList(locked.map((id) => cardDef(id).name));
    problems.push(
      locked.length === 1
        ? `${names} isn't yours yet: buy it or take it out`
        : `${names} aren't yours yet: buy them or take them out`
    );
  }
  return problems;
}

/** "1 card", "2 more cards". */
function countOf(n: number, word: string, more = ""): string {
  return `${n} ${more}${word}${n === 1 ? "" : "s"}`;
}

export function isDeckValid(
  cards: DeckList,
  faction: FactionId,
  owned: DeckList = []
): boolean {
  return deckProblems(cards, faction, owned).length === 0;
}

/**
 * Can `id` go in a deck of `faction` now? Not past the deck size or the copy
 * limit, only from the faction's pool or Neutral, and a special card only
 * once it is `owned`.
 */
export function canAdd(
  cards: DeckList,
  id: CardId,
  faction: FactionId,
  owned: DeckList = []
): boolean {
  return (
    (!isArsenal(id) || owned.includes(id)) &&
    cards.length < DECK_RULES.size &&
    copiesOf(cards, id) < DECK_RULES.maxCopies &&
    isInPool(id, faction)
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
  owned: DeckList,
  starter: DeckList
): CardId[] {
  const out = [...cards];
  const byCost = [...CARD_IDS].sort((a, b) => costOf(a) - costOf(b));
  // No more of a starter's card than the starter itself has.
  for (const id of starter) {
    if (copiesOf(out, id) >= copiesOf(starter, id)) continue;
    if (canAdd(out, id, faction, owned)) out.push(id);
  }
  for (const id of [...byCost, ...byCost]) {
    if (canAdd(out, id, faction, owned)) out.push(id);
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
