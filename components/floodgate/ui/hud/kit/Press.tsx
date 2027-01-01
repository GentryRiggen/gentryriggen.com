import type { ReactNode } from "react";
import { CREAM, FOCUS, GLASS, PRESS } from "./look";

interface PressProps {
  children: ReactNode;
  onClick: () => void;
  /** Loud: cream, and the only one of its kind on the screen. */
  tone?: "loud" | "quiet";
  label?: string;
  testId?: string;
  className?: string;
  isFirst?: boolean;
}

/** Words to press. Quiet ones are only words: whatever they lie on is glass. */
export function Press({
  children,
  onClick,
  tone = "quiet",
  label,
  testId,
  className = "",
  isFirst = false,
}: PressProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      autoFocus={isFirst}
      onClick={onClick}
      className={`pointer-events-auto inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-lg leading-none font-semibold whitespace-nowrap fg-phone:px-3.5 fg-phone:text-[15px] ${PRESS} ${FOCUS} ${tone === "loud" ? CREAM : "text-[#f4eee0]"} ${className}`}
    >
      {children}
    </button>
  );
}

interface IconPressProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  testId?: string;
  className?: string;
}

/** One line drawing on a round of glass. */
export function IconPress({
  label,
  icon,
  onClick,
  testId,
  className = "size-12",
}: IconPressProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      onClick={onClick}
      className={`pointer-events-auto grid shrink-0 cursor-pointer place-items-center rounded-full ${GLASS} ${PRESS} ${FOCUS} ${className}`}
    >
      {icon}
    </button>
  );
}
