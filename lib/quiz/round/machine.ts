import type { Verdict } from "../judge/codeJudge";
import type { Ask, Question } from "../types";

export type Result = "knew" | "learned" | "not_yet" | "needs_parent";

export type Stage =
  /** `again`: nearly read, and asked for once more. */
  | { at: "ask"; tries: 0 | 1; again?: true }
  /** A right first tap may be luck, so a second question has to agree. */
  | { at: "prove" }
  | { at: "lesson"; step: 0 | 1 | 2; tries: 0 | 1 }
  /** `right`: one check of a tapped question is right already. */
  | { at: "check"; pass: 0 | 1 | 2; right?: 1; again?: true }
  | { at: "done"; result: Result };

export interface Item {
  questionId: string;
  wording: 0 | 1;
  stage: Stage;
  /**
   * Extra goes used over the whole item: answers nobody could make out, and
   * once-mores beyond the ask's own second try.
   */
  unclear: number;
  /** Over the whole item. */
  failures: number;
  /** Ask the parent to listen. */
  listen: boolean;
  isRedo: boolean;
}

/**
 * "failed" is the transcriber or the judge failing, not the child. "no_mic" is
 * a spoken ask with no microphone and no way to type. "unheard" is a recording
 * nothing could be heard in: a quiet voice, or none.
 */
export type Answered = Verdict | "failed" | "no_mic" | "unheard";

export type Feedback =
  | "yes"
  | "prove"
  | "hint"
  | "once_more"
  | "say_again"
  | "lesson"
  | "step_answer"
  | "explain_again"
  | "answer"
  | "move_on";

interface Advance {
  item: Item;
  feedback: Feedback;
}

/** How many extra goes one item gives. They keep it to 12 answers. */
const EXTRA_GOES = 2;
/** After this many lessons in a round, later misses get the answer instead. */
const LESSONS_A_ROUND = 2;

const to = (item: Item, stage: Stage, feedback: Feedback): Advance => ({
  item: { ...item, stage },
  feedback,
});

const finish = (item: Item, result: Result, feedback: Feedback): Advance =>
  to(item, { at: "done", result }, feedback);

/**
 * A reading that was nearly right is never called wrong: once more, kindly,
 * then the parent listens. At the ask's first try the once-more is the second
 * try. Anywhere else it uses an extra go, and there may be none left.
 */
function nearMiss(
  item: Item,
  stage: Extract<Stage, { at: "ask" | "check" }>
): Advance {
  const isFree = stage.at === "ask" && stage.tries === 0;
  if (stage.again || (!isFree && item.unclear >= EXTRA_GOES)) {
    return finish({ ...item, listen: true }, "needs_parent", "move_on");
  }
  const next = isFree ? item : { ...item, unclear: item.unclear + 1 };
  const again: Stage =
    stage.at === "ask"
      ? { at: "ask", tries: 1, again: true }
      : { ...stage, again: true };
  return to(next, again, "once_more");
}

/** Two of a tapped question's three checks must be right. */
function afterTappedCheck(
  item: Item,
  stage: Extract<Stage, { at: "check" }>,
  isRight: boolean
): Advance {
  const { pass, right = 0 } = stage;
  const missed = pass - right;
  if (isRight && right === 1) return finish(item, "learned", "yes");
  if (!isRight && missed === 1) return finish(item, "not_yet", "answer");
  const next: Stage = {
    at: "check",
    pass: pass === 0 ? 1 : 2,
    ...((isRight || right === 1) && { right: 1 }),
  };
  return to(item, next, isRight ? "yes" : "explain_again");
}

/**
 * What one answer does to an item. An item is done within 12 answers, or 13
 * when the machine failed once. The first two extra goes are the same for
 * "unheard" as for "unclear"; after them an "unclear" is a miss, and an
 * "unheard" goes to the parent at once, so it can only make an item shorter.
 */
export function advance(
  item: Item,
  ask: Ask,
  verdict: Answered,
  lessonsSoFar: number
): { item: Item; feedback: Feedback } {
  const { stage } = item;
  if (stage.at === "done") throw new Error("That question is finished");
  const { kind } = ask.expected;
  const isTapped = kind === "tap";
  if (
    isTapped &&
    (verdict === "close" ||
      verdict === "unclear" ||
      verdict === "unheard" ||
      verdict === "no_mic")
  ) {
    throw new Error(`A tap can't be ${verdict}`);
  }

  if (verdict === "no_mic") return finish(item, "needs_parent", "move_on");
  if (verdict === "failed") {
    const next = { ...item, failures: item.failures + 1 };
    return next.failures === 1
      ? to(next, stage, "say_again")
      : finish(next, "needs_parent", "move_on");
  }

  let next = item;
  let heard: Verdict;
  if (verdict !== "unclear" && verdict !== "unheard") {
    heard = verdict;
  } else {
    next = { ...item, unclear: item.unclear + 1 };
    if (next.unclear <= EXTRA_GOES) return to(next, stage, "say_again");
    next.listen = true;
    // Silence is never a wrong answer.
    if (verdict === "unheard") return finish(next, "needs_parent", "move_on");
    heard = "wrong";
  }
  const isRight = heard === "right";
  const isNearMiss = heard === "close" && kind === "readAloud";
  const teach = () =>
    lessonsSoFar >= LESSONS_A_ROUND
      ? finish(next, "not_yet", "answer")
      : to(next, { at: "lesson", step: 0, tries: 0 }, "lesson");

  switch (stage.at) {
    case "ask": {
      if (isRight && isTapped) return to(next, { at: "prove" }, "prove");
      if (isRight) {
        const isKnown = stage.tries === 0 && !next.isRedo;
        return finish(next, isKnown ? "knew" : "learned", "yes");
      }
      if (isNearMiss) return nearMiss(next, stage);
      const mayTryAgain =
        stage.tries === 0 && heard !== "dont_know" && !isTapped;
      return mayTryAgain ? to(next, { at: "ask", tries: 1 }, "hint") : teach();
    }
    case "prove":
      return isRight
        ? finish(next, next.isRedo ? "learned" : "knew", "yes")
        : teach();
    case "lesson": {
      // A wrong tap is never followed by the same choices with one gone.
      const mayTryAgain = stage.tries === 0 && !(isTapped && heard === "wrong");
      if (!isRight && mayTryAgain) {
        return to(next, { ...stage, tries: 1 }, "hint");
      }
      const after: Stage =
        stage.step === 2
          ? { at: "check", pass: 0 }
          : { at: "lesson", step: stage.step === 0 ? 1 : 2, tries: 0 };
      return to(next, after, isRight ? "yes" : "step_answer");
    }
    case "check": {
      if (isTapped) return afterTappedCheck(next, stage, isRight);
      if (isRight) return finish(next, "learned", "yes");
      if (isNearMiss) return nearMiss(next, stage);
      return stage.pass === 0
        ? to(next, { at: "check", pass: 1 }, "explain_again")
        : finish(next, "not_yet", "answer");
    }
  }
}

/**
 * What to put to the child now. `expected` comes with it for the judge, so the
 * server must take it off before anything goes to an iPad.
 */
export function currentAsk(q: Question, item: Item): Ask {
  const { stage } = item;
  switch (stage.at) {
    case "ask": {
      const { passage, picture, expected, hearFirst } = q;
      const { choices, quietChoices } = q;
      return {
        say: item.wording === 1 ? q.otherWay : q.say,
        expected,
        ...(passage !== undefined && { passage }),
        ...(picture !== undefined && { picture }),
        ...(hearFirst !== undefined && { hearFirst }),
        ...(choices !== undefined && { choices }),
        ...(quietChoices !== undefined && { quietChoices }),
      };
    }
    case "prove":
      if (!q.prove) throw new Error("That question has nothing to prove");
      return q.prove;
    case "lesson":
      return q.lesson.steps[stage.step].ask;
    case "check": {
      const check: Ask | undefined = q.checks[stage.pass];
      if (!check) throw new Error("That question has no such check");
      return check;
    }
    case "done":
      throw new Error("That question is finished");
  }
}
