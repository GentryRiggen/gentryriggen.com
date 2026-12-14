import { DECK_RULES } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import { recordLine } from "@/lib/hardpoint/match";
import { deckProblems } from "@/lib/hardpoint/deck/rules";
import type { DeckSlot } from "@/lib/hardpoint/save";
import FactionBadge from "../faction/FactionBadge";
import { factionStyle } from "../faction/factionStyle";
import ScreenHeader from "../menu/ScreenHeader";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";

interface DeckSlotsProps {
  decks: readonly DeckSlot[];
  onEdit: (slot: number) => void;
  onBack: () => void;
}

/** Your three decks: each one's name, faction and whether it can play. */
export default function DeckSlots({ decks, onEdit, onBack }: DeckSlotsProps) {
  return (
    <main
      data-testid="hp-decks"
      className={`flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex w-full max-w-md flex-col gap-4">
        <ScreenHeader title="Your decks" onBack={onBack} />
        <p className="text-sm text-[#e6edf0]/75">
          {DECK_RULES.size} cards, at most {DECK_RULES.maxCopies} of each, from
          one faction plus Neutral cards.
        </p>
        <ul className="flex flex-col gap-3">
          {decks.map((deck, i) => {
            const problems = deckProblems(deck.cards, deck.faction);
            const tone = factionStyle(deck.faction);
            const isValid = problems.length === 0;
            const played = deck.record.won + deck.record.lost > 0;
            return (
              <li key={i}>
                <button
                  type="button"
                  data-testid={`hp-deck-slot-${i}`}
                  data-valid={isValid}
                  onClick={() => onEdit(i)}
                  data-faction={deck.faction}
                  aria-label={`${deck.name}, ${FACTIONS[deck.faction].name}, ${isValid ? "ready" : "needs fixing"}. Edit.`}
                  className={`flex w-full touch-manipulation flex-col gap-2 overflow-hidden rounded-2xl border-2 bg-[#1a232d]/90 p-4 text-left shadow-[0_10px_30px_rgba(0,0,0,.45)] transition-colors active:bg-[#243140] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${tone.border}`}
                >
                  <span
                    aria-hidden="true"
                    className={`-mx-4 -mt-4 mb-0.5 block h-1.5 ${tone.header}`}
                  />
                  <span className="flex items-baseline justify-between gap-2">
                    <span
                      className={`${DISPLAY} min-w-0 truncate text-xl font-bold text-[#e6edf0]`}
                    >
                      {deck.name}
                    </span>
                    <span
                      className={`${DISPLAY} shrink-0 text-sm font-bold ${
                        isValid ? "text-[#86efac]" : "text-[#fca5a5]"
                      }`}
                    >
                      {isValid ? "✓ Ready" : "Needs fixing"}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <FactionBadge faction={deck.faction} isFull />
                    <span className="text-sm text-[#e6edf0]/70">
                      {deck.cards.length}/{DECK_RULES.size} cards
                      {played ? ` · ${recordLine(deck.record)}` : ""}
                    </span>
                  </span>
                  {!isValid && (
                    <span className="text-sm text-[#fca5a5]/90">
                      {problems[0]}
                    </span>
                  )}
                  <span
                    className={`${DISPLAY} self-end text-sm font-bold text-[#7dd3fc]`}
                  >
                    Edit ›
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
