import type {
  AnswerRecord,
  ParentRound,
  RoundFilter,
  RoundSummary,
} from "@/lib/quiz/api";
import { CLIP_DAYS } from "./clips";
import type { AnswerDoc, App, Family, RoundDoc } from "./db";
import { Refusal } from "./http";
import { lostOne } from "./record";
import { resultOf } from "./review";

const CLIP_LIVES_MS = CLIP_DAYS * 24 * 60 * 60 * 1000;
const PAST_ROUNDS = 100;

type Done = Extract<AnswerDoc, { status: "done" }>;

/** Questions with nothing left to decide, but an answer to listen to. */
function toListen({ listens, seenFlags, changed, items }: RoundDoc): number {
  const waiting = listens.filter(({ answerId, questionId }) => {
    const item = items.find((one) => one.questionId === questionId);
    return (
      !seenFlags.includes(answerId) &&
      !changed[questionId] &&
      item !== undefined &&
      resultOf(item) !== "needs_parent"
    );
  });
  return new Set(waiting.map(({ questionId }) => questionId)).size;
}

function summary(id: string, round: RoundDoc): RoundSummary {
  const { kidId, status, createdAt, sentAt, approvedAt, changed } = round;
  return {
    id,
    kidId,
    status,
    createdAt,
    sentAt,
    approvedAt,
    isDeleting: round.isDeleting === true,
    concerns: round.concerns.filter((one) => !round.seenFlags.includes(one))
      .length,
    toListen: toListen(round),
    items: round.items.map((item) => ({
      questionId: item.questionId,
      skill: item.skill,
      answer: item.answer,
      result: resultOf(item),
      changedTo: changed[item.questionId] ?? null,
      listen: item.listen,
      isRedo: item.isRedo,
      isGone: item.isGone === true,
      isCutOff: item.isCutOff === true,
      earlier: item.earlier ?? [],
    })),
  };
}

/** Newest first. The approved ones are a long list, so only the last hundred. */
export async function listRounds(
  home: Family,
  status: RoundFilter
): Promise<RoundSummary[]> {
  const query =
    status === "approved"
      ? // Only an approved round sorts above 0, so this needs no index of ours.
        home.rounds
          .where("approvedAt", ">", 0)
          .orderBy("approvedAt", "desc")
          .limit(PAST_ROUNDS)
      : status === "needs_look"
        ? // None is approved before all are looked at, and a child has only
          // one round that isn't approved, so these are few.
          home.rounds.where("status", "in", ["open", "waiting", "redo"])
        : home.rounds.where("status", "==", status);
  const { docs } = await query.get();
  return docs
    .map((doc) => summary(doc.id, doc.data()))
    .filter(
      ({ concerns, isDeleting }) =>
        status !== "needs_look" || (concerns > 0 && !isDeleting)
    )
    .sort((a, b) => b.createdAt - a.createdAt);
}

function record(app: App, id: string, answer: Done): AnswerRecord {
  const { clipPath, ...rest } = answer;
  const isOld = app.now() - answer.at > CLIP_LIVES_MS;
  const clip = !clipPath ? "none" : isOld ? "gone" : "here";
  const shown: Partial<Done> = rest;
  // These are only for finding it.
  delete shown.roundId;
  delete shown.kidId;
  delete shown.status;
  delete shown.attempt;
  return { ...rest, id, clip };
}

export async function readRound(
  app: App,
  home: Family,
  roundId: string
): Promise<ParentRound> {
  const round = await home.rounds.doc(roundId).get();
  const data = round.data();
  if (!data || data.isDeleting) throw new Refusal(404, "no_round");
  // After the round: a turn that is over by then has its answer in here.
  const answers = await home.answers.where("roundId", "==", roundId).get();
  return {
    ...summary(round.id, data),
    turn: data.turn,
    seenFlags: data.seenFlags,
    answers: answers.docs
      .flatMap((doc) => {
        const answer = doc.data();
        if (answer.status === "done") return [record(app, doc.id, answer)];
        // The round went on without it. This turn's may still be sent again.
        return answer.turn < data.turn
          ? [record(app, doc.id, lostOne(answer))]
          : [];
      })
      .sort((a, b) => a.turn - b.turn),
  };
}

export async function readClip(
  app: App,
  home: Family,
  answerId: string
): Promise<Buffer> {
  const answer = (await home.answers.doc(answerId).get()).data();
  if (answer?.status !== "done" || !answer.clipPath) {
    throw new Refusal(404, "not_found");
  }
  // Ours to refuse: the bucket only deletes when it gets round to it.
  if (record(app, answerId, answer).clip === "gone") {
    throw new Refusal(410, "gone");
  }
  const wav = await app.clips.read(answer.clipPath);
  // Not its age, so "gone" would be the wrong reason.
  if (!wav) throw new Refusal(404, "not_found");
  return wav;
}
