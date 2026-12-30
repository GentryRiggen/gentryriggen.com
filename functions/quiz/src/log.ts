/**
 * Ids, timings and codes. The type leaves no room for words, and nobody may
 * log an error's message: it can hold what a child said.
 */
export interface LogLine {
  event: string;
  route?: string;
  status?: number;
  ms?: number;
  code?: string;
  roundId?: string;
  answerId?: string;
  /** How loud a recording was, in dB. */
  level?: number;
  /** How many questions Claude was asked for, wrote, and wrote well enough. */
  asked?: number;
  wrote?: number;
  kept?: number;
  /** What was wrong with the others: names of fields, never what is in them. */
  dropped?: string;
}

export type Log = (level: "INFO" | "ERROR", line: LogLine) => void;

/** Cloud Logging reads a line of JSON as fields. */
export const consoleLog: Log = (level, line) => {
  console.log(JSON.stringify({ severity: level, ...line }));
};

/** What kind of error it was, and never what it says. */
export function codeOf(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const { code } = error as { code?: unknown };
  const isPlain = (v: unknown) => /^[\w/.-]{1,40}$/.test(String(v));
  const name = isPlain(error.name) ? error.name : "Error";
  return code !== undefined && isPlain(code) ? `${name}:${code}` : name;
}
