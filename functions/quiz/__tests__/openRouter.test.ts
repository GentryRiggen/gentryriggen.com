import {
  askClaude,
  askClaudeTwice,
  ClaudeError,
  JUDGE_MODEL,
} from "@/lib/quiz/judge/openRouter";
import { judgementSchema } from "@/lib/quiz/judge/prompt";
import { fakeOpenRouter, replying, type Answer } from "./fakeOpenRouter";

const GOOD = { verdict: "right", reason: "It fits.", tellGrownUp: false };
const KEY = "sk-secret-key";
const WORDS = "my secret words";

let fake: Awaited<ReturnType<typeof fakeOpenRouter>>;
beforeAll(async () => {
  fake = await fakeOpenRouter();
});
beforeEach(() => fake.reset());
afterAll(() => fake.close());

const question = (timeoutMs = 2000, url = fake.url) => ({
  model: JUDGE_MODEL,
  prompt: { system: "be kind", user: WORDS },
  schema: judgementSchema,
  key: KEY,
  timeoutMs,
  url,
});
async function codeFrom(asking: Promise<unknown>): Promise<string> {
  const error = await asking.then(
    () => null,
    (e: unknown) => e
  );
  if (!(error instanceof ClaudeError)) throw new Error("It didn't throw");
  // Nothing in it may say what was sent, or with what key.
  const all = `${error.stack} ${JSON.stringify(error)} ${String(error.cause)}`;
  expect(all).not.toMatch(/secret/);
  return error.code;
}

it("sends exactly this", async () => {
  fake.next(replying(GOOD));
  const { value, usage } = await askClaude(question());
  expect(value).toEqual(GOOD);
  expect(usage).toEqual({ input: 900, output: 100, dollars: 0.0056 });
  const [{ headers, body }] = fake.asked;
  expect(headers.authorization).toBe(`Bearer ${KEY}`);
  // Nothing that says whose it is: no user, no referer, no title.
  expect(Object.keys(headers)).not.toEqual(
    expect.arrayContaining([expect.stringMatching(/referer|x-/)])
  );
  expect(body).toEqual({
    model: "anthropic/claude-opus-5.6",
    messages: [
      { role: "system", content: "be kind" },
      { role: "user", content: WORDS },
    ],
    provider: {
      only: ["anthropic"],
      allow_fallbacks: false,
      require_parameters: true,
      data_collection: "deny",
    },
    reasoning: { effort: "low", exclude: true },
    max_tokens: 2000,
    // Off, whatever the account has on.
    plugins: [
      { id: "web", enabled: false },
      { id: "file-parser", enabled: false },
      { id: "response-healing", enabled: false },
      { id: "context-compression", enabled: false },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "answer",
        strict: true,
        schema: {
          type: "object",
          properties: {
            verdict: {
              type: "string",
              enum: ["right", "close", "wrong", "unclear", "dont_know"],
            },
            reason: { type: "string" },
            tellGrownUp: { type: "boolean" },
          },
          required: ["verdict", "reason", "tellGrownUp"],
          additionalProperties: false,
        },
      },
    },
  });
});

const finish = (reason: string | null) =>
  replying(GOOD, {
    choices: [
      {
        finish_reason: reason,
        message: { content: JSON.stringify(GOOD) },
      },
    ],
  });
const failures: [string, boolean, Answer][] = [
  ["http_400", false, { status: 400, body: { error: { code: 400 } } }],
  ["http_402", false, { status: 402, body: "no money, my secret words" }],
  ["http_403", false, { status: 403, body: {} }],
  [
    "key_limit",
    false,
    {
      status: 403,
      body: { error: { code: 403, message: "Key limit exceeded" } },
    },
  ],
  ["http_404", false, { status: 404, body: {} }],
  ["http_408", true, { status: 408, body: {} }],
  ["http_429", true, { status: 429, body: {} }],
  ["http_503", true, { status: 503, body: {} }],
  ["http_502", true, { body: { error: { code: 502, message: WORDS } } }],
  ["http_403", false, { body: { error: { code: 403, message: WORDS } } }],
  ["error_body", false, { body: { error: { message: WORDS } } }],
  [
    "http_529",
    true,
    replying(GOOD, {
      choices: [
        {
          finish_reason: "error",
          error: { code: 529 },
          message: { content: JSON.stringify(GOOD) },
        },
      ],
    }),
  ],
  ["bad_reply", false, { body: "<html>my secret words" }],
  ["bad_reply", false, { body: {} }],
  ["bad_reply", false, replying(GOOD, { choices: [] })],
  ["bad_reply", false, replying(GOOD, { provider: undefined })],
  ["wrong_provider", false, replying(GOOD, { provider: "Google" })],
  [
    "wrong_provider",
    false,
    replying(GOOD, { provider: "Claude Platform on AWS" }),
  ],
  [
    "wrong_model",
    false,
    replying(GOOD, { model: "anthropic/claude-haiku-5.5" }),
  ],
  [
    "wrong_model",
    false,
    replying(GOOD, { model: "anthropic/claude-opus-5.60" }),
  ],
  ["cut_short", false, finish("length")],
  ["refused", false, finish("content_filter")],
  ["not_finished", false, finish(null)],
  ["bad_answer", false, replying({ ...GOOD, verdict: "perfect" })],
  ["bad_answer", false, replying({ ...GOOD, tellGrownUp: "no" })],
  ["bad_answer", false, replying({ ...GOOD, note: WORDS })],
  ["bad_answer", false, replying(null)],
];

it.each(failures)(
  "throws %s, may pass: %s",
  async (code, isPassing, answer) => {
    fake.next(answer, replying(GOOD));
    const asking = askClaudeTwice(question(), 1);
    if (isPassing) expect((await asking).value).toEqual(GOOD);
    else expect(await codeFrom(asking)).toBe(code);
    expect(fake.asked).toHaveLength(isPassing ? 2 : 1);

    fake.reset();
    fake.next(answer);
    expect(await codeFrom(askClaude(question()))).toBe(code);
  }
);

it("gives up in time, asks once more, and no more than that", async () => {
  fake.next(null, replying(GOOD));
  expect((await askClaudeTwice(question(150), 1)).value).toEqual(GOOD);
  fake.reset();
  fake.next(null, null, replying(GOOD));
  expect(await codeFrom(askClaudeTwice(question(150), 1))).toBe("late");
  expect(fake.asked).toHaveLength(2);
});

it("says nothing about a server that isn't there", async () => {
  const nowhere = "http://127.0.0.1:1/";
  expect(await codeFrom(askClaude(question(500, nowhere)))).toBe("network");
});
