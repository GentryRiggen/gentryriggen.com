import type { ReactNode } from "react";
import { DISPLAY } from "../styles";

interface ScreenHeaderProps {
  title: string;
  backLabel?: string;
  onBack: () => void;
  /** Anything on the right (a Save button). */
  children?: ReactNode;
}

/** A menu screen's top bar: back on the left, the title, extras right. */
export default function ScreenHeader({
  title,
  backLabel = "Back",
  onBack,
  children,
}: ScreenHeaderProps) {
  return (
    <div className="flex shrink-0 items-center gap-2 md:gap-3">
      <button
        type="button"
        data-testid="hp-back"
        onClick={onBack}
        className={`${DISPLAY} flex min-h-11 shrink-0 touch-manipulation items-center rounded-[4px] border border-[#dfe6f2]/60 px-3 text-base font-bold md:min-h-12 md:px-4 md:text-lg text-[#dfe6f2] transition-colors active:bg-[#dfe6f2]/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2]`}
      >
        ‹ {backLabel}
      </button>
      <h1
        className={`${DISPLAY} min-w-0 flex-1 truncate text-2xl font-black text-[#ffd400] md:text-3xl`}
      >
        {title}
      </h1>
      {children}
    </div>
  );
}
