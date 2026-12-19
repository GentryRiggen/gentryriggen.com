/**
 * The nightly roll-up (0.83.0): a GitHub Action
 * (.github/workflows/hardpoint-rollup.yml, scripts/hardpoint-rollup.mjs)
 * reads a UTC day's battle records, plays every one again and stores that
 * day's totals (./totals.ts) in `hpStats/{day}`, split by build and by
 * whose browser sent it, so /admin adds up small docs instead of replaying
 * thousands of battles. Only the job writes them (its service account
 * bypasses the rules; firestore.rules lets nobody else), only the admin
 * reads them. Pure: the job does the reading and writing.
 *
 * Records are anyone's writes, and so is their `build`: a day's cells are
 * capped at `MAX_BUILDS` builds (the ones with the most battles), the rest
 * added up under `OTHER_BUILD`, so forged build labels can't grow a doc
 * past Firestore's limit.
 */

import { type BattleRecord, BUILD_PATTERN, DAY_PATTERN } from "./record";
import { MAX_REPLAY_CHARS, verifyBattles } from "./summary";
import {
  parseTotals,
  sumTotals,
  type Totals,
  totalsOf,
  type VerifiedBattle,
} from "./totals";

/** The doc's format: raise it when `Totals` changes meaning. */
export const ROLLUP_VERSION = 1;

/** Where a day's totals are kept: `hpStats/{day}`. */
export const STATS_COLLECTION = "hpStats";

/** The most builds a day keeps apart; the rest are `OTHER_BUILD`. */
export const MAX_BUILDS = 12;
export const OTHER_BUILD = "other";

/**
 * The most records the job reads for one day: far past a real day, and
 * it stops a flood of forged records from running the job for hours.
 */
export const MAX_RECORDS_PER_DAY = 20_000;

/** One build's battles from one kind of browser, that day. */
export interface StatsCell {
  build: string;
  /** From the owner's browser (a claim, like the record's `owner`). */
  owner: boolean;
  totals: Totals;
}

/** A day's roll-up, as /admin reads it. */
export interface DayStats {
  v: typeof ROLLUP_VERSION;
  day: string;
  cells: StatsCell[];
  /** Docs read that day, docs that didn't parse, and whether it hit the cap. */
  records: number;
  skipped: number;
  capped: boolean;
  /** When the job made it (ms since 1970) and the game version it ran. */
  ranAt: number;
  by: string;
}

/** The cells of one day's records: every record played again first. */
export function rollupCells(
  records: readonly BattleRecord[],
  maxBuilds: number = MAX_BUILDS
): StatsCell[] {
  const verified = verifyBattles(records, {
    budget: Infinity,
    maxChars: MAX_REPLAY_CHARS,
  });
  const perBuild = new Map<string, number>();
  for (const { record } of verified) {
    perBuild.set(record.build, (perBuild.get(record.build) ?? 0) + 1);
  }
  const kept = new Set(
    [...perBuild.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, maxBuilds)
      .map(([build]) => build)
  );
  const groups = new Map<string, VerifiedBattle[]>();
  for (const battle of verified) {
    const build = kept.has(battle.record.build)
      ? battle.record.build
      : OTHER_BUILD;
    const key = `${build}|${battle.record.owner ? 1 : 0}`;
    const list = groups.get(key) ?? [];
    list.push(battle);
    groups.set(key, list);
  }
  return [...groups.entries()]
    .map(([key, battles]) => {
      const [build, owner] = key.split("|");
      return { build, owner: owner === "1", totals: totalsOf(battles) };
    })
    .sort(
      (a, b) =>
        a.build.localeCompare(b.build) || Number(a.owner) - Number(b.owner)
    );
}

/** The fields of `hpStats/{day}` as the job writes them. */
export interface StatsDocFields {
  v: number;
  day: string;
  /** The cells as JSON: one string, never indexed (firestore.indexes.json). */
  cells: string;
  records: number;
  skipped: number;
  capped: boolean;
  ranAt: number;
  by: string;
}

/** Past this the doc wouldn't fit in Firestore (1 MiB): the job fails. */
export const MAX_CELLS_CHARS = 900_000;

export function statsDoc(
  day: string,
  cells: readonly StatsCell[],
  {
    records,
    skipped,
    capped,
    ranAt,
    by,
  }: Pick<StatsDocFields, "records" | "skipped" | "capped" | "ranAt" | "by">
): StatsDocFields {
  const json = JSON.stringify(cells);
  if (json.length > MAX_CELLS_CHARS) {
    throw new Error(`${day}: totals are ${json.length} characters, too big`);
  }
  return {
    v: ROLLUP_VERSION,
    day,
    cells: json,
    records,
    skipped,
    capped,
    ranAt,
    by,
  };
}

const BUILD_RE = new RegExp(BUILD_PATTERN);
const DAY_RE = new RegExp(DAY_PATTERN);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 1e12;

function parseCells(json: string): StatsCell[] | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!Array.isArray(raw) || raw.length > MAX_BUILDS * 2 + 2) return null;
  const cells: StatsCell[] = [];
  for (const cell of raw) {
    if (typeof cell !== "object" || cell === null) return null;
    const { build, owner, totals } = cell as Record<string, unknown>;
    if (
      typeof build !== "string" ||
      !(build === OTHER_BUILD || BUILD_RE.test(build)) ||
      typeof owner !== "boolean"
    ) {
      return null;
    }
    const parsed = parseTotals(totals);
    if (parsed === null) return null;
    cells.push({ build, owner, totals: parsed });
  }
  return cells;
}

/**
 * A stored `hpStats` doc, or null when anything is off (or it's from
 * another roll-up version: re-run the job over those days).
 */
export function parseDayStats(v: unknown): DayStats | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const d = v as Record<string, unknown>;
  if (
    d.v !== ROLLUP_VERSION ||
    typeof d.day !== "string" ||
    !DAY_RE.test(d.day) ||
    typeof d.cells !== "string" ||
    !isCount(d.records) ||
    !isCount(d.skipped) ||
    typeof d.capped !== "boolean" ||
    typeof d.ranAt !== "number" ||
    !Number.isSafeInteger(d.ranAt) ||
    d.ranAt < 0 ||
    typeof d.by !== "string" ||
    !BUILD_RE.test(d.by)
  ) {
    return null;
  }
  const cells = parseCells(d.cells);
  if (cells === null) return null;
  return {
    v: ROLLUP_VERSION,
    day: d.day,
    cells,
    records: d.records,
    skipped: d.skipped,
    capped: d.capped,
    ranAt: d.ranAt,
    by: d.by,
  };
}

export interface StatsFilter {
  /** A build (or `OTHER_BUILD`), or "all". */
  build: string;
  who: "all" | "owner" | "others";
}

/** The totals of every cell over `days` that `filter` keeps. */
export function totalsOver(
  days: readonly DayStats[],
  { build, who }: StatsFilter
): Totals {
  return sumTotals(
    days.flatMap((d) =>
      d.cells
        .filter(
          (c) =>
            (build === "all" || c.build === build) &&
            (who === "all" || c.owner === (who === "owner"))
        )
        .map((c) => c.totals)
    )
  );
}
