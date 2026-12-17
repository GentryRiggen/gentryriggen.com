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
import { NEON_VAR } from "../faction/factionStyle";
import Chevron from "./Chevron";
import FactionName from "./FactionName";
import { FOCUS, HEADING, MUTED, TEXT_BUTTON } from "./look";

interface DeckPickerProps {
  choices: readonly DeckChoice[];
  selected: DeckRef;
  onSelect: (ref: DeckRef) => void;
  /** Opens the deck list ("Decks ›"); left out until decks open (0.24.0). */
  onEditDecks?: () => void;
  /** The section's title ("Your deck", "Play as"). */
  title?: string;
  /** Why the deck you selected can't play, in one line (0.60.0). */
  trouble?: string | null;
  /** Each faction's ladder: shown on each deck (ranked). */
  ladders?: Readonly<Record<FactionId, RankedState>>;
}

export const SECTION_TITLE = `${HEADING} text-2xl md:text-3xl`;
/** A picked tile wears its own faction's edge (`--hp-neon`). */
export const PICKED = "border-[var(--hp-neon,#e4ff1a)] bg-[#12151b]";
export const UNPICKED = "border-[#262b33] bg-black active:bg-[#12151b]";

/**
 * Which deck to bring: your own decks, then every unlocked faction's
 * starter (with a lock: it can't be edited). Only ready ones can be picked;
 * one that isn't says why on it. The pick keeps its faction's neon edge;
 * nothing flashes. A selected deck that can't play is never swapped for
 * another: a line says what is wrong, and you pick.
 */
export default function DeckPicker({
  choices,
  selected,
  onSelect,
  onEditDecks,
  title = "Your deck",
  trouble = null,
  ladders,
}: DeckPickerProps) {
  return (
    <section
      aria-labelledby="hp-pick-decks"
      className="@container flex flex-col gap-2"
    >
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 id="hp-pick-decks" className={SECTION_TITLE}>
          {title}
        </h2>
        {onEditDecks && (
          <button
            type="button"
            data-testid="hp-setup-edit-decks"
            onClick={onEditDecks}
            className={`${TEXT_BUTTON} -mr-2 flex min-h-11 items-center gap-1 px-2 text-sm hp-big:text-base`}
          >
            Decks
            <Chevron className="size-3.5" />
          </button>
        )}
      </div>
      {trouble && (
        <p
          data-testid="hp-deck-trouble"
          role="status"
          className="text-sm leading-snug text-[#ff5c86] hp-big:text-base"
        >
          {trouble}
        </p>
      )}
      {/* Three across only when the section itself is wide: on an iPad in
          landscape the ranked screen puts it in a narrow side column. Four
          never leave one on its own row. */}
      <div
        role="radiogroup"
        aria-label={title}
        className={`grid grid-cols-2 gap-2 ${
          choices.length === 4
            ? "@min-[680px]:grid-cols-4"
            : "@min-[480px]:grid-cols-3"
        }`}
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
              className={`${NEON_VAR[choice.faction]} ${FOCUS} flex min-h-24 min-w-0 touch-manipulation flex-col items-start gap-1 rounded-[4px] border p-3 text-left transition-colors hp-big:min-h-28 hp-big:p-4 ${
                isPicked ? PICKED : UNPICKED
              }`}
            >
              <span
                className={`flex w-full min-w-0 items-start gap-1.5 ${choice.isReady ? "" : "opacity-45"}`}
              >
                <span
                  className={`${HEADING} line-clamp-2 min-w-0 flex-1 text-xl break-words hp-big:text-2xl`}
                >
                  {choice.name}
                </span>
                {choice.isStarter && (
                  <LockIcon className="mt-0.5 size-3.5 shrink-0 text-[#6b7480]" />
                )}
              </span>
              <FactionName
                faction={choice.faction}
                className={`text-xs hp-big:text-sm ${choice.isReady ? "" : "opacity-45"}`}
              />
              <span
                data-testid={`hp-setup-deck-note-${refKey(choice.ref)}`}
                className={`mt-auto text-xs hp-big:text-sm ${
                  choice.isReady ? MUTED : "text-[#ff5c86]"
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
    </section>
  );
}
