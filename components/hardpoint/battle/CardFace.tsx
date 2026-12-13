import { isOrder } from "@/lib/hardpoint/battle/cards";
import type { CardSpec } from "@/lib/hardpoint/battle/types";
import MechCard, { type CardSize } from "./MechCard";
import OrderCard from "./OrderCard";

interface CardFaceProps extends CardSpec {
  size?: CardSize;
  isEnemy?: boolean;
  className?: string;
}

/** Any card in a hand, a deck or an offer: a mech's face or an order's. */
export default function CardFace({
  unit,
  guns,
  plating,
  legs,
  size = "hand",
  isEnemy = false,
  className = "",
}: CardFaceProps) {
  if (isOrder(unit)) {
    return (
      <OrderCard
        order={unit}
        size={size}
        isEnemy={isEnemy}
        className={className}
      />
    );
  }
  return (
    <MechCard
      unit={unit}
      guns={guns}
      plating={plating}
      legs={legs}
      size={size}
      isEnemy={isEnemy}
      className={className}
    />
  );
}
