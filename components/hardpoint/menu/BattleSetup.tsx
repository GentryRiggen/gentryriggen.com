"use client";

import { useState } from "react";
import {
  COMMANDERS,
  type CommanderId,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import { doctrinesOf, isDeckValid } from "@/lib/hardpoint/deck/rules";
import { type WinLoss, recordLine } from "@/lib/hardpoint/match";
import type { DeckSlot } from "@/lib/hardpoint/save";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import DoctrineChip from "../deck/DoctrineChip";
import ScreenHeader from "./ScreenHeader";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface BattleSetupProps {
  decks: readonly DeckSlot[];
  selectedDeck: number;
  vs: Readonly<Record<CommanderId, WinLoss>>;
  /** Who you fought last: picked already, and the button says Play again. */
  lastOpponent: CommanderId | null;
  onSelectDeck: (slot: number) => void;
  onFight: (commander: CommanderId) => void;
  onEditDecks: () => void;
  onBack: () => void;
}

const SECTION_TITLE = `${DISPLAY} text-sm font-bold tracking-wide text-[#e6edf0]/70 uppercase`;
const PICKED = "border-[#ffc145] bg-[#2a2210] ring-2 ring-[#ffc145]/40";
const UNPICKED = "border-[#334155] bg-[#1a232d]/90";

/**
 * Before a battle: which of your decks to bring (only legal ones), and
 * which of the six commanders to fight, each with their face, their
 * tagline, their deck's doctrines and your record against them. A pick
 * stays highlighted; nothing flashes to say what to pick.
 */
export default function BattleSetup({
  decks,
  selectedDeck,
  vs,
  lastOpponent,
  onSelectDeck,
  onFight,
  onEditDecks,
  onBack,
}: BattleSetupProps) {
  const [foe, setFoe] = useState<CommanderId | null>(lastOpponent);
  const deck = decks[selectedDeck];
  const isDeckReady = !!deck && isDeckValid(deck.cards);
  const hasValidDeck = decks.some((d) => isDeckValid(d.cards));
  const picked = COMMANDERS.find((c) => c.id === foe) ?? null;
  const fightLabel = !picked
    ? "Pick an opponent"
    : !isDeckReady
      ? "Pick a ready deck"
      : picked.id === lastOpponent
        ? "Play again"
        : `Fight ${surnameOf(picked)}`;

  return (
    <main
      data-testid="hp-setup"
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 md:max-w-3xl">
        <ScreenHeader title="Battle" onBack={onBack} />
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2">
          <section
            aria-labelledby="hp-setup-decks"
            className="flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="hp-setup-decks" className={SECTION_TITLE}>
                Your deck
              </h2>
              <button
                type="button"
                data-testid="hp-setup-edit-decks"
                onClick={onEditDecks}
                className={`${DISPLAY} min-h-9 touch-manipulation rounded-lg px-2 text-sm font-bold text-[#7dd3fc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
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
                const isValid = isDeckValid(slot.cards);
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

          <section
            aria-labelledby="hp-setup-foes"
            className="flex flex-col gap-2"
          >
            <h2 id="hp-setup-foes" className={SECTION_TITLE}>
              Opponent · easiest first
            </h2>
            <div
              role="radiogroup"
              aria-label="Opponent"
              className="grid grid-cols-2 gap-2 md:grid-cols-3"
            >
              {COMMANDERS.map((c) => {
                const isPicked = c.id === foe;
                const record = vs[c.id];
                const played = record.won + record.lost > 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={isPicked}
                    data-testid={`hp-setup-foe-${c.id}`}
                    onClick={() => setFoe(c.id)}
                    className={`flex touch-manipulation items-stretch gap-2 overflow-hidden rounded-xl border-2 p-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                      isPicked ? PICKED : UNPICKED
                    }`}
                  >
                    <span
                      className={`relative h-16 w-12 shrink-0 overflow-hidden rounded-lg ${PORTRAIT_TILE[c.id]}`}
                    >
                      <Portrait id={c.id} className={PORTRAIT_FILL} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span
                        className={`${DISPLAY} truncate text-sm leading-tight font-bold ${
                          c.isBoss ? "text-[#fca5a5]" : "text-[#e6edf0]"
                        }`}
                      >
                        {c.name}
                      </span>
                      <span className="truncate text-xs leading-tight text-[#e6edf0]/65">
                        {c.title}
                      </span>
                      <span className="flex flex-wrap gap-1">
                        {doctrinesOf(c.deck).map((d) => (
                          <DoctrineChip key={d} doctrine={d} size="small" />
                        ))}
                      </span>
                      <span
                        data-testid={`hp-setup-record-${c.id}`}
                        className="mt-auto text-[11px] leading-tight text-[#e6edf0]/55"
                      >
                        {played
                          ? `You: ${recordLine(record)}`
                          : "Not fought yet"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
        <div className="flex shrink-0 gap-2">
          {!hasValidDeck && (
            <button
              type="button"
              onClick={onEditDecks}
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 flex-1 text-lg`}
            >
              Edit decks
            </button>
          )}
          <button
            type="button"
            data-testid="hp-fight"
            disabled={!picked || !isDeckReady}
            onClick={() => picked && onFight(picked.id)}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 flex-[2] text-xl font-black tracking-wide uppercase disabled:opacity-40`}
          >
            {fightLabel}
          </button>
        </div>
      </div>
    </main>
  );
}
