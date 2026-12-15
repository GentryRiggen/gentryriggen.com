"use client";

import { useState } from "react";
import { RULES } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import {
  type CommanderId,
  commanderById,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { DeckChoice, DeckRef } from "@/lib/hardpoint/deck/choices";
import { type WinLoss, recordLine } from "@/lib/hardpoint/match";
import {
  type Career,
  nextFoe,
  nextFoeFaction,
} from "@/lib/hardpoint/ranked/career";
import {
  RANKS,
  TOP_RANK,
  rankName,
  sharpnessAt,
  starsFor,
} from "@/lib/hardpoint/ranked/ranks";
import { parAt } from "@/lib/hardpoint/ranked/par";
import {
  type SeasonState,
  daysLeftLine,
} from "@/lib/hardpoint/seasons/seasons";
import { type Trees, fieldedOf } from "@/lib/hardpoint/tree/tree";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import FactionBadge from "../faction/FactionBadge";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import DeckPicker, { SECTION_TITLE } from "../menu/DeckPicker";
import ScreenHeader from "../menu/ScreenHeader";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import RankBadge from "./RankBadge";
import RankLadder from "./RankLadder";
import SharpnessPips from "./SharpnessPips";
import StarRow from "./StarRow";
import ScrapIcon from "../tree/ScrapIcon";
import HallOfService from "../seasons/HallOfService";
import type { UnlockId } from "@/lib/hardpoint/unlocks";

interface RankScreenProps {
  career: Career;
  choices: readonly DeckChoice[];
  selectedDeck: DeckRef;
  vs: Readonly<Record<CommanderId, WinLoss>>;
  onSelectDeck: (ref: DeckRef) => void;
  onFight: () => void;
  onEditDecks: () => void;
  /** Each faction's Scrap and Colours (0.17.0). */
  trees: Trees;
  /** Opens a faction's tree. */
  onOpenTree: (faction: FactionId) => void;
  /** The season, its peaks, the Hall and the marks (0.21.0). */
  seasons: SeasonState;
  /** Days left in the season. */
  daysLeft: number;
  /**
   * What the save has opened (0.24.0): the tree with `scrap`, the Decks
   * link with `decks`, the deck choice with `decks` or `factions`, the
   * season line and the Hall with `seasons`.
   */
  unlocks: readonly UnlockId[];
  onBack: () => void;
}

/**
 * Ranked (a ladder per faction since 0.15.0): who you fight next comes
 * first (their faction from the shuffle bag, the commander your rank
 * meets, how sharp they play, and both deck ranks: the Clearance you
 * field against their par), then which of your factions and decks to
 * bring, then where that faction stands on its ladder. Fight starts the
 * battle. Everything is plain state; nothing pulses.
 */
export default function RankScreen({
  career,
  choices,
  selectedDeck,
  vs,
  onSelectDeck,
  onFight,
  onEditDecks,
  trees,
  onOpenTree,
  seasons,
  daysLeft,
  unlocks,
  onBack,
}: RankScreenProps) {
  const has = (id: UnlockId) => unlocks.includes(id);
  const [isLadderOpen, setIsLadderOpen] = useState(false);
  const [isHallOpen, setIsHallOpen] = useState(false);
  const deck = choices.find((c) => c.ref === selectedDeck && c.isReady);
  const faction = deck?.faction ?? career.first ?? "brass";
  const ranked = career.ladders[faction];
  const foeFaction = nextFoeFaction(career);
  const foe = commanderById(nextFoe(career, faction));
  const sharp = sharpnessAt(ranked.rank);
  const yours = fieldedOf(career, trees, faction);
  const theirs = parAt(ranked.rank);
  const record = vs[foe.id];
  const isWarlord = ranked.rank === TOP_RANK;
  const tone = factionStyle(foeFaction);
  const mine = factionStyle(faction);

  return (
    <main
      data-testid="hp-rank"
      className={`flex h-full w-full justify-center sm:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {/* A phone fills the screen; an iPad gets two columns, centred:
          who you fight on the left, what you bring on the right. */}
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:h-auto sm:max-h-full sm:max-w-xl md:max-w-4xl md:gap-5">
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
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2 sm:flex-initial md:grid md:grid-cols-2 md:gap-5">
          {has("seasons") && (
            <button
              type="button"
              data-testid="hp-rank-season"
              data-season={seasons.current}
              data-days={daysLeft}
              onClick={() => setIsHallOpen(true)}
              aria-label={`Season ${seasons.current}, ${daysLeftLine(daysLeft)}. Open the Hall of Service`}
              className="flex min-h-11 shrink-0 touch-manipulation items-center gap-2 rounded-xl border-2 border-[#334155] bg-[#10161d]/80 px-3 text-left md:col-span-2 md:min-h-14 md:px-4 transition-colors active:bg-[#1a232d] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
            >
              <SeasonGlyph />
              <span
                className={`${DISPLAY} text-base font-black tracking-wide text-[#e6edf0] md:text-lg`}
              >
                Season {seasons.current}
              </span>
              <span className="text-sm text-[#e6edf0]/65 md:text-base">
                · {daysLeftLine(daysLeft)}
              </span>
              <span
                className={`${DISPLAY} ml-auto text-sm font-bold text-[#7dd3fc] md:text-base`}
              >
                Hall of Service ›
              </span>
            </button>
          )}
          <section
            aria-labelledby="hp-rank-foe-title"
            className="flex flex-col gap-2"
          >
            <h2 id="hp-rank-foe-title" className={SECTION_TITLE}>
              Next opponent
            </h2>
            <div
              data-testid="hp-rank-foe"
              data-commander={foe.id}
              data-faction={foeFaction}
              className={`overflow-hidden rounded-2xl border-2 bg-[#0b0f14]/80 shadow-[0_10px_30px_rgba(0,0,0,.45)] md:flex md:flex-1 md:flex-col ${tone.border}`}
            >
              <p
                data-testid="hp-rank-foe-faction"
                className={`${DISPLAY} flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold tracking-wide uppercase md:px-4 md:py-2 md:text-base ${tone.header} ${tone.text}`}
              >
                <FactionEmblem faction={foeFaction} className="size-4" />
                {FACTIONS[foeFaction].name}
                <span className="ml-auto text-xs normal-case opacity-85">
                  {FACTIONS[foeFaction].traitName}
                </span>
              </p>
              <div className="flex items-stretch gap-3 p-2.5 md:gap-4 md:p-4">
                <span
                  className={`relative h-28 w-24 shrink-0 md:h-44 md:w-36 overflow-hidden rounded-xl ring-2 ${tone.ring} ${PORTRAIT_TILE[foe.id]}`}
                >
                  <Portrait id={foe.id} className={PORTRAIT_FILL} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span
                    className={`${DISPLAY} text-xl leading-tight font-bold text-[#e6edf0] md:text-3xl`}
                  >
                    {foe.name}
                  </span>
                  <span className="text-sm leading-tight text-[#e6edf0]/70 md:text-base">
                    {foe.isLeader ? "Leads the faction" : foe.title}
                  </span>
                  <span
                    data-testid="hp-rank-foe-sharpness"
                    data-pips={sharp.pips}
                    className="flex items-center gap-2"
                  >
                    <SharpnessPips pips={sharp.pips} />
                    <span
                      className={`${DISPLAY} text-sm font-bold text-[#fca5a5]`}
                    >
                      {sharp.label}
                    </span>
                  </span>
                  <span
                    data-testid="hp-rank-clearance"
                    data-you={yours}
                    data-them={theirs}
                    aria-label={`Deck rank: you Clearance ${yours}, them Clearance ${theirs}`}
                    className={`${DISPLAY} flex items-center gap-1.5 text-sm font-bold`}
                  >
                    <span className="text-[#7dd3fc]">You C{yours}</span>
                    <span aria-hidden="true" className="text-[#e6edf0]/40">
                      ·
                    </span>
                    <span className="text-[#fca5a5]">Them C{theirs}</span>
                  </span>
                  {sharp.walkerHull !== RULES.walkerHull && (
                    <span className="text-xs text-[#fca5a5]/85">
                      Walker {sharp.walkerHull} hull
                    </span>
                  )}
                  <span className="mt-auto text-xs text-[#e6edf0]/55">
                    {record.won + record.lost > 0
                      ? `You: ${recordLine(record)}`
                      : "Not fought yet"}
                  </span>
                </span>
              </div>
              {/* An iPad has room for their word before the fight, and
                  (0.23.2) their faction's trait at the foot of the card. */}
              <p className="hidden border-t border-[#334155]/70 px-4 py-3 text-base leading-snug text-[#e6edf0]/75 italic md:block">
                “{foe.taunt}”
              </p>
              <p
                data-testid="hp-rank-foe-trait"
                className={`hidden border-t px-4 py-3 text-sm leading-snug text-[#e6edf0]/80 md:mt-auto md:block ${tone.border} ${tone.header}`}
              >
                <span className={`${DISPLAY} font-bold ${tone.text}`}>
                  {FACTIONS[foeFaction].traitName}:
                </span>{" "}
                {FACTIONS[foeFaction].traitRule}
              </p>
            </div>
          </section>

          {/* What you bring: one column on a phone, the right one on an
              iPad. */}
          <div className="flex flex-col gap-4 md:gap-5">
            {(has("decks") || has("factions")) && (
              <DeckPicker
                title="Play as"
                choices={choices}
                selected={selectedDeck}
                onSelect={onSelectDeck}
                onEditDecks={has("decks") ? onEditDecks : undefined}
                ladders={career.ladders}
              />
            )}

            <section
              data-testid="hp-rank-card"
              data-faction={faction}
              aria-label={`${FACTIONS[faction].name}: ${rankName(ranked.rank)}, ${ranked.stars} stars`}
              className={`flex items-center gap-4 rounded-2xl border-2 bg-[#1a232d]/90 p-3 shadow-[0_10px_30px_rgba(0,0,0,.45)] ${mine.border}`}
            >
              <RankBadge
                rank={ranked.rank}
                className="size-20 shrink-0 md:size-28 drop-shadow-[0_6px_12px_rgba(0,0,0,.5)]"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <FactionBadge
                  faction={faction}
                  size="small"
                  isFull
                  marks={seasons.marks[faction]}
                  className="self-start"
                />
                <h2
                  data-testid="hp-rank-name"
                  className={`${DISPLAY} text-3xl leading-none font-black text-[#ffc145] md:text-4xl`}
                >
                  {rankName(ranked.rank)}
                </h2>
                <StarRow filled={ranked.stars} total={starsFor(ranked.rank)} />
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

            {has("scrap") && (
              <button
                type="button"
                data-testid="hp-rank-tree"
                data-faction={faction}
                onClick={() => onOpenTree(faction)}
                aria-label={`${FACTIONS[faction].short} faction tree: ${trees[faction].scrap} Scrap`}
                className={`flex min-h-14 shrink-0 touch-manipulation items-center gap-3 rounded-2xl border-2 bg-[#1a1408]/80 px-3 py-2 text-left shadow-[0_10px_30px_rgba(0,0,0,.45)] transition-colors active:bg-[#2a1d08] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${mine.border}`}
              >
                <ScrapIcon className="size-8" />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span
                    className={`${DISPLAY} text-lg font-bold text-[#e6edf0]`}
                  >
                    Faction tree
                  </span>
                  <span className="text-xs text-[#e6edf0]/60">
                    Workshop, Clearance and Colours. Ranked battles pay Scrap.
                  </span>
                </span>
                <span
                  className={`${DISPLAY} text-2xl font-black text-[#f2cf7a] tabular-nums`}
                >
                  {trees[faction].scrap}
                </span>
                <span className={`${DISPLAY} text-lg font-bold text-[#7dd3fc]`}>
                  ›
                </span>
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          data-testid="hp-rank-fight"
          disabled={!deck}
          onClick={onFight}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-xl font-black tracking-wide uppercase disabled:opacity-40 md:min-h-16 md:text-2xl`}
        >
          {deck ? `Fight ${surnameOf(foe)}` : "Pick a ready deck"}
        </button>
      </div>
      {isHallOpen && has("seasons") && (
        <HallOfService
          seasons={seasons}
          career={career}
          daysLeft={daysLeft}
          onClose={() => setIsHallOpen(false)}
        />
      )}
      {isLadderOpen && (
        <RankLadder
          rank={ranked.rank}
          stars={ranked.stars}
          faction={faction}
          onClose={() => setIsLadderOpen(false)}
        />
      )}
    </main>
  );
}

/** A small hourglass: the season's clock. */
function SeasonGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0">
      <path
        d="M3.5 1.5h9M3.5 14.5h9M4.5 1.5 8 8l-3.5 6.5M11.5 1.5 8 8l3.5 6.5"
        fill="none"
        stroke="#ffc145"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M6 13.5 8 10l2 3.5z" fill="#ffc145" />
    </svg>
  );
}
