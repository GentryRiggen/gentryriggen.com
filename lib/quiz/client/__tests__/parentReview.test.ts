import { SKILLS } from "../../curriculum/skills";
import {
  choose,
  helpBefore,
  isUnseen,
  notYet,
  pileOf,
  stepsOf,
  tally,
  unsettled,
} from "../parentReview";
import {
  levelWords,
  SKILL_NAMES,
  thinkingWords,
  whenWords,
} from "../parentWords";
import { answer, item, round } from "./parentFixtures";

it("calls skills what the curriculum does", () => {
  expect(SKILL_NAMES).toEqual(SKILLS);
});

describe("what still needs the grown-up", () => {
  const listen = answer({ isFlagged: true });
  const worry = answer({ isFlagged: true, concern: "grown_up" });
  const undecided = item({ result: "needs_parent" });

  it("is a question nobody decided, and an answer nobody looked at", () => {
    const one = round({ items: [undecided], answers: [listen] });
    expect(unsettled(one, {})).toEqual({ questions: ["q1"], answers: ["a1"] });
    expect(unsettled(one, { q1: "knew" })).toEqual({
      questions: [],
      answers: [],
    });
  });

  it("deciding never settles a worry; looking does", () => {
    const one = round({ answers: [worry] });
    expect(unsettled(one, { q1: "learned" }).answers).toEqual(["a1"]);
    expect(isUnseen({ ...one, seenFlags: ["a1"] }, worry, {})).toBe(false);
  });

  it("puts worries before decisions, and both before the rest", () => {
    expect(
      pileOf(round({ items: [undecided], answers: [worry] }), undecided)
    ).toBe("worry");
    expect(pileOf(round({ items: [undecided] }), undecided)).toBe("decide");
    expect(pileOf(round({ answers: [listen] }), item())).toBe("decide");
    expect(pileOf(round(), item({ result: "not_yet" }))).toBe("not_yet");
    expect(pileOf(round(), item({ result: "learned" }))).toBe("well");
    expect(pileOf(round(), item({ result: null }))).toBe("unfinished");
    const none = round({ answers: [] });
    expect(pileOf(none, item({ result: null }))).toBe("unasked");
  });

  it("sets apart what was just asked again, and only that", () => {
    const back = round({
      items: [item(), item({ questionId: "q2" })],
      answers: [answer(), answer({ questionId: "q2" }), answer({ go: 1 })],
    });
    expect(back.items.map((one) => pileOf(back, one))).toEqual([
      "again",
      "well",
    ]);
  });
});

it("a choice that changes nothing is no choice", () => {
  const one = item({ result: "not_yet" });
  const chosen = choose(round(), {}, one, "learned");
  expect(chosen).toEqual({ q1: "learned" });
  expect(choose(round(), chosen, one, "not_yet")).toEqual({});
  const changed = item({ result: "not_yet", changedTo: "knew" });
  expect(choose(round(), {}, changed, "not_yet")).toEqual({ q1: "not_yet" });
});

it("choosing the app's own result settles an answer that was hard to hear", () => {
  const one = item({ listen: true });
  const hard = round({ items: [one], answers: [answer({ isFlagged: true })] });
  const chosen = choose(hard, {}, one, "knew");
  expect(chosen).toEqual({ q1: "knew" });
  expect(unsettled(hard, chosen)).toEqual({ questions: [], answers: [] });
  expect(choose(hard, chosen, one, "knew")).toEqual({ q1: "knew" });
  // Looked at already, or a worry, which a choice doesn't settle.
  const seen = { ...hard, seenFlags: ["a1"] };
  expect(choose(seen, {}, one, "knew")).toEqual({});
  const worry = answer({ isFlagged: true, concern: "grown_up" });
  expect(choose({ ...hard, answers: [worry] }, {}, one, "knew")).toEqual({});
});

it("starts another go with what is not yet, as it stands now", () => {
  const items = [
    item({ questionId: "a", result: "not_yet" }),
    item({ questionId: "b", result: "not_yet", isGone: true }),
    item({ questionId: "c", result: "not_yet" }),
    item({ questionId: "d" }),
  ];
  expect(notYet(round({ items }), { c: "learned", d: "not_yet" })).toEqual([
    "a",
    "d",
  ]);
});

it("counts a round by its final results", () => {
  const items = [
    item({ questionId: "a", result: "not_yet", changedTo: "knew" }),
    item({ questionId: "b" }),
    item({ questionId: "c", result: null }),
    item({ questionId: "d", result: "needs_parent" }),
  ];
  expect(tally(round({ items }))).toEqual([
    { result: "knew", count: 2 },
    { result: "needs_parent", count: 1 },
  ]);
});

it("keeps the tries at one thing together, and goes apart", () => {
  const steps = stepsOf([
    answer({ id: "1" }),
    answer({ id: "2" }),
    answer({ id: "3", stage: "lesson-0" }),
    answer({ id: "4", go: 1 }),
  ]);
  expect(steps.map(({ tries }) => tries.map(({ id }) => id))).toEqual([
    ["1", "2"],
    ["3"],
    ["4"],
  ]);
});

it("says what help came before a try", () => {
  const reading = answer().shown;
  const read = { ...reading, isReadAloud: true };
  expect(helpBefore(undefined, 0)).toBeNull();
  expect(helpBefore(answer({ verdict: "wrong" }), 0)).toBe("After the hint");
  expect(helpBefore(answer({ verdict: "unclear" }), 1)).toMatch(/say it again/);
  expect(helpBefore(answer({ verdict: "unclear" }), 3)).toBe("After the hint");
  expect(helpBefore(answer({ verdict: "failed" }), 0)).toMatch(/wasn't work/);
  expect(helpBefore(answer({ verdict: "close", shown: read }), 0)).toMatch(
    /once more/
  );
  expect(
    helpBefore(answer({ verdict: "close", shown: read, stage: "lesson-1" }), 0)
  ).toBe("After the hint");
});

it("words a thinking time, and says when reading is in it", () => {
  const { shown } = answer();
  const words = (change: Parameters<typeof answer>[0]) =>
    thinkingWords(answer(change))?.replace(/\u00a0/g, " ");
  expect(words({})).toBe("thinking 6 s");
  expect(words({ thinkMs: 75_000 })).toBe("thinking 1 min 15 s");
  expect(words({ shown: { ...shown, passage: "A bone." } })).toBe(
    "thinking 6 s, reading included"
  );
  expect(
    words({ shown: { ...shown, passage: "A bone.", wasPassageRead: true } })
  ).toBe("thinking 6 s");
  expect(thinkingWords(answer({ thinkMs: null }))).toBeNull();
});

it("words levels and days", () => {
  expect([1, 4, 5].map((n) => levelWords(n as 1))).toEqual([
    "Grade 1",
    "Grade 2, harder",
    "Grade 3",
  ]);
  const at = new Date(2026, 11, 28, 17, 40).getTime();
  const on = (day: number) => whenWords(at, new Date(2026, 11, day).getTime());
  expect(on(28)).toMatch(/^today at 5:40/);
  expect(on(29)).toMatch(/^yesterday at/);
  expect(on(31)).toMatch(/^Dec 28 at/);
});
