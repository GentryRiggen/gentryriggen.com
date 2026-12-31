"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFocusTrap } from "@/components/game-kit/useFocusTrap";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { Close, DISPLAY, PAPER, Stripes } from "./kit";

interface SheetProps {
  title: string;
  /** At the end of the heading: a purse, a count. */
  aside?: ReactNode;
  /** Under the heading. */
  tabs?: ReactNode;
  /** What is in it fits, and never scrolls. */
  isStill?: boolean;
  children: ReactNode;
  onClose: () => void;
  testId: string;
}

/** A page over the whole game: a heading, a way out, and what scrolls. */
export default function Sheet({
  title,
  aside,
  tabs,
  isStill = false,
  children,
  onClose,
  testId,
}: SheetProps) {
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box, () => null);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  return (
    <div
      ref={box}
      role="dialog"
      tabIndex={-1}
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className={`to-rise fixed inset-0 z-30 flex flex-col outline-none ${PAPER} ${SAFE_INSETS}`}
    >
      <header className="flex items-center gap-3 px-4 pt-3 pb-2 sm:px-6">
        <h2
          className={`${DISPLAY} min-w-0 flex-1 text-4xl leading-none text-[#d8430c] sm:text-5xl short:text-3xl`}
        >
          {title}
        </h2>
        {aside}
        <Close onClick={onClose} testId={`${testId}-close`} />
      </header>
      {tabs && <div className="px-4 sm:px-6">{tabs}</div>}
      <Stripes className="shrink-0" />
      <div
        className={`relative min-h-0 flex-1 px-4 py-4 sm:px-6 ${isStill ? "short:py-2" : "touch-pan-y overflow-y-auto overscroll-contain"}`}
      >
        {children}
      </div>
    </div>
  );
}
