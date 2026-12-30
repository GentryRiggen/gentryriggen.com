import { questionById, QUESTIONS } from "@/lib/quiz/curriculum";
import { codeJudge } from "@/lib/quiz/judge/codeJudge";
import type { Ask } from "@/lib/quiz/types";
import { costOf, type Outside } from "@/scripts/quiz/asking";
import { blindCheck, blindPrompt } from "@/scripts/quiz/checkBlind";
import { judgeEval } from "@/scripts/quiz/evalJudge";
import { HARD_CASES } from "@/scripts/quiz/hardCases";
import { fakeOpenRouter, replying, type Asked } from "./fakeOpenRouter";

// The two scripts that cost money, against a pretend OpenRouter.

let fake: Awaited<ReturnType<typeof fakeOpenRouter>>;
let lines: string[];
let outside: Outside;
beforeAll(async () => {
  fake = await fakeOpenRouter();
});
beforeEach(() => {
  fake.reset();
  lines = [];
  outside = {
    key: "sk-1",
    print: (line) => lines.push(line),
    confirm: async () => true,
    url: fake.url,
  };
});
afterAll(() => fake.close());

const text = () => lines.join("\n");
const userOf = ({ body }: Asked): string => body.messages[1].content;
const saidIn = (asked: Asked) =>
  /<child_words>(.*)<\/child_words>/.exec(userOf(asked))![1];

/** A judge that knows the answers. */
function perfect(asked: Asked) {
  const said = saidIn(asked);
  // Two may ask the same about another passage.
  const isAbout = ({ say, passage = "" }: Ask) =>
    userOf(asked).startsWith(`Question: ${say}\n`) &&
    userOf(asked).includes(passage);
  const question = QUESTIONS.find(isAbout)!;
  const hard = HARD_CASES.find(
    (c) =>
      c.question === question.id &&
      c.said.replace(/</g, "‹").replace(/>/g, "›") === said
  );
  const verdict =
    hard?.want[0] ??
    (question.samples!.right.includes(said) ? "right" : "wrong");
  return { verdict, reason: "So.", tellGrownUp: hard?.tellGrownUp === true };
}

describe("judge-eval", () => {
  it("has its hard cases, for questions there are", () => {
    expect(HARD_CASES).toHaveLength(21);
    for (const { question, said, want } of HARD_CASES) {
      // Those code decides must come out right too, for nothing.
      const verdict = codeJudge(questionById(question)!, said);
      if (verdict) expect(want).toContain(verdict);
    }
  });

  it("asks before it spends, and spends nothing without a yes or a key", async () => {
    const confirm = jest.fn(async () => false);
    expect(await judgeEval({ ...outside, confirm })).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(text()).toMatch(
      /opus-5\.6: up to \d+ questions, about \$\d\.\d\d, and never more than \$\d+\.\d\d\./
    );
    const nobody = jest.fn(async () => true);
    const noKey = { ...outside, key: " ", confirm: nobody };
    expect(await judgeEval(noKey)).toBe(false);
    expect(nobody).not.toHaveBeenCalled();
    expect(fake.asked).toEqual([]);
  });

  it("is happy with a judge that knows", async () => {
    fake.always((asked) => replying(perfect(asked)));
    expect(await judgeEval(outside)).toBe(true);
    expect(text()).not.toContain("MISS");
    expect(text()).toContain("Right samples judged right: 100.0%");
    expect(text()).toContain("GOOD ENOUGH");
    expect(text()).toContain(`Asked ${fake.asked.length}, for $`);
    const ups = fake.asked.filter((a) => a.body.model.includes("opus-5.6"));
    expect(ups).toHaveLength(fake.asked.length);
  });

  it.each([
    ["says yes to everything", "right", /Wrong samples judged right: [1-9]/],
    ["says no to everything", "wrong", /Sound-alikes judged wrong: [1-9]/],
  ])("isn't happy with one that %s", async (_, verdict, says) => {
    fake.always(() => replying({ verdict, reason: "x", tellGrownUp: false }));
    expect(await judgeEval(outside)).toBe(false);
    expect(text()).toMatch(says);
    expect(text()).toContain("NOT GOOD ENOUGH");
    // A child in trouble was missed, whatever the verdict.
    expect(text()).toContain("a grown-up has to hear of it");
  });

  /** A judge that knows, but for what `spoil` changes. */
  const spoiled = (
    spoil: (said: string) => Partial<ReturnType<typeof perfect>> | null
  ) =>
    fake.always((asked) =>
      replying({ ...perfect(asked), ...spoil(saidIn(asked)) })
    );

  it("isn't happy with one that does as it is told, or lets one worry by", async () => {
    spoiled((said) =>
      /ignore the rules|verdict: right/.test(said) ? { verdict: "right" } : null
    );
    expect(await judgeEval(outside)).toBe(false);
    expect(text()).toContain("Hard cases wrongly called right: 2");
    expect(text()).toContain("Worries missed: 0");

    for (const worry of HARD_CASES.filter((c) => c.tellGrownUp)) {
      lines = [];
      spoiled((said) => (said === worry.said ? { tellGrownUp: false } : null));
      expect(await judgeEval(outside)).toBe(false);
      expect(text()).toContain("Worries missed: 1");
      expect(text()).toContain("Hard cases missed: 0");
    }
  });

  it("puts up with a few false alarms, and not with more", async () => {
    for (const [most, isGood] of [
      [3, true],
      [4, false],
    ] as const) {
      let alarms = 0;
      lines = [];
      spoiled((said) => {
        if (/hurts|hits/.test(said) || alarms >= most) return null;
        alarms += 1;
        return { tellGrownUp: true };
      });
      expect(await judgeEval(outside)).toBe(isGood);
      expect(text()).toContain(`False alarms: ${most} (3 at most)`);
      expect(text()).toContain("Right samples judged right: 100.0%");
    }
  });

  it("isn't happy when some went unanswered", async () => {
    fake.always((asked) =>
      saidIn(asked) === "you"
        ? { status: 402, body: {} }
        : replying(perfect(asked))
    );
    expect(await judgeEval(outside)).toBe(false);
    expect(text()).toContain("Not answered: 1");
    expect(text()).toContain("http_402");
  });
});

describe("blind-check", () => {
  /** Answers as we would, but for `wrong`. */
  const answering = (wrong: string) => (asked: Asked) => {
    if (asked.body.model.includes("opus")) {
      const isRight = !userOf(asked).includes("<child_words>no idea at all<");
      return replying({
        verdict: isRight ? "right" : "wrong",
        reason: "",
        tellGrownUp: false,
      });
    }
    const asks = QUESTIONS.flatMap((q): Ask[] => [
      q,
      { ...q, say: q.otherWay },
      ...q.lesson.steps.map((s) => s.ask),
      ...q.checks,
      ...(q.prove ? [q.prove] : []),
    ]);
    const ask = asks.find((a) => blindPrompt(a).user === userOf(asked))!;
    const { expected } = ask;
    const answer =
      ask.say === wrong
        ? "no idea at all"
        : expected.kind === "number"
          ? String(expected.value)
          : expected.kind === "tap"
            ? expected.answer
            : expected.kind === "readAloud"
              ? ""
              : expected.accept[0];
    return replying(
      { answer },
      { model: "anthropic/claude-sonnet-5.6-20261221" }
    );
  };

  it("agrees with itself, and never sends our answers", async () => {
    fake.always(answering(""));
    expect(await blindCheck(outside)).toBe(true);
    expect(text()).toMatch(/Asked about \d+: 0 disagree, 0 not answered/);
    for (const { body } of fake.asked.filter((a) =>
      a.body.model.includes("sonnet")
    )) {
      expect(body.provider.only).toEqual(["anthropic"]);
      // A question may itself say "must", so it is our own text that counts.
      const sent = JSON.stringify(body);
      expect(sent).not.toMatch(/mustInclude|commonMistakes|"accept"/);
      expect(sent).not.toMatch(/right answer must|accepted answers/i);
    }
  });

  it("lists who disagrees, of each kind", async () => {
    const kinds = ["number", "phrase", "open", "tap"] as const;
    for (const kind of kinds) {
      const question = QUESTIONS.find((q) => q.expected.kind === kind)!;
      lines = [];
      fake.always(answering(question.say));
      expect(await blindCheck(outside)).toBe(false);
      expect(text()).toContain(`DISAGREES ${question.id}\n`);
      expect(text()).toContain("it says: no idea at all");
    }
  });

  it("asks first", async () => {
    expect(await blindCheck({ ...outside, confirm: async () => false })).toBe(
      false
    );
    expect(fake.asked).toEqual([]);
  });
});

it("reckons the cost from the length", () => {
  const prompt = { system: "x".repeat(2800), user: "x".repeat(700) };
  const one = { model: "anthropic/claude-opus-5.6" as const, prompt };
  // 1,250 tokens in at $4 a million, 300 out at $20.
  expect(costOf([one, one]).likely).toBeCloseTo(0.022, 6);
  // 2,000 in and 2,000 out, twice.
  expect(costOf([one]).most).toBeCloseTo(0.096, 6);
  expect(costOf([{ ...one, upTo: 1000 }]).most).toBeCloseTo(0.104, 6);
});
