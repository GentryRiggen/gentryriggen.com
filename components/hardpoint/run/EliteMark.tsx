import { DISPLAY } from "../styles";

interface EliteMarkProps {
  /** Not reached yet: the mark is quieter. */
  isDim?: boolean;
  className?: string;
}

/**
 * An elite fight's mark: a small skull on a red hazard tab in the corner of
 * its ladder node (and on its entrance card). Static, never pulsing.
 */
export default function EliteMark({
  isDim = false,
  className = "",
}: EliteMarkProps) {
  return (
    <span
      data-testid="hp-elite-mark"
      aria-hidden="true"
      className={`pointer-events-none absolute -top-2 -right-1.5 flex items-center gap-0.5 rounded-md border border-[#450a0a] bg-[repeating-linear-gradient(135deg,#b91c1c_0_6px,#450a0a_6px_12px)] px-1 py-0.5 ${
        isDim ? "opacity-60" : ""
      } ${className}`}
    >
      <svg viewBox="0 0 16 16" className="size-3.5">
        <path
          d="M8 1.5 C4.4 1.5 2 3.9 2 7 C2 8.9 2.9 10.3 4 11 V13.5 H12 V11 C13.1 10.3 14 8.9 14 7 C14 3.9 11.6 1.5 8 1.5 Z"
          className="fill-[#fff7ed]"
        />
        <circle cx={5.8} cy={7.4} r={1.6} className="fill-[#450a0a]" />
        <circle cx={10.2} cy={7.4} r={1.6} className="fill-[#450a0a]" />
        <path d="M7.2 10 L8 9 L8.8 10 Z" className="fill-[#450a0a]" />
        <path
          d="M6 13.5 V12 M8 13.5 V12 M10 13.5 V12"
          className="fill-none stroke-[#450a0a] [stroke-width:0.9]"
        />
      </svg>
      <span
        className={`${DISPLAY} text-[9px] leading-none font-bold tracking-wide text-[#fff7ed] uppercase`}
      >
        Elite
      </span>
    </span>
  );
}
