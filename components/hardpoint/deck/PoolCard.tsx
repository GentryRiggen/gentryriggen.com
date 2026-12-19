import { DECK_RULES, cardDef, costOf } from "@/lib/hardpoint/battle/cards";
import type { CardId } from "@/lib/hardpoint/battle/types";
import { copiesOf } from "@/lib/hardpoint/deck/rules";
import {
  type ArsenalId,
  arsenalCost,
  isArsenalId,
} from "@/lib/hardpoint/tree/catalog";
import CardFace from "../battle/CardFace";
import { NEON_TEXT } from "../faction/factionStyle";
import { useService } from "../service/ServiceContext";
import { serviceLine } from "../service/serviceLine";
import { DISPLAY } from "../styles";
import ScrapIcon from "../tree/ScrapIcon";

interface PoolCardProps {
  id: CardId;
  /** The deck so far. */
  cards: readonly CardId[];
  /** One more can go in now. */
  isAddable: boolean;
  /** False for a special card you haven't bought. */
  isOwned: boolean;
  scrap: number;
  /** Adds one, or says why it can't go in. */
  onAdd: (id: CardId) => void;
  /** Asks to buy it. */
  onBuy: (id: ArsenalId) => void;
}

/**
 * One card of the pool: its big face, how many are in the deck, its rule. A
 * special card you don't own has its price on it, and a tap asks to buy it
 * (or says how much Scrap is missing).
 */
export default function PoolCard({
  id,
  cards,
  isAddable,
  isOwned,
  scrap,
  onAdd,
  onBuy,
}: PoolCardProps) {
  const def = cardDef(id);
  const n = copiesOf(cards, id);
  const { recordOf, tierOf } = useService();
  const tier = tierOf(id);
  const served = serviceLine(recordOf(id));
  const price = !isOwned && isArsenalId(id) ? arsenalCost(id) : null;
  const status =
    price === null
      ? `${n} of ${DECK_RULES.maxCopies} in deck${isAddable ? ". Add one." : ""}`
      : `special card, not yours yet: ${price} Scrap, you have ${scrap}`;
  return (
    <li>
      <button
        type="button"
        data-testid={`hp-pool-${id}`}
        aria-label={`${def.name}, costs ${costOf(id)}, ${status}`}
        aria-disabled={price === null && !isAddable}
        onClick={() =>
          price !== null && isArsenalId(id) ? onBuy(id) : onAdd(id)
        }
        className={`flex w-full touch-manipulation flex-col gap-1.5 rounded-[6px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
          isAddable || price !== null ? "active:opacity-80" : ""
        }`}
      >
        <span className="relative block aspect-[3/4] w-full">
          <span
            className={`absolute inset-0 transition-opacity ${
              isAddable ? "" : "opacity-45"
            }`}
          >
            {/* Hand-sized type on a phone, the big face on an iPad. */}
            <span className="absolute inset-0 sm:hidden">
              <CardFace unit={id} size="hand" owner={null} serviceTier={tier} />
            </span>
            <span className="absolute inset-0 hidden sm:block">
              <CardFace
                unit={id}
                size="large"
                owner={null}
                serviceTier={tier}
              />
            </span>
          </span>
          {price !== null && (
            <span className="absolute inset-0 z-30 flex items-center justify-center">
              <span
                className={`${DISPLAY} flex items-center gap-1 rounded-[4px] border border-white/25 bg-[#0b1118] px-2 py-1.5 text-xl leading-none font-bold text-white tabular-nums sm:text-2xl`}
              >
                <ScrapIcon className="size-4" />
                {price}
              </span>
            </span>
          )}
        </span>
        <span
          data-testid={`hp-pool-count-${id}`}
          data-locked={price !== null}
          className={`${DISPLAY} text-base leading-none font-bold whitespace-nowrap sm:text-lg ${
            n > 0 || price !== null ? NEON_TEXT : "text-[#a9b4c2]"
          }`}
        >
          {price !== null
            ? `${price} Scrap`
            : `${n} of ${DECK_RULES.maxCopies} in deck`}
        </span>
        {served && (
          <span
            data-testid={`hp-pool-service-${id}`}
            className="text-[11px] leading-snug text-[#eef2f7] sm:text-xs"
          >
            {served}
          </span>
        )}
        <span className="line-clamp-4 text-[11px] leading-snug text-[#a9b4c2] sm:text-xs">
          {def.rule}
        </span>
      </button>
    </li>
  );
}
