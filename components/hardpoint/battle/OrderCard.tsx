import { ORDERS } from "@/lib/hardpoint/battle/cards";
import type { CardFaction, OrderId, Side } from "@/lib/hardpoint/battle/types";
import { CostGem } from "../faction/CardParts";
import { DISPLAY } from "../styles";
import CardFrame, { ArtWindow, Nameplate } from "./CardFrame";
import type { CardSize } from "./MechCard";
import OrderArt from "./OrderArt";

interface OrderCardProps {
  order: OrderId;
  /** Played by the enemy. */
  isEnemy?: boolean;
  /** Whose card the outer ring says it is (null: no ring). */
  owner?: Side | null;
  size?: CardSize;
  /** The faction whose frame it wears (the card's own by default). */
  faction?: CardFaction;
  className?: string;
}

/** ORDER, in sky blue: an order never reads as a mech. */
const TAG = `${DISPLAY} rounded-[3px] bg-[#7dd3fc] font-bold tracking-wider text-[#0b0f14]`;

/**
 * An order's card face in its faction's frame: an ORDER tag where a mech
 * has its pattern, the icon in the window and no attack or hull.
 */
export default function OrderCard({
  order,
  isEnemy = false,
  owner,
  size = "hand",
  faction,
  className = "",
}: OrderCardProps) {
  const def = ORDERS[order];
  const look = faction ?? def.faction;
  const isHand = size === "hand";
  const isLarge = size === "large";
  return (
    <CardFrame
      faction={look}
      owner={owner === undefined ? (isEnemy ? "enemy" : "player") : owner}
      size={size}
      className={className}
      testId={`hp-order-card-${order}`}
      header={
        <>
          <CostGem cost={def.cost} faction={look} size={size} />
          {!isHand && (
            <span
              className={`${DISPLAY} min-w-0 flex-1 truncate text-center leading-tight font-bold tracking-tight ${
                isLarge ? "text-sm sm:text-base" : "text-[11px]"
              }`}
            >
              {def.name}
            </span>
          )}
          <span
            data-testid="hp-order-tag"
            className={`${TAG} shrink-0 px-1 leading-tight ${
              isHand
                ? "text-[7px]"
                : isLarge
                  ? "text-[10px] sm:text-[11px]"
                  : "text-[9px]"
            }`}
          >
            ORDER
          </span>
        </>
      }
      footer={
        isHand ? (
          <Nameplate faction={look} name={def.name} />
        ) : (
          <p
            className={`relative z-[1] shrink-0 border-t border-black/40 px-1.5 py-1 text-center leading-tight text-[#e6edf0]/85 ${
              isLarge ? "text-xs sm:text-sm" : "text-[11px]"
            }`}
          >
            {def.blurb}
          </p>
        )
      }
    >
      <ArtWindow faction={look} size={size}>
        <OrderArt
          order={order}
          className={`relative mx-auto h-full ${isHand ? "w-[84%]" : "w-[68%] py-1"}`}
        />
      </ArtWindow>
    </CardFrame>
  );
}
