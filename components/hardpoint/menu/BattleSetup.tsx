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
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import DeckPicker, { PICKED, SECTION_TITLE, UNPICKED } from "./DeckPicker";
import FactionName from "./FactionName";
import { FOCUS, HEADING, MUTED } from "./look";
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
  /** Why the selected deck can't play, if it can't. */
  trouble?: string | null;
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
      className={`${NEON_VAR[c.faction]} ${FOCUS} flex min-h-28 min-w-0 touch-manipulation items-stretch overflow-hidden rounded-[4px] border text-left transition-colors hp-big:min-h-40 ${
        isPicked ? PICKED : UNPICKED
      }`}
    >
      <span className="relative w-[38%] shrink-0 overflow-hidden">
        <Portrait id={c.id} className={PORTRAIT_FILL} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 p-2.5 text-xs leading-tight hp-big:p-4 hp-big:text-sm">
        <span
          className={`${HEADING} text-lg break-words hp-big:text-2xl ${
            c.isBoss ? "text-[#ff5c86]" : ""
          }`}
        >
          {c.name}
        </span>
        <span
          className={`flex flex-col gap-0.5 ${factionStyle(c.faction).text}`}
        >
          <FactionName faction={c.faction} className="text-xs hp-big:text-sm" />
          <span data-testid={`hp-setup-trait-${c.id}`} className="truncate">
            {FACTIONS[c.faction].traitName}
          </span>
        </span>
        {isSmall && (
          <span data-testid={`hp-setup-hull-${c.id}`}>
            Walker {c.walkerHull} hull
          </span>
        )}
        <span
          data-testid={`hp-setup-record-${c.id}`}
          className={`mt-auto ${MUTED}`}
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
  trouble,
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
        <p className="shrink-0 text-sm leading-relaxed text-[#98a2b0] hp-big:text-base">
          Any commander or faction leader, any time. Practice doesn&apos;t
          change your rank and pays no Scrap.
        </p>
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pb-2 hp-big:flex-initial hp-big:gap-7">
          <DeckPicker
            choices={choices}
            selected={selectedDeck}
            trouble={trouble}
            onSelect={onSelectDeck}
            onEditDecks={onEditDecks}
          />

          <section
            aria-labelledby="hp-setup-foes"
            className="flex flex-col gap-3"
          >
            <h2 id="hp-setup-foes" className={SECTION_TITLE}>
              Commanders
              <span
                className={`ml-2 font-[family-name:var(--font-hp-body)] text-sm font-normal ${MUTED}`}
              >
                easiest first
              </span>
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
            className="flex flex-col gap-3"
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
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 flex-1 text-2xl hp-big:min-h-16`}
            >
              Edit decks
            </button>
          )}
          <button
            type="button"
            data-testid="hp-fight"
            disabled={!picked || !isDeckReady}
            onClick={() => picked && onFight(picked.id)}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 flex-[2] text-2xl font-semibold disabled:opacity-40 hp-big:min-h-16 hp-big:text-3xl`}
          >
            {fightLabel}
          </button>
        </div>
      </div>
    </main>
  );
}
