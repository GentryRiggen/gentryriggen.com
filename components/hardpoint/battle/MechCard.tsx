import { UNITS, statsOf } from "@/lib/hardpoint/battle/cards";
import type { Lane, UnitId } from "@/lib/hardpoint/battle/types";
import { unitTag } from "@/lib/hardpoint/guide";
import { DISPLAY } from "../styles";
import LegsBadge from "./LegsBadge";
import MechArt from "./MechArt";
import PatternGlyph from "./PatternGlyph";
import UpgradePips from "./UpgradePips";

export type CardSize = "hand" | "board" | "large";

interface MechCardProps {
  unit: UnitId;
  guns?: number;
  plating?: number;
  /** Has Legs: a LEGS badge between the stats. */
  legs?: number;
  /** Current hull; defaults to full. */
  hull?: number;
  lane?: Lane;
  isEnemy?: boolean;
  /** Yours, and the enemy hasn't seen it yet. */
  isCloaked?: boolean;
  /** On the board and seen by the enemy (a Stalker's tag says FOUND). */
  isFound?: boolean;
  /** hand: small type, name under the art; board: short name on top; large: rewards and the deck. */
  size?: CardSize;
  className?: string;
}

/** Upgraded numbers get a highlight so the change reads at a glance. */
const BOOSTED = "rounded bg-[#fde68a] px-0.5";

/** A steel card face: cost, name, pattern glyph, art, attack and hull. */
export default function MechCard({
  unit,
  guns = 0,
  plating = 0,
  legs = 0,
  hull,
  lane = 1,
  isEnemy = false,
  isCloaked = false,
  isFound = false,
  size = "board",
  className = "",
}: MechCardProps) {
  const def = UNITS[unit];
  const stats = statsOf({ unit, guns, plating });
  const current = hull ?? stats.hull;
  const isDamaged = current < stats.hull;
  const isHand = size === "hand";
  const isLarge = size === "large";
  /** "ANY LANE", "ANY REVEALED", "HIDDEN": what sets the card apart. */
  const tag = unitTag(unit, isFound);
  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#f2f6f8] to-[#c9d4da] text-[#1a2028] ${
        isEnemy ? "border-[#b91c1c]" : "border-[#d97706]"
      } ${className}`}
    >
      <div
        className={`flex items-start justify-between gap-1 ${isLarge ? "p-2" : "p-1"}`}
      >
        <span
          className={`${DISPLAY} shrink-0 rounded-md bg-[#1a2028] px-1 leading-tight font-bold text-[#ffc145] ${
            isHand ? "text-[11px]" : isLarge ? "text-sm" : "text-xs"
          }`}
        >
          ⚡{def.cost}
        </span>
        {size === "board" && (
          <span
            className={`${DISPLAY} min-w-0 truncate text-center text-[11px] leading-tight font-bold sm:text-sm`}
          >
            {def.short}
          </span>
        )}
        <PatternGlyph
          pattern={def.pattern}
          lane={lane}
          isFlipped={isEnemy}
          className={`shrink-0 ${isHand ? "w-5" : isLarge ? "w-7" : "w-6"}`}
        />
      </div>
      {tag && (
        <span
          data-testid="hp-reach-tag"
          className={`${DISPLAY} shrink-0 rounded bg-[#ea580c] px-1 leading-tight font-bold tracking-wide whitespace-nowrap text-white ${
            isLarge
              ? "absolute top-14 left-1/2 z-10 -translate-x-1/2 text-[10px] sm:top-16 sm:text-xs"
              : isHand
                ? "mx-auto -mt-0.5 text-[7px]"
                : "mx-auto -mt-0.5 text-[8px] sm:text-[10px]"
          }`}
        >
          {tag}
        </span>
      )}
      <MechArt
        unit={unit}
        className={`mx-auto min-h-0 flex-1 ${
          isHand ? "w-[82%]" : isLarge ? "w-[66%] pt-4 pb-6" : "w-[66%] pb-1"
        } ${isEnemy ? "-scale-x-100" : ""}`}
      />
      {isHand && (
        <p
          className={`${DISPLAY} truncate px-1 text-center text-[10px] leading-tight font-bold`}
        >
          {def.name}
        </p>
      )}
      {isLarge && legs > 0 && (
        <span className="absolute inset-x-0 bottom-9 z-10 flex justify-center sm:bottom-10">
          <LegsBadge className="text-[11px] sm:text-xs" />
        </span>
      )}
      {isLarge && (
        <p
          className={`${DISPLAY} absolute inset-x-1 top-8 truncate text-center text-sm leading-tight font-bold sm:top-9 sm:text-base`}
        >
          {def.name}
        </p>
      )}
      <div
        className={`${DISPLAY} flex items-end justify-between gap-1 leading-none font-bold ${
          isHand
            ? "px-1 pb-0.5 text-sm"
            : isLarge
              ? "absolute inset-x-2 bottom-1.5 text-2xl"
              : "absolute inset-x-1.5 bottom-1 text-lg sm:text-xl"
        }`}
      >
        <span className="flex flex-col items-start">
          <UpgradePips steps={guns} track="guns" />
          <span className={`text-[#b45309] ${guns > 0 ? BOOSTED : ""}`}>
            {stats.atk}
          </span>
        </span>
        {(isCloaked || (legs > 0 && !isLarge)) && (
          <span className="mb-0.5 flex min-w-0 flex-col items-center gap-px">
            {legs > 0 && !isLarge && (
              <LegsBadge
                className={isHand ? "text-[8px]" : "text-[8px] sm:text-[10px]"}
              />
            )}
            {isCloaked && (
              <span className="truncate rounded bg-[#1a2028]/85 px-1 text-[8px] leading-tight tracking-wide text-[#7dd3fc] sm:text-[10px]">
                CLOAKED
              </span>
            )}
          </span>
        )}
        <span className="flex flex-col items-end">
          <UpgradePips steps={plating} track="plating" />
          <span
            className={`${isDamaged ? "text-[#dc2626]" : "text-[#1a2028]"} ${
              plating > 0 ? "rounded bg-[#bae6fd] px-0.5" : ""
            }`}
          >
            {current}
            <span className="text-[0.6em] opacity-60">/{stats.hull}</span>
          </span>
        </span>
      </div>
    </div>
  );
}
