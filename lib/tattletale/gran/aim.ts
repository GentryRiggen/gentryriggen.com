import { CLOSER } from "./act";
import type { Round, Target } from "../types";

/**
 * What she is about to lay a hand on, for the picture to show in time: where
 * her feet are going, or what she is bent over.
 */
export function aimOf(r: Round): Target | null {
  const d = r.gran.doing;
  const intent = d.do === "think" ? d.then : d.do === "go" ? d.intent : null;
  if (intent)
    return intent.go === "target"
      ? intent.target
      : intent.go === "spot"
        ? intent.spot
        : intent.go === "use"
          ? intent.key
          : null;
  if (d.do === "lean" || d.do === "poke") return d.target;
  if (d.do === "check") return d.spot;
  // Only once she has turned back to it: the first look is nothing yet.
  if (d.do === "eye") return d.isTwice && d.left < CLOSER ? d.key : null;
  if (d.do === "use" || d.do === "stare") return d.key < 0 ? null : d.key;
  return null;
}

/** How far she is through reading the room, 0 to 1; null: she isn't. */
export function readingOf(r: Round): number | null {
  const d = r.gran.doing;
  return d.do === "look" ? 1 - d.left / d.total : null;
}
