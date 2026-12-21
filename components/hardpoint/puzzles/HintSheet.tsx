"use client";

import { useEffect } from "react";
import type { NextHint } from "@/lib/hardpoint/puzzles/hints";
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
  /** The move the next tap shows, or null once none is left. */
  next: NextHint | null;
  /** A move has been shown: the whole solution is on offer too. */
  canShowWhole: boolean;
  onNext: () => void;
  onWhole: () => void;
  onClose: () => void;
}

/** The line under the next move's button: which move, and from where. */
function nextNote(next: NextHint): string {
  const which = `Move ${next.step} of ${next.total}`;
  if (next.isLast) return `${which}. It wins, then it's yours to do.`;
  if (!next.isReset) return `${which}, played on the board.`;
  return next.step === 1
    ? `${which}, from the start.`
    : `${which}. From where the hints left off.`;
}

/**
 * A puzzle's Hint (0.93.0): the nudge, then the solution a move at a time
 * (0.94.0), or all of it once a move has been shown. Asked for, never
 * offered; nothing about it is recorded.
 */
export default function HintSheet({
  hint,
  next,
  canShowWhole,
  onNext,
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

  const isFirst = next?.step === 1;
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
        {next && (
          <div>
            <button
              type="button"
              data-testid={isFirst ? "hp-hint-first" : "hp-hint-next"}
              aria-describedby="hp-hint-next-note"
              onClick={onNext}
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 w-full text-2xl`}
            >
              {isFirst ? "Show the first move" : "Show the next move"}
            </button>
            <p
              id="hp-hint-next-note"
              data-testid="hp-hint-step"
              className={`pt-1.5 text-center text-sm ${MUTED}`}
            >
              {nextNote(next)}
            </p>
          </div>
        )}
        {canShowWhole && (
          <button
            type="button"
            data-testid="hp-hint-whole"
            onClick={onWhole}
            className={`${GHOST_BUTTON} ${DISPLAY} mx-auto min-h-11 px-4 text-lg`}
          >
            Show the whole solution
          </button>
        )}
      </div>
    </div>
  );
}
