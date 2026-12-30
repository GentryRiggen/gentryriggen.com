import type { NoDraft } from "@/lib/quiz/api";
import { ClaudeError } from "@/lib/quiz/judge/openRouter";

/** What the page says and what would help, by the code that is in the log. */
const REASONS: Record<string, NoDraft> = {
  late: "late",
  http_408: "late",
  network: "down",
  http_429: "down",
  no_key: "no_key",
  http_401: "no_key",
  http_403: "no_key",
  key_limit: "no_credit",
  http_402: "no_credit",
  // It ran into its limit of words, or nothing in it could be asked.
  cut_short: "unusable",
  bad_answer: "unusable",
  none_usable: "unusable",
  refused: "refused",
};

/** undefined: it wasn't Claude, but something here that broke. */
export function noDraftFor(error: unknown): NoDraft | undefined {
  if (!(error instanceof ClaudeError)) return undefined;
  if (/^http_5\d\d$/.test(error.code)) return "down";
  // What is left isn't what was asked for, or how: that takes a new version.
  return REASONS[error.code] ?? "setup";
}
