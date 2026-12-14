/**
 * The decks you can bring to a battle (0.15.0): each unlocked faction's
 * starter (fixed, never edited), then your own deck slots of the factions
 * whose decks you may edit. A deck is named by a `DeckRef`: a slot's
 * index, or a faction's id for its starter. A slot is ready when it is
 * legal at the Clearance it is checked against (0.19.0): the faction's
 * fielded Clearance in ranked, its owned Clearance in Practice, with the
 * unique cards its tree owns (0.20.0).
 */

import type { CardId, FactionId } from "../battle/types";
import type { WinLoss } from "../match";
import { type Career, hasWorkshop, isUnlocked } from "../ranked/career";
import { STARTER_BY_FACTION } from "./presets";
import { deckProblems } from "./rules";

/** A deck slot's index, or a faction (its starter deck). */
export type DeckRef = number | FactionId;

/** The Clearance each faction's decks are checked against. */
export type ClearanceBy = Readonly<Record<FactionId, number>>;

/** The unique cards each faction's tree owns (0.20.0). */
export type ArsenalBy = Readonly<Partial<Record<FactionId, readonly CardId[]>>>;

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
  /** Why it isn't ready, in plain words (the first problem), or null. */
  problem: string | null;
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
    problem: null,
  };
}

function slotChoice(
  slot: SlotLike,
  i: number,
  clearance: ClearanceBy,
  arsenal: ArsenalBy
): DeckChoice {
  const problem =
    deckProblems(
      slot.cards,
      slot.faction,
      clearance[slot.faction],
      arsenal[slot.faction] ?? []
    )[0] ?? null;
  return {
    ref: i,
    name: slot.name,
    faction: slot.faction,
    cards: slot.cards,
    record: slot.record,
    isStarter: false,
    isReady: problem === null,
    problem,
  };
}

/**
 * Every deck you may bring: the starters, then your open slots (an empty
 * slot is no deck to bring: it waits in the deck list to be built).
 */
export function deckChoices(
  decks: readonly SlotLike[],
  career: Career,
  clearance: ClearanceBy,
  arsenal: ArsenalBy = {}
): DeckChoice[] {
  const starters = career.unlocked.map((f) => starterChoice(career, f));
  const slots = decks
    .map((slot, i) =>
      isSlotOpen(slot, career) && slot.cards.length > 0
        ? slotChoice(slot, i, clearance, arsenal)
        : null
    )
    .filter((c): c is DeckChoice => c !== null);
  return [...starters, ...slots];
}

/** The deck `ref` names, if you may bring it (ready or not). */
export function choiceOf(
  decks: readonly SlotLike[],
  career: Career,
  ref: DeckRef,
  clearance: ClearanceBy,
  arsenal: ArsenalBy = {}
): DeckChoice | null {
  if (isStarterRef(ref)) {
    return isUnlocked(career, ref) ? starterChoice(career, ref) : null;
  }
  const slot = decks[ref];
  return slot && isSlotOpen(slot, career)
    ? slotChoice(slot, ref, clearance, arsenal)
    : null;
}

/** `ref` if it can play now, else the first deck that can. */
export function readyChoice(
  decks: readonly SlotLike[],
  career: Career,
  ref: DeckRef,
  clearance: ClearanceBy,
  arsenal: ArsenalBy = {}
): DeckChoice | null {
  const picked = choiceOf(decks, career, ref, clearance, arsenal);
  if (picked?.isReady) return picked;
  return (
    deckChoices(decks, career, clearance, arsenal).find((c) => c.isReady) ??
    null
  );
}

/** A stable id for a deck ref ("0", "brass"), for test ids and keys. */
export function refKey(ref: DeckRef): string {
  return String(ref);
}
