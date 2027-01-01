"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFocusTrap } from "@/components/game-kit/useFocusTrap";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { DISPLAY, FOCUS, GLASS, LineIcon, PRESS } from "./hud/kit";

interface SheetProps {
  title: string;
  /** Small, under the title. */
  detail?: ReactNode;
  /** Always in sight, under what scrolls. */
  foot?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  testId: string;
  /** Few words on it: the valley may be seen behind. */
  isClear?: boolean;
}

/** Words over the valley, which goes dim behind them. No card, no edge. */
export default function Sheet({
  title,
  detail,
  foot,
  children,
  onClose,
  testId,
  isClear = false,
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
      className={`fg-fade fixed inset-0 z-30 flex flex-col ${isClear ? "bg-[linear-gradient(180deg,rgba(8,10,12,.74),rgba(8,10,12,.42)_30%,rgba(8,10,12,.42)_80%,rgba(8,10,12,.6))]" : "bg-[radial-gradient(120%_90%_at_50%_45%,rgba(10,12,14,.86),rgba(8,10,12,.7))]"} text-[#f4eee0] outline-none ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="relative flex min-h-11 flex-col items-center justify-center gap-1.5 px-11 pb-2 text-center sm:min-h-12 sm:gap-2 sm:px-14 sm:pt-3 sm:pb-4 short:min-h-11 short:flex-row short:items-center short:gap-4 short:pt-0 short:pb-1">
        <h2 className={`${DISPLAY} text-3xl sm:text-5xl short:text-2xl`}>
          {title}
        </h2>
        {detail}
        {/* Drawn smaller than it is on a phone. */}
        <button
          type="button"
          aria-label="Close"
          data-testid={`${testId}-close`}
          onClick={onClose}
          className={`absolute top-0 -right-1 grid size-11 cursor-pointer place-items-center rounded-full sm:right-0 sm:size-12 ${PRESS} ${FOCUS}`}
        >
          <span
            className={`grid size-9 place-items-center rounded-full sm:size-12 short:size-9 ${GLASS}`}
          >
            <LineIcon is="close" className="size-5 sm:size-6 short:size-5" />
          </span>
        </button>
      </header>
      <div className="-mx-2 flex min-h-0 flex-1 touch-pan-y flex-col overflow-y-auto overscroll-contain px-2">
        <div className="m-auto w-full py-1">{children}</div>
      </div>
      {foot && (
        <footer className="flex flex-wrap items-center justify-center gap-x-2 pt-1 sm:pt-3 short:pt-0.5">
          {foot}
        </footer>
      )}
    </div>
  );
}
