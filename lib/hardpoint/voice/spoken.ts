/**
 * Which lines are spoken in a battle: the moments that matter. A scratch, an
 * order or a word about nothing stays a bubble, so a voice keeps meaning
 * something.
 */

import { speechOf, victoryLine } from "../commander/chatter";
import type { Trigger } from "../commander/commanderLines";
import type { CommanderId } from "../commander/commanders";
import { type Heard, nextUp } from "../commander/heard";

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
  "playerDoubleKill",
  "theyDoubleKill",
  "playerClearsBoard",
  "theyClearBoard",
  "playerTrap",
  "theyTrap",
  "longBattle",
] as const;

/** This many of each moment's lines are ready before a battle. */
const READY = 2;

export function isSpoken(trigger: Trigger): boolean {
  return (SPOKEN_TRIGGERS as readonly Trigger[]).includes(trigger);
}

/**
 * What `id` says out loud next in a battle, the end included, soonest first:
 * `beaten` is how often you have beaten them before, `lost` how often they
 * have beaten you. There are far too many lines to fetch them all.
 */
export function battleSpeech(
  id: CommanderId,
  heard: Heard,
  beaten = 0,
  lost = 0
): string[] {
  return [
    ...Array.from({ length: READY }, (_, ahead) =>
      SPOKEN_TRIGGERS.map((trigger) => nextUp(heard, id, trigger, ahead))
    ).flat(),
    speechOf(id, beaten),
    victoryLine(id, lost),
  ];
}
