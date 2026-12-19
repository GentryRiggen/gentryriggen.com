"use client";

import { useMemo, useState } from "react";
import type { BattleRecord } from "@/lib/hardpoint/telemetry/record";
import {
  type BattleFilter,
  buildsOf,
  matchesFilter,
  MAX_REPLAY_CHARS,
  rate,
  REPLAY_BUDGET_CHARS,
  summarizeBattles,
  verifyBattles,
  type WinRow,
  type Who,
} from "@/lib/hardpoint/telemetry/summary";

interface HardpointViewProps {
  records: BattleRecord[];
}

const WHO: { id: Who; label: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "owner", label: "Mine" },
  { id: "others", label: "Others" },
];

const CELL = "px-2 py-1 text-right tabular-nums";
const HEAD =
  "px-2 py-1 text-left text-xs font-medium text-gray-600 dark:text-gray-400";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <div className="text-xs text-gray-600 dark:text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

/** Games and your win rate per key. Every key is shown as plain text. */
function WinTable({ title, rows }: { title: string; rows: WinRow[] }) {
  return (
    <section className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <h3 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No battles</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={HEAD}>&nbsp;</th>
              <th className={`${HEAD} text-right`}>Games</th>
              <th className={`${HEAD} text-right`}>Your wins</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.key}
                className="border-t border-gray-100 dark:border-gray-800"
              >
                <td className="px-2 py-1">{row.key}</td>
                <td className={CELL}>{row.games.toLocaleString()}</td>
                <td className={CELL}>{rate(row.wins, row.games)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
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
 * Hardpoint's real battles (0.81.0): who wins which pairing, against
 * which commander and at which rank, and how each card does in your
 * decks. You always move first, so your win rate is the first mover's.
 *
 * Anyone can write a record, so the tables count only battles played
 * again here to the end they claim, by the replay's own outcome. The
 * replays run once per load, within a budget; a filter replays nothing.
 */
export default function HardpointView({ records }: HardpointViewProps) {
  const [filter, setFilter] = useState<BattleFilter>({
    build: "all",
    who: "all",
  });
  const builds = useMemo(() => buildsOf(records), [records]);
  const verified = useMemo(() => verifyBattles(records), [records]);
  const shownBattles = useMemo(
    () => verified.filter((b) => matchesFilter(b.record, filter)),
    [verified, filter]
  );
  const shown = useMemo(
    () => shownBattles.map((b) => b.record),
    [shownBattles]
  );
  const summary = useMemo(() => summarizeBattles(shownBattles), [shownBattles]);

  return (
    <div className="space-y-4" data-testid="hardpoint-view">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          Build
          <select
            value={filter.build}
            onChange={(e) => setFilter({ ...filter, build: e.target.value })}
            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="all">All builds</option>
            {builds.map((build) => (
              <option key={build} value={build}>
                {build}
              </option>
            ))}
          </select>
        </label>
        <div role="group" aria-label="Whose battles" className="flex gap-1">
          {WHO.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter.who === id}
              onClick={() => setFilter({ ...filter, who: id })}
              className={
                filter.who === id
                  ? "rounded-md border border-blue-600 px-3 py-1 text-sm text-blue-700 dark:border-blue-400 dark:text-blue-300"
                  : "rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              }
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => download(shown, "hardpoint-battles.json")}
          disabled={shown.length === 0}
          className="ml-auto rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Download JSON
        </button>
      </div>

      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        data-testid="hardpoint-stats"
      >
        <Stat label="Battles" value={summary.games.toLocaleString()} />
        <Stat
          label="Verified here"
          value={`${summary.verified.toLocaleString()} / ${summary.games.toLocaleString()}`}
        />
        <Stat label="Failed replay" value={summary.failed.toLocaleString()} />
        <Stat label="Unverified" value={summary.unverified.toLocaleString()} />
        <Stat
          label="Device claims it replays"
          value={`${summary.claimedOk.toLocaleString()} / ${summary.games.toLocaleString()}`}
        />
        <Stat label="Mine (claimed)" value={summary.owner.toLocaleString()} />
        <Stat
          label="You win (first to move)"
          value={rate(summary.wins, summary.verified)}
        />
        <Stat label="Given up" value={summary.givenUp.toLocaleString()} />
        <Stat
          label="Average rounds"
          value={
            summary.averageRounds === null
              ? "–"
              : summary.averageRounds.toFixed(1)
          }
        />
      </div>

      <p className="text-xs text-gray-600 dark:text-gray-400">
        Anyone can write a battle record, so everything below counts only the{" "}
        {summary.verified.toLocaleString()} battles played again here to the end
        they claim, by the replay&apos;s own result. Failed and unverified
        battles are left out. Commander, rank, mode and version are what the
        device said: a replay can&apos;t check them.
      </p>
      {summary.budgetCut > 0 && (
        <p
          className="text-sm text-amber-700 dark:text-amber-400"
          data-testid="hardpoint-budget"
        >
          The replay budget ({REPLAY_BUDGET_CHARS.toLocaleString()} characters
          of moves a load) ran out: {summary.budgetCut.toLocaleString()} battles
          weren&apos;t played again and are left out. A shorter range verifies
          more of them.
        </p>
      )}
      {summary.unverified > summary.budgetCut && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          {(summary.unverified - summary.budgetCut).toLocaleString()} battles
          have more than {MAX_REPLAY_CHARS.toLocaleString()} characters of
          moves, more than any real battle, and weren&apos;t played again.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <WinTable
          title="By pairing (yours v theirs)"
          rows={summary.byPairing}
        />
        <WinTable title="By commander" rows={summary.byCommander} />
        <WinTable title="By your faction" rows={summary.byFaction} />
        <WinTable title="By rank (ranked and duels)" rows={summary.byRank} />
        <WinTable title="By mode" rows={summary.byMode} />
        <WinTable title="By build" rows={summary.byBuild} />
      </div>

      <section className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
        <h3 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Your cards
        </h3>
        <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">
          From {summary.verified.toLocaleString()} verified battles.
        </p>
        {summary.cards.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No battles</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="hardpoint-cards">
              <thead>
                <tr>
                  <th className={HEAD}>Card</th>
                  <th className={`${HEAD} text-right`}>In decks</th>
                  <th className={`${HEAD} text-right`}>Deck wins</th>
                  <th className={`${HEAD} text-right`}>Plays</th>
                  <th className={`${HEAD} text-right`}>Kills</th>
                </tr>
              </thead>
              <tbody>
                {summary.cards.map((row) => (
                  <tr
                    key={row.card}
                    className="border-t border-gray-100 dark:border-gray-800"
                  >
                    <td className="px-2 py-1">{row.card}</td>
                    <td className={CELL}>{row.decks.toLocaleString()}</td>
                    <td className={CELL}>{rate(row.deckWins, row.decks)}</td>
                    <td className={CELL}>{row.plays.toLocaleString()}</td>
                    <td className={CELL}>{row.kills.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
