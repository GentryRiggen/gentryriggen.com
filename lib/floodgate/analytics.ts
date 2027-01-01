import { trackGame } from "@/lib/analytics/trackGame";
import type { DareId, Drops, FindId, Mode, ValleyId } from "./types";

/**
 * Anonymous counts for the dashboard, and the game's only caller of
 * `trackGame`: valleys, goals, finds and dares, from closed lists. Nothing here can
 * say who played.
 */

const sent = new Set<string>();

/**
 * Once per page load each: a page load may send only so many events, and a
 * valley put back and led again must not crowd out the rest.
 */
function once(key: string, send: () => void): void {
  if (sent.has(key)) return;
  sent.add(key);
  send();
}

/**
 * The flood years are counted as "hold" was, the game they came from, so the
 * list in the rules stays as it is. Their valleys are made ones: all "creek".
 */
export const trackOpen = (valley: ValleyId, mode: Mode): void =>
  once(`open ${valley} ${mode}`, () =>
    trackGame("fg_open", { valley, mode: mode === "years" ? "hold" : mode })
  );

/** `n`: how many goals are awake in this valley now, 1 to 5. */
export const trackGoal = (valley: ValleyId, n: number): void =>
  once(`goal ${valley} ${n}`, () => trackGame("fg_goal", { valley, n }));

export const trackAwake = (valley: ValleyId): void =>
  once(`awake ${valley}`, () => trackGame("fg_awake", { valley }));

export const trackFind = (find: FindId): void =>
  once(`find ${find}`, () => trackGame("fg_find", { find }));

/** Each flood year stood, with how many there have been now: 1 to 6. */
export const trackYear = (year: number): void =>
  once(`year ${year}`, () =>
    trackGame("fg_hold", { valley: "creek", held: year })
  );

/** A dare won: once for each number of drops, so a better go counts too. */
export const trackDare = (dare: DareId, drops: Drops): void =>
  once(`dare ${dare} ${drops}`, () => trackGame("fg_dare", { dare, drops }));
