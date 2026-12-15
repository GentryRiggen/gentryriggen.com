import Link from "next/link";
import { DISPLAY } from "../styles";

interface TopExitProps {
  /** "Back", "Close", "Skip"... */
  label: string;
  testId: string;
  /** Pinned to the top right instead of the top left. */
  isRight?: boolean;
  /** What it does: a tap handler, or a page to go to. */
  onClick?: () => void;
  href?: string;
}

const CLASS = `${DISPLAY} absolute top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex min-h-11 touch-manipulation items-center rounded-[4px] border border-[#dfe6f2]/60 bg-[#000000]/70 px-3 text-base font-bold text-[#dfe6f2] hp-big:min-h-12 hp-big:px-4 hp-big:text-lg transition-colors active:bg-[#dfe6f2]/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2]`;

/**
 * A full-screen overlay's way out (0.16.0): always at the top, clear of
 * the notch, whatever else the overlay asks of you.
 */
export default function TopExit({
  label,
  testId,
  isRight = false,
  onClick,
  href,
}: TopExitProps) {
  const side = isRight
    ? "right-[max(1rem,env(safe-area-inset-right))]"
    : "left-[max(1rem,env(safe-area-inset-left))]";
  const text = isRight ? `${label} ›` : `‹ ${label}`;
  if (href) {
    return (
      <Link href={href} data-testid={testId} className={`${CLASS} ${side}`}>
        {text}
      </Link>
    );
  }
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
      className={`${CLASS} ${side}`}
    >
      {text}
    </button>
  );
}
