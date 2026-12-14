/**
 * What your faction's leader says between drills (0.16.0), in their own
 * voice (Vane arrogant, Rattle a show-off, Wren humble, Pell paranoid).
 * Never a hint at a move: `leaderLines.test.ts` checks the length, and a
 * reviewer checks the rest. Pure data.
 */

import type { FactionId } from "../battle/types";
import { DRILL_COUNT } from "./drills";

export interface DrillLines {
  /** Said before drill `i` (the first one is the welcome). */
  before: readonly string[];
  /** Said when you graduate. */
  graduated: string;
}

export const DRILL_LINES: Readonly<Record<FactionId, DrillLines>> = {
  brass: {
    before: [
      "The Proving Grounds. Do try to keep up.",
      "Adequate. My butler would have been quicker.",
      "Even you can't lose this one. Prove me right.",
      "Less embarrassing than the last recruit. Barely.",
      "Do carry on. I'm expected at dinner at eight.",
      "Their lieutenant awaits. Don't dawdle, it's common.",
    ],
    graduated: "A Recruit of the Legion. Try not to scratch the paint.",
  },
  rattlers: {
    before: [
      "Welcome to the Grounds! Break stuff! Mostly theirs!",
      "HA! Did you SEE that? I saw that!",
      "Okay, okay, you're fun. Next one!",
      "Louder! Faster! Same again but MORE!",
      "You're on a roll! Don't stop rolling!",
      "Final exam, baby! Real lieutenant, real guns!",
    ],
    graduated: "You're a Rattler now! Go paint something red!",
  },
  quiet: {
    before: [
      "Oh, hello. The drills are short. Sorry if they sting.",
      "That was lovely. Sorry, I was watching the whole time.",
      "You're doing well. I'm not just saying that. Mostly.",
      "Breathe. They can't hear you breathe. Probably.",
      "Nearly there. I've made tea, for after.",
      "One more. A real lieutenant. I'm sorry in advance.",
    ],
    graduated: "You're one of us now. Quietly. Welcome.",
  },
  overwatch: {
    before: [
      "Every drill is recorded. Every one. Begin.",
      "Logged. Filed. Cross-referenced. Proceed.",
      "I saw that coming. I see everything coming.",
      "Someone has been in my files. Was it you? Continue.",
      "Your pulse is fine. Mine is not. Continue.",
      "Final drill. Their lieutenant. I keep a file on them.",
    ],
    graduated: "Recruit, Overwatch. Your file is now very thick.",
  },
};

/** What your leader says on the drill screen with `cleared` drills won. */
export function drillLine(faction: FactionId, cleared: number): string {
  const lines = DRILL_LINES[faction];
  return cleared >= DRILL_COUNT
    ? lines.graduated
    : (lines.before[cleared] ?? lines.before[0]);
}
