import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { CareerOutcome } from "@/lib/hardpoint/ranked/career";
import type { ScrapGain } from "@/lib/hardpoint/ranked/finish";
import { RANK, rankName, starsFor } from "@/lib/hardpoint/ranked/ranks";
import { HEADING, MUTED } from "../menu/look";
import HardpointGoal from "./HardpointGoal";
import { NEON_VAR } from "../faction/factionStyle";
import ScrapTally from "../tree/ScrapTally";
import PromotionBadge from "./PromotionBadge";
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
 * before it): the star won or lost, played once. A promotion shows the new
 * badge big, arriving its own way at every rank (0.57.0), with one line of
 * light through it; a demotion is plain.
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
      className={`${NEON_VAR[outcome.faction]} flex w-full flex-col items-center gap-2 text-center hp-big:gap-4`}
    >
      <p className={`text-sm hp-big:text-lg ${MUTED}`}>
        {isFactionNamed ? FACTIONS[outcome.faction].name : "Ranked"} ·{" "}
        {outcome.isWin ? "Victory" : "Defeat"}
      </p>
      <div className="flex flex-col items-center gap-3 hp-big:flex-row hp-big:gap-10">
        <div
          className={`relative flex shrink-0 items-center justify-center ${
            isPromoted
              ? "size-36 hp-big:size-48"
              : "size-24 hp-big:size-44 [@media(max-height:700px)]:size-20 [@media(max-height:480px)]:hidden"
          }`}
        >
          {isPromoted && (
            <span
              aria-hidden="true"
              className="hp-light hp-light-late pointer-events-none absolute top-1/2 left-1/2 h-px w-[80vw] max-w-xl -translate-x-1/2 bg-white hp-big:right-1/2 hp-big:left-auto hp-big:w-[34vw] hp-big:translate-x-0 shadow-[0_0_12px_1px_var(--hp-neon,#f2c14e)]"
            />
          )}
          {isPromoted ? (
            <PromotionBadge from={outcome.before.rank} to={after.rank} />
          ) : (
            <RankBadge
              rank={after.rank}
              isLabelled
              className={`relative size-full ${outcome.isDemoted ? "hp-demote" : "hp-fade"}`}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col items-center gap-2 text-center hp-big:items-start hp-big:gap-3 hp-big:text-left">
          <h1
            data-testid="hp-path-title"
            className={`${HEADING} hp-land ${RANK_TITLE_TONE[words.tone]}`}
          >
            {words.title}
          </h1>
          <div className="flex items-center gap-3 hp-big:gap-4">
            <span
              className={`${HEADING} text-2xl font-semibold hp-big:text-4xl`}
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
          <p className="max-w-xs text-sm text-[#c3cad4] hp-big:max-w-md hp-big:text-lg">
            {words.line}
          </p>
          <HardpointGoal
            faction={outcome.faction}
            rank={after.rank}
            change={isPromoted ? "taken" : outcome.isDemoted ? "lost" : null}
            isBrief={isPromoted}
            className="max-w-xs hp-big:max-w-md"
          />
          {isLeadersNow && (
            <p
              data-testid="hp-path-leaders"
              className={`max-w-xs text-sm hp-big:max-w-md hp-big:text-base ${MUTED}`}
            >
              From now on the faction leaders fight you themselves.
            </p>
          )}
        </div>
      </div>
      {scrap && (
        <div className="flex w-full max-w-xs justify-center pt-2 hp-big:max-w-sm">
          <ScrapTally
            scrap={scrap}
            promotedTo={isPromoted ? after.rank : null}
            delayMs={isPromoted ? 1500 : 700}
          />
        </div>
      )}
    </header>
  );
}
