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
  type CellFilter,
  cellsOf,
  matchesCell,
  summarizeCells,
  type VerifiedBattle,
} from "./totals";

export {
  ALL_CELLS,
  type BattleSummary,
  type CardRow,
  type FoeCardRow,
  type LengthRow,
  rankName,
  type VerifiedBattle,
  type VerifyStatus,
  type WinRow,
} from "./totals";

export type Who = CellFilter["who"];
export type BattleFilter = CellFilter;

export function matchesFilter(r: BattleRecord, filter: CellFilter): boolean {
  return matchesCell(r, filter);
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
 * Plays every record again, in order, within the budget (characters of
 * moves) and until `isOutOfTime` says stop. Call it once for what was
 * loaded; filtering and summarising afterwards replay nothing. A record
 * the engine throws on is a failed one.
 */
export function verifyBattles(
  records: readonly BattleRecord[],
  {
    budget = REPLAY_BUDGET_CHARS,
    maxChars = MAX_REPLAY_CHARS,
    isOutOfTime = () => false,
  }: {
    budget?: number;
    maxChars?: number;
    isOutOfTime?: () => boolean;
  } = {}
): VerifiedBattle[] {
  let left = budget;
  const none = { end: null, tally: null, facts: null };
  return records.map((record): VerifiedBattle => {
    const cost = record.actions.length;
    if (cost > maxChars) return { record, status: "tooLong", ...none };
    if (cost > left || isOutOfTime()) {
      return { record, status: "budget", ...none };
    }
    left -= cost;
    let verification;
    try {
      verification = verifyRecord(record);
    } catch {
      return { record, status: "failed", ...none };
    }
    const { problem, end, tally, facts } = verification;
    return problem === null
      ? { record, status: "verified", end, tally, facts }
      : { record, status: "failed", ...none };
  });
}

/** What makes two records the same battle, whatever their labels say. */
function battleKey(r: BattleRecord): string {
  return JSON.stringify([
    r.seed,
    r.you,
    r.foe,
    r.youDeck,
    r.foeDeck,
    r.youHull,
    r.foeHull,
    r.steady,
    r.ordered,
    r.evenStart,
    r.noOverdrive,
    r.actions,
  ]);
}

/**
 * `records` with each battle once (the first copy kept), and how many
 * copies were dropped: a battle sent again after a reload, or one real
 * battle filed thousands of times to skew the counts.
 */
export function dedupeRecords(records: readonly BattleRecord[]): {
  records: BattleRecord[];
  duplicates: number;
} {
  const seen = new Set<string>();
  const kept: BattleRecord[] = [];
  for (const record of records) {
    const key = battleKey(record);
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(record);
  }
  return { records: kept, duplicates: records.length - kept.length };
}

/** What `battles` say (./totals.ts does the counting). */
export function summarizeBattles(
  battles: readonly VerifiedBattle[]
): BattleSummary {
  return summarizeCells(cellsOf(battles));
}

/** "54%", or "–" with nothing to divide. */
export function rate(wins: number, games: number): string {
  return games > 0 ? `${Math.round((wins / games) * 100)}%` : "–";
}
