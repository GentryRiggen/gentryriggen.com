import type { ParentRound, RoundView } from "@/lib/quiz/api";
import { questionById } from "@/lib/quiz/curriculum";
import { dbCounts } from "./counts";
import { home, KID, levelsAt, newBench, wav } from "./support";

const t = newBench();

const NUMBER = "add-subtract-1-001";
const OPEN = "science-2-001";
const READ = "word-reading-1-001";
const TAP = "word-reading-1-002";
const DAY = 24 * 60 * 60 * 1000;

const read = async (id: string): Promise<ParentRound> =>
  (await t.bench.parent("GET", `/parent/rounds/${id}`)).body.round;
const turnOf = async (id: string) =>
  (await home.rounds.doc(id).get()).data()?.turn ?? 0;
const send = async (id: string, then: object, more: object = {}) =>
  t.bench.parent("POST", `/parent/rounds/${id}/review`, {
    turn: await turnOf(id),
    results: {},
    seenFlags: [],
    then,
    ...more,
  });
const approve = (id: string, more?: object) =>
  send(id, { approve: true }, more);
const seen = async (questionId: string) =>
  (await home.seen(KID).doc(questionId).get()).data();

/** Plays on, always the same way, until the round is sent. */
async function playOut(
  round: RoundView,
  how: Parameters<typeof t.bench.play>[1]
) {
  let next = round;
  while (next.ask) next = await t.bench.play(next, how);
  return next;
}

describe("approving", () => {
  it("writes what they learned once, however often it is sent", async () => {
    let round = await t.bench.openRound([NUMBER, TAP]);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    round = await playOut(round, { dontKnow: true });
    const sentAt = t.bench.time;
    t.bench.pass(3 * DAY);
    const both = await Promise.all([approve(round.id), approve(round.id)]);
    expect(both.map(({ status }) => status)).toEqual([200, 200]);
    const first = await seen(NUMBER);
    expect(first).toEqual({
      questionId: NUMBER,
      result: "knew",
      wording: 0,
      at: sentAt,
      dueAt: sentAt + 21 * DAY,
    });
    expect(await seen(TAP)).toMatchObject({
      result: "not_yet",
      dueAt: sentAt + DAY,
    });
    t.bench.pass(DAY);
    const late = await approve(round.id, { results: { [NUMBER]: "not_yet" } });
    expect([late.status, late.body.error]).toEqual([409, "not_waiting"]);
    const same = await approve(round.id, { results: { [NUMBER]: "knew" } });
    expect(same.status).toBe(200);
    expect(await seen(NUMBER)).toEqual(first);
    expect((await read(round.id)).items[0].changedTo).toBeNull();
  });

  it("goes by the parent's result, and keeps the first beside it", async () => {
    const start = await t.bench.openRound([NUMBER]);
    const round = await t.bench.ok(t.bench.answer(start, "3"));
    await approve(round.id, { results: { [NUMBER]: "learned" } });
    expect(await seen(NUMBER)).toMatchObject({ result: "learned" });
    expect((await read(round.id)).items[0]).toMatchObject({
      result: "knew",
      changedTo: "learned",
    });
  });

  it("waits for what the parent has to decide", async () => {
    const start = await t.bench.openRound([READ]);
    const round = await t.bench.ok(t.bench.answer(start, { noMic: true }));
    const refused = await approve(round.id);
    expect([refused.status, refused.body]).toEqual([
      409,
      { error: "unsettled", questions: [READ], answers: [] },
    ]);
    expect((await dbCounts()).seen).toBe(0);
    const bad = await approve(round.id, {
      results: { [READ]: "needs_parent" },
    });
    expect(bad.status).toBe(400);
    const { status } = await approve(round.id, {
      results: { [READ]: "learned" },
    });
    expect(status).toBe(200);
    expect(await seen(READ)).toMatchObject({ result: "learned" });
  });

  it("waits until a worry has been looked at, whatever else is decided", async () => {
    t.bench.judge.mockResolvedValue({
      verdict: "right",
      reason: "Right, and they said something is wrong at home",
      tellGrownUp: true,
    });
    const start = await t.bench.openRound([OPEN]);
    const round = await t.bench.ok(
      t.bench.answer(start, "it is bright up there")
    );
    const [flagged] = (await read(round.id)).answers;
    const results = { [OPEN]: "knew" };
    const refused = await approve(round.id, { results });
    expect(refused.body).toMatchObject({ answers: [flagged.id] });
    const { status } = await approve(round.id, { seenFlags: [flagged.id] });
    expect(status).toBe(200);
  });

  it("asks the parent to listen to a mumble, or to decide it", async () => {
    t.bench.transcribe.mockResolvedValue("mumble");
    t.bench.judge.mockResolvedValue({
      verdict: "unclear",
      reason: "",
      tellGrownUp: false,
    });
    let round = await t.bench.openRound([NUMBER]);
    for (let i = 0; i < 2; i += 1) {
      round = await t.bench.ok(t.bench.answer(round, wav(1)));
    }
    expect(round.status).toBe("waiting");
    const refused = await approve(round.id);
    expect(refused.body).toMatchObject({ questions: [NUMBER] });
    expect(refused.body.answers).toHaveLength(1);
    const [item] = (await home.rounds.doc(round.id).get()).data()!.items;
    expect(item).toMatchObject({
      stage: { at: "done", result: "needs_parent" },
      listen: true,
    });

    // Before 1.3.0 a mumble could still be learned, with the parent to listen.
    // The list says so too, until it is listened to or decided.
    const stage = { at: "done", result: "learned" } as const;
    const items = [{ ...item, stage }];
    await home.rounds.doc(round.id).update({ items });
    const { result, listen } = (await read(round.id)).items[0];
    expect([result, listen]).toEqual(["learned", true]);
    const waiting = async () =>
      (await t.bench.parent("GET", "/parent/rounds")).body.rounds[0];
    expect(await waiting()).toMatchObject({ toListen: 1, concerns: 0 });
    const look = { seenFlags: refused.body.answers };
    await t.bench.parent("POST", `/parent/rounds/${round.id}/seen`, look);
    expect((await waiting()).toListen).toBe(0);
    await home.rounds.doc(round.id).update({ seenFlags: [] });
    // The very result it already had is a decision like any other.
    const { status } = await approve(round.id, {
      results: { [NUMBER]: "learned" },
    });
    expect(status).toBe(200);
    expect((await read(round.id)).toListen).toBe(0);
  });

  it("knows a question the day's limit cut off from one never asked", async () => {
    let round = await t.bench.openRound([OPEN, NUMBER]);
    round = await t.bench.play(round, "wrong");
    await home.doc.set({ day: "2030-01-15", answers: 300 });
    round = await t.bench.ok(t.bench.answer(round, "the sun"));
    expect((await read(round.id)).items).toMatchObject([
      { result: "needs_parent", isCutOff: true },
      { result: null, isCutOff: false },
    ]);
    t.bench.pass(DAY);
    await send(round.id, { redo: [OPEN] });
    expect((await read(round.id)).items[0].isCutOff).toBe(false);
  });

  it("leaves a question that was never asked to come again", async () => {
    let round = await t.bench.openRound([NUMBER, OPEN]);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    await home.doc.set({ day: "2030-01-15", answers: 300 });
    round = await t.bench.ok(t.bench.answer(round, "the sun"));
    expect((await approve(round.id)).status).toBe(200);
    expect(await dbCounts()).toMatchObject({ seen: 1 });
  });

  it("is for a round that waits, with questions that are in it", async () => {
    const round = await t.bench.openRound([NUMBER]);
    expect((await approve(round.id)).body.error).toBe("not_waiting");
    await t.bench.ok(t.bench.answer(round, "3"));
    const other = await approve(round.id, { results: { [OPEN]: "knew" } });
    expect(other.status).toBe(400);
    expect((await approve("no-such-round-01")).status).toBe(404);
  });

  it("lets the child start again, and shows them it was approved", async () => {
    const start = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(start, "3"));
    await approve(start.id);
    expect(await t.bench.view()).toMatchObject({
      id: start.id,
      status: "approved",
      ask: null,
    });
    const next = await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect(next.status).toBe(200);
    expect(next.body.round.id).not.toBe(start.id);
    const redo = await send(start.id, { redo: [NUMBER] });
    expect([redo.status, redo.body.error]).toEqual([409, "not_waiting"]);
  });
});

it("is over for a child who is being deleted", async () => {
  const start = await t.bench.openRound([NUMBER]);
  await t.bench.ok(t.bench.answer(start, "3"));
  await home.kids.doc(KID).update({ isDeleting: true });
  const { status, body } = await approve(start.id);
  expect([status, body.error]).toEqual([404, "no_kid"]);
  expect((await dbCounts()).seen).toBe(0);
});

describe("a page that was opened before the round changed", () => {
  it("can't approve or send back answers nobody has seen", async () => {
    let round = await t.bench.openRound([NUMBER, OPEN]);
    round = await playOut(round, { dontKnow: true });
    const { turn } = await read(round.id);
    expect(turn).toBe(round.turn);
    // Sent back from another phone, and played again.
    await send(round.id, { redo: [NUMBER] });
    await playOut(await t.bench.view(), "right");
    const then = [{ approve: true }, { redo: [OPEN] }];
    for (const stale of then) {
      const results = { [NUMBER]: "not_yet" };
      const { status, body } = await send(round.id, stale, { turn, results });
      expect([status, body]).toEqual([409, { error: "round_changed" }]);
    }
    expect(await read(round.id)).toMatchObject({
      status: "waiting",
      items: [{ result: "learned", changedTo: null }, {}],
    });
    expect((await dbCounts()).seen).toBe(0);
    expect((await approve(round.id)).status).toBe(200);
    // Not the same approve again, though it changes nothing.
    expect((await approve(round.id, { turn })).status).toBe(409);
    expect((await approve(round.id)).status).toBe(200);
  });

  it("has to say which it was", async () => {
    const start = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(start, "3"));
    for (const turn of [undefined, "1", -1, 1.5]) {
      expect((await approve(start.id, { turn })).status).toBe(400);
    }
  });
});

describe("having another go", () => {
  it("asks only the picked ones, the other way, for a learned at most", async () => {
    let round = await t.bench.openRound([OPEN, NUMBER, TAP]);
    round = await playOut(round, { dontKnow: true });
    const { status } = await send(round.id, { redo: [NUMBER] });
    expect(status).toBe(200);
    round = await t.bench.view();
    const question = questionById(NUMBER)!;
    expect(round).toMatchObject({ status: "redo", total: 1, index: 0 });
    expect(round.ask).toMatchObject({
      say: question.otherWay,
      otherWay: question.say,
    });
    expect(round.feedback).toBeUndefined();
    const same = await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect(same.body.round).toEqual(round);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    expect(round).toMatchObject({ status: "waiting", total: 1, index: 1 });
    const parent = await read(round.id);
    expect(parent.items.map((item) => item.result)).toEqual([
      "not_yet",
      "learned",
      "not_yet",
    ]);
    expect(parent.answers[parent.answers.length - 1]).toMatchObject({ go: 1 });
    await approve(round.id);
    expect(await seen(NUMBER)).toMatchObject({ result: "learned", wording: 1 });
  });

  it("forgets what the parent had decided for those", async () => {
    let round = await t.bench.openRound([NUMBER, READ]);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    round = await t.bench.ok(t.bench.answer(round, { noMic: true }));
    const results = { [NUMBER]: "not_yet", [READ]: "not_yet" };
    await send(round.id, { redo: [READ] }, { results });
    expect((await read(round.id)).items).toMatchObject([
      { changedTo: "not_yet" },
      {
        changedTo: null,
        result: null,
        earlier: [{ result: "needs_parent", changedTo: "not_yet" }],
      },
    ]);
  });

  it("goes back to the parent's word when it is never played", async () => {
    let round = await t.bench.openRound([NUMBER, OPEN]);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    round = await t.bench.play(round, "right");
    const results = { [NUMBER]: "not_yet" };
    await send(round.id, { redo: [NUMBER] }, { results });
    // While it is open, the parent sees how it stood.
    const earlier = [{ result: "knew", changedTo: "not_yet" }];
    expect((await read(round.id)).items[0]).toMatchObject({
      result: null,
      changedTo: null,
      earlier,
    });
    await home.doc.set({ day: "2030-01-15", answers: 300 });
    await t.bench.ok(t.bench.answer(await t.bench.view(), "3"));
    expect((await read(round.id)).items[0]).toMatchObject({
      result: "knew",
      changedTo: "not_yet",
    });
    expect((await approve(round.id)).status).toBe(200);
    expect(await seen(NUMBER)).toMatchObject({ result: "not_yet" });
  });

  it("keeps every earlier go in sight", async () => {
    let round = await t.bench.openRound([NUMBER]);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    const results = { [NUMBER]: "not_yet" };
    await send(round.id, { redo: [NUMBER] }, { results });
    round = await t.bench.ok(t.bench.answer(await t.bench.view(), "3"));
    await send(round.id, { redo: [NUMBER] });
    round = await t.bench.ok(t.bench.answer(await t.bench.view(), "3"));
    expect((await read(round.id)).items[0]).toMatchObject({
      result: "learned",
      changedTo: null,
      earlier: [
        { result: "knew", changedTo: "not_yet" },
        { result: "learned", changedTo: null },
      ],
    });
  });

  it("puts back what they had if the day runs out first", async () => {
    let round = await t.bench.openRound([NUMBER, OPEN]);
    round = await playOut(round, { dontKnow: true });
    await send(round.id, { redo: [NUMBER, OPEN] });
    round = await t.bench.view();
    await home.doc.set({ day: "2030-01-15", answers: 300 });
    round = await t.bench.ok(t.bench.answer(round, "3"));
    expect(round.status).toBe("waiting");
    expect((await read(round.id)).items).toMatchObject([
      { result: "not_yet", isRedo: false },
      { result: "not_yet", isRedo: false },
    ]);
  });

  it("is a first go for a question that was never asked", async () => {
    let round = await t.bench.openRound([NUMBER]);
    await home.doc.set({ day: "2030-01-15", answers: 300 });
    await t.bench.ok(t.bench.answer(round, "3"));
    t.bench.pass(DAY);
    await send(round.id, { redo: [NUMBER] });
    round = await t.bench.view();
    expect(round.ask!.say).toBe(questionById(NUMBER)!.say);
    await t.bench.ok(t.bench.answer(round, "3"));
    expect((await read(round.id)).items[0].result).toBe("knew");
  });

  it.each([[[]], [[NUMBER, NUMBER]], [[READ]], [["nonsense"]]])(
    "refuses to pick %j",
    async (redo) => {
      const start = await t.bench.openRound([NUMBER]);
      await t.bench.ok(t.bench.answer(start, "3"));
      expect((await send(start.id, { redo })).status).toBe(400);
      expect((await t.bench.view()).status).toBe("waiting");
    }
  );
});

describe("reading and deleting", () => {
  it("lists rounds by how they stand", async () => {
    const one = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(one, "3"));
    const list = async (query: string) =>
      (await t.bench.parent("GET", `/parent/rounds${query}`)).body.rounds.map(
        ({ id }: { id: string }) => id
      );
    expect(await list("")).toEqual([one.id]);
    expect(await list("?status=approved")).toEqual([]);
    await approve(one.id);
    expect(await list("?status=approved")).toEqual([one.id]);
    expect(await list("?status=waiting")).toEqual([]);
    // One being played, and one sent back, so they can be opened and deleted.
    const two = await t.bench.openRound([NUMBER]);
    expect(await list("?status=open")).toEqual([two.id]);
    expect(await list("?status=redo")).toEqual([]);
    await t.bench.ok(t.bench.answer(two, "3"));
    await send(two.id, { redo: [NUMBER] });
    expect(await list("?status=open")).toEqual([]);
    expect(await list("?status=redo")).toEqual([two.id]);
    for (const status of ["open", "redo"]) {
      const path = `/parent/rounds?status=${status}`;
      expect((await t.bench.ipad("GET", path)).status).toBe(403);
      expect((await t.bench.call("GET", path)).status).toBe(401);
    }
    await t.bench.parent("DELETE", `/parent/rounds/${two.id}`);
    expect(await list("?status=redo")).toEqual([]);
    const bad = await t.bench.parent("GET", "/parent/rounds?status=all");
    expect(bad.status).toBe(400);
  });

  it("plays a recording for 30 days, even if the bucket still has it", async () => {
    const start = await t.bench.openRound([NUMBER]);
    const clip = wav(2);
    const round = await t.bench.ok(t.bench.answer(start, clip));
    const [record] = (await read(round.id)).answers;
    const play = () => t.bench.parent("GET", `/parent/audio/${record.id}`);
    const now = await play();
    expect(now.status).toBe(200);
    const { files } = t.bench.clips;
    const [[path, kept]] = Array.from(files);
    files.delete(path);
    expect((await play()).status).toBe(404);
    files.set(path, kept);
    expect(now.headers["Content-Type"]).toBe("audio/wav");
    expect(clip.equals(now.body)).toBe(true);
    t.bench.pass(30 * DAY + 1);
    expect((await play()).status).toBe(410);
    expect((await read(round.id)).answers[0]).toMatchObject({
      clip: "gone",
      words: "three",
    });
    expect(t.bench.clips.files.size).toBe(1);
    const none = await t.bench.parent("GET", "/parent/audio/no-such-answer-1");
    expect(none.status).toBe(404);
  });

  it("deletes a round with its answers and recordings, and no other", async () => {
    const other = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(other, wav(1)));
    const round = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(round, wav(1)));
    const gone = await t.bench.parent("DELETE", `/parent/rounds/${round.id}`);
    expect(gone.status).toBe(200);
    expect(await dbCounts()).toMatchObject({ rounds: 1, answers: 1 });
    expect(Array.from(t.bench.clips.files.keys())).toEqual([
      expect.stringContaining(`/${other.id}/`),
    ]);
  });

  it("deletes a child and everything of theirs, again if cut short", async () => {
    const round = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(round, wav(1)));
    await approve(round.id);
    const { list } = t.bench.clips;
    t.bench.clips.list = async () => {
      throw new Error("the bucket is away");
    };
    const remove = () => t.bench.parent("DELETE", `/parent/kids/${KID}`);
    expect((await remove()).status).toBe(500);
    // The iPad has lost them already. The parent can still ask again.
    expect((await t.bench.ipad("GET", "/kids")).body.kids).toEqual([]);
    const { body } = await t.bench.parent("GET", "/parent/kids");
    expect(body.kids).toMatchObject([{ id: KID, isDeleting: true }]);
    t.bench.clips.list = list;
    expect((await remove()).status).toBe(200);
    expect(t.bench.clips.files.size).toBe(0);
    expect(await dbCounts()).toEqual({
      kids: 0,
      rounds: 0,
      answers: 0,
      seen: 0,
    });
    expect((await remove()).status).toBe(200);
  });

  it("still lists a round whose deleting was cut short, to ask again", async () => {
    const round = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(round, wav(1)));
    const { list } = t.bench.clips;
    t.bench.clips.list = async () => {
      throw new Error("the bucket is away");
    };
    const path = `/parent/rounds/${round.id}`;
    expect((await t.bench.parent("DELETE", path)).status).toBe(500);
    expect(await t.bench.view()).toBeNull();
    const { body } = await t.bench.parent("GET", "/parent/rounds");
    expect(body.rounds).toMatchObject([{ id: round.id, isDeleting: true }]);
    t.bench.clips.list = list;
    expect((await t.bench.parent("DELETE", path)).status).toBe(200);
    expect(await dbCounts()).toMatchObject({ rounds: 0, answers: 0 });
  });

  it("adds and changes a child", async () => {
    const fields = { name: " Marigold ", color: "pink", levels: levelsAt(5) };
    const add = await t.bench.parent("POST", "/parent/kids", fields);
    expect(add.status).toBe(200);
    const path = `/parent/kids/${add.body.id}`;
    await t.bench.parent("PATCH", path, {
      color: "blue",
      levels: { fractions: null },
    });
    const { body } = await t.bench.parent("GET", "/parent/kids");
    expect(body.kids).toContainEqual({
      id: add.body.id,
      name: "Marigold",
      color: "blue",
      levels: { ...levelsAt(5), fractions: null },
      focus: [],
      moves: [
        {
          skill: "fractions",
          from: 5,
          to: null,
          at: t.bench.time,
          by: "grown_up",
        },
      ],
      createdAt: t.bench.time,
      isDeleting: false,
    });
    for (const bad of [
      { color: "#fff" },
      { levels: { fractions: 7 } },
      { levels: { juggling: 1 } },
      { roundId: "x" },
    ]) {
      expect((await t.bench.parent("PATCH", path, bad)).status).toBe(400);
    }
    const part = { ...fields, levels: { fractions: 1 } };
    const missing = await t.bench.parent("POST", "/parent/kids", part);
    expect(missing.status).toBe(400);
    const nobody = await t.bench.parent("PATCH", "/parent/kids/nobody", {});
    expect(nobody.status).toBe(404);
  });

  it("shows the parent every question", async () => {
    const { body } = await t.bench.parent("GET", "/parent/questions");
    expect(body.questions.length).toBeGreaterThan(16);
  });
});
