/**
 * Deeds (0.102.0): the few things about a battle worth a medal that no
 * record says afterwards. Kept in the save as three small numbers, counted
 * from ranked battles and duels. Pure.
 */

import type { BattleFacts } from "../service/facts";

export interface Deeds {
  /** Wins with one hull left. */
  thread: number;
  /** Wins with your Walker at full hull. */
  untouched: number;
  /** Your longest chain. */
  chain: number;
}

export const NO_DEEDS: Deeds = { thread: 0, untouched: 0, chain: 0 };

/** More than anyone will ever reach: a bigger stored count is junk. */
const MOST = 9999;

export function withDeeds(deeds: Deeds, facts: BattleFacts): Deeds {
  const { isWin, hull, hullMax, chain } = facts;
  return {
    thread: Math.min(MOST, deeds.thread + (isWin && hull === 1 ? 1 : 0)),
    untouched: Math.min(
      MOST,
      deeds.untouched + (isWin && hull >= hullMax ? 1 : 0)
    ),
    chain: Math.min(MOST, Math.max(deeds.chain, chain)),
  };
}

/** Stored deeds, or none (any save from before 0.102.0). */
export function parseDeeds(v: unknown): Deeds {
  if (typeof v !== "object" || v === null) return NO_DEEDS;
  const { thread, untouched, chain } = v as Record<string, unknown>;
  const count = (n: unknown) =>
    typeof n === "number" && Number.isFinite(n)
      ? Math.min(MOST, Math.max(0, Math.floor(n)))
      : 0;
  return {
    thread: count(thread),
    untouched: count(untouched),
    chain: count(chain),
  };
}
