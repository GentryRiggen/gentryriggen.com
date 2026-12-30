import { MUDDLES, pageOf, questionById } from "@/lib/quiz/curriculum";
import type { RoundView } from "@/lib/quiz/api";
import { home, newBench, newItem } from "./support";

// The last thing in a round: Dunno's own work, for the child to check.

const t = newBench();

const WRONG = MUDDLES.find(
  ({ isRight, questionId }) =>
    !isRight && questionById(questionId)!.expected.kind !== "tap"
)!;
const RIGHT = MUDDLES.find(
  ({ isRight, questionId }) =>
    isRight && questionById(questionId)!.expected.kind !== "tap"
)!;
const NONE = "read-aloud-1-001";

const tap = (round: RoundView, label: "Yes" | "No") => {
  const choice = round.ask!.choices!.find(
    (one) => "label" in one && one.label === label
  )!;
  return t.bench.ok(t.bench.answer(round, { tapped: choice.id }));
};
const toClaim = async (questionId: string) =>
  t.bench.play(
    await t.bench.openRound([questionId], { finale: undefined }),
    "right"
  );
const stored = async (id: string) => (await home.rounds.doc(id).get()).data()!;
const summary = async (id: string) =>
  (await t.bench.parent("GET", `/parent/rounds/${id}`)).body.round;

describe("Dunno's own work", () => {
  it("comes last, for something they knew", async () => {
    const round = await toClaim(WRONG.questionId);
    expect(round).toMatchObject({
      status: "open",
      total: 2,
      index: 1,
      check: { claim: WRONG.claim },
      ask: {
        say: `${WRONG.claim} Am I right?`,
        isTap: true,
        choices: [
          { id: "0", label: "Yes" },
          { id: "1", label: "No" },
        ],
      },
    });
    expect(round.lead!.endsWith(pageOf(WRONG.questionId)!.page)).toBe(true);
    expect(round.check!.says).toMatch(/check|teacher/);
    expect(round.check!.end).toBeUndefined();
    expect(JSON.stringify(round)).not.toContain(WRONG.look);
    // Opened again, it is still there.
    expect(await t.bench.view()).toEqual(round);
  });

  it("ends on the right sentence when they say what went wrong", async () => {
    const claim = await toClaim(WRONG.questionId);
    const then = await tap(claim, "No");
    expect(then).toMatchObject({
      status: "open",
      feedback: "yes",
      check: { claim: WRONG.claim, says: then.lead },
      ask: { say: WRONG.then.say, isTap: false },
    });
    expect(JSON.stringify(then)).not.toContain(WRONG.look);
    const over = await t.bench.play(then, "right");
    expect(over).toMatchObject({ status: "waiting", ask: null });
    expect(over.lead).toBe(`${WRONG.oh} ${WRONG.look}`);
    expect(over.check).toEqual({
      claim: WRONG.claim,
      says: WRONG.oh,
      end: { look: WRONG.look, wasRight: false },
    });
    expect(await summary(over.id)).toMatchObject({
      check: {
        questionId: WRONG.questionId,
        about: pageOf(WRONG.questionId)!.about,
        result: "explained",
      },
      items: [{ result: "knew" }],
    });
    const { docs } = await home.answers.where("roundId", "==", over.id).get();
    expect(docs.map((doc) => doc.data().stage).sort()).toEqual([
      "ask",
      "teach-0",
      "teach-1",
    ]);
  });

  it.each([
    ["they can't say why", "No", "wrong", "spotted"],
    ["nobody can make it out", "No", "unclear", "spotted"],
    ["they think he is right", "Yes", null, "missed"],
  ] as const)("is no miss of theirs when %s", async (_, first, how, result) => {
    let round = await tap(await toClaim(WRONG.questionId), first);
    if (how) {
      t.bench.judge.mockResolvedValue({
        verdict: how,
        reason: "Judged",
        tellGrownUp: false,
      });
      round = await t.bench.ok(t.bench.answer(round, "purple elephants"));
    }
    expect(round).toMatchObject({ status: "waiting", recap: { later: [] } });
    expect(round.lead!.endsWith(WRONG.look)).toBe(true);
    const { finale, items, listens } = await stored(round.id);
    expect(finale).toMatchObject({ at: "done", result });
    expect(items[0].stage).toEqual({ at: "done", result: "knew" });
    expect(listens).toEqual([]);
  });

  it("is sometimes right", async () => {
    const yes = await tap(await toClaim(RIGHT.questionId), "Yes");
    expect(yes).toMatchObject({ status: "waiting", feedback: "yes" });
    expect(yes.lead!.endsWith(RIGHT.look)).toBe(true);
    expect(yes.check!.end).toEqual({ look: RIGHT.look, wasRight: true });
    expect((await stored(yes.id)).finale!.result).toBe("spotted");

    const no = await tap(await toClaim(RIGHT.questionId), "No");
    expect(no).toMatchObject({ status: "open", check: {} });
    const over = await t.bench.play(no, "wrong");
    expect(over.lead).toBe(`${RIGHT.oh} ${RIGHT.look}`);
    expect((await stored(over.id)).finale!.result).toBe("missed");
  });

  it("is over with I don't know", async () => {
    const claim = await toClaim(WRONG.questionId);
    const over = await t.bench.play(claim, { dontKnow: true });
    expect(over.status).toBe("waiting");
    expect(over.lead!.endsWith(WRONG.look)).toBe(true);
  });

  it("isn't there for what they didn't know, or has nothing about", async () => {
    let round = await t.bench.openRound([WRONG.questionId], {
      finale: undefined,
    });
    while (round.ask) round = await t.bench.play(round, "wrong");
    expect(round.status).toBe("waiting");
    expect((await toClaim(NONE)).status).toBe("waiting");
  });

  it("isn't there after Have another go", async () => {
    const items = [newItem(WRONG.questionId)];
    const round = await t.bench.openRound([WRONG.questionId], {
      items,
      finale: undefined,
      status: "redo",
      go: 1,
    });
    expect((await t.bench.play(round, "right")).status).toBe("waiting");
  });

  it("is sent as it is when the muddle has gone since", async () => {
    const claim = await toClaim(WRONG.questionId);
    await home.rounds
      .doc(claim.id)
      .update({ "finale.questionId": "gone-1-001" });
    expect(await t.bench.view()).toMatchObject({ status: "waiting" });
  });

  it("is in practice too, and can be passed over there", async () => {
    const state = {
      id: "try",
      turn: 0,
      lessons: 0,
      items: [newItem(WRONG.questionId)].map(
        ({ skill: _, answer: __, ...item }) => item
      ),
    };
    const { body } = await t.bench.parent("POST", "/parent/try/pretend", {
      state,
      as: "right",
    });
    expect(body.round).toMatchObject({ check: { claim: WRONG.claim } });
    const at = { ...body.state.finale, at: "done" };
    const skipped = await t.bench.parent("POST", "/parent/try/show", {
      ...body.state,
      finale: at,
    });
    expect(skipped.body.round).toMatchObject({ status: "waiting" });
  });
});
