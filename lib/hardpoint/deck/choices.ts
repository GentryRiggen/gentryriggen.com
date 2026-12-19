/**
 * The decks you can bring to a battle (0.15.0): your own deck slots, then
 * each unlocked faction's starter (fixed, never edited). A deck is named by
 * a `DeckRef`: a slot's index, or a faction's id for its starter. A slot is
 * ready when it is legal, with the special cards its faction owns (0.22.0).
 */

import type { CardId, FactionId } from "../battle/types";
import type { WinLoss } from "../match";
import { type Career, canEditDecks, isUnlocked } from "../ranked/career";
import { coverOf } from "./cover";
import { STARTER_BY_FACTION } from "./presets";
import { deckProblems } from "./rules";

/** A deck slot's index, or a faction (its starter deck). */
export type DeckRef = number | FactionId;

/** The special cards each faction owns (0.22.0). */
export type ArsenalBy = Readonly<Partial<Record<FactionId, readonly CardId[]>>>;

/** What a deck slot needs to say about itself here. */
interface SlotLike {
  name: string;
  faction: FactionId;
  cards: readonly CardId[];
  record: WinLoss;
  /** The card picked as its cover (0.82.0), if any. */
  cover?: CardId;
}

export interface DeckChoice {
  ref: DeckRef;
  name: string;
  faction: FactionId;
  cards: readonly CardId[];
  record: WinLoss;
  /** A faction's fixed starter, not one of your slots. */
  isStarter: boolean;
  /** Legal by the deck rules (a starter always is). */
  isReady: boolean;
  /** Why it isn't ready, in plain words (the first problem), or null. */
  problem: string | null;
  /**
   * The card whose art is its picture (0.82.0, ./cover.ts): the one picked,
   * else its most expensive. Null only for an empty deck.
   */
  cover: CardId | null;
}

export function isStarterRef(ref: DeckRef): ref is FactionId {
  return typeof ref === "string";
}

/** Is slot `slot` yours to bring and edit? */
export function isSlotOpen(slot: SlotLike, career: Career): boolean {
  return canEditDecks(career, slot.faction);
}

function starterChoice(career: Career, faction: FactionId): DeckChoice {
  const preset = STARTER_BY_FACTION[faction];
  return {
    ref: faction,
    name: preset.name,
    faction,
    cards: preset.cards,
    record: career.starters[faction],
    isStarter: true,
    isReady: true,
    problem: null,
    cover: coverOf(preset.cards, null),
  };
}

function slotChoice(slot: SlotLike, i: number, arsenal: ArsenalBy): DeckChoice {
  const problem =
    deckProblems(slot.cards, slot.faction, arsenal[slot.faction] ?? [])[0] ??
    null;
  return {
    ref: i,
    name: slot.name,
    faction: slot.faction,
    cards: slot.cards,
    record: slot.record,
    isStarter: false,
    isReady: problem === null,
    problem,
    cover: coverOf(slot.cards, slot.cover),
  };
}

/**
 * Every deck you may bring: your open slots, then the starters (an empty
 * slot is no deck to bring: it waits in the deck list to be built).
 */
export function deckChoices(
  decks: readonly SlotLike[],
  career: Career,
  arsenal: ArsenalBy = {}
): DeckChoice[] {
  const slots = decks
    .map((slot, i) =>
      isSlotOpen(slot, career) && slot.cards.length > 0
        ? slotChoice(slot, i, arsenal)
        : null
    )
    .filter((c): c is DeckChoice => c !== null);
  return [...slots, ...career.unlocked.map((f) => starterChoice(career, f))];
}

/** The deck `ref` names, if you may bring it (ready or not). */
export function choiceOf(
  decks: readonly SlotLike[],
  career: Career,
  ref: DeckRef,
  arsenal: ArsenalBy = {}
): DeckChoice | null {
  if (isStarterRef(ref)) {
    return isUnlocked(career, ref) ? starterChoice(career, ref) : null;
  }
  const slot = decks[ref];
  return slot && isSlotOpen(slot, career)
    ? slotChoice(slot, ref, arsenal)
    : null;
}

/** A stable id for a deck ref ("0", "brass"), for test ids and keys. */
export function refKey(ref: DeckRef): string {
  return String(ref);
}
