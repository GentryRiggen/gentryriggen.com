import { X } from "lucide-react";
import type { RefObject } from "react";
import { FOCUS } from "./kit";

interface WonkPillProps {
  name: string;
  /** It runs out; from the garage it doesn't. */
  hasEnd: boolean;
  /** Drained from outside, ten times a second. */
  left: RefObject<HTMLSpanElement | null>;
  onOff: () => void;
}

/** What she is just now, and for how long: a tap, and she is a car again. */
export default function WonkPill({ name, hasEnd, left, onOff }: WonkPillProps) {
  return (
    <button
      type="button"
      aria-label={`${name} Tap to be a car again`}
      data-testid="wonk-off"
      onClick={onOff}
      className={`to-rise pointer-events-auto relative flex min-h-12 touch-manipulation items-center gap-2 overflow-hidden rounded-full border-4 border-[#12343b] bg-[#e7d2ff] pr-3 pl-5 text-xl font-extrabold active:scale-95 ${FOCUS}`}
    >
      <span
        ref={left}
        aria-hidden="true"
        className={`absolute inset-0 origin-left bg-[#b77bf2] ${hasEnd ? "" : "opacity-60"}`}
      />
      <span className="relative">{name}</span>
      <X className="relative size-6" strokeWidth={3.5} aria-hidden="true" />
    </button>
  );
}
