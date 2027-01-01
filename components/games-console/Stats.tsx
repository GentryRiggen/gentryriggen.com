"use client";

import { useEffect, useState } from "react";
import Cover from "@/components/game-kit/menu/Cover";
import { progressOf, type Figure } from "@/lib/games-console/progress";
import type { ReleaseLine } from "@/lib/games-console/shelf";
import { daysBetween, shortDay } from "@/lib/games-console/weeks";
import { figureLabel, figureText } from "./Hero";
import ReleaseGrid from "./ReleaseGrid";
import { FOCUS, PAGE } from "./styles";
import type { ShelfEntry } from "./useShelf";

interface StatsProps {
  entries: readonly ShelfEntry[];
  releases: readonly ReleaseLine[] | null;
}

const NEWEST = 10;

/** Your play on this device, then how the games have grown. */
export default function Stats({ entries, releases }: StatsProps) {
  const games = entries.map((e) => e.game);
  const total = games.reduce((n, g) => n + g.releases, 0);
  const first = games.map((g) => g.firstDay).sort()[0];
  const last = games
    .map((g) => g.latestDay)
    .sort()
    .reverse()[0];
  const days = daysBetween(first, last) + 1;
  const names = new Map(games.map((g) => [g.id, g]));

  return (
    <div className={PAGE}>
      <h1 className="sr-only">Stats</h1>
      <YourPlay entries={entries} />

      <section>
        <h2 className="text-2xl font-semibold text-balance text-white sm:text-3xl">
          {games.length} games, {total.toLocaleString("en-US")} releases,{" "}
          {days.toLocaleString("en-US")} days
        </h2>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-white/75">
          Built by Gentry and a crew of AI agents since {shortDay(first)},
          mostly for two boys who report the bugs in person. That is a release
          about every {Math.max(1, Math.round((days * 24) / total))} hours.
        </p>
        {releases && releases.length > 0 && (
          <ReleaseGrid games={games} releases={releases} />
        )}
      </section>

      {releases && releases.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-white">Just shipped</h2>
          <ol className="mt-3 divide-y divide-white/10">
            {releases.slice(0, NEWEST).map((line) => {
              const game = names.get(line.g);
              return game ? (
                <li key={`${line.g}${line.v}`}>
                  <a
                    href={`${game.href}/versions`}
                    className={`flex min-h-14 items-center gap-4 py-2 ${FOCUS}`}
                  >
                    <Cover
                      slug={game.id}
                      className="aspect-[8/5] w-16 shrink-0 rounded-md object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug text-white">
                        {line.t}
                      </span>
                      <span className="block text-sm text-white/60">
                        {game.name} {line.v}, {shortDay(line.d)}
                      </span>
                    </span>
                  </a>
                </li>
              ) : null;
            })}
          </ol>
        </section>
      )}
    </div>
  );
}

/** Nothing at all until a game has been played here. */
function YourPlay({ entries }: { entries: readonly ShelfEntry[] }) {
  const [figures, setFigures] = useState<Record<string, Figure[]>>({});
  const ids = entries
    .filter((e) => e.isPlayed)
    .map((e) => e.game.id)
    .join(" ");

  useEffect(() => {
    let isGone = false;
    for (const id of ids.split(" ").filter(Boolean))
      void progressOf(id, localStorage).then((found) => {
        if (!isGone) setFigures((all) => ({ ...all, [id]: found }));
      });
    return () => {
      isGone = true;
    };
  }, [ids]);

  const rows = entries.filter((e) => (figures[e.game.id]?.length ?? 0) > 0);
  if (rows.length === 0) return null;
  return (
    <section className="mb-14">
      <h2 className="text-2xl font-semibold text-white sm:text-3xl">
        Your games
      </h2>
      <p className="mt-2 text-base text-white/75">
        Read from this device.{" "}
        <a
          href="/account"
          className={`font-medium text-white underline underline-offset-4 ${FOCUS}`}
        >
          Your account
        </a>{" "}
        takes them to any other.
      </p>
      <ul className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {rows.map(({ game }) => (
          <li key={game.id} className="flex gap-4">
            <Cover
              slug={game.id}
              className="aspect-[8/5] h-18 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <h3 className="font-semibold text-white">{game.name}</h3>
              <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-0.5">
                {figures[game.id].map((f) => (
                  <div key={f.label} className="flex items-baseline gap-1.5">
                    <dt className="order-2 text-sm text-white/65">
                      {figureLabel(f)}
                    </dt>
                    <dd className="text-lg font-semibold text-white tabular-nums">
                      {figureText(f.value)}
                      {f.of !== undefined && (
                        <span className="text-sm font-normal text-white/60">
                          {" "}
                          of {f.of}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
