"use client";

import { useState } from "react";
import { DOCTRINE_NAMES } from "@/lib/hardpoint/battle/cards";
import {
  type CommanderId,
  commanderById,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import { doctrinesOf, isDeckValid } from "@/lib/hardpoint/deck/rules";
import { type WinLoss, recordLine } from "@/lib/hardpoint/match";
import {
  DOCTRINE_UNLOCKS,
  RANKS,
  TOP_RANK,
  type RankedState,
  opponentFor,
  rankName,
} from "@/lib/hardpoint/ranked/ranks";
import type { DeckSlot } from "@/lib/hardpoint/save";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import DoctrineChip from "../deck/DoctrineChip";
import DeckPicker, { SECTION_TITLE } from "../menu/DeckPicker";
import ScreenHeader from "../menu/ScreenHeader";
import {
  AMBER_BUTTON,
  DISPLAY,
  PANEL,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import RankBadge from "./RankBadge";
import RankLadder from "./RankLadder";
import StarRow from "./StarRow";

interface RankScreenProps {
  ranked: RankedState;
  decks: readonly DeckSlot[];
  selectedDeck: number;
  vs: Readonly<Record<CommanderId, WinLoss>>;
  onSelectDeck: (slot: number) => void;
  onFight: () => void;
  onEditDecks: () => void;
  onBack: () => void;
}

/** The next doctrine still locked, and the rank it opens at. */
function nextUnlock(ranked: RankedState): string | null {
  const next = (["assault", "shadow", "siege"] as const).find(
    (d) => !ranked.doctrines.includes(d)
  );
  return next
    ? `${DOCTRINE_NAMES[next]} cards unlock at ${rankName(DOCTRINE_UNLOCKS[next])}.`
    : null;
}

/**
 * Ranked: your badge, stars and streak, who your rank fights next, and
 * which deck to bring. Fight starts the battle. Everything is plain state;
 * nothing pulses.
 */
export default function RankScreen({
  ranked,
  decks,
  selectedDeck,
  vs,
  onSelectDeck,
  onFight,
  onEditDecks,
  onBack,
}: RankScreenProps) {
  const [isLadderOpen, setIsLadderOpen] = useState(false);
  const foe = commanderById(opponentFor(ranked.rank));
  const record = vs[foe.id];
  const deck = decks[selectedDeck];
  const isDeckReady = !!deck && isDeckValid(deck.cards, ranked.doctrines);
  const isWarlord = ranked.rank === TOP_RANK;
  const unlock = nextUnlock(ranked);

  return (
    <main
      data-testid="hp-rank"
      className={`flex h-full w-full justify-center sm:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {/* A phone fills the screen; an iPad gets a wider column, centred. */}
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:h-auto sm:max-h-full sm:max-w-xl">
        <ScreenHeader title="Ranked" onBack={onBack}>
          <button
            type="button"
            data-testid="hp-ladder-open"
            onClick={() => setIsLadderOpen(true)}
            className={`${DISPLAY} min-h-11 shrink-0 touch-manipulation rounded-xl px-2 text-sm font-bold text-[#7dd3fc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
          >
            All ranks ›
          </button>
        </ScreenHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2 sm:flex-initial">
          <section
            data-testid="hp-rank-card"
            aria-label={`${rankName(ranked.rank)}, ${ranked.stars} stars`}
            className={`${PANEL} flex items-center gap-4 p-4`}
          >
            <RankBadge
              rank={ranked.rank}
              className="size-24 shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,.5)]"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <h2
                data-testid="hp-rank-name"
                className={`${DISPLAY} text-3xl leading-none font-black text-[#ffc145]`}
              >
                {rankName(ranked.rank)}
              </h2>
              <StarRow filled={ranked.stars} />
              <p
                data-testid="hp-rank-streak"
                className="text-sm text-[#e6edf0]/75"
              >
                {ranked.streak > 0
                  ? `Win streak: ${ranked.streak}`
                  : "No win streak yet"}
              </p>
              {RANKS[ranked.rank].isFloor && ranked.rank > 0 && (
                <p className="text-xs text-[#7dd3fc]/90">
                  Floor rank: you can&apos;t drop below it.
                </p>
              )}
              {isWarlord && (
                <p
                  data-testid="hp-warlord-wins"
                  className={`${DISPLAY} text-sm font-bold text-[#fca5a5]`}
                >
                  Warlord victories: {ranked.warlordWins}
                </p>
              )}
            </div>
          </section>

          <section
            aria-labelledby="hp-rank-foe-title"
            className="flex flex-col gap-2"
          >
            <h2 id="hp-rank-foe-title" className={SECTION_TITLE}>
              Next opponent
            </h2>
            <div
              data-testid="hp-rank-foe"
              className="flex items-stretch gap-3 rounded-xl border-2 border-[#334155] bg-[#1a232d]/90 p-2"
            >
              <span
                className={`relative h-24 w-20 shrink-0 overflow-hidden rounded-lg ${PORTRAIT_TILE[foe.id]}`}
              >
                <Portrait id={foe.id} className={PORTRAIT_FILL} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span
                  className={`${DISPLAY} text-lg leading-tight font-bold ${
                    foe.isBoss ? "text-[#fca5a5]" : "text-[#e6edf0]"
                  }`}
                >
                  {foe.name}
                </span>
                <span className="text-sm leading-tight text-[#e6edf0]/70">
                  {foe.title}
                </span>
                <span className="flex flex-wrap gap-1">
                  {doctrinesOf(foe.deck).map((d) => (
                    <DoctrineChip key={d} doctrine={d} size="small" />
                  ))}
                </span>
                <span className="mt-auto text-xs text-[#e6edf0]/55">
                  {record.won + record.lost > 0
                    ? `You: ${recordLine(record)}`
                    : "Not fought yet"}
                </span>
              </span>
            </div>
          </section>

          <DeckPicker
            decks={decks}
            selectedDeck={selectedDeck}
            unlocked={ranked.doctrines}
            onSelectDeck={onSelectDeck}
            onEditDecks={onEditDecks}
          />
          {unlock && (
            <p data-testid="hp-next-unlock" className="text-sm text-[#86efac]">
              {unlock}
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="hp-rank-fight"
          disabled={!isDeckReady}
          onClick={onFight}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-xl font-black tracking-wide uppercase disabled:opacity-40`}
        >
          {isDeckReady ? `Fight ${surnameOf(foe)}` : "Pick a ready deck"}
        </button>
      </div>
      {isLadderOpen && (
        <RankLadder rank={ranked.rank} onClose={() => setIsLadderOpen(false)} />
      )}
    </main>
  );
}
