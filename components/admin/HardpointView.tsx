"use client";

import { useMemo, useState } from "react";
import type { BattleRecord } from "@/lib/hardpoint/telemetry/record";
import {
  ALL_CELLS,
  type BattleFilter,
  buildsOf,
  dedupeRecords,
  matchesFilter,
  MAX_REPLAY_CHARS,
  REPLAY_BUDGET_CHARS,
  summarizeBattles,
  verifyBattles,
} from "@/lib/hardpoint/telemetry/summary";
import HardpointTables, {
  HardpointFilters,
  ScrapyardNote,
} from "./HardpointTables";

interface HardpointViewProps {
  records: BattleRecord[];
}

/** Saves `records` as a JSON file (the browser's own download). */
function download(records: readonly BattleRecord[], name: string): void {
  if (typeof URL.createObjectURL !== "function") return;
  const blob = new Blob([JSON.stringify(records)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Hardpoint's raw battle records (0.81.0), played again here: for today's
 * battles, before the nightly roll-up has counted them, and for the
 * download. Anyone can write a record, so the tables count only battles
 * played again here to the end they claim, by the replay's own outcome.
 * The replays run once per load, within a budget; a filter replays nothing.
 */
export default function HardpointView({ records }: HardpointViewProps) {
  const [filter, setFilter] = useState<BattleFilter>(ALL_CELLS);
  const builds = useMemo(() => buildsOf(records), [records]);
  // Each battle once: the same battle sent again counts once here too.
  const unique = useMemo(() => dedupeRecords(records), [records]);
  const verified = useMemo(() => verifyBattles(unique.records), [unique]);
  const shownBattles = useMemo(
    () => verified.filter((b) => matchesFilter(b.record, filter)),
    [verified, filter]
  );
  /** Left out by "all" modes, but not of the download. */
  const scrapyard = useMemo(
    () =>
      filter.mode === "all"
        ? unique.records.filter((r) =>
            matchesFilter(r, { ...filter, mode: "draft" })
          )
        : [],
    [unique, filter]
  );
  const shown = useMemo(
    () => [...shownBattles.map((b) => b.record), ...scrapyard],
    [shownBattles, scrapyard]
  );
  const summary = useMemo(() => summarizeBattles(shownBattles), [shownBattles]);

  return (
    <div className="space-y-4" data-testid="hardpoint-view">
      <HardpointFilters builds={builds} filter={filter} onChange={setFilter}>
        <button
          type="button"
          onClick={() => download(shown, "hardpoint-battles.json")}
          disabled={shown.length === 0}
          className="ml-auto rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Download JSON
        </button>
      </HardpointFilters>

      <ScrapyardNote count={scrapyard.length} />
      {unique.duplicates > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          {unique.duplicates.toLocaleString()} records were copies of a battle
          already counted and are left out.
        </p>
      )}
      {summary.budgetCut > 0 && (
        <p
          className="text-sm text-amber-700 dark:text-amber-400"
          data-testid="hardpoint-budget"
        >
          The replay budget ({REPLAY_BUDGET_CHARS.toLocaleString()} characters
          of moves a load) ran out: {summary.budgetCut.toLocaleString()} battles
          weren&apos;t played again and are left out. A shorter range verifies
          more of them, and the nightly totals count them all.
        </p>
      )}
      {summary.unverified > summary.budgetCut && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          {(summary.unverified - summary.budgetCut).toLocaleString()} battles
          have more than {MAX_REPLAY_CHARS.toLocaleString()} characters of
          moves, more than any real battle, and weren&apos;t played again.
        </p>
      )}

      <HardpointTables
        summary={summary}
        note={`Anyone can write a battle record, so everything below counts only the ${summary.verified.toLocaleString()} battles played again here to the end they claim, by the replay's own result. Failed and unverified battles are left out. Commander, rank, mode and version are what the device said: a replay can't check them.`}
      />
    </div>
  );
}
