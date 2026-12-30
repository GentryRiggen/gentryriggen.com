import { PATIENCE_MS } from "@/lib/quiz/api";

/**
 * How long everything about one answer may take, each inside the next:
 *
 *   hear, then judge  <  deadline  <  hold
 *   a retry's wait for the hold, then a whole go of its own  <  function
 *
 * The function's own numbers are also in scripts/quiz/deploy.sh, which is what
 * Google goes by. __tests__/budget.test.ts holds them all together.
 */

/**
 * Speech to words: waiting for its turn, and loading the model, included. A
 * short answer took 8 s on four processors of a kind like Google's, a minute of
 * reading 20 s, and there are eight here.
 */
export const HEAR_MS = 30_000;

/**
 * Loading the model. One that takes longer is stuck, and gets replaced. Well
 * past the slowest load measured, or a slow machine would never finish one.
 */
export const LOAD_MS = 45_000;

/** Claude, once, and once more after a failure that may pass. */
export const JUDGE_TRY_MS = 8_000;
export const JUDGE_PAUSE_MS = 500;
export const JUDGE_MS = 2 * JUDGE_TRY_MS + JUDGE_PAUSE_MS;

/** Hearing and judging together. Past it the child is asked to say it again. */
export const DEADLINE_MS = 48_000;

/** How long one attempt keeps the turn. A crash costs the child this much. */
export const HOLD_MS = 53_000;

/** How long the same answer, sent again, waits for the first one to finish. */
export const RETRY_WAIT_MS = HOLD_MS + 5_000;

/**
 * Writing a set, and looking it over: requests of their own, with nobody
 * waiting but a grown-up who is told that it takes a while. Another question
 * in place of one is written and looked over in one go. Each fits in the
 * function's time and in SET_PATIENCE_MS.
 */
export const DRAFT_MS = 95_000;
export const LOOK_OVER_MS = 45_000;
export const ANOTHER_MS = 35_000;
export const ANOTHER_LOOK_MS = 25_000;

/** Any one call to the bucket. It runs beside the hearing, not after it. */
export const CLIP_MS = 5_000;

/**
 * How long a body may take to arrive. Longer than the children's page waits for
 * anything, so only somebody holding the door open ever meets it.
 */
export const BODY_MS = PATIENCE_MS + 10_000;

/** The machine it runs on, and how long one request may take. */
export const MACHINE = {
  cpu: 8,
  memory: "8GiB",
  concurrency: 8,
  maxInstances: 2,
  timeoutSeconds: 120,
} as const;
