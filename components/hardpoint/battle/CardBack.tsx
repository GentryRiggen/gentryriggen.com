import { DISPLAY } from "../styles";
import LegsBadge from "./LegsBadge";
import UpgradePips from "./UpgradePips";

interface CardBackProps {
  cost: number;
  guns?: number;
  plating?: number;
  legs?: number;
  className?: string;
}

/**
 * A cloaked enemy mech: hazard stripes, a question mark and its cost. Its
 * upgrade badges show, Legs too (what it is doesn't).
 */
export default function CardBack({
  cost,
  guns = 0,
  plating = 0,
  legs = 0,
  className = "",
}: CardBackProps) {
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-[#b91c1c] bg-[repeating-linear-gradient(45deg,#2a3440_0_9px,#1f2731_9px_18px)] ${className}`}
    >
      <span
        className={`${DISPLAY} text-3xl leading-none font-bold text-[#7dd3fc]/80`}
      >
        ?
      </span>
      <span
        className={`${DISPLAY} mt-1 rounded-md bg-[#1a2028] px-1.5 text-sm font-bold text-[#ffc145]`}
      >
        ⚡{cost}
      </span>
      {guns + plating + legs > 0 && (
        <span className="absolute inset-x-1.5 bottom-1 flex items-end justify-between text-xl">
          <UpgradePips steps={guns} track="guns" />
          {legs > 0 && <LegsBadge className="text-[8px] sm:text-[10px]" />}
          <UpgradePips steps={plating} track="plating" />
        </span>
      )}
    </div>
  );
}
