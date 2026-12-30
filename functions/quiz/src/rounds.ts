import type { CurrentRound, RoundView } from "@/lib/quiz/api";
import type { ParentSet } from "@/lib/quiz/sets";
import type { Result } from "@/lib/quiz/round/machine";
import {
  hasFresh,
  nextSeen,
  planRound,
  type Seen,
} from "@/lib/quiz/round/plan";
import { pickTricky } from "@/lib/quiz/round/tricky";
import type { SkillId } from "@/lib/quiz/types";
import type { LastTime } from "@/lib/quiz/comeback";
import { planSet } from "@/lib/quiz/round/planSet";
import { forget } from "./clips";
import type { App, Family, FamilyDoc, Hold, RoundDoc } from "./db";
import { Refusal } from "./http";
import { changeSkill, planFor } from "./levels";
import { ownQuestions, readSet, setFor, setsFor } from "./sets";
import { repaired, served, setOf, viewOf } from "./play";
import { storedItem } from "./questions";
import { resultOf } from "./review";
import { gotAway } from "./tricky";

/** For the whole family, so a stuck iPad can't run up a bill. */
export const ANSWERS_A_DAY = 300;

/**
 * Rounds of one child's that may wait for the grown-up. Playing on never waits
 * for them, but nobody goes through ten rounds in one evening.
 */
export const MOST_WAITING = 3;

export const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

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

const isPlaying = (round: Pick<RoundDoc, "status"> | null | undefined) =>
  round?.status === "open" || round?.status === "redo";

/**
 * The round a child is on, put right if its questions have changed: the one
 * they are in the middle of, else one that was sent back, else the newest.
 */
async function newestRound(app: App, home: Family, tx: Tx, kidId: string) {
  const kidRef = home.kids.doc(kidId);
  const kid = (await tx.get(kidRef)).data();
  if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
  let ref = kid.roundId ? home.rounds.doc(kid.roundId) : null;
  let stored = ref && (await tx.get(ref)).data();
  if (ref && !isPlaying(stored)) {
    const back = await tx.get(
      home.rounds.where("kidId", "==", kidId).where("status", "==", "redo")
    );
    const again = back.docs.find((doc) => !doc.data().isDeleting);
    if (again) [ref, stored] = [again.ref, again.data()];
  }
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
): Promise<CurrentRound> {
  const { view, cheer, orphan, playing } = await app.db.runTransaction(
    async (tx) => {
      const newest = await newestRound(app, home, tx, kidId);
      const { cheer } = newest.kid;
      // Not one to begin while they are in the middle of it.
      const playing = isPlaying(newest.round) && setOf(newest.round!);
      if (!newest.round) return { view: null, cheer, orphan: null, playing };
      return { view: newest.view, cheer, orphan: newest.save(), playing };
    }
  );
  forget(app, orphan);
  const sets = await setsFor(app, home, kidId, () =>
    seenWaiting(app, home, kidId)
  );
  return {
    round: view,
    ...(cheer && { cheer: { text: cheer.text } }),
    sets: sets.filter(({ id }) => id !== playing),
  };
}

/** A set as a grown-up sees it, with how much each child still has to do. */
export async function readSetWithLeft(
  app: App,
  home: Family,
  id: string
): Promise<ParentSet> {
  const set = await readSet(app, home, id);
  if (set.status !== "given") return set;
  const left = await Promise.all(
    set.kidIds.map(async (kidId) => {
      const theirs = await setsFor(app, home, kidId, () =>
        seenWaiting(app, home, kidId)
      );
      return theirs
        .filter((one) => one.id === id)
        .map((one): [string, number] => [kidId, one.left]);
    })
  );
  return { ...set, left: Object.fromEntries(left.flat()) };
}

const seenWaiting = async (app: App, home: Family, kidId: string) =>
  seenInAll((await waitingRounds(home, kidId).get()).docs, app.now());

const waitingRounds = (home: Family, kidId: string) =>
  home.rounds.where("kidId", "==", kidId).where("status", "==", "waiting");

const seenInAll = (
  docs: readonly { data: () => RoundDoc }[],
  now: number
): Seen[] =>
  docs
    .map((doc) => doc.data())
    .filter((round) => !round.isDeleting)
    .flatMap((round) => seenIn(round, now));

/** How a question went the last time it was asked, if that is settled. */
function lastTime(id: string, seen: readonly Seen[]): LastTime | null {
  const [newest] = seen
    .filter(({ questionId }) => questionId === id)
    .sort((a, b) => b.at - a.at);
  return newest && newest.result !== "needs_parent"
    ? { result: newest.result, at: newest.at }
    : null;
}

/** What rounds nobody has gone through yet say about their questions. */
function seenIn(
  round: Pick<RoundDoc, "items" | "changed" | "sentAt">,
  now: number,
  /** What was known of them before that round. */
  kept: readonly Seen[] = []
): Seen[] {
  return round.items.flatMap((item) => {
    const { questionId, wording } = item;
    const decided: Result | undefined = round.changed[questionId];
    const result = (decided as Result | undefined) ?? resultOf(item);
    if (!result || gotAway(item, result)) return [];
    const at = round.sentAt ?? now;
    if (result === "needs_parent") {
      // Until somebody listens to it, asking the same again helps nobody.
      return [{ questionId, result, wording, at, dueAt: Infinity }];
    }
    const before = kept.find((one) => one.questionId === questionId);
    return [nextSeen(questionId, result, wording, at, before)];
  });
}

/**
 * The same, for what may come in the round after all of those: one they are
 * playing brings its questions first.
 */
export const seenBefore = (
  round: Pick<RoundDoc, "status" | "items" | "changed" | "sentAt">,
  now: number
): Seen[] =>
  isPlaying(round)
    ? round.items.map(({ questionId, wording }) => ({
        questionId,
        result: "needs_parent",
        wording,
        at: now,
        dueAt: Infinity,
      }))
    : seenIn(round, now);

/** One about this in the next round. Another one takes its place. */
export const askNext = (
  app: App,
  home: Family,
  kidId: string,
  skill: SkillId
) =>
  changeSkill(app, home, kidId, skill, async (kid, tx) => {
    const now = app.now();
    const { docs } = await tx.get(home.seen(kidId));
    const { docs: rounds } = await tx.get(
      home.rounds
        .where("kidId", "==", kidId)
        .where("status", "in", ["open", "redo", "waiting"])
    );
    const seen = [
      ...docs.map((doc) => doc.data()),
      ...rounds
        .map((doc) => doc.data())
        .filter((round) => !round.isDeleting)
        .flatMap((round) => seenBefore(round, now)),
    ];
    // Better said now than promised and not kept.
    if (!hasFresh(skill, kid.levels[skill]!, seen, now)) {
      throw new Refusal(409, "no_questions");
    }
    return { askNext: skill };
  });

/**
 * The round being played, or a new one, unless too many are waiting. `setId`:
 * of that set's questions, as they are now, and no others.
 */
export async function startRound(
  app: App,
  home: Family,
  kidId: string,
  setId?: string
): Promise<RoundView> {
  const { outcome, orphan } = await app.db.runTransaction(async (tx) => {
    const only = (outcome: RoundView | Refusal) => ({ outcome, orphan: null });
    const newest = await newestRound(app, home, tx, kidId);
    if (newest.round && isPlaying(newest.round)) {
      return { outcome: newest.view, orphan: newest.save() };
    }
    const now = app.now();
    const { docs: sent } = await tx.get(waitingRounds(home, kidId));
    const waiting = sent
      .map((doc) => doc.data())
      .filter((round) => !round.isDeleting);
    // The last question of it may only just have gone, and ended it.
    const isJustSent =
      newest.round?.status === "waiting" &&
      !sent.some((doc) => doc.id === newest.view?.id);
    if (newest.round && (isJustSent || waiting.length >= MOST_WAITING)) {
      const refusal = new Refusal(409, "waiting", { round: newest.view });
      return { outcome: refusal, orphan: newest.save() };
    }
    const today = answersToday((await tx.get(home.doc)).data(), now);
    if (today.answers >= ANSWERS_A_DAY) {
      return only(new Refusal(409, "enough_for_today"));
    }
    const set = setId
      ? setFor((await tx.get(home.sets.doc(setId))).data(), kidId)
      : null;
    if (setId && !set) {
      return only(new Refusal(409, "no_questions"));
    }
    const own = set ? ownQuestions(setId!, set) : null;
    const { docs } = await tx.get(home.seen(kidId));
    const kept = docs.map((doc) => doc.data());
    const seen = [
      ...kept,
      ...waiting.flatMap((round) => seenIn(round, now, kept)),
    ];
    const items = own
      ? planSet(Array.from(own.keys()), seen, now)
      : planRound({
          ...planFor(newest.kid, now),
          seen,
          now,
          random: app.random,
        });
    if (items.length === 0) return only(new Refusal(409, "no_questions"));
    const { at: lastTricky = 0, missed = [] } = newest.kid.tricky ?? {};
    const missedSince = waiting.flatMap(({ items, changed }) =>
      items
        .filter((item) =>
          gotAway(item, changed[item.questionId] ?? resultOf(item))
        )
        .map(({ questionId }) => questionId)
    );
    const tricky = !own
      ? pickTricky({
          levels: newest.kid.levels,
          seen,
          planned: items.map(({ questionId }) => questionId),
          past: { at: lastTricky, missed: [...missed, ...missedSince] },
          now,
          random: app.random,
        })
      : null;
    const ref = home.rounds.doc();
    const round = served(ref.id, {
      kidId,
      status: "open",
      items: items.map((item) => {
        const last = lastTime(item.questionId, seen);
        return {
          ...storedItem(item, own?.get(item.questionId)),
          ...(last && { last }),
        };
      }),
      playing: items.map((_, place) => place),
      go: 0,
      ...(tricky && { tricky: { questionId: tricky, at: "kept" as const } }),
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
      firstAt: null,
      createdAt: now,
      sentAt: null,
      approvedAt: null,
    });
    tx.set(ref, round);
    tx.update(newest.kidRef, {
      roundId: ref.id,
      cheer: null,
      // Asked for, and there it is. In a set there was no place for it.
      ...(!own && { askNext: null }),
      ...(tricky && {
        tricky: { at: now, missed },
      }),
    });
    return only(viewOf(ref.id, round));
  });
  forget(app, orphan);
  // Thrown only now, or a round that had to be put right wouldn't be saved.
  if (outcome instanceof Refusal) throw outcome;
  return outcome;
}
