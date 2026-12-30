import { z } from "zod";
import {
  MAX_TRY_ITEMS,
  type Finale,
  type Pretended,
  type TryAnswer,
  type TryState,
  type TryView,
} from "@/lib/quiz/api";
import { QUESTIONS, questionById } from "@/lib/quiz/curriculum";
import type { Stage } from "@/lib/quiz/round/machine";
import { planRound } from "@/lib/quiz/round/plan";
import type { App, Family, RoundDoc } from "./db";
import { decide } from "./decide";
import { PLAIN_ID, Refusal } from "./http";
import {
  current,
  played,
  repaired,
  served,
  viewOf,
  type Current,
} from "./play";
import { putTo } from "./record";
import { isFitting, type Sent } from "./reserve";

// A round for the parent to try, asked and judged exactly as a child's is. It
// is never written down: where it has got to comes with every request and goes
// back with the answer. So it can't count, take a child's place in a round, use
// up the day's answers or leave a recording.

const tries = z.literal([0, 1]);
const again = z.literal(true).optional();
const stage: z.ZodType<Stage> = z.discriminatedUnion("at", [
  z.strictObject({ at: z.literal("ask"), tries, again }),
  z.strictObject({ at: z.literal("prove") }),
  z.strictObject({
    at: z.literal("lesson"),
    step: z.literal([0, 1, 2]),
    tries,
  }),
  z.strictObject({
    at: z.literal("check"),
    pass: z.literal([0, 1, 2]),
    right: z.literal(1).optional(),
    again,
  }),
  z.strictObject({
    at: z.literal("done"),
    result: z.enum(["knew", "learned", "not_yet", "needs_parent"]),
  }),
]);

const finale: z.ZodType<Finale> = z.strictObject({
  questionId: z.string().max(60),
  at: z.enum(["claim", "then", "done"]),
  result: z.enum(["explained", "spotted", "missed"]).optional(),
});

const count = z.number().int().min(0).max(10_000);

export const tryStateSchema: z.ZodType<TryState> = z.strictObject({
  id: z.string().max(64).regex(PLAIN_ID),
  turn: count,
  lessons: count,
  finale: finale.optional(),
  items: z
    .array(
      z.strictObject({
        questionId: z.string().max(60),
        wording: z.literal([0, 1]),
        stage,
        unclear: count,
        failures: count,
        listen: z.boolean(),
        isRedo: z.boolean(),
        isSkipped: z.boolean().optional(),
      })
    )
    .min(1)
    .max(MAX_TRY_ITEMS),
});

/** The round it would be, if it were one. */
function roundOf({ id, turn, lessons, items, finale }: TryState, now: number) {
  const round: RoundDoc = {
    kidId: "",
    status: "open",
    items: items.map(({ isSkipped, ...item }) => {
      const question = questionById(item.questionId);
      // The page is older than the questions, and has to get them again.
      if (!question) throw new Refusal(404, "no_questions");
      const { skill, answer } = question;
      return { ...item, skill, answer, ...(isSkipped && { isUnasked: true }) };
    }),
    playing: items.map((_, place) => place),
    go: 0,
    turn,
    lessons,
    ...(finale && { finale }),
    feedback: null,
    lead: null,
    asked: null,
    pending: null,
    changed: {},
    concerns: [],
    listens: [],
    seenFlags: [],
    createdAt: now,
    sentAt: null,
    approvedAt: null,
  };
  return repaired(id, served(id, round), now);
}

function shown(id: string, round: RoundDoc): TryView {
  const { turn, lessons, items } = round;
  return {
    round: viewOf(id, round),
    state: {
      id,
      turn,
      lessons,
      ...(round.finale && { finale: round.finale }),
      items: items.map((item) => ({
        questionId: item.questionId,
        wording: item.wording,
        stage: item.stage,
        unclear: item.unclear,
        failures: item.failures,
        listen: item.listen,
        isRedo: item.isRedo,
        ...(item.isUnasked && { isSkipped: true }),
      })),
    },
  };
}

function asking(state: TryState, now: number) {
  const round = roundOf(state, now);
  const was = current(state.id, round);
  if (!was) {
    throw new Refusal(409, "turn_taken", { round: viewOf(state.id, round) });
  }
  return { round, was };
}

/**
 * What this child would be given now. `not` leaves out the ones already dealt,
 * so that rolling again brings others, for as long as there are enough.
 */
export async function dealTry(
  app: App,
  home: Family,
  kidId: string,
  not: string[]
): Promise<{ questionIds: string[] }> {
  const kid = (await home.kids.doc(kidId).get()).data();
  if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
  const { docs } = await home.seen(kidId).get();
  const input = {
    levels: kid.levels,
    focus: kid.focus,
    seen: docs.map((doc) => doc.data()),
    now: app.now(),
    random: app.random,
  };
  const all = planRound(input);
  const others = planRound(
    input,
    QUESTIONS.filter(({ id }) => !not.includes(id))
  );
  const items = others.length < all.length ? all : others;
  if (items.length === 0) throw new Refusal(409, "no_questions");
  return { questionIds: items.map(({ questionId }) => questionId) };
}

export function showTry(app: App, state: TryState): TryView {
  return shown(state.id, roundOf(state, app.now()));
}

/** On as if they had said something right, or wrong. */
export function pretendTry(
  app: App,
  state: TryState,
  verdict: Pretended
): TryAnswer {
  const now = app.now();
  const { round, was } = asking(state, now);
  const isTap = was.ask.expected.kind === "tap";
  if (isTap && (verdict === "close" || verdict === "unclear")) {
    throw new Refusal(400, "wrong_kind");
  }
  const how = { verdict, wording: 0, isTyped: false } as const;
  const next = played(state.id, round, was, how, now);
  return { ...shown(state.id, next.round), heard: null };
}

/** Heard and judged as a child's answer is, and then forgotten. */
export async function answerTry(
  app: App,
  home: Family,
  state: TryState,
  sent: Sent
): Promise<TryAnswer> {
  const now = app.now();
  const { round, was }: { round: RoundDoc; was: Current } = asking(state, now);
  if (sent.turn !== round.turn) {
    throw new Refusal(409, "turn_taken", { round: viewOf(state.id, round) });
  }
  if (!isFitting(sent.given, was)) throw new Refusal(400, "wrong_kind");
  const { isUnheard, ...decision } = await decide(app, home, sent, was, null);
  const { concern } = decision;
  const how = {
    verdict: isUnheard ? ("unheard" as const) : decision.verdict,
    wording: sent.wording,
    isTyped: sent.given.by === "typed",
  };
  const next = played(state.id, round, was, how, now);
  return {
    ...shown(state.id, next.round),
    heard: {
      id: sent.answerId,
      ...putTo(round, was, sent, now),
      words: decision.words,
      tapped: decision.tapped,
      verdict: decision.verdict,
      decidedBy: decision.decidedBy,
      reason: decision.reason,
      tellGrownUp: decision.tellGrownUp,
      concern,
      isFlagged: concern !== null || (next.item.listen && !was.item.listen),
      reading: decision.reading,
      hearMs: decision.hearMs,
      clip: "none",
    },
  };
}
