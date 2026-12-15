import type { ReactNode } from "react";
import Chevron from "./Chevron";
import { HEADING, TEXT_BUTTON } from "./look";

interface ScreenHeaderProps {
  title: string;
  backLabel?: string;
  onBack: () => void;
  /** Anything on the right (a Save button). */
  children?: ReactNode;
}

/**
 * A menu screen's top bar: the way back, the title, extras right. A plain
 * "Back" is only an arrow; anything else ("Cancel") is spelled out.
 */
export default function ScreenHeader({
  title,
  backLabel = "Back",
  onBack,
  children,
}: ScreenHeaderProps) {
  const isPlain = backLabel === "Back";
  return (
    <div className="flex min-h-11 shrink-0 items-center gap-1">
      <button
        type="button"
        data-testid="hp-back"
        onClick={onBack}
        aria-label={isPlain ? backLabel : undefined}
        className={`${TEXT_BUTTON} -ml-3 flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 text-base font-medium md:min-h-12`}
      >
        <Chevron direction="left" className="size-5" />
        {!isPlain && <span className="pr-2">{backLabel}</span>}
      </button>
      <h1
        className={`${HEADING} min-w-0 flex-1 truncate py-1 text-[2rem] md:text-5xl`}
      >
        {title}
      </h1>
      {children}
    </div>
  );
}
