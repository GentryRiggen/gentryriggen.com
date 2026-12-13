import { cardDef } from "@/lib/hardpoint/battle/cards";
import type { CardId } from "@/lib/hardpoint/battle/types";

/** "Brawler", "Holo Decoy", "Scan". */
export function cardName(card: { unit: CardId }): string {
  return cardDef(card.unit).name;
}
