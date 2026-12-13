import type { Side } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";

interface EndOverlayProps {
  winner: Side;
  rounds: number;
  enemyName: string;
  doneLabel: string;
  onDone: () => void;
  /** Who beat you, to gloat over it (with `gloat`, what they say). */
  commander?: Commander | null;
  gloat?: string | null;
}

interface GloatProps {
  commander: Commander;
  line: string;
}

/** The commander who beat you, grinning, with a parting shot. */
function Gloat({ commander, line }: GloatProps) {
  return (
    <div data-testid="hp-gloat" className="hp-rise mb-4 flex items-end gap-3">
      <span
        className={`relative block size-24 shrink-0 overflow-hidden rounded-2xl ring-4 ring-[#7f1d1d] shadow-[0_12px_30px_rgba(0,0,0,.6)] ${PORTRAIT_TILE[commander.id]}`}
      >
        <Portrait
          id={commander.id}
          expression="gloat"
          className={PORTRAIT_FILL}
        />
      </span>
      <div className="relative mb-3 flex-1 rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-3 py-2 text-left text-[#1a2028] shadow-[0_8px_24px_rgba(0,0,0,.55)]">
        <span
          aria-hidden="true"
          className="absolute bottom-3 -left-2 block size-3.5 rotate-45 border-b-2 border-l-2 border-[#fca5a5] bg-[#fff7ed]"
        />
        <p className={`${DISPLAY} text-xs font-bold text-[#991b1b] uppercase`}>
          {commander.name}
        </p>
        <p className={`${DISPLAY} text-base leading-snug font-bold`}>{line}</p>
      </div>
    </div>
  );
}

/** Victory or defeat, then back to the battle picker. */
export default function EndOverlay({
  winner,
  rounds,
  enemyName,
  doneLabel,
  onDone,
  commander = null,
  gloat = null,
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
      <div className="flex w-full max-w-sm flex-col">
        {!isWin && commander && gloat && (
          <Gloat commander={commander} line={gloat} />
        )}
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
              ? `${enemyName}'s Command Walker is down after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`
              : `${enemyName} toppled your Command Walker after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`}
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
    </div>
  );
}
