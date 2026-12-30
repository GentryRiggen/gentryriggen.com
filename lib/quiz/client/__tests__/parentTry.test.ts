import type { TryState } from "../../api";
import type { Ask, Levels, Question } from "../../types";
import type { Answer } from "../api";
import {
  createTryApi,
  isAtPart,
  jumpTo,
  newTry,
  partsOf,
  placeOfNow,
  rollOne,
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

describe("what the children's screen talks to", () => {
  const view = (turn: number) =>
    ({ state: { ...newTry("t", ["a"]), turn }, round: { turn } }) as never;
  const answer: Answer = {
    clientId: "one",
    turn: 0,
    wording: 0,
    thinkMs: null,
    given: { dontKnow: true },
  };
  const made = () => {
    const api = {
      tryShow: jest.fn(async () => ({ ok: true, value: view(5) }) as never),
      tryAnswer: jest.fn(
        async () =>
          ({ ok: true, value: { ...(view(1) as object), heard: {} } }) as never
      ),
      tryPretend: jest.fn(
        async () =>
          ({
            ok: true,
            value: { ...(view(2) as object), heard: null },
          }) as never
      ),
    };
    const onMoved = jest.fn();
    return { api, onMoved, mine: createTryApi(api, view(0), onMoved) };
  };

  it("sends each answer with where it has got to", async () => {
    const { api, mine, onMoved } = made();
    await mine.answer("t", answer);
    expect(api.tryAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ turn: 0 }),
      answer
    );
    expect(mine.state().turn).toBe(1);
    expect(onMoved).toHaveBeenCalledTimes(1);
    await mine.answer("t", { ...answer, clientId: "two" });
    expect(api.tryAnswer).toHaveBeenLastCalledWith(
      expect.objectContaining({ turn: 1 }),
      expect.anything()
    );
  });

  it("pretends once, and again only if that very answer is sent again", async () => {
    const { api, mine } = made();
    mine.pretend("wrong");
    api.tryPretend.mockResolvedValueOnce({
      ok: false,
      why: "offline",
    } as never);
    await expect(mine.answer("t", answer)).resolves.toEqual({
      ok: false,
      why: "offline",
    });
    await mine.answer("t", answer);
    expect(api.tryPretend).toHaveBeenCalledTimes(2);
    await mine.answer("t", { ...answer, clientId: "two" });
    expect(api.tryPretend).toHaveBeenCalledTimes(2);
    expect(api.tryAnswer).toHaveBeenCalledTimes(1);
  });

  it("gives up when the questions aren't there any more", async () => {
    const { api, mine } = made();
    api.tryShow.mockResolvedValueOnce({
      ok: false,
      why: "no_questions",
    } as never);
    await expect(mine.round("robin")).resolves.toEqual({
      ok: false,
      why: "no_round",
    });
  });
});
