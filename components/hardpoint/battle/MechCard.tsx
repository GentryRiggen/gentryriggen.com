import { UNITS, isArsenal } from "@/lib/hardpoint/battle/cards";
import type {
  CardFaction,
  Lane,
  Side,
  UnitId,
} from "@/lib/hardpoint/battle/types";
import { unitTag } from "@/lib/hardpoint/guide";
import { Cost, Stat, Tag } from "../faction/CardParts";
import CardFrame from "./CardFrame";
import { sentence } from "./cardName";
import LegsBadge from "./LegsBadge";
import MechArt from "./MechArt";
import { useSideFaction } from "./PaintContext";
import { ReachGlyph } from "./PatternGlyph";
import WakingBadge from "./WakingBadge";

export type CardSize = "hand" | "board" | "large";

interface MechCardProps {
  unit: UnitId;
  /** Current hull; defaults to full. */
  hull?: number;
  /** Its attack as it stands now (a Chain Gun's climbs); its card's own. */
  atk?: number;
  /** What it costs right now; its card's own. */
  cost?: number;
  lane?: Lane;
  /** Theirs: the art faces left and the pattern aims down the screen. */
  isEnemy?: boolean;
  /**
   * Whose card it is. Defaults to the side `isEnemy` names; null for a card
   * that belongs to no one yet (the deck builder).
   */
  owner?: Side | null;
  /** Yours, and the enemy hasn't seen it yet. */
  isCloaked?: boolean;
  /** Gone dark under Lights Out: they see an empty slot (0.30.0). */
  isDark?: boolean;
  /** On the board and seen by the enemy (a Stalker's tag says Found). */
  isFound?: boolean;
  /** hand: a phone's hand; board: a slot, with the short name; large: the deck builder. */
  size?: CardSize;
  /** The faction whose neon it wears (the card's own by default). */
  faction?: CardFaction;
  /** Deployed this turn: a clock where the cost was, the card dimmed. */
  isWaking?: boolean;
  /** Fired this turn: a tick where the cost was, the card dimmed and grey. */
  isSpent?: boolean;
  /** Your own card's service tier (0.77.0): its chevrons. */
  serviceTier?: number;
  /** The clock's test id. */
  wakingTestId?: string;
  className?: string;
}

const REACH: Record<CardSize, string> = {
  hand: "w-[17px]",
  board: "w-[19px] sm:w-[26px]",
  large: "w-[27px] sm:w-[30px]",
};

/**
 * A mech's card face: cost and name along the top, attack and its reach
 * bottom left (a hand card, being narrow, has its reach top right), hull
 * bottom right, all on the art. A mech with Legs built in
 * (the Strider) says so in a tag. One that never fires (0 attack, a
 * Bulwark) shows a shield and no attack.
 */
export default function MechCard({
  unit,
  hull,
  atk,
  cost,
  lane = 1,
  isEnemy = false,
  owner,
  isCloaked = false,
  isDark = false,
  isFound = false,
  size = "board",
  faction,
  isWaking = false,
  isSpent = false,
  wakingTestId,
  serviceTier = 0,
  className = "",
}: MechCardProps) {
  const def = UNITS[unit];
  const side = useSideFaction();
  const atkNow = atk ?? def.atk;
  const costNow = cost ?? def.cost;
  const look =
    faction ?? (def.faction === "neutral" && side ? side : def.faction);
  /** "Any lane", "Any revealed", "Hidden": what sets the card apart. */
  const tag = unitTag(unit, isFound);
  const reach = (
    <ReachGlyph
      atk={atkNow}
      pattern={def.pattern}
      lane={lane}
      isFlipped={isEnemy}
      className={`shrink-0 ${REACH[size]}`}
    />
  );
  return (
    <CardFrame
      faction={look}
      owner={owner === undefined ? (isEnemy ? "enemy" : "player") : owner}
      size={size}
      isArsenal={isArsenal(unit)}
      serviceTier={serviceTier}
      className={`${className} ${
        isSpent
          ? "brightness-50 saturate-[.35]"
          : isWaking
            ? "brightness-[.62]"
            : ""
      }`}
      name={size === "board" ? def.short : def.name}
      aside={reach}
      corner={
        isWaking || isSpent ? (
          <WakingBadge
            kind={isSpent ? "fired" : "next"}
            size={size}
            testId={isSpent ? undefined : wakingTestId}
          />
        ) : (
          <Cost
            cost={costNow}
            isLowered={costNow < def.cost}
            faction={look}
            size={size}
          />
        )
      }
      art={
        <MechArt
          unit={unit}
          isWide={size === "board"}
          className={`absolute inset-0 h-full w-full ${isEnemy ? "-scale-x-100" : ""}`}
        />
      }
      tags={
        (tag || def.legs || isCloaked) && (
          <>
            {tag && (
              <Tag size={size} testId="hp-reach-tag">
                {sentence(tag)}
              </Tag>
            )}
            {def.legs && <LegsBadge size={size} />}
            {isCloaked && (
              <Tag size={size}>{isDark ? "Unseen" : "Cloaked"}</Tag>
            )}
          </>
        )
      }
    >
      <span className="flex items-end justify-between gap-1">
        <span className="flex items-end gap-1 sm:gap-1.5">
          {atkNow > 0 && (
            <Stat
              kind="atk"
              value={atkNow}
              isRaised={atkNow > def.atk}
              faction={look}
              size={size}
            />
          )}
          {size !== "hand" && reach}
        </span>
        <Stat
          kind="hull"
          value={hull ?? def.hull}
          max={def.hull}
          faction={look}
          size={size}
        />
      </span>
    </CardFrame>
  );
}
