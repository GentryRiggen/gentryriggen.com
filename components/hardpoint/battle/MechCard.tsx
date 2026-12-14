import { UNITS, isArsenal } from "@/lib/hardpoint/battle/cards";
import type {
  CardFaction,
  Lane,
  Side,
  UnitId,
} from "@/lib/hardpoint/battle/types";
import { unitTag } from "@/lib/hardpoint/guide";
import { CostGem, StatPlate } from "../faction/CardParts";
import { DISPLAY } from "../styles";
import CardFrame, { ArtWindow, Nameplate } from "./CardFrame";
import LegsBadge from "./LegsBadge";
import MechArt from "./MechArt";
import { ReachGlyph } from "./PatternGlyph";
import WakingBadge from "./WakingBadge";

export type CardSize = "hand" | "board" | "large";

interface MechCardProps {
  unit: UnitId;
  /** Current hull; defaults to full. */
  hull?: number;
  lane?: Lane;
  /** Theirs: the art faces left and the pattern aims down the screen. */
  isEnemy?: boolean;
  /**
   * Whose card the outer ring says it is. Defaults to the side `isEnemy`
   * names; null for a card that belongs to no one yet (the deck builder).
   */
  owner?: Side | null;
  /** Yours, and the enemy hasn't seen it yet. */
  isCloaked?: boolean;
  /** On the board and seen by the enemy (a Stalker's tag says FOUND). */
  isFound?: boolean;
  /** hand: small type, name under the art; board: short name on top; large: the deck builder. */
  size?: CardSize;
  /** The faction whose frame it wears (the card's own by default). */
  faction?: CardFaction;
  /** Deployed this turn: a clock where the cost was, the art dimmed. */
  isWaking?: boolean;
  /** The clock's test id. */
  wakingTestId?: string;
  className?: string;
}

/**
 * A mech's card face in its faction's frame: cost, name and pattern on the
 * header band, the art in its window, attack and hull on plates. A mech
 * with Legs built in (the Strider) wears a LEGS badge. One that never fires
 * (0 attack, a Bulwark) shows a shield for its reach and no attack plate.
 */
export default function MechCard({
  unit,
  hull,
  lane = 1,
  isEnemy = false,
  owner,
  isCloaked = false,
  isFound = false,
  size = "board",
  faction,
  isWaking = false,
  wakingTestId,
  className = "",
}: MechCardProps) {
  const def = UNITS[unit];
  const look = faction ?? def.faction;
  const current = hull ?? def.hull;
  const isHand = size === "hand";
  const isLarge = size === "large";
  /** One of the Arsenal's unique cards: foil and a mark (0.22.0). */
  const isUnique = isArsenal(unit);
  const isBoard = size === "board";
  /** "ANY LANE", "ANY REVEALED", "HIDDEN": what sets the card apart. */
  const tag = unitTag(unit, isFound);
  /** Badges over the top of the art, in one row: reach, LEGS, CLOAKED. */
  const hasTop = Boolean(tag || def.legs || isCloaked);
  return (
    <CardFrame
      faction={look}
      owner={owner === undefined ? (isEnemy ? "enemy" : "player") : owner}
      size={size}
      isArsenal={isUnique}
      className={className}
      header={
        <>
          {isWaking ? (
            <WakingBadge size={size} testId={wakingTestId} />
          ) : (
            <CostGem cost={def.cost} faction={look} size={size} />
          )}
          {isBoard && (
            <span
              className={`${DISPLAY} min-w-0 flex-1 truncate text-center text-[11px] leading-tight font-bold tracking-tight sm:text-sm`}
            >
              {def.short}
            </span>
          )}
          <ReachGlyph
            atk={def.atk}
            pattern={def.pattern}
            lane={lane}
            isFlipped={isEnemy}
            className={`shrink-0 ${isHand ? "w-[18px]" : isLarge ? "w-7" : "w-5 sm:w-6"}`}
          />
        </>
      }
      footer={
        isBoard ? null : (
          <Nameplate faction={look} name={def.name} size={size} />
        )
      }
    >
      <ArtWindow faction={look} size={size} isArsenal={isUnique}>
        {hasTop && (
          <span className="pointer-events-none absolute inset-x-0.5 top-0.5 z-10 flex flex-wrap items-center justify-center gap-px">
            {tag && (
              <span
                data-testid="hp-reach-tag"
                className={`${DISPLAY} rounded-[3px] bg-[#ea580c] px-1 leading-tight font-bold tracking-wide whitespace-nowrap text-white shadow-[0_1px_2px_rgba(0,0,0,.5)] ${
                  isLarge
                    ? "text-[10px] sm:text-xs"
                    : isHand
                      ? "text-[7px]"
                      : "text-[8px] sm:text-[10px]"
                }`}
              >
                {tag}
              </span>
            )}
            {def.legs && (
              <LegsBadge
                className={
                  isLarge
                    ? "text-[11px] sm:text-xs"
                    : isHand
                      ? "text-[7px]"
                      : "text-[8px] sm:text-[10px]"
                }
              />
            )}
            {isCloaked && (
              <span
                className={`${DISPLAY} rounded-[3px] bg-[#0b141a]/90 px-1 text-[8px] leading-tight font-bold tracking-wide text-[#7dd3fc] ring-1 ring-[#7dd3fc]/50 sm:text-[10px]`}
              >
                CLOAKED
              </span>
            )}
          </span>
        )}
        <MechArt
          unit={unit}
          className={`relative mx-auto h-full ${
            isHand
              ? `w-[88%] pb-3 ${hasTop ? "pt-2" : ""}`
              : isLarge
                ? `w-[76%] pb-7 sm:pb-8 ${hasTop ? "pt-5" : "pt-2"}`
                : `w-[86%] pb-3 sm:pb-6 hp-big:pb-1 ${hasTop ? "pt-2.5" : ""}`
          } ${isEnemy ? "-scale-x-100" : ""} ${isWaking ? "opacity-60" : ""}`}
        />
        <span
          className={`absolute z-10 flex items-end justify-between gap-0.5 ${
            isHand ? "inset-x-0.5 bottom-0.5" : "inset-x-1 bottom-1"
          }`}
        >
          {def.atk > 0 ? (
            <StatPlate kind="atk" value={def.atk} faction={look} size={size} />
          ) : (
            <span />
          )}
          <StatPlate
            kind="hull"
            value={current}
            max={def.hull}
            faction={look}
            size={size}
          />
        </span>
      </ArtWindow>
    </CardFrame>
  );
}
