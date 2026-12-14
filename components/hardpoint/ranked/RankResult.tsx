import type { CareerOutcome } from "@/lib/hardpoint/ranked/career";
import type { ScrapGain } from "@/lib/hardpoint/ranked/finish";
import {
  RANK,
  TOP_RANK,
  rankName,
  starsFor,
} from "@/lib/hardpoint/ranked/ranks";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import FactionBadge from "../faction/FactionBadge";
import ScrapTally from "../tree/ScrapTally";
import TopExit from "../menu/TopExit";
import RankBadge from "./RankBadge";
import StarRow from "./StarRow";

interface RankResultProps {
  outcome: CareerOutcome;
  /** The Scrap it paid (0.17.0), counted up into the faction's total. */
  scrap?: ScrapGain | null;
  onContinue: () => void;
}

interface Words {
  title: string;
  line: string;
  tone: "promoted" | "win" | "loss" | "demoted";
}

/** The headline and one plain line for what the ladder did. */
function wordsFor(outcome: CareerOutcome): Words {
  const { after, before } = outcome;
  const name = rankName(after.rank);
  if (outcome.isPromoted) {
    return {
      title: "Promoted!",
      line:
        after.rank === TOP_RANK
          ? "Warlord. The top of the ladder is yours."
          : `You are a ${name} now.`,
      tone: "promoted",
    };
  }
  if (outcome.isDemoted) {
    return {
      title: "Demoted",
      line: `Back to ${name}. Win to climb again.`,
      tone: "demoted",
    };
  }
  if (outcome.isWin) {
    if (before.rank === TOP_RANK) {
      return {
        title: "Warlord victory",
        line: `Victory number ${after.warlordWins} as Warlord.`,
        tone: "win",
      };
    }
    return {
      title: outcome.isBonus ? "Two stars!" : "Star earned",
      line: outcome.isBonus
        ? `${after.streak} wins in a row: a bonus star.`
        : after.stars === starsFor(after.rank)
          ? "All stars filled. Win once more to be promoted."
          : `${starsFor(after.rank) - after.stars} more to fill ${name}.`,
      tone: "win",
    };
  }
  if (outcome.isHeldByFloor) {
    return {
      title: "Held the line",
      line: `${name} is a floor rank. You can't drop below it.`,
      tone: "loss",
    };
  }
  return {
    title: "Star lost",
    line: "Win the next one to get it back.",
    tone: "loss",
  };
}

const TITLE_TONE: Record<Words["tone"], string> = {
  promoted:
    "text-6xl text-[#ffc145] drop-shadow-[0_4px_0_#7c4204] hp-big:text-8xl",
  win: "text-5xl text-[#ffc145] drop-shadow-[0_3px_0_#7c4204] hp-big:text-7xl",
  loss: "text-4xl text-[#e6edf0]/90 hp-big:text-6xl",
  demoted: "text-4xl text-[#94a3b8] hp-big:text-6xl",
};

/**
 * After a ranked battle: the star won or lost, played once. A promotion is
 * big (the new badge lands in a burst of rays); a demotion is plain grey.
 * Continue goes back to the rank screen. On an iPad (0.22.3) it grows, and
 * on its side the badge stands beside the words.
 */
export default function RankResult({
  outcome,
  scrap = null,
  onContinue,
}: RankResultProps) {
  const { after } = outcome;
  const words = wordsFor(outcome);
  const isPromoted = outcome.isPromoted;
  const isLeadersNow = outcome.isPromoted && after.rank === RANK.captain;
  const gained = outcome.isPromoted
    ? after.stars
    : Math.min(outcome.starsWon, after.stars);
  return (
    <main
      data-testid="hp-rank-result"
      data-kind={words.tone}
      className={`relative flex h-full w-full flex-col items-center justify-center gap-5 overflow-hidden px-6 text-center hp-big:gap-7 hp-wide:grid hp-wide:grid-cols-[auto_minmax(0,30rem)] hp-wide:content-center hp-wide:justify-center hp-wide:justify-items-center hp-wide:gap-x-24 hp-wide:gap-y-6 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit label="Back" testId="hp-rank-result-back" onClick={onContinue} />
      <p
        className={`${DISPLAY} text-sm font-bold tracking-[0.2em] text-[#e6edf0]/60 uppercase hp-big:text-lg hp-wide:col-start-2`}
      >
        Ranked · {outcome.isWin ? "Victory" : "Defeat"}
      </p>
      <span className="flex hp-big:scale-125 hp-wide:col-start-2">
        <FactionBadge faction={outcome.faction} isFull />
      </span>
      <div className="relative flex size-48 items-center justify-center hp-big:size-80 hp-wide:col-start-1 hp-wide:row-span-5 hp-wide:row-start-1 hp-wide:size-96">
        {isPromoted && (
          <div
            aria-hidden="true"
            className="hp-rays pointer-events-none absolute -inset-16 rounded-full bg-[repeating-conic-gradient(rgba(255,193,69,.45)_0deg_9deg,transparent_9deg_30deg)] hp-rays-mask"
          />
        )}
        <RankBadge
          rank={after.rank}
          isLabelled
          className={`relative size-40 drop-shadow-[0_12px_24px_rgba(0,0,0,.6)] hp-big:size-72 hp-wide:size-80 ${
            isPromoted
              ? "hp-promote"
              : outcome.isDemoted
                ? "hp-demote"
                : "hp-rise"
          }`}
        />
      </div>
      <div className="flex flex-col items-center gap-2 hp-big:gap-3 hp-wide:col-start-2">
        <h1
          data-testid="hp-rank-result-title"
          className={`${DISPLAY} leading-none font-black tracking-wide ${TITLE_TONE[words.tone]} ${
            isPromoted ? "hp-promote [animation-delay:300ms]" : "hp-rise"
          }`}
        >
          {words.title}
        </h1>
        <p
          className={`${DISPLAY} text-2xl font-bold text-[#e6edf0] hp-big:text-4xl`}
        >
          {rankName(after.rank)}
        </p>
        <span className="flex hp-big:my-2 hp-big:scale-125">
          <StarRow
            filled={after.stars}
            total={starsFor(after.rank)}
            gained={gained}
            lostAt={outcome.isStarLost ? after.stars : null}
            size="large"
          />
        </span>
        <p className="max-w-xs text-base text-[#e6edf0]/85 hp-big:max-w-md hp-big:text-xl">
          {words.line}
        </p>
        {isLeadersNow && (
          <p
            data-testid="hp-rank-result-next"
            className="max-w-xs text-sm text-[#e6edf0]/70 hp-big:max-w-md hp-big:text-lg"
          >
            From now on the faction leaders fight you themselves.
          </p>
        )}
      </div>
      {scrap && (
        <div className="flex w-full max-w-xs justify-center hp-big:my-3 hp-big:scale-125 hp-wide:col-start-2">
          <ScrapTally
            scrap={scrap}
            promotedTo={outcome.isPromoted ? after.rank : null}
            delayMs={isPromoted ? 1100 : 700}
          />
        </div>
      )}
      <button
        type="button"
        data-testid="hp-rank-result-done"
        onClick={onContinue}
        className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full max-w-xs text-xl font-bold hp-big:min-h-16 hp-big:max-w-md hp-big:text-2xl hp-wide:col-start-2`}
      >
        Continue
      </button>
    </main>
  );
}
