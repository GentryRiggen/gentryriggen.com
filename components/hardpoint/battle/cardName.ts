import { cardDef } from "@/lib/hardpoint/battle/cards";
import type { CardId } from "@/lib/hardpoint/battle/types";

/** "Brawler", "Holo Decoy", "Scan". */
export function cardName(card: { unit: CardId }): string {
  return cardDef(card.unit).name;
}

/**
 * "2 attack, 3 hull"; "never fires, 6 hull" for a mech with no attack (a
 * Bulwark), so no line says it shoots.
 */
export function statLine(atk: number, hull: number): string {
  return atk > 0 ? `${atk} attack, ${hull} hull` : `never fires, ${hull} hull`;
}
