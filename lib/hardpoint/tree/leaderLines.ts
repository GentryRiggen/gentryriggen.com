/**
 * What each leader says on the Upgrades page (0.17.0), in their own voice:
 * before you have bought anything for their faction, then after. Facts and
 * flavour, never a hint at what to buy. Every line is recorded. Pure data.
 */

import type { FactionId } from "../battle/types";

const TREE_LINES: Readonly<Record<FactionId, readonly string[]>> = {
  brass: [
    "Scrap? How common. Still, the Legion's tailors accept it.",
    "Do choose something tasteful. The Legion has standards.",
  ],
  rattlers: [
    "Bring me junk, I bolt it on. That's the WHOLE business plan!",
    "Paint it loud, bolt it tight, then go break something!",
  ],
  // Their first line showed you the Workshop, which is gone (0.60.0).
  quiet: ["Take whatever you need. I'll just be over here. Quietly."],
  overwatch: [
    "Every bolt in here is catalogued. Yours will be too.",
    "Your purchases have been noted. All of them. Carry on.",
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
