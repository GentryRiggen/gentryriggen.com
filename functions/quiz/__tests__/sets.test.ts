import type { AnswerRecord, RoundView, TryState } from "@/lib/quiz/api";
import { ownCard, type ParentSet, type SetCard } from "@/lib/quiz/sets";
import type { StoredItem } from "../src/db";
import { nameOutOf } from "../src/nameOut";
import { home, KID, levelsAt, NAME, newBench } from "./support";

const t = newBench();

const ID = "lighthouse000001";
const OTHER = "kid-two-00000002";
const DAY = 24 * 60 * 60 * 1000;

const WHY = ownCard("Why is the light up high?", "So ships can see it.");
const WHO = ownCard("Who kept the light?", "A keeper.");
const LEGS = ownCard("How many legs do three gulls have?", "6");
const PICK: SetCard = {
  ...ownCard("Is a gull a bird, a fish or a boat?", "A bird."),
  otherWay: "A gull is one of these three. Which?",
  expected: { kind: "tap", answer: "a bird" },
  choices: [{ label: "a bird" }, { label: "a fish" }, { label: "a boat" }],
};
const nth = (n: number) => `set-${ID}-${n}`;

const save = (more: object = {}, id = ID) =>
  t.bench.parent("POST", `/parent/sets/${id}`, {
    version: 0,
    title: "Lighthouses",
    topic: "",
    kidIds: [KID],
    questions: [WHY, LEGS],
    ...more,
  });
const saved = async (more?: object, id?: string): Promise<ParentSet> => {
  const { status, body } = await save(more, id);
  expect([status, body.error]).toEqual([200, undefined]);
  return body.set;
};
const start = (set = ID, kidId = KID) =>
  t.bench.ipad("POST", `/kids/${kidId}/round`, { set });
const invites = async (kidId = KID) =>
  (await t.bench.ipad("GET", `/kids/${kidId}/round`)).body.sets;
const itemsOf = async ({ id }: RoundView): Promise<StoredItem[]> =>
  (await home.rounds.doc(id).get()).data()!.items;
const read = async (id: string) =>
  (await t.bench.parent("GET", `/parent/rounds/${id}`)).body.round;
const approve = async (id: string) => {
  const { turn } = (await home.rounds.doc(id).get()).data()!;
  return t.bench.parent("POST", `/parent/rounds/${id}/review`, {
    turn,
    results: {},
    seenFlags: [],
    then: { approve: true },
  });
};
const known = async (kidId = KID) =>
  (await home.seen(kidId).get()).docs.map(({ id }) => id).sort();
const addSky = () =>
  home.kids.doc(OTHER).set({
    name: "Sky",
    color: "teal",
    levels: levelsAt(1),
    createdAt: t.bench.time,
    roundId: null,
  });

describe("a set in a round", () => {
  it("is played from start to finish, and lands with the grown-up", async () => {
    await saved({ questions: [WHY, LEGS, PICK] });
    expect(await invites()).toEqual([
      { id: ID, title: "Lighthouses", left: 3 },
    ]);
    const reply = await start();
    expect(reply.status).toBe(200);
    let round: RoundView = reply.body.round;
    expect(round.ask!.say).toBe(WHY.say);
    // They are in the middle of it, so there is nothing to begin.
    expect(await invites()).toEqual([]);
    // An iPad never gets what counts, nor what is coming.
    expect(JSON.stringify(reply.body)).not.toContain("ships can see");
    const items = await itemsOf(round);
    expect(items.map(({ skill, own }) => [skill, own?.set])).toEqual(
      Array(3).fill([null, { id: ID, title: "Lighthouses" }])
    );

    // Missed twice: the answer, and once more.
    round = await t.bench.play(round, "wrong");
    expect(round.feedback).toBe("hint");
    expect(round.lead).toContain(WHY.hint);
    round = await t.bench.play(round, "wrong");
    expect(round.feedback).toBe("answer");
    expect(round.lead).toContain(WHY.answer);
    round = await t.bench.play(round, "right");
    // Nobody knows: straight to the answer, and still not.
    expect(round.ask!.say).toBe(LEGS.say);
    round = await t.bench.play(round, { dontKnow: true });
    expect(round.feedback).toBe("answer");
    round = await t.bench.play(round, "wrong");
    // Known at once, by a tap.
    expect(round.ask!.isTap).toBe(true);
    round = await t.bench.play(round, "right");
    expect(round.ask).toBeNull();
    expect((await itemsOf(round)).map(({ stage }) => stage)).toEqual([
      { at: "done", result: "learned" },
      { at: "done", result: "not_yet" },
      { at: "done", result: "knew" },
    ]);

    const seen = await read(round.id);
    expect(seen.items).toMatchObject([
      { skill: null, set: { id: ID, title: "Lighthouses" }, about: WHY.about },
      { result: "not_yet", answer: "6" },
      { result: "knew" },
    ]);
    expect(
      seen.answers.map(({ stage, verdict }: AnswerRecord) => [stage, verdict])
    ).toEqual([
      ["ask", "wrong"],
      ["ask", "wrong"],
      ["recall", "right"],
      ["ask", "dont_know"],
      ["recall", "wrong"],
      ["ask", "right"],
    ]);
    // Until it is gone through, what they did counts already.
    expect((await invites())[0].left).toBe(0);
    expect((await approve(round.id)).status).toBe(200);
    expect(await known()).toEqual([nth(1), nth(2), nth(3)]);
    t.bench.pass(DAY);
    expect((await invites())[0].left).toBe(1);
    const again = (await start()).body.round;
    expect((await itemsOf(again))[0]).toMatchObject({
      questionId: nth(2),
      wording: 1,
    });
  });

  it("asks the judge with the grown-up's key, and nobody's name", async () => {
    const say = `Why did ${NAME} like the light?`;
    await saved({ questions: [ownCard(say, `${NAME} could see far.`)] });
    let round: RoundView = (await start()).body.round;
    // On the iPad and with the grown-up it is as they wrote it.
    expect(round.ask!.say).toBe(say);
    round = await t.bench.play(round, "right");
    const [ask, , names] = t.bench.judge.mock.calls[0];
    expect(JSON.stringify(ask)).not.toContain(NAME);
    expect(ask.expected).toMatchObject({ kind: "phrase" });
    expect(names).toContain(NAME);
    expect((await read(round.id)).answers[0].shown.say).toBe(say);
  });

  it("keeps the round they are in as it was, whatever happens to the set", async () => {
    await saved();
    let round: RoundView = (await start()).body.round;
    await saved({ version: 1, questions: [WHO], title: "Keepers" });
    await t.bench.parent("DELETE", `/parent/sets/${ID}`);
    expect((await t.bench.view()).ask!.say).toBe(WHY.say);
    round = await t.bench.play(round, "right");
    round = await t.bench.ok(t.bench.answer(round, "6"));
    expect(round.ask).toBeNull();
    const seen = await read(round.id);
    expect(seen.items[0].set.title).toBe("Lighthouses");
    // Nothing is written about a set that is gone.
    expect((await approve(round.id)).status).toBe(200);
    expect(await known()).toEqual([]);
  });

  it("never ends with Dunno's own work, however much they knew", async () => {
    await saved({ questions: [LEGS, PICK] });
    let round: RoundView = (await start()).body.round;
    expect(round).toMatchObject({ total: 2, index: 0 });
    round = await t.bench.ok(t.bench.answer(round, "6"));
    expect(round).toMatchObject({ total: 2, index: 1 });
    round = await t.bench.play(round, "right");
    // Over, with nothing after the last of the two.
    expect(round).toMatchObject({ status: "waiting", total: 2, index: 2 });
    expect(round.ask).toBeNull();
    expect(round.check).toBeUndefined();
    expect((await home.rounds.doc(round.id).get()).data()!.finale).toBe(
      undefined
    );
    expect((await read(round.id)).check).toBeUndefined();
  });

  it("writes nothing down about a question that was dropped since", async () => {
    const { questions } = await saved();
    let round: RoundView = (await start()).body.round;
    round = await t.bench.play(round, "right");
    round = await t.bench.ok(t.bench.answer(round, "6"));
    // One is left out, and the other asks something else now.
    const legs = { ...questions[1], answer: "8", say: "And four gulls?" };
    await saved({ version: 1, questions: [legs, WHO] });
    expect((await approve(round.id)).status).toBe(200);
    expect(await known()).toEqual([]);
  });

  it("doesn't make them know it by asking twice in one evening", async () => {
    await saved({ questions: [LEGS] });
    let round: RoundView = (await start()).body.round;
    round = await t.bench.play(round, { dontKnow: true });
    round = await t.bench.play(round, "wrong");
    expect((await itemsOf(round))[0].stage).toMatchObject({
      result: "not_yet",
    });
    const again: RoundView = (await start()).body.round;
    await t.bench.ok(t.bench.answer(again, "6"));
    expect((await itemsOf(again))[0].stage).toMatchObject({
      result: "learned",
    });
  });

  it("can be sent back for another go", async () => {
    await saved();
    let round: RoundView = (await start()).body.round;
    round = await t.bench.play(round, { dontKnow: true });
    round = await t.bench.play(round, { dontKnow: true });
    round = await t.bench.ok(t.bench.answer(round, "6"));
    const { turn } = (await home.rounds.doc(round.id).get()).data()!;
    const sent = await t.bench.parent(
      "POST",
      `/parent/rounds/${round.id}/review`,
      { turn, results: {}, seenFlags: [], then: { redo: [nth(1)] } }
    );
    expect(sent.status).toBe(200);
    round = await t.bench.view();
    expect(round.ask!.say).toBe(WHY.otherWay);
    round = await t.bench.play(round, "right");
    expect((await read(round.id)).items[0].result).toBe("learned");
  });

  it("is only for the child it was given to", async () => {
    await addSky();
    await saved();
    expect(await invites(OTHER)).toEqual([]);
    for (const reply of [
      await start(ID, OTHER),
      await start("nosuchset0000001"),
    ]) {
      expect([reply.status, reply.body.error]).toEqual([409, "no_questions"]);
    }
    expect((await start("../x")).status).toBe(400);
  });

  it("changes nothing for an iPad that sends no body, or an empty one", async () => {
    await saved();
    for (const body of [undefined, {}]) {
      const reply = await t.bench.ipad("POST", `/kids/${KID}/round`, body);
      expect(reply.status).toBe(200);
      const [item] = await itemsOf(reply.body.round);
      expect(item.own).toBeUndefined();
    }
  });
});

describe("saving a set", () => {
  it("makes a new version, and refuses to save over one", async () => {
    const first = await saved();
    expect(first).toMatchObject({ status: "given", version: 1 });
    const second = await saved({ version: 1, title: "The light" });
    expect(second).toMatchObject({ version: 2, title: "The light" });
    for (const version of [0, 1]) {
      expect((await save({ version })).body).toEqual({ error: "set_changed" });
    }
    const unknown = await save({ version: 1 }, "lighthouse000002");
    expect(unknown.body).toEqual({ error: "not_found" });
  });

  it("gives a question that asks something else a new id", async () => {
    const { questions } = await saved({ questions: [WHY, LEGS, WHO] });
    expect(questions.map(({ id }) => id)).toEqual([nth(1), nth(2), nth(3)]);
    for (const { id } of questions) {
      await home
        .seen(KID)
        .doc(id!)
        .set({
          questionId: id!,
          result: "knew",
          wording: 0,
          at: t.bench.time,
          dueAt: t.bench.time + DAY,
        });
    }
    const [why, legs] = questions;
    const next = await saved({
      version: 1,
      questions: [
        // New help is the same question. Another answer isn't.
        { ...why, hint: "Think of the sea." },
        { ...legs, ...{ answer: "8", expected: { kind: "number", value: 8 } } },
        WHO,
        // An id that was never one of ours, and one used twice.
        { ...PICK, id: "add-subtract-1-001" },
        why,
      ],
    });
    expect(next.questions.map(({ id }) => id)).toEqual(
      [1, 4, 5, 6, 7].map(nth)
    );
    expect(await known()).toEqual([nth(1)]);
    // Never one that was used before.
    const last = await saved({ version: 2, questions: [LEGS] });
    expect(last.questions[0].id).toBe(nth(8));
  });

  it("never brings back a draft that was deleted", async () => {
    const questions = [{ ...WHY, id: nth(1) }, WHO];
    expect((await save({ questions })).body).toEqual({ error: "not_found" });
    expect((await home.sets.get()).size).toBe(0);
  });

  it("refuses what no child should hear, or that isn't a question", async () => {
    for (const more of [
      { title: "" },
      { title: "x".repeat(41) },
      { title: "Fun 🎉" },
      { kidIds: [] },
      { kidIds: [KID, KID] },
      { questions: [] },
      { questions: Array(16).fill(WHY) },
      { questions: [{ ...WHY, say: "See www.a.test" }] },
      { questions: [{ ...WHY, answer: "a\nb" }] },
      { questions: [{ ...WHY, more: 1 }] },
      { questions: [{ ...PICK, choices: undefined }] },
      { questions: [{ ...WHY, choices: PICK.choices }] },
      { questions: [{ ...WHY, expected: { kind: "readAloud", text: "a" } }] },
    ]) {
      expect((await save(more)).status).toBe(400);
    }
    expect((await save({ kidIds: ["nobody"] })).body.error).toBe("no_kid");
    expect((await t.bench.ipad("GET", "/parent/sets")).status).toBe(403);
    expect((await home.sets.get()).size).toBe(0);
  });
});

describe("deleting", () => {
  it("takes a set and what is known of it, and nothing else", async () => {
    await saved();
    await saved({}, "lighthouse000002");
    const at = { result: "knew", wording: 0, at: 1, dueAt: 2 } as const;
    const ids = [nth(1), nth(12), "set-lighthouse000002-1", "science-2-001"];
    for (const questionId of ids) {
      await home
        .seen(KID)
        .doc(questionId)
        .set({ questionId, ...at });
    }
    const gone = () => t.bench.parent("DELETE", `/parent/sets/${ID}`);
    expect((await gone()).status).toBe(200);
    expect(await known()).toEqual(["science-2-001", "set-lighthouse000002-1"]);
    expect((await home.sets.get()).size).toBe(1);
    // Again is fine.
    expect((await gone()).status).toBe(200);
  });

  it("shows one whose deleting was cut short, and no child gets it", async () => {
    await saved();
    await home.sets.doc(ID).update({ isDeleting: true });
    const { sets } = (await t.bench.parent("GET", "/parent/sets")).body;
    expect(sets).toMatchObject([{ id: ID, isDeleting: true }]);
    expect(await invites()).toEqual([]);
    expect((await start()).status).toBe(409);
    expect((await save({ version: 1 })).status).toBe(404);
  });

  it("a child leaves the sets of the others, and takes their own", async () => {
    await addSky();
    await saved({ kidIds: [KID, OTHER] });
    await saved({}, "lighthouse000002");
    const { status } = await t.bench.parent("DELETE", `/parent/kids/${KID}`);
    expect(status).toBe(200);
    const { docs } = await home.sets.get();
    expect(docs.map((doc) => [doc.id, doc.data().kidIds])).toEqual([
      [ID, [OTHER]],
    ]);
  });
});

describe("a child who is deleted", () => {
  const gone = () => t.bench.parent("DELETE", `/parent/kids/${KID}`);
  const setNow = async (id = ID): Promise<ParentSet> =>
    (await t.bench.parent("GET", `/parent/sets/${id}`)).body.set;
  const GULL = ownCard(
    `What did ${NAME} see? ${NAME}'s gull was white.`,
    `${NAME} saw a gull.`
  );

  it("leaves no name in the sets of the others, whoever they were for", async () => {
    await addSky();
    await saved({
      title: `${NAME}'s trip`,
      topic: `What ${NAME.toLowerCase()} saw`,
      kidIds: [KID, OTHER],
      questions: [GULL, WHO],
    });
    await saved({ kidIds: [OTHER], questions: [GULL] }, "lighthouse000002");
    await saved({ kidIds: [OTHER], questions: [WHO] }, "lighthouse000003");
    expect((await gone()).status).toBe(200);

    const { docs } = await home.sets.get();
    expect(JSON.stringify(docs.map((doc) => doc.data()))).not.toMatch(
      new RegExp(NAME, "i")
    );
    const set = await setNow();
    expect(set).toMatchObject({
      title: "Someone's trip",
      topic: "What [name] saw",
      kidIds: [OTHER],
      // So that a phone with the old words can't save them again.
      version: 2,
    });
    expect(set.questions[0]).toMatchObject({
      id: nth(1),
      say: "What did someone see? Someone's gull was white.",
      answer: "Someone saw a gull.",
      doubt: expect.stringMatching(/a child who was deleted/),
    });
    expect(set.questions[1].doubt).toBeUndefined();
    expect((await setNow("lighthouse000003")).version).toBe(1);

    // Nobody is asked what no grown-up has read as it is now.
    expect(await invites(OTHER)).toMatchObject([{ left: 1 }, { left: 1 }]);
    expect((await start("lighthouse000002", OTHER)).status).toBe(409);
    const read = set.questions.map((one) => ({ ...one, doubt: undefined }));
    const { title } = set;
    await saved({ version: 2, title, kidIds: [OTHER], questions: read });
    expect(await invites(OTHER)).toContainEqual({ id: ID, title, left: 2 });
  });

  it("asks the others only what a grown-up needn't read again", async () => {
    await addSky();
    await saved({ kidIds: [KID, OTHER], questions: [GULL, WHO] });
    await gone();
    const { round } = (await start(ID, OTHER)).body;
    expect((await itemsOf(round)).map(({ questionId }) => questionId)).toEqual([
      nth(2),
    ]);
  });

  it("leaves it in no round that is still to be judged", async () => {
    await addSky();
    await saved({ kidIds: [OTHER], questions: [GULL] });
    const { round } = (await start(ID, OTHER)).body;
    await gone();
    const now = (await t.bench.ipad("GET", `/kids/${OTHER}/round`)).body.round;
    expect(now).toMatchObject({ id: round.id, turn: round.turn });
    expect(now.ask.say).toBe("What did someone see? Someone's gull was white.");
    const stored = (await home.rounds.doc(round.id).get()).data();
    expect(JSON.stringify(stored)).not.toContain(NAME);
  });

  it("takes out names, and not the words they are spelled like", () => {
    const out = (text: string) => nameOutOf(text, ["Sky"]);
    expect(out("Why is the sky blue?")).toBe("Why is the sky blue?");
    expect(out("What did Sky say? “Sky was there.”")).toBe(
      "What did someone say? “Someone was there.”"
    );
    expect(out("Skyler and Sky’s hat")).toBe("Skyler and someone’s hat");
  });
});

describe("a child with another name", () => {
  const rename = (name: string, kidId = KID) =>
    t.bench.parent("PATCH", `/parent/kids/${kidId}`, { name });
  const ASKED = ownCard(`What did ${NAME} see?`, "She saw a gull by the sea.");

  it("has none of their names sent to Claude", async () => {
    await saved({ questions: [ASKED] });
    await rename("Robin");
    await rename("Wren");
    const { round } = (await start()).body;
    t.bench.transcribe.mockResolvedValue(`${NAME} and Robin saw Wren`);
    await t.bench.ok(
      t.bench.answer(round, { typed: `${NAME} and Robin saw Wren` })
    );
    const sent = JSON.stringify(t.bench.judge.mock.calls);
    expect(t.bench.judge).toHaveBeenCalled();
    expect(sent).toContain("What did [name] see?");
    expect(t.bench.judge.mock.calls[0][2]).toEqual(["Wren", "Robin", NAME]);

    await t.bench.parent("POST", "/parent/sets/another", {
      topic: `${NAME}'s trip with Robin and Wren`,
      kidId: KID,
      asked: [ASKED.say],
    });
    const { prompt } = t.bench.claude.mock.calls[0][0];
    expect(prompt.user).toContain("[name]'s trip with [name] and [name]");
    expect(prompt.user).not.toMatch(new RegExp(NAME, "i"));
    // The set says what the grown-up wrote, and nobody is told the old names.
    const list = await t.bench.parent("GET", "/parent/kids");
    expect(list.body.kids[0]).toMatchObject({ name: "Wren" });
    expect(JSON.stringify(list.body)).not.toContain(NAME);
  });

  it("takes all of them along when they are deleted", async () => {
    await addSky();
    await rename("Robin");
    await rename("Wren");
    // Robin is what Sky is called now.
    await rename("Robin", OTHER);
    const questions = [
      ASKED,
      ownCard("Who found the gull?", "Robin found the gull."),
      ownCard("Who fed the gull?", "Wren fed the gull."),
    ];
    await saved({ kidIds: [OTHER], questions });
    await t.bench.parent("DELETE", `/parent/kids/${KID}`);
    const { set } = (await t.bench.parent("GET", `/parent/sets/${ID}`)).body;
    expect(set.questions.map(({ say }: SetCard) => say)[0]).toBe(
      "What did someone see?"
    );
    expect(set.questions.map(({ answer }: SetCard) => answer).slice(1)).toEqual(
      ["Robin found the gull.", "Someone fed the gull."]
    );
  });
});

describe("giving a set again", () => {
  const again = (kidIds = [KID], id = ID) =>
    t.bench.parent("POST", `/parent/sets/${id}/again`, { kidIds });
  const left = async () =>
    (await t.bench.parent("GET", `/parent/sets/${ID}`)).body.set.left;
  const playAll = async () => {
    let round: RoundView = (await start()).body.round;
    for (const words of ["6", "6"]) {
      round = await t.bench.ok(t.bench.answer(round, words));
    }
    return round;
  };
  const SUMS = [
    LEGS,
    ownCard("How many legs do two dogs less a cat have?", "6"),
  ];

  it("puts all of it back on the line, for whoever has done it", async () => {
    await addSky();
    await saved({ kidIds: [KID, OTHER], questions: SUMS });
    expect(await left()).toEqual({ [KID]: 2, [OTHER]: 2 });
    const { id } = await playAll();
    expect(await left()).toEqual({ [KID]: 0, [OTHER]: 2 });
    expect(await invites()).toMatchObject([{ left: 0 }]);

    t.bench.pass(60_000);
    expect((await again()).status).toBe(200);
    expect(await left()).toEqual({ [KID]: 2, [OTHER]: 2 });
    // Going through the round they did before changes nothing about that.
    t.bench.pass(60_000);
    expect((await approve(id)).status).toBe(200);
    expect(await invites()).toMatchObject([{ left: 2 }]);
    t.bench.pass(60_000);
    await playAll();
    expect(await invites()).toMatchObject([{ left: 0 }]);
  });

  it("stays given again when it is saved, for those it is still for", async () => {
    await addSky();
    await saved({ kidIds: [KID, OTHER], questions: SUMS });
    await again([KID, OTHER]);
    const { questions } = (await t.bench.parent("GET", `/parent/sets/${ID}`))
      .body.set as ParentSet;
    await saved({ version: 1, kidIds: [OTHER], questions });
    expect(Object.keys((await home.sets.doc(ID).get()).data()!.again!)).toEqual(
      [OTHER]
    );
  });

  it("is only for a set they have", async () => {
    expect((await again()).status).toBe(404);
    await saved();
    expect((await again(["nobody"])).body).toEqual({ error: "no_kid" });
    expect((await again([])).status).toBe(400);
    await home.sets.doc(ID).update({ status: "draft" });
    expect((await again()).status).toBe(404);
  });
});

it("says which set a round is of, and what is left of it", async () => {
  const six = [1, 2, 3, 4, 5, 6].map((n) =>
    ownCard(`Which number comes after ${n - 1}?`, String(n))
  );
  await saved({ questions: six });
  let round: RoundView = (await start()).body.round;
  expect(round.setId).toBe(ID);
  for (const n of [1, 2, 3, 4, 5]) {
    round = await t.bench.ok(t.bench.answer(round, String(n)));
  }
  expect(round).toMatchObject({ status: "waiting", setId: ID });
  expect(await invites()).toMatchObject([{ id: ID, left: 1 }]);
  const rest: RoundView = (await start()).body.round;
  expect(rest.ask!.say).toBe(six[5].say);
  // One of ours is of no set.
  for (const { id } of [rest, round]) {
    await t.bench.parent("DELETE", `/parent/rounds/${id}`);
  }
  const ours = (await t.bench.ipad("POST", `/kids/${KID}/round`)).body.round;
  expect(ours).not.toHaveProperty("setId");
});

describe("trying a set out", () => {
  const deal = (not: string[] = [], set = ID) =>
    t.bench.parent("POST", "/parent/try/deal", { kidId: KID, not, set });
  const tried = (questionId: string): TryState => ({
    id: "try-0001",
    turn: 0,
    lessons: 0,
    items: [
      {
        questionId,
        wording: 0,
        stage: { at: "ask", tries: 0 },
        unclear: 0,
        failures: 0,
        listen: false,
        isRedo: false,
      },
    ],
  });
  const pretend = (state: TryState, as: string) =>
    t.bench.parent("POST", "/parent/try/pretend", { state, as });

  it("deals from it, new ones first, given or not", async () => {
    await saved({ questions: [WHY, LEGS, WHO] });
    await home.sets.doc(ID).update({ status: "draft" });
    expect((await deal()).body.questionIds).toEqual([1, 2, 3].map(nth));
    expect((await deal([nth(1), nth(3)])).body.questionIds).toEqual([nth(2)]);
    expect((await deal([1, 2, 3].map(nth))).body.questionIds).toHaveLength(3);
    expect((await deal([], "nosuchset0000001")).status).toBe(409);
  });

  it("plays its questions, and keeps nothing", async () => {
    await saved();
    let state = tried(nth(1));
    const { body } = await t.bench.parent("POST", "/parent/try/show", state);
    expect(body.round.ask.say).toBe(WHY.say);
    for (const [as, at] of [
      ["wrong", { at: "ask", tries: 1 }],
      ["close", { at: "recall" }],
      ["right", { at: "done", result: "learned" }],
    ] as const) {
      const reply = await pretend(state, as);
      expect(reply.status).toBe(200);
      state = reply.body.state;
      expect(state.items[0].stage).toEqual(at);
    }
    expect((await home.rounds.get()).size).toBe(0);
    expect(await known()).toEqual([]);
    // One that has been dropped since.
    expect((await pretend(tried(nth(9)), "right")).status).toBe(404);
  });
});
