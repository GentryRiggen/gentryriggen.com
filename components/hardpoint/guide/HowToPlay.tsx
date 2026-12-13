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
import { guidePanels } from "./guidePanels";

interface HowToPlayProps {
  onClose: () => void;
}

/** A swipe must travel this far sideways (and more sideways than down). */
const SWIPE_PX = 50;

/**
 * How to play: a few short panels, one idea each, with a still picture made
 * from the battle's own pieces. Swipe, use the arrows, or tap the dots.
 */
export default function HowToPlay({ onClose }: HowToPlayProps) {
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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f14]/85 backdrop-blur-[2px] ${SAFE_INSETS}`}
    >
      <div className="flex h-full max-h-[860px] w-full max-w-md flex-col p-2 sm:p-4">
        <div className="hp-rise flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border-2 border-[#d97706] bg-[#1a232d] shadow-[0_24px_60px_rgba(0,0,0,.6)]">
          <div className="flex items-center gap-2 pt-2 pr-2 pl-5">
            <p
              className={`${DISPLAY} flex-1 text-xs font-bold tracking-widest text-[#7dd3fc] uppercase`}
            >
              How to play · {index + 1} of {panels.length}
            </p>
            <button
              type="button"
              data-testid="hp-howto-close"
              aria-label="Close how to play"
              onClick={onClose}
              className="flex size-11 touch-manipulation items-center justify-center rounded-xl text-2xl leading-none text-[#e6edf0]/80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] active:bg-[#e6edf0]/10"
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
            className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-4 pb-4"
          >
            <div
              key={panel.id}
              className={`hp-page flex flex-col gap-4 ${
                isBack ? "[--hp-page-from:-24px]" : ""
              }`}
            >
              <h2
                className={`${DISPLAY} text-[28px] leading-tight font-black text-[#ffc145]`}
              >
                {panel.title}
              </h2>
              <div aria-hidden="true" inert className="pointer-events-none">
                {panel.art}
              </div>
              <ul className="flex flex-col gap-2.5">
                {panel.points.map((point, i) => (
                  <li
                    key={i}
                    className="flex gap-2.5 text-[17px] leading-snug text-[#e6edf0]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 size-2 shrink-0 rotate-45 bg-[#ffc145]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              {panel.tip && (
                <p className="rounded-xl border border-[#7dd3fc]/40 bg-[#0b2130] px-3 py-2 text-base leading-snug font-semibold text-[#7dd3fc]">
                  {panel.tip}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-[#334155] p-3">
            <button
              type="button"
              data-testid="hp-howto-back"
              onClick={() => goTo(index - 1)}
              className={`${GHOST_BUTTON} min-h-12 w-20 shrink-0 text-base ${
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
                  className="flex size-6 touch-manipulation items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7dd3fc]"
                >
                  <span
                    className={`block rounded-full transition-all ${
                      i === index
                        ? "size-2.5 bg-[#ffc145]"
                        : "size-2 bg-[#e6edf0]/30"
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
              className={`${AMBER_BUTTON} ${DISPLAY} min-h-12 w-20 shrink-0 text-lg font-bold`}
            >
              {isLast ? "Got it" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
