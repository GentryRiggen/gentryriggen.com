import { RULES } from "@/lib/hardpoint/battle/cards";
import { DISPLAY } from "../styles";

interface PowerPipsProps {
  power: number;
  maxPower: number;
  testId?: string;
}

/** Power left this turn: lit bolts, spent bolts, locked slots. */
export default function PowerPips({
  power,
  maxPower,
  testId = "hp-power",
}: PowerPipsProps) {
  const pips = Array.from({ length: RULES.maxPower }, (_, i) =>
    i < power ? "lit" : i < maxPower ? "spent" : "locked"
  );
  return (
    <div
      data-testid={testId}
      aria-label={`Power ${power} of ${maxPower}`}
      className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-[#7c4204]/60 bg-[#1a232d]/70 px-2"
    >
      <span
        className={`${DISPLAY} text-sm leading-none font-bold text-[#ffc145]`}
      >
        ⚡{power}/{maxPower}
      </span>
      <span aria-hidden="true" className="grid grid-cols-3 gap-0.5">
        {pips.map((pip, i) => (
          <span
            key={i}
            className={`size-3 rounded-sm ${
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
