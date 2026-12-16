/**
 * Saves for tests (never shipped code paths): a player past the faction
 * pick with every faction open, so screens behave as they did before
 * 0.15.0 unless a test says otherwise.
 */

import { FACTION_IDS } from "../battle/factions";
import type { FactionId } from "../battle/types";
import { SKIPPED_DRILLS } from "../drills/progress";
import { type SaveData, emptySave } from "../save";
import { UNLOCK_ORDER } from "../unlocks";

/** The opponents' factions, fixed: Rattlers (Brix at Recruit) first. */
export const TEST_BAG: readonly FactionId[] = [
  "rattlers",
  "brass",
  "quiet",
  "overwatch",
];

/** A save that picked the Rattlers, with all four factions and decks open. */
export function veteranSave(): SaveData {
  const save = emptySave();
  return {
    ...save,
    career: {
      ...save.career,
      first: "rattlers",
      unlocked: [...FACTION_IDS],
      workshop: [...FACTION_IDS],
      bag: [...TEST_BAG],
    },
    // Past the Proving Grounds (0.16.0).
    drills: SKIPPED_DRILLS,
    // Every unlock card already shown (0.24.0): no card over the title.
    unlocksSeen: [...UNLOCK_ORDER],
  };
}
