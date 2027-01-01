import { CONSOLE_GAMES, KINDS, type Kind } from "./catalog";
import type { ReleaseLine, ShelfGame } from "./shelf";

const words = (query: string) =>
  query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w !== "");

const hasAll = (text: string, query: readonly string[]) =>
  query.every((w) => text.includes(w));

/** The games of a kind whose words hold every word looked for. */
export function findGames(
  shelf: readonly ShelfGame[],
  query: string,
  kind: Kind | null
): ShelfGame[] {
  const wanted = words(query);
  return shelf.filter((game) => {
    const extra = CONSOLE_GAMES[game.id];
    if (kind && !extra?.kinds.includes(kind)) return false;
    const text = [
      game.name,
      game.id,
      game.tagline,
      game.description,
      extra?.words,
      ...(extra?.kinds.map((k) => KINDS[k]) ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return hasAll(text, wanted);
  });
}

/**
 * Things inside the games: every release whose title holds the words, newest
 * first. "Kraken" finds the release that brought it.
 */
export function findReleases(
  releases: readonly ReleaseLine[],
  query: string,
  limit = 12
): ReleaseLine[] {
  const wanted = words(query);
  if (wanted.join("").length < 2) return [];
  return releases
    .filter((r) => hasAll(r.t.toLowerCase(), wanted))
    .slice(0, limit);
}
