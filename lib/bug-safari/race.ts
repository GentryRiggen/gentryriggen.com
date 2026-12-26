/**
 * Slow bug races. Nobody loses: everybody gets a ribbon for something, and
 * the commentator loves all of them. Lines are read aloud.
 */
import type { BugId } from "./bugs";

export const RACERS = 4;

/** What a racer may do instead of racing. */
export type Dawdle = "snack" | "nap" | "back" | "spin";

export const RACE_WORDS: {
  readonly pick: string;
  readonly ready: string;
  readonly off: string;
  readonly half: string;
  readonly dawdle: Readonly<Record<Dawdle, readonly string[]>>;
  readonly sprint: string;
} = {
  pick: "Slow bug races! Who will you cheer for?",
  ready: "On your marks. Get set…",
  off: "And they're off! Very, very slowly.",
  half: "They're halfway! What a race!",
  dawdle: {
    snack: ["{name} has stopped for a snack!", "Is {name} eating the track?"],
    nap: ["Shh. {name} is having a little nap.", "{name} is asleep! Cheer!"],
    back: [
      "{name}! You're going the wrong way!",
      "Oh. {name} forgot something.",
    ],
    spin: ["{name} is doing a little dance!", "{name} is showing off!"],
  },
  sprint: "Look at {name} go!",
};

/** For those after the first, in turn: all of them are prizes. */
export const RIBBONS = [
  "Fastest feet",
  "Best smile",
  "Took the pretty way",
  "Slow and stylish",
] as const;

/** Three others for a race: any but the one picked. */
export function rivals(
  mine: BugId,
  from: readonly BugId[],
  rand: () => number = Math.random
): BugId[] {
  const pool = from.filter((id) => id !== mine);
  const out: BugId[] = [];
  while (out.length < RACERS - 1 && pool.length)
    out.push(...pool.splice(Math.floor(rand() * pool.length), 1));
  return out;
}
