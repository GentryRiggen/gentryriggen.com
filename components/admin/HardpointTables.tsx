import type { ReactNode } from "react";
import { isArsenal } from "@/lib/hardpoint/battle/cards";
import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import {
  RECORD_MODES,
  type RecordMode,
} from "@/lib/hardpoint/telemetry/record";
import { LONGEST } from "@/lib/hardpoint/telemetry/totals";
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
const SELECT =
  "rounded-md border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-700 dark:bg-gray-900";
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

/** Modes whose stored name isn't the game's. */
const MODE_LABELS: Partial<Record<RecordMode, string>> = {
  draft: "scrapyard",
};

/**
 * Scrapyard battles the filters left out (0.96.0): decks drafted from
 * random offers are counted on their own, so they never move the win rates
 * of cards, pairings and commanders played with built decks.
 */
export function ScrapyardNote({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <p
      className="text-sm text-gray-700 dark:text-gray-300"
      data-testid="hardpoint-scrapyard-note"
    >
      {count === 1
        ? "1 Scrapyard battle is counted on its own"
        : `${count.toLocaleString()} Scrapyard battles are counted on their own`}
      : pick the scrapyard mode.
    </p>
  );
}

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
          className={SELECT}
        >
          <option value="all">All builds</option>
          {builds.map((build) => (
            <option key={build} value={build}>
              {build}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        Mode
        <select
          value={filter.mode}
          onChange={(e) =>
            onChange({
              ...filter,
              mode: e.target.value as BattleFilter["mode"],
            })
          }
          className={SELECT}
        >
          <option value="all">All but the Scrapyard</option>
          {RECORD_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {MODE_LABELS[mode] ?? mode}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        You flew
        <select
          value={filter.you}
          onChange={(e) =>
            onChange({ ...filter, you: e.target.value as BattleFilter["you"] })
          }
          className={SELECT}
        >
          <option value="all">Any faction</option>
          {FACTION_IDS.map((faction) => (
            <option key={faction} value={faction}>
              {faction}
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

/** A plain table: the first column text, the rest numbers. */
function Table({
  title,
  caption,
  head,
  rows,
  testId,
}: {
  title: string;
  caption?: string;
  head: string[];
  rows: { key: string; cells: string[] }[];
  testId?: string;
}) {
  return (
    <section className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <h3 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
        {title}
      </h3>
      {caption && (
        <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">
          {caption}
        </p>
      )}
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No battles</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid={testId}>
            <thead>
              <tr>
                {head.map((label, i) => (
                  <th
                    key={label}
                    className={i === 0 ? HEAD : `${HEAD} text-right`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.key}
                  className="border-t border-gray-100 dark:border-gray-800"
                >
                  {row.cells.map((cell, i) =>
                    i === 0 ? (
                      <td key={i} className="px-2 py-1">
                        {cell}
                      </td>
                    ) : (
                      <td key={i} className={CELL}>
                        {cell}
                      </td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const n = (v: number) => v.toLocaleString();
const avg = (sum: number, count: number) =>
  count > 0 ? (sum / count).toFixed(1) : "–";
/** The win rate when held minus when never seen, in points. */
function held(seenWins: number, seen: number, decks: number, deckWins: number) {
  const unseen = decks - seen;
  if (seen === 0 || unseen === 0) return "–";
  const points = (seenWins / seen - (deckWins - seenWins) / unseen) * 100;
  return `${points > 0 ? "+" : ""}${points.toFixed(0)}`;
}

/**
 * Hardpoint's battle stats from a summary (lib/hardpoint/telemetry/
 * totals.ts): the counts, the win tables, battle lengths and both sides'
 * cards. You always move first, so your win rate is the first mover's.
 * Shared by the nightly totals and the raw view. Everything is text.
 */
export default function HardpointTables({
  summary,
  note,
}: HardpointTablesProps) {
  const overdrive = [
    { key: "you", ...summary.youOverdrive },
    { key: "them", ...summary.foeOverdrive },
  ];
  return (
    <>
      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        data-testid="hardpoint-stats"
      >
        <Stat label="Battles" value={n(summary.games)} />
        <Stat
          label="Verified"
          value={`${n(summary.verified)} / ${n(summary.games)}`}
        />
        <Stat label="Failed replay" value={n(summary.failed)} />
        <Stat label="Unverified" value={n(summary.unverified)} />
        <Stat
          label="Device claims it replays"
          value={`${n(summary.claimedOk)} / ${n(summary.games)}`}
        />
        <Stat label="Mine (claimed)" value={n(summary.owner)} />
        <Stat
          label="You win (first to move)"
          value={rate(summary.wins, summary.verified)}
        />
        <Stat
          label="Given up"
          value={`${n(summary.givenUp)} (${rate(summary.givenUp, summary.verified)})`}
        />
        <Stat
          label="Average rounds"
          value={
            summary.averageRounds === null
              ? "–"
              : summary.averageRounds.toFixed(1)
          }
        />
        <Stat
          label="Winner's hull left"
          value={
            summary.averageMargin === null
              ? "–"
              : summary.averageMargin.toFixed(1)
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
        <WinTable
          title="By rank (ranked, duels and the Scrapyard)"
          rows={summary.byRank}
        />
        <WinTable title="By mode" rows={summary.byMode} />
        <WinTable
          title="By your deck (starter, own or drafted)"
          rows={summary.byDeck}
        />
        <WinTable title="By build" rows={summary.byBuild} />
        <Table
          title="Overdrive"
          caption="Woke: battles that side reached half hull. Used: of those, battles it used it."
          head={["Side", "Woke", "Used", "Used of woke", "Your wins when used"]}
          rows={overdrive
            .filter((row) => row.ready > 0)
            .map((row) => ({
              key: row.key,
              cells: [
                row.key,
                n(row.ready),
                n(row.games),
                rate(row.games, row.ready),
                rate(row.wins, row.games),
              ],
            }))}
        />
      </div>

      <Table
        title="Battle length"
        head={["Rounds", "Battles", "Your wins", "Given up"]}
        rows={summary.lengths.map((row) => ({
          key: String(row.rounds),
          cells: [
            row.rounds >= LONGEST ? `${LONGEST}+` : String(row.rounds),
            n(row.games),
            rate(row.wins, row.games),
            n(row.givenUp),
          ],
        }))}
      />

      <Table
        title="Your cards"
        caption={`From ${n(summary.verified)} verified battles; win rates are yours. Opening: in your first hand. Held: in your hand at any point. Held v unseen: your win rate when you held it minus when it stayed in the deck, in points (the card's own effect). ★ a special card.`}
        testId="hardpoint-cards"
        head={[
          "Card",
          "In decks",
          "Deck wins",
          "Opening wins",
          "Held wins",
          "Held v unseen",
          "Played",
          "Played wins",
          "First round",
          "Plays",
          "Kills",
        ]}
        rows={summary.cards.map((c) => ({
          key: c.card,
          cells: [
            `${c.card}${isArsenal(c.card) ? " ★" : ""}`,
            n(c.decks),
            rate(c.deckWins, c.decks),
            rate(c.openingWins, c.opening),
            rate(c.seenWins, c.seen),
            held(c.seenWins, c.seen, c.decks, c.deckWins),
            n(c.played),
            rate(c.playedWins, c.played),
            avg(c.firstRound, c.played),
            n(c.plays),
            n(c.kills),
          ],
        }))}
      />

      <Table
        title="Their cards"
        caption="Cards in your opponents' decks; win rates are still yours, so lower means the card did well against you."
        testId="hardpoint-foe-cards"
        head={[
          "Card",
          "In decks",
          "Your wins",
          "Played",
          "Your wins when played",
        ]}
        rows={summary.foeCards.map((c) => ({
          key: c.card,
          cells: [
            `${c.card}${isArsenal(c.card) ? " ★" : ""}`,
            n(c.decks),
            rate(c.deckWins, c.decks),
            n(c.played),
            rate(c.playedWins, c.played),
          ],
        }))}
      />
    </>
  );
}
