import type { Verdict } from "../judge/codeJudge";
import { hasLesson, type Ask, type PlainQuestion } from "../types";

export type Result = "knew" | "learned" | "not_yet" | "needs_parent";

export type Stage =
  /** `again`: nearly read, and asked for once more. */
  | { at: "ask"; tries: 0 | 1; again?: true }
  /** A right first tap may be luck, so a second question has to agree. */
  | { at: "prove" }
  | { at: "lesson"; step: 0 | 1 | 2; tries: 0 | 1 }
  /** Which check. `right` is only in rounds begun before 1.3.0. */
  | { at: "check"; pass: 0 | 1 | 2; right?: 1; again?: true }
  /** Only without a lesson: once more, now that they have heard the answer. */
  | { at: "recall" }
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
  /** Steps of it behind them. Not there in what was begun before 2.10.0. */
  steps?: number;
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

/** How many extra goes one item gives, before the parent listens instead. */
const EXTRA_GOES = 1;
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

/**
 * What one answer does to an item. An item is done within 6 answers, or 7 when
 * the machine failed once: with up to 12, one hard question took ten minutes.
 *
 * "I don't know" straight away asks to be taught, so it gets all three steps of
 * the lesson. A child who tried first gets the last one, which is the nearest to
 * the answer. Then one check, and what is missed comes back another day.
 *
 * What nobody could make out is never a miss: it may well have been right.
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
  if (verdict === "unclear" || verdict === "unheard") {
    next = { ...item, unclear: item.unclear + 1 };
    if (next.unclear <= EXTRA_GOES) return to(next, stage, "say_again");
    if (stage.at !== "lesson") {
      return finish({ ...next, listen: true }, "needs_parent", "move_on");
    }
  }
  // In a lesson it is explained like a miss, and the lesson goes on.
  const heard: Verdict = verdict === "unheard" ? "unclear" : verdict;
  const isRight = heard === "right";
  const isNearMiss = heard === "close" && kind === "readAloud";
  const hasTried = stage.at === "ask" && stage.tries === 1;
  const teach = () =>
    lessonsSoFar >= LESSONS_A_ROUND
      ? finish(next, "not_yet", "answer")
      : to(
          next,
          {
            at: "lesson",
            step: heard === "dont_know" && !hasTried ? 0 : 2,
            tries: 0,
          },
          "lesson"
        );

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
      // The one that a review in the other wording didn't use last time.
      const after: Stage =
        stage.step === 2
          ? { at: "check", pass: next.wording }
          : { at: "lesson", step: stage.step === 0 ? 1 : 2, tries: 0 };
      return to(next, after, isRight ? "yes" : "step_answer");
    }
    case "check": {
      if (isRight) return finish(next, "learned", "yes");
      if (isNearMiss) return nearMiss(next, stage);
      return finish(next, "not_yet", "answer");
    }
    case "recall":
      throw new Error("Only a question without a lesson gets there");
  }
}

/**
 * The same for a question with no lesson, a grown-up's own. A miss gets the
 * hint. After a second, or "I don't know", Dunno says the answer and asks once
 * more in the other wording. Tapped or spoken is no different, as there is
 * nothing to prove it with. It is done within 4 answers, or 5 when the machine
 * failed once.
 */
export function advancePlain(
  item: Item,
  ask: Ask,
  verdict: Answered
): { item: Item; feedback: Feedback } {
  const { stage } = item;
  if (stage.at !== "ask" && stage.at !== "recall") {
    throw new Error("That question has no such step");
  }
  // Nobody could judge it, which is no different here.
  if (
    verdict === "no_mic" ||
    verdict === "failed" ||
    verdict === "unclear" ||
    verdict === "unheard"
  ) {
    return advance(item, ask, verdict, 0);
  }
  const isRight = verdict === "right";
  if (stage.at === "recall") {
    return isRight
      ? finish(item, "learned", "yes")
      : finish(item, "not_yet", "answer");
  }
  if (isRight) {
    const isKnown = stage.tries === 0 && !item.isRedo;
    return finish(item, isKnown ? "knew" : "learned", "yes");
  }
  return stage.tries === 0 && verdict !== "dont_know"
    ? to(item, { at: "ask", tries: 1 }, "hint")
    : to(item, { at: "recall" }, "answer");
}

/**
 * One step further, if it is another thing that is asked now. The same again,
 * because nobody could make it out or it was nearly read, is no step.
 */
export function withStep<T extends Item>(was: Stage, item: T): T {
  const now = item.stage;
  const isSame =
    now.at === was.at &&
    (now.at === "lesson" && was.at === "lesson"
      ? now.step === was.step
      : now.at !== "ask" || was.at !== "ask" || now.tries === was.tries);
  const isAgain = "again" in now && now.again === true;
  return isSame || isAgain ? item : { ...item, steps: (item.steps ?? 0) + 1 };
}

/** Steps to come, with this one, if nothing more goes wrong. */
export function stepsLeft(stage: Stage): number {
  if (stage.at === "done") return 0;
  // The lesson's own, and the one that shows they have it.
  return stage.at === "lesson" ? 4 - stage.step : 1;
}

/**
 * What to put to the child now. `expected` comes with it for the judge, so the
 * server must take it off before anything goes to an iPad.
 */
export function currentAsk(q: PlainQuestion, item: Item): Ask {
  const { stage } = item;
  if (stage.at === "done") throw new Error("That question is finished");
  if (stage.at === "ask" || stage.at === "recall") {
    const { passage, picture, expected, hearFirst } = q;
    const { choices, quietChoices } = q;
    // The second time, not the way they have just missed it in.
    const isOther = (item.wording === 1) !== (stage.at === "recall");
    return {
      say: isOther ? q.otherWay : q.say,
      expected,
      ...(passage !== undefined && { passage }),
      ...(picture !== undefined && { picture }),
      ...(hearFirst !== undefined && { hearFirst }),
      ...(choices !== undefined && { choices }),
      ...(quietChoices !== undefined && { quietChoices }),
    };
  }
  if (!hasLesson(q)) throw new Error("That question has only itself to ask");
  switch (stage.at) {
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
  }
}
