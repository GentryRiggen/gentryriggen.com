"use client";

import type { KeyboardEvent } from "react";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { DeckChoice, DeckRef } from "@/lib/hardpoint/deck/choices";
import type { RankedState } from "@/lib/hardpoint/ranked/ranks";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import DeckPicker from "./DeckPicker";
import { MUTED, SHEET } from "./look";

interface DeckSheetProps {
  choices: readonly DeckChoice[];
  /** The deck in the battle now. */
  selected: DeckRef;
  onSelect: (ref: DeckRef) => void;
  onClose: () => void;
  /** Ranked: each deck shows its ladder, and the line says why. */
  ladders?: Readonly<Record<FactionId, RankedState>>;
}

/**
 * Change deck at the matchup (0.82.0): the same picker as everywhere, in a
 * sheet over the showdown. A pick swaps the deck for this battle and
 * closes it; Keep (or Escape) leaves it as it was. Above the matchup's
 * own layer, so its taps never reach the scene behind.
 */
export default function DeckSheet({
  choices,
  selected,
  onSelect,
  onClose,
  ladders,
}: DeckSheetProps) {
  const handleKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    // The matchup's own keys (Escape skips) leave a handled key alone.
    event.preventDefault();
    onClose();
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Change deck"
      data-testid="hp-deck-sheet"
      onKeyDown={handleKey}
      className={`fixed inset-0 z-[60] flex items-end justify-center bg-[#05080c]/60 backdrop-blur-sm sm:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${SHEET} hp-rise flex max-h-full w-full max-w-2xl flex-col gap-3 overflow-y-auto p-4 sm:p-6`}
      >
        <DeckPicker
          title={ladders ? "Play as" : "Your deck"}
          choices={choices}
          selected={selected}
          onSelect={onSelect}
          ladders={ladders}
        />
        {ladders && (
          <p className={`text-sm leading-snug ${MUTED}`}>
            A ranked win or loss counts on the ladder of the deck you bring.
          </p>
        )}
        <button
          type="button"
          autoFocus
          data-testid="hp-deck-sheet-keep"
          onClick={onClose}
          className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 shrink-0 text-xl`}
        >
          Keep this deck
        </button>
      </div>
    </div>
  );
}
