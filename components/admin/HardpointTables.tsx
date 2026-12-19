import type { ReactNode } from "react";
import { isArsenal } from "@/lib/hardpoint/battle/cards";
import {
  type BattleFilter,
  type BattleSummary,
  rate,
  type WinRow,
  type Who,
} from "@/lib/hardpoint/telemetry/summary";

interface HardpointTablesProps {
  summary: BattleSummary;
  /** Shown after the counts: how they were made (replayed here, or nightly). */
  note: string;
}

const CELL = "px-2 py-1 text-right tabular-nums";
const HEAD =
  "px-2 py-1 text-left text-xs font-medium text-gray-600 dark:text-gray-400";

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <div className="text-xs text-gray-600 dark:text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

const WHO: { id: Who; label: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "owner", label: "Mine" },
  { id: "others", label: "Others" },
];

interface HardpointFiltersProps {
  /** Newest first. */
  builds: string[];
  filter: BattleFilter;
  onChange: (filter: BattleFilter) => void;
  children?: ReactNode;
}

/** Which build and whose battles; `children` sit at the end of the row. */
export function HardpointFilters({
  builds,
  filter,
  onChange,
  children,
}: HardpointFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        Build
        <select
          value={filter.build}
          onChange={(e) => onChange({ ...filter, build: e.target.value })}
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
            onClick={() => onChange({ ...filter, who: id })}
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
      {children}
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

/**
 * Hardpoint's battle stats from a summary (./totals.ts): the counts, the
 * win tables and your cards. You always move first, so your win rate is
 * the first mover's. Shared by the nightly totals and the raw view.
 */
export default function HardpointTables({
  summary,
  note,
}: HardpointTablesProps) {
  const overdrive: WinRow[] = [
    { key: "you used yours", ...summary.youOverdrive },
    { key: "they used theirs", ...summary.foeOverdrive },
  ].filter((row) => row.games > 0);
  return (
    <>
      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        data-testid="hardpoint-stats"
      >
        <Stat label="Battles" value={summary.games.toLocaleString()} />
        <Stat
          label="Verified"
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

      <p className="text-xs text-gray-600 dark:text-gray-400">{note}</p>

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
        <WinTable title="Overdrive used" rows={overdrive} />
        <WinTable
          title="Their going-second bonus (+1 card, +2 power)"
          rows={summary.bySecond}
        />
      </div>

      <section className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
        <h3 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Your cards
        </h3>
        <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">
          From {summary.verified.toLocaleString()} verified battles. Played:
          battles you played it at least once. ★ a special card.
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
                  <th className={`${HEAD} text-right`}>Played</th>
                  <th className={`${HEAD} text-right`}>Played wins</th>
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
                    <td className="px-2 py-1">
                      {row.card}
                      {isArsenal(row.card) ? " ★" : ""}
                    </td>
                    <td className={CELL}>{row.decks.toLocaleString()}</td>
                    <td className={CELL}>{rate(row.deckWins, row.decks)}</td>
                    <td className={CELL}>{row.played.toLocaleString()}</td>
                    <td className={CELL}>{rate(row.playedWins, row.played)}</td>
                    <td className={CELL}>{row.plays.toLocaleString()}</td>
                    <td className={CELL}>{row.kills.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
