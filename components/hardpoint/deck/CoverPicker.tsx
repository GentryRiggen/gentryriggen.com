"use client";

import type { KeyboardEvent } from "react";
import { cardDef } from "@/lib/hardpoint/battle/cards";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import { NEON_VAR } from "../faction/factionStyle";
import { BACKDROP, FOCUS, HEADING, MUTED, SHEET } from "../menu/look";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import DeckCover from "./DeckCover";

interface CoverPickerProps {
  /** The deck's cards, one of each, in the order the deck lists them. */
  cards: readonly CardId[];
  faction: FactionId;
  /** The cover the deck shows now. */
  current: CardId | null;
  onPick: (card: CardId) => void;
  onClose: () => void;
}

/**
 * Pick a deck's cover (0.82.0): every card in it as its picture, the
 * current one edged in the faction's light. A tap picks and closes; Done
 * or Escape keeps what it was.
 */
export default function CoverPicker({
  cards,
  faction,
  current,
  onPick,
  onClose,
}: CoverPickerProps) {
  const handleKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    onClose();
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-cover-title"
      data-testid="hp-cover-picker"
      onKeyDown={handleKey}
      className={`${BACKDROP} items-end sm:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${SHEET} ${NEON_VAR[faction]} hp-rise flex max-h-full w-full max-w-lg flex-col gap-3`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="hp-cover-title" className={`${HEADING} text-3xl`}>
            Cover
          </h2>
          <button
            type="button"
            autoFocus
            data-testid="hp-cover-done"
            onClick={onClose}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-11 px-4 text-xl leading-none`}
          >
            Done
          </button>
        </div>
        <p className={`text-sm leading-snug ${MUTED}`}>
          The card whose picture marks this deck.
        </p>
        <ul
          role="radiogroup"
          aria-label="Cover"
          className="-mx-1 grid grid-cols-3 gap-2 overflow-y-auto px-1 py-1 sm:grid-cols-4"
        >
          {cards.map((id) => {
            const isPicked = id === current;
            return (
              <li key={id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isPicked}
                  data-testid={`hp-cover-${id}`}
                  onClick={() => onPick(id)}
                  className={`${FOCUS} flex w-full touch-manipulation flex-col gap-1 rounded-[4px] text-left active:opacity-80`}
                >
                  <DeckCover
                    card={id}
                    faction={faction}
                    className={`aspect-[4/5] w-full overflow-hidden rounded-[4px] border-2 ${
                      isPicked
                        ? "border-[var(--hp-neon)]"
                        : "border-transparent"
                    }`}
                  />
                  <span
                    className={`${DISPLAY} truncate text-base leading-tight font-semibold ${
                      isPicked ? "text-white" : "text-[#c3cad4]"
                    }`}
                  >
                    {isPicked ? "✓ " : ""}
                    {cardDef(id).name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
