import type { Played, PlayedMap } from "./played";
import type { ShelfGame } from "./shelf";

/** How long a new game says it is new. */
const NEW_DAYS = 14;
const DAY_MS = 86_400_000;

/** The games played here, last played first, then the rest as they come. */
export function orderShelf(
  shelf: readonly ShelfGame[],
  played: PlayedMap
): ShelfGame[] {
  return shelf
    .map((game, i) => ({ game, i, at: played[game.id]?.at ?? -1 }))
    .sort((a, b) => b.at - a.at || a.i - b.i)
    .map(({ game }) => game);
}

const release = (version: string) => version.split(".").slice(0, 2).join(".");

/**
 * "Updated": it has had a release with something new in it since it was last
 * played here. "New": it came out lately and hasn't been played. A patch is
 * never worth a mark.
 */
export function markOf(
  game: ShelfGame,
  played: Played | undefined,
  now: number
): "New" | "Updated" | null {
  if (played)
    return played.version && release(played.version) !== release(game.version)
      ? "Updated"
      : null;
  const age = now - Date.parse(`${game.firstDay}T00:00:00Z`);
  return age < NEW_DAYS * DAY_MS ? "New" : null;
}
