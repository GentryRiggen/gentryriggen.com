import type { Review } from "@/lib/quiz/api";
import type { Result } from "@/lib/quiz/round/machine";
import { nextSeen } from "@/lib/quiz/round/plan";
import type { App, Family, RoundDoc, StoredItem } from "./db";
import { Refusal } from "./http";
import { levelsAfter, zoneOf } from "./levels";
import { served } from "./play";
import { questionOf } from "./questions";
import { gotAway, withoutOffer } from "./tricky";

/** The harder ones that got away, so that they aren't offered again soon. */
const MOST_MISSED = 8;

/** What the rules made of it. null: they never got to it. */
export const resultOf = ({ stage, isUnasked }: StoredItem): Result | null =>
  isUnasked || stage.at !== "done" ? null : stage.result;

/** The parent's word, or else the rules'. */
function finalOf(round: RoundDoc, questionId: string): Result | null {
  const item = round.items.find((one) => one.questionId === questionId);
  return round.changed[questionId] ?? (item ? resultOf(item) : null);
}

/** Approve, or have some of the questions again. */
export async function review(
  app: App,
  home: Family,
  roundId: string,
  sent: Review,
  /** Where the grown-up is, for as long as no iPad has said where home is. */
  zoneThere: string | null = null
): Promise<void> {
  const ref = home.rounds.doc(roundId);
  // Outside, as every answer writes to where it is kept. It never changes.
  const zone =
    "approve" in sent.then ? ((await zoneOf(home)) ?? zoneThere) : null;
  await app.db.runTransaction(async (tx) => {
    const round = (await tx.get(ref)).data();
    if (!round || round.isDeleting) throw new Refusal(404, "no_round");
    const kidRef = home.kids.doc(round.kidId);
    const kid = (await tx.get(kidRef)).data();
    if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
    if (round.status === "approved" && "approve" in sent.then) {
      // Sent twice, the first one did it all. But not if it says other things.
      const isSame =
        round.turn === sent.turn &&
        (sent.then.cheer ?? null) === (round.cheer ?? null) &&
        Object.entries(sent.results).every(
          ([id, result]) => finalOf(round, id) === result
        );
      if (isSame) return;
    }
    if (round.status !== "waiting") throw new Refusal(409, "not_waiting");
    // Sent back and played again since: they decided about other answers.
    if (round.turn !== sent.turn) throw new Refusal(409, "round_changed");
    const ids = new Set(round.items.map((item) => item.questionId));
    if (Object.keys(sent.results).some((id) => !ids.has(id))) {
      throw new Refusal(400, "bad_request");
    }
    const looked: RoundDoc = {
      ...round,
      changed: { ...round.changed, ...sent.results },
      seenFlags: Array.from(new Set([...round.seenFlags, ...sent.seenFlags])),
      cheer: sent.then.cheer ?? null,
    };
    const now = app.now();
    /** Without one, an older one they haven't heard yet stays theirs. */
    const cheerThem = () => {
      const { cheer: text } = looked;
      if (text) tx.update(kidRef, { cheer: { text, at: now } });
    };
    if ("redo" in sent.then) {
      cheerThem();
      tx.set(ref, served(roundId, haveAnotherGo(looked, sent.then.redo)));
      return;
    }

    const { docs } = await tx.get(home.answers.where("roundId", "==", roundId));
    const { changed, seenFlags } = looked;
    const questions = looked.items
      .filter((item) => resultOf(item) === "needs_parent")
      .map((item) => item.questionId)
      .filter((id) => !changed[id]);
    const answers = docs
      .filter((doc) => {
        const data = doc.data();
        if (data.status !== "done" || !data.isFlagged) return false;
        // Deciding a question settles listening to it, but not a worry.
        const isDecided = !data.concern && changed[data.questionId];
        return !isDecided && !seenFlags.includes(doc.id);
      })
      .map((doc) => doc.id);
    if (questions.length > 0 || answers.length > 0) {
      throw new Refusal(409, "unsettled", { questions, answers });
    }
    // Rounds may be gone through in any order: the newest result is the one kept.
    const { docs: old } = await tx.get(home.seen(round.kidId));
    // A set or a question of it may have gone since, or asks something else
    // now, and what was known of it went with it.
    const setIds = new Set(
      looked.items.flatMap(({ own }) => (own ? [own.set.id] : []))
    );
    const there = new Set<string>();
    for (const id of Array.from(setIds)) {
      const set = (await tx.get(home.sets.doc(id))).data();
      if (!set || set.isDeleting) continue;
      for (const question of set.questions) there.add(question.id);
    }
    const lastSeen = new Map(old.map((doc) => [doc.id, doc.data()]));
    tx.set(ref, { ...looked, status: "approved", approvedAt: now });
    cheerThem();
    const final = (item: StoredItem) =>
      changed[item.questionId] ?? resultOf(item);
    // Only here, where a round can come but once, do levels move.
    const next = levelsAfter(kid, roundId, looked, final, zone, now);
    if (next) tx.update(kidRef, next);
    const isMissed = (item: StoredItem) => gotAway(item, final(item));
    const missed = looked.items.find(isMissed);
    if (missed) {
      const { at = now, missed: before = [] } = kid.tricky ?? {};
      const ids = [...before, missed.questionId].slice(-MOST_MISSED);
      tx.update(kidRef, { tricky: { at, missed: ids } });
    }
    for (const item of looked.items) {
      const result = final(item);
      // As if it was never asked: it comes in its own time.
      if (isMissed(item)) continue;
      if (!result || (item.own && !there.has(item.questionId))) continue;
      // Counted from the day they did it, however late it is approved.
      const at = round.sentAt ?? now;
      const { questionId, wording } = item;
      const before = lastSeen.get(questionId);
      if (before && before.at > at) continue;
      const seen = nextSeen(questionId, result, wording, at, before);
      tx.set(home.seen(round.kidId).doc(questionId), seen);
    }
  });
}

/** Marks answers as looked at, whatever the round is doing. */
export async function markSeen(
  app: App,
  home: Family,
  roundId: string,
  ids: string[]
): Promise<void> {
  const ref = home.rounds.doc(roundId);
  await app.db.runTransaction(async (tx) => {
    const round = (await tx.get(ref)).data();
    if (!round || round.isDeleting) throw new Refusal(404, "no_round");
    const { docs } = await tx.get(home.answers.where("roundId", "==", roundId));
    const known = new Set(docs.map((doc) => doc.id));
    if (ids.some((id) => !known.has(id))) throw new Refusal(400, "bad_request");
    const seenFlags = Array.from(new Set([...round.seenFlags, ...ids]));
    tx.update(ref, { seenFlags });
  });
}

/** Reopens the picked questions, in their other wording, and no others. */
function haveAnotherGo(round: RoundDoc, picked: string[]): RoundDoc {
  const playing: number[] = [];
  const changed = { ...round.changed };
  const items = round.items.map((item, place): StoredItem => {
    const { questionId, wording, isUnasked, skill, answer, own, isTricky } =
      item;
    if (!picked.includes(questionId)) return item;
    if (!questionOf(item)) throw new Refusal(409, "gone");
    playing.push(place);
    const changedTo = changed[questionId] ?? null;
    delete changed[questionId];
    const result = resultOf(item);
    // What an even earlier go would have gone back to is over.
    const old: StoredItem = { ...item };
    delete old.before;
    const fresh: StoredItem = {
      questionId,
      wording,
      stage: { at: "ask", tries: 0 },
      unclear: 0,
      failures: 0,
      listen: false,
      isRedo: false,
      skill,
      answer,
      ...(own && { own }),
      ...(isTricky && { isTricky }),
      before: { item: old, changedTo },
      earlier:
        result || changedTo
          ? [...(item.earlier ?? []), { result, changedTo }]
          : (item.earlier ?? []),
    };
    // One they never got to is new to them, so they can still know it.
    if (isUnasked) return fresh;
    return { ...fresh, wording: wording === 0 ? 1 : 0, isRedo: true };
  });
  if (playing.length !== picked.length) throw new Refusal(400, "bad_request");
  const rest = { ...round };
  // From one go to the next may be days, so that is no time to tell of.
  delete rest.firstAt;
  delete rest.lastAt;
  const isBestAgain = round.best && picked.includes(round.best.questionId);
  return {
    ...rest,
    ...withoutOffer(round),
    best: isBestAgain ? null : (round.best ?? null),
    status: "redo",
    items,
    playing,
    changed,
    go: round.go + 1,
    turn: round.turn + 1,
    lessons: 0,
    feedback: null,
    lead: null,
    sentAt: null,
  };
}
