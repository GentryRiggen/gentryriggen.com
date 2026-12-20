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
import {
  type SeasonState,
  daysLeftLine,
} from "@/lib/hardpoint/seasons/seasons";
import type { Trees } from "@/lib/hardpoint/tree/tree";
import DeckCover from "../deck/DeckCover";
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import Chevron from "../menu/Chevron";
import DeckPicker from "../menu/DeckPicker";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import PictureCard from "../menu/PictureCard";
import ScreenHeader from "../menu/ScreenHeader";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import {
  HARDPOINTS,
  hardpointAt,
  heldCount,
  reasonFor,
  takingRank,
} from "@/lib/hardpoint/ranked/hardpoints";
import RankBadge from "./RankBadge";
import RankLadder from "./RankLadder";
import SharpnessPips from "./SharpnessPips";
import StarRow from "./StarRow";
import UpgradesRow from "../tree/UpgradesRow";
import HallOfService from "../seasons/HallOfService";
import PrestigeMark from "../seasons/PrestigeMark";
import type { UnlockId } from "@/lib/hardpoint/unlocks";

interface RankScreenProps {
  career: Career;
  choices: readonly DeckChoice[];
  selectedDeck: DeckRef;
  /** The faction you play now (`activeFaction`). */
  faction: FactionId;
  /** Why the selected deck can't play, if it can't. */
  trouble?: string | null;
  vs: Readonly<Record<CommanderId, WinLoss>>;
  onSelectDeck: (ref: DeckRef) => void;
  onFight: () => void;
  onEditDecks: () => void;
  scrap: number;
  /** What each faction owns (0.17.0). */
  trees: Trees;
  onUpgrades: () => void;
  /** The season, its peaks, the Hall and the marks (0.21.0). */
  seasons: SeasonState;
  /** Days left in the season. */
  daysLeft: number;
  /**
   * What the save has opened (0.24.0): Upgrades with `scrap`, the Decks
   * link with `decks`, the deck choice with `decks` or `factions`, the
   * season line and the Hall with `seasons`.
   */
  unlocks: readonly UnlockId[];
  onBack: () => void;
}

/**
 * Ranked (a ladder per faction since 0.15.0): who you fight next comes
 * first (their faction from the shuffle bag, the commander your rank
 * meets and their Walker, and how sharp they play), then where you stand on
 * your ladder, then which of your factions and decks to bring. Over Fight
 * stands the deck you bring; one that can't play says why, and the picker
 * is there to choose another. Everything is plain state; nothing pulses.
 */
export default function RankScreen({
  career,
  choices,
  selectedDeck,
  faction,
  trouble = null,
  vs,
  onSelectDeck,
  onFight,
  onEditDecks,
  scrap,
  trees,
  onUpgrades,
  seasons,
  daysLeft,
  unlocks,
  onBack,
}: RankScreenProps) {
  const has = (id: UnlockId) => unlocks.includes(id);
  const [isLadderOpen, setIsLadderOpen] = useState(false);
  const [isHallOpen, setIsHallOpen] = useState(false);
  const deck = choices.find((c) => c.ref === selectedDeck && c.isReady);
  const ranked = career.ladders[faction];
  const foeFaction = nextFoeFaction(career);
  const foe = commanderById(nextFoe(career, faction, vs));
  const sharp = sharpnessAt(ranked.rank);
  const record = vs[foe.id];
  const isWarlord = ranked.rank === TOP_RANK;
  const tone = factionStyle(foeFaction);
  const taking = takingRank(ranked);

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
              className={`${TEXT_BUTTON} flex min-h-11 shrink-0 items-center gap-1 border-y border-white/15 text-left text-sm md:col-span-2 md:text-base`}
            >
              <span className="text-[#eef2f7]">Season {seasons.current}</span>
              <span className={MUTED}>· {daysLeftLine(daysLeft)}</span>
              <span className="ml-auto flex items-center gap-1">
                Hall of Service
                <Chevron className="size-3.5" />
              </span>
            </button>
          )}
          {/* The ground this climb is for (0.78.0): the next hardpoint and
              why your faction wants it; the count opens the ladder, which
              lists every one. */}
          <section
            data-testid="hp-rank-goal"
            data-taking={taking === null ? "none" : hardpointAt(taking).id}
            aria-label="Your next hardpoint"
            className="flex shrink-0 flex-col gap-1 md:col-span-2"
          >
            <div className="flex items-center justify-between gap-3">
              <p className={`text-sm ${MUTED}`}>
                {taking === null ? "Holding" : "Taking"}
              </p>
              <button
                type="button"
                data-testid="hp-rank-held"
                onClick={() => setIsLadderOpen(true)}
                className={`${TEXT_BUTTON} -my-2 -mr-2 flex min-h-11 items-center gap-1 px-2 text-sm md:text-base`}
              >
                Held {heldCount(ranked)} of {HARDPOINTS.length}
                <Chevron className="size-3.5" />
              </button>
            </div>
            <p
              data-testid="hp-rank-goal-name"
              className={`${HEADING} -mt-1 text-3xl md:text-4xl`}
            >
              {taking === null ? "Every hardpoint" : hardpointAt(taking).name}
            </p>
            <p className="text-sm leading-snug text-[#c3cad4] md:text-base">
              {taking === null
                ? "The ledger has your name at the top. Keep it there."
                : reasonFor(taking, faction)}
            </p>
          </section>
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
              className={`flex flex-1 flex-col overflow-hidden rounded-[6px] border ${tone.border}`}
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
              <div className="hidden flex-col gap-2 border-t border-white/15 px-5 py-4 text-base leading-snug md:flex">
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

            {(has("decks") || has("factions") || !deck) && (
              <div className="order-1 md:order-none">
                <DeckPicker
                  title="Play as"
                  choices={choices}
                  selected={selectedDeck}
                  trouble={trouble}
                  onSelect={onSelectDeck}
                  onEditDecks={has("decks") ? onEditDecks : undefined}
                  ladders={career.ladders}
                />
              </div>
            )}

            {has("scrap") && (
              <UpgradesRow
                testId="hp-rank-tree"
                faction={faction}
                scrap={scrap}
                trees={trees}
                onOpen={onUpgrades}
                className="order-3 border-y border-white/15 md:order-none md:mt-auto"
              />
            )}
          </div>
        </div>
        {deck && (
          <p
            data-testid="hp-rank-deck"
            className={`-mb-1 flex shrink-0 items-center gap-2 text-sm leading-snug md:text-base ${MUTED}`}
          >
            <DeckCover
              card={deck.cover}
              faction={deck.faction}
              className={`h-8 w-7 shrink-0 overflow-hidden rounded-[3px] border md:h-10 md:w-8 ${factionStyle(deck.faction).border}`}
            />
            <span className="min-w-0 truncate">
              You bring{" "}
              <span className="font-semibold text-white">{deck.name}</span>
            </span>
          </p>
        )}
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
          bestRank={ranked.bestRank}
          faction={faction}
          onClose={() => setIsLadderOpen(false)}
        />
      )}
    </main>
  );
}
