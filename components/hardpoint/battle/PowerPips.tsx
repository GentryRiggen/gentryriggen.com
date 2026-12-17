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
 * spent ones, then those you haven't reached yet (barely there).
 */
export default function PowerPips({
  power,
  maxPower,
  testId = "hp-power",
  isBig = false,
}: PowerPipsProps) {
  const pips = Array.from({ length: RULES.maxPower }, (_, i) =>
    i < power ? "lit" : i < maxPower ? "spent" : "locked"
  );
  return (
    <div
      data-testid={testId}
      aria-label={`Power ${power} of ${maxPower}`}
      className={`flex shrink-0 items-center ${isBig ? "gap-3" : "gap-2"}`}
    >
      <span
        className={`${DISPLAY} leading-none font-bold tabular-nums ${NEON_TEXT} ${isBig ? "text-[34px]" : "text-[26px]"}`}
      >
        {power}
        <span className="text-[0.6em] font-semibold text-[#98a2b0]">
          /{maxPower}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`flex ${isBig ? "gap-1.5" : "gap-[3px]"}`}
      >
        {pips.map((pip, i) => (
          <span
            key={i}
            className={`block ${isBig ? "h-2 w-8" : "h-1.5 w-[13px]"} ${
              pip === "lit"
                ? `${NEON_FILL} shadow-[0_0_8px_var(--hp-neon,#e4ff1a)]`
                : pip === "spent"
                  ? "bg-[#3a414c]"
                  : "bg-[#14181e]"
            }`}
          />
        ))}
      </span>
    </div>
  );
}
