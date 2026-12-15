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
 * line meanwhile. A one-word tag says whose it is (the border's colour says
 * it too), leaving the room to the name and blurb (0.18.1).
 */
export default function PlayedOrder({ order, side }: PlayedOrderProps) {
  const def = ORDERS[order];
  const isPlayer = side === "player";
  return (
    <span
      className={`hp-played flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-full border bg-[#000000] pr-3 pl-1 shadow-[0_6px_18px_rgba(0,0,0,.6)] ${
        isPlayer ? "border-[#ffd400]" : "border-[#b3123d]"
      }`}
    >
      <span
        className={`${DISPLAY} shrink-0 rounded-full px-1.5 text-[10px] leading-4 font-bold ${
          isPlayer ? "bg-[#ffd400] text-[#000000]" : "bg-[#ff1f5a] text-white"
        }`}
      >
        {isPlayer ? "You" : "They"}
      </span>
      <OrderArt order={order} className="h-[18px] w-auto shrink-0" />
      <span
        className={`${DISPLAY} shrink-0 text-sm leading-none font-bold text-[#eef2f7]`}
      >
        {def.name}
      </span>
      <span className="min-w-0 truncate text-[13px] leading-none font-semibold text-[#dfe6f2]">
        {def.blurb}
      </span>
    </span>
  );
}
