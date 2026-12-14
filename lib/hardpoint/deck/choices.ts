/**
 * The decks you can bring to a battle (0.15.0): each unlocked faction's
 * starter (fixed, never edited), then your own deck slots of the factions
 * whose decks you may edit. A deck is named by a `DeckRef`: a slot's
 * index, or a faction's id for its starter.
 */

import type { CardId, FactionId } from "../battle/types";
import type { WinLoss } from "../match";
import { type Career, hasWorkshop, isUnlocked } from "../ranked/career";
import { STARTER_BY_FACTION } from "./presets";
import { isDeckValid } from "./rules";

/** A deck slot's index, or a faction (its starter deck). */
export type DeckRef = number | FactionId;

/** What a deck slot needs to say about itself here. */
interface SlotLike {
  name: string;
  faction: FactionId;
  cards: readonly CardId[];
  record: WinLoss;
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
}

export function isStarterRef(ref: DeckRef): ref is FactionId {
  return typeof ref === "string";
}

/** Is slot `slot` yours to bring and edit? */
export function isSlotOpen(slot: SlotLike, career: Career): boolean {
  return hasWorkshop(career, slot.faction);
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
  };
}

function slotChoice(slot: SlotLike, i: number): DeckChoice {
  return {
    ref: i,
    name: slot.name,
    faction: slot.faction,
    cards: slot.cards,
    record: slot.record,
    isStarter: false,
    isReady: isDeckValid(slot.cards, slot.faction),
  };
}

/**
 * Every deck you may bring: the starters, then your open slots (an empty
 * slot is no deck to bring: it waits in the deck list to be built).
 */
export function deckChoices(
  decks: readonly SlotLike[],
  career: Career
): DeckChoice[] {
  const starters = career.unlocked.map((f) => starterChoice(career, f));
  const slots = decks
    .map((slot, i) =>
      isSlotOpen(slot, career) && slot.cards.length > 0
        ? slotChoice(slot, i)
        : null
    )
    .filter((c): c is DeckChoice => c !== null);
  return [...starters, ...slots];
}

/** The deck `ref` names, if you may bring it (ready or not). */
export function choiceOf(
  decks: readonly SlotLike[],
  career: Career,
  ref: DeckRef
): DeckChoice | null {
  if (isStarterRef(ref)) {
    return isUnlocked(career, ref) ? starterChoice(career, ref) : null;
  }
  const slot = decks[ref];
  return slot && isSlotOpen(slot, career) ? slotChoice(slot, ref) : null;
}

/** `ref` if it can play now, else the first deck that can. */
export function readyChoice(
  decks: readonly SlotLike[],
  career: Career,
  ref: DeckRef
): DeckChoice | null {
  const picked = choiceOf(decks, career, ref);
  if (picked?.isReady) return picked;
  return deckChoices(decks, career).find((c) => c.isReady) ?? null;
}

/** A stable id for a deck ref ("0", "brass"), for test ids and keys. */
export function refKey(ref: DeckRef): string {
  return String(ref);
}
