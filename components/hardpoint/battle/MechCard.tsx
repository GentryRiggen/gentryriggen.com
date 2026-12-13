import { UNITS } from "@/lib/hardpoint/battle/cards";
import type { Lane, UnitId } from "@/lib/hardpoint/battle/types";
import { DISPLAY } from "../styles";
import MechArt from "./MechArt";
import PatternGlyph from "./PatternGlyph";

interface MechCardProps {
  unit: UnitId;
  /** Current hull; defaults to full. */
  hull?: number;
  lane?: Lane;
  isEnemy?: boolean;
  /** Yours, and the enemy hasn't seen it yet. */
  isCloaked?: boolean;
  /** Smaller type, for the hand. */
  isCompact?: boolean;
  className?: string;
}

/** A steel card face: cost, name, pattern glyph, art, attack and hull. */
export default function MechCard({
  unit,
  hull,
  lane = 1,
  isEnemy = false,
  isCloaked = false,
  isCompact = false,
  className = "",
}: MechCardProps) {
  const def = UNITS[unit];
  const current = hull ?? def.hull;
  const isDamaged = current < def.hull;
  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#f2f6f8] to-[#c9d4da] text-[#1a2028] ${
        isEnemy ? "border-[#b91c1c]" : "border-[#d97706]"
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-1 p-1">
        <span
          className={`${DISPLAY} shrink-0 rounded-md bg-[#1a2028] px-1 leading-tight font-bold text-[#ffc145] ${
            isCompact ? "text-[11px]" : "text-xs"
          }`}
        >
          ⚡{def.cost}
        </span>
        {!isCompact && (
          <span
            className={`${DISPLAY} min-w-0 truncate text-center text-[11px] leading-tight font-bold sm:text-sm`}
          >
            {def.name}
          </span>
        )}
        <PatternGlyph
          pattern={def.pattern}
          lane={lane}
          isFlipped={isEnemy}
          className={`shrink-0 ${isCompact ? "w-5" : "w-6"}`}
        />
      </div>
      <MechArt
        unit={unit}
        className={`mx-auto min-h-0 flex-1 ${
          isCompact ? "w-[82%]" : "w-[66%] pb-1"
        } ${isEnemy ? "-scale-x-100" : ""}`}
      />
      {isCompact && (
        <p
          className={`${DISPLAY} truncate px-1 text-center text-[10px] leading-tight font-bold`}
        >
          {def.name}
        </p>
      )}
      <div
        className={`${DISPLAY} flex items-end justify-between gap-1 leading-none font-bold ${
          isCompact
            ? "px-1 pb-0.5 text-sm"
            : "absolute inset-x-1.5 bottom-1 text-lg sm:text-xl"
        }`}
      >
        <span className="text-[#b45309]">{def.atk}</span>
        {isCloaked && (
          <span className="mb-0.5 truncate rounded bg-[#1a2028]/85 px-1 text-[8px] leading-tight tracking-wide text-[#7dd3fc] sm:text-[10px]">
            CLOAKED
          </span>
        )}
        <span className={isDamaged ? "text-[#dc2626]" : "text-[#1a2028]"}>
          {current}
          <span className="text-[0.6em] opacity-60">/{def.hull}</span>
        </span>
      </div>
    </div>
  );
}
