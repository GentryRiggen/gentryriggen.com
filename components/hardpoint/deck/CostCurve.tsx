import { CURVE_COSTS, manaCurve } from "@/lib/hardpoint/deck/rules";
import type { CardId } from "@/lib/hardpoint/battle/types";
import { NEON_FILL } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

/** Bar heights for the mana curve, by count (8 or more fills it). */
const BAR = [
  "h-0",
  "h-[3px]",
  "h-[6px]",
  "h-[9px]",
  "h-[12px]",
  "h-[15px]",
  "h-[18px]",
  "h-[21px]",
  "h-[24px]",
] as const;

interface CostCurveProps {
  cards: readonly CardId[];
  testId?: string;
}

/**
 * How many cards cost 0, 1, 2, 3, 4 and 5+: tiny bars in the faction's
 * light (`--hp-neon`). The deck builder's, and "See deck"'s (0.84.0).
 */
export default function CostCurve({
  cards,
  testId = "hp-deck-curve",
}: CostCurveProps) {
  const curve = manaCurve(cards);
  return (
    <div
      data-testid={testId}
      role="img"
      aria-label={`Costs: ${curve.map((n, i) => `${n} at ${CURVE_COSTS[i]}`).join(", ")}`}
      className="flex items-end gap-1.5"
    >
      {curve.map((count, i) => (
        <span key={i} className="flex w-4 flex-col items-center gap-0.5">
          <span className="flex h-[24px] w-full items-end border-b border-white/25">
            <span
              className={`block w-full ${NEON_FILL} ${BAR[Math.min(count, BAR.length - 1)]}`}
            />
          </span>
          <span
            className={`${DISPLAY} text-[13px] leading-none font-semibold text-[#a9b4c2]`}
          >
            {CURVE_COSTS[i]}
            {i === CURVE_COSTS.length - 1 ? "+" : ""}
          </span>
        </span>
      ))}
    </div>
  );
}
