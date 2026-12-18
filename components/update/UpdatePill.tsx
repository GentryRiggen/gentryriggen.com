"use client";

import { useState } from "react";

interface UpdatePillProps {
  onUpdate: () => void;
  /** Positions the wrapper; the default is bottom centre. */
  className?: string;
  /**
   * Colours the Update button, so each game wears its own; the button's size
   * and shape are the card's.
   */
  accentClassName?: string;
  /** The card's headline. */
  title?: string;
  /** The line under it. */
  detail?: string;
  /** On the Update button; Later is `${testId}-later`. */
  testId?: string;
}

const DEFAULT_WRAPPER =
  "pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4";
const DEFAULT_ACCENT =
  "bg-sky-500 text-white hover:bg-sky-400 focus-visible:ring-sky-300";

/**
 * The moment a newer version of the game is ready (0.x, every game): a card
 * of dark glass that rises from the bottom with a headline, a line that says
 * the game is saved, and a big Update now button in the game's colour. Later
 * puts it away until the next visit. Nothing reloads without the tap.
 */
export default function UpdatePill({
  onUpdate,
  className = DEFAULT_WRAPPER,
  accentClassName = DEFAULT_ACCENT,
  title = "A new version is ready",
  detail = "Update now to get the latest. Your progress is saved.",
  testId = "update-pill",
}: UpdatePillProps) {
  const [isLater, setIsLater] = useState(false);
  if (isLater) return null;
  return (
    <div className={className}>
      <div
        role="status"
        aria-live="polite"
        data-testid={`${testId}-card`}
        className="update-rise pointer-events-auto flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-white/20 bg-slate-950/85 p-4 text-white shadow-[0_18px_50px_-12px_rgba(0,0,0,.8)] ring-1 ring-black/50 backdrop-blur-xl dark:bg-slate-950/85"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full ${accentClassName}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-base leading-snug font-bold">{title}</p>
            <p className="mt-0.5 text-sm leading-snug text-white/75">
              {detail}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            data-testid={`${testId}-later`}
            onClick={() => setIsLater(true)}
            className="min-h-12 touch-manipulation rounded-xl border border-white/20 px-4 text-sm font-semibold text-white/85 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
          >
            Later
          </button>
          <button
            type="button"
            data-testid={testId}
            onClick={onUpdate}
            className={`min-h-12 flex-1 touch-manipulation rounded-xl px-4 text-base font-bold shadow-lg transition-transform focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 focus-visible:outline-none active:scale-[.98] ${accentClassName}`}
          >
            Update now
          </button>
        </div>
      </div>
    </div>
  );
}
