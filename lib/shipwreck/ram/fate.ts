import type { SimEvent } from "../sim/events";
import type { SimTrack } from "../sim/track";

/**
 * A ship's fate in ram mode (R18), from her own track. "sank": the sim's
 * sinking (or any end that is not afloat); "floor": the sim ends her
 * floated at the Cowes Roads shelter, but she broke in two, or both her
 * ends rest on the 20 m floor, or an end is down there with its deck
 * under: in this shallow sea she has sunk onto the bottom with her
 * upperworks still out (the existing shelter rule would call her afloat:
 * ram mode's words call her sunk, the README's "floor"); "afloat": the
 * rest (an end may touch the floor while she floats).
 *
 * Pure and dependency-light (the dive's `canDive` reads it too).
 */
export type RamFate = "sank" | "floor" | "afloat";

export function ramFate(track: SimTrack): RamFate {
  if (track.outcome !== "floated") return "sank";
  if (track.brokeAtT !== null) return "floor";
  const has = (k: SimEvent["kind"]) => track.events.some((e) => e.kind === k);
  const bow = has("bow-lands");
  const stern = has("stern-lands");
  if (bow && stern) return "floor";
  if ((bow && has("bow-under")) || (stern && has("stern-under")))
    return "floor";
  return "afloat";
}

/** Whether a ram-mode fate counts as sunk in the words (and the hooks). */
export function ramSank(fate: RamFate): boolean {
  return fate !== "afloat";
}
