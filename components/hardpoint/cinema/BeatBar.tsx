"use client";

import { useEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { BeatBarState } from "./useBeats";

interface BeatBarProps {
  beats: BeatBarState;
  /** Beats of the scenes before this one in the same story (the fall). */
  before?: number;
  /** And after it (the face after the fall). */
  after?: number;
}

/** A guessed beat's bar stops short of the end until it is over. */
const GUESS_REACH = 0.92;

/**
 * Where a scene is (0.64.0): a thin line of ticks across the top, one per
 * beat, as a story on a phone has. Those done are full, the one playing
 * fills as it goes. Only a picture: it holds nothing to tap. With less
 * motion asked for, the one playing is simply half lit.
 */
export default function BeatBar({
  beats,
  before = 0,
  after = 0,
}: BeatBarProps) {
  const { count, index, ms, isGuess, isOn } = beats;
  const isReduced = usePrefersReducedMotion();
  const fill = useRef<HTMLSpanElement>(null);
  const isMoving = isOn && ms !== null && !isReduced;
  /** The last beat, which waits for a button: there, and full. */
  const isRest = index === count - 1 && after === 0 && ms === null;

  useEffect(() => {
    const el = fill.current;
    if (!el || !isMoving || ms === null || typeof el.animate !== "function")
      return;
    const motion = el.animate(
      [
        { transform: "scaleX(0)" },
        { transform: `scaleX(${isGuess ? GUESS_REACH : 1})` },
      ],
      {
        duration: Math.max(1, ms),
        easing: isGuess ? "cubic-bezier(.2,.6,.4,1)" : "linear",
        fill: "forwards",
      }
    );
    return () => motion.cancel();
  }, [index, isGuess, isMoving, ms]);

  const total = before + count + after;
  const now = before + index;
  return (
    <div
      aria-hidden="true"
      data-testid="hp-beat-bar"
      data-beat-index={now}
      data-beat-count={total}
      // safe-area-ok: a picture only; it pads itself clear of the notch
      className="pointer-events-none absolute inset-x-0 top-0 z-20 flex gap-1 pt-[max(0.375rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))] hp-big:gap-1.5"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="relative block h-[3px] flex-1 overflow-hidden rounded-full bg-white/25 hp-big:h-1"
        >
          {i < now && <span className="absolute inset-0 bg-white" />}
          {i === now && (
            <span
              key={index}
              ref={fill}
              className={`absolute inset-0 origin-left ${
                isMoving
                  ? // The transform it animates: `scale-x-0` is another property, and would hold it at nothing.
                    "[transform:scaleX(0)] bg-white"
                  : isRest
                    ? "bg-white"
                    : "bg-white/60"
              }`}
            />
          )}
        </span>
      ))}
    </div>
  );
}
