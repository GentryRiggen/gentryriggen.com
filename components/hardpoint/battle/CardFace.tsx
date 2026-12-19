import { isOrder } from "@/lib/hardpoint/battle/cards";
import type { CardId, Side } from "@/lib/hardpoint/battle/types";
import MechCard, { type CardSize } from "./MechCard";
import OrderCard from "./OrderCard";

interface CardFaceProps {
  unit: CardId;
  size?: CardSize;
  isEnemy?: boolean;
  /** Whose card the outer ring says it is (null: no ring). */
  owner?: Side | null;
  /** What it costs right now, when that can change (a Scavenger). */
  cost?: number;
  /** Your own card's service tier (0.77.0): its chevrons. */
  serviceTier?: number;
  className?: string;
}

/** Any card in a hand or a deck: a mech's face or an order's. */
export default function CardFace({
  unit,
  size = "hand",
  isEnemy = false,
  owner,
  cost,
  serviceTier = 0,
  className = "",
}: CardFaceProps) {
  if (isOrder(unit)) {
    return (
      <OrderCard
        order={unit}
        size={size}
        isEnemy={isEnemy}
        owner={owner}
        serviceTier={serviceTier}
        className={className}
      />
    );
  }
  return (
    <MechCard
      unit={unit}
      cost={cost}
      size={size}
      isEnemy={isEnemy}
      owner={owner}
      serviceTier={serviceTier}
      className={className}
    />
  );
}
