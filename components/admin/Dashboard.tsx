"use client";

import { useEffect, useMemo, useState } from "react";
import { summarize } from "@/lib/analytics/aggregate";
import { SITES, type PageviewDoc, type Site } from "@/lib/analytics/types";
import type { GameEvent } from "@/lib/analytics/gameEvents";
import type { BattleRecord } from "@/lib/hardpoint/telemetry/record";
import type { DayStats } from "@/lib/hardpoint/telemetry/rollup";
import {
  fetchGameEvents,
  fetchHardpointBattles,
  fetchHardpointStats,
  fetchPageviews,
  HARDPOINT_BATTLES_PER_DAY,
} from "@/lib/firebase/client";
import DuelDeckAdmin from "./DuelDeckAdmin";
import GamesView from "./GamesView";
import HardpointTotals from "./HardpointTotals";
import HardpointView from "./HardpointView";
import SeasonBoardAdmin from "./SeasonBoardAdmin";
import SummaryView from "./SummaryView";

type Tab = "overview" | Site | "games" | "hardpoint";
type Range = 7 | 30 | 90;
/** The Hardpoint tab's source: the nightly totals, or raw records. */
type HardpointSource = "totals" | "raw";

const SITE_LABELS: Record<Site, string> = {
  home: "Home (/)",
  "ship-builder": "Ship Builder",
  "plane-builder": "Plane Builder",
  "planet-smasher": "Planet Smasher",
  "ever-onward": "Ever Onward",
  flamelings: "Flamelings",
  shipwreck: "Shipwreck",
  "bug-safari": "Bug Safari",
};
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  ...SITES.map((site) => ({ id: site, label: SITE_LABELS[site] })),
  { id: "games", label: "Games" },
  { id: "hardpoint", label: "Hardpoint" },
];
const RANGES: Range[] = [7, 30, 90];
const DAY_MS = 86_400_000;

/** A short, safe-to-show reason for a failed load (this page is admin-only). */
function describeError(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const { code, message } = error as { code?: unknown; message?: unknown };
    if (typeof code === "string") return code;
    if (typeof message === "string") return message.slice(0, 200);
  }
  return "unknown error";
}

interface LoadedGames {
  days: Range;
  events: GameEvent[];
  truncated: boolean;
  error: string | null;
}

interface LoadedBattles {
  days: Range;
  records: BattleRecord[];
  cappedDays: string[];
  skipped: number;
  error: string | null;
}

interface LoadedStats {
  days: Range;
  stats: DayStats[];
  skipped: number;
  error: string | null;
}

interface Loaded {
  days: Range;
  docs: PageviewDoc[];
  truncated: boolean;
  /** Why loading failed (Firebase error code or message), else null. */
  error: string | null;
  /** When the data was fetched; the summary windows end on this day. */
  at: Date;
}

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const [days, setDays] = useState<Range>(7);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [games, setGames] = useState<LoadedGames | null>(null);
  const [battles, setBattles] = useState<LoadedBattles | null>(null);
  const [stats, setStats] = useState<LoadedStats | null>(null);
  const [hpSource, setHpSource] = useState<HardpointSource>("totals");
  /** Tabs with data of their own: no pageview summary below them. */
  const isPageviews = tab !== "games" && tab !== "hardpoint";

  useEffect(() => {
    let cancelled = false;
    // Two windows (current + previous) plus a day of slack for UTC rounding.
    const since = Date.now() - (2 * days + 1) * DAY_MS;
    fetchPageviews(since)
      .then((result) => {
        if (!cancelled) {
          setLoaded({ days, ...result, error: null, at: new Date() });
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load analytics", error);
        if (!cancelled) {
          setLoaded({
            days,
            docs: [],
            truncated: false,
            error: describeError(error),
            at: new Date(),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  // Gameplay events load only once the Games tab is opened (and per range).
  useEffect(() => {
    if (tab !== "games") return;
    let cancelled = false;
    fetchGameEvents(days)
      .then((result) => {
        if (!cancelled) setGames({ days, ...result, error: null });
      })
      .catch((error: unknown) => {
        console.error("Failed to load game events", error);
        if (!cancelled) {
          setGames({
            days,
            events: [],
            truncated: false,
            error: describeError(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab, days]);

  // Hardpoint's nightly totals load only once its tab is opened...
  useEffect(() => {
    if (tab !== "hardpoint" || hpSource !== "totals") return;
    let cancelled = false;
    fetchHardpointStats(days)
      .then((result) => {
        if (!cancelled) {
          setStats({
            days,
            stats: result.days,
            skipped: result.skipped,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load Hardpoint totals", error);
        if (!cancelled) {
          setStats({
            days,
            stats: [],
            skipped: 0,
            error: describeError(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab, hpSource, days]);

  // ...and its raw battle records only when asked for.
  useEffect(() => {
    if (tab !== "hardpoint" || hpSource !== "raw") return;
    let cancelled = false;
    fetchHardpointBattles(days)
      .then((result) => {
        if (!cancelled) setBattles({ days, ...result, error: null });
      })
      .catch((error: unknown) => {
        console.error("Failed to load Hardpoint battles", error);
        if (!cancelled) {
          setBattles({
            days,
            records: [],
            cappedDays: [],
            skipped: 0,
            error: describeError(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab, hpSource, days]);

  const currentGames = games !== null && games.days === days ? games : null;
  const currentBattles =
    battles !== null && battles.days === days ? battles : null;
  const currentStats = stats !== null && stats.days === days ? stats : null;
  const isRaw = tab === "hardpoint" && hpSource === "raw";

  // Data for a different range is stale: treat it as still loading.
  const current = loaded !== null && loaded.days === days ? loaded : null;
  const summaries = useMemo(() => {
    if (!current || current.error) return null;
    const options = { days: current.days, now: current.at };
    const bySite = Object.fromEntries(
      SITES.map((site) => [site, summarize(current.docs, { site, ...options })])
    ) as Record<Site, ReturnType<typeof summarize>>;
    return {
      all: summarize(current.docs, { site: "all", ...options }),
      ...bySite,
    };
  }, [current]);

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-4 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Site" className="flex gap-1">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={
                tab === id
                  ? "rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white dark:bg-blue-500"
                  : "rounded-md px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              }
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={days === range}
              onClick={() => setDays(range)}
              className={
                days === range
                  ? "rounded-md border border-blue-600 px-3 py-1.5 text-sm text-blue-700 dark:border-blue-400 dark:text-blue-300"
                  : "rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              }
            >
              {range} days
            </button>
          ))}
        </div>
      </div>

      {tab === "games" && !currentGames && (
        <p className="text-gray-600 dark:text-gray-400">Loading…</p>
      )}
      {tab === "games" && currentGames?.error && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          Couldn&apos;t load game events ({currentGames.error}).
        </p>
      )}
      {tab === "games" && currentGames?.truncated && (
        <p className="text-amber-700 dark:text-amber-400">
          Showing the newest events only; older events are missing for this
          range.
        </p>
      )}
      {tab === "games" && currentGames && !currentGames.error && (
        <GamesView events={currentGames.events} />
      )}
      {tab === "hardpoint" && (
        <div role="group" aria-label="Hardpoint source" className="flex gap-1">
          {(
            [
              ["totals", "Nightly totals"],
              ["raw", "Raw battles"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={hpSource === id}
              onClick={() => setHpSource(id)}
              className={
                hpSource === id
                  ? "rounded-md border border-blue-600 px-3 py-1 text-sm text-blue-700 dark:border-blue-400 dark:text-blue-300"
                  : "rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              }
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {tab === "hardpoint" && hpSource === "totals" && !currentStats && (
        <p className="text-gray-600 dark:text-gray-400">Loading…</p>
      )}
      {tab === "hardpoint" && hpSource === "totals" && currentStats?.error && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          Couldn&apos;t load Hardpoint totals ({currentStats.error}).
        </p>
      )}
      {tab === "hardpoint" &&
        hpSource === "totals" &&
        currentStats &&
        !currentStats.error && (
          <HardpointTotals
            days={currentStats.stats}
            range={currentStats.days}
            skipped={currentStats.skipped}
          />
        )}
      {isRaw && !currentBattles && (
        <p className="text-gray-600 dark:text-gray-400">Loading…</p>
      )}
      {isRaw && currentBattles?.error && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          Couldn&apos;t load Hardpoint battles ({currentBattles.error}).
        </p>
      )}
      {isRaw && currentBattles && currentBattles.cappedDays.length > 0 && (
        <p className="text-amber-700 dark:text-amber-400">
          These days hit the cap of {HARDPOINT_BATTLES_PER_DAY.toLocaleString()}{" "}
          battles read a day, so some of their battles are missing:{" "}
          {currentBattles.cappedDays.join(", ")}.
        </p>
      )}
      {isRaw && (currentBattles?.skipped ?? 0) > 0 && (
        <p className="text-amber-700 dark:text-amber-400">
          {currentBattles?.skipped.toLocaleString()} records didn&apos;t parse
          and are left out.
        </p>
      )}
      {isRaw && currentBattles && !currentBattles.error && (
        <HardpointView records={currentBattles.records} />
      )}
      {isPageviews && !current && (
        <p className="text-gray-600 dark:text-gray-400">Loading…</p>
      )}
      {isPageviews && current?.error && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          Couldn&apos;t load analytics ({current.error}). Check that you are
          signed in as the admin and that Firestore is set up.
        </p>
      )}
      {isPageviews && current?.truncated && (
        <p className="text-amber-700 dark:text-amber-400">
          Showing the newest views only; older views are missing for this range,
          so the change figures are hidden.
        </p>
      )}
      {summaries && tab === "overview" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {SITES.map((site) => (
              <section
                key={site}
                className="rounded-lg border border-gray-200 p-4 dark:border-gray-800"
              >
                <h2 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {SITE_LABELS[site]}
                </h2>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {summaries[site].totals.views.toLocaleString()}{" "}
                  <span className="text-sm font-normal text-gray-600 dark:text-gray-400">
                    views · {summaries[site].totals.visitors.toLocaleString()}{" "}
                    visitors
                  </span>
                </p>
              </section>
            ))}
          </div>
          <SummaryView
            summary={summaries.all}
            comparable={!current?.truncated}
          />
        </div>
      )}
      {summaries && isPageviews && tab !== "overview" && (
        <SummaryView
          summary={summaries[tab]}
          comparable={!current?.truncated}
        />
      )}
      <SeasonBoardAdmin game="plane" />
      <SeasonBoardAdmin game="ship" />
      <DuelDeckAdmin />
    </main>
  );
}
