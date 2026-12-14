import { isDeckValid } from "@/lib/hardpoint/deck/rules";
import { recordLine } from "@/lib/hardpoint/match";
import type { DeckSlot } from "@/lib/hardpoint/save";
import FactionBadge from "../faction/FactionBadge";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface DeckPickerProps {
  decks: readonly DeckSlot[];
  selectedDeck: number;
  onSelectDeck: (slot: number) => void;
  onEditDecks: () => void;
}

export const SECTION_TITLE = `${DISPLAY} text-sm font-bold tracking-wide text-[#e6edf0]/70 uppercase`;
export const PICKED = "border-[#ffc145] bg-[#2a2210] ring-2 ring-[#ffc145]/40";
export const UNPICKED = "border-[#334155] bg-[#1a232d]/90";

/**
 * Which of your three decks to bring, each in its faction's colour: only
 * ready ones can be picked. The pick stays highlighted; nothing flashes.
 */
export default function DeckPicker({
  decks,
  selectedDeck,
  onSelectDeck,
  onEditDecks,
}: DeckPickerProps) {
  const hasValidDeck = decks.some((d) => isDeckValid(d.cards, d.faction));
  return (
    <section aria-labelledby="hp-pick-decks" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 id="hp-pick-decks" className={SECTION_TITLE}>
          Your deck
        </h2>
        <button
          type="button"
          data-testid="hp-setup-edit-decks"
          onClick={onEditDecks}
          className={`${DISPLAY} relative min-h-9 touch-manipulation rounded-lg px-2 text-sm font-bold text-[#7dd3fc] after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
        >
          Edit decks ›
        </button>
      </div>
      <div
        role="radiogroup"
        aria-label="Your deck"
        className="grid grid-cols-3 gap-2"
      >
        {decks.map((slot, i) => {
          const isValid = isDeckValid(slot.cards, slot.faction);
          const isPicked = i === selectedDeck && isValid;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={!isValid}
              data-testid={`hp-setup-deck-${i}`}
              data-faction={slot.faction}
              onClick={() => onSelectDeck(i)}
              className={`flex min-h-20 min-w-0 touch-manipulation flex-col items-start gap-1 overflow-hidden rounded-xl border-2 p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] disabled:opacity-45 ${
                isPicked ? PICKED : UNPICKED
              }`}
            >
              <span
                aria-hidden="true"
                className={`-mx-2 -mt-2 mb-0.5 block h-1 self-stretch ${factionStyle(slot.faction).header}`}
              />
              <span
                className={`${DISPLAY} w-full truncate text-base leading-tight font-bold text-[#e6edf0]`}
              >
                {slot.name}
              </span>
              <FactionBadge faction={slot.faction} size="small" />
              <span className="mt-auto text-xs text-[#e6edf0]/60">
                {isValid ? recordLine(slot.record) : "Needs fixing"}
              </span>
            </button>
          );
        })}
      </div>
      {!hasValidDeck && (
        <p className="text-sm text-[#fca5a5]">
          None of your decks is ready. Edit one to battle.
        </p>
      )}
    </section>
  );
}
