"use client";

import {
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AMBER_BUTTON, DISPLAY, GHOST_BUTTON, SAFE_INSETS } from "../styles";
import SoundToggles from "../menu/SoundToggles";
import { guidePanels } from "./guidePanels";

interface HowToPlayProps {
  onClose: () => void;
  /**
   * Opened over a battle in progress (0.23.2): a quiet Give up in the
   * corner, the only way out of a battle short of finishing it.
   */
  onGiveUp?: () => void;
}

/** A swipe must travel this far sideways (and more sideways than down). */
const SWIPE_PX = 50;

/**
 * How to play: a few short panels, one idea each, with a still picture made
 * from the battle's own pieces. Swipe, use the arrows, or tap the dots. On
 * an iPad (0.22.3) the card, type and picture grow; on its side the picture
 * sits beside the words. It has the music and sound buttons (0.40.0), and
 * over a battle it also holds Give up.
 */
export default function HowToPlay({ onClose, onGiveUp }: HowToPlayProps) {
  const panels = useMemo(() => guidePanels(), []);
  const [index, setIndex] = useState(0);
  const [isBack, setIsBack] = useState(false);
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const panel = panels[index];
  const isFirst = index === 0;
  const isLast = index === panels.length - 1;

  const goTo = useCallback(
    (next: number) => {
      if (next < 0 || next >= panels.length) return;
      setIsBack(next < index);
      setIndex(next);
    },
    [index, panels.length]
  );

  useEffect(() => {
    nextRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") goTo(index + 1);
      else if (event.key === "ArrowLeft") goTo(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, index, onClose]);

  const handlePointerUp = (event: PointerEvent) => {
    const from = swipeFrom.current;
    swipeFrom.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    goTo(dx < 0 ? index + 1 : index - 1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to play"
      data-testid="hp-howto"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black ${SAFE_INSETS}`}
    >
      <div className="flex h-full max-h-[860px] w-full max-w-md flex-col hp-big:max-h-[1240px] hp-big:max-w-3xl hp-big:p-8 hp-wide:max-h-[960px] hp-wide:max-w-6xl">
        <div className="hp-rise flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-4 pt-2 hp-big:px-8 hp-big:pt-3">
            <p className="flex-1 text-sm text-[#98a2b0] hp-big:text-lg">
              <span className="sr-only hp-big:not-sr-only">How to play · </span>
              {index + 1} of {panels.length}
            </p>
            <SoundToggles />
            {onGiveUp && (
              <button
                type="button"
                data-testid="hp-give-up"
                onClick={onGiveUp}
                className={`${DISPLAY} flex min-h-11 shrink-0 touch-manipulation items-center gap-1.5 rounded-[2px] border border-[#3a414c] px-3 text-lg leading-none font-semibold text-[#ff5c86] hp-big:min-h-12 hp-big:px-4 hp-big:text-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:bg-[#12151b]`}
              >
                <FlagGlyph />
                Give up
              </button>
            )}
            <button
              type="button"
              data-testid="hp-howto-close"
              aria-label="Close how to play"
              onClick={onClose}
              className="-mr-3 flex size-11 touch-manipulation items-center justify-center rounded-[2px] text-3xl leading-none hp-big:size-12 hp-big:text-3xl text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:bg-[#12151b]"
            >
              ×
            </button>
          </div>
          <div
            data-testid="hp-howto-page"
            data-panel={panel.id}
            onPointerDown={(event) => {
              swipeFrom.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              swipeFrom.current = null;
            }}
            className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-4 pb-4 hp-big:px-8 hp-big:pb-8"
          >
            <div
              key={panel.id}
              className={`hp-page flex flex-col gap-4 hp-big:gap-6 hp-wide:grid hp-wide:grid-cols-2 hp-wide:items-start hp-wide:gap-x-12 hp-wide:gap-y-5 ${
                isBack ? "[--hp-page-from:-24px]" : ""
              }`}
            >
              <h2
                className={`${DISPLAY} text-[40px] leading-[0.95] font-bold text-white hp-big:text-7xl hp-wide:col-start-2`}
              >
                {panel.title}
              </h2>
              {/* The picture is drawn for a phone: zoomed whole on an
                  iPad, so its cards and labels grow together. */}
              <div
                aria-hidden="true"
                inert
                className="pointer-events-none hp-big:[zoom:1.35] hp-wide:col-start-1 hp-wide:row-span-4 hp-wide:row-start-1 hp-wide:self-center"
              >
                {panel.art}
              </div>
              <ul className="flex flex-col gap-2.5 hp-big:gap-4 hp-wide:col-start-2">
                {panel.points.map((point, i) => (
                  <li
                    key={i}
                    className="flex gap-2.5 text-base leading-snug text-[#eef2f7] hp-big:gap-4 hp-big:text-[22px] hp-wide:text-xl"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2.5 h-[2px] w-3 shrink-0 bg-[var(--hp-neon,#ffd400)] hp-big:mt-3.5 hp-big:w-4"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              {panel.tip && (
                <p className="border-t border-[#262b33] pt-3 text-base leading-snug text-[#98a2b0] hp-big:pt-4 hp-big:text-xl hp-wide:col-start-2">
                  {panel.tip}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-[#262b33] p-3 hp-big:gap-4 hp-big:px-6 hp-big:py-4">
            <button
              type="button"
              data-testid="hp-howto-back"
              onClick={() => goTo(index - 1)}
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 w-20 shrink-0 text-2xl leading-none hp-big:min-h-14 hp-big:w-36 hp-big:text-3xl ${
                isFirst ? "invisible" : ""
              }`}
            >
              Back
            </button>
            <div className="flex min-w-0 flex-1 justify-center">
              {panels.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`${p.title}, page ${i + 1}`}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => goTo(i)}
                  className="flex h-11 max-w-12 min-w-0 flex-1 touch-manipulation items-center px-[2px] hp-big:max-w-16 hp-big:px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span
                    className={`block h-[3px] w-full transition-colors ${
                      i === index
                        ? "bg-[var(--hp-neon,#ffd400)]"
                        : "bg-[#262b33]"
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              ref={nextRef}
              type="button"
              data-testid="hp-howto-next"
              onClick={() => (isLast ? onClose() : goTo(index + 1))}
              className={`${AMBER_BUTTON} ${DISPLAY} min-h-12 w-20 shrink-0 text-2xl leading-none font-semibold hp-big:min-h-14 hp-big:w-36 hp-big:text-3xl`}
            >
              {isLast ? "Got it" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A small white flag: giving up the battle. */
function FlagGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0">
      <path
        d="M3.5 14.5v-13"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M3.5 2.5c3-1.4 5 1.4 9 0v6c-4 1.4-6-1.4-9 0z"
        fill="currentColor"
        opacity=".85"
      />
    </svg>
  );
}
