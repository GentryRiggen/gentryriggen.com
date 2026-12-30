import type { RoundView } from "@/lib/quiz/api";
import { bestOf } from "./best";
import { RETRY_WAIT_MS } from "./budget";
import { forget } from "./clips";
import type { App, Family, Hold } from "./db";
import { decide, NOBODY, type Decision } from "./decide";
import { Refusal } from "./http";
import { played, viewOf } from "./play";
import { putTo } from "./record";
import { reserve, type Sent, type Turn } from "./reserve";

const LOOK_AGAIN_MS = 250;

/** Writes the answer down and moves the round on, if the turn is still ours. */
function finish(
  app: App,
  home: Family,
  sent: Sent,
  { was, hold }: Turn,
  decision: Decision
): Promise<RoundView | null> {
  const roundRef = home.rounds.doc(sent.roundId);
  return app.db.runTransaction(async (tx) => {
    const now = app.now();
    const round = (await tx.get(roundRef)).data();
    if (!round || round.isDeleting) return null;
    const kid = (await tx.get(home.kids.doc(round.kidId))).data();
    if (!kid || kid.isDeleting) return null;
    // A new attempt has a name of its own, and so holds a turn of its own.
    if (round.pending?.attempt !== hold.attempt) return null;
    const { given, wording } = sent;
    const { verdict, concern } = decision;
    const isTyped = given.by === "typed";
    const how = {
      verdict: decision.isUnheard ? ("unheard" as const) : verdict,
      wording,
      isTyped,
    };
    const next = played(sent.roundId, round, was, how, now);
    const isNewlyListen = next.item.listen && !was.item.listen;
    tx.set(roundRef, {
      ...next.round,
      concerns: concern ? [...round.concerns, sent.answerId] : round.concerns,
      concernsAt: {
        ...round.concernsAt,
        ...(concern && { [sent.answerId]: was.question.id }),
      },
      best: bestOf(round.best ?? null, sent, was, decision, now),
      // Not there: it began before anybody kept the time.
      ...(round.firstAt !== undefined && {
        firstAt: round.firstAt ?? now,
        lastAt: now,
      }),
      listens:
        isNewlyListen && !concern
          ? [
              ...round.listens,
              { answerId: sent.answerId, questionId: was.question.id },
            ]
          : round.listens,
    });
    tx.set(home.answers.doc(sent.answerId), {
      roundId: sent.roundId,
      kidId: round.kidId,
      status: "done",
      attempt: hold.attempt,
      ...putTo(round, was, sent, now),
      words: decision.words,
      tapped: decision.tapped,
      verdict,
      decidedBy: decision.decidedBy,
      reason: decision.reason,
      tellGrownUp: decision.tellGrownUp,
      concern,
      isFlagged: concern !== null || isNewlyListen,
      reading: decision.reading,
      hearMs: decision.hearMs,
      clipPath: decision.isClipKept ? hold.clipPath : null,
    });
    return viewOf(sent.roundId, next.round);
  });
}

/** Lets the same answer be sent again at once after something broke. */
async function letGo(app: App, home: Family, roundId: string, hold: Hold) {
  const ref = home.rounds.doc(roundId);
  await app.db.runTransaction(async (tx) => {
    const round = (await tx.get(ref)).data();
    if (round?.pending?.attempt !== hold.attempt) return;
    tx.update(ref, { pending: { ...round.pending, until: 0 } });
  });
}

/** Whether this attempt was written down, though nobody told us so. */
async function isWritten(home: Family, sent: Sent, hold: Hold) {
  const answer = (await home.answers.doc(sent.answerId).get()).data();
  return answer?.status === "done" && answer.attempt === hold.attempt;
}

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** One answer, counted once however often it is sent. */
export async function answer(
  app: App,
  home: Family,
  sent: Sent
): Promise<RoundView> {
  const giveUpAt = Date.now() + RETRY_WAIT_MS;
  let reserved = await reserve(app, home, sent);
  while (reserved.is === "wait") {
    if (Date.now() > giveUpAt) throw new Refusal(503, "busy");
    await pause(LOOK_AGAIN_MS);
    reserved = await reserve(app, home, sent);
  }
  forget(app, reserved.orphan);
  if (reserved.is === "refused") throw reserved.refusal;
  if (reserved.is === "answered") return reserved.view;

  const { turn } = reserved;
  const { hold } = turn;
  try {
    const decision = turn.isSpent
      ? NOBODY
      : await decide(app, home, sent, turn.was, hold.clipPath);
    const view = await finish(app, home, sent, turn, decision);
    if (view) return view;
  } catch (error) {
    // If this can't be told either, the recording stays: the next attempt
    // removes it, or the bucket does in the end.
    const isDone = await isWritten(home, sent, hold).catch(() => null);
    if (isDone === false) forget(app, hold.clipPath);
    if (!isDone) {
      await letGo(app, home, sent.roundId, hold).catch(() => undefined);
      throw error;
    }
  }

  // Too late: the round is gone, or another attempt has the turn. Or this one
  // was written down, and only the database's word of it got lost.
  const isDone = await isWritten(home, sent, hold);
  if (!isDone) forget(app, hold.clipPath);
  const round = (await home.rounds.doc(sent.roundId).get()).data();
  if (!round || round.isDeleting) throw new Refusal(404, "no_round");
  const view = viewOf(sent.roundId, round);
  if (isDone) return view;
  throw new Refusal(409, "turn_taken", { round: view });
}
