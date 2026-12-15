import Link from "next/link";
import Chevron from "./Chevron";
import { TEXT_BUTTON } from "./look";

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

const CLASS = `${TEXT_BUTTON} absolute top-[max(0.5rem,env(safe-area-inset-top))] z-10 flex min-h-11 items-center gap-1 px-2 text-base font-medium text-white hp-big:min-h-12 hp-big:text-lg`;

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
    ? "right-[max(0.5rem,env(safe-area-inset-right))]"
    : "left-[max(0.5rem,env(safe-area-inset-left))]";
  const content = (
    <>
      {!isRight && <Chevron direction="left" />}
      {label}
      {isRight && <Chevron />}
    </>
  );
  if (href) {
    return (
      <Link href={href} data-testid={testId} className={`${CLASS} ${side}`}>
        {content}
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
      {content}
    </button>
  );
}
