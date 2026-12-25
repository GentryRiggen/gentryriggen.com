import { RULES } from "@/lib/hardpoint/battle/cards";
import { NEON_FILL, NEON_TEXT } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface PowerPipsProps {
  power: number;
  maxPower: number;
  testId?: string;
  /** A tablet's (0.21.1): longer segments and a bigger number. */
  isBig?: boolean;
}

/**
 * Power left this turn, the number you check before every play (bigger
 * since 0.58.2), and a row of thin segments, lit in your neon, then the
 * spent ones, then those you haven't reached yet (barely there). Power past
 * your own (Nitro) is white pips on the end (0.95.0); the row never
 * gets wider, so more pips, or a narrow phone, make narrower ones.
 */
export default function PowerPips({
  power,
  maxPower,
  testId = "hp-power",
  isBig = false,
}: PowerPipsProps) {
  const extra = Math.max(0, power - maxPower);
  const pips = Array.from(
    { length: Math.max(RULES.maxPower, power) },
    (_, i) =>
      i < Math.min(power, maxPower)
        ? "lit"
        : i < power
          ? "extra"
          : i < maxPower
            ? "spent"
            : "locked"
  );
  return (
    <div
      data-testid={testId}
      aria-label={
        extra > 0
          ? `Power ${power}, ${extra} more than your ${maxPower}`
          : `Power ${power} of ${maxPower}`
      }
      className={`flex min-w-0 items-center ${isBig ? "gap-3" : "gap-2"}`}
    >
      <span
        className={`${DISPLAY} shrink-0 leading-none font-bold tabular-nums ${NEON_TEXT} ${isBig ? "text-[34px]" : "text-[26px]"}`}
      >
        {power}
        <span className="text-[0.6em] font-semibold text-[#a9b4c2]">
          /{maxPower}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`flex min-w-0 shrink ${isBig ? "w-[222px] gap-1.5" : "w-[93px] gap-[3px]"}`}
      >
        {pips.map((pip, i) => (
          <span
            key={i}
            data-pip={pip}
            className={`block min-w-0 flex-1 ${isBig ? "h-2" : "h-1.5"} ${
              pip === "lit"
                ? `${NEON_FILL} shadow-[0_0_8px_var(--hp-neon,#f2c14e)]`
                : pip === "extra"
                  ? "bg-white"
                  : pip === "spent"
                    ? "bg-white/25"
                    : "bg-[#14181e]"
            }`}
          />
        ))}
      </span>
    </div>
  );
}
