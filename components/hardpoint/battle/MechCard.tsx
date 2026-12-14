import { UNITS } from "@/lib/hardpoint/battle/cards";
import type { CardFaction, Lane, UnitId } from "@/lib/hardpoint/battle/types";
import { unitTag } from "@/lib/hardpoint/guide";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";
import LegsBadge from "./LegsBadge";
import MechArt from "./MechArt";
import PatternGlyph from "./PatternGlyph";

export type CardSize = "hand" | "board" | "large";

interface MechCardProps {
  unit: UnitId;
  /** Current hull; defaults to full. */
  hull?: number;
  lane?: Lane;
  isEnemy?: boolean;
  /** Yours, and the enemy hasn't seen it yet. */
  isCloaked?: boolean;
  /** On the board and seen by the enemy (a Stalker's tag says FOUND). */
  isFound?: boolean;
  /** hand: small type, name under the art; board: short name on top; large: the deck builder. */
  size?: CardSize;
  /**
   * The faction whose colours tint the frame's header stripe (the card's
   * own pool by default). A placeholder hook: the art pass redraws frames.
   */
  faction?: CardFaction;
  className?: string;
}

/**
 * A steel card face: cost, name, pattern glyph, art, attack and hull. A
 * mech with Legs built in (the Strider) wears a LEGS badge.
 */
export default function MechCard({
  unit,
  hull,
  lane = 1,
  isEnemy = false,
  isCloaked = false,
  isFound = false,
  size = "board",
  faction,
  className = "",
}: MechCardProps) {
  const def = UNITS[unit];
  const stripe = factionStyle(faction ?? def.faction).stripe;
  const legs = def.legs;
  const current = hull ?? def.hull;
  const isDamaged = current < def.hull;
  const isHand = size === "hand";
  const isLarge = size === "large";
  /** "ANY LANE", "ANY REVEALED", "HIDDEN": what sets the card apart. */
  const tag = unitTag(unit, isFound);
  const isBoard = size === "board";
  /**
   * On the board LEGS sits up top, under the name, so CLOAKED has the feet
   * to itself; in the hand there is no CLOAKED, so it stays between the
   * stats.
   */
  const isLegsUp = legs && isBoard;
  const isLegsLow = legs && isHand;
  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#f2f6f8] to-[#c9d4da] text-[#1a2028] ${
        isEnemy ? "border-[#b91c1c]" : "border-[#d97706]"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        data-testid="hp-card-stripe"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] ${stripe}`}
      />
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
        {isBoard && (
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
      {isLegsUp && (
        <span className="mx-auto -mt-0.5 flex shrink-0">
          <LegsBadge className="text-[8px] sm:text-[10px]" />
        </span>
      )}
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
      {isLarge && legs && (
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
        <span className="text-[#b45309]">{def.atk}</span>
        {(isCloaked || isLegsLow) && (
          <span className="mb-0.5 flex min-w-0 flex-col items-center gap-px">
            {isLegsLow && <LegsBadge className="text-[8px]" />}
            {isCloaked && (
              <span className="truncate rounded bg-[#1a2028]/85 px-1 text-[8px] leading-tight tracking-wide text-[#7dd3fc] sm:text-[10px]">
                CLOAKED
              </span>
            )}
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
