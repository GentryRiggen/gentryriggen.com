import { trackGame } from "@/lib/analytics/trackGame";
import type { BabyId } from "./babies";
import type { BugId, PlaceId } from "./bugs";
import type { TrickId } from "./tricks";

/**
 * Anonymous counts for the dashboard, and the game's only caller of
 * `trackGame`: which places, bugs and babies, from closed lists. Nothing here
 * can say who played, and the explorer's name must never come near it.
 */

export type OpenedId =
  | PlaceId
  | TrickId
  | "garden"
  | "book"
  | "rescue"
  | "raise"
  | "tricks"
  | "dress"
  | "race";

const opened = new Set<OpenedId>();

/**
 * Once per page load each: a page load may send only so many events, and
 * going in and out of the meadow must not crowd out the bugs met there.
 */
export function trackOpen(where: OpenedId): void {
  if (opened.has(where)) return;
  opened.add(where);
  trackGame("bs_open", { where });
}

/** A first meeting; `kinds` is how many different bugs that makes. */
export function trackFound(bug: BugId, kinds: number): void {
  trackGame("bs_found", { bug, kinds });
}

export function trackDone(what: "rescue" | BabyId): void {
  trackGame("bs_done", { what });
}
