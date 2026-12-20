"use client";

import { Fragment, useState } from "react";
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
import DeckCover from "../deck/DeckCover";
import DeckView from "../deck/DeckView";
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
  /** Why the deck you selected can't play, in one line (0.61.0). */
  trouble?: string | null;
  /** Each faction's ladder: shown on each deck (ranked). */
  ladders?: Readonly<Record<FactionId, RankedState>>;
}

export const SECTION_TITLE = `${HEADING} text-2xl md:text-3xl`;
/**
 * Smoked glass over a deck's cover (0.82.0): dark where its name sits,
 * the picture showing through toward the right.
 */
export const COVER_SMOKE =
  "bg-[linear-gradient(to_right,rgba(8,12,18,.92)_25%,rgba(8,12,18,.55)_70%,rgba(8,12,18,.35))]";
/** A picked tile wears its own faction's edge (`--hp-neon`). */
/**
 * A tile's note in pieces that each stay whole ("Recruit ·", "0/3★"), so
 * beside See deck (0.84.0) it breaks between them, never inside one.
 */
function noteParts(parts: readonly string[]) {
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="whitespace-nowrap">
        {part}
        {i < parts.length - 1 && " ·"}
      </span>
    </Fragment>
  ));
}

export const PICKED = "border-[var(--hp-neon,#f2c14e)] bg-white/10";
export const UNPICKED = "border-white/15 bg-[#0b1118] active:bg-white/10";

/**
 * Which deck to bring: your own decks, then every unlocked faction's
 * starter (with a lock: it can't be edited). Only ready ones can be picked;
 * one that isn't says why on it. The pick keeps its faction's neon edge;
 * nothing flashes. A selected deck that can't play is never swapped for
 * another: a line says what is wrong, and you pick. Each tile's "See deck"
 * (0.84.0) opens its cards read-only, without picking it.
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
  const [viewing, setViewing] = useState<DeckRef | null>(null);
  const viewed =
    viewing === null ? null : choices.find((c) => c.ref === viewing);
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
          className="text-sm leading-snug text-[#ff8a80] hp-big:text-base"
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
            <div key={refKey(choice.ref)} className="relative flex min-w-0">
              <button
                type="button"
                role="radio"
                aria-checked={isPicked}
                disabled={!choice.isReady}
                data-testid={`hp-setup-deck-${refKey(choice.ref)}`}
                data-faction={choice.faction}
                data-starter={choice.isStarter}
                onClick={() => onSelect(choice.ref)}
                className={`${NEON_VAR[choice.faction]} ${FOCUS} relative isolate flex min-h-24 w-full min-w-0 touch-manipulation flex-col items-start gap-1 overflow-hidden rounded-[6px] border p-3 text-left transition-colors hp-big:min-h-28 hp-big:p-4 ${
                  isPicked ? PICKED : UNPICKED
                }`}
              >
                {/* The cover, under smoked glass so the name reads. */}
                <DeckCover
                  card={choice.cover}
                  faction={choice.faction}
                  className={`absolute inset-0 -z-10 ${choice.isReady ? "" : "opacity-35"}`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 -z-10 ${COVER_SMOKE}`}
                />
                <span
                  className={`flex w-full min-w-0 items-start gap-1.5 ${choice.isReady ? "" : "opacity-45"}`}
                >
                  <span
                    className={`${HEADING} line-clamp-2 min-w-0 flex-1 text-xl break-words hp-big:text-2xl`}
                  >
                    {choice.name}
                  </span>
                </span>
                <FactionName
                  faction={choice.faction}
                  className={`text-xs hp-big:text-sm ${choice.isReady ? "" : "opacity-45"}`}
                />
                <span
                  data-testid={`hp-setup-deck-note-${refKey(choice.ref)}`}
                  className={`mt-auto pr-[4.5rem] text-xs hp-big:pr-24 hp-big:text-sm ${
                    choice.isReady ? MUTED : "text-[#ff8a80]"
                  }`}
                >
                  {!choice.isReady
                    ? (choice.problem ?? "Needs fixing")
                    : noteParts(
                        ladder
                          ? [
                              rankName(ladder.rank),
                              `${ladder.stars}/${starsFor(ladder.rank)}★`,
                            ]
                          : [
                              ...(choice.isStarter ? ["Starter"] : []),
                              recordLine(choice.record),
                            ]
                      )}
                </span>
              </button>
              <button
                type="button"
                data-testid={`hp-setup-deck-view-${refKey(choice.ref)}`}
                aria-label={`See deck: ${choice.name}`}
                onClick={() => setViewing(choice.ref)}
                className={`${FOCUS} group absolute right-1 bottom-1 flex min-h-11 touch-manipulation items-end rounded-[4px] p-1.5 hp-big:right-2 hp-big:bottom-2`}
              >
                <span className="rounded-[4px] border border-white/25 bg-[#05080c]/55 px-2 py-1 text-xs leading-none font-medium text-[#eef2f7] transition-colors group-active:bg-white/15 hp-big:text-sm">
                  See deck
                </span>
              </button>
            </div>
          );
        })}
      </div>
      {viewed && (
        <DeckView
          deck={viewed}
          returnTo={() =>
            document.querySelector<HTMLElement>(
              `[data-testid="hp-setup-deck-view-${refKey(viewed.ref)}"]`
            )
          }
          onClose={() => setViewing(null)}
        />
      )}
    </section>
  );
}
