// Server only, for the questions.
import { QUESTIONS } from "../curriculum";
import { placeOfStep } from "../curriculum/steps";
import type { Levels, Question, SkillId } from "../types";
import type { Item } from "./machine";
import type { Seen } from "./plan";

// "Want a tricky one?": one question more, from the level above, in something
// that goes well. It is offered when a round is over and never has to be taken.

/** Fewer than this don't say that something goes well. */
const ENOUGH = 3;
const LATELY = 4;
const GOES_WELL = 0.75;
/** Once a day, and the evening before counts as another. */
const REST_MS = 12 * 60 * 60 * 1000;

export interface TrickyPast {
  /** When one was last picked for them. */
  at: number;
  /** What they had a go at and didn't get: not the same one again. */
  missed: string[];
}

/**
 * Said in their own words. There is no proof after a tricky one, and one lucky
 * tap must never count as knowing. Read aloud it would only be a longer text.
 */
const canBe = ({ expected }: Question) =>
  expected.kind !== "tap" && expected.kind !== "readAloud";

/** null: none today, or there is none. */
export function pickTricky(
  input: {
    levels: Levels;
    seen: readonly Seen[];
    /** What the round itself asks. */
    planned: readonly string[];
    past: TrickyPast | null;
    now: number;
    random: () => number;
  },
  questions: readonly Question[] = QUESTIONS
): string | null {
  const { levels, seen, planned, past, now, random } = input;
  if (past && now - past.at < REST_MS) return null;
  const skillOf = new Map(questions.map(({ id, skill }) => [id, skill]));
  const isKnown = new Set(seen.map(({ questionId }) => questionId));
  const goesWell = (skill: SkillId) => {
    const lately = seen
      .filter(({ questionId }) => skillOf.get(questionId) === skill)
      .sort((a, b) => b.at - a.at)
      .slice(0, LATELY);
    const knew = lately.filter(({ result }) => result === "knew").length;
    return (
      lately.length >= ENOUGH &&
      lately[0].result === "knew" &&
      knew / lately.length >= GOES_WELL
    );
  };
  const [picked] = (Object.keys(levels) as SkillId[])
    .filter((skill) => levels[skill] !== null && goesWell(skill))
    .flatMap((skill) => {
      const [first] = questions
        .filter(
          (q) =>
            q.skill === skill &&
            q.level === levels[skill]! + 1 &&
            canBe(q) &&
            !isKnown.has(q.id) &&
            !planned.includes(q.id) &&
            !past?.missed.includes(q.id)
        )
        .sort((a, b) => placeOfStep(a.id) - placeOfStep(b.id));
      return first ? [{ id: first.id, rank: random() }] : [];
    })
    .sort((a, b) => a.rank - b.rank);
  return picked?.id ?? null;
}

export const trickyItem = (questionId: string): Item => ({
  questionId,
  wording: 0,
  stage: { at: "ask", tries: 0 },
  unclear: 0,
  failures: 0,
  listen: false,
  isRedo: false,
});
