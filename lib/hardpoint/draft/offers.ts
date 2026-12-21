/**
 * The Scrapyard's offers (0.89.0): at each pick, three different cards from
 * the run's faction pool plus Neutral, special and combo cards included,
 * owned or not. Read from the pools (`poolOf`), never a list of ids, so a
 * card added later joins the offers by itself. Seeded by the run and the
 * pick number: a reload shows the same three.
 *
 * Every drafted deck is legal by construction (20 cards, at most 2 of
 * each, all in its pool) and holds at least `DRAFT.minMechs` mechs: every
 * offer has a mech until then, and only mechs once the picks left are no
 * more than the mechs still needed. Every offer also has a card costing 2
 * or less until the deck has `DRAFT.minCheap` of them (a cheap mech when
 * it must be mechs, if one is left). Special cards come up a quarter as
 * often as the rest.
 */

import {
  DECK_RULES,
  costOf,
  isArsenal,
  isOrder,
  poolOf,
} from "../battle/cards";
import { mixSeed, mulberry32 } from "../battle/rng";
import type { CardId } from "../battle/types";
import { copiesIn } from "../deck/rules";
import { DRAFT, type DraftRun, isDrafted } from "./state";

const isMech = (id: CardId) => !isOrder(id);
const isCheap = (id: CardId) => costOf(id) <= DRAFT.cheapCost;
const any = () => true;

/** How often a card comes up, against the others. */
function weightOf(id: CardId): number {
  return isArsenal(id) ? DRAFT.specialWeight : 1;
}

/** One of `cards`, by weight, or null for none. */
function weighted(cards: readonly CardId[], random: () => number) {
  const total = cards.reduce((sum, id) => sum + weightOf(id), 0);
  let at = random() * total;
  for (const id of cards) {
    at -= weightOf(id);
    if (at < 0) return id;
  }
  return cards[cards.length - 1] ?? null;
}

/** Mechs, and cheap cards, the deck still needs. */
export function draftNeeds(picks: readonly CardId[]): {
  mechs: number;
  cheap: number;
} {
  return {
    mechs: Math.max(0, DRAFT.minMechs - picks.filter(isMech).length),
    cheap: Math.max(0, DRAFT.minCheap - picks.filter(isCheap).length),
  };
}

/**
 * The cards offered at the run's next pick, cheapest first; none once the
 * deck is drafted.
 */
export function offerFor(
  run: Pick<DraftRun, "seed" | "faction" | "picks">
): CardId[] {
  if (isDrafted(run)) return [];
  const { picks } = run;
  const random = mulberry32(mixSeed(run.seed, 0x5c4a, picks.length));
  const counts = copiesIn(picks);
  const open = poolOf(run.faction).filter(
    (id) => (counts.get(id) ?? 0) < DECK_RULES.maxCopies
  );
  const offer: CardId[] = [];
  const take = (filter: (id: CardId) => boolean): boolean => {
    const cards = open.filter((id) => !offer.includes(id) && filter(id));
    const id = weighted(cards, random);
    if (id) offer.push(id);
    return id !== null;
  };
  const left = DRAFT.picks - picks.length;
  const needs = draftNeeds(picks);
  const isMechsOnly = needs.mechs >= left;
  if (isMechsOnly) {
    if (needs.cheap > 0) take((id) => isMech(id) && isCheap(id));
  } else {
    if (needs.mechs > 0) take(isMech);
    if (needs.cheap > 0) take(isCheap);
  }
  // The rest from anything (mechs only when it must be), and from anything
  // at all if a pool ever runs short.
  for (const filter of isMechsOnly ? [isMech, any] : [any]) {
    while (offer.length < DRAFT.offerSize && take(filter)) {
      // taken
    }
  }
  return offer.sort((a, b) => costOf(a) - costOf(b) || a.localeCompare(b));
}

/** Is `card` one of the cards offered at the run's next pick? */
export function isOffered(
  run: Pick<DraftRun, "seed" | "faction" | "picks">,
  card: CardId
): boolean {
  return offerFor(run).includes(card);
}
