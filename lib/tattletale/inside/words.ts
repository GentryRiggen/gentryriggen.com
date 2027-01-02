import { habitOf } from "./belong";
import { placeOf } from "./places";
import type { Ground, KindId, Mark } from "./types";

/** The few words on a photo. Gran's own are in voice/script.ts. */

const LIVES: Readonly<Record<Ground, string>> = {
  floor: "That lives on the floor.",
  shelf: "That lives on a shelf.",
  table: "That lives on a table.",
  seat: "That lives on a couch.",
};

/** What gave you away, in a line; the picture says it too. */
export function hintOf(where: string, mark: Mark, kind: KindId): string {
  const { room, seeker } = placeOf(where);
  if (mark.seen === 0) return "All hidden. Dare to be seen?";
  switch (mark.why) {
    case "color":
      return "Your color pops out.";
    case "showing":
      return "All of you shows.";
    case "ground":
      return LIVES[habitOf(room, kind).on[0]];
    case "alone":
      return "All by yourself.";
    case "turned":
      return "Turned a funny way.";
    case "line":
      return "Out of line.";
    case "gap":
      return "The gaps are not the same.";
    default:
      return `${seeker.they} would walk right by.`;
  }
}
