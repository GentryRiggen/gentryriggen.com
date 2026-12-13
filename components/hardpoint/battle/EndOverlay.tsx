import type { Side } from "@/lib/hardpoint/battle/types";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";

interface EndOverlayProps {
  winner: Side;
  rounds: number;
  enemyName: string;
  doneLabel: string;
  onDone: () => void;
}

/** Victory or defeat, and on with the run. */
export default function EndOverlay({
  winner,
  rounds,
  enemyName,
  doneLabel,
  onDone,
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
            ? `${enemyName}'s Command Walker is down after ${rounds} rounds.`
            : `${enemyName} toppled your Command Walker after ${rounds} rounds.`}
        </p>
        <button
          type="button"
          data-testid="hp-end-done"
          onClick={onDone}
          className={`${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-xl font-bold`}
        >
          {doneLabel}
        </button>
      </div>
    </div>
  );
}
