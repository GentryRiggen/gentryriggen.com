/**
 * What your faction's leader says between lessons (0.16.0), in their own
 * voice (Vane arrogant, Rattle a show-off, Wren humble, Pell paranoid).
 * Never a hint at a move: `leaderLines.test.ts` checks the length, and a
 * reviewer checks the rest. Pure data.
 */

import type { FactionId } from "../battle/types";
import { DRILL_COUNT } from "./drills";

export interface DrillLines {
  /** Said before lesson `i` (the first one is the welcome). */
  before: readonly string[];
  /** Said when you graduate. */
  graduated: string;
}

export const DRILL_LINES: Readonly<Record<FactionId, DrillLines>> = {
  brass: {
    before: [
      "The valley has four gates. This is the first.",
      "A promising entry in the family ledger.",
      "I have asked Hodges to keep your place.",
      "They told me where you found that machine.",
      "Their lieutenant awaits. I shall attend in person.",
    ],
    graduated: "A Recruit of the Legion. The valley is yours to keep.",
  },
  rattlers: {
    before: [
      "First day? We all started out as Steve.",
      "The crew wants to know where you found that rig.",
      "We've put a second chair in the cab.",
      "They know your engine down at the beach.",
      "One more run. Their lieutenant's waiting.",
    ],
    graduated: "You're a Rattler. Your share's on the seat.",
  },
  quiet: {
    before: [
      "Oh, hello. The lessons are short. Sorry if they sting.",
      "That was lovely. Sorry, I was watching the whole time.",
      "The house is listening. They like you.",
      "Nearly there. I've made tea, for after.",
      "One more. A real lieutenant. I'm sorry in advance.",
    ],
    graduated: "There's a key under the cup. Welcome home.",
  },
  overwatch: {
    before: [
      "Every lesson is recorded. Every one. Begin.",
      "Your first recording is in the archive.",
      "That machine is older than our records.",
      "Your pulse is fine. Mine is not. Continue.",
      "Final lesson. Their lieutenant. I keep a file on them.",
    ],
    graduated: "Overwatch, Recruit. You can see what we see now.",
  },
};

/** What your leader says on the training screen with `cleared` lessons done. */
export function drillLine(faction: FactionId, cleared: number): string {
  const lines = DRILL_LINES[faction];
  return cleared >= DRILL_COUNT
    ? lines.graduated
    : (lines.before[cleared] ?? lines.before[0]);
}
