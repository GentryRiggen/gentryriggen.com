/**
 * Which deck and faction a save plays now. Pure, shared by the screens and
 * the path between battles (./path/path.ts).
 */

import type { FactionId } from "./battle/types";
import { type ClearanceBy, type DeckRef, readyChoice } from "./deck/choices";
import type { MatchMode } from "./match";
import type { SaveData } from "./save";
import { fieldedClearances, ownedArsenals, ownedClearances } from "./tree/tree";

/**
 * The Clearance your decks are checked against (0.19.0): what each
 * faction fields in ranked, what it owns in Practice.
 */
export function clearanceFor(save: SaveData, mode: MatchMode): ClearanceBy {
  return mode === "ranked"
    ? fieldedClearances(save.career, save.trees)
    : ownedClearances(save.trees);
}

/** Your selected deck if it can play, else your first one that can. */
export function readyDeck(save: SaveData, mode: MatchMode): DeckRef | null {
  return (
    readyChoice(
      save.decks,
      save.career,
      save.selectedDeck,
      clearanceFor(save, mode),
      ownedArsenals(save.trees)
    )?.ref ?? null
  );
}

/** The faction you play ranked now: your selected deck's, else your first. */
export function activeFaction(save: SaveData): FactionId {
  return (
    readyChoice(
      save.decks,
      save.career,
      save.selectedDeck,
      clearanceFor(save, "ranked"),
      ownedArsenals(save.trees)
    )?.faction ??
    save.career.first ??
    "brass"
  );
}
