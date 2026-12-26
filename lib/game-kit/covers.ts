/**
 * Every game's clean picture (no buttons, no words), for the shared menu and
 * the What's new pages. Shot by scripts/game-covers.mjs; cached for a year,
 * so a changed picture needs a new COVER_VERSION.
 */
export const COVER_VERSION = 1;

export const coverUrl = (slug: string): string =>
  `/game-covers/v${COVER_VERSION}/${slug}.webp`;
