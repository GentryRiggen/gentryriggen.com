/**
 * What real Hardpoint battles say (0.81.0): win rates by pairing, by
 * commander and by rank, and how each card does in your decks, from
 * battle records (./record.ts). Shared by /admin's Hardpoint tab (raw
 * battles), the nightly roll-up (./rollup.ts) and
 * scripts/hardpoint-battles.mjs; the counting is ./totals.ts.
 *
 * Anyone can write a record, so nothing a record claims is counted until
 * it has been played again here (./replay.ts `verifyRecord`) and reached
 * the end it claims; the tables then use the replay's own outcome. Records
 * left unplayed (past MAX_REPLAY_CHARS or REPLAY_BUDGET_CHARS) or that
 * fail are only counted as such. `ok` is the sender's claim. Pure.
 */

import type { BattleRecord } from "./record";
import { verifyRecord } from "./replay";
import {
  type BattleSummary,
  summaryOf,
  totalsOf,
  type VerifiedBattle,
} from "./totals";

export {
  type BattleSummary,
  type CardRow,
  rankName,
  type VerifiedBattle,
  type VerifyStatus,
  type WinRow,
} from "./totals";

export type Who = "all" | "owner" | "others";

export interface BattleFilter {
  /** A build, or "all". */
  build: string;
  who: Who;
}

export function matchesFilter(
  r: BattleRecord,
  { build, who }: BattleFilter
): boolean {
  return (
    (build === "all" || r.build === build) &&
    (who === "all" || r.owner === (who === "owner"))
  );
}

export function filterRecords(
  records: readonly BattleRecord[],
  filter: BattleFilter
): BattleRecord[] {
  return records.filter((r) => matchesFilter(r, filter));
}

/** The builds in `records`, newest first. */
export function buildsOf(records: readonly { build: string }[]): string[] {
  return sortBuilds(records.map((r) => r.build));
}

/**
 * Builds, each once, newest first; anything that isn't x.y.z (the
 * roll-up's "other") goes last.
 */
export function sortBuilds(builds: readonly string[]): string[] {
  const parts = (b: string) =>
    /^\d+\.\d+\.\d+$/.test(b) ? b.split(".").map(Number) : null;
  return [...new Set(builds)].sort((a, b) => {
    const [x, y] = [parts(a), parts(b)];
    if (!x || !y) return x ? -1 : y ? 1 : a.localeCompare(b);
    for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  });
}

/**
 * Replaying costs time on the admin's main thread, and anyone can write a
 * record: one with more moves than this isn't replayed (a real battle has
 * a few hundred characters of them)...
 */
export const MAX_REPLAY_CHARS = 6000;
/**
 * ...and replaying stops after this many characters of moves in all
 * (about 360 ordinary battles, around a second; done once per load, not
 * per filter).
 */
export const REPLAY_BUDGET_CHARS = 200_000;

/**
 * Plays every record again, in order, within the budget. Call it once
 * for what was loaded; filtering and summarising afterwards replay nothing.
 */
export function verifyBattles(
  records: readonly BattleRecord[],
  {
    budget = REPLAY_BUDGET_CHARS,
    maxChars = MAX_REPLAY_CHARS,
  }: { budget?: number; maxChars?: number } = {}
): VerifiedBattle[] {
  let left = budget;
  return records.map((record) => {
    const cost = record.actions.length;
    if (cost > maxChars) {
      return { record, status: "tooLong", end: null, tally: null };
    }
    if (cost > left) {
      return { record, status: "budget", end: null, tally: null };
    }
    left -= cost;
    const { problem, end, tally } = verifyRecord(record);
    return problem === null
      ? { record, status: "verified", end, tally }
      : { record, status: "failed", end: null, tally: null };
  });
}

/** What `battles` say (./totals.ts does the counting). */
export function summarizeBattles(
  battles: readonly VerifiedBattle[]
): BattleSummary {
  return summaryOf(totalsOf(battles));
}

/** "54%", or "–" with nothing to divide. */
export function rate(wins: number, games: number): string {
  return games > 0 ? `${Math.round((wins / games) * 100)}%` : "–";
}
