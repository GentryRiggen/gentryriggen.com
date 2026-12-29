"use client";

import { useCallback, useEffect, useRef } from "react";
import { GRADE_NAMES, MEDALS, type MedalId } from "@/lib/hardpoint/file/medals";
import { BACKDROP, HEADING, MUTED, SHEET } from "../menu/look";
import { useFocusTrap } from "../menu/useFocusTrap";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import Medal from "./Medal";

interface MedalCardProps {
  id: MedalId;
  isBlank?: boolean;
  /** Just earned: it says so, and the button is the main one. */
  isNew?: boolean;
  /** Under what it is for: how far along you are. */
  note?: string;
  /** The test id of what opened it, to give the focus back to. */
  returnTo?: string;
  onClose: () => void;
}

/**
 * One medal, big, and what it takes. Opened from your file, or shown once
 * for a medal earned away from a battle's debrief (0.102.1).
 */
export default function MedalCard({
  id,
  isBlank = false,
  isNew = false,
  note,
  returnTo,
  onClose,
}: MedalCardProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const opener = useCallback(
    () =>
      returnTo
        ? document.querySelector<HTMLElement>(`[data-testid=${returnTo}]`)
        : null,
    [returnTo]
  );
  useFocusTrap(sheet, opener);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);
  const { name, grade, line } = MEDALS[id];
  return (
    <div
      ref={sheet}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-medal-title"
      aria-describedby="hp-medal-line"
      data-testid={isNew ? "hp-medal-earned" : "hp-medal-card"}
      data-medal={id}
      onClick={isNew ? undefined : onClose}
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`${SHEET} hp-rise flex max-h-full w-full max-w-sm flex-col items-center overflow-y-auto text-center! md:max-w-md md:p-8 [@media(max-height:480px)]:max-w-xl [@media(max-height:480px)]:p-4`}
      >
        <Medal
          id={id}
          isBlank={isBlank}
          className="w-44 md:w-56 [@media(max-height:480px)]:w-24"
        />
        <p
          className={`mt-4 text-sm md:text-base [@media(max-height:480px)]:mt-2 ${MUTED}`}
        >
          {isNew ? "Medal earned" : GRADE_NAMES[grade]}
        </p>
        <h2 id="hp-medal-title" className={`${HEADING} text-4xl md:text-5xl`}>
          {name}
        </h2>
        <p
          id="hp-medal-line"
          className="mt-2 text-base leading-snug md:text-lg"
        >
          {line}
        </p>
        {note && (
          <p
            data-testid="hp-medal-progress"
            className={`mt-1 text-base tabular-nums md:text-lg ${MUTED}`}
          >
            {note}
          </p>
        )}
        <button
          type="button"
          data-testid="hp-medal-close"
          autoFocus
          onClick={onClose}
          className={`${isNew ? AMBER_BUTTON : GHOST_BUTTON} ${DISPLAY} mt-5 min-h-12 w-full text-2xl [@media(max-height:480px)]:mt-3`}
        >
          {isNew ? "Got it" : "Close"}
        </button>
      </div>
    </div>
  );
}
