import type { Pose } from "../Dunno";
import { DOODLES, type Doodle } from "@/lib/quiz/doodles";

// What he does while an answer is worked on. There are several of each, and
// they are dealt like cards, so the same wait is never seen twice in a row.

export type Prop = "scribble" | "doodle" | "drip" | "thoughts" | "none";

export interface Act {
  pose: Pose;
  prop: Prop;
}

/** With their words still on the way, or in his ear. */
const HEARING: readonly Act[] = [
  { pose: "listen", prop: "none" },
  { pose: "listen", prop: "drip" },
  { pose: "read", prop: "none" },
  { pose: "listen", prop: "doodle" },
];
const THINKING: readonly Act[] = [
  { pose: "write", prop: "scribble" },
  { pose: "think", prop: "thoughts" },
  { pose: "think", prop: "drip" },
  { pose: "write", prop: "doodle" },
  { pose: "read", prop: "thoughts" },
];

/** Deals all of them in some order before any comes again. */
export function dealer<T>(
  cards: readonly T[],
  random: () => number = Math.random
): () => T {
  let left: T[] = [];
  let last: T | undefined;
  return () => {
    if (left.length === 0) {
      left = [...cards];
      for (let i = left.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [left[i], left[j]] = [left[j], left[i]];
      }
      // Dealt from the end.
      if (left[left.length - 1] === last) left.reverse();
    }
    last = left.pop()!;
    return last;
  };
}

export const dealHearing = dealer(HEARING);
export const dealThinking = dealer(THINKING);
export const dealDoodle: () => Doodle = dealer(
  DOODLES.filter((one) => one !== "bang")
);
