import { FieldValue, type DocumentReference } from "firebase-admin/firestore";
import type { Levels, Level } from "@/lib/quiz/types";
import { codeJudge } from "@/lib/quiz/judge/codeJudge";
import { normalize } from "@/lib/quiz/judge/normalize";
import { canonical } from "@/lib/quiz/judge/numbers";
import {
  CHECKER_MODEL,
  ClaudeError,
  JUDGE_MODEL,
} from "@/lib/quiz/judge/openRouter";
import {
  DRAFTS_A_DAY,
  lineProblem,
  MAX_TITLE,
  type Declined,
  type DraftRequest,
  type ParentSet,
  type SetCard,
} from "@/lib/quiz/sets";
import { ANOTHER_LOOK_MS, ANOTHER_MS, DRAFT_MS, LOOK_OVER_MS } from "./budget";
import type { App, Family, FamilyDoc, SetDoc } from "./db";
import { noDraftFor } from "./failure";
import { Refusal } from "./http";
import { codeOf } from "./log";
import { allNames } from "./nameOut";
import { dayOf } from "./rounds";
import {
  anotherPrompt,
  blindPrompt,
  blindSchema,
  draftPrompt,
  draftSchema,
  samePrompt,
  sameSchema,
  type RawDraft,
} from "./setPrompts";
import { readDraft } from "./setRules";
import { forParent, makeRoom, noDraft, questionId, readSet } from "./sets";

// Claude writes a set and looks it over. Nothing of what was typed or written is
// ever logged, only how it went, and nothing of it reaches a child: that takes
// saveSet.

/** Looking over is asked for once a draft, or again when it failed. */
const CHECKS_A_DAY = 40;

/** Room for the questions and some thinking. It stops when it is done. */
const DRAFT_TOKENS = 12_000;
const ANOTHER_TOKENS = 4_000;
const LOOK_TOKENS = 5_000;

type Tx = FirebaseFirestore.Transaction;

/** Counts one more of today's, or refuses. */
function spend(
  tx: Tx,
  app: App,
  home: Family,
  now: FamilyDoc | undefined,
  what: "drafts" | "checks",
  most: number
) {
  const day = dayOf(app.now());
  const { drafts = 0, checks = 0 } = now?.claudeDay === day ? now : {};
  const count = { drafts, checks };
  if (count[what] >= most) throw new Refusal(409, "enough_for_today");
  count[what] += 1;
  tx.set(home.doc, { claudeDay: day, ...count }, { merge: true });
}

/** What is asked is one level, and a child has one for every skill. */
export function gradeFor(levels: Levels): number {
  const all = Object.values(levels)
    .filter((level): level is Level => level !== null)
    .sort((a, b) => a - b);
  const middle = all[Math.floor(all.length / 2)] ?? 3;
  return Math.ceil(middle / 2);
}

const PRIVATE: Declined = {
  declined:
    "That looks like it has a phone number or an email address in it. Things like that stay between you two: practice them together, out loud. Take it out and try again.",
};
const PHONES = [
  /(\(\d{3}\)\s?|\b\d{3}[-. ])\d{3}[-. ]\d{4}\b/,
  /\b\d{3}[- ]\d{4}\b/,
  // Unless it is a round number: four and a half billion years.
  /\b1?(?!\d+0000\b)\d{10}\b/,
  // From abroad, however it is spaced. "1+2" is a sum.
  /(^|[^\d\s])\s*\+\d([\s().-]*\d){7,}/,
];
const EMAIL = /\S@\S+\.\S/;
/** Found by code, so that it isn't even sent. */
const isPrivate = (topic: string) =>
  [...PHONES, EMAIL].some((one) => one.test(topic));

function keptHere(app: App): Declined {
  app.log("INFO", { event: "draft-private" });
  return PRIVATE;
}

const LONGEST_DECLINE = 400;
const NOT_THAT = "Dunno can’t make questions about that one.";

/** null: Claude had nothing against it. */
function declinedIn({ declined }: RawDraft): Declined | null {
  const text = declined.toWellFormed().trim();
  if (text === "") return null;
  const isPlain = lineProblem(text, LONGEST_DECLINE) === null;
  return { declined: isPlain ? text : NOT_THAT };
}

/**
 * There is no draft. The log says exactly which way it failed, and the page
 * hears what kind of thing that was, so it can say what helps.
 */
function failed(app: App, event: string, error: unknown, ms: number): Refusal {
  app.log("ERROR", { event, code: codeOf(error), ms });
  return noDraft(noDraftFor(error) ?? "broken");
}

const stopwatch = () => {
  const began = Date.now();
  return () => Date.now() - began;
};

/** What of it may be asked. Throws when there is nothing. */
function usable(
  app: App,
  raw: RawDraft,
  count: number,
  ms: number,
  asked?: readonly string[]
): SetCard[] {
  const dropped: string[] = [];
  const cards = readDraft(raw.questions, count, asked, (why) =>
    dropped.push(why)
  );
  app.log("INFO", {
    event: "draft-read",
    ms,
    asked: count,
    wrote: raw.questions.length,
    kept: cards.length,
    ...(dropped.length > 0 && { dropped: dropped.join(" ") }),
  });
  if (cards.length === 0) throw new ClaudeError("none_usable");
  return cards;
}

export async function draftSet(
  app: App,
  home: Family,
  { id, topic, kidId, count }: DraftRequest
): Promise<{ set: ParentSet } | Declined> {
  if (isPrivate(topic)) return keptHere(app);
  const ref = home.sets.doc(id);
  const grade = await app.db.runTransaction(async (tx) => {
    // Sent twice: the first one is at it, or done.
    const held = (await tx.get(ref)).data();
    if (held && !held.failed) return null;
    const kid = (await tx.get(home.kids.doc(kidId))).data();
    if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
    const family = (await tx.get(home.doc)).data();
    const clear = await makeRoom(tx, app, home);
    spend(tx, app, home, family, "drafts", DRAFTS_A_DAY);
    clear();
    tx.set(ref, {
      title: "",
      topic,
      kidIds: [kidId],
      status: "drafting",
      version: 0,
      createdAt: app.now(),
      questions: [],
      next: 1,
      isChecked: false,
    });
    return gradeFor(kid.levels);
  });
  if (grade === null) return { set: await readSet(app, home, id) };

  /** For a page that never got the reply, and looks for the set. */
  const putAway = (why: NonNullable<SetDoc["failed"]>) =>
    app.db.runTransaction(async (tx) => {
      const held = (await tx.get(ref)).data();
      if (held?.status !== "drafting") return;
      // What they typed is on their screen, and is of no more use here.
      tx.update(ref, { failed: why, topic: "" });
    });
  const took = stopwatch();
  try {
    const raw = await app.claude({
      model: JUDGE_MODEL,
      prompt: draftPrompt(topic, grade, count, await allNames(home)),
      schema: draftSchema,
      timeoutMs: DRAFT_MS,
      maxTokens: DRAFT_TOKENS,
    });
    const declined = declinedIn(raw);
    if (declined) {
      app.log("INFO", { event: "draft-declined", ms: took() });
      await putAway("refused");
      return declined;
    }
    const cards = usable(app, raw, count, took());
    const title = raw.title.toWellFormed().trim();
    const questions = cards.map((card, i) => ({
      ...card,
      id: questionId(id, i + 1),
    }));
    const set = await app.db.runTransaction(async (tx) => {
      const held = (await tx.get(ref)).data();
      // Its child was deleted meanwhile, and it went with them.
      if (held?.status !== "drafting") throw new Refusal(404, "no_kid");
      const draft = {
        ...held,
        title: lineProblem(title, MAX_TITLE) === null ? title : "New questions",
        status: "draft" as const,
        questions,
        next: questions.length + 1,
      };
      tx.set(ref, draft);
      return draft;
    });
    return { set: forParent(id, set) };
  } catch (error) {
    if (error instanceof Refusal) throw error;
    const refusal = failed(app, "draft-failed", error, took());
    await putAway(refusal.extra.reason ?? "broken").catch(() => undefined);
    throw refusal;
  }
}

/** The key in as few words as there are, for comparing. */
const keyOf = ({ expected }: SetCard) =>
  expected.kind === "number"
    ? String(expected.value)
    : expected.kind === "tap"
      ? expected.answer
      : expected.accept.slice(0, 3).join(", or ");

/** Whether code can tell that they gave our answer, and we gave it too. */
function isSurelySame(card: SetCard, theirs: string): boolean {
  const { expected, answer } = card;
  if (expected.kind === "tap") {
    const right = normalize(expected.answer);
    return normalize(theirs) === right && normalize(answer).includes(right);
  }
  if (expected.kind === "number") {
    return (
      codeJudge(card, theirs) === "right" &&
      canonical(answer).split(" ").includes(String(expected.value))
    );
  }
  return false;
}

const LONGEST_DOUBT = 240;
const quoted = (theirs: string) =>
  lineProblem(theirs, LONGEST_DOUBT) === null
    ? `Asked without seeing this answer, Claude said: “${theirs}”`
    : "Asked without seeing this answer, Claude gave another one.";

/**
 * Has Claude answer every question without the key, and then compare. What
 * comes back is, for each, why to look twice, or null.
 */
export async function lookOver(
  app: App,
  cards: readonly SetCard[],
  names: readonly string[],
  timeoutMs: number
): Promise<(string | null)[]> {
  const { answers } = await app.claude({
    model: CHECKER_MODEL,
    prompt: blindPrompt(cards, names),
    schema: blindSchema,
    timeoutMs,
    maxTokens: LOOK_TOKENS,
  });
  const theirs = cards.map((_, i) => {
    const one = answers.find(({ n }) => n === i + 1);
    const tidy = (text = "") => text.toWellFormed().trim();
    return { answer: tidy(one?.answer), doubt: tidy(one?.doubt) };
  });
  const open = cards.flatMap((card, i) =>
    theirs[i].answer !== "" &&
    theirs[i].doubt === "" &&
    !isSurelySame(card, theirs[i].answer)
      ? [i]
      : []
  );
  const same = new Set<number>();
  if (open.length > 0) {
    const reply = await app.claude({
      model: JUDGE_MODEL,
      prompt: samePrompt(
        open.map((i) => ({
          say: cards[i].say,
          ours: `${keyOf(cards[i])}. ${cards[i].answer}`,
          theirs: theirs[i].answer,
        })),
        names
      ),
      schema: sameSchema,
      timeoutMs,
      maxTokens: LOOK_TOKENS,
    });
    for (const { n, isSame } of reply.same) {
      const place: number | undefined = open[n - 1];
      if (isSame && place !== undefined) same.add(place);
    }
  }
  return cards.map((_, i) => {
    const { answer, doubt } = theirs[i];
    if (doubt !== "") {
      const isPlain = lineProblem(doubt, LONGEST_DOUBT) === null;
      return isPlain ? doubt : "Claude wasn’t sure about this one.";
    }
    if (answer === "") return "Claude couldn’t answer this one.";
    return open.includes(i) && !same.has(i) ? quoted(answer) : null;
  });
}

/** Past it, whoever was at it is gone. Two calls, and room to write it down. */
const CHECKING_MS = 2 * LOOK_OVER_MS + 10_000;

/**
 * The second look at a draft, once. One that is given is past that. Asked for
 * while another phone's is under way, it is "busy", and costs nothing.
 */
export async function checkSet(
  app: App,
  home: Family,
  id: string
): Promise<{ set: ParentSet }> {
  const ref = home.sets.doc(id);
  const first = await readSet(app, home, id);
  const isPast = (set: Pick<ParentSet, "isChecked" | "status">) =>
    set.isChecked || set.status === "given";
  if (isPast(first) || first.isDeleting) return { set: first };
  const until = app.now() + CHECKING_MS;
  const set = await app.db.runTransaction(async (tx) => {
    const now = (await tx.get(ref)).data();
    if (!now || now.isDeleting) throw new Refusal(404, "not_found");
    const set = forParent(id, now);
    if (isPast(set)) return set;
    if ((now.checkingUntil ?? 0) > app.now()) throw new Refusal(409, "busy");
    const family = (await tx.get(home.doc)).data();
    spend(tx, app, home, family, "checks", CHECKS_A_DAY);
    tx.update(ref, { checkingUntil: until });
    return set;
  });
  if (isPast(set)) return { set };
  let doubts: (string | null)[];
  const took = stopwatch();
  try {
    const names = await allNames(home);
    doubts = await lookOver(app, set.questions, names, LOOK_OVER_MS);
    app.log("INFO", {
      event: "check-read",
      ms: took(),
      asked: doubts.length,
      kept: doubts.filter((doubt) => doubt === null).length,
    });
  } catch (error) {
    await letGo(app, ref, until).catch(() => undefined);
    throw failed(app, "check-failed", error, took());
  }
  const doubtOf = new Map(set.questions.map(({ id }, i) => [id, doubts[i]]));
  const checked = await app.db.runTransaction(async (tx) => {
    const now = (await tx.get(ref)).data();
    if (!now || now.isDeleting) throw new Refusal(404, "not_found");
    if (now.status !== "draft") return now;
    const next: SetDoc = {
      ...now,
      isChecked: true,
      questions: now.questions.map((card) => ({
        ...card,
        doubt: card.doubt ?? doubtOf.get(card.id) ?? null,
      })),
    };
    delete next.checkingUntil;
    tx.set(ref, next);
    return next;
  });
  return { set: forParent(id, checked) };
}

/** So that it can be asked for again at once, unless somebody has. */
const letGo = (app: App, ref: DocumentReference<SetDoc>, until: number) =>
  app.db.runTransaction(async (tx) => {
    const now = (await tx.get(ref)).data();
    if (now?.checkingUntil !== until) return;
    tx.update(ref, { checkingUntil: FieldValue.delete() });
  });

/**
 * Another question for a set, looked over. It is only on the grown-up's page
 * until they save.
 */
export async function anotherQuestion(
  app: App,
  home: Family,
  { topic, kidId, asked }: { topic: string; kidId: string; asked: string[] }
): Promise<{ question: SetCard } | Declined> {
  if (isPrivate(topic)) return keptHere(app);
  const kid = (await home.kids.doc(kidId).get()).data();
  if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
  await app.db.runTransaction(async (tx) => {
    const family = (await tx.get(home.doc)).data();
    spend(tx, app, home, family, "drafts", DRAFTS_A_DAY);
  });
  const names = await allNames(home);
  const took = stopwatch();
  let card: SetCard;
  try {
    const raw = await app.claude({
      model: JUDGE_MODEL,
      prompt: anotherPrompt(topic, gradeFor(kid.levels), asked, names),
      schema: draftSchema,
      timeoutMs: ANOTHER_MS,
      maxTokens: ANOTHER_TOKENS,
    });
    const declined = declinedIn(raw);
    if (declined) {
      app.log("INFO", { event: "draft-declined", ms: took() });
      return declined;
    }
    [card] = usable(app, raw, 1, took(), asked);
  } catch (error) {
    throw failed(app, "draft-failed", error, took());
  }
  try {
    const [doubt] = await lookOver(app, [card], names, ANOTHER_LOOK_MS);
    return { question: { ...card, doubt } };
  } catch (error) {
    // It is still a question: the page says that nobody has looked it over.
    failed(app, "check-failed", error, took());
    return { question: card };
  }
}
