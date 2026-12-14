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
  className?: string;
}

/** Any card in a hand or a deck: a mech's face or an order's. */
export default function CardFace({
  unit,
  size = "hand",
  isEnemy = false,
  owner,
  className = "",
}: CardFaceProps) {
  if (isOrder(unit)) {
    return (
      <OrderCard
        order={unit}
        size={size}
        isEnemy={isEnemy}
        owner={owner}
        className={className}
      />
    );
  }
  return (
    <MechCard
      unit={unit}
      size={size}
      isEnemy={isEnemy}
      owner={owner}
      className={className}
    />
  );
}
