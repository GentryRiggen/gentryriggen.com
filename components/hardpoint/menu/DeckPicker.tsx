import type { Doctrine } from "@/lib/hardpoint/battle/types";
import {
  deckProblems,
  doctrinesOf,
  isDeckValid,
} from "@/lib/hardpoint/deck/rules";
import { recordLine } from "@/lib/hardpoint/match";
import { DOCTRINE_UNLOCKS, rankName } from "@/lib/hardpoint/ranked/ranks";
import type { DeckSlot } from "@/lib/hardpoint/save";
import DoctrineChip from "../deck/DoctrineChip";
import { DISPLAY } from "../styles";

interface DeckPickerProps {
  decks: readonly DeckSlot[];
  selectedDeck: number;
  /** Doctrines open on the ladder: a deck using another can't play. */
  unlocked: readonly Doctrine[];
  onSelectDeck: (slot: number) => void;
  onEditDecks: () => void;
}

export const SECTION_TITLE = `${DISPLAY} text-sm font-bold tracking-wide text-[#e6edf0]/70 uppercase`;
export const PICKED = "border-[#ffc145] bg-[#2a2210] ring-2 ring-[#ffc145]/40";
export const UNPICKED = "border-[#334155] bg-[#1a232d]/90";

/** Why a deck can't play, in a couple of words. */
function blockedLine(deck: DeckSlot, unlocked: readonly Doctrine[]): string {
  const locked = doctrinesOf(deck.cards).find(
    (d) => !unlocked.includes(d) && d !== "neutral"
  );
  if (locked && deckProblems(deck.cards).length === 0) {
    return `Locked · ${rankName(DOCTRINE_UNLOCKS[locked])}`;
  }
  return "Needs fixing";
}

/**
 * Which of your three decks to bring: only ready ones can be picked (a
 * deck with a locked doctrine says when it opens). The pick stays
 * highlighted; nothing flashes.
 */
export default function DeckPicker({
  decks,
  selectedDeck,
  unlocked,
  onSelectDeck,
  onEditDecks,
}: DeckPickerProps) {
  const hasValidDeck = decks.some((d) => isDeckValid(d.cards, unlocked));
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
          const isValid = isDeckValid(slot.cards, unlocked);
          const isPicked = i === selectedDeck && isValid;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={!isValid}
              data-testid={`hp-setup-deck-${i}`}
              onClick={() => onSelectDeck(i)}
              className={`flex min-h-20 touch-manipulation flex-col items-start gap-1 rounded-xl border-2 p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] disabled:opacity-45 ${
                isPicked ? PICKED : UNPICKED
              }`}
            >
              <span
                className={`${DISPLAY} w-full truncate text-base leading-tight font-bold text-[#e6edf0]`}
              >
                {slot.name}
              </span>
              <span className="flex flex-wrap gap-1">
                {doctrinesOf(slot.cards).map((d) => (
                  <DoctrineChip key={d} doctrine={d} size="small" />
                ))}
              </span>
              <span className="mt-auto text-xs text-[#e6edf0]/60">
                {isValid
                  ? recordLine(slot.record)
                  : blockedLine(slot, unlocked)}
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
