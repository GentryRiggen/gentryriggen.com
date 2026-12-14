import { UNLOCK_COPY, type UnlockId } from "@/lib/hardpoint/unlocks";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface UnlockCardProps {
  unlock: UnlockId;
  /** "Got it": the card never shows again. */
  onDone: () => void;
}

/**
 * Something new opened (0.24.0): one calm card over the title, shown once.
 * It only says what opened; it never points at it (no nudges).
 */
export default function UnlockCard({ unlock, onDone }: UnlockCardProps) {
  const copy = UNLOCK_COPY[unlock];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-unlock-title"
      aria-describedby="hp-unlock-line"
      data-testid="hp-unlock-card"
      data-unlock={unlock}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f14]/80 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="hp-rise w-full max-w-sm rounded-3xl border-2 border-[#d97706] bg-[#1a232d] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)] md:max-w-md md:p-8">
        <h2
          id="hp-unlock-title"
          className={`${DISPLAY} text-2xl font-black tracking-wide text-[#ffc145] md:text-3xl`}
        >
          {copy.title}
        </h2>
        <p
          id="hp-unlock-line"
          className="mt-3 text-base text-[#e6edf0]/85 md:text-lg"
        >
          {copy.line}
        </p>
        <button
          type="button"
          data-testid="hp-unlock-done"
          onClick={onDone}
          className={`${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-xl font-bold`}
        >
          Got it
        </button>
      </div>
    </div>
  );
}
