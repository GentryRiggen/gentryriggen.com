import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f14]/80 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="hp-rise w-full max-w-sm rounded-3xl border-2 border-[#7dd3fc]/70 bg-[#1a232d] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)] md:max-w-md md:p-8">
        <h2
          id="hp-fresh-title"
          className={`${DISPLAY} text-2xl font-black tracking-wide text-[#ffc145] md:text-3xl`}
        >
          A new start
        </h2>
        <p
          id="hp-fresh-body"
          className="mt-3 text-base text-[#e6edf0]/85 md:text-lg"
        >
          The start of Hardpoint changed in 0.24. Start over to play it from the
          beginning?
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            data-testid="hp-fresh-keep"
            onClick={onKeep}
            className={`${GHOST_BUTTON} min-h-14 text-lg`}
          >
            Keep my progress
          </button>
          <button
            type="button"
            data-testid="hp-fresh-start-over"
            onClick={onStartOver}
            className={`${DISPLAY} min-h-12 touch-manipulation rounded-2xl bg-[#7f1d1d] text-base font-bold text-[#fecaca] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
          >
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}
