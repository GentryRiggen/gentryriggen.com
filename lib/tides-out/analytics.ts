import type { GameEventProps } from "@/lib/analytics/gameEvents";
import { trackGame } from "@/lib/analytics/trackGame";
import type { JobId, SeaId, SecretId } from "./ids";

/**
 * Anonymous counts for the dashboard, and the game's only caller of
 * `trackGame`: seas, jobs and secrets, from closed lists. Nothing here can
 * say who played.
 */

export type OpenedId = SeaId | "garage" | "secrets";

const opened = new Set<OpenedId>();

/**
 * Once per page load each: a page load may send only so many events, and
 * going in and out of the garage must not crowd out the jobs.
 */
export function trackOpen(what: OpenedId): void {
  if (opened.has(what)) return;
  opened.add(what);
  trackGame("to_open", { what });
}

export function trackJob(job: JobId, stars: number): void {
  // `JobId` allows pairs no sea has; the list holds the thirty there are.
  trackGame("to_job", {
    job: job as GameEventProps<"to_job">["job"],
    stars,
  });
}

export function trackSecret(secret: SecretId): void {
  trackGame("to_secret", { secret });
}
