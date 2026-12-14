import { RULES } from "@/lib/hardpoint/battle/cards";
import { DISPLAY } from "../styles";

interface PowerPipsProps {
  power: number;
  maxPower: number;
  testId?: string;
  /** A tablet's (0.21.1): bigger bolts and number. */
  isBig?: boolean;
}

/** Power left this turn: lit bolts, spent bolts, locked slots. */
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
      className={`flex shrink-0 flex-col items-center justify-center rounded-xl border border-[#7c4204]/60 bg-[#1a232d]/70 ${
        isBig ? "gap-1.5 px-3.5" : "gap-1 px-2"
      }`}
    >
      <span
        className={`${DISPLAY} leading-none font-bold text-[#ffc145] ${isBig ? "text-lg" : "text-sm"}`}
      >
        ⚡{power}/{maxPower}
      </span>
      <span
        aria-hidden="true"
        className={`grid grid-cols-3 ${isBig ? "gap-1" : "gap-0.5"}`}
      >
        {pips.map((pip, i) => (
          <span
            key={i}
            className={`rounded-sm ${isBig ? "size-4" : "size-3"} ${
              pip === "lit"
                ? "bg-[#ffc145] shadow-[0_0_6px_#f59e0b]"
                : pip === "spent"
                  ? "border border-[#d97706]/70"
                  : "bg-[#0b0f14]"
            }`}
          />
        ))}
      </span>
    </div>
  );
}
