import type { RoundView } from "@/lib/quiz/api";
import { QUESTIONS } from "@/lib/quiz/curriculum";
import { home, KID, newBench } from "./support";

// One harder question after the five, for a child who wants it.

const t = newBench();
const DAY = 24 * 60 * 60 * 1000;
const start = () => t.bench.ipad("POST", `/kids/${KID}/round`);
const dontKnow = { dontKnow: true } as const;

/** They have known all there is about adding for some time. */
beforeEach(async () => {
  const known = QUESTIONS.filter(
    ({ skill, level }) => skill === "add-subtract" && level === 1
  );
  const at = t.bench.time - 2 * DAY;
  for (const { id } of known) {
    await home
      .seen(KID)
      .doc(id)
      .set({
        questionId: id,
        result: "knew",
        wording: 0,
        at,
        dueAt: at + 21 * DAY,
      });
  }
});

const storedOf = async (id: string) =>
  (await home.rounds.doc(id).get()).data()!;
const kid = async () => (await home.kids.doc(KID).get()).data()!;

type How = Parameters<typeof t.bench.play>[1];

/** All five, and what comes then. */
async function five(how: How = "right") {
  let round = await t.bench.ok(start());
  while (round.ask && round.index < 5) round = await t.bench.play(round, how);
  return round;
}
const say = (round: RoundView, yes: boolean) =>
  t.bench.ok(t.bench.answer(round, { tapped: yes ? "0" : "1" }));

const finish = async (round: RoundView, how: How) => {
  let next = round;
  while (next.ask) next = await t.bench.play(next, how);
  return next;
};
const review = async (id: string, then: object) =>
  t.bench.parent("POST", `/parent/rounds/${id}/review`, {
    turn: (await storedOf(id)).turn,
    results: {},
    seenFlags: (await home.answers.where("roundId", "==", id).get()).docs.map(
      (doc) => doc.id
    ),
    then,
  });

async function approve(id: string) {
  const { turn, items } = await storedOf(id);
  const open = items.filter(
    ({ stage }) => stage.at === "done" && stage.result === "needs_parent"
  );
  const reply = await t.bench.parent("POST", `/parent/rounds/${id}/review`, {
    turn,
    results: Object.fromEntries(
      open.map(({ questionId }) => [questionId, "learned"])
    ),
    seenFlags: [],
    then: { approve: true },
  });
  expect(reply.status).toBe(200);
}

it("is offered when the five are over, and shown only as an offer", async () => {
  const round = await five();
  expect(round).toMatchObject({
    status: "open",
    index: 5,
    total: 6,
    tricky: "offer",
    ask: { isTap: true },
  });
  expect(round.ask!.say).toContain("Want a tricky one?");
  expect(round.part).toBeUndefined();
  // The question itself is nowhere in it.
  const { tricky } = await storedOf(round.id);
  expect(JSON.stringify(round)).not.toContain(tricky!.questionId);
  expect(await t.bench.view()).toEqual(round);
});

it("goes home with the five when they say no, or don't know", async () => {
  const no = await say(await five(), false);
  expect(no).toMatchObject({
    status: "waiting",
    index: 5,
    total: 5,
    lead: "That's fine. Another day.",
  });
  expect(no.recap!.known).toHaveLength(5);
  const { items, answers } = (
    await t.bench.parent("GET", `/parent/rounds/${no.id}`)
  ).body.round;
  expect(items).toHaveLength(5);
  // What they wanted is not an answer to go through.
  expect(
    answers.some(({ stage }: { stage: string }) => stage === "offer")
  ).toBe(false);
  t.bench.pass(DAY);
  const shrug = await t.bench.play(await five(), dontKnow);
  expect(shrug).toMatchObject({ status: "waiting", total: 5 });
});

it("is one question more when they say yes, and praise when they get it", async () => {
  const on = await say(await five(), true);
  expect(on).toMatchObject({
    status: "open",
    index: 5,
    total: 6,
    tricky: "on",
    lead: "Okay! Here comes a tricky one.",
  });
  expect(on.line).toHaveLength(6);
  let over = on;
  while (over.ask) over = await t.bench.play(over, "right");
  expect(over).toMatchObject({ status: "waiting", feedback: "yes" });
  expect(over.lead).toMatch(/That was a tricky one, and you got it!$/);
  expect(over.recap!.known.filter(({ isTricky }) => isTricky)).toHaveLength(1);
  await approve(over.id);
  const { questionId } = (await storedOf(over.id)).items[5];
  expect((await home.seen(KID).doc(questionId).get()).data()!.result).toBe(
    "knew"
  );
  // It is a step of theirs from now on, though it was from further on.
  const { fresh } = (await t.bench.ipad("GET", `/kids/${KID}/boat?zone=UTC`))
    .body;
  expect(questionId).toMatch(/^add-subtract-2-/);
  expect(fresh.length).toBeGreaterThan(0);
});

it("costs nothing when it gets away", async () => {
  // Nor is it asked again, for them to say it after him.
  const over = await t.bench.play(await say(await five(), true), dontKnow);
  expect(over).toMatchObject({ status: "waiting" });
  expect(over.lead).toMatch(/Now we both know more\.$/);
  expect(over.recap!.later).toEqual([]);
  const { questionId } = (await storedOf(over.id)).items[5];
  const boat = async () =>
    (await t.bench.parent("GET", `/parent/kids/${KID}/boat?zone=UTC`)).body
      .skills["add-subtract"];
  await approve(over.id);
  expect((await home.seen(KID).doc(questionId).get()).exists).toBe(false);
  expect((await boat()).stumps).toEqual([]);
  expect((await boat()).lately).not.toContain("not_yet");
  expect((await kid()).levels["add-subtract"]).toBe(1);
  expect((await kid()).tricky).toMatchObject({ missed: [questionId] });
});

it("comes once a day, and not after a round that was hard enough", async () => {
  await say(await five(), false);
  const again = await five();
  expect(again.tricky).toBeUndefined();
  t.bench.pass(DAY);
  await home.rounds
    .where("kidId", "==", KID)
    .get()
    .then(({ docs }) => Promise.all(docs.map((doc) => doc.ref.delete())));
  await home.kids.doc(KID).update({ roundId: null });
  const hard = await five(dontKnow);
  expect((await storedOf(hard.id)).tricky?.at).toBe("left");
  expect(hard.status).toBe("waiting");
});

it("isn't asked as one they missed, while a grown-up has yet to look", async () => {
  const over = await finish(await say(await five(), true), "wrong");
  const { questionId } = (await storedOf(over.id)).items[5];
  for (let day = 0; day < 2; day += 1) {
    t.bench.pass(DAY);
    const next = await t.bench.ok(start());
    const { items, tricky } = await storedOf(next.id);
    expect(items.map((item) => item.questionId)).not.toContain(questionId);
    expect(tricky?.questionId).not.toBe(questionId);
    await finish(next, dontKnow);
  }
});

it("still costs nothing when it was sent back, and got away again", async () => {
  let over = await finish(await say(await five(), true), dontKnow);
  const { questionId } = (await storedOf(over.id)).items[5];
  expect((await review(over.id, { redo: [questionId] })).status).toBe(200);
  over = await finish(await t.bench.view(), dontKnow);
  expect(over.tricky).toBeUndefined();
  await approve(over.id);
  const { body } = await t.bench.parent(
    "GET",
    `/parent/kids/${KID}/boat?zone=UTC`
  );
  expect(body.skills["add-subtract"].stumps).toEqual([]);
  expect(body.skills["add-subtract"].lately).not.toContain("not_yet");
});

it("isn't offered any more once the round went home without a word", async () => {
  const offered = await five();
  const { items } = await storedOf(offered.id);
  // The day's answers were used up while it was on the screen.
  await home.rounds.doc(offered.id).update({ status: "waiting", sentAt: 1 });
  await review(offered.id, { redo: [items[0].questionId] });
  const over = await finish(await t.bench.view(), "right");
  expect(over).toMatchObject({ status: "waiting" });
  expect((await storedOf(over.id)).tricky?.at).toBe("left");
  expect((await storedOf(over.id)).items).toHaveLength(5);
});
