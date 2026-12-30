import { QUESTIONS } from "../../curriculum";
import type { Verdict } from "../../judge/codeJudge";
import type { Ask, Question } from "../../types";
import { advance, currentAsk, stepsLeft, withStep } from "../machine";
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
const NOT_MADE_OUT: Answer[] = ["unclear", "unheard"];

interface More {
  before?: Partial<Item>;
  after?: Partial<Item>;
  lessons?: number;
}

/** What is asked, where, how it is answered, and what comes of it. */
type Row = [string, Ask, Stage, Answer[], Stage, Feedback, More?];

const toParent = done("needs_parent");
const listen: More = { after: { listen: true } };
const isRedo: More = { before: { isRedo: true } };

const ROWS: Row[] = [
  // The question itself.
  ["knows it", PHRASE, ask(0), ["right"], done("knew"), "yes"],
  ["knows a redo", PHRASE, ask(0), ["right"], done("learned"), "yes", isRedo],
  ["first miss", PHRASE, ask(0), ["close", "wrong"], ask(1), "hint"],
  ["after the hint", PHRASE, ask(1), ["right"], done("learned"), "yes"],
  [
    "missed after the hint",
    PHRASE,
    ask(1),
    ["close", "wrong"],
    step(2, 0),
    "lesson",
  ],
  ["I don't know", PHRASE, ask(0), ["dont_know"], step(0, 0), "lesson"],
  [
    "a second lesson",
    PHRASE,
    ask(1),
    ["wrong"],
    step(2, 0),
    "lesson",
    { lessons: 1 },
  ],
  [
    "no third lesson",
    PHRASE,
    ask(1),
    MISSES,
    done("not_yet"),
    "answer",
    { lessons: 2 },
  ],
  [
    "no third lesson for I don't know",
    PHRASE,
    ask(0),
    ["dont_know"],
    done("not_yet"),
    "answer",
    { lessons: 2 },
  ],

  // A tapped one: right has to be proved, and there is no second try.
  ["right tap", TAP, ask(0), ["right"], prove, "prove"],
  ["proved", TAP, prove, ["right"], done("knew"), "yes"],
  ["proved redo", TAP, prove, ["right"], done("learned"), "yes", isRedo],
  ...[ask(0), prove].flatMap((from): Row[] => [
    [`wrong tap, ${from.at}`, TAP, from, ["wrong"], step(2, 0), "lesson"],
    [
      `I don't know, tapped, ${from.at}`,
      TAP,
      from,
      ["dont_know"],
      step(0, 0),
      "lesson",
    ],
    [
      `no third lesson, ${from.at}`,
      TAP,
      from,
      TAP_MISSES,
      done("not_yet"),
      "answer",
      { lessons: 2 },
    ],
  ]),

  // A lesson step has one try, whatever it is. The last leads to the check.
  ...[PHRASE, READING, TAP].flatMap((asked) =>
    ([0, 1, 2] as const).flatMap((n): Row[] => {
      const next = n === 2 ? check(0) : step(n === 0 ? 1 : 2, 0);
      const misses = asked === TAP ? TAP_MISSES : MISSES;
      const name = `step ${n}, ${asked.expected.kind}`;
      return [
        [name, asked, step(n, 0), ["right"], next, "yes"],
        [name, asked, step(n, 0), misses, next, "step_answer"],
      ];
    })
  ),
  [
    "the other wording's check",
    PHRASE,
    step(2, 0),
    ["right"],
    check(1),
    "yes",
    { before: { wording: 1 } },
  ],

  // One check, whichever it is.
  ...[PHRASE, TAP].flatMap((asked) =>
    ([0, 1] as const).flatMap((pass): Row[] => {
      const misses = asked === TAP ? TAP_MISSES : MISSES;
      const name = `check ${pass}, ${asked.expected.kind}`;
      return [
        [name, asked, check(pass), ["right"], done("learned"), "yes"],
        [name, asked, check(pass), misses, done("not_yet"), "answer"],
      ];
    })
  ),

  // Nearly read is never wrong: once more, and then the parent listens.
  ["nearly read", READING, ask(0), ["close"], ask(1, true), "once_more"],
  [
    "nearly read after the hint",
    READING,
    ask(1),
    ["close"],
    ask(1, true),
    "once_more",
    { after: { unclear: 1 } },
  ],
  [
    "nearly read twice",
    READING,
    ask(1, true),
    ["close"],
    toParent,
    "move_on",
    listen,
  ],
  [
    "well read once more",
    READING,
    ask(1, true),
    ["right"],
    done("learned"),
    "yes",
  ],
  ["misread once more", READING, ask(1, true), ["wrong"], step(2, 0), "lesson"],
  [
    "a check nearly read",
    READING,
    check(1),
    ["close"],
    check(1, { again: true }),
    "once_more",
    { after: { unclear: 1 } },
  ],
  [
    "a check nearly read twice",
    READING,
    check(0, { again: true }),
    ["close"],
    toParent,
    "move_on",
    listen,
  ],
  [
    "a check misread once more",
    READING,
    check(0, { again: true }),
    ["wrong", "dont_know"],
    done("not_yet"),
    "answer",
  ],
  [
    "a check well read once more",
    READING,
    check(0, { again: true }),
    ["right"],
    done("learned"),
    "yes",
  ],
  ...[ask(1), check(0)].map((from): Row => [
    `nearly read, no extra go left, ${from.at}`,
    READING,
    from,
    ["close"],
    toParent,
    "move_on",
    { before: { unclear: 1 }, ...listen },
  ]),

  // Not made out: asked for again, once. Then the parent's, and never a miss.
  ...[ask(0), ask(1), step(1, 0), check(1)].map((from): Row => [
    `not made out, ${JSON.stringify(from)}`,
    PHRASE,
    from,
    NOT_MADE_OUT,
    from,
    "say_again",
    { after: { unclear: 1 } },
  ]),
  // With 2, it is from a round begun before 1.3.0, which gave two extra goes.
  ...[ask(0), ask(1), check(1)].flatMap((from) =>
    [1, 2].map((unclear): Row => [
      `not made out again, after ${unclear}, ${JSON.stringify(from)}`,
      READING,
      from,
      NOT_MADE_OUT,
      toParent,
      "move_on",
      { before: { unclear }, after: { unclear: unclear + 1, listen: true } },
    ])
  ),
  [
    "not made out again in a lesson",
    PHRASE,
    step(1, 0),
    NOT_MADE_OUT,
    step(2, 0),
    "step_answer",
    { before: { unclear: 1 }, after: { unclear: 2 } },
  ],
  [
    "not made out at all in a lesson",
    PHRASE,
    step(2, 0),
    NOT_MADE_OUT,
    check(0),
    "step_answer",
    { before: { unclear: 3 }, after: { unclear: 4 } },
  ],

  // Not the child's doing.
  ...[ask(0), ask(1), step(1, 0), check(1)].map((from): Row => [
    `no microphone, ${JSON.stringify(from)}`,
    READING,
    from,
    ["no_mic"],
    toParent,
    "move_on",
  ]),
  ...[PHRASE, TAP].flatMap((asked): Row[] => [
    [
      `a machine failed, ${asked.expected.kind}`,
      asked,
      step(2, 0),
      ["failed"],
      step(2, 0),
      "say_again",
      { after: { failures: 1 } },
    ],
    [
      `a machine failed again, ${asked.expected.kind}`,
      asked,
      check(0),
      ["failed"],
      toParent,
      "move_on",
      { before: { failures: 1 }, after: { failures: 2 } },
    ],
  ]),

  // Where a round begun before 1.3.0 may still be: it ends the same way.
  ["an old second try", PHRASE, step(0, 1), MISSES, step(1, 0), "step_answer"],
  ...[
    check(1),
    check(1, { right: 1 }),
    check(2),
    check(2, { right: 1 }),
  ].flatMap((from): Row[] => {
    const name = `an old ${JSON.stringify(from)}`;
    return [
      [name, TAP, from, ["right"], done("learned"), "yes"],
      [name, TAP, from, TAP_MISSES, done("not_yet"), "answer"],
    ];
  }),
];

describe("advance", () => {
  const CASES = ROWS.flatMap(([name, asked, from, answers, to, said, more]) =>
    answers.map((answer) => ({ name, asked, from, answer, to, said, more }))
  );

  it.each(CASES)(
    "$name: $answer",
    ({ asked, from, answer, to, said, more = {} }) => {
      const start = item(from, more.before);
      const copy = JSON.parse(JSON.stringify(start));
      expect(advance(start, asked, answer, more.lessons ?? 0)).toEqual({
        item: item(to, { ...more.before, ...more.after }),
        feedback: said,
      });
      expect(start).toEqual(copy);
    }
  );

  it("refuses a finished item", () => {
    expect(() => advance(item(done("knew")), PHRASE, "right", 0)).toThrow();
  });

  it.each(["close", "unclear", "unheard", "no_mic"] as const)(
    "refuses %s for a tap",
    (verdict) => {
      expect(() => advance(item(ask(0)), TAP, verdict, 0)).toThrow();
    }
  );

  /** What each kind of question asks at a stage. */
  const KINDS: [string, (stage: Stage) => Ask][] = [
    ["spoken", () => PHRASE],
    ["read aloud", () => READING],
    ["tapped", () => TAP],
    ["spoken, with tapped steps", (s) => (s.at === "lesson" ? TAP : PHRASE)],
    ["read aloud, tapped steps", (s) => (s.at === "lesson" ? TAP : READING)],
  ];
  const SPOKEN: Answer[] = ["right", ...MISSES, ...NOT_MADE_OUT, "no_mic"];
  const TAPPED: Answer[] = ["right", ...TAP_MISSES];

  /** The answers of the longest way through, whatever is answered. */
  function longestWay(
    from: Item,
    askAt: (stage: Stage) => Ask,
    mayFail: boolean
  ): Answer[] {
    const known = new Map<string, Answer[]>();
    const walk = (at: Item, depth: number): Answer[] => {
      if (at.stage.at === "done") return [];
      if (depth > 40) throw new Error("It never finishes");
      const key = JSON.stringify(at);
      const before = known.get(key);
      if (before) return before;
      const asked = askAt(at.stage);
      const answers: Answer[] = [
        ...(asked.expected.kind === "tap" ? TAPPED : SPOKEN),
        ...(mayFail ? ["failed" as const] : []),
      ];
      let longest: Answer[] = [];
      for (const answer of answers) {
        const rest = walk(advance(at, asked, answer, 0).item, depth + 1);
        if (rest.length + 1 > longest.length) longest = [answer, ...rest];
      }
      known.set(key, longest);
      return longest;
    };
    return walk(from, 0);
  }

  describe.each(KINDS)("always finishes: %s", (_, askAt) => {
    it.each([
      ["nothing fails", false, 6],
      ["a machine can fail", true, 7],
    ])("%s", (__, mayFail, most) => {
      const way = longestWay(item(ask(0)), askAt, mayFail);
      // A failure says which way it got so long.
      expect(way.length > most ? way : []).toEqual([]);
      expect(way.length).toBeGreaterThan(most - 1);
    });

    it("from anywhere an old round may be", () => {
      const old = [
        ...([0, 1, 2] as const).map((n) => step(n, 1)),
        ...([0, 1, 2] as const).flatMap((n) => [
          check(n),
          check(n, { right: 1 }),
        ]),
      ];
      for (const stage of old) {
        for (const unclear of [0, 2, 5]) {
          const way = longestWay(item(stage, { unclear }), askAt, true);
          expect(way.length).toBeLessThanOrEqual(6);
        }
      }
    });
  });

  it("can take 6 answers, and 7 with one failure", () => {
    const after = (answers: Answer[]) =>
      answers.reduce(
        (current, answer) => advance(current, PHRASE, answer, 0).item,
        item(ask(0))
      );
    const worst: Answer[] = ["unclear", "dont_know"];
    worst.push("wrong", "wrong", "wrong", "wrong");
    expect(after(worst.slice(0, -1)).stage).toEqual(check(0));
    expect(after(worst).stage).toEqual(done("not_yet"));
    expect(after(["failed", ...worst]).stage).toEqual(done("not_yet"));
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

  it("has a check for either wording of every question", () => {
    for (const one of QUESTIONS) {
      for (const pass of [0, 1] as const) {
        expect(currentAsk(one, item(check(pass)))).toBe(one.checks[pass]);
      }
    }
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

describe("the steps of one question", () => {
  it("only ever fill up, whatever they answer, and end with none to come", () => {
    const answers: Answer[] = ["right", "wrong", "dont_know", "unclear"];
    const walk = (at: Item, depth: number, path: string) => {
      if (at.stage.at === "done") {
        expect([path, stepsLeft(at.stage)]).toEqual([path, 0]);
        return;
      }
      expect(stepsLeft(at.stage)).toBeGreaterThan(0);
      if (depth === 0) return;
      for (const answer of answers) {
        const after = withStep(at.stage, advance(at, PHRASE, answer, 0).item);
        const gained = (after.steps ?? 0) - (at.steps ?? 0);
        expect([path, answer, gained >= 0 && gained <= 1]).toEqual([
          path,
          answer,
          true,
        ]);
        walk(after, depth - 1, `${path} ${answer}`);
      }
    };
    walk(item(ask(0)), 6, "");
  });

  it("are one each, all the way through a lesson", () => {
    const gone: string[] = [];
    let at = item(step(0, 0), { steps: 2 });
    while (at.stage.at !== "done") {
      gone.push(`${at.steps} and ${stepsLeft(at.stage)}`);
      at = withStep(at.stage, advance(at, PHRASE, "right", 1).item);
    }
    expect(gone).toEqual(["2 and 4", "3 and 3", "4 and 2", "5 and 1"]);
  });

  it("aren't taken by the same question said again", () => {
    expect(withStep(ask(0), item(ask(0, true))).steps).toBeUndefined();
    expect(withStep(step(1, 0), item(step(1, 1))).steps).toBeUndefined();
    expect(withStep(ask(0), item(prove)).steps).toBe(1);
  });
});
