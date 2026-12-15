import { UNLOCK_COPY, type UnlockId } from "@/lib/hardpoint/unlocks";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { BACKDROP, HEADING, MUTED, SHEET } from "./look";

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
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className={`${SHEET} hp-rise w-full max-w-sm md:max-w-md md:p-8`}>
        <h2 id="hp-unlock-title" className={`${HEADING} text-3xl md:text-4xl`}>
          {copy.title}
        </h2>
        <p
          id="hp-unlock-line"
          className={`mt-3 text-base leading-relaxed md:text-lg ${MUTED}`}
        >
          {copy.line}
        </p>
        <button
          type="button"
          data-testid="hp-unlock-done"
          onClick={onDone}
          className={`${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-2xl font-semibold`}
        >
          Got it
        </button>
      </div>
    </div>
  );
}
