import { trackGame } from "@/lib/analytics/trackGame";
import type { BabyId } from "./babies";
import type { BugId, PlaceId } from "./bugs";

/**
 * Anonymous counts for the dashboard, and the game's only caller of
 * `trackGame`: which places, bugs and babies, from closed lists. Nothing here
 * can say who played, and the explorer's name must never come near it.
 */

export type OpenedId = PlaceId | "garden" | "book" | "rescue" | "raise";

export function trackOpen(where: OpenedId): void {
  trackGame("bs_open", { where });
}

/** A first meeting; `kinds` is how many different bugs that makes. */
export function trackFound(bug: BugId, kinds: number): void {
  trackGame("bs_found", { bug, kinds });
}

export function trackDone(what: "rescue" | BabyId): void {
  trackGame("bs_done", { what });
}
