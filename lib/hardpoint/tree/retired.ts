/**
 * What Scrap used to buy and no longer does (0.60.0): Clearance (C2 to C10,
 * how many heavy cards a deck could carry) and a faction's Workshop (which
 * opened its deck editing). Only the save reads this, to pay both back when
 * it brings an older save up to date (`SAVE_SCHEMA` 22). Pure data.
 */

const CLEARANCE_IDS = [
  "clearance-2",
  "clearance-3",
  "clearance-4",
  "clearance-5",
  "clearance-6",
  "clearance-7",
  "clearance-8",
  "clearance-9",
  "clearance-10",
] as const;

/** A Workshop cost one ranked win. */
export const OLD_WORKSHOP_COST = 3;

/** Clearance N cost 10 × (N − 1): 10 for C2 up to 90 for C10. */
function oldClearanceCost(id: string): number {
  const at = (CLEARANCE_IDS as readonly string[]).indexOf(id);
  return at < 0 ? 0 : 10 * (at + 1);
}

/**
 * The Scrap to give back for what a faction's stored `owned` list says was
 * bought: each Clearance once, at the price paid. Anything else in the list
 * is still yours, so it pays nothing.
 */
export function clearanceRefund(owned: unknown): number {
  if (!Array.isArray(owned)) return 0;
  return [...new Set(owned)].reduce<number>(
    (sum, id) => sum + (typeof id === "string" ? oldClearanceCost(id) : 0),
    0
  );
}
