import type { Services } from "@/lib/quiz/api";
import {
  askClaude,
  askClaudeTwice,
  ClaudeError,
  JUDGE_MODEL,
  type Question,
} from "@/lib/quiz/judge/openRouter";
import { buildJudgePrompt, judgementSchema } from "@/lib/quiz/judge/prompt";
import { JUDGE_PAUSE_MS, JUDGE_TRY_MS } from "./budget";

/** It is one sentence for the parent. A long one is cut, not refused. */
const LONGEST_REASON = 300;

/** Asks Claude whether the words answer the question. */
export function claudeJudge(
  key: string | undefined,
  // For tests.
  options: { url?: string; timeoutMs?: number; pauseMs?: number } = {}
): Services["judge"] {
  return async (ask, said, names) => {
    // Secret Manager gives back the line end too, if it was pasted with one.
    const secret = key?.trim();
    if (!secret) throw new ClaudeError("no_key");
    const { value } = await askClaudeTwice(
      {
        model: JUDGE_MODEL,
        prompt: buildJudgePrompt(ask, said, names),
        schema: judgementSchema,
        key: secret,
        timeoutMs: options.timeoutMs ?? JUDGE_TRY_MS,
        url: options.url,
      },
      options.pauseMs ?? JUDGE_PAUSE_MS
    );
    return { ...value, reason: value.reason.slice(0, LONGEST_REASON) };
  };
}

/** One thing asked of Claude, all of it answered within `timeoutMs`. */
export type AskIt = <T>(
  question: Pick<
    Question<T>,
    "model" | "prompt" | "schema" | "timeoutMs" | "maxTokens"
  >
) => Promise<T>;

/** With less time than this left, asking again would only be cut short too. */
const WORTH_ASKING = 0.6;

/** Asks Claude to write something, once more if it fails early. */
export function claudeWriter(
  key: string | undefined,
  // For tests.
  options: { url?: string; pauseMs?: number } = {}
): AskIt {
  return async (question) => {
    const secret = key?.trim();
    if (!secret) throw new ClaudeError("no_key");
    const until = Date.now() + question.timeoutMs;
    const pauseMs = options.pauseMs ?? JUDGE_PAUSE_MS;
    const ask = (timeoutMs: number) =>
      askClaude({ ...question, timeoutMs, key: secret, url: options.url });
    try {
      return (await ask(question.timeoutMs)).value;
    } catch (error) {
      const left = until - Date.now() - pauseMs;
      const isWorthIt = left > question.timeoutMs * WORTH_ASKING;
      if (!(error instanceof ClaudeError && error.isPassing && isWorthIt)) {
        throw error;
      }
      await new Promise<void>((resolve) => {
        setTimeout(resolve, pauseMs);
      });
      return (await ask(left)).value;
    }
  };
}
