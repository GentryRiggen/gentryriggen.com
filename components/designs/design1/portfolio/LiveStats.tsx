"use client";

import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { ShippedRelease } from "../releases";
import { fetchLiveStats, type LiveStats as Stats } from "./statsFeed";

interface LiveStatsProps {
  /** Every release of every game, from the changelogs at build time. */
  releases: number;
  games: number;
  latest?: ShippedRelease;
}

const COUNT_MS = 1200;

/** Counts up to `target` once it is known (instantly with reduced motion). */
function useCountUp(target: number | null, reducedMotion: boolean) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (target === null) return;
    if (reducedMotion) {
      const id = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS);
      setShown(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [target, reducedMotion]);
  return target === null ? null : shown;
}

const fmt = (n: number) => n.toLocaleString("en-US");

export default function LiveStats({ releases, games, latest }: LiveStatsProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchLiveStats(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (result) setStats(result);
      else setFailed(true);
    });
    return () => controller.abort();
  }, []);

  const contributions = useCountUp(stats?.contributions ?? null, reducedMotion);
  const releasesShown = useCountUp(releases, reducedMotion);
  const gamesShown = useCountUp(games, reducedMotion);

  const tiles = [
    ...(failed
      ? []
      : [
          {
            value: contributions === null ? "—" : fmt(contributions),
            label: "contributions",
            sub: "last 12 months",
          },
        ]),
    {
      value: fmt(releasesShown ?? 0),
      label: "game releases",
      sub: "and counting",
    },
    {
      value: fmt(gamesShown ?? 0),
      label: "games live",
      sub: "built for my boys",
    },
  ];

  const weeks = stats?.weeks ?? [];
  const max = Math.max(1, ...weeks);
  const barW = 10;

  return (
    <div className="overflow-hidden rounded-2xl border border-term-border bg-term-bg p-6 font-mono sm:p-8">
      <dl className="grid gap-6 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label}>
            <dt className="sr-only">{tile.label}</dt>
            <dd className="text-4xl font-bold text-term-ok tabular-nums sm:text-5xl">
              {tile.value}
            </dd>
            <dd className="mt-2 text-sm text-term-text">{tile.label}</dd>
            <dd className="text-xs text-term-faint">{tile.sub}</dd>
          </div>
        ))}
      </dl>

      {!failed && (
        <figure className="mt-8">
          <svg
            viewBox={`0 0 ${52 * barW} 100`}
            preserveAspectRatio="none"
            className="h-24 w-full text-term-ok sm:h-32"
            role="img"
            aria-label={
              stats
                ? `Weekly contributions over the last year, peaking at ${fmt(max)} in a week`
                : "Loading weekly contributions"
            }
          >
            {Array.from({ length: 52 }, (_, i) => {
              const v = weeks[weeks.length - 52 + i] ?? 0;
              const h = stats ? Math.max(2, (v / max) * 100) : 2;
              return (
                <rect
                  key={i}
                  x={i * barW + 1}
                  y={100 - h}
                  width={barW - 2}
                  height={h}
                  rx={1.5}
                  fill="currentColor"
                  className={`origin-bottom transition-all duration-700 motion-reduce:transition-none ${stats ? "opacity-90" : "opacity-20"}`}
                />
              );
            })}
          </svg>
          <figcaption className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-term-faint">
            <span>contributions by week, last 12 months</span>
            <span>live from the nightly job that draws my GitHub profile</span>
          </figcaption>
        </figure>
      )}

      {latest && (
        <p className="mt-6 border-t border-term-border pt-5 text-sm text-term-text">
          <span className="text-term-key">$</span> ./ship --latest{" "}
          <span className="text-term-ok">✓</span>{" "}
          <span className="text-term-fg">
            {latest.gameName} {latest.version}
          </span>{" "}
          · {latest.title} ·{" "}
          <a
            href={latest.href}
            className="text-term-link underline decoration-term-link/40 underline-offset-4 hover:decoration-term-link"
          >
            changelog
          </a>
        </p>
      )}
    </div>
  );
}
