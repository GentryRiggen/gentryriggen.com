"use client";

import { type KeyboardEvent, useRef } from "react";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { DeckChoice, DeckRef } from "@/lib/hardpoint/deck/choices";
import type { RankedState } from "@/lib/hardpoint/ranked/ranks";
import { DISPLAY, GHOST_BUTTON, SAFE_BOTTOM, SAFE_SIDES } from "../styles";
import DeckPicker from "./DeckPicker";
import { MUTED, SHEET } from "./look";
import TopExit from "./TopExit";
import { useFocusTrap } from "./useFocusTrap";

interface DeckSheetProps {
  choices: readonly DeckChoice[];
  /** The deck in the battle now. */
  selected: DeckRef;
  onSelect: (ref: DeckRef) => void;
  onClose: () => void;
  /** Ranked: each deck shows its ladder, and the line says why. */
  ladders?: Readonly<Record<FactionId, RankedState>>;
  /** Why the deck just picked didn't change, in plain words. */
  refusal?: string | null;
}

/** The matchup's deck chip, which opened the sheet: focus goes back to it. */
const changeButton = () =>
  document.querySelector<HTMLElement>('[data-testid="hp-entrance-deck"]');

/**
 * Change deck at the matchup (0.82.0): the same picker as everywhere, in a
 * sheet over the showdown. A pick swaps the deck for this battle and
 * closes it; Keep, Back at the top or Escape leaves it as it was. A pick
 * that can't be made keeps it open and says why. Above the matchup's own
 * layer, so its taps never reach the scene behind; Tab stays inside it.
 */
export default function DeckSheet({
  choices,
  selected,
  onSelect,
  onClose,
  ladders,
  refusal = null,
}: DeckSheetProps) {
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel, changeButton);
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
      ref={panel}
      onKeyDown={handleKey}
      className={`fixed inset-0 z-[60] flex items-end justify-center bg-[#05080c]/60 pt-[calc(max(0.5rem,env(safe-area-inset-top))+3.5rem)] backdrop-blur-sm sm:items-center ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit label="Back" testId="hp-deck-sheet-back" onClick={onClose} />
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
        {refusal && (
          <p
            role="alert"
            data-testid="hp-deck-sheet-refusal"
            className="text-base leading-snug font-medium text-white"
          >
            {refusal}
          </p>
        )}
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
