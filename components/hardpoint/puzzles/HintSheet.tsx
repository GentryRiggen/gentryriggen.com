"use client";

import { useEffect } from "react";
import { BACKDROP, HEADING, MUTED, SHEET } from "../menu/look";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface HintSheetProps {
  /** The puzzle's nudge, in words. */
  hint: string;
  /** What the next tap shows: the first move, or the whole solution. */
  next: "first" | "whole";
  onFirst: () => void;
  onWhole: () => void;
  onClose: () => void;
}

/**
 * A puzzle's Hint (0.93.0): the nudge, and one way further, a tap at a
 * time. Asked for, never offered; nothing about it is recorded.
 */
export default function HintSheet({
  hint,
  next,
  onFirst,
  onWhole,
  onClose,
}: HintSheetProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const isFirst = next === "first";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-hint-title"
      data-testid="hp-hint-sheet"
      onClick={onClose}
      className={`${BACKDROP} overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`${SHEET} hp-rise my-auto flex h-fit w-full max-w-sm flex-col gap-4 [@media(max-height:480px)]:gap-2 [@media(max-height:480px)]:p-4`}
      >
        <h2 id="hp-hint-title" className={`${HEADING} text-4xl`}>
          Hint
        </h2>
        <p data-testid="hp-hint-text" className="text-lg leading-snug">
          {hint}
        </p>
        <button
          type="button"
          autoFocus
          data-testid="hp-hint-close"
          onClick={onClose}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-[1.75rem] leading-none font-semibold`}
        >
          Back to the puzzle
        </button>
        <div>
          <button
            type="button"
            data-testid={isFirst ? "hp-hint-first" : "hp-hint-whole"}
            aria-describedby="hp-hint-more-note"
            onClick={isFirst ? onFirst : onWhole}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 w-full text-2xl`}
          >
            {isFirst ? "Show the first move" : "Show the whole solution"}
          </button>
          <p
            id="hp-hint-more-note"
            className={`pt-1.5 text-center text-sm ${MUTED}`}
          >
            {isFirst
              ? "From the start, played on the board."
              : "Every move from the start, then it's yours to do."}
          </p>
        </div>
      </div>
    </div>
  );
}
