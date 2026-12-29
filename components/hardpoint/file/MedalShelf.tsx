"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ServiceFile } from "@/lib/hardpoint/file/file";
import {
  GRADE_NAMES,
  MEDALS,
  MEDAL_IDS,
  type MedalId,
  hasMedal,
  medalsOf,
} from "@/lib/hardpoint/file/medals";
import {
  BACKDROP,
  FOCUS,
  HEADING,
  MUTED,
  SHEET,
  TEXT_BUTTON,
} from "../menu/look";
import { useFocusTrap } from "../menu/useFocusTrap";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import Medal from "./Medal";

interface MedalShelfProps {
  file: ServiceFile;
  /** Yours: the ones you don't have yet are a tap away, as blanks. */
  isYours?: boolean;
}

/**
 * The medals on a file (0.102.0), hardest first. A tap turns one over: what
 * it is for and, on your own file, how far along you are.
 */
export default function MedalShelf({ file, isYours = false }: MedalShelfProps) {
  const [open, setOpen] = useState<MedalId | null>(null);
  const [isAll, setIsAll] = useState(false);
  const earned = medalsOf(file);
  const missing = MEDAL_IDS.filter((id) => !hasMedal(file, id));
  const shown = isYours && isAll ? [...earned, ...missing] : earned;
  return (
    <section aria-labelledby="hp-file-medals" className="md:col-span-2">
      <h3
        id="hp-file-medals"
        className={`${HEADING} flex items-baseline justify-between text-2xl md:text-3xl`}
      >
        Medals
        <span
          data-testid="hp-file-medal-count"
          className="text-xl tabular-nums md:text-2xl"
        >
          {earned.length}
          <span className={MUTED}>/{MEDAL_IDS.length}</span>
        </span>
      </h3>
      {shown.length === 0 ? (
        <p className={`mt-2 text-base ${MUTED}`}>None yet.</p>
      ) : (
        <ul className="mt-2 grid grid-cols-4 gap-x-1.5 gap-y-3 md:grid-cols-9 md:gap-x-3 md:gap-y-5">
          {shown.map((id) => {
            const isEarned = hasMedal(file, id);
            return (
              <li key={id} className="min-w-0">
                <button
                  type="button"
                  data-testid={`hp-medal-open-${id}`}
                  data-earned={isEarned}
                  aria-label={`${MEDALS[id].name}${isEarned ? "" : ", not earned yet"}`}
                  onClick={() => setOpen(id)}
                  className={`flex w-full touch-manipulation flex-col items-center gap-1 rounded-[4px] active:bg-white/10 ${FOCUS}`}
                >
                  <Medal
                    id={id}
                    isBlank={!isEarned}
                    className="w-full max-w-[5.5rem]"
                  />
                  <span
                    className={`${DISPLAY} line-clamp-2 min-h-[2.1em] text-center text-[.95rem] leading-[1.05] font-semibold md:text-lg ${isEarned ? "" : MUTED}`}
                  >
                    {MEDALS[id].name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {isYours && missing.length > 0 && (
        <button
          type="button"
          data-testid="hp-medals-all"
          aria-expanded={isAll}
          onClick={() => setIsAll(!isAll)}
          className={`${TEXT_BUTTON} -ml-2 min-h-11 px-2 text-base md:text-lg`}
        >
          {isAll
            ? "Only the ones I have"
            : `Show the ${missing.length} I don't have`}
        </button>
      )}
      {open && (
        <MedalCard
          id={open}
          file={file}
          isYours={isYours}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

interface MedalCardProps {
  id: MedalId;
  file: ServiceFile;
  isYours: boolean;
  onClose: () => void;
}

/** One medal, big, and what it takes. */
function MedalCard({ id, file, isYours, onClose }: MedalCardProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const opener = useCallback(
    () =>
      document.querySelector<HTMLElement>(`[data-testid=hp-medal-open-${id}]`),
    [id]
  );
  useFocusTrap(sheet, opener);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);
  const { name, grade, line, of, have } = MEDALS[id];
  const isEarned = hasMedal(file, id);
  return (
    <div
      ref={sheet}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-medal-title"
      aria-describedby="hp-medal-line"
      data-testid="hp-medal-card"
      onClick={onClose}
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`${SHEET} hp-rise flex max-h-full w-full max-w-sm flex-col items-center overflow-y-auto text-center! md:max-w-md md:p-8 [@media(max-height:480px)]:max-w-xl [@media(max-height:480px)]:p-4`}
      >
        <Medal
          id={id}
          isBlank={!isEarned}
          className="w-44 md:w-56 [@media(max-height:480px)]:w-24"
        />
        <p
          className={`mt-4 text-sm md:text-base [@media(max-height:480px)]:mt-2 ${MUTED}`}
        >
          {GRADE_NAMES[grade]}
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
        {isYours && !isEarned && of > 1 && (
          <p
            data-testid="hp-medal-progress"
            className={`mt-1 text-base tabular-nums md:text-lg ${MUTED}`}
          >
            You have {have(file)} of {of}.
          </p>
        )}
        <button
          type="button"
          data-testid="hp-medal-close"
          autoFocus
          onClick={onClose}
          className={`${GHOST_BUTTON} ${DISPLAY} mt-5 min-h-12 w-full text-2xl [@media(max-height:480px)]:mt-3`}
        >
          Close
        </button>
      </div>
    </div>
  );
}
