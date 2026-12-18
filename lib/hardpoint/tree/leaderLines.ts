/**
 * What each leader says on the Upgrades page (0.17.0), in their own voice:
 * before you have bought anything for their faction, then after. Facts and
 * flavour, never a hint at what to buy. Every line is recorded. Pure data.
 */

import type { FactionId } from "../battle/types";

const TREE_LINES: Readonly<Record<FactionId, readonly string[]>> = {
  brass: [
    "Even the family vault takes Scrap these days.",
    "Do choose something tasteful. The Legion has standards.",
  ],
  rattlers: [
    "Whole yard's open. Everybody here puts something in.",
    "Some of those parts came up from the pit.",
  ],
  // Their first line showed you the Workshop, which is gone (0.61.0).
  quiet: ["Take what you need. We left the lights low."],
  overwatch: [
    "Every bolt in here is catalogued. Yours will be too.",
    "Denise keeps the receipts. I keep the serial numbers.",
  ],
};

/** Every line a leader has here (they are recorded). */
export const upgradeLines = (faction: FactionId): readonly string[] =>
  TREE_LINES[faction];

/** What they say now. */
export function upgradeLine(faction: FactionId, hasBought: boolean): string {
  const lines = TREE_LINES[faction];
  return lines[hasBought ? lines.length - 1 : 0];
}
