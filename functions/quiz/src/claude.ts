import type { Services } from "@/lib/quiz/api";
import {
  askClaudeTwice,
  ClaudeError,
  JUDGE_MODEL,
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
