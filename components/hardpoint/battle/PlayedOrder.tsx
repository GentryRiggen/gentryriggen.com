import { ORDERS } from "@/lib/hardpoint/battle/cards";
import type { OrderId, Side } from "@/lib/hardpoint/battle/types";
import { DISPLAY } from "../styles";
import OrderArt from "./OrderArt";

interface PlayedOrderProps {
  order: OrderId;
  side: Side;
}

/**
 * An order just played, as a slim strip that sits on the hazard line
 * between the two sides: it fits the gap between the front rows, so it
 * never hides a card, END TURN or the hand. The whole rule is in the info
 * line meanwhile.
 */
export default function PlayedOrder({ order, side }: PlayedOrderProps) {
  const def = ORDERS[order];
  const isPlayer = side === "player";
  return (
    <span
      className={`hp-played flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-full border-2 bg-[#0b0f14] pr-2.5 pl-1 shadow-[0_6px_18px_rgba(0,0,0,.6)] ${
        isPlayer ? "border-[#d97706]" : "border-[#b91c1c]"
      }`}
    >
      <span
        className={`${DISPLAY} shrink-0 rounded-full px-1.5 text-[10px] leading-4 font-bold tracking-wide uppercase ${
          isPlayer ? "bg-[#ffc145] text-[#1a1203]" : "bg-[#ef4444] text-white"
        }`}
      >
        {isPlayer ? "You play" : "They play"}
      </span>
      <OrderArt order={order} className="h-4 w-auto shrink-0" />
      <span
        className={`${DISPLAY} shrink-0 text-xs leading-none font-bold text-[#e6edf0]`}
      >
        {def.name}
      </span>
      <span className="min-w-0 truncate text-xs leading-none text-[#7dd3fc]">
        {def.blurb}
      </span>
    </span>
  );
}
