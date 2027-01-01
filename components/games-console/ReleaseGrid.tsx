"use client";

import { useMemo, useState } from "react";
import type { ReleaseLine, ShelfGame } from "@/lib/games-console/shelf";
import {
  releaseWeeks,
  SHADE_FROM,
  shadeOf,
  shortDay,
} from "@/lib/games-console/weeks";

interface ReleaseGridProps {
  games: readonly ShelfGame[];
  releases: readonly ReleaseLine[];
}

/** One blue, from the page's black up to bright (no release: barely there). */
const SHADES = [
  "bg-white/[.06]",
  "bg-[#1b4470]",
  "bg-[#2a6cae]",
  "bg-[#4c9be6]",
  "bg-[#a3d1ff]",
];

const plural = (n: number) => `${n} ${n === 1 ? "release" : "releases"}`;

/** Releases per game per week: when each game was born, and its busy weeks. */
export default function ReleaseGrid({ games, releases }: ReleaseGridProps) {
  const { starts, counts } = useMemo(() => releaseWeeks(releases), [releases]);
  const [at, setAt] = useState<{ game: string; week: number } | null>(null);
  // The game that started first at the top, so the shape reads as a staircase.
  const rows = [...games].sort((a, b) => a.firstDay.localeCompare(b.firstDay));
  const picked = at && rows.find((g) => g.id === at.game);

  const pick = (event: React.PointerEvent) => {
    // A touch belongs to the square it began on: ask what is under it now.
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const square = under?.closest<HTMLElement>("[data-square]");
    if (!square) return;
    const [game, week] = (square.dataset.square ?? "").split(" ");
    if (at?.game !== game || at.week !== Number(week))
      setAt({ game, week: Number(week) });
  };

  return (
    <figure
      className="mt-7"
      // A finger always leaves; what it picked stays.
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setAt(null);
      }}
    >
      <figcaption className="min-h-6 text-base text-white/80">
        {picked && at ? (
          <>
            <span className="font-semibold text-white">{picked.name}</span>,
            week of {shortDay(starts[at.week])}:{" "}
            {plural(counts[at.game]?.[at.week] ?? 0)}
          </>
        ) : (
          "Releases by week. Pick a square."
        )}
      </figcaption>
      <table
        // A finger can run along the squares too.
        onPointerDown={pick}
        onPointerMove={pick}
        className="mt-3 w-full touch-pan-y table-fixed border-separate border-spacing-[2px] sm:border-spacing-[3px]"
      >
        <thead>
          <tr>
            <th scope="col" className="w-28 sm:w-40">
              <span className="sr-only">Game</span>
            </th>
            {starts.map((start, i) => (
              <th key={start} scope="col" className="relative h-6 p-0">
                <span className="sr-only">Week of {shortDay(start)}</span>
                {(i === 0 || isNewMonth(starts[i - 1], start)) && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-0 text-xs font-normal whitespace-nowrap text-white/60"
                  >
                    {month(start)}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((game) => (
            <tr key={game.id}>
              <th
                scope="row"
                className="truncate pr-2 text-left text-sm font-medium text-white/85 sm:text-[15px]"
              >
                {game.name}
              </th>
              {starts.map((start, week) => {
                const count = counts[game.id]?.[week] ?? 0;
                const isOn = at?.game === game.id && at.week === week;
                return (
                  <td
                    key={start}
                    data-square={`${game.id} ${week}`}
                    className={`h-7 rounded-[4px] p-0 sm:h-8 ${SHADES[shadeOf(count)]} ${isOn ? "outline-2 outline-white" : ""}`}
                  >
                    <span className="sr-only">{count}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div
        aria-hidden="true"
        className="mt-3 flex items-center justify-end gap-3.5 text-sm text-white/65"
      >
        {SHADES.map((shade, i) => (
          <span key={shade} className="flex items-center gap-1.5">
            <i className={`size-4 rounded-[3px] ${shade}`} />
            {i === 0
              ? "None"
              : `${SHADE_FROM[i - 1]}${i === SHADES.length - 1 ? " or more" : "+"}`}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** The month most of a week is in (its Thursday's). */
const month = (ms: number) =>
  new Date(ms + 3 * 86_400_000).toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
const isNewMonth = (a: number, b: number) => month(a) !== month(b);
