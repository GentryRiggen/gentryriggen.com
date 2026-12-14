import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  type DeckChoice,
  type DeckRef,
  refKey,
} from "@/lib/hardpoint/deck/choices";
import { recordLine } from "@/lib/hardpoint/match";
import {
  type RankedState,
  rankName,
  starsFor,
} from "@/lib/hardpoint/ranked/ranks";
import LockIcon from "../deck/LockIcon";
import FactionBadge from "../faction/FactionBadge";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface DeckPickerProps {
  choices: readonly DeckChoice[];
  selected: DeckRef;
  onSelect: (ref: DeckRef) => void;
  /** Opens the deck list ("Decks ›"); left out until decks open (0.24.0). */
  onEditDecks?: () => void;
  /** The section's title ("Your deck", "Play as"). */
  title?: string;
  /** Each faction's ladder: shown on each deck (ranked). */
  ladders?: Readonly<Record<FactionId, RankedState>>;
}

export const SECTION_TITLE = `${DISPLAY} text-sm font-bold tracking-wide text-[#e6edf0]/70 uppercase md:text-base`;
export const PICKED = "border-[#ffc145] bg-[#2a2210] ring-2 ring-[#ffc145]/40";
export const UNPICKED = "border-[#334155] bg-[#1a232d]/90";

/**
 * Which deck to bring, each in its faction's colour: every unlocked
 * faction's starter (with a lock: it can't be edited yet), then your own
 * decks. Only ready ones can be picked; one that isn't says why on it
 * (over its Clearance, say). The pick stays highlighted; nothing flashes.
 */
export default function DeckPicker({
  choices,
  selected,
  onSelect,
  onEditDecks,
  title = "Your deck",
  ladders,
}: DeckPickerProps) {
  const hasReady = choices.some((c) => c.isReady);
  return (
    <section
      aria-labelledby="hp-pick-decks"
      className="@container flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="hp-pick-decks" className={SECTION_TITLE}>
          {title}
        </h2>
        {onEditDecks && (
          <button
            type="button"
            data-testid="hp-setup-edit-decks"
            onClick={onEditDecks}
            className={`${DISPLAY} relative min-h-9 touch-manipulation rounded-lg px-2 text-sm font-bold text-[#7dd3fc] hp-big:min-h-11 hp-big:text-lg after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
          >
            Decks ›
          </button>
        )}
      </div>
      {/* Three across only when the section itself is wide: on an iPad in
          landscape the ranked screen puts it in a narrow side column. */}
      <div
        role="radiogroup"
        aria-label={title}
        className="grid grid-cols-2 gap-2 @min-[480px]:grid-cols-3"
      >
        {choices.map((choice) => {
          const isPicked = choice.ref === selected && choice.isReady;
          const ladder = ladders?.[choice.faction];
          return (
            <button
              key={refKey(choice.ref)}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={!choice.isReady}
              data-testid={`hp-setup-deck-${refKey(choice.ref)}`}
              data-faction={choice.faction}
              data-starter={choice.isStarter}
              onClick={() => onSelect(choice.ref)}
              className={`flex min-h-20 min-w-0 touch-manipulation flex-col items-start gap-1 overflow-hidden rounded-xl border-2 p-2 text-left hp-big:min-h-28 hp-big:gap-1.5 hp-big:rounded-2xl hp-big:p-3 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] disabled:opacity-45 ${
                isPicked ? PICKED : UNPICKED
              }`}
            >
              <span
                aria-hidden="true"
                className={`-mx-2 -mt-2 mb-0.5 block h-1 self-stretch hp-big:-mx-3 hp-big:-mt-3 hp-big:mb-1 hp-big:h-1.5 ${factionStyle(choice.faction).header}`}
              />
              <span
                className={`${DISPLAY} flex w-full min-w-0 items-center gap-1 text-base leading-tight font-bold text-[#e6edf0] hp-big:gap-1.5 hp-big:text-xl`}
              >
                {choice.isStarter && (
                  <LockIcon className="size-3.5 text-[#e6edf0]/60 hp-big:size-4" />
                )}
                <span className="line-clamp-2 min-w-0 break-words">
                  {choice.name}
                </span>
              </span>
              <FactionBadge faction={choice.faction} size="small" />
              <span
                data-testid={`hp-setup-deck-note-${refKey(choice.ref)}`}
                className={`mt-auto text-xs hp-big:text-sm ${
                  choice.isReady ? "text-[#e6edf0]/60" : "text-[#fca5a5]/90"
                }`}
              >
                {!choice.isReady
                  ? (choice.problem ?? "Needs fixing")
                  : ladder
                    ? `${rankName(ladder.rank)} · ${ladder.stars}/${starsFor(ladder.rank)}★`
                    : `${choice.isStarter ? "Starter · " : ""}${recordLine(choice.record)}`}
              </span>
            </button>
          );
        })}
      </div>
      {!hasReady && (
        <p className="text-sm text-[#fca5a5]">
          None of your decks is ready. Edit one to battle.
        </p>
      )}
    </section>
  );
}
