import type {
  AnswerRecord,
  ParentRound,
  Review,
  RoundItem,
  RoundSummary,
} from "../api";
import type { Result } from "../round/machine";
import { RESULT_WORDS, type Decided } from "./parentWords";

// What the review screen works out from a round, with nothing drawn.

/** What the grown-up has chosen and not yet sent, by question id. */
export type Choices = Readonly<Record<string, Decided>>;

/** What a question comes to: their word, or else the rules'. */
export const finalResult = (
  item: RoundItem,
  choices: Choices = {}
): Result | null => choices[item.questionId] ?? item.changedTo ?? item.result;

/** Their word on this question, sent or not. */
const decision = (item: RoundItem | undefined, choices: Choices) =>
  item && (choices[item.questionId] ?? item.changedTo);

/**
 * Choosing what it already is takes the choice away again. But where an answer
 * is waiting to be listened to, it is a decision too, and settles that.
 */
export function choose(
  round: ParentRound,
  choices: Choices,
  item: RoundItem,
  result: Decided
): Choices {
  const { questionId } = item;
  const next = { ...choices };
  delete next[questionId];
  const isWaiting = round.answers.some(
    (answer) =>
      answer.questionId === questionId &&
      !answer.concern &&
      isUnseen(round, answer, next)
  );
  if (isWaiting || result !== (item.changedTo ?? item.result)) {
    next[questionId] = result;
  }
  return next;
}

/** Whether an answer still has to be looked at: the function's own rule. */
export function isUnseen(
  round: ParentRound,
  answer: AnswerRecord,
  choices: Choices
): boolean {
  if (!answer.isFlagged || round.seenFlags.includes(answer.id)) return false;
  if (answer.concern) return true;
  const item = round.items.find((one) => one.questionId === answer.questionId);
  return !decision(item, choices);
}

export interface Unsettled {
  questions: string[];
  answers: string[];
}

/** What stands between a round and Approve, in the order it is shown. */
export function unsettled(round: ParentRound, choices: Choices): Unsettled {
  return {
    questions: round.items
      .filter((item) => finalResult(item, choices) === "needs_parent")
      .map((item) => item.questionId),
    answers: round.answers
      .filter((answer) => isUnseen(round, answer, choices))
      .map((answer) => answer.id),
  };
}

export type Pile =
  "worry" | "decide" | "again" | "not_yet" | "unfinished" | "well" | "unasked";

/** Where a question goes on the page: what needs the grown-up comes first. */
export function pileOf(
  round: ParentRound,
  item: RoundItem,
  choices: Choices = {}
): Pile {
  const flagged = round.answers.filter(
    (answer) =>
      answer.questionId === item.questionId && isUnseen(round, answer, choices)
  );
  if (flagged.some((answer) => answer.concern)) return "worry";
  const result = finalResult(item, choices);
  if (flagged.length > 0 || result === "needs_parent") return "decide";
  if (result === null) {
    const wasAnswered = round.answers.some(
      ({ questionId }) => questionId === item.questionId
    );
    return wasAnswered ? "unfinished" : "unasked";
  }
  // What they were just asked again is why the round is back.
  const latest = Math.max(0, ...round.answers.map(({ go }) => go));
  const isBack = round.answers.some(
    ({ questionId, go }) => questionId === item.questionId && go === latest
  );
  if (latest > 0 && isBack) return "again";
  return result === "not_yet" ? "not_yet" : "well";
}

export interface Step {
  key: string;
  go: number;
  stage: string;
  tries: AnswerRecord[];
}

/** The tries that answered the same thing, together. */
export function stepsOf(answers: readonly AnswerRecord[]): Step[] {
  const steps: Step[] = [];
  for (const answer of answers) {
    const last = steps[steps.length - 1];
    if (last && last.go === answer.go && last.stage === answer.stage) {
      last.tries.push(answer);
    } else {
      const { go, stage } = answer;
      steps.push({ key: `${go}-${stage}`, go, stage, tries: [answer] });
    }
  }
  return steps;
}

export function stepTitle(stage: string): string | null {
  const [kind, n] = stage.split("-");
  if (kind === "prove") return "A second question, in case it was a guess";
  if (kind === "lesson") return `The lesson, part ${Number(n) + 1} of 3`;
  if (kind === "check") {
    return n === "0"
      ? "A new question, after the lesson"
      : "Another new question";
  }
  return null;
}

/** Answers nobody could make out are asked again this often. Then it's a miss. */
const SAY_AGAINS = 2;

/**
 * What they were given between the try before and this one. The rules in
 * round/machine.ts decide it; `unclearBefore` counts this question's go.
 */
export function helpBefore(
  previous: AnswerRecord | undefined,
  unclearBefore: number
): string | null {
  if (!previous) return null;
  switch (previous.verdict) {
    case "failed":
      return "Asked to say it again: the checking wasn't working";
    case "unclear":
      return unclearBefore <= SAY_AGAINS
        ? "Asked to say it again"
        : "After the hint";
    case "close":
      return previous.shown.isReadAloud && !previous.stage.startsWith("lesson")
        ? "Asked to read it once more"
        : "After the hint";
    default:
      return "After the hint";
  }
}

export interface Tally {
  result: Result;
  count: number;
}

/** How a round went, for its card in the list. */
export function tally({ items }: RoundSummary, choices: Choices = {}): Tally[] {
  const order: Result[] = ["knew", "learned", "not_yet", "needs_parent"];
  return order
    .map((result) => ({
      result,
      count: items.filter((item) => finalResult(item, choices) === result)
        .length,
    }))
    .filter(({ count }) => count > 0);
}

/** "3 knew it, 2 not yet". What is still to decide is said apart from it. */
export const wentWords = (round: RoundSummary, choices?: Choices): string =>
  tally(round, choices)
    .filter(({ result }) => result !== "needs_parent")
    .map(
      ({ result, count }) => `${count} ${RESULT_WORDS[result].toLowerCase()}`
    )
    .join(", ");

/** What "Have another go" starts with. */
export const notYet = (round: ParentRound, choices: Choices): string[] =>
  round.items
    .filter((item) => !item.isGone && finalResult(item, choices) === "not_yet")
    .map((item) => item.questionId);

/**
 * What was chosen that still holds in a newer copy of the round: not for a
 * question that was played or decided since.
 */
export function stillChosen(
  was: ParentRound,
  now: ParentRound,
  choices: Choices
): Choices {
  const facts = (round: ParentRound, id: string) => {
    const item = round.items.find(({ questionId }) => questionId === id);
    const answers = round.answers.filter(({ questionId }) => questionId === id);
    return (
      item &&
      JSON.stringify([
        item.result,
        item.changedTo,
        item.earlier?.length ?? 0,
        answers.map((answer) => answer.id),
      ])
    );
  };
  return Object.fromEntries(
    Object.entries(choices).filter(([id]) => {
      const fact = facts(now, id);
      return fact !== undefined && fact === facts(was, id);
    })
  );
}

export const reviewOf = (
  round: ParentRound,
  choices: Choices,
  then: Review["then"]
): Review => ({
  turn: round.turn,
  results: { ...choices },
  seenFlags: round.seenFlags,
  then,
});
