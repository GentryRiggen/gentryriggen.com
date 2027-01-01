"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Cover from "@/components/game-kit/menu/Cover";
import { KINDS, type Kind } from "@/lib/games-console/catalog";
import { findGames, findReleases } from "@/lib/games-console/search";
import type { ReleaseLine, ShelfGame } from "@/lib/games-console/shelf";
import { shortDay } from "@/lib/games-console/weeks";
import { sentence } from "./Hero";
import Mark from "./Mark";
import { FOCUS, PAGE } from "./styles";
import type { ShelfEntry } from "./useShelf";

interface LibraryProps {
  entries: readonly ShelfEntry[];
  releases: readonly ReleaseLine[] | null;
  query: string;
  onQuery: (query: string) => void;
  /** Opened with "/": the search box is ready to type in. */
  isSearching: boolean;
  onLaunch: (id: string) => void;
}

const KIND_IDS = Object.keys(KINDS) as Kind[];

/** Every game at once, with search and the kinds of thing you can do. */
export default function Library({
  entries,
  releases,
  query,
  onQuery,
  isSearching,
  onLaunch,
}: LibraryProps) {
  const [kind, setKind] = useState<Kind | null>(null);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (isSearching) box.current?.focus();
  }, [isSearching]);

  const games = entries.map((e) => e.game);
  const found = new Set(findGames(games, query, kind).map((g) => g.id));
  const shown = entries.filter((e) => found.has(e.game.id));
  const inside = findReleases(releases ?? [], query);
  const names = new Map(games.map((g) => [g.id, g]));

  return (
    <div className={PAGE}>
      <h1 className="sr-only">All games</h1>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <label className="relative block lg:w-96">
          <span className="sr-only">Search the games</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-white/60"
          />
          <input
            ref={box}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Try kraken, ladybug or moon"
            className={`h-13 w-full rounded-full bg-white/12 pr-12 pl-12 text-lg text-white placeholder:text-white/55 ${FOCUS}`}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                onQuery("");
                box.current?.focus();
              }}
              className={`absolute top-1 right-1 flex size-11 items-center justify-center rounded-full text-white/70 hover:text-white ${FOCUS}`}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </label>
        <div
          role="group"
          aria-label="Kind of game"
          className="flex flex-wrap gap-2"
        >
          {[null, ...KIND_IDS].map((k) => (
            <button
              key={k ?? "any"}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={`min-h-11 rounded-full px-4 text-[15px] font-medium transition-colors ${FOCUS} ${
                kind === k
                  ? "bg-white text-[#0b0d10]"
                  : "bg-white/10 text-white/85 hover:bg-white/20"
              }`}
            >
              {k ? KINDS[k] : "Everything"}
            </button>
          ))}
        </div>
      </div>

      {shown.length > 0 && (
        <ul
          data-testid="console-library"
          className="mt-7 grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-6 lg:grid-cols-3 short:grid-cols-3"
        >
          {shown.map((entry) => (
            <LibraryCard
              key={entry.game.id}
              entry={entry}
              onLaunch={onLaunch}
            />
          ))}
        </ul>
      )}

      {inside.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-white">Inside the games</h2>
          <ul className="mt-3 divide-y divide-white/10">
            {inside.map((line) => (
              <InsideRow key={`${line.g}${line.v}`} line={line} names={names} />
            ))}
          </ul>
        </section>
      )}

      {shown.length === 0 && inside.length === 0 && (
        <p className="mt-10 max-w-md text-lg leading-relaxed text-white/80">
          {releases === null && query
            ? "Looking…"
            : `Nothing here matches${query ? ` “${query}”` : ""}${kind ? ` in ${KINDS[kind]}` : ""}. Try a shorter word, or `}
          {(releases !== null || !query) && (
            <button
              type="button"
              onClick={() => {
                onQuery("");
                setKind(null);
              }}
              className={`font-semibold text-white underline underline-offset-4 ${FOCUS}`}
            >
              show everything
            </button>
          )}
        </p>
      )}
    </div>
  );
}

interface LibraryCardProps {
  entry: ShelfEntry;
  onLaunch: (id: string) => void;
}

function LibraryCard({ entry, onLaunch }: LibraryCardProps) {
  const { game, mark } = entry;
  return (
    <li>
      <a
        href={game.href}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          onLaunch(game.id);
        }}
        className={`group block rounded-2xl ${FOCUS}`}
      >
        <span className="relative block overflow-hidden rounded-2xl ring-1 ring-white/15 transition-shadow group-hover:ring-2 group-hover:ring-white/80">
          <Cover
            slug={game.id}
            className="aspect-[8/5] w-full bg-white/10 object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />
          {mark && <Mark mark={mark} />}
        </span>
        <span className="mt-3 block text-lg leading-tight font-semibold text-white">
          {game.name}
        </span>
        <span className="mt-1 block text-[15px] leading-snug text-white/75">
          {sentence(game.tagline)}
        </span>
        <span className="mt-1 block text-sm text-white/55">
          Updated {shortDay(game.latestDay)}
        </span>
      </a>
    </li>
  );
}

interface InsideRowProps {
  line: ReleaseLine;
  names: ReadonlyMap<string, ShelfGame>;
}

/** One release that answers the search. */
function InsideRow({ line, names }: InsideRowProps) {
  const game = names.get(line.g);
  if (!game) return null;
  return (
    <li>
      <a
        href={game.href}
        className={`flex min-h-14 items-center gap-4 py-2 ${FOCUS}`}
      >
        <Cover
          slug={game.id}
          className="aspect-[8/5] w-16 shrink-0 rounded-md object-cover"
        />
        <span className="min-w-0 flex-1">
          <span className="block leading-snug text-white">{line.t}</span>
          <span className="block text-sm text-white/60">
            {game.name}, {shortDay(line.d)}
          </span>
        </span>
      </a>
    </li>
  );
}
