import { cardDef } from "@/lib/hardpoint/battle/cards";
import type { CardSpec } from "@/lib/hardpoint/battle/types";

const STEP = ["", " I", " II"];

/**
 * "Brawler", "Brawler (Guns I)", "Lancer (Guns II, Plating I, Legs)", "Scan"
 * (an order never has upgrades).
 */
export function cardName(card: CardSpec): string {
  const ups = [
    card.guns > 0 ? `Guns${STEP[card.guns] ?? ` ${card.guns}`}` : "",
    card.plating > 0
      ? `Plating${STEP[card.plating] ?? ` ${card.plating}`}`
      : "",
    card.legs > 0 ? "Legs" : "",
  ].filter(Boolean);
  const name = cardDef(card.unit).name;
  return ups.length ? `${name} (${ups.join(", ")})` : name;
}
