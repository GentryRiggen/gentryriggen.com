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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/80 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="hp-rise w-full max-w-sm rounded-[4px] border border-[#dfe6f2]/70 bg-[#08090c] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)] md:max-w-md md:p-8">
        <h2
          id="hp-fresh-title"
          className={`${DISPLAY} text-2xl font-black text-[#ffd400] md:text-3xl`}
        >
          A new start
        </h2>
        <p
          id="hp-fresh-body"
          className="mt-3 text-base text-[#eef2f7]/85 md:text-lg"
        >
          The start of Hardpoint changed. Start over to play it from the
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
            className={`${DISPLAY} min-h-12 touch-manipulation rounded-[4px] bg-[#5c0b20] text-base font-bold text-[#fecaca] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2]`}
          >
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}
