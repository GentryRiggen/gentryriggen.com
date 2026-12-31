import { trackGame } from "@/lib/analytics/trackGame";
import type { SeaId, SecretId } from "./ids";

/**
 * Anonymous counts for the dashboard, and the game's only caller of
 * `trackGame`: seas and secrets, from closed lists. Nothing here can say who
 * played. (Pages from before 4.0 still send `to_job`.)
 */

export type OpenedId = SeaId | "garage" | "secrets";

const opened = new Set<OpenedId>();

/**
 * Once per page load each: a page load may send only so many events, and
 * going in and out of the garage must not crowd out the rest.
 */
export function trackOpen(what: OpenedId): void {
  if (opened.has(what)) return;
  opened.add(what);
  trackGame("to_open", { what });
}

export function trackSecret(secret: SecretId): void {
  trackGame("to_secret", { secret });
}
