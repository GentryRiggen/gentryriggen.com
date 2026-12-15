import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { BACKDROP, DANGER_BUTTON, HEADING, MUTED, SHEET } from "./look";

interface FreshStartCardProps {
  /** Opens the Start over confirm (nothing is wiped from here). */
  onStartOver: () => void;
  /** Keeps the save: the card doesn't come back until the next change. */
  onKeep: () => void;
}

/**
 * The start of the game changed since this save began (0.24.0): offered
 * once. Keeping your progress is the big, first choice.
 */
export default function FreshStartCard({
  onStartOver,
  onKeep,
}: FreshStartCardProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-fresh-title"
      aria-describedby="hp-fresh-body"
      data-testid="hp-fresh-start"
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className={`${SHEET} hp-rise w-full max-w-sm md:max-w-md md:p-8`}>
        <h2 id="hp-fresh-title" className={`${HEADING} text-3xl md:text-4xl`}>
          A new start
        </h2>
        <p
          id="hp-fresh-body"
          className={`mt-3 text-base leading-relaxed md:text-lg ${MUTED}`}
        >
          The start of Hardpoint changed. Start over to play it from the
          beginning?
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            data-testid="hp-fresh-keep"
            onClick={onKeep}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 text-2xl`}
          >
            Keep my progress
          </button>
          <button
            type="button"
            data-testid="hp-fresh-start-over"
            onClick={onStartOver}
            className={`${DANGER_BUTTON} min-h-12 text-xl`}
          >
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}
