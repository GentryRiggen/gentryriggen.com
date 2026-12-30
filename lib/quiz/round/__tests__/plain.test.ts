import type { Ask, PlainQuestion } from "../../types";
import {
  advance,
  advancePlain,
  currentAsk,
  type Answered,
  type Feedback,
  type Item,
  type Stage,
} from "../machine";

// A grown-up's own question: a hint, the answer, and once more.

const SPOKEN: PlainQuestion = {
  id: "set-lighthouse00000001-1",
  say: "Why is the light up so high?",
  otherWay: "What good does it do to put the light on a tall tower?",
  hint: "Think of a ship far away.",
  answer: "So ships far away can see it.",
  expected: {
    kind: "open",
    accept: ["so ships can see it"],
    mustInclude: "Says it can be seen from far off.",
    commonMistakes: [],
  },
};
const TAPPED: PlainQuestion = {
  ...SPOKEN,
  expected: { kind: "tap", answer: "a keeper" },
  choices: [{ label: "a keeper" }, { label: "a baker" }, { label: "a pilot" }],
};

const ask = (tries: 0 | 1): Stage => ({ at: "ask", tries });
const recall: Stage = { at: "recall" };
const done = (
  result: "knew" | "learned" | "not_yet" | "needs_parent"
): Stage => ({ at: "done", result });

const item = (stage: Stage, more: Partial<Item> = {}): Item => ({
  questionId: SPOKEN.id,
  wording: 0,
  stage,
  unclear: 0,
  failures: 0,
  listen: false,
  isRedo: false,
  ...more,
});

type Row = [
  what: string,
  at: Stage,
  answers: Answered[],
  then: Stage,
  feedback: Feedback,
  more?: { before?: Partial<Item>; after?: Partial<Item> },
];

const BOTH: Row[] = [
  ["knows it", ask(0), ["right"], done("knew"), "yes"],
  [
    "knows it when it is sent back",
    ask(0),
    ["right"],
    done("learned"),
    "yes",
    { before: { isRedo: true } },
  ],
  ["misses it", ask(0), ["wrong"], ask(1), "hint"],
  ["doesn't know", ask(0), ["dont_know"], recall, "answer"],
  ["gets it with the hint", ask(1), ["right"], done("learned"), "yes"],
  ["misses it again", ask(1), ["wrong", "dont_know"], recall, "answer"],
  ["can say it now", recall, ["right"], done("learned"), "yes"],
  ["still can't", recall, ["wrong", "dont_know"], done("not_yet"), "answer"],
  ...[ask(0), ask(1), recall].flatMap((at): Row[] => [
    [
      `our machine fails, ${at.at}`,
      at,
      ["failed"],
      at,
      "say_again",
      { after: { failures: 1 } },
    ],
    [
      `our machine fails twice, ${at.at}`,
      at,
      ["failed"],
      done("needs_parent"),
      "move_on",
      { before: { failures: 1 }, after: { failures: 2 } },
    ],
  ]),
];

const SPOKEN_ONLY: Row[] = [
  ["nearly", ask(0), ["close"], ask(1), "hint"],
  ["nearly, twice", ask(1), ["close"], recall, "answer"],
  ["nearly, at the end", recall, ["close"], done("not_yet"), "answer"],
  ...[ask(0), ask(1), recall].flatMap((at): Row[] => [
    [
      `nobody could make it out, ${at.at}`,
      at,
      ["unclear", "unheard"],
      at,
      "say_again",
      { after: { unclear: 1 } },
    ],
    [
      `nobody could make it out again, ${at.at}`,
      at,
      ["unclear", "unheard"],
      done("needs_parent"),
      "move_on",
      { before: { unclear: 1 }, after: { unclear: 2, listen: true } },
    ],
    [
      `no microphone, ${at.at}`,
      at,
      ["no_mic"],
      done("needs_parent"),
      "move_on",
    ],
  ]),
];

const check = (q: Ask, rows: Row[]) =>
  it.each(rows)("%s", (_, at, answers, then, feedback, more = {}) => {
    const { before = {}, after = {} } = more;
    for (const answer of answers) {
      expect(advancePlain(item(at, before), q, answer)).toEqual({
        item: item(then, { ...before, ...after }),
        feedback,
      });
    }
  });

describe("a question without a lesson, spoken", () =>
  check(SPOKEN, [...BOTH, ...SPOKEN_ONLY]));
describe("a question without a lesson, tapped", () => {
  check(TAPPED, BOTH);
  it("can't be half tapped", () => {
    expect(() => advancePlain(item(recall), TAPPED, "unclear")).toThrow();
  });
});

it("is over within 5 answers, whatever they are", () => {
  const every: Answered[] = [
    "right",
    "close",
    "wrong",
    "unclear",
    "dont_know",
    "failed",
    "unheard",
  ];
  let most = 0;
  const go = (now: Item, answers: number) => {
    if (now.stage.at === "done") {
      most = Math.max(most, answers);
      return;
    }
    expect(answers).toBeLessThan(5);
    for (const one of every) {
      go(advancePlain(now, SPOKEN, one).item, answers + 1);
    }
  };
  go(item(ask(0)), 0);
  expect(most).toBe(5);
});

it("asks the last time in the wording they didn't just miss", () => {
  const says = (stage: Stage, wording: 0 | 1) =>
    currentAsk(SPOKEN, item(stage, { wording })).say;
  expect(says(ask(1), 0)).toBe(SPOKEN.say);
  expect(says(recall, 0)).toBe(SPOKEN.otherWay);
  expect(says(ask(1), 1)).toBe(SPOKEN.otherWay);
  expect(says(recall, 1)).toBe(SPOKEN.say);
  expect(currentAsk(TAPPED, item(recall)).choices).toEqual(TAPPED.choices);
});

it("has no lesson, and one of ours has no such end", () => {
  const lesson: Stage = { at: "lesson", step: 0, tries: 0 };
  for (const stage of [lesson, { at: "prove" } as const]) {
    expect(() => currentAsk(SPOKEN, item(stage))).toThrow();
    expect(() => advancePlain(item(stage), SPOKEN, "right")).toThrow();
  }
  expect(() => advance(item(recall), SPOKEN, "wrong", 0)).toThrow();
});
