import type {
  AnswerRecord,
  BestAnswer,
  ParentRound,
  RoundFilter,
  RoundSummary,
} from "@/lib/quiz/api";
import { pageOf } from "@/lib/quiz/curriculum";
import { CLIP_DAYS } from "./clips";
import type { AnswerDoc, App, Family, RoundDoc, StoredItem } from "./db";
import { Refusal } from "./http";
import { OFFER_STAGE } from "./play";
import { leftBehind } from "./questions";
import { lostOne } from "./record";
import { resultOf } from "./review";

const CLIP_LIVES_MS = CLIP_DAYS * 24 * 60 * 60 * 1000;
const PAST_ROUNDS = 100;

type Done = Extract<AnswerDoc, { status: "done" }>;

/** Questions with nothing left to decide, but an answer to listen to. */
function toListen(round: RoundDoc): string[] {
  const { listens, seenFlags, changed, items } = round;
  const waiting = listens.filter(({ answerId, questionId }) => {
    const item = items.find((one) => one.questionId === questionId);
    return (
      !seenFlags.includes(answerId) &&
      !changed[questionId] &&
      item !== undefined &&
      resultOf(item) !== "needs_parent"
    );
  });
  return Array.from(new Set(waiting.map(({ questionId }) => questionId)));
}

/** Every question the grown-up has something to do about, once each. */
function toCheck(round: RoundDoc): number | null {
  const { concerns, concernsAt = {}, seenFlags, items, changed } = round;
  const worries = concerns
    .filter((id) => !seenFlags.includes(id))
    .map((id): string | undefined => concernsAt[id]);
  // From before it was kept which question it was.
  if (worries.includes(undefined)) return null;
  const undecided = items
    .filter(
      (item) => !changed[item.questionId] && resultOf(item) === "needs_parent"
    )
    .map(({ questionId }) => questionId);
  return new Set([...worries, ...undecided, ...toListen(round)]).size;
}

/** null when there is none, or nothing left of it to hear. */
function bestAnswer({ best, items }: RoundDoc, now: number): BestAnswer | null {
  const item = items.find(({ questionId }) => questionId === best?.questionId);
  const about = item && leftBehind(item)?.about;
  if (!best || !about || now - best.at > CLIP_LIVES_MS) return null;
  return { answerId: best.answerId, about };
}

/** What it is about and the answer to that, without the drawing. */
function aboutOf(item: StoredItem) {
  const found = leftBehind(item);
  return found && { about: found.about, page: found.page };
}

function tookMs({ firstAt, lastAt }: RoundDoc): number | null {
  const ms = firstAt && lastAt ? lastAt - firstAt : 0;
  return ms > 0 ? ms : null;
}

function checkOf({ finale }: RoundDoc): Pick<RoundSummary, "check"> {
  if (!finale?.result) return {};
  const { questionId, result } = finale;
  const page = pageOf(questionId);
  if (!page) return {};
  return { check: { questionId, about: page.about, result } };
}

function summary(id: string, round: RoundDoc, now: number): RoundSummary {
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
    toListen: toListen(round).length,
    turn: round.turn,
    toCheck: toCheck(round),
    best: bestAnswer(round, now),
    tookMs: tookMs(round),
    cheer: round.cheer ?? null,
    ...checkOf(round),
    items: round.items.map((item) => ({
      questionId: item.questionId,
      skill: item.skill,
      answer: item.answer,
      result: resultOf(item),
      changedTo: changed[item.questionId] ?? null,
      listen: item.listen,
      isRedo: item.isRedo,
      isGone: item.isGone === true,
      ...(item.isTricky && { isTricky: true }),
      isCutOff: item.isCutOff === true,
      earlier: item.earlier ?? [],
      ...(item.own && { set: item.own.set }),
      ...aboutOf(item),
    })),
  };
}

/** Newest first. The approved ones are a long list, so only the last hundred. */
export async function listRounds(
  app: App,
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
        ? // None is approved before all are looked at, and only a few of a
          // child's rounds may wait, so these are few.
          home.rounds.where("status", "in", ["open", "waiting", "redo"])
        : home.rounds.where("status", "==", status);
  const { docs } = await query.get();
  return docs
    .map((doc) => summary(doc.id, doc.data(), app.now()))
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
    ...summary(round.id, data, app.now()),
    turn: data.turn,
    seenFlags: data.seenFlags,
    answers: answers.docs
      .flatMap((doc) => {
        const answer = doc.data();
        // Yes or no to a harder one is no answer of theirs to look at.
        if (answer.stage === OFFER_STAGE) return [];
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
