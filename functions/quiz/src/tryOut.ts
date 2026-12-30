import { z } from "zod";
import {
  MAX_TRY_ITEMS,
  type Finale,
  type Pretended,
  type TryAnswer,
  type TryState,
  type TryView,
} from "@/lib/quiz/api";
import { QUESTIONS } from "@/lib/quiz/curriculum";
import type { Stage } from "@/lib/quiz/round/machine";
import { planRound } from "@/lib/quiz/round/plan";
import { planSet } from "@/lib/quiz/round/planSet";
import type { App, Family, OwnQuestion, RoundDoc } from "./db";
import { decide } from "./decide";
import { PLAIN_ID, Refusal } from "./http";
import { planFor } from "./levels";
import {
  current,
  played,
  repaired,
  served,
  viewOf,
  type Current,
} from "./play";
import { questionOf, storedItem } from "./questions";
import { putTo } from "./record";
import { isFitting, type Sent } from "./reserve";
import { findOwn, ownQuestions } from "./sets";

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
  z.strictObject({ at: z.literal("recall") }),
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
        steps: count.optional(),
        isSkipped: z.boolean().optional(),
      })
    )
    .min(1)
    .max(MAX_TRY_ITEMS),
});

type OwnOnes = Map<string, OwnQuestion>;

/** The round it would be, if it were one. */
function roundOf(
  { id, turn, lessons, items, finale }: TryState,
  now: number,
  own: OwnOnes
) {
  const round: RoundDoc = {
    kidId: "",
    status: "open",
    items: items.map(({ isSkipped, ...item }) => {
      const { questionId } = item;
      const mine = own.get(questionId);
      // The page is older than the questions, and has to get them again.
      if (!questionOf({ questionId, own: mine })) {
        throw new Refusal(404, "no_questions");
      }
      return {
        ...storedItem(item, mine),
        ...(isSkipped && { isUnasked: true }),
      };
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
        ...(item.steps !== undefined && { steps: item.steps }),
        ...(item.isUnasked && { isSkipped: true }),
      })),
    },
  };
}

const ownIn = (home: Family, { items }: TryState) =>
  findOwn(
    home,
    items.map(({ questionId }) => questionId)
  );

function asking(state: TryState, now: number, own: OwnOnes) {
  const round = roundOf(state, now, own);
  const was = current(state.id, round);
  if (!was) {
    throw new Refusal(409, "turn_taken", { round: viewOf(state.id, round) });
  }
  return { round, was };
}

/**
 * What this child would be given now. `not` leaves out the ones already dealt,
 * so that rolling again brings others, for as long as there are enough. `setId`:
 * from that set, given to them or not.
 */
export async function dealTry(
  app: App,
  home: Family,
  kidId: string,
  not: string[],
  setId?: string
): Promise<{ questionIds: string[] }> {
  const kid = (await home.kids.doc(kidId).get()).data();
  if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
  const { docs } = await home.seen(kidId).get();
  if (setId) {
    const set = (await home.sets.doc(setId).get()).data();
    const ids =
      set && !set.isDeleting ? Array.from(ownQuestions(setId, set).keys()) : [];
    const seen = docs.map((doc) => doc.data());
    const fresh = ids.filter((id) => !not.includes(id));
    const items = planSet(fresh.length > 0 ? fresh : ids, seen, app.now());
    if (items.length === 0) throw new Refusal(409, "no_questions");
    return { questionIds: items.map(({ questionId }) => questionId) };
  }
  const now = app.now();
  const input = {
    ...planFor(kid, now),
    seen: docs.map((doc) => doc.data()),
    now,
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

export async function showTry(
  app: App,
  home: Family,
  state: TryState
): Promise<TryView> {
  const own = await ownIn(home, state);
  return shown(state.id, roundOf(state, app.now(), own));
}

/** On as if they had said something right, or wrong. */
export async function pretendTry(
  app: App,
  home: Family,
  state: TryState,
  verdict: Pretended
): Promise<TryAnswer> {
  const now = app.now();
  const { round, was } = asking(state, now, await ownIn(home, state));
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
  const { round, was }: { round: RoundDoc; was: Current } = asking(
    state,
    now,
    await ownIn(home, state)
  );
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
