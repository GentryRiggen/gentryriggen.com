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
      className={`flex shrink-0 flex-col items-center justify-center rounded-[4px] border border-[#5c4d00]/60 bg-[#08090c]/70 ${
        isBig ? "gap-1.5 px-3.5" : "gap-1 px-2"
      }`}
    >
      <span
        className={`${DISPLAY} leading-none font-bold text-[#ffd400] ${isBig ? "text-lg" : "text-sm"}`}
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
                ? "bg-[#ffd400] shadow-[0_0_6px_#ffd400]"
                : pip === "spent"
                  ? "border border-[#ffd400]/70"
                  : "bg-[#000000]"
            }`}
          />
        ))}
      </span>
    </div>
  );
}
