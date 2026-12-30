import { QUESTIONS } from "../../curriculum";
import type { Verdict } from "../../judge/codeJudge";
import type { Ask, Question } from "../../types";
import { advance, currentAsk } from "../machine";
import type { Answered, Feedback, Item, Stage } from "../machine";

const PHRASE: Ask = {
  say: "What is it?",
  expected: {
    kind: "phrase",
    accept: ["sun"],
    mustInclude: "",
    commonMistakes: [],
  },
};
const READING: Ask = {
  say: "Read it.",
  passage: "The cat sat down.",
  expected: { kind: "readAloud" },
};

const TAP: Ask = {
  say: "Which is it?",
  choices: [{ label: "one" }, { label: "two" }, { label: "three" }],
  expected: { kind: "tap", answer: "two" },
};

const ask = (tries: 0 | 1, again?: true): Stage => ({
  at: "ask",
  tries,
  ...(again && { again }),
});
const prove: Stage = { at: "prove" };
const step = (n: 0 | 1 | 2, tries: 0 | 1): Stage => ({
  at: "lesson",
  step: n,
  tries,
});
const check = (
  pass: 0 | 1 | 2,
  more: { right?: 1; again?: true } = {}
): Stage => ({ at: "check", pass, ...more });
const done = (result: "knew" | "learned" | "not_yet" | "needs_parent") => ({
  at: "done" as const,
  result,
});

const item = (stage: Stage, more: Partial<Item> = {}): Item => ({
  questionId: "q",
  wording: 0,
  stage,
  unclear: 0,
  failures: 0,
  listen: false,
  isRedo: false,
  ...more,
});

type Answer = Answered;

const MISSES: Verdict[] = ["close", "wrong", "dont_know"];
const TAP_MISSES: Verdict[] = ["wrong", "dont_know"];

interface Row {
  from: Stage;
  verdicts: Answer[];
  to: Stage;
  feedback: Feedback;
  asked?: Ask;
  before?: Partial<Item>;
  after?: Partial<Item>;
  lessons?: number;
}

const ROWS: [string, Row][] = [
  [
    "knows it",
    { from: ask(0), verdicts: ["right"], to: done("knew"), feedback: "yes" },
  ],
  [
    "a redo is only ever learned",
    {
      from: ask(0),
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
      before: { isRedo: true },
    },
  ],
  [
    "a first miss gets the hint",
    {
      from: ask(0),
      verdicts: ["close", "wrong"],
      to: ask(1),
      feedback: "hint",
    },
  ],
  [
    "right after the hint",
    { from: ask(1), verdicts: ["right"], to: done("learned"), feedback: "yes" },
  ],
  [
    "nearly read is asked for once more",
    {
      from: ask(0),
      asked: READING,
      verdicts: ["close"],
      to: ask(1, true),
      feedback: "once_more",
    },
  ],
  [
    "nearly read after the hint is asked for once more too",
    {
      from: ask(1),
      asked: READING,
      verdicts: ["close"],
      to: ask(1, true),
      feedback: "once_more",
      after: { unclear: 1 },
    },
  ],
  [
    "nearly read twice goes to the parent",
    {
      from: ask(1, true),
      asked: READING,
      verdicts: ["close"],
      to: done("needs_parent"),
      feedback: "move_on",
      after: { listen: true },
    },
  ],
  [
    "nearly read with no extra goes left goes to the parent",
    {
      from: ask(1),
      asked: READING,
      verdicts: ["close"],
      to: done("needs_parent"),
      feedback: "move_on",
      before: { unclear: 2 },
      after: { listen: true },
    },
  ],
  [
    "read well once more is learned",
    {
      from: ask(1, true),
      asked: READING,
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
    },
  ],
  [
    "read wrong after once more is a lesson",
    {
      from: ask(1, true),
      asked: READING,
      verdicts: ["wrong", "dont_know"],
      to: step(0, 0),
      feedback: "lesson",
    },
  ],
  [
    "a check nearly read is asked for once more",
    {
      from: check(1),
      asked: READING,
      verdicts: ["close"],
      to: check(1, { again: true }),
      feedback: "once_more",
      after: { unclear: 1 },
    },
  ],
  [
    "a check nearly read twice goes to the parent",
    {
      from: check(0, { again: true }),
      asked: READING,
      verdicts: ["close"],
      to: done("needs_parent"),
      feedback: "move_on",
      after: { listen: true },
    },
  ],
  [
    "a check read wrong after once more is a miss",
    {
      from: check(0, { again: true }),
      asked: READING,
      verdicts: ["wrong", "dont_know"],
      to: check(1),
      feedback: "explain_again",
    },
  ],
  [
    "a check read well once more is learned",
    {
      from: check(0, { again: true }),
      asked: READING,
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
    },
  ],
  [
    "a step nearly read gets its hint",
    {
      from: step(0, 0),
      asked: READING,
      verdicts: ["close"],
      to: step(0, 1),
      feedback: "hint",
    },
  ],
  [
    "a right first tap has to be proved",
    {
      from: ask(0),
      asked: TAP,
      verdicts: ["right"],
      to: prove,
      feedback: "prove",
    },
  ],
  [
    "a proved tap is known",
    {
      from: prove,
      asked: TAP,
      verdicts: ["right"],
      to: done("knew"),
      feedback: "yes",
    },
  ],
  [
    "a proved redo is learned",
    {
      from: prove,
      asked: TAP,
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
      before: { isRedo: true },
    },
  ],
  ...[ask(0), prove].flatMap((from): [string, Row][] => [
    [
      `a missed tap at the ${from.at} is a lesson`,
      {
        from,
        asked: TAP,
        verdicts: TAP_MISSES,
        to: step(0, 0),
        feedback: "lesson",
        lessons: 1,
      },
    ],
    [
      `a missed tap at the ${from.at} can't start a third lesson`,
      {
        from,
        asked: TAP,
        verdicts: TAP_MISSES,
        to: done("not_yet"),
        feedback: "answer",
        lessons: 2,
      },
    ],
  ]),
  [
    "a wrong tap on a step is never tried again",
    {
      from: step(0, 0),
      asked: TAP,
      verdicts: ["wrong"],
      to: step(1, 0),
      feedback: "step_answer",
    },
  ],
  [
    "I don't know on a tapped step gets the hint",
    {
      from: step(2, 0),
      asked: TAP,
      verdicts: ["dont_know"],
      to: step(2, 1),
      feedback: "hint",
    },
  ],
  [
    "a miss after a tapped step's hint",
    {
      from: step(2, 1),
      asked: TAP,
      verdicts: TAP_MISSES,
      to: check(0),
      feedback: "step_answer",
    },
  ],
  [
    "the first right check of a tapped question",
    {
      from: check(0),
      asked: TAP,
      verdicts: ["right"],
      to: check(1, { right: 1 }),
      feedback: "yes",
    },
  ],
  [
    "right, then right",
    {
      from: check(1, { right: 1 }),
      asked: TAP,
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
    },
  ],
  [
    "the first missed check of a tapped question",
    {
      from: check(0),
      asked: TAP,
      verdicts: TAP_MISSES,
      to: check(1),
      feedback: "explain_again",
    },
  ],
  [
    "right, then a miss",
    {
      from: check(1, { right: 1 }),
      asked: TAP,
      verdicts: TAP_MISSES,
      to: check(2, { right: 1 }),
      feedback: "explain_again",
    },
  ],
  [
    "a miss, then right",
    {
      from: check(1),
      asked: TAP,
      verdicts: ["right"],
      to: check(2, { right: 1 }),
      feedback: "yes",
    },
  ],
  [
    "a miss, then a miss",
    {
      from: check(1),
      asked: TAP,
      verdicts: TAP_MISSES,
      to: done("not_yet"),
      feedback: "answer",
    },
  ],
  [
    "one of each, then right",
    {
      from: check(2, { right: 1 }),
      asked: TAP,
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
    },
  ],
  [
    "one of each, then a miss",
    {
      from: check(2, { right: 1 }),
      asked: TAP,
      verdicts: TAP_MISSES,
      to: done("not_yet"),
      feedback: "answer",
    },
  ],
  ...[ask(0), ask(1), step(1, 0), check(1)].map((from): [string, Row] => [
    `no microphone at ${JSON.stringify(from)}`,
    {
      from,
      asked: READING,
      verdicts: ["no_mic"],
      to: done("needs_parent"),
      feedback: "move_on",
    },
  ]),
  [
    "wrong twice at reading aloud is a lesson",
    {
      from: ask(1),
      asked: READING,
      verdicts: ["wrong", "dont_know"],
      to: step(0, 0),
      feedback: "lesson",
    },
  ],
  [
    "any other second miss is a lesson",
    { from: ask(1), verdicts: MISSES, to: step(0, 0), feedback: "lesson" },
  ],
  [
    "I don't know goes straight to the lesson",
    {
      from: ask(0),
      verdicts: ["dont_know"],
      to: step(0, 0),
      feedback: "lesson",
    },
  ],
  [
    "no third lesson after I don't know",
    {
      from: ask(0),
      verdicts: ["dont_know"],
      to: done("not_yet"),
      feedback: "answer",
      lessons: 2,
    },
  ],
  [
    "no third lesson after two misses",
    {
      from: ask(1),
      verdicts: MISSES,
      to: done("not_yet"),
      feedback: "answer",
      lessons: 3,
    },
  ],
  [
    "a second lesson is fine",
    {
      from: ask(1),
      verdicts: ["wrong"],
      to: step(0, 0),
      feedback: "lesson",
      lessons: 1,
    },
  ],
  [
    "a right step goes on",
    { from: step(0, 0), verdicts: ["right"], to: step(1, 0), feedback: "yes" },
  ],
  [
    "a right step after its hint goes on",
    { from: step(1, 1), verdicts: ["right"], to: step(2, 0), feedback: "yes" },
  ],
  [
    "the last step leads to the check",
    { from: step(2, 0), verdicts: ["right"], to: check(0), feedback: "yes" },
  ],
  [
    "a first miss on a step",
    { from: step(1, 0), verdicts: MISSES, to: step(1, 1), feedback: "hint" },
  ],
  [
    "a second miss on a step",
    {
      from: step(1, 1),
      verdicts: MISSES,
      to: step(2, 0),
      feedback: "step_answer",
    },
  ],
  [
    "a second miss on the last step",
    {
      from: step(2, 1),
      verdicts: MISSES,
      to: check(0),
      feedback: "step_answer",
    },
  ],
  [
    "a missed first check",
    {
      from: check(0),
      verdicts: MISSES,
      to: check(1),
      feedback: "explain_again",
    },
  ],
  [
    "a missed second check",
    {
      from: check(1),
      verdicts: MISSES,
      to: done("not_yet"),
      feedback: "answer",
    },
  ],
  [
    "a passed first check",
    {
      from: check(0),
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
    },
  ],
  [
    "a passed second check",
    {
      from: check(1),
      verdicts: ["right"],
      to: done("learned"),
      feedback: "yes",
    },
  ],
  [
    "the first unclear",
    {
      from: step(1, 0),
      verdicts: ["unclear"],
      to: step(1, 0),
      feedback: "say_again",
      after: { unclear: 1 },
    },
  ],
  [
    "the second unclear",
    {
      from: check(1),
      verdicts: ["unclear"],
      to: check(1),
      feedback: "say_again",
      before: { unclear: 1 },
      after: { unclear: 2 },
    },
  ],
  [
    "a third unclear is a miss where it stands",
    {
      from: ask(0),
      verdicts: ["unclear"],
      to: ask(1),
      feedback: "hint",
      before: { unclear: 2 },
      after: { unclear: 3, listen: true },
    },
  ],
  [
    "a third unclear at reading aloud opens the lesson",
    {
      from: ask(1),
      asked: READING,
      verdicts: ["unclear"],
      to: step(0, 0),
      feedback: "lesson",
      before: { unclear: 2 },
      after: { unclear: 3, listen: true },
    },
  ],
  [
    "a third unclear on the last check",
    {
      from: check(1),
      verdicts: ["unclear"],
      to: done("not_yet"),
      feedback: "answer",
      before: { unclear: 4 },
      after: { unclear: 5, listen: true },
    },
  ],
  [
    "a third unclear can't start a third lesson",
    {
      from: ask(1),
      verdicts: ["unclear"],
      to: done("not_yet"),
      feedback: "answer",
      lessons: 2,
      before: { unclear: 2 },
      after: { unclear: 3, listen: true },
    },
  ],
  [
    "silence is asked for again, like any unclear",
    {
      from: step(1, 0),
      verdicts: ["unheard"],
      to: step(1, 0),
      feedback: "say_again",
      before: { unclear: 1 },
      after: { unclear: 2 },
    },
  ],
  ...[ask(0), ask(1), step(1, 0), check(1)].map((from): [string, Row] => [
    `silence a third time is never wrong, at ${JSON.stringify(from)}`,
    {
      from,
      verdicts: ["unheard"],
      to: done("needs_parent"),
      feedback: "move_on",
      before: { unclear: 2 },
      after: { unclear: 3, listen: true },
    },
  ]),
  [
    "the first failure",
    {
      from: step(2, 1),
      verdicts: ["failed"],
      to: step(2, 1),
      feedback: "say_again",
      after: { failures: 1 },
    },
  ],
  [
    "a second failure anywhere in the item",
    {
      from: check(0),
      verdicts: ["failed"],
      to: done("needs_parent"),
      feedback: "move_on",
      before: { failures: 1 },
      after: { failures: 2 },
    },
  ],
];

describe("advance", () => {
  describe.each(ROWS)("%s", (_, row) => {
    it.each(row.verdicts)("on %s", (verdict) => {
      const from = item(row.from, row.before);
      const copy = JSON.parse(JSON.stringify(from));
      const result = advance(
        from,
        row.asked ?? PHRASE,
        verdict,
        row.lessons ?? 0
      );
      expect(result.feedback).toBe(row.feedback);
      expect(result.item).toEqual(
        item(row.to, { ...row.before, ...row.after })
      );
      expect(from).toEqual(copy);
    });
  });

  it("refuses a finished item", () => {
    expect(() => advance(item(done("knew")), PHRASE, "right", 0)).toThrow();
  });

  it.each(["close", "unclear", "unheard", "no_mic"] as const)(
    "refuses %s for a tap",
    (verdict) => {
      expect(() => advance(item(ask(0)), TAP, verdict, 0)).toThrow();
    }
  );

  it("takes a failure on a tapped ask like any other", () => {
    expect(advance(item(prove), TAP, "failed", 0)).toEqual({
      item: item(prove, { failures: 1 }),
      feedback: "say_again",
    });
  });

  /** What each kind of question asks at a stage. */
  const KINDS: [string, (stage: Stage) => Ask][] = [
    ["spoken", () => PHRASE],
    ["read aloud", () => READING],
    ["tapped", () => TAP],
    ["spoken, with tapped steps", (s) => (s.at === "lesson" ? TAP : PHRASE)],
    ["read aloud, tapped steps", (s) => (s.at === "lesson" ? TAP : READING)],
  ];
  const SPOKEN: Answer[] = [
    "right",
    "close",
    "wrong",
    "unclear",
    "unheard",
    "dont_know",
    "no_mic",
  ];
  const TAPPED: Answer[] = ["right", "wrong", "dont_know"];
  const answersTo = (asked: Ask, mayFail: boolean): Answer[] => [
    ...(asked.expected.kind === "tap" ? TAPPED : SPOKEN),
    ...(mayFail ? ["failed" as const] : []),
  ];

  /** A small repeatable random, so a failure can be run again. */
  function seeded(seed: number): () => number {
    let state = seed;
    return () => {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    };
  }

  describe.each(KINDS)("always finishes: %s", (_, askAt) => {
    it.each([
      ["nothing fails", false, 12],
      ["a machine can fail", true, 13],
    ])("%s", (__, mayFail, most) => {
      let longest = 0;
      for (let seed = 1; seed <= 4000; seed += 1) {
        const random = seeded(seed * 7919);
        const pick = <T>(from: T[]) => from[Math.floor(random() * from.length)];
        let current = item(ask(0), { isRedo: random() < 0.2 });
        const lessons = pick([0, 1, 2]);
        // Half the time, hard going: what keeps an item open longest.
        const isHard = random() < 0.5;
        let answers = 0;
        while (current.stage.at !== "done" && answers < 40) {
          const asked = askAt(current.stage);
          const all = answersTo(asked, mayFail);
          const slow = all.filter(
            (a) => a !== "right" && a !== "no_mic" && a !== "unheard"
          );
          const answer = pick(isHard ? slow : all);
          current = advance(current, asked, answer, lessons).item;
          answers += 1;
        }
        longest = Math.max(longest, answers);
      }
      expect(longest).toBeLessThanOrEqual(most);
      expect(longest).toBeGreaterThan(8);
    });

    it.each([
      ["nothing fails", false, 12],
      ["a machine can fail", true, 13],
    ])("whatever is answered: %s", (__, mayFail, most) => {
      const known = new Map<string, number>();
      const longestFrom = (from: Item): number => {
        if (from.stage.at === "done") return 0;
        const key = JSON.stringify(from);
        const before = known.get(key);
        if (before !== undefined) return before;
        const asked = askAt(from.stage);
        const longest = Math.max(
          ...answersTo(asked, mayFail).map(
            (answer) => 1 + longestFrom(advance(from, asked, answer, 0).item)
          )
        );
        known.set(key, longest);
        return longest;
      };
      expect(longestFrom(item(ask(0)))).toBeLessThanOrEqual(most);
    });
  });

  it("can take 12 answers, and 13 with one failure", () => {
    const longest = (verdicts: Answer[]) =>
      verdicts.reduce(
        (current, verdict) => advance(current, PHRASE, verdict, 0).item,
        item(ask(0))
      );
    const worst: Verdict[] = ["unclear", "unclear"];
    worst.push(...Array<Verdict>(10).fill("wrong"));
    expect(longest(worst.slice(0, -1)).stage.at).toBe("check");
    expect(longest(worst).stage).toEqual(done("not_yet"));
    expect(longest(["failed", ...worst]).stage).toEqual(done("not_yet"));
  });
});

describe("currentAsk", () => {
  const q = QUESTIONS.find((one) => one.passage && !one.prove)!;

  it("asks the question in its wording", () => {
    const first = currentAsk(q, item(ask(0)));
    expect(first.say).toBe(q.say);
    expect(first.passage).toBe(q.passage);
    expect(first.expected).toBe(q.expected);
    expect(currentAsk(q, item(ask(1), { wording: 1 })).say).toBe(q.otherWay);
  });

  it("carries none of the question's answers along", () => {
    for (const one of QUESTIONS) {
      const keys = Object.keys(currentAsk(one, item(ask(0))));
      for (const key of keys) {
        expect([
          "say",
          "passage",
          "picture",
          "expected",
          "hearFirst",
          "choices",
          "quietChoices",
        ]).toContain(key);
      }
    }
  });

  it("asks the lesson's step and check", () => {
    expect(currentAsk(q, item(step(2, 1), { wording: 1 }))).toBe(
      q.lesson.steps[2].ask
    );
    expect(currentAsk(q, item(check(1)))).toBe(q.checks[1]);
  });

  it("asks a tapped question with its choices, its proof and three checks", () => {
    const choices = TAP.choices!;
    const tapped: Question = {
      ...q,
      ...TAP,
      quietChoices: true,
      prove: { ...TAP, say: "And this?" },
      checks: [1, 2, 3].map((n) => ({ ...TAP, say: `Check ${n}?` })),
    };
    const first = currentAsk(tapped, item(ask(0)));
    expect(first.choices).toBe(choices);
    expect(first.quietChoices).toBe(true);
    expect(currentAsk(tapped, item(prove))).toBe(tapped.prove);
    expect(currentAsk(tapped, item(check(2, { right: 1 })))).toBe(
      tapped.checks[2]
    );
    expect(() => currentAsk(q, item(prove))).toThrow();
    expect(() => currentAsk(q, item(check(2)))).toThrow();
  });

  it("has nothing to ask when done", () => {
    expect(() => currentAsk(q, item(done("knew")))).toThrow();
  });
});
