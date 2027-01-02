import type { KindId } from "../types";
import { HABITS, type Indoor } from "./sizes";
import type { Ground, Mark } from "./types";

/** The few words on a photo. Gran's own are in voice/script.ts. */

const LIVES: Readonly<Record<Ground, string>> = {
  floor: "That lives on the floor.",
  shelf: "That lives on a shelf.",
  table: "That lives on a table.",
  seat: "That lives on a couch.",
};

/** What gave you away, in a line; the picture says it too. */
export function hintOf(mark: Mark, kind: KindId): string {
  if (mark.seen === 0) return "All hidden. Dare to be seen?";
  switch (mark.why) {
    case "color":
      return "Your color pops out.";
    case "showing":
      return "All of you shows.";
    case "ground":
      return LIVES[HABITS[kind as Indoor]?.on[0] ?? "floor"];
    case "alone":
      return "All by yourself.";
    case "turned":
      return "Turned a funny way.";
    default:
      return "She would walk right by.";
  }
}
