import type { RoundView } from "@/lib/quiz/api";
import { planRound } from "@/lib/quiz/round/plan";
import { questionById } from "@/lib/quiz/curriculum";
import { forget } from "./clips";
import type { App, Family, FamilyDoc, Hold } from "./db";
import { Refusal } from "./http";
import { repaired, served, viewOf } from "./play";

/** For the whole family, so a stuck iPad can't run up a bill. */
export const ANSWERS_A_DAY = 300;

const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

export function answersToday(home: FamilyDoc | undefined, now: number) {
  const day = dayOf(now);
  return { day, answers: home?.day === day ? (home.answers ?? 0) : 0 };
}

type Tx = FirebaseFirestore.Transaction;

/**
 * Takes the turn from an attempt that didn't finish, and says which recording
 * it may have left. What it has written down is never touched: a finished
 * answer holds no turn.
 */
export function dropHold(tx: Tx, home: Family, hold: Hold | null) {
  if (hold) tx.delete(home.answers.doc(hold.answerId));
  return hold?.clipPath ?? null;
}

/** The child's newest round, put right if its questions have changed. */
async function newestRound(app: App, home: Family, tx: Tx, kidId: string) {
  const kidRef = home.kids.doc(kidId);
  const kid = (await tx.get(kidRef)).data();
  if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
  const ref = kid.roundId ? home.rounds.doc(kid.roundId) : null;
  const stored = ref && (await tx.get(ref)).data();
  if (!ref || !stored || stored.isDeleting) return { kidRef, kid, round: null };
  const round = repaired(ref.id, stored, app.now());
  /** Returns the recording that is left over, if any. */
  const save = () => {
    if (round === stored) return null;
    tx.set(ref, round);
    // The answer itself stays, for the parent to see that it was lost.
    return stored.pending?.clipPath ?? null;
  };
  return { kidRef, kid, round, save, view: viewOf(ref.id, round) };
}

export async function currentRound(
  app: App,
  home: Family,
  kidId: string
): Promise<RoundView | null> {
  const { view, orphan } = await app.db.runTransaction(async (tx) => {
    const newest = await newestRound(app, home, tx, kidId);
    if (!newest.round) return { view: null, orphan: null };
    return { view: newest.view, orphan: newest.save() };
  });
  forget(app, orphan);
  return view;
}

/** The round being played, or a new one once the last is approved. */
export async function startRound(
  app: App,
  home: Family,
  kidId: string
): Promise<RoundView> {
  const { outcome, orphan } = await app.db.runTransaction(async (tx) => {
    const only = (outcome: RoundView | Refusal) => ({ outcome, orphan: null });
    const newest = await newestRound(app, home, tx, kidId);
    if (newest.round && newest.round.status !== "approved") {
      const orphan = newest.save();
      const isWaiting = newest.round.status === "waiting";
      return {
        outcome: isWaiting
          ? new Refusal(409, "waiting", { round: newest.view })
          : newest.view,
        orphan,
      };
    }
    const now = app.now();
    const today = answersToday((await tx.get(home.doc)).data(), now);
    if (today.answers >= ANSWERS_A_DAY) {
      return only(new Refusal(409, "enough_for_today"));
    }
    const { docs } = await tx.get(home.seen(kidId));
    const items = planRound({
      levels: newest.kid.levels,
      seen: docs.map((doc) => doc.data()),
      now,
      random: app.random,
    });
    if (items.length === 0) return only(new Refusal(409, "no_questions"));
    const ref = home.rounds.doc();
    const round = served(ref.id, {
      kidId,
      status: "open",
      items: items.map((item) => {
        const { skill, answer } = questionById(item.questionId)!;
        return { ...item, skill, answer };
      }),
      playing: items.map((_, place) => place),
      go: 0,
      turn: 0,
      lessons: 0,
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
    });
    tx.set(ref, round);
    tx.update(newest.kidRef, { roundId: ref.id });
    return only(viewOf(ref.id, round));
  });
  forget(app, orphan);
  // Thrown only now, or a round that had to be put right wouldn't be saved.
  if (outcome instanceof Refusal) throw outcome;
  return outcome;
}
