import { X } from "lucide-react";
import type { RefObject } from "react";
import { FOCUS, GLASS } from "./kit";

interface WonkPillProps {
  name: string;
  /** It runs out; from the garage it doesn't. */
  hasEnd: boolean;
  /** Drained from outside, ten times a second. */
  left: RefObject<HTMLSpanElement | null>;
  onOff: () => void;
  className?: string;
}

/** What she is just now, and for how long: a tap, and she is a car again. */
export default function WonkPill({
  name,
  hasEnd,
  left,
  onOff,
  className = "",
}: WonkPillProps) {
  return (
    <button
      type="button"
      aria-label={`${name} Tap to be a car again`}
      data-testid="wonk-off"
      onClick={onOff}
      className={`to-rise pointer-events-auto relative flex min-h-12 touch-manipulation items-center gap-2 overflow-hidden rounded-full pr-3 pl-5 text-xl font-extrabold active:scale-95 ${GLASS} ${FOCUS} ${className}`}
    >
      <span
        ref={left}
        aria-hidden="true"
        className={`absolute inset-0 origin-left bg-[#8b46d6] ${hasEnd ? "" : "opacity-60"}`}
      />
      <span className="relative">{name}</span>
      <X className="relative size-6" strokeWidth={3.5} aria-hidden="true" />
    </button>
  );
}
