import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { CareerOutcome } from "@/lib/hardpoint/ranked/career";
import type { ScrapGain } from "@/lib/hardpoint/ranked/finish";
import { RANK, rankName, starsFor } from "@/lib/hardpoint/ranked/ranks";
import { DISPLAY } from "../styles";
import ScrapTally from "../tree/ScrapTally";
import RankBadge from "./RankBadge";
import { RANK_TITLE_TONE, rankWords } from "./rankWords";
import StarRow from "./StarRow";

interface RankHeadlineProps {
  outcome: CareerOutcome;
  /** The Scrap it paid (once Scrap is open), counted up into the total. */
  scrap?: ScrapGain | null;
  /** Name the ladder's faction (once you have more than one). */
  isFactionNamed?: boolean;
}

/**
 * What a ranked battle did, above the path (0.25.0; the result card
 * before it): the star won or lost, played once. A promotion lands the new
 * badge in a burst of rays; a demotion is plain grey.
 */
export default function RankHeadline({
  outcome,
  scrap = null,
  isFactionNamed = false,
}: RankHeadlineProps) {
  const { after } = outcome;
  const words = rankWords(outcome);
  const isPromoted = outcome.isPromoted;
  const isLeadersNow = isPromoted && after.rank === RANK.captain;
  const gained = isPromoted
    ? after.stars
    : Math.min(outcome.starsWon, after.stars);
  return (
    <header
      data-testid="hp-path-headline"
      data-kind={words.tone}
      className="flex w-full flex-col items-center gap-2 text-center hp-big:gap-3"
    >
      <p
        className={`${DISPLAY} text-xs font-bold tracking-[0.25em] text-[#e6edf0]/55 uppercase hp-big:text-base`}
      >
        {isFactionNamed ? FACTIONS[outcome.faction].name : "Ranked"} ·{" "}
        {outcome.isWin ? "Victory" : "Defeat"}
      </p>
      <div className="flex flex-col items-center gap-3 hp-big:flex-row hp-big:gap-6">
        <div className="relative flex size-16 shrink-0 items-center justify-center hp-big:size-32">
          {isPromoted && (
            <div
              aria-hidden="true"
              className="hp-rays hp-rays-mask pointer-events-none absolute -inset-8 rounded-full bg-[repeating-conic-gradient(rgba(255,193,69,.45)_0deg_9deg,transparent_9deg_30deg)] hp-big:-inset-16"
            />
          )}
          <RankBadge
            rank={after.rank}
            isLabelled
            className={`relative size-full drop-shadow-[0_8px_16px_rgba(0,0,0,.6)] ${
              isPromoted
                ? "hp-promote"
                : outcome.isDemoted
                  ? "hp-demote"
                  : "hp-rise"
            }`}
          />
        </div>
        <div className="flex min-w-0 flex-col items-center gap-1.5 text-center hp-big:items-start hp-big:gap-2 hp-big:text-left">
          <h1
            data-testid="hp-path-title"
            className={`${DISPLAY} leading-none font-black tracking-wide ${RANK_TITLE_TONE[words.tone]} ${
              isPromoted ? "hp-promote [animation-delay:300ms]" : "hp-rise"
            }`}
          >
            {words.title}
          </h1>
          <div className="flex items-center gap-2.5 hp-big:gap-4">
            <span
              className={`${DISPLAY} text-lg font-bold text-[#e6edf0] hp-big:text-3xl`}
            >
              {rankName(after.rank)}
            </span>
            <StarRow
              filled={after.stars}
              total={starsFor(after.rank)}
              gained={gained}
              lostAt={outcome.isStarLost ? after.stars : null}
            />
          </div>
        </div>
      </div>
      <p className="max-w-xs text-sm text-[#e6edf0]/80 hp-big:max-w-md hp-big:text-lg">
        {words.line}
      </p>
      {isLeadersNow && (
        <p
          data-testid="hp-path-leaders"
          className="max-w-xs text-sm text-[#e6edf0]/65 hp-big:max-w-md hp-big:text-base"
        >
          From now on the faction leaders fight you themselves.
        </p>
      )}
      {scrap && (
        <div className="flex w-full max-w-xs justify-center hp-big:max-w-sm">
          <ScrapTally
            scrap={scrap}
            promotedTo={isPromoted ? after.rank : null}
            delayMs={isPromoted ? 1100 : 700}
          />
        </div>
      )}
    </header>
  );
}
