/**
 * Deck rules (0.12.0): a deck is exactly 15 cards, at most 2 copies of any
 * card, from at most 2 doctrines (Neutral cards don't count), and (0.13.0)
 * only doctrines you have unlocked on the ranked ladder. Pure: the deck
 * builder, the save and the commanders' decks all check here.
 */

import {
  CARD_IDS,
  DECK_RULES,
  DOCTRINES,
  DOCTRINE_NAMES,
  cardDef,
  costOf,
  doctrineOf,
} from "../battle/cards";
import type { CardId, Doctrine } from "../battle/types";
import { DOCTRINE_UNLOCKS, isDoctrineOpen, rankName } from "../ranked/ranks";

/** Every doctrine open: the commanders' decks, and the default. */
export const ALL_DOCTRINES: readonly Doctrine[] = [
  "assault",
  "shadow",
  "siege",
];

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

/**
 * The doctrines the deck uses, Neutral left out, in the builder's order.
 */
export function doctrinesOf(cards: DeckList): Doctrine[] {
  const used = new Set(cards.map(doctrineOf));
  return DOCTRINES.filter((d) => d !== "neutral" && used.has(d));
}

/** "Lancers", "Holo Decoys"; Artillery stays Artillery. */
export function pluralName(id: CardId): string {
  const name = cardDef(id).name;
  return /artillery$/i.test(name) ? name : `${name}s`;
}

/** "Siege or Shadow", "Assault, Siege or Shadow". */
function orList(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
}

/**
 * What is wrong with a deck, in plain words, or nothing when it is legal:
 * its size first, then any card over the copy limit, then too many
 * doctrines (naming the ones with the fewest cards, any of which would do),
 * then any doctrine not yet unlocked ("Siege unlocks at Sergeant").
 */
export function deckProblems(
  cards: DeckList,
  unlocked: readonly Doctrine[] = ALL_DOCTRINES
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
  const doctrines = doctrinesOf(known);
  const extra = doctrines.length - DECK_RULES.maxDoctrines;
  if (extra > 0) {
    const count = (d: Doctrine) =>
      known.filter((id) => doctrineOf(id) === d).length;
    // Fewest cards first (ties in the builder's order): the cheapest fix.
    const fewest = [...doctrines]
      .sort((a, b) => count(a) - count(b))
      .slice(0, extra + 1)
      .map((d) => DOCTRINE_NAMES[d]);
    problems.push(
      `Only ${DECK_RULES.maxDoctrines} doctrines: remove ${orList(fewest)}`
    );
  }
  for (const d of doctrines) {
    if (!isDoctrineOpen(unlocked, d)) {
      problems.push(
        `${DOCTRINE_NAMES[d]} unlocks at ${rankName(DOCTRINE_UNLOCKS[d])}`
      );
    }
  }
  return problems;
}

export function isDeckValid(
  cards: DeckList,
  unlocked: readonly Doctrine[] = ALL_DOCTRINES
): boolean {
  return deckProblems(cards, unlocked).length === 0;
}

/**
 * Can `id` go in the deck now? Not past the deck size or the copy limit,
 * and not from a doctrine still locked. A third doctrine may go in (the
 * builder lists it as a problem): blocking it would make swapping
 * doctrines fiddly.
 */
export function canAdd(
  cards: DeckList,
  id: CardId,
  unlocked: readonly Doctrine[] = ALL_DOCTRINES
): boolean {
  return (
    cards.length < DECK_RULES.size &&
    copiesOf(cards, id) < DECK_RULES.maxCopies &&
    isDoctrineOpen(unlocked, doctrineOf(id))
  );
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
