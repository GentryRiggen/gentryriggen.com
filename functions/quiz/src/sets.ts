import { FieldPath } from "firebase-admin/firestore";
import type { SetChange, ParentSet, SetInvite } from "@/lib/quiz/sets";
import { MAX_SETS, setIdOf } from "@/lib/quiz/sets";
import { leftOf } from "@/lib/quiz/round/planSet";
import type { Seen } from "@/lib/quiz/round/plan";
import {
  deleteAll,
  type App,
  type Family,
  type OwnQuestion,
  type SetDoc,
} from "./db";
import { Refusal } from "./http";
import { isSameQuestion } from "./setRules";

type Tx = FirebaseFirestore.Transaction;

/** Longer than Claude is ever given: whoever was drafting it is gone. */
const DRAFTING_MS = 3 * 60 * 1000;

export const questionId = (setId: string, n: number) => `set-${setId}-${n}`;

/** A place held for a draft that never came. */
const isLeftOver = ({ status, createdAt }: SetDoc, now: number) =>
  status === "drafting" && now - createdAt > DRAFTING_MS;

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
  if (!set || isLeftOver(set, app.now())) throw new Refusal(404, "not_found");
  if (set.status === "drafting") throw new Refusal(409, "busy");
  return forParent(id, set);
}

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

/** A child is going: their sets are for the others, or go too. */
export async function leaveSets(app: App, home: Family, kidId: string) {
  const { docs } = await home.sets
    .where("kidIds", "array-contains", kidId)
    .get();
  for (const { ref } of docs) {
    const isOver = await app.db.runTransaction(async (tx) => {
      const set = (await tx.get(ref)).data();
      if (!set) return false;
      const kidIds = set.kidIds.filter((id) => id !== kidId);
      if (kidIds.length === 0) return true;
      tx.update(ref, { kidIds });
      return false;
    });
    if (isOver) await deleteSet(app, home, ref.id);
  }
}

/** Whether a child may play it: given to them, and with something to ask. */
export const isFor = (set: SetDoc | undefined, kidId: string): set is SetDoc =>
  set !== undefined &&
  set.status === "given" &&
  !set.isDeleting &&
  set.kidIds.includes(kidId) &&
  set.questions.length > 0;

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
    .filter((doc) => isFor(doc.data(), kidId))
    .sort((a, b) => b.data().createdAt - a.data().createdAt);
  if (theirs.length === 0) return [];
  // One by one: the iPad asks often, and what they know is a long list.
  const known = theirs.flatMap((doc) =>
    doc.data().questions.map(({ id }) => home.seen(kidId).doc(id))
  );
  const [seen, more] = await Promise.all([app.db.getAll(...known), waiting()]);
  const all = [
    ...seen.flatMap((doc) => (doc.exists ? [doc.data() as Seen] : [])),
    ...more,
  ];
  return theirs.map((doc) => {
    const { title, questions } = doc.data();
    const ids = questions.map(({ id }) => id);
    return { id: doc.id, title, left: leftOf(ids, all, app.now()) };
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
