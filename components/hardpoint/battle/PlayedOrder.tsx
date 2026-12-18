import { ORDERS } from "@/lib/hardpoint/battle/cards";
import type { FactionId, OrderId, Side } from "@/lib/hardpoint/battle/types";
import { NEON_TEXT, SIDE_NEON } from "../faction/factionStyle";
import { DISPLAY } from "../styles";
import OrderArt from "./OrderArt";

interface PlayedOrderProps {
  order: OrderId;
  side: Side;
  /** Whose neon it wears. */
  faction?: FactionId | null;
}

/**
 * An order just played, as a slim strip on the line of light between the
 * two sides: it fits the gap between the front rows, so it never hides a
 * card, End turn or the hand. The whole rule is in the info line meanwhile.
 */
export default function PlayedOrder({
  order,
  side,
  faction = null,
}: PlayedOrderProps) {
  const def = ORDERS[order];
  return (
    <span
      className={`hp-played flex h-6 max-w-full min-w-0 items-center gap-1.5 overflow-hidden rounded-[4px] border border-[var(--hp-neon,#f2c14e)] bg-[#0b1118] pr-2 ${
        faction ? SIDE_NEON[faction] : ""
      }`}
    >
      <OrderArt order={order} className="h-full w-7 shrink-0" />
      <span
        className={`${DISPLAY} shrink-0 text-sm leading-none font-semibold ${NEON_TEXT}`}
      >
        {side === "player" ? "You" : "They"}
      </span>
      <span
        className={`${DISPLAY} shrink-0 text-[15px] leading-none font-bold text-white`}
      >
        {def.name}
      </span>
      <span className="min-w-0 truncate text-xs leading-none text-[#a9b4c2]">
        {def.blurb}
      </span>
    </span>
  );
}
