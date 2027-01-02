/**
 * Every game's clean picture (no buttons, no words), for the shared menu,
 * the What's new pages and the games console. Shot by
 * scripts/game-covers.mjs; cached for a year, so a changed picture needs a
 * new COVER_VERSION, or its own new name in RETAKEN.
 */
export const COVER_VERSION = 1;

/** One game's picture taken again, under a name no browser has kept. */
const RETAKEN: Readonly<Record<string, string>> = {
  tattletale: "tattletale-2",
};
const nameOf = (slug: string): string => RETAKEN[slug] ?? slug;

export const coverUrl = (slug: string): string =>
  `/game-covers/v${COVER_VERSION}/${nameOf(slug)}.webp`;

/** The same picture, 1440x900: the whole screen of the games console. */
export const wideCoverUrl = (slug: string): string =>
  `/game-covers/v${COVER_VERSION}/wide/${nameOf(slug)}.webp`;
