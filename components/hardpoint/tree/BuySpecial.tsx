import { DECK_RULES, cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import {
  type ArsenalId,
  arsenalCost,
  arsenalFaction,
} from "@/lib/hardpoint/tree/catalog";
import CardFace from "../battle/CardFace";
import BuyDialog from "./BuyDialog";

interface BuySpecialProps {
  card: ArsenalId;
  scrap: number;
  onBuy: () => void;
  onCancel: () => void;
}

/** Buy a special card? Its face, its rule and its price, from anywhere. */
export default function BuySpecial({
  card,
  scrap,
  onBuy,
  onCancel,
}: BuySpecialProps) {
  const { short } = FACTIONS[arsenalFaction(card)];
  return (
    <BuyDialog
      name={cardDef(card).name}
      detail={`It's yours for good: up to ${DECK_RULES.maxCopies} in any ${short} deck.`}
      cost={arsenalCost(card)}
      scrap={scrap}
      preview={
        <span className="flex items-center gap-4">
          <span className="block aspect-[3/4] w-36 shrink-0">
            <CardFace unit={card} size="large" owner={null} />
          </span>
          <span className="text-sm leading-snug text-[#c3cad4]">
            {cardDef(card).rule}
          </span>
        </span>
      }
      onBuy={onBuy}
      onCancel={onCancel}
    />
  );
}
