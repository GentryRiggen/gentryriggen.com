import { randomUUID } from "node:crypto";
import type { AnsweredBy, RoundView } from "@/lib/quiz/api";
import { HOLD_MS } from "./budget";
import type { App, Family, Hold } from "./db";
import { Refusal } from "./http";
import {
  canType,
  current,
  endedEarly,
  repaired,
  viewOf,
  type Current,
} from "./play";
import { putTo } from "./record";
import { ANSWERS_A_DAY, answersToday, dropHold } from "./rounds";

/** Times one answer is worked on. Each may be paid for, and counts as one. */
export const TRIES = 3;

export type Given =
  | { by: "said"; wav: Buffer; clipMs: number }
  | { by: "typed"; words: string }
  | { by: "tapped"; choiceId: string }
  | { by: "dont_know" }
  | { by: "no_mic" };

export interface Sent {
  roundId: string;
  /** Made by the iPad, and the same when it sends an answer again. */
  answerId: string;
  turn: number;
  /** Which way of asking they heard last: 0 `say`, 1 `otherWay`. */
  wording: 0 | 1;
  thinkMs: number | null;
  given: Given;
}

export interface Turn {
  was: Current;
  hold: Hold;
  /** It was tried often enough: write down that it failed, and go on. */
  isSpent: boolean;
}

type Reserved = (
  | { is: "ours"; turn: Turn }
  | { is: "answered"; view: RoundView }
  /** Another attempt at this same answer is at work. */
  | { is: "wait" }
  | { is: "refused"; refusal: Refusal }
) & {
  /** A recording that nothing points at any more. */
  orphan?: string | null;
};

const FITS: Record<AnsweredBy, (now: Current) => boolean> = {
  said: ({ ask }) => ask.expected.kind !== "tap",
  no_mic: ({ ask }) => ask.expected.kind !== "tap",
  typed: ({ ask }) => canType(ask),
  tapped: ({ ask }) => ask.expected.kind === "tap",
  dont_know: () => true,
};

/** Whether what is asked can be answered like that. */
export const isFitting = (given: Given, was: Current) =>
  FITS[given.by](was) &&
  (given.by !== "tapped" ||
    was.ask.choices?.some(({ id }) => id === given.choiceId) === true);

/** Takes the turn for this answer, before anything slow or paid for starts. */
export function reserve(app: App, home: Family, sent: Sent): Promise<Reserved> {
  const { given, roundId, answerId } = sent;
  const roundRef = home.rounds.doc(roundId);
  const answerRef = home.answers.doc(answerId);
  return app.db.runTransaction(async (tx): Promise<Reserved> => {
    const refused = (
      status: number,
      code: Refusal["code"],
      round?: RoundView
    ): Reserved => ({
      is: "refused",
      refusal: new Refusal(status, code, round && { round }),
      orphan,
    });
    let orphan: string | null = null;
    const now = app.now();
    const stored = (await tx.get(roundRef)).data();
    if (!stored || stored.isDeleting) return refused(404, "no_round");
    const kid = (await tx.get(home.kids.doc(stored.kidId))).data();
    if (!kid || kid.isDeleting) return refused(404, "no_kid");
    const before = (await tx.get(answerRef)).data();
    const family = (await tx.get(home.doc)).data();

    const round = repaired(roundId, stored, now);
    const catchUp = () => {
      if (round !== stored) {
        tx.set(roundRef, round);
        // The answer itself stays, for the parent to see that it was lost.
        orphan = stored.pending?.clipPath ?? null;
      }
      return viewOf(roundId, round);
    };
    if (before && (before.roundId !== roundId || before.turn !== sent.turn)) {
      return refused(409, "turn_taken", catchUp());
    }
    if (before?.status === "done") return { is: "answered", view: catchUp() };

    const was = current(roundId, round);
    const held = round.pending;
    const isHeld = held !== null && held.until > now;
    if (
      !was ||
      (round.status !== "open" && round.status !== "redo") ||
      round.turn !== sent.turn ||
      (isHeld && held.answerId !== answerId)
    ) {
      return refused(409, "turn_taken", catchUp());
    }
    if (isHeld) return { is: "wait" };

    if (!isFitting(given, was)) {
      return refused(400, "wrong_kind", catchUp());
    }

    const today = answersToday(family, now);
    if (!before && today.answers >= ANSWERS_A_DAY) {
      const ended = endedEarly(round, now);
      tx.set(roundRef, ended);
      orphan = held?.clipPath ?? null;
      return { is: "answered", view: viewOf(roundId, ended), orphan };
    }

    const attempt = randomUUID();
    const tries = (before?.tries ?? 0) + 1;
    const folder = `${home.id}/${stored.kidId}/${roundId}`;
    const hold: Hold = {
      answerId,
      attempt,
      until: now + HOLD_MS,
      clipPath:
        given.by === "said" ? `${folder}/${answerId}-${attempt}.wav` : null,
    };
    // An attempt that never came back: this one takes its place.
    orphan = dropHold(tx, home, held);
    tx.set(roundRef, { ...round, pending: hold });
    tx.set(answerRef, {
      roundId,
      kidId: stored.kidId,
      status: "pending",
      tries,
      ...putTo(round, was, sent, now),
    });
    if (!before) {
      const count = { day: today.day, answers: today.answers + 1 };
      tx.set(home.doc, count, { merge: true });
    }
    return {
      is: "ours",
      turn: { was, hold, isSpent: tries > TRIES },
      orphan,
    };
  });
}
