import { fakeOpenRouter, replying } from "./fakeOpenRouter";
import type { Ask } from "@/lib/quiz/types";
import { claudeJudge } from "../src/claude";

const ASK: Ask = {
  say: "What is soaked?",
  expected: {
    kind: "phrase",
    accept: ["wet"],
    mustInclude: "Says wet.",
    commonMistakes: ["cold"],
  },
};
let fake: Awaited<ReturnType<typeof fakeOpenRouter>>;
beforeAll(async () => {
  fake = await fakeOpenRouter();
});
beforeEach(() => fake.reset());
afterAll(() => fake.close());

it("asks Claude, without the names", async () => {
  const judged = {
    verdict: "right",
    reason: "r".repeat(999),
    tellGrownUp: true,
  };
  fake.next({ status: 503, body: {} }, replying(judged));
  const judge = claudeJudge("sk-1\n", { url: fake.url, pauseMs: 1 });
  expect(await judge(ASK, "Zebulon's all wet", ["Zebulon"])).toEqual({
    ...judged,
    reason: "r".repeat(300),
  });
  expect(fake.asked).toHaveLength(2);
  const sent = JSON.stringify(fake.asked);
  expect(sent).toContain("[name]'s all wet");
  expect(sent).not.toMatch(/zebulon/i);
  expect(fake.asked[0].headers.authorization).toBe("Bearer sk-1");
});

it("doesn't ask without a key", async () => {
  for (const key of [undefined, " \n"]) {
    const judge = claudeJudge(key, { url: fake.url });
    await expect(judge(ASK, "wet", [])).rejects.toMatchObject({
      code: "no_key",
    });
  }
  expect(fake.asked).toEqual([]);
});
