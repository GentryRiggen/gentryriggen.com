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
import { isDeckValid } from "@/lib/hardpoint/deck/rules";
import { type WinLoss, recordLine } from "@/lib/hardpoint/match";
import type { DeckSlot } from "@/lib/hardpoint/save";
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
      className={`flex min-w-0 touch-manipulation items-stretch gap-2 overflow-hidden rounded-xl border-2 p-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
        isPicked ? PICKED : UNPICKED
      }`}
    >
      <span
        className={`relative h-[4.5rem] w-12 shrink-0 overflow-hidden rounded-lg ${PORTRAIT_TILE[c.id]}`}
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
        <span className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5">
          <FactionBadge faction={c.faction} size="small" />
          <span
            data-testid={`hp-setup-trait-${c.id}`}
            className={`${DISPLAY} text-[11px] leading-tight font-bold whitespace-nowrap ${factionStyle(c.faction).text}`}
          >
            {FACTIONS[c.faction].traitName}
          </span>
        </span>
        {isSmall && (
          <span
            data-testid={`hp-setup-hull-${c.id}`}
            className="text-[11px] leading-tight text-[#fca5a5]/85"
          >
            Walker {c.walkerHull} hull
          </span>
        )}
        <span
          data-testid={`hp-setup-record-${c.id}`}
          className="mt-auto text-[11px] leading-tight text-[#e6edf0]/55"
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
 * say what to pick.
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
  const isDeckReady = !!deck && isDeckValid(deck.cards, deck.faction);
  const hasValidDeck = decks.some((d) => isDeckValid(d.cards, d.faction));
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
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 md:max-w-3xl">
        <ScreenHeader title="Practice" onBack={onBack} />
        <p className="shrink-0 text-sm text-[#e6edf0]/65">
          Any commander or faction leader, any time. Practice doesn&apos;t
          change your rank.
        </p>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2">
          <DeckPicker
            decks={decks}
            selectedDeck={selectedDeck}
            onSelectDeck={onSelectDeck}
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
              className="grid grid-cols-2 gap-2 md:grid-cols-3"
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
              className="grid grid-cols-2 gap-2 md:grid-cols-4"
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
