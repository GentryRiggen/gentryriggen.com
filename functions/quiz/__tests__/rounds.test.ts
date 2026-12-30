import type { RoundView } from "@/lib/quiz/api";
import { dbCounts } from "./counts";
import { home, KID, newBench } from "./support";

// Playing never waits for the grown-up: which round a child gets, and when.

const t = newBench();

const NUMBER = "add-subtract-1-001";
const OPEN = "science-2-001";
const TAP = "word-reading-1-002";
const DAY = 24 * 60 * 60 * 1000;

type How = Parameters<typeof t.bench.play>[1];
const dontKnow = { dontKnow: true } as const;

const start = () => t.bench.ipad("POST", `/kids/${KID}/round`);

async function playOut(round: RoundView, how: How) {
  let next = round;
  while (next.ask) next = await t.bench.play(next, how);
  expect(next.status).toBe("waiting");
  return next;
}

/** A new round, played to the end. */
const another = async (how: How) => playOut(await t.bench.ok(start()), how);

const storedOf = async (id: string) =>
  (await home.rounds.doc(id).get()).data()!;
const questionsOf = async (id: string) =>
  (await storedOf(id)).items.map(({ questionId }) => questionId);

/** The parent's word on it: all of it heard, and what is open is learned. */
async function review(id: string, then: object) {
  const { turn, items } = await storedOf(id);
  const open = items.filter(
    ({ stage }) => stage.at === "done" && stage.result === "needs_parent"
  );
  const { docs } = await home.answers.where("roundId", "==", id).get();
  const reply = await t.bench.parent("POST", `/parent/rounds/${id}/review`, {
    turn,
    results: Object.fromEntries(
      open.map(({ questionId }) => [questionId, "learned"])
    ),
    seenFlags: docs.map((doc) => doc.id),
    then,
  });
  expect(reply.status).toBe(200);
}

/** The same dice every time. */
function roll(seed: number) {
  let state = seed;
  t.bench.app.random = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

describe("another round while some wait", () => {
  it.each([1, 2, 3])("has none of their questions (dice %d)", async (seed) => {
    roll(seed);
    const asked: string[] = [];
    for (const how of ["right", dontKnow, "wrong"] as const) {
      const round = await another(how);
      asked.push(...(await questionsOf(round.id)));
    }
    expect(asked).toHaveLength(15);
    expect(new Set(asked).size).toBe(15);
    expect(await dbCounts()).toMatchObject({ rounds: 3, seen: 0 });
  });

  it("nor one the grown-up still has to hear", async () => {
    roll(4);
    let round = await t.bench.ok(start());
    while (round.ask) {
      round = round.ask.isTap
        ? await t.bench.play(round, "right")
        : await t.bench.ok(t.bench.answer(round, { noMic: true }));
    }
    const kept = (await storedOf(round.id)).items.filter(
      ({ stage }) => stage.at === "done" && stage.result === "needs_parent"
    );
    expect(kept.length).toBeGreaterThan(0);
    const next = await t.bench.ok(start());
    const asked = await questionsOf(next.id);
    for (const { questionId } of kept) expect(asked).not.toContain(questionId);
    // Nor on the days after, for as long as it waits.
    await playOut(next, "right");
    t.bench.pass(3 * DAY);
    const later = await questionsOf((await t.bench.ok(start())).id);
    for (const { questionId } of kept) expect(later).not.toContain(questionId);
  });

  it("but has the missed ones again another day", async () => {
    roll(5);
    const first = await questionsOf((await another("wrong")).id);
    t.bench.pass(3 * DAY);
    const next = await questionsOf((await t.bench.ok(start())).id);
    expect(next.filter((id) => first.includes(id)).length).toBeGreaterThan(0);
  });

  it("says so when it goes better than the last time", async () => {
    roll(5);
    const first = await another("wrong");
    const missed = await questionsOf(first.id);
    await review(first.id, { approve: true });
    t.bench.pass(3 * DAY);
    let next = await t.bench.ok(start());
    const again = await questionsOf(next.id);
    const isBack = (index: number) => missed.includes(again[index]);
    expect(again.some((_, i) => isBack(i))).toBe(true);
    while (next.ask) {
      const { index } = next;
      next = await t.bench.play(next, "right");
      // One is shown by another like it, and nothing is said till that is done.
      const isOver = next.index > index;
      expect({ index, back: next.back }).toEqual({
        index,
        back: isOver && isBack(index) ? "got" : undefined,
      });
      if (next.back) expect(next.lead).toMatch(/Now you've got it!$/);
    }
    expect(next.recap!.known.map(({ back }) => back)).toEqual(
      again.map((_, i) => (isBack(i) ? "got" : undefined))
    );
  });

  it("says nothing of it when it goes no better", async () => {
    roll(5);
    await another("wrong");
    t.bench.pass(3 * DAY);
    const { recap } = await another("wrong");
    expect(JSON.stringify(recap)).not.toContain("back");
  });

  it("is what the child is on from then", async () => {
    await another("right");
    const next = await t.bench.ok(start());
    expect(next).toMatchObject({ status: "open", index: 0, turn: 0 });
    expect(await t.bench.view()).toEqual(next);
    expect(await t.bench.ok(start())).toEqual(next);
    expect((await dbCounts()).rounds).toBe(2);
  });

  it("keeps the newest result, whichever is approved first", async () => {
    const older = await playOut(await t.bench.openRound([NUMBER]), dontKnow);
    t.bench.pass(2 * DAY);
    const newer = await playOut(await t.bench.openRound([NUMBER]), "right");
    const { sentAt } = await storedOf(newer.id);
    // The parent's list has the newest at the top.
    await review(newer.id, { approve: true });
    await review(older.id, { approve: true });
    const seen = (await home.seen(KID).doc(NUMBER).get()).data();
    expect(seen).toMatchObject({ result: "knew", at: sentAt });
  });
});

describe("three rounds waiting", () => {
  const three = async () => {
    const rounds: RoundView[] = [];
    for (const id of [NUMBER, OPEN, TAP]) {
      rounds.push(await playOut(await t.bench.openRound([id]), "right"));
    }
    return rounds;
  };

  it("are enough for now", async () => {
    const [, , last] = await three();
    const { status, body } = await start();
    expect([status, body]).toEqual([409, { error: "waiting", round: last }]);
    expect((await dbCounts()).rounds).toBe(3);
  });

  it.each<[string, (id: string) => Promise<unknown>]>([
    ["approved", (id) => review(id, { approve: true })],
    ["deleted", (id) => t.bench.parent("DELETE", `/parent/rounds/${id}`)],
    ["being deleted", (id) => home.rounds.doc(id).update({ isDeleting: true })],
    [
      "another child's",
      (id) => home.rounds.doc(id).update({ kidId: "kid-two-00000002" }),
    ],
  ])("aren't three with one of them %s", async (_, change) => {
    const [first] = await three();
    await change(first.id);
    const { status, body } = await start();
    expect([status, body.round?.status]).toEqual([200, "open"]);
  });
});

describe("a round that was sent back", () => {
  it("is picked up, though a newer one waits", async () => {
    const older = await playOut(
      await t.bench.openRound([NUMBER, TAP]),
      "right"
    );
    const newer = await playOut(await t.bench.openRound([OPEN]), "right");
    await review(older.id, { redo: [NUMBER] });
    const back = await t.bench.view();
    expect(back).toMatchObject({ id: older.id, status: "redo", total: 1 });
    expect(await t.bench.ok(start())).toEqual(back);
    expect((await dbCounts()).rounds).toBe(2);
    // A page that is opened again halfway comes back to it.
    const hint = await t.bench.play(back, "wrong");
    expect(await t.bench.view()).toEqual(hint);
    await playOut(hint, "right");
    expect(await t.bench.view()).toEqual(newer);
    expect((await storedOf(older.id)).items[0].stage).toEqual({
      at: "done",
      result: "learned",
    });
    // And then there is another one to be had.
    const next = await t.bench.ok(start());
    expect([older.id, newer.id]).not.toContain(next.id);
  });

  it("is picked up though the newer one is approved", async () => {
    const older = await playOut(await t.bench.openRound([NUMBER]), "right");
    const newer = await playOut(await t.bench.openRound([OPEN]), "right");
    await review(newer.id, { approve: true });
    expect(await t.bench.view()).toMatchObject({ status: "approved" });
    await review(older.id, { redo: [NUMBER] });
    expect(await t.bench.view()).toMatchObject({
      id: older.id,
      status: "redo",
    });
  });

  it("waits for the one they are in the middle of", async () => {
    const older = await playOut(await t.bench.openRound([NUMBER]), "right");
    const newest = await t.bench.openRound([OPEN, TAP]);
    const middle = await t.bench.play(newest, "right");
    await review(older.id, { redo: [NUMBER] });
    expect(await t.bench.view()).toEqual(middle);
    expect(await t.bench.ok(start())).toEqual(middle);
    const sent = await playOut(middle, "right");
    const back = await t.bench.view();
    expect(back).toMatchObject({ id: older.id, status: "redo" });
    expect(await t.bench.ok(start())).toEqual(back);
    await playOut(back, "right");
    expect(await t.bench.view()).toEqual(sent);
    expect((await dbCounts()).rounds).toBe(2);
  });

  it("is left alone while it is being deleted", async () => {
    const older = await playOut(await t.bench.openRound([NUMBER]), "right");
    const newer = await playOut(await t.bench.openRound([OPEN]), "right");
    await review(older.id, { redo: [NUMBER] });
    await home.rounds.doc(older.id).update({ isDeleting: true });
    expect(await t.bench.view()).toEqual(newer);
  });
});
