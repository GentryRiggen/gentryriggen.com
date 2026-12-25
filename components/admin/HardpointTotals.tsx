"use client";

import { useMemo, useState } from "react";
import { cellsOver, type DayStats } from "@/lib/hardpoint/telemetry/rollup";
import {
  ALL_CELLS,
  type BattleFilter,
  sortBuilds,
} from "@/lib/hardpoint/telemetry/summary";
import { summarizeCells } from "@/lib/hardpoint/telemetry/totals";
import HardpointTables, {
  HardpointFilters,
  ScrapyardNote,
} from "./HardpointTables";

interface HardpointTotalsProps {
  /** The roll-up's days in range, newest first. */
  days: DayStats[];
  /** How many days the range asked for. */
  range: number;
  /** Stats docs that didn't parse. */
  skipped: number;
  now?: Date;
}

/** Past this, the last run is late: the job runs every night. */
const LATE_MS = 36 * 3_600_000;

const when = (ms: number) =>
  new Date(ms).toISOString().slice(0, 16).replace("T", " ") + " UTC";

/**
 * Hardpoint's battles from the nightly roll-up (0.83.0): each day's
 * totals, added up here, so nothing is replayed in the browser. Battles
 * since the last run are only in the raw view.
 */
export default function HardpointTotals({
  days,
  range,
  skipped,
  now = new Date(),
}: HardpointTotalsProps) {
  const [filter, setFilter] = useState<BattleFilter>(ALL_CELLS);
  const builds = useMemo(
    () => sortBuilds(days.flatMap((d) => d.cells.map((c) => c.build))),
    [days]
  );
  const summary = useMemo(
    () => summarizeCells(cellsOver(days, filter)),
    [days, filter]
  );
  /** Left out by "all" modes (`matchesCell`). */
  const scrapyard = useMemo(
    () =>
      filter.mode === "all"
        ? cellsOver(days, { ...filter, mode: "draft" }).reduce(
            (sum, c) => sum + c.totals.games,
            0
          )
        : 0,
    [days, filter]
  );
  const lastRun = days.reduce((max, d) => Math.max(max, d.ranAt), 0);
  const capped = days.filter((d) => d.capped).map((d) => d.day);
  const trimmed = days.filter((d) => d.trimmed).map((d) => d.day);
  const unreadable = days.reduce((sum, d) => sum + d.skipped, 0);
  const duplicates = days.reduce((sum, d) => sum + d.duplicates, 0);

  return (
    <div className="space-y-4" data-testid="hardpoint-totals">
      <HardpointFilters builds={builds} filter={filter} onChange={setFilter} />

      <ScrapyardNote count={scrapyard} />
      {days.length === 0 ? (
        <p className="text-sm text-gray-700 dark:text-gray-300">
          The nightly roll-up hasn&apos;t counted any of these days yet. It runs
          at 03:17 UTC; to run it now, use GitHub Actions &gt; Hardpoint roll-up
          &gt; Run workflow.
        </p>
      ) : (
        <p
          className="text-sm text-gray-700 dark:text-gray-300"
          data-testid="hardpoint-rollup-status"
        >
          {days.length} of the last {range} days counted, through {days[0].day}.
          Last run {when(lastRun)}. Battles since then are in Raw battles.
        </p>
      )}
      {lastRun > 0 && now.getTime() - lastRun > LATE_MS && (
        <p role="alert" className="text-sm text-amber-700 dark:text-amber-400">
          The roll-up hasn&apos;t run since {when(lastRun)}: check its runs in
          GitHub Actions.
        </p>
      )}
      {trimmed.length > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          These days had so many kinds of battle that their card tables were
          left out to fit: {trimmed.join(", ")}.
        </p>
      )}
      {capped.length > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          These days had more records than the roll-up reads or replays in time,
          so their counts are a sample of the day, not all of it (a flood of
          forged records leaves fewer real ones in it): {capped.join(", ")}.
        </p>
      )}
      {duplicates > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          {duplicates.toLocaleString()} records were copies of a battle already
          counted and are left out.
        </p>
      )}
      {unreadable + skipped > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          Left out: {unreadable.toLocaleString()} battle records that
          didn&apos;t parse
          {skipped > 0
            ? `, and ${skipped.toLocaleString()} days the roll-up stored in another format (run it again over them)`
            : ""}
          .
        </p>
      )}

      <HardpointTables
        summary={summary}
        note={`Counted nightly: every record is played again and only the ${summary.verified.toLocaleString()} that reach the end they claim count, by the replay's own result. Commander, rank, mode, version and "mine" are what the device said: a replay can't check them.`}
      />
    </div>
  );
}
