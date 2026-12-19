import {
  serviceTier,
  servicePoints,
  tierName,
} from "@/lib/hardpoint/service/records";
import type { CardService } from "@/lib/hardpoint/service/tally";

/**
 * A card's service in words (0.77.0): "Played 112 · Destroyed 47 ·
 * Veteran". Null for a card that hasn't served yet.
 */
export function serviceLine(record: CardService | undefined): string | null {
  if (!record || servicePoints(record) === 0) return null;
  const name = tierName(serviceTier(servicePoints(record)));
  const parts = [`Played ${record.p}`, `Destroyed ${record.k}`];
  return (name ? [...parts, name] : parts).join(" · ");
}
