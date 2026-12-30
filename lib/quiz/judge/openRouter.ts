import { z } from "zod";
import type { Prompt } from "./prompt";

// The only way to a model from here: Claude, through OpenRouter, served by
// Anthropic itself or not at all.

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export type Model = "anthropic/claude-opus-5.6" | "anthropic/claude-sonnet-5.6";
export const JUDGE_MODEL: Model = "anthropic/claude-opus-5.6";
export const CHECKER_MODEL: Model = "anthropic/claude-sonnet-5.6";

/** Thinking counts towards it. An answer cut short by it is thrown away. */
export const MAX_TOKENS = 2000;

/**
 * Off, whatever the account's own settings say: one searches the web with the
 * child's words, and the others change what goes there or comes back.
 */
const PLUGINS = [
  "web",
  "file-parser",
  "response-healing",
  "context-compression",
].map((id) => ({ id, enabled: false }));

/** Says what kind of failure it was. Never what was sent or what came back. */
export class ClaudeError extends Error {
  readonly name = "ClaudeError";
  constructor(
    readonly code: string,
    /** Whether asking again could help. */
    readonly isPassing = false
  ) {
    super(code);
  }
}

export interface Question<T> {
  model: Model;
  prompt: Prompt;
  /** Objects, enums and plain strings: Anthropic takes no lengths or ranges. */
  schema: z.ZodType<T>;
  key: string;
  timeoutMs: number;
  /** MAX_TOKENS, unless there is more to write. */
  maxTokens?: number;
  /** A stand-in for OpenRouter, in tests. */
  url?: string;
}

export interface Reply<T> {
  value: T;
  usage: { input: number; output: number; dollars: number | null };
}

const errorSchema = z.object({
  code: z.unknown().optional(),
  message: z.unknown().optional(),
});
const replySchema = z.object({
  provider: z.string(),
  model: z.string(),
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullish(),
        message: z.object({ content: z.string().nullish() }),
      })
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number(),
      completion_tokens: z.number(),
      cost: z.number().optional(),
    })
    .optional(),
});
/** A failure can also come as a 200 with the error inside. */
const failureSchema = z.object({
  error: errorSchema.nullish(),
  choices: z.array(z.object({ error: errorSchema.nullish() })).optional(),
});

/** 408: it gave up waiting for the model. */
const isPassing = (status: number) =>
  status === 408 || status === 429 || status >= 500;

/** `message` is only looked at: what it says is never kept. */
function failure(status: number, message?: unknown): ClaudeError {
  // The same number as for a key that may not do this at all.
  if (status === 403 && /limit/i.test(String(message))) {
    return new ClaudeError("key_limit");
  }
  return new ClaudeError(`http_${status}`, isPassing(status));
}

const jsonOf = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    // Not the parser's own error: it quotes what it couldn't read.
    return undefined;
  }
};

/** Asks once. Anything but a whole, valid answer from Anthropic throws. */
export async function askClaude<T>(question: Question<T>): Promise<Reply<T>> {
  const { model, prompt, schema, key, timeoutMs } = question;
  const jsonSchema = z.toJSONSchema(schema);
  delete jsonSchema.$schema;
  let status: number;
  let text: string;
  try {
    const response = await fetch(question.url ?? OPENROUTER_URL, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user },
        ],
        provider: {
          only: ["anthropic"],
          allow_fallbacks: false,
          require_parameters: true,
          data_collection: "deny",
        },
        reasoning: { effort: "low", exclude: true },
        max_tokens: question.maxTokens ?? MAX_TOKENS,
        plugins: PLUGINS,
        response_format: {
          type: "json_schema",
          json_schema: { name: "answer", strict: true, schema: jsonSchema },
        },
      }),
    });
    status = response.status;
    text = await response.text();
  } catch (error) {
    // The original isn't kept: some errors hold the request, key and all.
    const isLate = (error as { name?: unknown }).name === "TimeoutError";
    throw new ClaudeError(isLate ? "late" : "network", true);
  }
  const body = jsonOf(text);
  if (status !== 200) {
    const said = failureSchema.safeParse(body).data?.error?.message;
    throw failure(status, said);
  }
  const failed = failureSchema.safeParse(body).data;
  const error = failed?.error ?? failed?.choices?.find((c) => c.error)?.error;
  if (error) {
    const code = Number(error.code);
    throw Number.isInteger(code)
      ? failure(code, error.message)
      : new ClaudeError("error_body");
  }
  const reply = replySchema.safeParse(body).data;
  if (!reply) throw new ClaudeError("bad_reply");
  if (reply.provider.toLowerCase() !== "anthropic") {
    throw new ClaudeError("wrong_provider");
  }
  // "anthropic/claude-opus-5.6", or with its date after it.
  if (reply.model !== model && !reply.model.startsWith(`${model}-`)) {
    throw new ClaudeError("wrong_model");
  }
  const [{ finish_reason: finish, message }] = reply.choices;
  if (finish === "length") throw new ClaudeError("cut_short");
  if (finish === "content_filter") throw new ClaudeError("refused");
  if (finish !== "stop") throw new ClaudeError("not_finished");
  const value = schema.safeParse(jsonOf(message.content ?? ""));
  if (!value.success) throw new ClaudeError("bad_answer");
  return {
    value: value.data,
    usage: {
      input: reply.usage?.prompt_tokens ?? 0,
      output: reply.usage?.completion_tokens ?? 0,
      dollars: reply.usage?.cost ?? null,
    },
  };
}

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** Asks again, once, after a failure that may pass. */
export async function askClaudeTwice<T>(
  question: Question<T>,
  pauseMs: number
): Promise<Reply<T>> {
  try {
    return await askClaude(question);
  } catch (error) {
    if (!(error instanceof ClaudeError && error.isPassing)) throw error;
    await pause(pauseMs);
    return askClaude(question);
  }
}
