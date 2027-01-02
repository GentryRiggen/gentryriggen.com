"use client";

import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/components/game-kit/useFocusTrap";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { DoorGlyph } from "./Glyphs";
import { DISPLAY, KEY, KEY_WORD, MAIN, QUIET, SHADE } from "./style";

/**
 * The way out, at the top left for as long as you aren't on the title. Whoever
 * puts something else up there moves it over: this one never moves.
 */
export default function Leave({ onLeave }: { onLeave: () => void }) {
  return (
    <div
      className={`pointer-events-none absolute top-1.5 left-1 z-10 ${SAFE_INSETS}`}
    >
      <button
        type="button"
        data-testid="leave"
        aria-label="Leave this game"
        onClick={onLeave}
        className={`pointer-events-auto max-sm:w-14 ${KEY}`}
      >
        <DoorGlyph className="size-7" />
        <span className={KEY_WORD}>Leave</span>
      </button>
    </div>
  );
}

interface AskLeaveProps {
  onLeave: () => void;
  onStay: () => void;
}

/**
 * Only in the middle of a round, when a thumb may have slipped. It is nowhere
 * near the button that asked, so that two quick taps don't leave either.
 */
export function AskLeave({ onLeave, onStay }: AskLeaveProps) {
  const box = useRef<HTMLDivElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  const [opener] = useState(() =>
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  );
  useFocusTrap(box, () => (opener?.isConnected ? opener : null));
  useEffect(() => {
    stay.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onStay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStay]);
  return (
    <div
      className={`tattle-in absolute inset-0 z-20 grid place-items-center bg-[#080b18]/85 ${SAFE_INSETS}`}
      onClick={onStay}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-leave"
        data-testid="ask-leave"
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center gap-8 p-3 short:gap-5"
      >
        <h2
          id="ask-leave"
          className={`text-center text-5xl leading-none text-balance text-[#fbf0d9] max-sm:text-4xl short:text-4xl ${DISPLAY} ${SHADE}`}
        >
          Leave this game?
        </h2>
        <div className="flex items-center gap-5 whitespace-nowrap max-sm:gap-1">
          <button
            type="button"
            data-testid="leave-yes"
            onClick={onLeave}
            className={`gap-2 ${QUIET}`}
          >
            <DoorGlyph className="size-7" />
            Leave
          </button>
          <button
            ref={stay}
            type="button"
            data-testid="leave-no"
            onClick={onStay}
            className={MAIN}
          >
            Keep playing
          </button>
        </div>
      </div>
    </div>
  );
}
