import { ORDERS } from "@/lib/hardpoint/battle/cards";
import type { CardFaction, OrderId } from "@/lib/hardpoint/battle/types";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";
import type { CardSize } from "./MechCard";
import OrderArt from "./OrderArt";

interface OrderCardProps {
  order: OrderId;
  /** Played by the enemy: a red frame. */
  isEnemy?: boolean;
  size?: CardSize;
  /** The whole rule under a smaller icon (a played order, for reading). */
  showRule?: boolean;
  /**
   * The faction whose colours tint the frame's header stripe (the card's
   * own pool by default). A placeholder hook: the art pass redraws frames.
   */
  faction?: CardFaction;
  className?: string;
}

const TAG = `${DISPLAY} bg-[#7dd3fc] font-bold tracking-wide text-[#0b0f14]`;

/**
 * An order's card face. Dark where a mech card is light, with an ORDER tag
 * and no attack or hull, so it never reads as a mech.
 */
export default function OrderCard({
  order,
  isEnemy = false,
  size = "hand",
  showRule = false,
  faction,
  className = "",
}: OrderCardProps) {
  const def = ORDERS[order];
  const stripe = factionStyle(faction ?? def.faction).stripe;
  const isHand = size === "hand";
  const isLarge = size === "large";
  return (
    <div
      data-testid={`hp-order-card-${order}`}
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#2b3a47] to-[#121920] text-[#e6edf0] ${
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
          className={`${DISPLAY} shrink-0 rounded-md border border-[#ffc145]/40 bg-[#0b0f14] px-1 leading-tight font-bold text-[#ffc145] ${
            isHand ? "text-[11px]" : isLarge ? "text-sm" : "text-xs"
          }`}
        >
          ⚡{def.cost}
        </span>
        {!isHand && (
          <span
            data-testid="hp-order-tag"
            className={`${TAG} shrink-0 rounded px-1 leading-tight ${
              isLarge ? "text-[10px] sm:text-[11px]" : "text-[9px]"
            }`}
          >
            ORDER
          </span>
        )}
      </div>
      {!isHand && (
        <p
          className={`${DISPLAY} truncate px-1 text-center leading-tight font-bold ${
            isLarge ? "text-sm sm:text-base" : "text-[11px]"
          }`}
        >
          {def.name}
        </p>
      )}
      <OrderArt
        order={order}
        className={`mx-auto min-h-0 ${
          showRule
            ? "h-9 w-auto shrink-0"
            : isHand
              ? "w-[78%] flex-1"
              : "w-[62%] flex-1 py-1"
        }`}
      />
      {isHand && (
        <p
          className={`${DISPLAY} truncate px-1 pb-0.5 text-center text-[10px] leading-tight font-bold`}
        >
          {def.name}
        </p>
      )}
      {!isHand && (
        <p
          className={`px-1.5 pb-2 text-center leading-tight text-[#7dd3fc] ${
            showRule ? "text-[11px]" : "text-xs"
          }`}
        >
          {showRule ? def.rule : def.blurb}
        </p>
      )}
      {isHand && (
        <span
          data-testid="hp-order-tag"
          className={`${TAG} block py-px text-center text-[8px] leading-tight`}
        >
          ORDER
        </span>
      )}
    </div>
  );
}
