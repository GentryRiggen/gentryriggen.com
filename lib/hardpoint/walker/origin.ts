/**
 * Where your Walker came from (0.69.0): the first Play's story, told in
 * the salt under a farmer's field (docs/superpowers/specs/
 * 2026-12-17-hardpoint-world-design.md, section 2). It replaced the field
 * story of 0.29.0, and a save that saw that one is told this one once.
 */

import type { SaveData } from "../save";

/**
 * The opening's revision: a save whose `origin` is below it is told the
 * story again, once. 1 is the salt (0.69.0).
 */
export const ORIGIN_REV = 1;

export type SaltBeatId =
  | "stall"
  | "plain"
  | "morning"
  | "rope"
  | "salt"
  | "walker"
  | "frames"
  | "climb"
  | "lit";

export interface SaltBeat {
  id: SaltBeatId;
  /** What it says; null for the last, which is only her eye. */
  line: string | null;
}

/**
 * The story, a line a beat. "climb" waits for Climb in; "lit" is her eye
 * coming on, after it.
 */
export const SALT_STORY: readonly SaltBeat[] = [
  {
    id: "stall",
    line: "The war stopped in one night. Every Walker standing died where it stood.",
  },
  {
    id: "plain",
    line: "Ground worth holding is a hardpoint. Only a working Walker can hold one.",
  },
  {
    id: "morning",
    line: "Twenty years on, a storm dropped half a farmer's field into the old salt workings.",
  },
  { id: "rope", line: "You're the kind who climbs down holes." },
  { id: "salt", line: "Two hundred feet down, your lamp found white salt." },
  { id: "walker", line: "And a Walker, kneeling. Not crashed. Parked." },
  {
    id: "frames",
    line: "Behind her, rows of stripped frames nobody ever logged. Meridian, on every keel.",
  },
  { id: "climb", line: "Nobody else knows they're down here. Yet." },
  { id: "lit", line: null },
];

/**
 * Told again once (0.69.0): a save that found its Walker before the salt
 * (it has a first faction, so it saw the field) and hasn't seen this.
 */
export function shouldRetellOrigin(
  save: Pick<SaveData, "career" | "origin">
): boolean {
  return save.career.first !== null && save.origin < ORIGIN_REV;
}
