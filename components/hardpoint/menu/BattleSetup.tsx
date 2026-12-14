"use client";

import { useState } from "react";
import { RULES } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import {
  COMMANDERS,
  type Commander,
  type CommanderId,
  LEADERS,
  OPPONENTS,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import type { DeckChoice, DeckRef } from "@/lib/hardpoint/deck/choices";
import { type WinLoss, recordLine } from "@/lib/hardpoint/match";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import FactionBadge from "../faction/FactionBadge";
import { factionStyle } from "../faction/factionStyle";
import DeckPicker, { PICKED, SECTION_TITLE, UNPICKED } from "./DeckPicker";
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
  /** The decks you may bring (lib/hardpoint/deck/choices.ts). */
  choices: readonly DeckChoice[];
  selectedDeck: DeckRef;
  vs: Readonly<Record<CommanderId, WinLoss>>;
  /** Who you fought last: picked already, and the button says Play again. */
  lastOpponent: CommanderId | null;
  onSelectDeck: (ref: DeckRef) => void;
  onFight: (commander: CommanderId) => void;
  onEditDecks: () => void;
  onBack: () => void;
}

interface FoeRowProps {
  commander: Commander;
  record: WinLoss;
  isPicked: boolean;
  onPick: (id: CommanderId) => void;
}

/**
 * One opponent: face, name, faction and trait, their Walker's hull when it
 * is smaller than yours (a handicap anyone can see), and your record.
 */
function FoeRow({ commander: c, record, isPicked, onPick }: FoeRowProps) {
  const played = record.won + record.lost > 0;
  const isSmall = c.walkerHull !== RULES.walkerHull;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isPicked}
      data-testid={`hp-setup-foe-${c.id}`}
      data-faction={c.faction}
      onClick={() => onPick(c.id)}
      className={`flex min-w-0 touch-manipulation items-stretch gap-2 overflow-hidden rounded-xl border-2 p-1.5 text-left hp-big:gap-3 hp-big:rounded-2xl hp-big:p-2.5 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
        isPicked ? PICKED : UNPICKED
      }`}
    >
      <span
        className={`relative h-[4.5rem] w-12 shrink-0 overflow-hidden rounded-lg hp-big:h-32 hp-big:w-24 hp-big:rounded-xl ${PORTRAIT_TILE[c.id]}`}
      >
        <Portrait id={c.id} className={PORTRAIT_FILL} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 hp-big:gap-1.5 hp-big:py-0.5">
        <span
          className={`${DISPLAY} text-sm leading-tight font-bold break-words hp-big:text-xl ${
            c.isBoss ? "text-[#fca5a5]" : "text-[#e6edf0]"
          }`}
        >
          {c.name}
        </span>
        <span className="flex min-w-0 hp-big:origin-left hp-big:scale-125">
          <FactionBadge faction={c.faction} size="small" />
        </span>
        <span
          data-testid={`hp-setup-trait-${c.id}`}
          className={`${DISPLAY} truncate text-[11px] leading-tight font-bold hp-big:mt-1 hp-big:text-base ${factionStyle(c.faction).text}`}
        >
          {FACTIONS[c.faction].traitName}
        </span>
        {isSmall && (
          <span
            data-testid={`hp-setup-hull-${c.id}`}
            className="text-[11px] leading-tight text-[#fca5a5]/85 hp-big:text-sm"
          >
            Walker {c.walkerHull} hull
          </span>
        )}
        <span
          data-testid={`hp-setup-record-${c.id}`}
          className="mt-auto text-[11px] leading-tight text-[#e6edf0]/55 hp-big:text-sm"
        >
          {played ? `You: ${recordLine(record)}` : "Not fought yet"}
        </span>
      </span>
    </button>
  );
}

/**
 * Practice: which of your decks to bring (only legal ones), and who to
 * fight: the six ladder commanders, easiest first, then the four faction
 * leaders. No rank effect. A pick stays highlighted; nothing flashes to
 * say what to pick. On an iPad (0.22.3) the rows grow and the screen sits
 * in the middle.
 */
export default function BattleSetup({
  choices,
  selectedDeck,
  vs,
  lastOpponent,
  onSelectDeck,
  onFight,
  onEditDecks,
  onBack,
}: BattleSetupProps) {
  const [foe, setFoe] = useState<CommanderId | null>(lastOpponent);
  const deck = choices.find((c) => c.ref === selectedDeck);
  const isDeckReady = !!deck?.isReady;
  const hasValidDeck = choices.some((c) => c.isReady);
  const picked = OPPONENTS.find((c) => c.id === foe) ?? null;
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
      className={`flex h-full w-full justify-center hp-big:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 md:max-w-3xl hp-big:h-auto hp-big:max-h-full hp-big:max-w-4xl hp-big:gap-5 hp-wide:max-w-6xl">
        <ScreenHeader title="Practice" onBack={onBack} />
        <p className="shrink-0 text-sm text-[#e6edf0]/65 hp-big:text-lg">
          Any commander or faction leader, any time. Practice doesn&apos;t
          change your rank and pays no Scrap.
        </p>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2 hp-big:flex-initial hp-big:gap-7">
          <DeckPicker
            choices={choices}
            selected={selectedDeck}
            onSelect={onSelectDeck}
            onEditDecks={onEditDecks}
          />

          <section
            aria-labelledby="hp-setup-foes"
            className="flex flex-col gap-2"
          >
            <h2 id="hp-setup-foes" className={SECTION_TITLE}>
              Commanders · easiest first
            </h2>
            <div
              role="radiogroup"
              aria-labelledby="hp-setup-foes"
              data-testid="hp-setup-commanders"
              className="grid grid-cols-2 gap-2 md:grid-cols-3 hp-big:gap-3"
            >
              {COMMANDERS.map((c) => (
                <FoeRow
                  key={c.id}
                  commander={c}
                  record={vs[c.id]}
                  isPicked={c.id === foe}
                  onPick={setFoe}
                />
              ))}
            </div>
          </section>
          <section
            aria-labelledby="hp-setup-leaders"
            className="flex flex-col gap-2"
          >
            <h2 id="hp-setup-leaders" className={SECTION_TITLE}>
              Faction leaders
            </h2>
            <div
              role="radiogroup"
              aria-labelledby="hp-setup-leaders"
              data-testid="hp-setup-leaders"
              className="grid grid-cols-2 gap-2 md:grid-cols-4 hp-big:gap-3 hp-tall:grid-cols-2"
            >
              {LEADERS.map((c) => (
                <FoeRow
                  key={c.id}
                  commander={c}
                  record={vs[c.id]}
                  isPicked={c.id === foe}
                  onPick={setFoe}
                />
              ))}
            </div>
          </section>
        </div>
        <div className="flex shrink-0 gap-2">
          {!hasValidDeck && (
            <button
              type="button"
              onClick={onEditDecks}
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 flex-1 text-lg hp-big:min-h-16 hp-big:text-xl`}
            >
              Edit decks
            </button>
          )}
          <button
            type="button"
            data-testid="hp-fight"
            disabled={!picked || !isDeckReady}
            onClick={() => picked && onFight(picked.id)}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 flex-[2] text-xl font-black tracking-wide uppercase disabled:opacity-40 hp-big:min-h-16 hp-big:text-2xl`}
          >
            {fightLabel}
          </button>
        </div>
      </div>
    </main>
  );
}
