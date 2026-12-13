import { leanFromUpright } from "../lean";
import type { SimEvent } from "../sim/events";
import type { SimTrack } from "../sim/track";

/**
 * A ship's fate in ram mode (R18), from her own track. "sank": the sim's
 * sinking (or any end that is not afloat); "floor": the sim ends her
 * floated at the Cowes Roads shelter, but she broke in two, or both her
 * ends rest on the 20 m floor, or an end is down there with its deck
 * under: in this shallow sea she has sunk onto the bottom with her
 * upperworks still out (the existing shelter rule would call her afloat:
 * ram mode's words call her sunk, the README's "floor"); "capsized": the
 * sim ends her floated, but rolled past `CAPSIZED_DEG` (on her beam ends
 * or keel up, held up by the air in her tall upperworks: the American
 * Heritage struck by a liner), which is no ship afloat (1.39); "filling":
 * the run ended (the night's end, or the Empress's river, which has no
 * shelter) with her afloat but her water still rising
 * (`SimTrack.stillFilling`), which is no ship safe either, though she has
 * not sunk; "afloat": the rest (an end may touch the floor while
 * she floats).
 *
 * Pure and dependency-light (the dive's `canDive` reads it too).
 */
export type RamFate = "sank" | "floor" | "capsized" | "filling" | "afloat";

/** Rolled past this at her run's end (degrees from upright), a ship the
 *  sim ends floated is capsized. */
export const CAPSIZED_DEG = 90;

export function ramFate(track: SimTrack): RamFate {
  if (track.outcome !== "floated") return "sank";
  if (track.brokeAtT !== null) return "floor";
  const has = (k: SimEvent["kind"]) => track.events.some((e) => e.kind === k);
  const bow = has("bow-lands");
  const stern = has("stern-lands");
  if (bow && stern) return "floor";
  if ((bow && has("bow-under")) || (stern && has("stern-under")))
    return "floor";
  const last = track.frames[track.frames.length - 1];
  if (last && leanFromUpright(last.listDeg) > CAPSIZED_DEG) return "capsized";
  if (track.stillFilling) return "filling";
  return "afloat";
}

/** Whether a ram-mode fate counts as sunk in the words (and the hooks):
 *  sank, floor and capsized. Neither afloat nor still filling (she has
 *  not gone down, though she is not safe). */
export function ramSank(fate: RamFate): boolean {
  return fate !== "afloat" && fate !== "filling";
}
