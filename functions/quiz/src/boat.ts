import { z } from "zod";
import {
  grownBoat,
  kidBoat,
  type BoatInput,
  type Checked,
  type Went,
} from "@/lib/quiz/boat/rooms";
import type { GrownBoat, KidBoat } from "@/lib/quiz/boat/view";
import { pageOf } from "@/lib/quiz/curriculum";
import { STEPS } from "@/lib/quiz/curriculum/steps";
import { countIn } from "@/lib/quiz/levels/questions";
import { napOf, newsOf, SKILL_IDS } from "@/lib/quiz/levels/rules";
import type { Result } from "@/lib/quiz/round/machine";
import { hasFresh } from "@/lib/quiz/round/plan";
import { dayIn } from "./days";
import type { App, Family, PastDoc, RoundDoc } from "./db";
import { Refusal } from "./http";
import { OFFER_STAGE } from "./play";
import { hasAny, stateOf } from "./levels";
import { resultOf } from "./review";
import { seenBefore } from "./rounds";
import { gotAway } from "./tricky";

// What is known of a child's past, for the boat. All of it is read from the
// rounds there are, so older ones count as well. Nothing here changes a round.

/** What is read of a round: not its questions, which are most of it. */
const OF_ROUND = [
  "status",
  "items",
  "go",
  "changed",
  "finale",
  "createdAt",
  "sentAt",
  "isDeleting",
] as const;
type Read = Pick<RoundDoc, (typeof OF_ROUND)[number]>;

const isZone = (name: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: name });
    return true;
  } catch {
    return false;
  }
};

export const boatQuery = z.object({
  /** Where they are, as a day is only a day somewhere. */
  zone: z.string().max(60).refine(isZone).nullable().catch(null).default(null),
});

/** When each question was last answered, each time it was played. */
type Answered = Map<string, Map<number, number>>;
const FINALE = "finale";

interface AnswerRead {
  roundId: string;
  questionId: string;
  stage: string;
  go?: number;
  at: number;
}

const OF_ANSWER = ["roundId", "questionId", "stage", "go", "at"] as const;
/** The most Firestore looks for in one query. */
const AT_ONCE = 30;

async function answersOf(home: Family, roundIds: string[]) {
  const byRound = new Map<string, Answered>();
  const chunks = Array.from(
    { length: Math.ceil(roundIds.length / AT_ONCE) },
    (_, i) => roundIds.slice(i * AT_ONCE, (i + 1) * AT_ONCE)
  );
  const pages = await Promise.all(
    chunks.map((ids) =>
      home.answers
        .where("roundId", "in", ids)
        .select(...OF_ANSWER)
        .get()
    )
  );
  for (const doc of pages.flatMap(({ docs }) => docs)) {
    const { roundId, questionId, stage, go = 0, at } = doc.data() as AnswerRead;
    // That was only whether they wanted it.
    if (stage === OFFER_STAGE) continue;
    const key = stage.startsWith("teach-") ? FINALE : questionId;
    const answered: Answered = byRound.get(roundId) ?? new Map();
    const gos = answered.get(key) ?? new Map<number, number>();
    gos.set(go, Math.max(gos.get(go) ?? 0, at));
    answered.set(key, gos);
    byRound.set(roundId, answered);
  }
  return byRound;
}

/**
 * What one round has to say. `answered`: from its answers. null: all of it was
 * on the day it was sent.
 */
function pastOf(round: Read, answered: Answered | null): PastDoc {
  const sentAt = round.sentAt ?? round.createdAt;
  const went: Went[] = [];
  const items = round.status === "approved" ? round.items : [];
  for (const item of items) {
    // One of a grown-up's set. It is no skill's, so it inks in no room.
    if (item.own) continue;
    const { questionId, earlier = [] } = item;
    const decided: Result | undefined = round.changed[questionId];
    const result = (decided as Result | undefined) ?? resultOf(item);
    const isDecided = result !== null && result !== "needs_parent";
    // One time after the other, the last of them being how it stands now.
    const times = Array.from(answered?.get(questionId) ?? [])
      .sort(([a], [b]) => a - b)
      .map(([, at]) => at);
    const all = earlier.length + (isDecided ? 1 : 0);
    // If they don't match up, nobody can tell which day was which.
    const isKnown = times.length === all;
    const at = (place: number) =>
      answered === null ? sentAt : isKnown ? times[place] : null;
    earlier.forEach((one, place) => {
      if (item.isTricky) return;
      // Sent back, so nobody took it for right. That it stumped them is so.
      if ((one.changedTo ?? one.result) !== "not_yet") return;
      went.push({ questionId, result: "not_yet", at: at(place), sentAt });
    });
    if (isDecided) {
      // A harder one is only ever something they got.
      if (gotAway(item, result)) continue;
      went.push({ questionId, result, at: at(all - 1), sentAt });
    }
  }
  const { finale } = round;
  const checked: Checked[] = finale?.result
    ? [
        {
          questionId: finale.questionId,
          isExplained: finale.result === "explained",
          at:
            answered === null ? sentAt : (answered.get(FINALE)?.get(0) ?? null),
        },
      ]
    : [];
  return { went, checked };
}

/** Before a round goes for good. Ink stays, so what it is made of has to. */
export async function keepPast(home: Family, roundId: string, round: RoundDoc) {
  const ref = home.past(round.kidId).doc(roundId);
  // Asked again after being cut short: by now its answers may be gone.
  if ((await ref.get()).exists) return;
  const answered = await answersOf(home, [roundId]);
  const past = pastOf(round, answered.get(roundId) ?? new Map());
  if (past.went.length + past.checked.length > 0) await ref.set(past);
}

async function readPast(
  app: App,
  home: Family,
  kidId: string,
  zone: string | null
): Promise<{ hasZone: boolean; input: BoatInput }> {
  const [kidDoc, familyDoc, roundDocs, seenDocs, pastDocs] = await Promise.all([
    home.kids.doc(kidId).get(),
    home.doc.get(),
    home.rounds
      .where("kidId", "==", kidId)
      .select(...OF_ROUND)
      .get(),
    home.seen(kidId).get(),
    home.past(kidId).get(),
  ]);
  const kid = kidDoc.data();
  if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
  const kept = familyDoc.data()?.zone;
  const dayOf = dayIn(kept ?? zone ?? "UTC");

  const rounds = roundDocs.docs
    .map((doc) => ({ id: doc.id, round: doc.data() as Read }))
    .filter(({ round }) => !round.isDeleting);
  // Played on one day and never sent back: then that was the day.
  const isPlain = ({ go, createdAt, sentAt }: Read) =>
    go === 0 && sentAt !== null && dayOf(createdAt) === dayOf(sentAt);
  const unclear = rounds.filter(
    ({ round }) =>
      !isPlain(round) && (round.status === "approved" || round.finale?.result)
  );
  const answers = await answersOf(
    home,
    unclear.map(({ id }) => id)
  );
  const pasts = [
    ...pastDocs.docs.map((doc) => doc.data()),
    ...rounds.map(({ id, round }) =>
      pastOf(round, isPlain(round) ? null : (answers.get(id) ?? new Map()))
    ),
  ];
  const went = pasts.flatMap((past) => past.went);

  // From rounds deleted before anything of them was kept: how each question
  // went last, and never on which day.
  const lastSent = new Map<string, number>();
  for (const { questionId, sentAt } of went) {
    const last = lastSent.get(questionId) ?? 0;
    lastSent.set(questionId, Math.max(last, sentAt));
  }
  const seen = seenDocs.docs.map((doc) => doc.data());
  for (const { questionId, result, at } of seen) {
    if (result === "needs_parent") continue;
    if (at > (lastSent.get(questionId) ?? 0)) {
      went.push({ questionId, result, at: null, sentAt: at });
    }
  }

  const unapproved = rounds.filter(({ round }) => round.status !== "approved");
  const waiting = unapproved.flatMap(({ round }) => round.items);
  const isWaiting = new Set(waiting.map(({ questionId }) => questionId));
  const now = app.now();
  const state = stateOf(kid);
  const before = [
    ...seen,
    ...unapproved.flatMap(({ round }) => seenBefore(round, now)),
  ];
  const lastBegun = Math.max(0, ...rounds.map(({ round }) => round.createdAt));
  return {
    hasZone: kept !== undefined,
    input: {
      went,
      checked: pasts.flatMap((past) => past.checked),
      asked: waiting
        .filter((item) => resultOf(item) !== null && !item.isTricky)
        .map(({ questionId }) => questionId),
      mayShow: new Set(
        seen
          .filter(
            ({ questionId, result, dueAt }) =>
              result === "knew" && dueAt > now && !isWaiting.has(questionId)
          )
          .map(({ questionId }) => questionId)
      ),
      levels: kid.levels,
      focus: state.focus,
      naps: Object.fromEntries(
        SKILL_IDS.flatMap((id) => {
          const nap = napOf(state, id, now, countIn);
          return nap ? [[id, nap]] : [];
        })
      ),
      wanted: kid.askNext ?? null,
      steps: STEPS,
      approvedLast: rounds.reduce<number | null>(
        (last, { round: { status, sentAt } }) =>
          status === "approved" && sentAt !== null
            ? Math.max(last ?? 0, sentAt)
            : last,
        null
      ),
      up: newsOf(state, lastBegun),
      hasAny,
      hasFresh: (skill, level) => hasFresh(skill, level, before, now),
      dayOf,
      pageOf,
    },
  };
}

/** For the child's iPad: their own boat, and nothing about how it is made. */
export async function readBoat(
  app: App,
  home: Family,
  kidId: string,
  zone: string | null
): Promise<KidBoat> {
  const { hasZone, input } = await readPast(app, home, kidId, zone);
  // The first iPad says where home is, for good. Were it asked every time, two
  // days could become one on a journey, and ink would come off.
  if (!hasZone && zone) await home.doc.set({ zone }, { merge: true });
  return kidBoat(input);
}

export async function readGrownBoat(
  app: App,
  home: Family,
  kidId: string,
  zone: string | null
): Promise<GrownBoat> {
  return grownBoat((await readPast(app, home, kidId, zone)).input);
}
