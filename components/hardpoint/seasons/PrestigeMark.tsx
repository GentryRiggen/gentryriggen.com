import { roman } from "@/lib/hardpoint/seasons/seasons";
import { DISPLAY } from "../styles";

interface PrestigeMarkProps {
  /** Marks held (nothing is drawn for 0). */
  marks: number;
  size?: "small" | "normal" | "large";
  className?: string;
}

const SIZES = {
  small: { chip: "h-[1.125rem] gap-0.5 px-1 text-xs", star: "size-2.5" },
  normal: { chip: "h-6 gap-1 px-1.5 text-base", star: "size-3.5" },
  large: { chip: "h-9 gap-1.5 px-2.5 text-2xl", star: "size-5" },
} as const;

/**
 * A faction's prestige mark (0.21.0): a double chevron and the mark's
 * numeral (I, II, III...), earned by ending a season at Warlord. Still,
 * never animated: it is a record, not a prompt.
 */
export default function PrestigeMark({
  marks,
  size = "normal",
  className = "",
}: PrestigeMarkProps) {
  if (marks <= 0) return null;
  const s = SIZES[size];
  const numeral = roman(marks);
  return (
    <span
      data-testid="hp-prestige-mark"
      data-marks={marks}
      role="img"
      aria-label={`Prestige mark ${numeral}`}
      className={`${DISPLAY} inline-flex shrink-0 items-center rounded-[4px] border border-white/70 bg-[#0b1118] leading-none font-bold text-white ${s.chip} ${className}`}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className={s.star}>
        <path
          d="M2 8l6-4.5L14 8M2 13l6-4.5 6 4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
      </svg>
      {numeral}
    </span>
  );
}
