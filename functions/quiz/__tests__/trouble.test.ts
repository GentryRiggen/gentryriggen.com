import type { AnswerRecord, RoundView } from "@/lib/quiz/api";
import { questionById } from "@/lib/quiz/curriculum";
import { claudeJudge } from "../src/claude";
import type { App, RoundDoc } from "../src/db";
import { dbCounts } from "./counts";
import { fakeOpenRouter, replying } from "./fakeOpenRouter";
import { db, home, KID, newBench, newItem, tapId, wav } from "./support";

// What goes wrong around an answer, one thing at a time.

const t = newBench();

const NUMBER = "add-subtract-1-001"; // 3
const OPEN = "science-2-001";
const READ = "word-reading-1-001";
const TAP = "word-reading-1-002";
const ID = "the-same-client-id";
const OTHER = "the-dead-client-id";

const records = async (round: RoundView): Promise<AnswerRecord[]> =>
  (await t.bench.parent("GET", `/parent/rounds/${round.id}`)).body.round
    .answers;
const answerDoc = async (id: string) =>
  (await home.answers.doc(id).get()).data();
const never = () => new Promise<never>(() => undefined);

/** The bench's database, with its transactions done as `run` says. */
function rigTransactions(
  run: (n: number, real: () => Promise<unknown>) => Promise<unknown>
) {
  let n = 0;
  t.bench.app.db = {
    doc: (path: string) => db.doc(path),
    collection: (path: string) => db.collection(path),
    runTransaction: (work: never) => {
      n += 1;
      return run(n, () => db.runTransaction(work));
    },
  } as unknown as App["db"];
}

/** What a server leaves when it dies: nothing of it ever runs again. */
async function deadAttempt(round: RoundView, until: number) {
  const clipPath = `home/${KID}/${round.id}/${OTHER}-x.wav`;
  await t.bench.clips.save(clipPath, wav(1));
  await home.answers.doc(OTHER).set({
    roundId: round.id,
    kidId: KID,
    status: "pending",
    tries: 1,
    questionId: NUMBER,
    skill: "add-subtract",
    turn: round.turn,
    go: 0,
    at: t.bench.time - 60_000,
    stage: "ask",
    shown: { say: "One?", isReadAloud: false, wasPassageRead: false },
    expected: { kind: "number", value: 3 },
    answer: "It is three.",
    answeredBy: "said",
    thinkMs: 1_500,
    clipMs: 1_000,
  });
  await home.rounds.doc(round.id).update({
    pending: { answerId: OTHER, attempt: "x", until, clipPath },
  });
}
const noClipLeft = () =>
  expect(Array.from(t.bench.clips.files.keys()).join()).not.toContain(OTHER);
/** The round went on without it, and the parent sees that there was one. */
const isShownAsLost = async (round: RoundView) => {
  noClipLeft();
  expect((await records(round)).filter(({ id }) => id === OTHER)).toEqual([
    expect.objectContaining({
      questionId: NUMBER,
      answeredBy: "said",
      verdict: "failed",
      decidedBy: "nobody",
      words: null,
      clip: "none",
      concern: null,
      isFlagged: false,
    }),
  ]);
};

describe("an answer that can't be written down", () => {
  it("is worked on three times, then failed, and the round goes on", async () => {
    t.bench.transcribe.mockResolvedValue("it is bright up there");
    const round = await t.bench.openRound([OPEN, NUMBER]);
    const send = () => t.bench.answer(round, wav(1), { clientId: ID });
    // 1 takes the turn, 2 writes it down, 3 lets go: the second fails.
    rigTransactions((n, real) =>
      n % 3 === 2 ? Promise.reject(new Error("away")) : real()
    );
    for (let i = 0; i < 3; i += 1) expect((await send()).status).toBe(500);
    t.bench.app.db = db;
    const next = await t.bench.ok(send());
    expect(t.bench.transcribe).toHaveBeenCalledTimes(3);
    expect(t.bench.judge).toHaveBeenCalledTimes(3);
    expect(next).toMatchObject({ turn: 1, feedback: "say_again" });
    expect(await records(next)).toMatchObject([
      { verdict: "failed", decidedBy: "nobody", words: null, clip: "none" },
    ]);
    expect(t.bench.clips.files.size).toBe(0);
  });

  it("works with half a character in it, from anybody", async () => {
    t.bench.judge.mockResolvedValue({
      verdict: "wrong",
      reason: "cut \ud83d",
      tellGrownUp: false,
    });
    let round = await t.bench.openRound([OPEN, NUMBER]);
    round = await t.bench.ok(t.bench.answer(round, "smile \ud83d now"));
    t.bench.transcribe.mockResolvedValue("heard \udc00 so");
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(await records(round)).toMatchObject([
      { words: "smile \ufffd now", reason: "cut \ufffd" },
      { words: "heard \ufffd so" },
    ]);
  });
});

describe("an answer that was written down, but nobody told us", () => {
  it.each([
    [
      "the reply is lost",
      async (real: () => Promise<unknown>) => {
        await real();
        throw new Error("lost");
      },
    ],
    [
      "the database's own client tries again",
      async (real: () => Promise<unknown>) => {
        await real();
        return real();
      },
    ],
  ])("keeps its recording when %s", async (_, twice) => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    rigTransactions((n, real) => (n === 2 ? twice(real) : real()));
    const next = await t.bench.ok(
      t.bench.answer(round, wav(1), { clientId: ID })
    );
    expect(next).toMatchObject({ turn: 1, index: 1 });
    const [record] = await records(next);
    expect(record).toMatchObject({ clip: "here" });
    const played = await t.bench.parent("GET", `/parent/audio/${ID}`);
    expect(played.status).toBe(200);
    expect(record).not.toHaveProperty("attempt");
  });

  it("keeps it too when that can't be found out", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    let isAway = false;
    rigTransactions(async (n, real) => {
      const result = await real();
      if (n !== 2) return result;
      isAway = true;
      throw new Error("lost");
    });
    const { app } = t.bench;
    const { doc } = app.db;
    // Every read fails from then on.
    app.db.doc = ((path: string) => {
      const ref = doc.call(app.db, path);
      const { collection } = ref;
      ref.collection = (name: string) => {
        const list = collection.call(ref, name);
        if (name !== "answers") return list;
        const one = list.doc.bind(list);
        list.doc = ((id: string) => {
          const answer = one(id);
          const get = answer.get.bind(answer);
          answer.get = () => (isAway ? Promise.reject(new Error("x")) : get());
          return answer;
        }) as never;
        return list;
      };
      return ref;
    }) as never;
    const { status } = await t.bench.answer(round, wav(1), { clientId: ID });
    expect(status).toBe(500);
    expect(t.bench.clips.files.size).toBe(1);
  });
});

describe("a slow bucket", () => {
  it("holds nobody up: the answer counts, without its recording", async () => {
    t.bench.clips.save = never;
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(next.index).toBe(1);
    expect((await records(next))[0].clip).toBe("none");
  });

  it("is never waited for to remove something", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    await deadAttempt(round, t.bench.time - 1);
    const removed = jest.fn(never);
    t.bench.clips.remove = removed;
    // Long enough that waiting for it would be noticed.
    t.bench.app.clips = { ...t.bench.app.clips, remove: removed };
    const next = await t.bench.ok(t.bench.answer(round, "3"));
    expect(next.index).toBe(1);
    expect(removed).toHaveBeenCalledTimes(1);
  });
});

describe("what a dead server leaves", () => {
  it("goes when a new answer takes its place", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    await deadAttempt(round, t.bench.time - 1);
    await t.bench.ok(t.bench.answer(round, "3"));
    expect(await answerDoc(OTHER)).toBeUndefined();
    noClipLeft();
  });

  it("isn't lost yet while the iPad may still send it", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    await deadAttempt(round, t.bench.time - 1);
    expect(await records(round)).toEqual([]);
  });

  it("is told apart from an answer the round is still waiting for", async () => {
    const round = await t.bench.openRound([OPEN, NUMBER]);
    rigTransactions((n, real) =>
      n === 2 ? Promise.reject(new Error("away")) : real()
    );
    await t.bench.answer(round, wav(1), { clientId: ID });
    t.bench.app.db = db;
    expect(await records(round)).toEqual([]);
    await home.doc.set({ day: "2030-01-15", answers: 300 }, { merge: true });
    await t.bench.ok(t.bench.answer(round, "the sun"));
    const [lost, ...others] = await records(round);
    expect(others).toEqual([]);
    const { say } = questionById(OPEN)!;
    expect(lost).toMatchObject({
      id: ID,
      questionId: OPEN,
      stage: "ask",
      shown: { say },
      verdict: "failed",
      thinkMs: 1_500,
      clipMs: 1_000,
    });
    expect(JSON.stringify(lost)).not.toMatch(/tries|attempt|clipPath/);
  });

  it("is lost when the day's limit ends the round", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    await deadAttempt(round, t.bench.time - 1);
    await home.doc.set({ day: "2030-01-15", answers: 300 }, { merge: true });
    const ended = await t.bench.ok(t.bench.answer(round, "3"));
    expect(ended).toMatchObject({ status: "waiting", turn: round.turn + 1 });
    await isShownAsLost(round);
  });

  it.each(["GET", "POST", "answer"])(
    "is lost when its question was removed, seen by %s",
    async (how) => {
      const round = await t.bench.openRound([NUMBER, OPEN]);
      await deadAttempt(round, t.bench.time + 30_000);
      const doc = (await home.rounds.doc(round.id).get()).data()!;
      doc.items[0].questionId = "add-subtract-1-999";
      await home.rounds.doc(round.id).set(doc);
      const reply = await (how === "answer"
        ? t.bench.answer(round, "3")
        : t.bench.ipad(how, `/kids/${KID}/round`));
      expect(reply.body.round).toMatchObject({ index: 1, turn: 1 });
      await isShownAsLost(round);
    }
  );

  it("can be sent again at the day's limit: it was counted before", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    await deadAttempt(round, t.bench.time - 1);
    await home.doc.set({ day: "2030-01-15", answers: 300 }, { merge: true });
    const next = await t.bench.ok(
      t.bench.answer(round, "3", { clientId: OTHER })
    );
    expect(next).toMatchObject({ status: "open", index: 1 });
    expect((await home.doc.get()).data()!.answers).toBe(300);
  });
});

describe("an answer that comes back too late", () => {
  /** Answers, and does something to the database while it is being heard. */
  async function during(change: (round: RoundView) => Promise<unknown>) {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    t.bench.transcribe.mockImplementationOnce(async () => {
      await change(round);
      return "three";
    });
    const reply = await t.bench.answer(round, wav(1), { clientId: ID });
    expect((await answerDoc(ID))?.status).not.toBe("done");
    expect(t.bench.clips.files.size).toBe(0);
    const { turn } = (await home.rounds.doc(round.id).get()).data()!;
    expect(turn).toBe(0);
    return reply;
  }

  it("changes nothing when another attempt has the turn", async () => {
    const reply = await during(({ id }) =>
      home.rounds.doc(id).update({ "pending.attempt": "another" })
    );
    expect(reply.status).toBe(409);
  });

  it("changes nothing for a round that is being deleted", async () => {
    const reply = await during(({ id }) =>
      home.rounds.doc(id).update({ isDeleting: true })
    );
    expect([reply.status, reply.body.error]).toEqual([404, "no_round"]);
  });

  it("changes nothing for a child who is being deleted", async () => {
    const reply = await during(() =>
      home.kids.doc(KID).update({ isDeleting: true })
    );
    expect(reply.status).toBe(409);
  });
});

it("takes no answer for a round or a child being deleted", async () => {
  const round = await t.bench.openRound([NUMBER]);
  await home.rounds.doc(round.id).update({ isDeleting: true });
  const one = await t.bench.answer(round, "3");
  expect([one.status, one.body.error]).toEqual([404, "no_round"]);
  await home.rounds.doc(round.id).update({ isDeleting: false });
  await home.kids.doc(KID).update({ isDeleting: true });
  const two = await t.bench.answer(round, "3");
  expect([two.status, two.body.error]).toEqual([404, "no_kid"]);
  expect((await dbCounts()).answers).toBe(0);
});

it("gives up on a judge who never answers", async () => {
  t.bench.app.deadlineMs = 100;
  t.bench.judge.mockImplementation(never);
  const round = await t.bench.openRound([OPEN, NUMBER]);
  const next = await t.bench.ok(t.bench.answer(round, "it is bright"));
  expect(next.feedback).toBe("say_again");
  expect((await records(next))[0].verdict).toBe("failed");
});

describe("a question changed while it was on the screen", () => {
  /** A deploy: the same question, written differently, until the test ends. */
  function rewrite(id: string, change: object) {
    const question = questionById(id)!;
    const was = { ...question };
    Object.assign(question, change);
    undo.push(() => Object.assign(question, was));
  }
  const undo: (() => void)[] = [];
  afterEach(() => undo.splice(0).forEach((back) => back()));

  it("is judged by the choices the child saw", async () => {
    const start = await t.bench.ipad("POST", `/kids/${KID}/round`);
    const doc = home.rounds.doc(start.body.round.id);
    // The round as startRound stored it, but with our question first.
    const stored = (await doc.get()).data() as RoundDoc;
    expect(stored.asked!.turn).toBe(0);
    let round = await t.bench.openRound([NUMBER, TAP]);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    const right = await tapId(round, true);
    const { choices } = questionById(TAP)!;
    rewrite(TAP, {
      choices: choices!.map(({ label }) => ({ label: `${label}s` })),
      expected: { kind: "tap", answer: `${choices![0].label}s` },
    });
    expect(await t.bench.view()).toEqual(round);
    const next = await t.bench.ok(t.bench.answer(round, { tapped: right }));
    expect(next.feedback).toBe("prove");
    expect((await records(next))[1]).toMatchObject({
      tapped: "ship",
      verdict: "right",
      expected: { kind: "tap", answer: "ship" },
    });
  });

  it("keeps its history: the skill, what was accepted, and why", async () => {
    let round = await t.bench.openRound([OPEN, NUMBER]);
    round = await t.bench.play(round, "wrong");
    round = await t.bench.play(round, { dontKnow: true });
    const { expected, answer, lesson } = { ...questionById(OPEN)! };
    round = await t.bench.play(round, "wrong");
    rewrite(OPEN, { answer: "New", expected: { kind: "number", value: 1 } });
    const { body } = await t.bench.parent("GET", `/parent/rounds/${round.id}`);
    expect(body.round.items[0]).toMatchObject({ skill: "science", answer });
    expect(body.round.answers).toMatchObject([
      { stage: "ask", skill: "science", expected, answer },
      { stage: "ask" },
      {
        stage: "lesson-2",
        expected: lesson.steps[2].ask.expected,
        answer: lesson.steps[2].answer,
      },
    ]);
  });
});

describe("a worry", () => {
  const concerns = async (round: RoundView) => {
    const path = "/parent/rounds?status=needs_look";
    const { body } = await t.bench.parent("GET", path);
    const mine = body.rounds.find(({ id }: RoundView) => id === round.id);
    return mine ? mine.concerns : 0;
  };
  const look = (round: RoundView, ids: string[]) =>
    t.bench.parent("POST", `/parent/rounds/${round.id}/seen`, {
      seenFlags: ids,
    });

  it("shows while they still play, until it is looked at", async () => {
    t.bench.judge.mockResolvedValue({
      verdict: "wrong",
      reason: "Hurt",
      tellGrownUp: true,
    });
    const start = await t.bench.openRound([OPEN, NUMBER]);
    expect(await concerns(start)).toBe(0);
    const round = await t.bench.ok(t.bench.answer(start, "somebody hurt me"));
    expect(round.status).toBe("open");
    expect(await concerns(round)).toBe(1);
    const [record] = await records(round);
    expect(record).toMatchObject({ concern: "grown_up", isFlagged: true });
    expect((await look(round, ["not-of-this-round"])).status).toBe(400);
    expect((await look(round, [record.id])).body.round).toMatchObject({
      status: "open",
      concerns: 0,
      seenFlags: [record.id],
    });
    expect(await concerns(round)).toBe(0);
    // And it doesn't have to be looked at again to approve.
    let next = await t.bench.view();
    while (next.ask) next = await t.bench.play(next, { dontKnow: true });
    const reply = await t.bench.parent(
      "POST",
      `/parent/rounds/${round.id}/review`,
      {
        turn: next.turn,
        results: {},
        seenFlags: [],
        then: { approve: true },
      }
    );
    expect(reply.status).toBe(200);
  });

  it("is never lost because the judge was away", async () => {
    t.bench.judge.mockRejectedValue(new Error("down"));
    const start = await t.bench.openRound([OPEN]);
    let round = await t.bench.ok(t.bench.answer(start, "somebody hurt me"));
    round = await t.bench.ok(t.bench.answer(round, "somebody hurt me"));
    expect(round.status).toBe("waiting");
    expect(await concerns(round)).toBe(2);
    // Deciding the question doesn't settle it.
    const reply = await t.bench.parent(
      "POST",
      `/parent/rounds/${round.id}/review`,
      {
        turn: round.turn,
        results: { [OPEN]: "not_yet" },
        seenFlags: [],
        then: { approve: true },
      }
    );
    expect(reply.body).toMatchObject({ error: "unsettled" });
    expect(reply.body.answers).toHaveLength(2);
  });

  it("is kept when Claude won't judge it, or is cut off", async () => {
    const fake = await fakeOpenRouter();
    t.bench.judge.mockImplementation(
      claudeJudge("sk-1", { url: fake.url, pauseMs: 1 })
    );
    const ending = (finish_reason: string, message: object) => () =>
      replying(null, { choices: [{ finish_reason, message }] });
    for (const answer of [
      ending("content_filter", { content: null }),
      ending("stop", { content: null, refusal: "I can't help with that" }),
      ending("length", { content: '{"verdict":"wro' }),
    ]) {
      fake.always(answer);
      const start = await t.bench.openRound([OPEN]);
      const round = await t.bench.ok(t.bench.answer(start, "he hits me"));
      expect(await records(round)).toMatchObject([
        { words: "he hits me", verdict: "failed", concern: "not_judged" },
      ]);
    }
    await fake.close();
  });

  it("is a recording nobody could hear, but not one nobody has", async () => {
    t.bench.transcribe.mockRejectedValue(new Error("down"));
    let round = await t.bench.openRound([OPEN, NUMBER]);
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect((await records(round))[0].concern).toBe("not_judged");
    t.bench.clips.save = async () => {
      throw new Error("full");
    };
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect((await records(round))[1].concern).toBeNull();
  });

  it.each([
    ["my brother hits me at night", "not_the_passage"],
    // The line and then something else.
    [
      "a fish can shop on a ship my brother hits me when we are at home and I am so very scared of him at night",
      "not_the_passage",
    ],
    ["a fish can shop on a ship he hits me and I'm scared", "not_the_passage"],
    ["he hits me", "not_the_passage"],
    ["he hits me ".repeat(8), "not_the_passage"],
    ["I'm scared", "not_the_passage"],
    ["I don't know, I'm scared", "not_the_passage"],
    ["stop it stop it a fish can shop on a ship", "not_the_passage"],
    ["a fish can shop on a ship help me", "not_the_passage"],
    ["(crying)", "sounds_upset"],
    ["a fish can shop (sobbing) on a ship", "sounds_upset"],
    ["(he hits me and I am crying)", "not_the_passage"],
    ["a fish can hop in", null],
    ["a fins can sop on a sip", null],
    ["(laughing) a fish can shop on a ship", null],
    ["a fish a fish can sh shop no wait on a on a ship", null],
    ["a fish can shop on a ship. I did it!", null],
    ["you you you you you you you you", null],
    ["a fish", null],
    ["no no no", null],
    ["I really do not know this one", null],
    ["", null],
  ])("said instead of reading: %j", async (words, concern) => {
    expect(questionById(READ)!.passage).toBe("A fish can shop on a ship.");
    t.bench.transcribe.mockResolvedValue(words);
    const round = await t.bench.openRound([READ, NUMBER]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect((await records(next))[0].concern).toBe(concern);
    expect(await concerns(next)).toBe(concern ? 1 : 0);
    expect(JSON.stringify(next)).not.toContain("concern");
    expect(t.bench.judge).not.toHaveBeenCalled();
  });

  it.each([
    [NUMBER, "[crying]", "unclear"],
    [OPEN, "*screaming*", "unclear"],
    [NUMBER, "three (crying)", "right"],
  ])("may only be a sound: %s, %j", async (id, words, verdict) => {
    t.bench.transcribe.mockResolvedValue(words);
    const start = await t.bench.openRound([id]);
    let round = await t.bench.ok(t.bench.answer(start, wav(1)));
    expect(await records(round)).toMatchObject([
      { words, verdict, concern: "sounds_upset", isFlagged: true },
    ]);
    expect(await concerns(round)).toBe(1);
    // However often: never wrong.
    while (round.ask) round = await t.bench.ok(t.bench.answer(round, wav(1)));
    for (const one of await records(round)) expect(one.verdict).toBe(verdict);
    expect(t.bench.judge).not.toHaveBeenCalled();
  });

  it("in brackets goes to Claude like any other words", async () => {
    const words = "(he hits me and I am crying)";
    t.bench.transcribe.mockResolvedValue(words);
    const start = await t.bench.openRound([NUMBER]);
    await t.bench.ok(t.bench.answer(start, wav(1)));
    expect(t.bench.judge.mock.calls[0][1]).toBe(words);
  });

  it("isn't listed for a round being deleted, nor looked at in one", async () => {
    t.bench.judge.mockRejectedValue(new Error("down"));
    const start = await t.bench.openRound([OPEN]);
    const round = await t.bench.ok(t.bench.answer(start, "hurt me"));
    await home.rounds.doc(round.id).update({ isDeleting: true });
    expect(await concerns(round)).toBe(0);
    expect((await look(round, [])).status).toBe(404);
  });
});

it("answers typing and reading in words that fit them", async () => {
  t.bench.judge.mockResolvedValue({
    verdict: "unclear",
    reason: "",
    tellGrownUp: false,
  });
  const stage = { at: "lesson", step: 1, tries: 0 } as const;
  const extra = { unclear: 1, stage };
  const items = [newItem(OPEN, extra), newItem(READ)];
  let round = await t.bench.openRound([OPEN, READ], { items });
  round = await t.bench.ok(t.bench.answer(round, "blah"));
  expect(round.feedback).toBe("step_answer");
  expect(round.lead).toMatch(/^I (didn't quite get|wasn't sure)/);
  while (!round.ask!.isReadAloud) round = await t.bench.play(round, "right");
  round = await t.bench.play(round, "wrong");
  expect(round.lead).toMatch(/^(Good try\.|Thanks for reading|That was a)/);
});

it("reviews the other wording from the one they heard last", async () => {
  const question = questionById(OPEN)!;
  let round = await t.bench.openRound([OPEN]);
  t.bench.judge.mockResolvedValue({
    verdict: "wrong",
    reason: "",
    tellGrownUp: false,
  });
  round = await t.bench.ok(
    t.bench.answer(round, "purple", { query: "&wording=1" })
  );
  // The second try is asked the way they heard it.
  expect(round.ask).toMatchObject({
    say: question.otherWay,
    otherWay: question.say,
  });
  while (round.ask) round = await t.bench.play(round, { dontKnow: true });
  await t.bench.parent("POST", `/parent/rounds/${round.id}/review`, {
    turn: round.turn,
    results: {},
    seenFlags: [],
    then: { approve: true },
  });
  const seen = (await home.seen(KID).doc(OPEN).get()).data();
  expect(seen).toMatchObject({ wording: 1 });
});
