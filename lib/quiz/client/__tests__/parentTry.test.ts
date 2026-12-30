import { monthGrown } from "@/e2e/support/boats";
import type { GrownBoat } from "../../boat/view";
import type { ParentReply } from "../parentApi";
import type { AnswerRecord, Pretended, TryState, TryView } from "../../api";
import type { Ask, Levels, Question } from "../../types";
import type { Answer } from "../api";
import {
  createPractice,
  isAtPart,
  jumpTo,
  newTry,
  partsOf,
  placeOfNow,
  rollOne,
  sentBack,
  skipNow,
} from "../parentTry";
import { SKILL_IDS } from "../parentWords";

const ask = (say: string): Ask => ({
  say,
  expected: { kind: "number", value: 1 },
});
const question = (
  id: string,
  skill: Question["skill"],
  level: Question["level"] = 1
): Question => ({
  ...ask(id),
  id,
  skill,
  level,
  otherWay: "",
  hint: "",
  answer: "One.",
  lesson: {
    open: "",
    openAgain: "",
    steps: [
      { ask: ask("s1"), hint: "", answer: "a1" },
      { ask: ask("s2"), hint: "", answer: "a2" },
      { ask: ask("s3"), hint: "", answer: "a3" },
    ],
  },
  checks: [ask("c1"), ask("c2")],
});
const levels = Object.fromEntries(
  SKILL_IDS.map((skill) => [skill, 1])
) as Levels;

describe("going about in a try", () => {
  const start = newTry("t", ["a", "b", "c"]);

  it("begins at the first, and skips on to the end", () => {
    expect(placeOfNow(start)).toBe(0);
    let state = skipNow(skipNow(start));
    expect(placeOfNow(state)).toBe(2);
    state = skipNow(state);
    expect(placeOfNow(state)).toBe(-1);
    expect(state.turn).toBe(3);
  });

  it("goes to a part of any question, and back again", () => {
    const lesson = { at: "lesson", step: 1, tries: 0 } as const;
    const there = jumpTo(start, 1, lesson);
    expect(placeOfNow(there)).toBe(1);
    expect(there.items[0].isSkipped).toBe(true);
    expect(there.items[1].stage).toEqual(lesson);
    const back = jumpTo(there, 0);
    expect(placeOfNow(back)).toBe(0);
    expect(back.items.map(({ stage }) => stage.at)).toEqual([
      "ask",
      "ask",
      "ask",
    ]);
  });

  it("keeps how the ones before went, and swaps the question", () => {
    const done: TryState = {
      ...start,
      lessons: 2,
      items: start.items.map((item, i) =>
        i === 0 ? { ...item, stage: { at: "done", result: "knew" } } : item
      ),
    };
    const next = jumpTo(done, 1, undefined, "z");
    expect(next.items[0]).toBe(done.items[0]);
    expect(next.items[1].questionId).toBe("z");
    expect(next.lessons).toBe(0);
  });
});

it("knows every part of a question, and which one it is at", () => {
  const spoken = partsOf(question("q", "science"));
  expect(spoken.map(({ ask }) => ask.say)).toEqual([
    "q",
    "s1",
    "s2",
    "s3",
    "c1",
    "c2",
  ]);
  expect(
    spoken.filter((part) =>
      isAtPart({ at: "check", pass: 1, again: true }, part)
    )
  ).toEqual([spoken[5]]);
  const tapped = partsOf({
    ...question("q", "science"),
    expected: { kind: "tap", answer: "x" },
    prove: ask("p"),
    checks: [ask("c1"), ask("c2"), ask("c3")],
  });
  expect(tapped[1].stage).toEqual({ at: "prove" });
  expect(tapped[7].stage).toEqual({ at: "check", pass: 2, right: 1 });
});

it("asks one without a lesson once more, in the other wording", () => {
  const plain = {
    ...ask("q"),
    id: "set-a-1",
    otherWay: "o",
    hint: "",
    answer: "One.",
  };
  const parts = partsOf(plain);
  expect(parts.map(({ ask }) => ask.say)).toEqual(["q", "o"]);
  expect(isAtPart({ at: "recall" }, parts[1])).toBe(true);
  expect(isAtPart({ at: "ask", tries: 1 }, parts[1])).toBe(false);
  // Another of its set, or none.
  const own = (id: string, setId: string) => ({
    ...plain,
    id,
    setId,
    setTitle: "A",
  });
  const all = [
    question("ours", "science"),
    own("a1", "a"),
    own("a2", "a"),
    own("b1", "b"),
  ];
  expect(rollOne(all, levels, all[1], ["a1"])?.id).toBe("a2");
  expect(rollOne(all, levels, all[1], ["a1", "a2"])).toBeNull();
  expect(rollOne(all, levels, all[0], [])?.id).toBe("ours");
});

it("rolls one of the same subject and their grade, while there are any", () => {
  const all = [
    question("old", "vocabulary"),
    question("same", "inference", 2),
    question("math", "fractions"),
    question("hard", "inference", 5),
  ];
  const roll = (not: string[]) =>
    rollOne(all, levels, all[0], not, () => 0.99)?.id;
  expect(roll(["old"])).toBe("same");
  expect(roll(["old", "same"])).toBe("math");
  expect(roll(["old", "same", "math"])).toBe("hard");
  expect(roll(["old", "same", "math", "hard"])).toBeUndefined();
});

describe("what the children's app talks to", () => {
  const over = (state: TryState): TryView => {
    const at = placeOfNow(state);
    return {
      state,
      round: {
        id: state.id,
        status: at < 0 ? "waiting" : "open",
        total: state.items.length,
        index: Math.max(0, at),
        turn: state.turn,
        ask: at < 0 ? null : { say: "q", isReadAloud: false, isTap: false },
        readPassageToThem: false,
        canType: true,
        offerTyping: false,
      },
    };
  };
  const answer = (clientId: string): Answer => ({
    clientId,
    turn: 0,
    wording: 0,
    thinkMs: null,
    given: { dontKnow: true },
  });
  const yes = <T>(value: T) => ({ ok: true as const, value });
  const setUp = () => {
    const api = {
      boat: jest.fn(async (_kidId: string): Promise<ParentReply<GrownBoat>> =>
        yes(monthGrown())
      ),
      tryWarm: jest.fn(),
      tryShow: jest.fn(async (state: TryState) => yes(over(state))),
      tryAnswer: jest.fn(async (state: TryState, ..._sent: [Answer]) =>
        yes({ ...over(skipNow(state)), heard: { id: "h" } as AnswerRecord })
      ),
      tryPretend: jest.fn(async (state: TryState, ..._sent: [Pretended]) =>
        yes({ ...over(skipNow(state)), heard: null })
      ),
    };
    const idsFor = jest.fn(async (..._for: [string, string?]) =>
      yes({ questionIds: ["a", "b"] })
    );
    const kids = [
      { id: "robin", name: "Robin", color: "teal" as const },
      { id: "wren", name: "Wren", color: "red" as const },
    ];
    const practice = createPractice(api, kids, idsFor);
    const begin = async () => {
      const reply = await practice.quiz.start("robin");
      if (!reply.ok) throw new Error(reply.why);
      return reply.value.round.id;
    };
    const round = async (kidId = "robin") => {
      const reply = await practice.quiz.round(kidId);
      return reply.ok ? reply.value.round : undefined;
    };
    return { api, idsFor, practice, begin, round };
  };

  it("begins a round, comes back to it, and keeps the children apart", async () => {
    const { practice, idsFor, begin, round } = setUp();
    expect(await round()).toBeNull();
    const id = await begin();
    await practice.quiz.answer(id, answer("one"));
    expect(await round()).toMatchObject({ id, index: 1 });
    expect(await round("wren")).toBeNull();
    await practice.quiz.start("robin");
    expect(idsFor).toHaveBeenCalledTimes(1);
  });

  it("shows the child's own boat, and nothing for the grown-up", async () => {
    const { api, practice } = setUp();
    expect(await practice.quiz.boat("robin")).toEqual(yes(monthGrown().sees));
    expect(api.boat).toHaveBeenCalledWith("robin");
    // The function may be an older one.
    api.boat.mockResolvedValueOnce({ ok: false, why: "not_found" });
    expect(await practice.quiz.boat("robin")).toEqual({
      ok: false,
      why: "not_found",
    });
  });

  it("offers their sets, and plays the one they choose", async () => {
    const { api, idsFor } = setUp();
    const sets = [{ id: "a", title: "Sharks", left: 5 }];
    const { quiz } = createPractice(api, [], idsFor, (kidId) =>
      kidId === "robin" ? sets : []
    );
    expect(await quiz.round("robin")).toEqual(yes({ round: null, sets }));
    await quiz.start("robin", "a");
    expect(idsFor).toHaveBeenCalledWith("robin", "a");
  });

  it("goes to the grown-up, who sends some back or approves it", async () => {
    const { practice, begin, round } = setUp();
    const id = await begin();
    await practice.quiz.answer(id, answer("one"));
    await practice.quiz.answer(id, answer("two"));
    expect(await round()).toMatchObject({ status: "waiting", ask: null });
    await practice.sendBack("robin");
    expect(await round()).toMatchObject({ status: "redo", index: 0 });
    practice.approve("robin");
    expect(await round()).toMatchObject({ status: "approved" });
    expect(await practice.quiz.start("robin")).toMatchObject({ ok: true });
    expect(await round()).toMatchObject({ status: "open" });
  });

  it("doesn't keep them from another round", async () => {
    const { practice, begin, round } = setUp();
    const id = await begin();
    await practice.quiz.answer(id, answer("one"));
    await practice.quiz.answer(id, answer("two"));
    expect(await practice.quiz.start("robin")).toMatchObject({ ok: true });
    expect(await round()).toMatchObject({ status: "open" });
  });

  it("pretends once, and again only if that very answer is sent again", async () => {
    const { api, practice, begin } = setUp();
    const id = await begin();
    practice.pretend("wrong");
    api.tryPretend.mockResolvedValueOnce({
      ok: false,
      why: "offline",
    } as never);
    await expect(practice.quiz.answer(id, answer("one"))).resolves.toEqual({
      ok: false,
      why: "offline",
    });
    await practice.quiz.answer(id, answer("one"));
    expect(api.tryPretend).toHaveBeenCalledTimes(2);
    expect(practice.get().robin?.last).toEqual({
      heard: null,
      pretended: "wrong",
    });
    await practice.quiz.answer(id, answer("two"));
    expect(api.tryPretend).toHaveBeenCalledTimes(2);
    expect(api.tryAnswer).toHaveBeenCalledTimes(1);
  });

  it("keeps the last sound for a note, and only the last", async () => {
    const { practice, begin } = setUp();
    const id = await begin();
    const wav = new Blob(["x"]);
    await practice.quiz.answer(id, { ...answer("one"), given: { wav } });
    expect(practice.get().robin?.clip).toBe(wav);
    await practice.quiz.answer(id, answer("two"));
    expect(practice.get().robin?.clip).toBeNull();
    expect(practice.get().robin?.heard).toHaveLength(2);
  });

  it("begins again when the questions aren't there any more", async () => {
    const { api, practice, begin, round } = setUp();
    const id = await begin();
    api.tryAnswer.mockResolvedValueOnce({
      ok: false,
      why: "no_questions",
    } as never);
    await expect(practice.quiz.answer(id, answer("one"))).resolves.toEqual({
      ok: false,
      why: "no_round",
    });
    expect(await round()).toBeNull();
  });
});

it("sends back what wasn't known, or all of it", () => {
  const start = newTry("t", ["a", "b"]);
  const state: TryState = {
    ...start,
    items: [
      { ...start.items[0], stage: { at: "done", result: "knew" } },
      { ...start.items[1], stage: { at: "done", result: "learned" } },
    ],
  };
  expect(sentBack(state).items).toEqual([
    expect.objectContaining({
      questionId: "b",
      isRedo: true,
      stage: { at: "ask", tries: 0 },
    }),
  ]);
  const all = { ...state, items: [state.items[0]] };
  expect(sentBack(all).items).toHaveLength(1);
});
