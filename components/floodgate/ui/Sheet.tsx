"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFocusTrap } from "@/components/game-kit/useFocusTrap";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { DISPLAY, Mark, Round } from "./kit";

interface SheetProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  testId: string;
}

/** Over the valley, which stands still behind it in the dark. */
export default function Sheet({
  title,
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
      className={`fg-fade fixed inset-0 z-30 flex flex-col bg-[#061226]/93 text-[#f8f4e7] outline-none ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex items-center gap-4 pb-3 short:pb-1.5">
        <h2
          className={`${DISPLAY} min-w-0 flex-1 text-6xl leading-none sm:text-7xl short:text-4xl`}
        >
          {title}
        </h2>
        <Round label="Close" onClick={onClose} testId={`${testId}-close`}>
          <Mark is="close" />
        </Round>
      </header>
      <div className="-mx-2 min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-2 py-1">
        {children}
      </div>
    </div>
  );
}
