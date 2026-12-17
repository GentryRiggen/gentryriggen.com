/**
 * Which lines are spoken in a battle: the moments that matter. A scratch, an
 * order or a word about nothing stays a bubble, so a voice keeps meaning
 * something.
 */

import { speechOf, victoryLine } from "../commander/chatter";
import { COMMANDER_VOICES } from "../commander/commanderLines";
import type { CommanderId } from "../commander/commanders";

/**
 * The moments in a battle that are said out loud. Since 0.58.0 a mech going
 * down on either side, and either Walker close to it.
 */
export const SPOKEN_TRIGGERS = [
  "playerDestroysMech",
  "theyDestroyMech",
  "playerBigHit",
  "theyHitWalkerHard",
  "lowHull",
  "playerLowHull",
  "playerOverdrive",
  "theyOverdrive",
] as const;

/**
 * What `id` may say out loud in a battle with this seed, the end included:
 * `beaten` is how often you have beaten them before.
 */
export function battleSpeech(
  id: CommanderId,
  seed: number,
  beaten = 0
): string[] {
  const { lines } = COMMANDER_VOICES[id];
  return [
    ...SPOKEN_TRIGGERS.flatMap((trigger) => lines[trigger]),
    speechOf(id, beaten),
    victoryLine(id, seed),
  ];
}
