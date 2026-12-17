/**
 * Which deck and faction a save plays now. Pure, shared by the screens and
 * the path between battles (./path/path.ts).
 */

import type { FactionId } from "./battle/types";
import { type DeckChoice, choiceOf } from "./deck/choices";
import type { SaveData } from "./save";
import { ownedArsenals } from "./tree/tree";

/** The deck you selected, ready or not; null if it isn't yours to bring. */
export function selectedChoice(save: SaveData): DeckChoice | null {
  return choiceOf(
    save.decks,
    save.career,
    save.selectedDeck,
    ownedArsenals(save.trees)
  );
}

/**
 * The deck you selected, if it can play. Never another in its place
 * (0.60.0): the screens ask you to pick one, and say why (`deckTrouble`).
 */
export function readyDeck(save: SaveData): DeckChoice | null {
  const choice = selectedChoice(save);
  return choice?.isReady ? choice : null;
}

/** Why the deck you selected can't play, in one plain line, or null. */
export function deckTrouble(save: SaveData): string | null {
  const choice = selectedChoice(save);
  if (!choice) return "Pick a deck to bring.";
  if (choice.isReady) return null;
  if (choice.cards.length === 0) {
    return `${choice.name} is empty. Build it under Decks, or pick another.`;
  }
  return `${choice.name} can't play yet. ${choice.problem}. Or pick another deck.`;
}

/** The faction you play now: your selected deck's, else your first. */
export function activeFaction(save: SaveData): FactionId {
  return selectedChoice(save)?.faction ?? save.career.first ?? "brass";
}
