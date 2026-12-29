"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon from "./Icon";
import { PRIMARY, ROUND } from "./styles";

interface WreckPageProps {
  title: string;
  /** Spoken, when the title isn't enough. */
  label?: string;
  onClose: () => void;
  children: ReactNode;
  /** Pinned under the page: one more question, and Done. */
  footer?: ReactNode;
}

/**
 * A full page over the start screen that asks one thing: what happens to
 * her, or which ship bumps into her. Focus starts on the choice made now;
 * Escape or the cross closes it (the opener takes focus back).
 */
export default function WreckPage({
  title,
  label,
  onClose,
  children,
  footer,
}: WreckPageProps) {
  const pageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const now = pageRef.current?.querySelector<HTMLElement>(
      '[role="radio"][aria-checked="true"]'
    );
    (now ?? closeRef.current)?.focus();
  }, []);
  return (
    <div
      ref={pageRef}
      role="dialog"
      aria-modal="true"
      aria-label={label ?? title}
      data-testid="shipwreck-wreck-tray"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className={`visible pointer-events-auto fixed inset-0 z-30 flex flex-col bg-slate-950 ${SAFE_TOP}`}
    >
      <div className={`flex items-center gap-3 pb-2 ${SAFE_SIDES}`}>
        <h2 className="flex-1 text-2xl font-bold leading-tight text-slate-50 sm:text-3xl short:text-xl">
          {title}
        </h2>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          data-testid="shipwreck-wreck-close"
          onClick={onClose}
          className={`${ROUND} size-12`}
        >
          <Icon name="close" className="size-6" />
        </button>
      </div>
      <div
        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain pt-1 ${SAFE_SIDES} ${footer ? "pb-3" : SAFE_BOTTOM}`}
      >
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </div>
      {footer && (
        <div
          className={`border-t border-white/15 bg-slate-900 pt-3 ${SAFE_SIDES} ${SAFE_BOTTOM}`}
        >
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 sm:flex-row sm:items-center short:flex-row short:items-center">
            <div className="min-w-0 flex-1">{footer}</div>
            <button
              type="button"
              data-testid="shipwreck-wreck-done"
              onClick={onClose}
              className={`${PRIMARY} short:min-h-12`}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
