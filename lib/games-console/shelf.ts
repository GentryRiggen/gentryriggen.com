/**
 * The console's shelf: every game on the site with its news, worked out from
 * GAMES and the changelogs when the site is built. Server only (the
 * changelogs are big); the page gets `ShelfGame`s, and the whole list of
 * releases is its own file, fetched when it is wanted
 * (app/games/releases.json).
 */
import { CHANGELOGS } from "@/components/designs/design1/changelogs";
import { GAMES } from "@/components/designs/design1/games";
import { GAME_CARDS } from "@/components/designs/design1/portfolio/games";

export interface ShelfGame {
  id: string;
  name: string;
  tagline: string;
  description: string;
  href: string;
  version: string;
  /** ISO days. */
  firstDay: string;
  latestDay: string;
  /** The newest release that says something (not a patch). */
  news: string;
  releases: number;
}

/** One release, kept short: there are hundreds. */
export interface ReleaseLine {
  /** The game's id. */
  g: string;
  v: string;
  /** ISO day. */
  d: string;
  t: string;
}

const isPatch = (version: string) => !version.endsWith(".0");

/** Every game, the one with the newest release first. */
export function buildShelf(): ShelfGame[] {
  return GAMES.map((game) => {
    const log = CHANGELOGS[game.id] ?? [];
    const days = log.map((e) => e.date).sort();
    return {
      id: game.id,
      name: game.name,
      tagline: game.tagline,
      description: GAME_CARDS[game.id]?.description ?? game.tagline,
      href: game.href,
      version: game.version,
      firstDay: days[0] ?? "",
      latestDay: days[days.length - 1] ?? "",
      news: (log.find((e) => !isPatch(e.version)) ?? log[0])?.title ?? "",
      releases: log.length,
    };
  }).sort((a, b) => b.latestDay.localeCompare(a.latestDay));
}

/** Every release of every game, newest first. */
export function buildReleases(): ReleaseLine[] {
  return GAMES.flatMap((game) =>
    (CHANGELOGS[game.id] ?? []).map((e) => ({
      g: game.id,
      v: e.version,
      d: e.date,
      t: e.title,
    }))
  ).sort((a, b) => b.d.localeCompare(a.d));
}
