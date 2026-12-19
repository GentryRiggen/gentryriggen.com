/**
 * A deck's cover (0.82.0): one of its cards, whose painted art is the
 * deck's picture wherever decks are listed or picked. The player picks it
 * in the builder; a deck with none picked, or whose pick has left it,
 * shows its most expensive card.
 */

import { CARD_IDS, costOf } from "../battle/cards";
import type { CardId } from "../battle/types";
import type { DeckList } from "./rules";

/** Where each card sits in the catalog: mechs first, then orders. */
const CATALOG_AT = new Map(CARD_IDS.map((id, i) => [id, i]));

/**
 * The cover a deck gets when none is picked: its most expensive card; a
 * tie goes to the one first in the catalog (a mech before an order), so
 * the same cards always give the same cover, in any order. Null when the
 * deck is empty.
 */
export function defaultCover(cards: DeckList): CardId | null {
  let best: CardId | null = null;
  for (const id of cards) {
    if (
      best === null ||
      costOf(id) > costOf(best) ||
      (costOf(id) === costOf(best) &&
        (CATALOG_AT.get(id) ?? 0) < (CATALOG_AT.get(best) ?? 0))
    ) {
      best = id;
    }
  }
  return best;
}

/** The card a deck shows: its pick if still in it, else the default. */
export function coverOf(
  cards: DeckList,
  cover: CardId | null | undefined
): CardId | null {
  return cover && cards.includes(cover) ? cover : defaultCover(cards);
}

/**
 * `slot` with `cover` picked: kept only while the card is in the deck,
 * and left out (no key) otherwise, so an unpicked deck stores no cover.
 */
export function withCover<T extends { cards: DeckList; cover?: CardId }>(
  slot: T,
  cover: CardId | null | undefined
): T {
  const { cover: _was, ...rest } = slot;
  return cover && slot.cards.includes(cover)
    ? ({ ...rest, cover } as T)
    : (rest as T);
}
