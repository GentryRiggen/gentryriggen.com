import type {
  AnswerRecord,
  ParentRound,
  Review,
  RoundItem,
  RoundSummary,
} from "../api";
import type { Result } from "../round/machine";
import type { SkillId } from "../types";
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

/** Why a question is waiting for them: a worry always comes first. */
export type Need = "worry" | "decide" | "listen";

/** What this question still wants from the grown-up. null: nothing. */
export function needOf(
  round: ParentRound,
  item: RoundItem,
  choices: Choices = {}
): Need | null {
  const flagged = round.answers.filter(
    (answer) =>
      answer.questionId === item.questionId && isUnseen(round, answer, choices)
  );
  if (flagged.some((answer) => answer.concern)) return "worry";
  if (finalResult(item, choices) === "needs_parent") return "decide";
  return flagged.length > 0 ? "listen" : null;
}

/** What they were just asked again is why a round is back. */
export function wasAskedAgain(round: ParentRound, item: RoundItem): boolean {
  const latest = Math.max(0, ...round.answers.map(({ go }) => go));
  return (
    latest > 0 &&
    round.answers.some(
      ({ questionId, go }) => questionId === item.questionId && go === latest
    )
  );
}

const isMuddle = ({ verdict }: AnswerRecord) =>
  verdict === "unclear" || verdict === "failed";

/**
 * The one try that says best how a question went: their last answer to the
 * question itself, in the latest go. One that nobody could make out only
 * stands for it when there is no other.
 */
export function mainAnswer(
  answers: readonly AnswerRecord[]
): AnswerRecord | null {
  const last = answers[answers.length - 1];
  if (!last) return null;
  const go = answers.filter((answer) => answer.go === last.go);
  const asked = go.filter(({ stage }) => stage === "ask");
  const from = asked.length > 0 ? asked : go;
  const clear = from.filter((answer) => !isMuddle(answer));
  const pool = clear.length > 0 ? clear : from;
  return pool[pool.length - 1];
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

export function stepTitle(stage: string): string {
  const [kind, n] = stage.split("-");
  if (kind === "teach") {
    return n === "0"
      ? "Dunno showed his own work: is he right?"
      : "What they told Dunno about his work";
  }
  if (kind === "prove") return "A second question, in case it was a guess";
  if (kind === "lesson") return `The lesson, part ${Number(n) + 1} of 3`;
  if (kind === "check") {
    return n === "0"
      ? "A new question, after the lesson"
      : "Another new question";
  }
  if (kind === "recall") return "Once more, after hearing the answer";
  return "The question";
}

/**
 * How the latest go went, in a sentence or two, so a result needs no working
 * out. null: one try, which says it itself, or one that isn't over.
 */
export function storyOf(answers: readonly AnswerRecord[]): string | null {
  // Checking Dunno's work says nothing about the question.
  const own = answers.filter(({ stage }) => !stage.startsWith("teach"));
  const last = own[own.length - 1];
  if (!last) return null;
  const go = own.filter((answer) => answer.go === last.go);
  if (go.length < 2) return null;
  const at = (stage: string) =>
    go.filter((answer) => answer.stage.split("-")[0] === stage);
  const isRight = (tries: AnswerRecord[]) =>
    tries[tries.length - 1]?.verdict === "right";
  const [asks, proofs, checks] = [at("ask"), at("prove"), at("check")];
  const start = !isRight(asks)
    ? "Didn’t get the question at first."
    : proofs.length === 0
      ? `Got it on try ${asks.length}.`
      : isRight(proofs)
        ? "Right, and right again on a second question, so it wasn’t a guess."
        : "Right, but missed a second question, so it may have been a guess.";
  const recalls = at("recall");
  if (recalls.length > 0) {
    return isRight(recalls)
      ? `${start} Then heard the answer, and could say it.`
      : `${start} Then heard the answer, and still missed it when asked once more.`;
  }
  if (at("lesson").length === 0) {
    if (isRight(asks)) return start;
    const isOver = last.verdict === "wrong" || last.verdict === "dont_know";
    return isOver ? `Didn’t get it in ${asks.length} tries.` : null;
  }
  const end =
    checks.length === 0
      ? "Then had a lesson."
      : isRight(checks)
        ? "Then had a lesson, and got a new question right after it."
        : "Then had a lesson, and still missed the new question after it.";
  return `${start} ${end}`;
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
  if (!previous || previous.stage.startsWith("teach")) return null;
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

/** A harder one that got away says nothing about how it goes. */
const gotAway = (item: RoundItem, result: Result | null) =>
  item.isTricky === true && result === "not_yet";

/** What "Have another go" starts with. */
export const notYet = (round: ParentRound, choices: Choices): string[] =>
  round.items
    .filter(
      (item) =>
        !item.isGone &&
        !item.isTricky &&
        finalResult(item, choices) === "not_yet"
    )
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

/** How often a skill was asked and what it came to, oldest first. */
export type SkillHistory = Partial<Record<SkillId, Decided[]>>;

/** One child's skills over their rounds, from what was settled in each. */
export function skillHistory(
  rounds: readonly RoundSummary[],
  kidId: string
): SkillHistory {
  const history: SkillHistory = {};
  const theirs = rounds
    .filter((round) => round.kidId === kidId && !round.isDeleting)
    .sort((a, b) => a.createdAt - b.createdAt);
  for (const { items } of theirs) {
    for (const item of items) {
      const result = finalResult(item);
      if (!item.skill || !result || result === "needs_parent") continue;
      if (gotAway(item, result)) continue;
      (history[item.skill] ??= []).push(result);
    }
  }
  return history;
}
