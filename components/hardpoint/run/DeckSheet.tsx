import { useEffect } from "react";
import { upgradeSteps } from "@/lib/hardpoint/battle/cards";
import { sortedDeck } from "@/lib/hardpoint/run/run";
import type { DeckCard } from "@/lib/hardpoint/run/types";
import { cardName } from "../battle/cardName";
import MechCard from "../battle/MechCard";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";

interface DeckSheetProps {
  deck: readonly DeckCard[];
  onClose: () => void;
}

/** Your whole run deck, cheapest first, upgrades showing. */
export default function DeckSheet({ deck, onClose }: DeckSheetProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const upgradedCount = deck.filter((c) => upgradeSteps(c) > 0).length;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-deck-title"
      data-testid="hp-deck"
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-end justify-center bg-[#0b0f14]/75 backdrop-blur-[2px] sm:items-center ${SAFE_INSETS}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="hp-rise flex max-h-[92%] w-full max-w-2xl flex-col gap-3 rounded-t-3xl border-2 border-b-0 border-[#d97706] bg-[#1a232d] p-4 pb-5 shadow-[0_-12px_40px_rgba(0,0,0,.6)] sm:rounded-3xl sm:border-b-2"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="hp-deck-title"
            className={`${DISPLAY} text-2xl font-black tracking-wide text-[#ffc145]`}
          >
            Your deck
          </h2>
          <p className="text-sm text-[#e6edf0]/70">
            {deck.length} cards · {upgradedCount} upgraded
          </p>
        </div>
        <ul className="grid min-h-0 grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-5">
          {sortedDeck(deck).map((card) => (
            <li
              key={card.id}
              aria-label={cardName(card)}
              className="aspect-[3/4]"
            >
              <MechCard {...card} size="large" />
            </li>
          ))}
        </ul>
        <button
          type="button"
          data-testid="hp-deck-close"
          onClick={onClose}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-12 text-lg font-bold`}
        >
          Done
        </button>
      </div>
    </div>
  );
}
