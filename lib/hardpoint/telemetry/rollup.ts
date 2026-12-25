/**
 * The nightly roll-up (0.83.0): a GitHub Action
 * (.github/workflows/hardpoint-rollup.yml, scripts/hardpoint-rollup.mjs)
 * reads a UTC day's battle records, plays every one again and stores that
 * day's cells (./totals.ts) in `hpStats/{day}`, so /admin adds up small
 * docs instead of replaying thousands of battles. Only the job writes them
 * (its service account bypasses the rules; firestore.rules lets nobody
 * else), only the admin reads them. Pure: the job does the reading and
 * writing.
 *
 * Records are anyone's writes. The same battle sent many times counts
 * once (`dedupeRecords`); the job reads a day from a random point in the
 * id order (ids are the writer's choice), so a flood can't choose which
 * records are left out; replaying stops at a deadline; and a day keeps at
 * most `MAX_BUILDS` builds apart (fewer if the doc would be too big), the
 * rest under `OTHER_BUILD`.
 */

import { FACTION_IDS } from "../battle/factions";
import {
  type BattleRecord,
  BUILD_PATTERN,
  DAY_PATTERN,
  RECORD_MODES,
} from "./record";
import { dedupeRecords, MAX_REPLAY_CHARS, verifyBattles } from "./summary";
import {
  type CellFilter,
  cellsOf,
  foldRows,
  matchesCell,
  parseCell,
  type StatsCell,
  sumTotals,
  type Totals,
} from "./totals";

/** The doc's format: raise it when a stored count changes meaning. */
export const ROLLUP_VERSION = 1;

/** Where a day's totals are kept: `hpStats/{day}`. */
export const STATS_COLLECTION = "hpStats";

/** The most builds a day keeps apart; the rest are `OTHER_BUILD`. */
export const MAX_BUILDS = 12;

/**
 * The most records the job reads for one day: far past a real day, and
 * it keeps a flood of forged records from running the job for hours.
 */
export const MAX_RECORDS_PER_DAY = 20_000;

/** Past this the doc wouldn't fit in Firestore (1 MiB). */
export const MAX_CELLS_CHARS = 900_000;

/**
 * What a day tries until its cells fit: builds kept apart, then battle
 * rows per cell (`foldRows`), and last, the card tables left out
 * (`noCards`: a doc that says `trimmed`). A real day fits at the first;
 * the last always fits (`fitCells`'s test holds the worst case to it).
 */
const FITS: readonly { builds: number; rows: number; cards: boolean }[] = [
  { builds: MAX_BUILDS, rows: Infinity, cards: true },
  { builds: 6, rows: Infinity, cards: true },
  { builds: 3, rows: Infinity, cards: true },
  { builds: 1, rows: Infinity, cards: true },
  { builds: 1, rows: 50, cards: true },
  { builds: 1, rows: 1, cards: true },
  { builds: 1, rows: 1, cards: false },
];

/** `cells` without their card tables. */
function noCards(cells: readonly StatsCell[]): StatsCell[] {
  return cells.map((c) => ({
    ...c,
    totals: { ...c.totals, cards: {}, foeCards: {} },
  }));
}

/**
 * The first of `FITS` whose cells (from `cellsFor(builds)`) fit in a doc,
 * as JSON, and whether the card tables had to go; null if none fits.
 */
export function fitCells(
  cellsFor: (builds: number) => StatsCell[]
): { cells: StatsCell[]; json: string; trimmed: boolean } | null {
  for (const { builds, rows, cards } of FITS) {
    const folded = foldRows(cellsFor(builds), rows);
    const cells = cards ? folded : noCards(folded);
    const json = JSON.stringify(cells);
    if (json.length <= MAX_CELLS_CHARS) return { cells, json, trimmed: !cards };
  }
  return null;
}

/** A day's roll-up, as /admin reads it. */
export interface DayStats {
  v: typeof ROLLUP_VERSION;
  day: string;
  cells: StatsCell[];
  /** Docs read, docs that didn't parse, copies of a battle already counted. */
  records: number;
  skipped: number;
  duplicates: number;
  /** Not every record was read (past the cap) or replayed (the deadline). */
  capped: boolean;
  /** The card tables were left out to fit (a flood of forged labels). */
  trimmed: boolean;
  /** When the job made it (ms since 1970) and the game version it ran. */
  ranAt: number;
  by: string;
}

/** The fields of `hpStats/{day}` as the job writes them. */
export interface StatsDocFields {
  v: number;
  day: string;
  /** The cells as JSON: one string, never indexed (firestore.indexes.json). */
  cells: string;
  records: number;
  skipped: number;
  duplicates: number;
  capped: boolean;
  trimmed: boolean;
  ranAt: number;
  by: string;
}

export interface RollupResult {
  doc: StatsDocFields;
  /** Of the cells written. */
  totals: Totals;
  /** Builds kept apart, `OTHER_BUILD` included. */
  builds: number;
}

/**
 * A day's doc from its records (already parsed), each battle once and
 * played again until `deadline` (on `now`'s clock): what isn't replayed
 * by then is counted as `budget` and the day as capped. When the cells
 * would be too big, fewer builds are kept apart, then the rarest battle
 * rows are folded, then the card tables left out (`FITS`).
 */
export function rollupDay(
  day: string,
  parsed: readonly BattleRecord[],
  meta: Pick<StatsDocFields, "records" | "skipped" | "capped" | "by">,
  {
    deadline = Infinity,
    now = Date.now,
  }: { deadline?: number; now?: () => number } = {}
): RollupResult {
  const { records, duplicates } = dedupeRecords(parsed);
  const verified = verifyBattles(records, {
    budget: Infinity,
    maxChars: MAX_REPLAY_CHARS,
    isOutOfTime: () => now() > deadline,
  });
  const late = verified.some((b) => b.status === "budget");
  const fit = fitCells((builds) => cellsOf(verified, builds));
  if (fit !== null) {
    return {
      doc: {
        v: ROLLUP_VERSION,
        day,
        cells: fit.json,
        records: meta.records,
        skipped: meta.skipped,
        duplicates,
        capped: meta.capped || late,
        trimmed: fit.trimmed,
        ranAt: now(),
        by: meta.by,
      },
      totals: sumTotals(fit.cells.map((c) => c.totals)),
      builds: new Set(fit.cells.map((c) => c.build)).size,
    };
  }
  throw new Error(`${day}: the totals don't fit in a doc`);
}

const BUILD_RE = new RegExp(BUILD_PATTERN);
const DAY_RE = new RegExp(DAY_PATTERN);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

/** Builds (and other) x owner x mode x faction. */
export const MAX_CELLS =
  (MAX_BUILDS + 1) * 2 * RECORD_MODES.length * FACTION_IDS.length;

function parseCells(json: string): StatsCell[] | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!Array.isArray(raw) || raw.length > MAX_CELLS) return null;
  const cells: StatsCell[] = [];
  for (const v of raw) {
    const cell = parseCell(v, (b) => BUILD_RE.test(b));
    if (cell === null) return null;
    cells.push(cell);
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
    !isCount(d.duplicates) ||
    typeof d.capped !== "boolean" ||
    typeof d.trimmed !== "boolean" ||
    !isCount(d.ranAt) ||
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
    duplicates: d.duplicates,
    capped: d.capped,
    trimmed: d.trimmed,
    ranAt: d.ranAt,
    by: d.by,
  };
}

/** Every cell over `days` that `filter` keeps. */
export function cellsOver(
  days: readonly DayStats[],
  filter: CellFilter
): StatsCell[] {
  return days.flatMap((d) => d.cells.filter((c) => matchesCell(c, filter)));
}
