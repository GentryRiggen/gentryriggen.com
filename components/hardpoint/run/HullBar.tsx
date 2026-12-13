import { hullWidth } from "../battle/WalkerBar";
import { DISPLAY } from "../styles";

interface HullBarProps {
  label: string;
  hull: number;
  max: number;
  /** Shows a repair: the extra hull glows on top of the bar. */
  after?: number;
  className?: string;
}

/** Your Walker's hull between battles (the battle's bar, minus the taps). */
export default function HullBar({
  label,
  hull,
  max,
  after,
  className = "",
}: HullBarProps) {
  const percent = (hull / max) * 100;
  const shown = after ?? hull;
  const fill =
    percent > 50
      ? "bg-gradient-to-r from-[#d97706] to-[#ffc145]"
      : percent > 25
        ? "bg-gradient-to-r from-[#c2410c] to-[#f97316]"
        : "bg-gradient-to-r from-[#7f1d1d] to-[#dc2626]";
  return (
    <div
      role="img"
      aria-label={`${label}: ${hull} of ${max} hull${after !== undefined ? `, ${after} after repair` : ""}`}
      className={`flex min-h-14 min-w-0 flex-col justify-center gap-1 rounded-xl border-2 border-[#7c4204] bg-[#1a232d] px-3 ${className}`}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span
          className={`${DISPLAY} truncate text-xs font-bold tracking-wide text-[#ffc145] uppercase`}
        >
          {label}
        </span>
        <span
          className={`${DISPLAY} text-base leading-none font-bold text-[#e6edf0]`}
        >
          {after !== undefined && after !== hull ? (
            <>
              {hull} <span className="text-[#4ade80]">→ {after}</span>
            </>
          ) : (
            shown
          )}
          <span className="text-xs opacity-60">/{max}</span>
        </span>
      </span>
      <span className="relative block h-3 overflow-hidden rounded-full bg-[#0b0f14] ring-1 ring-black/60">
        {after !== undefined && (
          <span
            className={`absolute inset-y-0 left-0 block animate-pulse rounded-full bg-[#4ade80] ${hullWidth((after / max) * 100)}`}
          />
        )}
        <span
          className={`relative block h-full rounded-full ${fill} ${hullWidth(percent)}`}
        />
      </span>
    </div>
  );
}
