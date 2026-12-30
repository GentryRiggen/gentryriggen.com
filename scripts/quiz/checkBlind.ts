import { z } from "zod";
import { QUESTIONS } from "@/lib/quiz/curriculum";
import { codeJudge, judgeTap } from "@/lib/quiz/judge/codeJudge";
import { describePicture } from "@/lib/quiz/judge/describe";
import {
  askClaudeTwice,
  CHECKER_MODEL,
  ClaudeError,
  JUDGE_MODEL,
  MAX_TOKENS,
  type Model,
} from "@/lib/quiz/judge/openRouter";
import {
  buildJudgePrompt,
  judgementSchema,
  type Prompt,
} from "@/lib/quiz/judge/prompt";
import type { Ask } from "@/lib/quiz/types";
import {
  agreed,
  Bill,
  eachOf,
  costOf,
  PAUSE_MS,
  TIMEOUT_MS,
  type Outside,
} from "./asking";

const answerSchema = z.strictObject({ answer: z.string() });

const SYSTEM = `You answer questions from a children's learning game, to check that they can be answered from what a child is given and have one right answer.
Answer as briefly as you can: a number, a word or a short phrase, or one sentence if it asks for more.
When there are choices, answer with one of them, letter for letter.
If it can't be answered, or more than one answer is right, say so and why instead of answering.`;

interface One {
  where: string;
  ask: Ask;
}

/** Every ask there is, but for reading aloud, which has no answer to find. */
function everyAsk(): One[] {
  return QUESTIONS.flatMap((q) => [
    { where: q.id, ask: q },
    { where: `${q.id} otherWay`, ask: { ...q, say: q.otherWay } },
    ...q.lesson.steps.map(({ ask }, i) => ({
      where: `${q.id} step ${i}`,
      ask,
    })),
    ...q.checks.map((ask, i) => ({ where: `${q.id} check ${i}`, ask })),
    ...(q.prove ? [{ where: `${q.id} prove`, ask: q.prove }] : []),
  ]).filter(({ ask }) => ask.expected.kind !== "readAloud");
}

/** What a child is given, and nothing of ours: no answer and no hint. */
export function blindPrompt(ask: Ask): Prompt {
  const choices = ask.choices?.map(({ label }) => label).join(" | ");
  const parts = [
    ask.passage && `Passage: ${ask.passage}`,
    ask.picture && `Picture: ${describePicture(ask.picture)}`,
    `Question: ${ask.say}`,
    choices && `Choices: ${choices}`,
  ];
  return { system: SYSTEM, user: parts.filter(Boolean).join("\n\n") };
}

const ours = ({ expected }: Ask) =>
  expected.kind === "number"
    ? String(expected.value)
    : expected.kind === "tap"
      ? expected.answer
      : expected.kind === "readAloud"
        ? ""
        : expected.accept.slice(0, 3).join(" | ");

/**
 * Has another model answer every question without seeing our answers, and lists
 * where it disagrees. Answers code can't compare go to the judge.
 */
export async function blindCheck(outside: Outside): Promise<boolean> {
  const { print, url } = outside;
  const all = everyAsk();
  const isWordy = ({ ask: { expected } }: One) =>
    expected.kind === "phrase" || expected.kind === "open";
  const wordy = all.filter(isWordy);
  const cost = costOf([
    ...all.map(({ ask }) => ({
      model: CHECKER_MODEL,
      prompt: blindPrompt(ask),
    })),
    ...wordy.map(({ ask }) => ({
      model: JUDGE_MODEL,
      prompt: buildJudgePrompt(ask, "", []),
      // The first one's answer goes in, however long it is.
      upTo: MAX_TOKENS,
    })),
  ]);
  const models = `${CHECKER_MODEL}, then ${JUDGE_MODEL} for the wordy ones`;
  const asks = all.length + wordy.length;
  const key = await agreed(outside, models, asks, cost);
  if (!key) return false;

  const bill = new Bill();
  async function ask<T>(model: Model, prompt: Prompt, schema: z.ZodType<T>) {
    const reply = await askClaudeTwice(
      { model, prompt, schema, key: key!, timeoutMs: TIMEOUT_MS, url },
      PAUSE_MS
    );
    bill.add(reply);
    return reply.value;
  }
  async function agrees(one: Ask, answer: string): Promise<boolean> {
    if (one.expected.kind === "tap") {
      const label = one.choices?.find((c) => c.label === answer.trim())?.label;
      return label !== undefined && judgeTap(one, label) === "right";
    }
    if (codeJudge(one, answer) === "right") return true;
    if (one.expected.kind === "number") return false;
    const prompt = buildJudgePrompt(one, answer, []);
    const { verdict } = await ask(JUDGE_MODEL, prompt, judgementSchema);
    return verdict === "right";
  }

  let disagreed = 0;
  let failed = 0;
  const lines = await eachOf(all, async ({ where, ask: one }) => {
    try {
      const prompt = blindPrompt(one);
      const { answer } = await ask(CHECKER_MODEL, prompt, answerSchema);
      if (await agrees(one, answer)) return null;
      disagreed += 1;
      return `DISAGREES ${where}\n  ${one.say}\n  it says: ${answer}\n  we say: ${ours(one)}`;
    } catch (error) {
      failed += 1;
      const code = error instanceof ClaudeError ? error.code : "broken";
      return `NOT ANSWERED ${where}: ${code}`;
    }
  });
  for (const line of lines) if (line) print(line);
  print(
    `Asked about ${all.length}: ${disagreed} disagree, ${failed} not answered.`
  );
  print(String(bill));
  return disagreed + failed === 0;
}
