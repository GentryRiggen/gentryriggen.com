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
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import Chevron from "../menu/Chevron";
import DeckPicker from "../menu/DeckPicker";
import FactionName from "../menu/FactionName";
import { FOCUS, HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import PictureCard from "../menu/PictureCard";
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
import PrestigeMark from "../seasons/PrestigeMark";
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
 * meets and their Walker, how sharp they play, and both deck ranks: the Clearance you
 * field against their par), then where you stand on your ladder, then
 * which of your factions and decks to bring. Fight starts the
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

  return (
    <main
      data-testid="hp-rank"
      className={`flex h-full w-full justify-center sm:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {/* A phone fills the screen; an iPad gets two columns, centred:
          who you fight on the left, what you bring on the right. */}
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:h-auto sm:max-h-full sm:max-w-xl md:max-w-5xl md:gap-5">
        <ScreenHeader title="Ranked" onBack={onBack}>
          <button
            type="button"
            data-testid="hp-ladder-open"
            onClick={() => setIsLadderOpen(true)}
            className={`${TEXT_BUTTON} -mr-2 flex min-h-11 shrink-0 items-center gap-1 px-2 text-sm md:text-base`}
          >
            All ranks
            <Chevron className="size-3.5" />
          </button>
        </ScreenHeader>
        <div className="-mt-1 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-3 sm:flex-initial md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-5">
          {has("seasons") && (
            <button
              type="button"
              data-testid="hp-rank-season"
              data-season={seasons.current}
              data-days={daysLeft}
              onClick={() => setIsHallOpen(true)}
              aria-label={`Season ${seasons.current}, ${daysLeftLine(daysLeft)}. Open the Hall of Service`}
              className={`${TEXT_BUTTON} flex min-h-11 shrink-0 items-center gap-1 border-y border-[#262b33] text-left text-sm md:col-span-2 md:text-base`}
            >
              <span className="text-[#eef2f7]">Season {seasons.current}</span>
              <span className={MUTED}>· {daysLeftLine(daysLeft)}</span>
              <span className="ml-auto flex items-center gap-1">
                Hall of Service
                <Chevron className="size-3.5" />
              </span>
            </button>
          )}
          <section
            aria-labelledby="hp-rank-foe-title"
            className="flex flex-col"
          >
            <h2 id="hp-rank-foe-title" className="sr-only">
              Next opponent
            </h2>
            <div
              data-testid="hp-rank-foe"
              data-commander={foe.id}
              data-faction={foeFaction}
              className={`flex flex-1 flex-col overflow-hidden rounded-[4px] border ${tone.border}`}
            >
              <PictureCard
                who={foe.id}
                shows="walker"
                className="flex min-h-72 flex-1 flex-col md:min-h-[26rem]"
              >
                <div className="flex max-w-[62%] flex-1 flex-col items-start gap-1 p-4 md:max-w-[58%] md:p-5">
                  <p className={`text-sm ${MUTED}`}>Next opponent</p>
                  <p className={`${HEADING} text-4xl md:text-6xl`}>
                    {foe.name}
                  </p>
                  <p className="text-sm leading-tight text-[#c3cad4] md:text-base">
                    {foe.isLeader ? "Leads the faction" : foe.title}
                  </p>
                  <p
                    data-testid="hp-rank-foe-faction"
                    className="mt-1 text-sm md:text-base"
                  >
                    <FactionName
                      faction={foeFaction}
                      isFull
                      className="text-[1em]"
                    />
                  </p>
                  <div className="mt-auto flex flex-col gap-1.5 pt-4 text-sm leading-tight">
                    <span
                      data-testid="hp-rank-foe-sharpness"
                      data-pips={sharp.pips}
                      className="flex items-center gap-2.5"
                    >
                      <SharpnessPips pips={sharp.pips} />
                      {sharp.label}
                    </span>
                    <span
                      data-testid="hp-rank-clearance"
                      data-you={yours}
                      data-them={theirs}
                      aria-label={`Deck rank: you Clearance ${yours}, them Clearance ${theirs}`}
                      className="flex items-center gap-1.5"
                    >
                      <span>You C{yours}</span>
                      <span aria-hidden="true" className="text-[#6b7480]">
                        ·
                      </span>
                      <span className={tone.text}>Them C{theirs}</span>
                    </span>
                    {sharp.walkerHull !== RULES.walkerHull && (
                      <span>Walker {sharp.walkerHull} hull</span>
                    )}
                    <span className={MUTED}>
                      {record.won + record.lost > 0
                        ? `You: ${recordLine(record)}`
                        : "Not fought yet"}
                    </span>
                  </div>
                </div>
              </PictureCard>
              {/* An iPad has room for their word before the fight, and
                  (0.23.2) their faction's trait at the foot of the card. */}
              <div className="hidden flex-col gap-2 border-t border-[#262b33] px-5 py-4 text-base leading-snug md:flex">
                <p>“{foe.taunt}”</p>
                <p
                  data-testid="hp-rank-foe-trait"
                  className={`text-sm ${MUTED}`}
                >
                  <span className={`font-semibold ${tone.text}`}>
                    {FACTIONS[foeFaction].traitName}:
                  </span>{" "}
                  {FACTIONS[foeFaction].traitRule}
                </p>
              </div>
            </div>
          </section>

          {/* What you bring, then where it stands; an iPad's right column
              leads with the badge. */}
          <div className="flex flex-col gap-5">
            <section
              data-testid="hp-rank-card"
              data-faction={faction}
              aria-label={`${FACTIONS[faction].name}: ${rankName(ranked.rank)}, ${ranked.stars} stars`}
              className={`${NEON_VAR[faction]} order-2 flex items-center gap-4 md:order-none md:gap-6`}
            >
              <RankBadge
                rank={ranked.rank}
                className="size-24 shrink-0 md:size-36"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex items-center gap-2">
                  <FactionName faction={faction} isFull />
                  <PrestigeMark marks={seasons.marks[faction]} size="small" />
                </span>
                <h2
                  data-testid="hp-rank-name"
                  className={`${HEADING} text-4xl md:text-6xl`}
                >
                  {rankName(ranked.rank)}
                </h2>
                <StarRow filled={ranked.stars} total={starsFor(ranked.rank)} />
                <p
                  data-testid="hp-rank-streak"
                  className={`text-sm md:text-base ${MUTED}`}
                >
                  {ranked.streak > 0
                    ? `Win streak: ${ranked.streak}`
                    : "No win streak yet"}
                </p>
                {RANKS[ranked.rank].isFloor && ranked.rank > 0 && (
                  <p className={`text-sm ${MUTED}`}>
                    Floor rank: you can&apos;t drop below it.
                  </p>
                )}
                {isWarlord && (
                  <p
                    data-testid="hp-warlord-wins"
                    className="text-sm font-medium text-white md:text-base"
                  >
                    Warlord victories: {ranked.warlordWins}
                  </p>
                )}
              </div>
            </section>

            {(has("decks") || has("factions")) && (
              <div className="order-1 md:order-none">
                <DeckPicker
                  title="Play as"
                  choices={choices}
                  selected={selectedDeck}
                  onSelect={onSelectDeck}
                  onEditDecks={has("decks") ? onEditDecks : undefined}
                  ladders={career.ladders}
                />
              </div>
            )}

            {has("scrap") && (
              <button
                type="button"
                data-testid="hp-rank-tree"
                data-faction={faction}
                onClick={() => onOpenTree(faction)}
                aria-label={`${FACTIONS[faction].short} faction tree: ${trees[faction].scrap} Scrap`}
                className={`${NEON_VAR[faction]} ${FOCUS} order-3 flex min-h-16 shrink-0 touch-manipulation items-center gap-3 rounded-[2px] border-y border-[#262b33] py-3 text-left transition-colors active:bg-[#12151b] md:order-none md:mt-auto`}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={`${HEADING} text-2xl`}>Faction tree</span>
                  <span className={`text-sm leading-snug ${MUTED}`}>
                    Workshop, Clearance and Colours. Ranked battles pay Scrap.
                  </span>
                </span>
                <ScrapIcon className="size-5" />
                <span
                  className={`${HEADING} text-3xl text-[var(--hp-neon,#ffd400)] tabular-nums`}
                >
                  {trees[faction].scrap}
                </span>
                <Chevron className="size-4 text-[#98a2b0]" />
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          data-testid="hp-rank-fight"
          disabled={!deck}
          onClick={onFight}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-[1.75rem] font-semibold disabled:opacity-40 md:min-h-16 md:text-3xl`}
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
