"use client";

import { useSyncExternalStore } from "react";
import { SHADE, TEXT } from "../../ui/style";

/** What there is to do, one at a time, in the order it comes up. */
const WORDS: Record<string, readonly [string, string?]> = {
  drag: ["Drag to move."],
  in: ["Tap the room to go in."],
  look: ["Two fingers look around.", "The right button looks around."],
  click: ["Click! shows what # sees."],
  go: ["Tap to walk."],
  turn: ["Drag to look around."],
  poke: ["Is it them? Poke!"],
};
export type HintId = keyof typeof WORDS;

interface HintProps {
  /** The ones for now. */
  of: readonly HintId[];
  /** Done once, and never said again. */
  known: readonly string[];
  /** Whoever lives here: "Gran". */
  who?: string;
  className?: string;
}

const subscribe = (then: () => void) => {
  const q = window.matchMedia("(pointer: fine)");
  q.addEventListener?.("change", then);
  return () => q.removeEventListener?.("change", then);
};

/** One line, until you have done it. */
export default function Hint({
  of,
  known,
  who = "Gran",
  className = "",
}: HintProps) {
  const isMouse = useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(pointer: fine)").matches,
    () => false
  );
  const id = of.find((h) => !known.includes(h));
  if (!id) return null;
  const [touch, mouse] = WORDS[id];
  return (
    <p
      key={id}
      data-testid="hint"
      data-hint={id}
      className={`pointer-events-none absolute inset-x-0 text-center text-2xl text-balance short:text-lg ${TEXT} ${SHADE} ${className}`}
    >
      {(isMouse ? (mouse ?? touch) : touch).replace("#", who)}
    </p>
  );
}
