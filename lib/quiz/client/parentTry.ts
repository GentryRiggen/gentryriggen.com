import type {
  AnswerRecord,
  Pretended,
  TryItem,
  TryState,
  TryView,
} from "../api";
import type { Stage } from "../round/machine";
import type { Ask, Levels, Question } from "../types";
import type { QuizApi } from "./api";
import type { ParentApi, ParentReply } from "./parentApi";
import { gradeOf, SKILL_NAMES } from "./parentWords";

// A round the grown-up plays to try things. Where it has got to is only ever
// here, in the page's memory: the function is told each time, and keeps nothing.

const START: Stage = { at: "ask", tries: 0 };

const fresh = (questionId: string, stage: Stage = START): TryItem => ({
  questionId,
  wording: 0,
  stage,
  unclear: 0,
  failures: 0,
  listen: false,
  isRedo: false,
});

export const newTry = (id: string, questionIds: string[]): TryState => ({
  id,
  turn: 0,
  lessons: 0,
  items: questionIds.map((one) => fresh(one)),
});

const isOver = ({ stage, isSkipped }: TryItem) =>
  stage.at === "done" || isSkipped === true;

/** The place of the question being asked. -1: it is over. */
export const placeOfNow = ({ items }: TryState) =>
  items.findIndex((item) => !isOver(item));

/**
 * The same try, now asking `place`, from `stage` on. What comes after is as if
 * it was never asked, and what came before and wasn't finished is passed over.
 */
export function jumpTo(
  state: TryState,
  place: number,
  stage: Stage = START,
  questionId?: string
): TryState {
  return {
    ...state,
    turn: state.turn + 1,
    // So that a miss always leads to the lesson.
    lessons: 0,
    items: state.items.map((item, i) => {
      if (i < place) return isOver(item) ? item : { ...item, isSkipped: true };
      return i > place
        ? fresh(item.questionId)
        : fresh(questionId ?? item.questionId, stage);
    }),
  };
}

/** Past the question being asked. */
export function skipNow(state: TryState): TryState {
  const now = placeOfNow(state);
  return {
    ...state,
    turn: state.turn + 1,
    items: state.items.map((item, i) =>
      i === now ? { ...item, isSkipped: true } : item
    ),
  };
}

export interface Part {
  title: string;
  stage: Stage;
  ask: Ask;
  /** The answer explained, where there is that. */
  answer: string | null;
}

/** Every part of a question that a child may get to. */
export function partsOf(question: Question): Part[] {
  const { prove, lesson, checks, answer } = question;
  const isTapped = question.expected.kind === "tap";
  return [
    { title: "The question", stage: START, ask: question, answer },
    ...(prove
      ? [
          {
            title: "One like it",
            stage: { at: "prove" } as const,
            ask: prove,
            answer: null,
          },
        ]
      : []),
    ...lesson.steps.map((step, i) => ({
      title: `Lesson, part ${i + 1}`,
      stage: { at: "lesson", step: i as 0 | 1 | 2, tries: 0 } as const,
      ask: step.ask,
      answer: step.answer,
    })),
    ...checks.map((check, i) => ({
      title: `New question ${i + 1}`,
      stage: {
        at: "check",
        pass: i as 0 | 1 | 2,
        // Nobody gets to the third with none of the first two right.
        ...(isTapped && i === 2 && { right: 1 as const }),
      } as const,
      ask: check,
      answer: null,
    })),
  ];
}

export function isAtPart(stage: Stage, part: Part): boolean {
  const { stage: other } = part;
  if (stage.at === "lesson") {
    return other.at === "lesson" && other.step === stage.step;
  }
  if (stage.at === "check") {
    return other.at === "check" && other.pass === stage.pass;
  }
  return other.at === stage.at;
}

/**
 * Another question in place of `old`: of its subject and of this child's
 * grades, as far as there are any left that aren't in `not`.
 */
export function rollOne(
  questions: readonly Question[],
  levels: Levels,
  old: Question | undefined,
  not: readonly string[],
  random: () => number = Math.random
): Question | null {
  const left = questions.filter(({ id }) => !not.includes(id));
  const subject = old && SKILL_NAMES[old.skill].subject;
  const theirs = left.filter(({ skill, level }) => {
    const at = levels[skill];
    return at !== null && gradeOf(at) === gradeOf(level);
  });
  const alike = theirs.filter(
    ({ skill }) => SKILL_NAMES[skill].subject === subject
  );
  const from = [alike, theirs, left].find((list) => list.length > 0);
  return from ? from[Math.floor(random() * from.length)] : null;
}

export interface Moved {
  view: TryView;
  /** null: it was pretended. */
  heard: AnswerRecord | null;
  pretended: Pretended | null;
}

export interface TryApi extends Pick<QuizApi, "answer" | "round"> {
  pretend(as: Pretended): void;
  /** Where it has got to. */
  state(): TryState;
}

/**
 * What the children's screen talks to, with the try behind it. `pretend` makes
 * the next answer sent count as that instead.
 */
export function createTryApi(
  api: Pick<ParentApi, "tryShow" | "tryAnswer" | "tryPretend">,
  start: TryView,
  onMoved: (moved: Moved) => void
): TryApi {
  let { state } = start;
  let next: Pretended | null = null;
  /** The answer it was meant for, which may be sent again. */
  let meantFor: { clientId: string; as: Pretended } | null = null;

  function failed(reply: Exclude<ParentReply<unknown>, { ok: true }>) {
    // The questions have changed under it, so there is no going on.
    const why = reply.why === "no_questions" ? "no_round" : reply.why;
    return { ok: false, why } as const;
  }

  return {
    state: () => state,
    pretend(as) {
      next = as;
    },
    async round() {
      const reply = await api.tryShow(state);
      if (!reply.ok) return failed(reply);
      state = reply.value.state;
      return { ok: true, value: { round: reply.value.round } };
    },
    async answer(_, answer) {
      if (next) meantFor = { clientId: answer.clientId, as: next };
      next = null;
      const as = meantFor?.clientId === answer.clientId ? meantFor.as : null;
      const reply = as
        ? await api.tryPretend(state, as)
        : await api.tryAnswer(state, answer);
      if (!reply.ok) return failed(reply);
      const { heard, ...view } = reply.value;
      state = view.state;
      onMoved({ view, heard, pretended: as });
      return { ok: true, value: { round: view.round } };
    },
  };
}
