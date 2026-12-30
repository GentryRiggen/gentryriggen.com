import { isKnown, type Climber } from "@/lib/quiz/games/ledges/climber";
import { spoken, sumOf, written } from "@/lib/quiz/games/ledges/facts";
import type { SkillId } from "@/lib/quiz/types";

// The one true thing from the ledges that goes with a room. It is worked out
// on this iPad, from what it keeps itself.

/** What a sum's id begins with. */
const SUMS: Partial<Record<SkillId, string>> = {
  "add-subtract": "+−",
  "multiply-divide": "×÷",
};

/** It took them this many times as long when they first got it. */
const MUCH_QUICKER = 2;

export interface LedgeNews {
  words: string;
  aloud: string;
}

export function ledgeNews(climber: Climber, skill: SkillId): LedgeNews | null {
  const signs = SUMS[skill];
  if (!signs) return null;
  const known = Object.keys(climber.facts)
    .filter((id) => signs.includes(id[0]) && isKnown(climber, id))
    .map((id) => {
      const { ms, firstMs, right, at } = climber.facts[id];
      const quicker = ms && firstMs && right >= 2 ? firstMs / ms : 0;
      return { sum: sumOf(id, () => 0), quicker, at };
    });
  const [best] = known
    .slice()
    .sort((a, b) => b.quicker - a.quicker || b.at - a.at);
  if (!best) return null;
  const isQuick = best.quicker >= MUCH_QUICKER;
  const [newest] = known.slice().sort((a, b) => b.at - a.at);
  const { sum } = isQuick ? best : newest;
  if (!isQuick) {
    const say = (all: string) => `You’ve got this one: ${all}.`;
    return { words: say(written(sum)), aloud: say(spoken(sum)) };
  }
  return {
    words: `${written(sum).replace(/ = .*$/, "")} isn’t slow any more.`,
    // The sum by itself, as he has that recorded for the end of a climb.
    aloud: `This one isn’t slow any more: ${spoken(sum)}.`,
  };
}
