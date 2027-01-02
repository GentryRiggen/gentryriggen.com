import { fingerOn } from "./fingers";
import {
  isComing,
  isSwelling,
  type Quiet,
  type QuietId,
  quietOf,
  stepQuiet,
  type Touch,
} from "./quiet";

/**
 * A keeping-quiet game that plays itself, so that it can be seen before it is
 * your turn. It is the real one, at its kindest, with a sure finger on it.
 */

/** Slower than life, to be followed. */
const PACE: Record<QuietId, number> = {
  breathe: 0.95,
  balance: 0.85,
  titters: 0.8,
  sneeze: 0.68,
};
/** A hand has to get to a giggle before it can catch it. */
const LAG: Record<QuietId, number> = {
  breathe: 0.1,
  balance: 0.1,
  titters: 0.55,
  // Any sooner, and a finger is no help by the time it comes.
  sneeze: 0.3,
};

export interface Lesson {
  q: Quiet;
  hand: Touch;
  isDone: boolean;
  step(dt: number): void;
}

export function newLesson(id: QuietId): Lesson {
  const rng = { s: 7 };
  const q = quietOf(id, rng, 0);
  const finger = fingerOn({ lag: LAG[id], misses: 0 }, rng);
  const lesson: Lesson = {
    q,
    hand: { isDown: false, lean: 0, caught: null },
    isDone: false,
    step(dt) {
      if (lesson.isDone) return;
      lesson.hand = finger(q);
      lesson.isDone =
        stepQuiet(q, lesson.hand, Math.min(0.05, dt) * PACE[id]) !== "on";
    },
  };
  return lesson;
}

/** What to do with your finger this very moment, in a word or two. */
export function cueOn(q: Quiet): string {
  if (q.id === "breathe") return isSwelling(q) ? "Hold" : "Let go";
  if (q.id === "balance") return "Slide";
  if (q.id === "titters")
    return q.all.some((b) => !b.went && q.t >= b.at) ? "Tap!" : "Wait";
  return isComing(q) ? "Now!" : "Wait";
}
