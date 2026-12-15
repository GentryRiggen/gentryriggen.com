import type { CareerOutcome } from "@/lib/hardpoint/ranked/career";
import { TOP_RANK, rankName, starsFor } from "@/lib/hardpoint/ranked/ranks";

export type RankTone = "promoted" | "win" | "loss" | "demoted";

export interface RankWords {
  title: string;
  line: string;
  tone: RankTone;
}

/** The headline and one plain line for what a ranked battle did. */
export function rankWords(outcome: CareerOutcome): RankWords {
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

/** The headline's colour and size for each tone. */
export const RANK_TITLE_TONE: Record<RankTone, string> = {
  promoted:
    "text-5xl text-[#ffd400] drop-shadow-[0_4px_0_#5c4d00] hp-big:text-7xl",
  win: "text-4xl text-[#ffd400] drop-shadow-[0_3px_0_#5c4d00] hp-big:text-6xl",
  loss: "text-4xl text-[#eef2f7]/90 hp-big:text-6xl",
  demoted: "text-4xl text-[#98a2b0] hp-big:text-6xl",
};
