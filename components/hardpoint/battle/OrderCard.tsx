import { ORDERS, isArsenal } from "@/lib/hardpoint/battle/cards";
import type { CardFaction, OrderId, Side } from "@/lib/hardpoint/battle/types";
import { Cost, Tag } from "../faction/CardParts";
import CardFrame from "./CardFrame";
import type { CardSize } from "./MechCard";
import OrderArt from "./OrderArt";
import { useSideFaction } from "./PaintContext";

interface OrderCardProps {
  order: OrderId;
  /** Played by the enemy. */
  isEnemy?: boolean;
  /** Whose card it is (null: no one's yet). */
  owner?: Side | null;
  size?: CardSize;
  /** The faction whose neon it wears (the card's own by default). */
  faction?: CardFaction;
  /** Your own card's service tier (0.80.0): its chevrons. */
  serviceTier?: number;
  className?: string;
}

/**
 * An order's card face: an Order tag and what it does where a mech has its
 * numbers, so one never reads as the other.
 */
export default function OrderCard({
  order,
  isEnemy = false,
  owner,
  size = "hand",
  faction,
  serviceTier = 0,
  className = "",
}: OrderCardProps) {
  const def = ORDERS[order];
  const side = useSideFaction();
  const look =
    faction ?? (def.faction === "neutral" && side ? side : def.faction);
  return (
    <CardFrame
      faction={look}
      owner={owner === undefined ? (isEnemy ? "enemy" : "player") : owner}
      size={size}
      isArsenal={isArsenal(order)}
      serviceTier={serviceTier}
      className={className}
      testId={`hp-order-card-${order}`}
      name={def.name}
      corner={<Cost cost={def.cost} faction={look} size={size} />}
      art={
        <OrderArt order={order} className="absolute inset-0 h-full w-full" />
      }
    >
      <span className="flex flex-col items-start gap-1">
        <Tag size={size} testId="hp-order-tag" tone="bg-[#eef2f7] text-black">
          Order
        </Tag>
        {size !== "hand" && (
          <span
            className={`leading-tight text-[#eef2f7] ${size === "large" ? "text-xs sm:text-[13px]" : "text-[11px]"}`}
          >
            {def.blurb}
          </span>
        )}
      </span>
    </CardFrame>
  );
}
