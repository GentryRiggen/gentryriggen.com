/**
 * Bug Mystery: who is it? Clues made from what is true about a bug, the
 * hardest first, always about somebody the explorer has met before, so it
 * can be worked out. Nothing is saved. Read aloud: at most 120 characters.
 */
import {
  ALL_BUGS,
  BUGS,
  PLACES,
  type Bug,
  type BugId,
  type PlaceId,
} from "./bugs";
import { isOpen, type Progress } from "./progress";

/** Different bugs met before there is a mystery worth solving. */
export const MYSTERY_AT = 5;

const LEGS: Record<number, string> = {
  0: "no legs at all",
  6: "six legs",
  8: "eight legs",
  10: "ten legs",
  14: "fourteen legs",
  30: "thirty legs",
  200: "about two hundred legs",
};

const WAYS: Record<Bug["way"], string> = {
  crawl: "Look for me out walking on the ground.",
  hop: "Look for me on the ground, but be quick. I love to jump!",
  fly: "Look up! I'll be flying about.",
  water: "Look for me in the water, or on top of it.",
  perch: "I sit very, very still. You might look right at me and miss me!",
  hide: "You won't see me walking about. I'm underneath something!",
};

/** Said after "I have" or "Our mystery bug has". */
const legsOf = ({ id, legs }: Bug): string => {
  if (id === "hermitcrab" || id === "fiddlercrab")
    return "ten legs, counting the claws";
  if (id === "inchworm")
    return "six real legs in front, and four squishy ones at the back";
  return LEGS[legs];
};
const legsClue = (bug: Bug): string => `I have ${legsOf(bug)}.`;

const HOMES: Partial<Record<PlaceId, string>> = {
  beach: "on the",
  log: "by the",
};

const sizeClue = ({ isSpan, sizeLike }: Bug): string =>
  isSpan
    ? `With my wings open, I'm as wide as ${sizeLike}.`
    : `I'm about as big as ${sizeLike}.`;

export interface Mystery {
  id: BugId;
  /** From hard to easy; the last one says where it lives. */
  clues: readonly string[];
}

/** Everybody a mystery may be about. */
export function suspects(p: Progress): BugId[] {
  return ALL_BUGS.filter(
    (bug) => !bug.trick && p.met[bug.id] && isOpen(p, bug.place)
  ).map((bug) => bug.id);
}

export function cluesFor(id: BugId, rand: () => number = Math.random) {
  const bug = BUGS[id];
  const hard = [legsClue(bug), sizeClue(bug), WAYS[bug.way]];
  // A new order each time, so the same bug isn't the same mystery.
  const turn = Math.floor(rand() * hard.length);
  return [
    ...hard.slice(turn),
    ...hard.slice(0, turn),
    bug.clue,
    `I live ${HOMES[bug.place] ?? "in the"} ${PLACES[bug.place].name}.`,
  ];
}

/** A new one, about nobody from the last few, or null with too few met. */
export function newMystery(
  p: Progress,
  recent: readonly BugId[] = [],
  rand: () => number = Math.random
): Mystery | null {
  const all = suspects(p);
  if (all.length < MYSTERY_AT) return null;
  const fresh = all.filter((id) => !recent.includes(id));
  const from = fresh.length ? fresh : all;
  const id = from[Math.floor(rand() * from.length)];
  return { id, clues: cluesFor(id, rand) };
}

/** What gives a wrong guess away: something to go on, never a telling off. */
export function whyNot(guess: BugId, id: BugId): string {
  const a = BUGS[guess];
  const b = BUGS[id];
  if (a.legs !== b.legs) return `Our mystery bug has ${legsOf(b)}.`;
  // Wings and bodies can't be measured against each other.
  if (Boolean(a.isSpan) !== Boolean(b.isSpan))
    return "Not that one! Listen to the clues again.";
  if (b.sizeMm > a.sizeMm * 1.4) return "Our mystery bug is bigger.";
  if (b.sizeMm < a.sizeMm / 1.4) return "Our mystery bug is smaller.";
  return "Ooh, that was close! Listen to the clues again.";
}
