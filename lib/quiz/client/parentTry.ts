import type {
  AnswerRecord,
  Kid,
  Pretended,
  RoundView,
  TryItem,
  TryState,
  TryView,
} from "../api";
import type { Stage } from "../round/machine";
import type { SetInvite } from "../sets";
import type { Ask, Levels, PlainQuestion, Question } from "../types";
import { newClientId, type Failure, type QuizApi } from "./api";
import type { ParentApi, ParentFailure, ParentReply } from "./parentApi";
import { isOurs, type TryQuestion } from "./parentSets";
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
    finale: undefined,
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
  const { finale } = state;
  return {
    ...state,
    turn: state.turn + 1,
    ...(now === -1 && finale && { finale: { ...finale, at: "done" } }),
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
export function partsOf(question: Question | PlainQuestion): Part[] {
  if (!isOurs(question)) {
    const { answer, otherWay } = question;
    const again = { ...question, say: otherWay };
    return [
      { title: "The question", stage: START, ask: question, answer },
      { title: "Once more", stage: { at: "recall" }, ask: again, answer },
    ];
  }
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

const isFrom = (question: TryQuestion, setId: string) =>
  !isOurs(question) && question.setId === setId;

/**
 * Another question in place of `old`: of its set, or of its subject and of this
 * child's grades, as far as there are any left that aren't in `not`.
 */
export function rollOne(
  questions: readonly TryQuestion[],
  levels: Levels,
  old: TryQuestion | undefined,
  not: readonly string[],
  random: () => number = Math.random
): TryQuestion | null {
  const pick = <T>(from: readonly T[]) =>
    from.length > 0 ? from[Math.floor(random() * from.length)] : null;
  const unseen = questions.filter(({ id }) => !not.includes(id));
  if (old && !isOurs(old)) {
    return pick(unseen.filter((one) => isFrom(one, old.setId)));
  }
  const left = unseen.filter(isOurs);
  const subject = old && SKILL_NAMES[old.skill].subject;
  const theirs = left.filter(({ skill, level }) => {
    const at = levels[skill];
    return at !== null && gradeOf(at) === gradeOf(level);
  });
  const alike = theirs.filter(
    ({ skill }) => SKILL_NAMES[skill].subject === subject
  );
  const from = [alike, theirs, left].find((list) => list.length > 0);
  return pick(from ?? []);
}

/** The ones that weren't known outright, to have again. All, if there are none. */
export function sentBack(state: TryState): TryState {
  const missed = state.items.filter(
    ({ stage }) => stage.at !== "done" || stage.result !== "knew"
  );
  const again = missed.length > 0 ? missed : state.items;
  return {
    ...state,
    turn: state.turn + 1,
    lessons: 0,
    finale: undefined,
    items: again.map(({ questionId }) => ({
      ...fresh(questionId),
      isRedo: true,
    })),
  };
}

/** One child's round, as far as it goes: only in this page's memory. */
export interface Played {
  view: TryView;
  isApproved: boolean;
  /** What was made of the last answer. */
  last: { heard: AnswerRecord | null; pretended: Pretended | null } | null;
  /** Its sound, in case a note is to go with it. */
  clip: Blob | null;
  /** Everything really answered. */
  heard: AnswerRecord[];
}

type ByKid = Readonly<Record<string, Played | undefined>>;

export interface Practice {
  /** What the children's app talks to, in place of the real thing. */
  quiz: QuizApi;
  get(): ByKid;
  subscribe(notify: () => void): () => void;
  /** The next answer sent counts as that instead. */
  pretend(as: Pretended): void;
  /** Somewhere else in the round. */
  go(kidId: string, to: TryState): Promise<ParentReply<TryView>>;
  /** The grown-up's part, once it is sent to them. */
  approve(kidId: string): void;
  sendBack(kidId: string): Promise<ParentReply<TryView>>;
}

type TryCalls = Pick<
  ParentApi,
  "boat" | "tryShow" | "tryAnswer" | "tryPretend" | "tryWarm"
>;

/** As the function would say it, had it kept the round. */
function roundOf({ view, isApproved }: Played): RoundView {
  const { round, state } = view;
  if (isApproved) return { ...round, status: "approved" };
  const isRedo = round.ask !== null && state.items.some((one) => one.isRedo);
  return isRedo ? { ...round, status: "redo" } : round;
}

/**
 * Stands in for the function, so that the children's app runs just as it is
 * with nothing of it kept. `idsFor`: the questions of a new round, or of one of
 * a set. `setsFor`: what a grown-up has made for them.
 */
export function createPractice(
  api: TryCalls,
  kids: readonly Kid[],
  idsFor: (
    kidId: string,
    set?: string
  ) => Promise<ParentReply<{ questionIds: string[] }>>,
  setsFor: (kidId: string) => SetInvite[] = () => []
): Practice {
  let byKid: ByKid = {};
  const listeners = new Set<() => void>();
  let next: Pretended | null = null;
  /** The answer it was meant for, which may be sent again. */
  let meantFor: { clientId: string; as: Pretended } | null = null;

  function put(kidId: string, played: Played | undefined) {
    byKid = { ...byKid, [kidId]: played };
    Array.from(listeners).forEach((notify) => notify());
  }

  const fail = ({ why }: ParentFailure): { ok: false } & Failure =>
    why === "offline" ? { ok: false, why } : { ok: false, why };

  async function go(kidId: string, to: TryState) {
    const reply = await api.tryShow(to);
    if (reply.ok) {
      put(kidId, {
        view: reply.value,
        isApproved: false,
        last: null,
        clip: null,
        heard: byKid[kidId]?.heard ?? [],
      });
    }
    return reply;
  }

  const quiz: QuizApi = {
    // They are the grown-up: there is nothing to pair.
    pair: async () => ({ ok: false, why: "wrong_code" }),
    warm: api.tryWarm,
    kids: async () => ({
      ok: true,
      value: { kids: kids.map(({ id, name, color }) => ({ id, name, color })) },
    }),
    // Not theirs to change for the child: it stays on this screen.
    color: async () => ({ ok: false, why: "not_allowed" }),
    // The child's own, to look at: a round played here adds nothing to it.
    async boat(kidId) {
      const reply = await api.boat(kidId);
      return reply.ok ? { ok: true, value: reply.value.sees } : fail(reply);
    },
    // As it would look, and nothing comes of it: the child's own is as it was.
    wake: async () => ({ ok: true, value: {} }),
    ask: async () => ({ ok: true, value: {} }),
    async round(kidId) {
      const played = byKid[kidId];
      const round = played ? roundOf(played) : null;
      return { ok: true, value: { round, sets: setsFor(kidId) } };
    },
    async start(kidId, set) {
      const now = byKid[kidId];
      const open = now && !now.isApproved ? roundOf(now) : null;
      // One that is over never stops them playing another.
      if (open?.ask) return { ok: true, value: { round: open } };
      const ids = await idsFor(kidId, set);
      if (!ids.ok) return fail(ids);
      const made = await go(
        kidId,
        newTry(newClientId(), ids.value.questionIds)
      );
      return made.ok
        ? { ok: true, value: { round: made.value.round } }
        : fail(made);
    },
    async answer(roundId, answer) {
      if (next) meantFor = { clientId: answer.clientId, as: next };
      next = null;
      const as = meantFor?.clientId === answer.clientId ? meantFor.as : null;
      const kidId = Object.keys(byKid).find(
        (id) => byKid[id]?.view.state.id === roundId
      );
      const was = kidId === undefined ? undefined : byKid[kidId];
      if (kidId === undefined || !was) return { ok: false, why: "no_round" };
      const { state } = was.view;
      const reply = as
        ? await api.tryPretend(state, as)
        : await api.tryAnswer(state, answer);
      // They have gone somewhere else in it since.
      if (byKid[kidId] !== was) {
        const now = byKid[kidId];
        return now
          ? { ok: false, why: "turn_taken", round: roundOf(now) }
          : { ok: false, why: "no_round" };
      }
      if (!reply.ok) {
        // The questions have changed under it, so there is no going on.
        if (reply.why !== "no_questions") return fail(reply);
        put(kidId, undefined);
        return { ok: false, why: "no_round" };
      }
      const { heard, ...view } = reply.value;
      const played: Played = {
        view,
        isApproved: false,
        last: { heard, pretended: as },
        clip: heard && "wav" in answer.given ? answer.given.wav : null,
        heard: heard ? [...was.heard, heard] : was.heard,
      };
      put(kidId, played);
      return { ok: true, value: { round: roundOf(played) } };
    },
  };

  return {
    quiz,
    get: () => byKid,
    subscribe(notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    pretend(as) {
      next = as;
    },
    go,
    approve(kidId) {
      const played = byKid[kidId];
      if (played) put(kidId, { ...played, isApproved: true });
    },
    sendBack: (kidId) => go(kidId, sentBack(byKid[kidId]!.view.state)),
  };
}
