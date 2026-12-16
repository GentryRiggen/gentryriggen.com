/**
 * Which lines are spoken (0.45.0): the entrance, a big hit either way, the
 * Overdrives and the end of a battle. Every other line stays a bubble, so a
 * voice keeps meaning something.
 */

import { speechOf, victoryLine } from "../commander/chatter";
import { COMMANDER_VOICES, type Trigger } from "../commander/commanderLines";
import type { CommanderId } from "../commander/commanders";

/** The moments in a battle that are said out loud. */
export const SPOKEN_TRIGGERS: readonly Trigger[] = [
  "playerBigHit",
  "theyHitWalkerHard",
  "playerOverdrive",
  "theyOverdrive",
];

/** What `id` may say out loud in a battle with this seed, the end included. */
export function battleSpeech(id: CommanderId, seed: number): string[] {
  const { lines } = COMMANDER_VOICES[id];
  return [
    ...SPOKEN_TRIGGERS.flatMap((trigger) => lines[trigger]),
    speechOf(id),
    victoryLine(id, seed),
  ];
}
