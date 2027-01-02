"use client";

import { useEffect, useSyncExternalStore } from "react";
import { type HouseCue, SCRIPT } from "@/lib/tattletale/voice/script";
import type { TattleSound } from "../../audio/tattleSound";
import { SHADE, TEXT } from "../../ui/style";

/**
 * What there is to do, one at a time, in the order it comes up: said, and
 * written. Never what a button in plain view says already.
 */
export type HintId = "drag" | "in" | "look" | "go" | "turn";
const CUES = {
  drag: "in-drag",
  in: "how-room",
  look: "in-look",
  go: "in-go",
  turn: "in-turn",
} as const satisfies Record<HintId, HouseCue>;
/** With a mouse, where that is another way. */
const MOUSE: Partial<Record<HintId, string>> = {
  look: "The right button looks around.",
};

interface HintProps {
  /** The ones for now. */
  of: readonly HintId[];
  /** Done once, and never said again. */
  known: readonly string[];
  sound: TattleSound;
  /** What is being said: a hint waits for anything but itself. */
  caption: string | null;
  className?: string;
}

/** It is a hint that is being said, and that is written already. */
export const isHint = (caption: string | null): boolean =>
  Object.values(CUES).some((cue) => SCRIPT[cue][0] === caption);

const subscribe = (then: () => void) => {
  const q = window.matchMedia("(pointer: fine)");
  q.addEventListener?.("change", then);
  return () => q.removeEventListener?.("change", then);
};

/** One line, until you have done it. */
export default function Hint({
  of,
  known,
  sound,
  caption,
  className = "",
}: HintProps) {
  const isMouse = useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(pointer: fine)").matches,
    () => false
  );
  const id = of.find((h) => !known.includes(h));
  const cue = id ? CUES[id] : null;
  const mouse = (id && isMouse && MOUSE[id]) ?? null;
  const isSaid = !mouse;
  useEffect(() => {
    if (cue && isSaid) sound.say(cue);
  }, [cue, isSaid, sound]);
  if (!cue || (caption !== null && !isHint(caption))) return null;
  return (
    <p
      key={id}
      data-testid="hint"
      data-hint={id}
      className={`pointer-events-none absolute inset-x-0 text-center text-2xl text-balance short:text-lg ${TEXT} ${SHADE} ${className}`}
    >
      {mouse || SCRIPT[cue][0]}
    </p>
  );
}
