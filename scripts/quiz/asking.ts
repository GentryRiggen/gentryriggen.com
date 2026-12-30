import { createInterface } from "node:readline/promises";
import {
  MAX_TOKENS,
  type Model,
  type Reply,
} from "@/lib/quiz/judge/openRouter";
import type { Prompt } from "@/lib/quiz/judge/prompt";

// What the two scripts that pay for answers share: the price said first, a yes
// asked for, and a few questions at a time.

/** Dollars for a million tokens, from openrouter.ai on 2026-12-29. */
const PRICES: Record<Model, { input: number; output: number }> = {
  "anthropic/claude-opus-5.6": { input: 4, output: 20 },
  "anthropic/claude-sonnet-5.6": { input: 2, output: 10 },
};
/** A likely length, thinking included, until it is measured. */
const OUTPUT_TOKENS = 300;
/** The schema and the wrapping. */
const EXTRA_TOKENS = 250;
const LETTERS_A_TOKEN = 3.5;
/** Fewer than any English text has: for the most it can cost. */
const FEWEST_LETTERS_A_TOKEN = 2;
/** Every one asked again, and the first go charged for all the same. */
const GOES = 2;

export interface Outside {
  key: string | undefined;
  print: (line: string) => void;
  confirm: (question: string) => Promise<boolean>;
  /** A stand-in for OpenRouter, in tests. */
  url?: string;
}

export const PAUSE_MS = 2000;
/** Nobody is waiting, so it may take longer than in a round. */
export const TIMEOUT_MS = 60_000;

interface Ask {
  model: Model;
  prompt: Prompt;
  /** Tokens that may still be added to the prompt. */
  upTo?: number;
}

export interface Cost {
  likely: number;
  /** Every reply as long as it may be, and every one asked for twice. */
  most: number;
}

export function costOf(asks: Ask[]): Cost {
  const cost = { likely: 0, most: 0 };
  for (const { model, prompt, upTo = 0 } of asks) {
    const letters = prompt.system.length + prompt.user.length;
    const { input, output } = PRICES[model];
    const dollars = (lettersAToken: number, tokensOut: number) =>
      ((letters / lettersAToken + EXTRA_TOKENS) * input + tokensOut * output) /
      1_000_000;
    cost.likely += dollars(LETTERS_A_TOKEN, OUTPUT_TOKENS);
    cost.most +=
      GOES *
      (dollars(FEWEST_LETTERS_A_TOKEN, MAX_TOKENS) +
        (upTo * input) / 1_000_000);
  }
  return cost;
}

/** Says what it will cost and asks. null: don't go on. */
export async function agreed(
  { key, print, confirm }: Outside,
  what: string,
  asks: number,
  { likely, most }: Cost
): Promise<string | null> {
  print(
    `${what}: up to ${asks} questions, about $${likely.toFixed(2)}, and never more than $${most.toFixed(2)}.`
  );
  print(
    "(The most is with every reply as long as it can be, and asked twice.)"
  );
  if (!key?.trim()) {
    print("Nothing was asked: QUIZ_OPENROUTER_KEY isn't set.");
    return null;
  }
  if (await confirm("Spend it?")) return key.trim();
  print("Nothing was asked.");
  return null;
}

/** Keeps count of what was really spent. */
export class Bill {
  private asked = 0;
  private dollars = 0;
  private input = 0;
  private output = 0;

  add({ usage }: Pick<Reply<unknown>, "usage">) {
    this.asked += 1;
    this.input += usage.input;
    this.output += usage.output;
    this.dollars += usage.dollars ?? 0;
  }
  toString() {
    const each = (n: number) => Math.round(n / Math.max(1, this.asked));
    return `Asked ${this.asked}, for $${this.dollars.toFixed(4)} as OpenRouter counts it: ${each(this.input)} tokens in and ${each(this.output)} out for each.`;
  }
}

/** A few at a time, with the answers in order. */
export async function eachOf<T, R>(
  items: readonly T[],
  work: (item: T) => Promise<R>,
  atOnce = 4
): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const place = next;
      next += 1;
      results[place] = await work(items[place]);
    }
  }
  await Promise.all(Array.from({ length: atOnce }, worker));
  return results;
}

/** Runs a script by hand, at a terminal. */
export async function byHand(script: (outside: Outside) => Promise<boolean>) {
  const isGood = await script({
    key: process.env.QUIZ_OPENROUTER_KEY,
    print: (line) => console.log(line),
    confirm: async (question) => {
      if (!process.stdin.isTTY) return false;
      const { stdin: input, stdout: output } = process;
      const terminal = createInterface({ input, output });
      const answer = await terminal.question(`${question} Type yes: `);
      terminal.close();
      return answer.trim() === "yes";
    },
  });
  process.exitCode = isGood ? 0 : 1;
}
