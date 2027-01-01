"use client";

import { useEffect, useState } from "react";
import { fetchLiveStats, type LiveStats } from "./statsFeed";

interface YearOfWorkProps {
  /** Every release of every game, from the changelogs at build time. */
  releases: number;
  games: number;
}

const WEEKS = 52;
const BAR = 10;
const DAY_MS = 86_400_000;
const fmt = (n: number) => n.toLocaleString("en-US");

/** A year of building, week by week, live from the GitHub profile's numbers. */
export default function YearOfWork({ releases, games }: YearOfWorkProps) {
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetchLiveStats(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (result) setStats(result);
      else setHasFailed(true);
    });
    return () => controller.abort();
  }, []);

  const weeks = Array.from(
    { length: WEEKS },
    (_, i) => stats?.weeks[stats.weeks.length - WEEKS + i] ?? 0
  );
  const max = Math.max(1, ...weeks);

  const pick = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!stats) return;
    const box = event.currentTarget.getBoundingClientRect();
    const at = Math.floor(((event.clientX - box.left) / box.width) * WEEKS);
    setPicked(Math.min(WEEKS - 1, Math.max(0, at)));
  };

  return (
    <>
      <p className="max-w-[30ch] text-2xl leading-snug font-medium tracking-[-.015em] text-pretty text-term-text sm:text-3xl">
        <strong className="font-bold text-term-fg">{fmt(releases)}</strong> game
        releases across {games} games
        {hasFailed ? (
          "."
        ) : (
          <span
            className={`transition-opacity duration-500 ${stats ? "" : "opacity-0"}`}
          >
            , and{" "}
            <strong className="font-bold text-term-fg tabular-nums">
              {fmt(stats?.contributions ?? 1000)}
            </strong>{" "}
            contributions on GitHub in a year.
          </span>
        )}
      </p>
      {!hasFailed && (
        <figure className="mt-8">
          <svg
            viewBox={`0 0 ${WEEKS * BAR} 100`}
            preserveAspectRatio="none"
            role="img"
            aria-label={
              stats
                ? `GitHub contributions each week for a year, ${fmt(max)} in the busiest`
                : "Loading GitHub contributions"
            }
            onPointerDown={pick}
            onPointerMove={pick}
            onPointerLeave={(event) => {
              // A finger always leaves; the week it picked stays.
              if (event.pointerType === "mouse") setPicked(null);
            }}
            className="h-40 w-full touch-pan-y text-term-accent sm:h-52"
          >
            {weeks.map((count, i) => {
              const height = stats ? Math.max(1.5, (count / max) * 100) : 1.5;
              return (
                <rect
                  key={i}
                  x={i * BAR + 1}
                  y={100 - height}
                  width={BAR - 2}
                  height={height}
                  fill="currentColor"
                  className={`transition-[y,height,opacity] duration-700 motion-reduce:transition-none ${picked === null || picked === i ? "" : "opacity-35"}`}
                />
              );
            })}
          </svg>
          <figcaption className="mt-3 flex min-h-6 justify-between gap-4 text-sm text-term-muted">
            {picked === null ? (
              <>
                <span>A year ago</span>
                <span>This week</span>
              </>
            ) : (
              <span className="text-term-fg">
                {weeksAgo(WEEKS - 1 - picked)}: {fmt(weeks[picked])}{" "}
                {weeks[picked] === 1 ? "contribution" : "contributions"}
              </span>
            )}
          </figcaption>
        </figure>
      )}
    </>
  );
}

/** "This week", or the month and day about that many weeks back. */
function weeksAgo(n: number): string {
  if (n === 0) return "This week";
  const day = new Date(Date.now() - n * 7 * DAY_MS);
  return `Around ${day.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`;
}
