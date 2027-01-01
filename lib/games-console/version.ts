import { GAMES } from "@/components/designs/design1/games";

/**
 * Changes with every release of every game, so a console left open (or
 * pinned to a home screen) knows it is out of date. Nobody bumps it.
 */
export const CONSOLE_VERSION = GAMES.map((g) => `${g.id}@${g.version}`).join(
  " "
);
