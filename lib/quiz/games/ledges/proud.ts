import { LADDER, spoken, written, type Sum } from "./facts";
import type { Run } from "./run";

// The end of a climb: how high, and one true thing about it to be proud of.

export interface Ending {
  title: string;
  /** With the sum in it as it is written, */
  words: string;
  /** and all of it as Dunno says it. */
  aloud: string;
  isBest: boolean;
}

const ledges = (n: number) => (n === 1 ? "1 ledge" : `${n} ledges`);

export function endingOf({ top, line, story }: Run): Ending {
  const title = top === 0 ? "Splat!" : `${ledges(top)} up`;
  const isBest = line > 0 && top > line;
  const say = (words: string, sum?: Sum): Ending => ({
    title,
    words: sum ? words.replace("*", written(sum)) : words,
    aloud: `${title}. ${sum ? words.replace("*", spoken(sum)) : words}`,
    isBest,
  });
  if (isBest) return say(`Past your line! It was at ${line}.`);
  if (story.gotAfter) {
    return say(
      "One got away from you, and then you got it: *.",
      story.gotAfter
    );
  }
  if (story.newRung !== null) {
    return say(`You’re on to something new: ${LADDER[story.newRung].about}.`);
  }
  if (story.quickNow) {
    return say(
      "This one used to take you a while: *. Not today!",
      story.quickNow
    );
  }
  if (story.knownNow) {
    return say("You’ve got this one now: *.", story.knownNow);
  }
  if (top > 0 && line === 0) {
    return say("That’s your very first line on the wall.");
  }
  if (story.hardest) {
    return say("The trickiest one you got was *.", story.hardest);
  }
  return say("Those were tricky, and you had a go at them. They’ll come back.");
}
