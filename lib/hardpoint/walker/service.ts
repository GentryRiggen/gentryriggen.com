/**
 * Your service record for the Hangar (0.42.0): who you beat most and who
 * beats you most, read off the save's `vs`. Pure.
 */

import {
  type Commander,
  OPPONENTS,
  type CommanderId,
} from "../commander/commanders";
import type { WinLoss } from "../match";

interface Tally {
  commander: Commander;
  count: number;
}

export interface ServiceRecord {
  /** The commander you have beaten most. */
  bestAgainst: Tally | null;
  /** The commander who has beaten you most. */
  worstAgainst: Tally | null;
  /** How many of the commanders you have beaten at least once. */
  beaten: number;
}

/** Ties go to the harder commander: `OPPONENTS` runs easiest to hardest. */
function most(
  vs: Readonly<Record<CommanderId, WinLoss>>,
  key: "won" | "lost"
): Tally | null {
  let top: Tally | null = null;
  for (const commander of OPPONENTS) {
    const count = vs[commander.id][key];
    if (count > 0 && count >= (top?.count ?? 0)) top = { commander, count };
  }
  return top;
}

export function serviceRecord(
  vs: Readonly<Record<CommanderId, WinLoss>>
): ServiceRecord {
  return {
    bestAgainst: most(vs, "won"),
    worstAgainst: most(vs, "lost"),
    beaten: OPPONENTS.filter((c) => vs[c.id].won > 0).length,
  };
}
