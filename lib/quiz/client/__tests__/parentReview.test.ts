import { SKILLS } from "../../curriculum/skills";
import {
  choose,
  helpBefore,
  isUnseen,
  mainAnswer,
  needOf,
  notYet,
  skillHistory,
  stepsOf,
  stepTitle,
  storyOf,
  tally,
  unsettled,
  wasAskedAgain,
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

  it("says what a question wants, a worry before anything", () => {
    expect(
      needOf(round({ items: [undecided], answers: [worry] }), undecided)
    ).toBe("worry");
    expect(needOf(round({ items: [undecided] }), undecided)).toBe("decide");
    expect(
      needOf(round({ items: [undecided], answers: [listen] }), undecided)
    ).toBe("decide");
    const hard = round({ answers: [listen] });
    expect(needOf(hard, item())).toBe("listen");
    expect(needOf(hard, item(), { q1: "knew" })).toBeNull();
    expect(needOf(round(), item({ result: "not_yet" }))).toBeNull();
  });

  it("knows what was just asked again, and only that", () => {
    const back = round({
      items: [item(), item({ questionId: "q2" })],
      answers: [answer(), answer({ questionId: "q2" }), answer({ go: 1 })],
    });
    expect(back.items.map((one) => wasAskedAgain(back, one))).toEqual([
      true,
      false,
    ]);
    expect(wasAskedAgain(round(), item())).toBe(false);
  });
});

describe("the one answer that stands for a question", () => {
  const main = (...answers: Parameters<typeof answer>[0][]) =>
    mainAnswer(answers.map((change, i) => answer({ id: `${i}`, ...change })))
      ?.id;

  it("is the last to the question itself that could be made out", () => {
    expect(main({ verdict: "wrong" }, { verdict: "right" })).toBe("1");
    expect(main({ verdict: "wrong" }, { verdict: "unclear" })).toBe("0");
    expect(main({ verdict: "unclear" }, { verdict: "unclear" })).toBe("1");
    expect(
      main({ verdict: "wrong" }, { stage: "lesson-0" }, { stage: "check-0" })
    ).toBe("0");
  });

  it("is from the latest go", () => {
    expect(main({ verdict: "right" }, { go: 1, verdict: "wrong" })).toBe("1");
    expect(mainAnswer([])).toBeNull();
  });
});

it("tells how a question went", () => {
  const story = (...tries: [string, string][]) =>
    storyOf(
      tries.map(([stage, verdict]) =>
        answer({ stage, verdict: verdict as "right" })
      )
    );
  expect(story(["ask", "right"])).toBeNull();
  expect(story(["ask", "wrong"], ["ask", "right"])).toBe("Got it on try 2.");
  expect(story(["ask", "close"], ["ask", "wrong"])).toBe(
    "Didn’t get it in 2 tries."
  );
  expect(story(["ask", "wrong"], ["ask", "wrong"], ["recall", "right"])).toBe(
    "Didn’t get the question at first. Then heard the answer, and could say it."
  );
  expect(story(["ask", "dont_know"], ["recall", "wrong"])).toMatch(
    /still missed it/
  );
  expect(stepTitle("recall")).toMatch(/after hearing the answer/);
  expect(story(["ask", "right"], ["prove", "right"])).toMatch(/wasn’t a guess/);
  expect(
    story(["ask", "right"], ["prove", "wrong"], ["lesson-0", "right"])
  ).toBe(
    "Right, but missed a second question, so it may have been a guess. Then had a lesson."
  );
  expect(
    story(["ask", "dont_know"], ["lesson-0", "right"], ["check-0", "right"])
  ).toBe(
    "Didn’t get the question at first. Then had a lesson, and got a new question right after it."
  );
  expect(
    story(
      ["ask", "wrong"],
      ["lesson-0", "right"],
      ["check-0", "right"],
      ["check-1", "wrong"]
    )
  ).toMatch(/still missed/);
});

it("puts a child's skills in the order they were asked, once settled", () => {
  const rounds = [
    round({
      id: "new",
      createdAt: 2,
      items: [
        item({ result: "not_yet", changedTo: "learned" }),
        item({ questionId: "q2", skill: "science", result: "needs_parent" }),
        item({ questionId: "q3", skill: "fractions", result: null }),
      ],
    }),
    round({ id: "old", createdAt: 1, items: [item({ result: "not_yet" })] }),
    round({ id: "other", kidId: "sky" }),
  ];
  expect(skillHistory(rounds, "robin")).toEqual({
    inference: ["not_yet", "learned"],
  });
});

it("makes nothing of a harder one that got away", () => {
  const away = item({ result: "not_yet", isTricky: true });
  const got = item({ questionId: "q2", isTricky: true });
  const rounds = [round({ items: [away, got] })];
  expect(skillHistory(rounds, "robin")).toEqual({ inference: ["knew"] });
  expect(notYet(rounds[0], {})).toEqual([]);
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
  expect(words({})).toBe("6 s to think");
  expect(words({ thinkMs: 75_000 })).toBe("1 min 15 s to think");
  expect(words({ shown: { ...shown, passage: "A bone." } })).toBe(
    "6 s to read and think"
  );
  expect(
    words({ shown: { ...shown, passage: "A bone.", wasPassageRead: true } })
  ).toBe("6 s to think");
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
