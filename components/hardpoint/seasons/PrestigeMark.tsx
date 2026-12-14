import { roman } from "@/lib/hardpoint/seasons/seasons";
import { DISPLAY } from "../styles";

interface PrestigeMarkProps {
  /** Marks held (nothing is drawn for 0). */
  marks: number;
  size?: "small" | "normal" | "large";
  className?: string;
}

const SIZES = {
  small: { chip: "h-4 gap-0.5 px-1 text-[10px]", star: "size-2.5" },
  normal: { chip: "h-6 gap-1 px-1.5 text-xs", star: "size-3.5" },
  large: { chip: "h-9 gap-1.5 px-2.5 text-lg", star: "size-5" },
} as const;

/**
 * A faction's prestige mark (0.21.0): a gilded chevron and the mark's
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
      className={`${DISPLAY} inline-flex shrink-0 items-center rounded-md border border-[#f2cf6b] bg-gradient-to-b from-[#3a2a0c] to-[#1a1206] leading-none font-black tracking-wide text-[#f6de92] shadow-[inset_0_1px_0_rgba(255,241,191,.35),0_1px_2px_rgba(0,0,0,.6)] ${s.chip} ${className}`}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className={s.star}>
        <path d="M2 5 8 1l6 4v3L8 4 2 8z" fill="#f2cf6b" />
        <path d="M2 10l6-4 6 4v3L8 9l-6 4z" fill="#c9a24a" />
      </svg>
      {numeral}
    </span>
  );
}
