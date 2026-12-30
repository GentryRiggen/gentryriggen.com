import { FieldPath } from "firebase-admin/firestore";
import type { SetChange, ParentSet, SetInvite } from "@/lib/quiz/sets";
import { MAX_SETS, setIdOf } from "@/lib/quiz/sets";
import { leftOf } from "@/lib/quiz/round/planSet";
import type { Seen } from "@/lib/quiz/round/plan";
import { withoutNames } from "@/lib/quiz/judge/prompt";
import {
  deleteAll,
  type App,
  type Family,
  type OwnQuestion,
  type SetDoc,
} from "./db";
import { Refusal } from "./http";
import { currentPlace } from "./play";
import { isSameQuestion } from "./setRules";
import { hasName, nameOutOf, nameOutOfAll } from "./nameOut";

type Tx = FirebaseFirestore.Transaction;

/** Longer than Claude is ever given: whoever was drafting it is gone. */
const DRAFTING_MS = 3 * 60 * 1000;

export const questionId = (setId: string, n: number) => `set-${setId}-${n}`;

/** A place held for a draft that never came. */
const isLeftOver = ({ status, createdAt, failed }: SetDoc, now: number) =>
  status === "drafting" &&
  (failed !== undefined || now - createdAt > DRAFTING_MS);

/** When it was given again, for the children it is still for. */
const only = (again: Record<string, number>, kidIds: readonly string[]) =>
  Object.fromEntries(
    Object.entries(again).filter(([kidId]) => kidIds.includes(kidId))
  );

export function forParent(id: string, set: SetDoc): ParentSet {
  const { title, topic, kidIds, version, createdAt, questions } = set;
  return {
    id,
    title,
    topic,
    kidIds,
    status: set.status === "given" ? "given" : "draft",
    version,
    createdAt,
    questions,
    isChecked: set.isChecked,
    isDeleting: set.isDeleting === true,
  };
}

/** Newest first. One that is being written shows up when it is. */
export async function listSets(home: Family): Promise<ParentSet[]> {
  const { docs } = await home.sets.get();
  return docs
    .filter((doc) => doc.data().status !== "drafting")
    .map((doc) => forParent(doc.id, doc.data()))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function readSet(
  app: App,
  home: Family,
  id: string
): Promise<ParentSet> {
  const set = (await home.sets.doc(id).get()).data();
  if (set?.failed) throw noDraft(set.failed);
  if (!set || isLeftOver(set, app.now())) throw new Refusal(404, "not_found");
  if (set.status === "drafting") throw new Refusal(409, "busy");
  return forParent(id, set);
}

/** That there is no draft, and why, where it is known. */
export const noDraft = (failed: NonNullable<SetDoc["failed"]>) =>
  new Refusal(503, "no_draft", failed === "broken" ? {} : { reason: failed });

/** Refuses when there are as many as may be. Clears what was left over. */
export async function makeRoom(tx: Tx, app: App, home: Family) {
  const { docs } = await tx.get(home.sets);
  const old = docs.filter((doc) => isLeftOver(doc.data(), app.now()));
  if (docs.length - old.length >= MAX_SETS) {
    throw new Refusal(409, "too_many_sets");
  }
  return () => old.forEach((doc) => tx.delete(doc.ref));
}

/**
 * Keeps what a grown-up has been through, and gives it to the children it is
 * for. A question that asks something else than it did gets a new id, so nobody
 * is taken to know it. What was dropped is forgotten.
 */
export async function saveSet(
  app: App,
  home: Family,
  id: string,
  change: SetChange
): Promise<ParentSet> {
  const ref = home.sets.doc(id);
  return app.db.runTransaction(async (tx) => {
    const set = (await tx.get(ref)).data();
    const isNew = !set && change.version === 0;
    if (!set && !isNew) throw new Refusal(404, "not_found");
    // A draft that was deleted on another phone: only that one had ids.
    if (isNew && change.questions.some(({ id }) => id !== null)) {
      throw new Refusal(404, "not_found");
    }
    if (set?.isDeleting) throw new Refusal(404, "not_found");
    if (set && (set.status === "drafting" || set.version !== change.version)) {
      throw new Refusal(409, "set_changed");
    }
    const { docs } = await tx.get(home.kids);
    const theirs = new Set(
      docs.filter((doc) => !doc.data().isDeleting).map((doc) => doc.id)
    );
    if (change.kidIds.some((kidId) => !theirs.has(kidId))) {
      throw new Refusal(404, "no_kid");
    }
    const clear = isNew ? await makeRoom(tx, app, home) : () => undefined;

    let next = set?.next ?? 1;
    const before = new Map((set?.questions ?? []).map((q) => [q.id, q]));
    const questions = change.questions.map((question) => {
      const old = question.id === null ? undefined : before.get(question.id);
      if (old && isSameQuestion(old, question)) {
        before.delete(old.id);
        return { ...question, id: old.id };
      }
      next += 1;
      return { ...question, id: questionId(id, next - 1) };
    });
    const saved: SetDoc = {
      title: change.title,
      topic: change.topic,
      kidIds: change.kidIds,
      status: "given",
      version: change.version + 1,
      createdAt: set?.createdAt ?? app.now(),
      questions,
      next,
      isChecked: set?.isChecked ?? false,
      ...(set?.again && { again: only(set.again, change.kidIds) }),
    };
    clear();
    tx.set(ref, saved);
    // What is left in there was dropped, or asks something else now.
    for (const gone of Array.from(before.keys())) {
      for (const kid of docs) tx.delete(home.seen(kid.id).doc(gone));
    }
    return forParent(id, saved);
  });
}

/** What is known of its questions. The rounds they were in stay as they were. */
async function forgetSet(app: App, home: Family, id: string) {
  const kids = await home.kids.listDocuments();
  for (const kid of kids) {
    const known = home
      .seen(kid.id)
      .where(FieldPath.documentId(), ">=", `set-${id}-`)
      .where(FieldPath.documentId(), "<", `set-${id}.`);
    await deleteAll(app.db, known);
  }
}

/** The mark first, so that no child gets it, and the set itself last. */
export async function deleteSet(app: App, home: Family, id: string) {
  const ref = home.sets.doc(id);
  const isThere = await app.db.runTransaction(async (tx) => {
    if (!(await tx.get(ref)).exists) return false;
    tx.update(ref, { isDeleting: true });
    return true;
  });
  if (!isThere) return;
  await forgetSet(app, home, id);
  await ref.delete();
}

const NAME_WAS_IN =
  "This had the name of a child who was deleted. It says “someone” there now. Nobody is asked it until you have read it through.";

/** With a child's name out of it. The questions that had it are marked. */
function withoutKid(set: SetDoc, names: readonly string[]): SetDoc {
  const questions = set.questions.map((question) =>
    hasName(question, names)
      ? { ...nameOutOfAll(question, names), doubt: NAME_WAS_IN }
      : question
  );
  const isMarked = questions.some((one, i) => one !== set.questions[i]);
  const title = nameOutOf(set.title, names);
  return {
    ...set,
    title,
    // Only for Claude and the grown-up, so a name too many does no harm.
    topic: withoutNames(set.topic, names),
    questions,
    // A phone that has the old words can't put them back.
    version: set.version + (isMarked || title !== set.title ? 1 : 0),
  };
}

/**
 * A child is going. Their own sets go too, and their name comes out of the
 * others, and out of the rounds with those that aren't over yet: all of that is
 * still sent to Claude, who is never told a name.
 */
export async function leaveSets(
  app: App,
  home: Family,
  kidId: string,
  names: readonly string[]
) {
  const { docs } = await home.sets.get();
  for (const { ref } of docs) {
    const isOver = await app.db.runTransaction(async (tx) => {
      const set = (await tx.get(ref)).data();
      if (!set) return false;
      const kidIds = set.kidIds.filter((id) => id !== kidId);
      if (kidIds.length === 0) return true;
      const next = { ...withoutKid(set, names), kidIds };
      if (next.again) next.again = only(next.again, kidIds);
      if (JSON.stringify(next) !== JSON.stringify(set)) tx.set(ref, next);
      return false;
    });
    if (isOver) await deleteSet(app, home, ref.id);
  }
  const rounds = await home.rounds
    .where("status", "in", ["open", "waiting", "redo"])
    .get();
  for (const { ref } of rounds.docs) {
    await app.db.runTransaction(async (tx) => {
      const round = (await tx.get(ref)).data();
      if (!round?.items.some(({ own }) => own && hasName(own, names))) return;
      const items = round.items.map((item) =>
        item.own ? nameOutOfAll(item, names) : item
      );
      const { asked, lead } = round;
      const place = currentPlace(round);
      // Ours stay as they are, whoever has the name of somebody in a story.
      const isOwn = place !== undefined && round.items[place].own;
      tx.set(ref, {
        ...round,
        items,
        asked: asked && isOwn ? nameOutOfAll(asked, names) : asked,
        lead: lead && nameOutOf(lead, names),
      });
    });
  }
}

/** What a child may be asked. The rest a grown-up has yet to look at. */
const toAsk = (set: SetDoc): SetDoc => ({
  ...set,
  questions: set.questions.filter(({ doubt }) => typeof doubt !== "string"),
});

/** A set as one child may play it. null: it isn't for them, or is empty. */
export function setFor(set: SetDoc | undefined, kidId: string): SetDoc | null {
  if (set?.status !== "given" || set.isDeleting) return null;
  if (!set.kidIds.includes(kidId)) return null;
  const theirs = toAsk(set);
  return theirs.questions.length > 0 ? theirs : null;
}

/** For a round, or a try: the questions as they are now. */
export function ownQuestions(id: string, set: SetDoc) {
  return new Map(
    set.questions.map((card): [string, OwnQuestion] => {
      const question = { ...card };
      delete question.doubt;
      return [card.id, { set: { id, title: set.title }, question }];
    })
  );
}

/** How much of it is new to them, due, or to be done again. */
const leftIn = (
  { questions, again = {} }: SetDoc,
  kidId: string,
  seen: readonly Seen[],
  now: number
) =>
  leftOf(
    questions.map(({ id }) => id),
    seen,
    now,
    again[kidId]
  );

/** What the grown-up has made for this child, the newest first. */
export async function setsFor(
  app: App,
  home: Family,
  kidId: string,
  /** What rounds nobody has gone through yet say about their questions. */
  waiting: () => Promise<Seen[]>
): Promise<SetInvite[]> {
  const { docs } = await home.sets
    .where("kidIds", "array-contains", kidId)
    .get();
  const theirs = docs
    .flatMap((doc) => {
      const set = setFor(doc.data(), kidId);
      return set ? [{ id: doc.id, set }] : [];
    })
    .sort((a, b) => b.set.createdAt - a.set.createdAt);
  if (theirs.length === 0) return [];
  // One by one: the iPad asks often, and what they know is a long list.
  const known = theirs.flatMap(({ set }) =>
    set.questions.map(({ id }) => home.seen(kidId).doc(id))
  );
  const [seen, more] = await Promise.all([app.db.getAll(...known), waiting()]);
  const all = [
    ...seen.flatMap((doc) => (doc.exists ? [doc.data() as Seen] : [])),
    ...more,
  ];
  return theirs.map(({ id, set }) => ({
    id,
    title: set.title,
    left: leftIn(set, kidId, all, app.now()),
  }));
}

/** From now on, all of it is there for them again, as if none were done. */
export async function giveAgain(
  app: App,
  home: Family,
  id: string,
  kidIds: readonly string[]
) {
  const ref = home.sets.doc(id);
  await app.db.runTransaction(async (tx) => {
    const set = (await tx.get(ref)).data();
    if (set?.status !== "given" || set.isDeleting) {
      throw new Refusal(404, "not_found");
    }
    if (kidIds.some((kidId) => !set.kidIds.includes(kidId))) {
      throw new Refusal(404, "no_kid");
    }
    const now = kidIds.map((kidId) => [kidId, app.now()]);
    tx.update(ref, { again: { ...set.again, ...Object.fromEntries(now) } });
  });
}

/**
 * Every set question among these, for a try, which keeps nothing of its own. A
 * draft may be tried too: this is only ever for the grown-up.
 */
export async function findOwn(
  home: Family,
  questionIds: readonly string[]
): Promise<Map<string, OwnQuestion>> {
  const ids = new Set(questionIds.flatMap((id) => setIdOf(id) ?? []));
  const found = new Map<string, OwnQuestion>();
  for (const id of Array.from(ids)) {
    const set = (await home.sets.doc(id).get()).data();
    if (!set || set.isDeleting) continue;
    ownQuestions(id, set).forEach((own, key) => found.set(key, own));
  }
  return found;
}
