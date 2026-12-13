import type { Side } from "@/lib/hardpoint/battle/types";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";

interface EndOverlayProps {
  winner: Side;
  rounds: number;
  onPlayAgain: () => void;
  onTitle: () => void;
}

/** Victory or defeat, with a rematch. */
export default function EndOverlay({
  winner,
  rounds,
  onPlayAgain,
  onTitle,
}: EndOverlayProps) {
  const isWin = winner === "player";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-end-title"
      data-testid="hp-end"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f14]/75 px-6 backdrop-blur-[2px] ${SAFE_INSETS}`}
    >
      <div className="hp-rise w-full max-w-sm rounded-3xl border-2 border-[#d97706] bg-[#1a232d] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)]">
        <h2
          id="hp-end-title"
          className={`${DISPLAY} text-5xl font-black tracking-wide ${
            isWin
              ? "text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]"
              : "text-[#f87171] drop-shadow-[0_3px_0_#450a0a]"
          }`}
        >
          {isWin ? "VICTORY" : "DEFEATED"}
        </h2>
        <p className="mt-2 text-base text-[#e6edf0]/85">
          {isWin
            ? `Their Command Walker is down after ${rounds} rounds.`
            : `Your Command Walker fell after ${rounds} rounds.`}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            data-testid="hp-play-again"
            onClick={onPlayAgain}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-xl font-bold`}
          >
            Play again
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="min-h-14 touch-manipulation rounded-2xl border-2 border-[#7dd3fc]/60 text-lg font-semibold text-[#7dd3fc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}
