import type { Decided } from "./rooms";
import type { Day, PathStep } from "./view";

// The way through a skill, one thing they can do after the other: where they
// were, where they are and where they could be. Worked out from what really
// happened, and like the ink it only ever adds.

/** One thing to learn, and the questions that show it. */
export interface Step {
  /** "Read words with ch". Shown and said under "You can". */
  can: string;
  of: readonly string[];
}

/** How a question went. day: null when nobody knows which it was. */
export interface OnDay {
  questionId: string;
  result: Decided;
  day: Day | null;
}

/** As many of what they can do as are shown above the next one. */
const BEHIND = 2;
const MOST = 5;

export function pathOf(
  steps: readonly Step[],
  went: readonly OnDay[],
  /** The level they are asked at now. null: this skill is left out. */
  level: number | null,
  levelOf: (questionId: string) => number
): PathStep[] {
  if (level === null) return [];
  const grade = (one: number) => Math.ceil(one / 2);
  const all = steps.map(({ can, of }) => {
    const right = went.filter(
      ({ questionId, result }) =>
        result !== "not_yet" && of.includes(questionId)
    );
    const days = new Set(right.flatMap(({ day }) => day ?? []));
    const last = Array.from(days).sort().pop();
    return {
      can,
      levels: of.map(levelOf),
      isGot: right.length > 0,
      shown: {
        can,
        is: days.size >= 2 ? "done" : "got",
        ...(last && { day: last }),
      } as PathStep,
    };
  });
  const ofGrade = (which: number) =>
    all.filter(({ isGot, levels }) => !isGot && grade(levels[0]) === which);
  // Their own level is asked about before the rest of the grade.
  const isOwn = ({ levels }: (typeof all)[number]) => levels.includes(level);
  const open = ofGrade(grade(level));
  const [next, later] = [
    ...open.filter(isOwn),
    ...open.filter((one) => !isOwn(one)),
  ];
  const last = ofGrade(Math.min(grade(level) + 1, 3)).pop();
  const far = last === next || last === later ? undefined : last;
  const ahead = [
    ...(next ? [{ can: next.can, is: "next" } as const] : []),
    ...(later ? [{ can: later.can, is: "later" } as const] : []),
    ...(far ? [{ can: far.can, is: "far" } as const] : []),
  ];
  const got = all.filter(({ isGot }) => isGot).map(({ shown }) => shown);
  // With little left to come, there is room for more of what they can do.
  const behind = Math.max(BEHIND, MOST - ahead.length);
  return [...got.slice(-behind), ...ahead];
}

/** What the last approved round has shown that they can do, for the first time. */
export function freshIn(
  steps: readonly Step[],
  went: readonly { questionId: string; result: Decided; sentAt: number }[],
  sentAt: number
): string[] {
  const got = (which: typeof went, of: readonly string[]) =>
    which.some(
      ({ questionId, result }) =>
        result !== "not_yet" && of.includes(questionId)
    );
  const before = went.filter((one) => one.sentAt < sentAt);
  const then = went.filter((one) => one.sentAt === sentAt);
  return steps
    .filter(({ of }) => got(then, of) && !got(before, of))
    .map(({ can }) => can);
}
