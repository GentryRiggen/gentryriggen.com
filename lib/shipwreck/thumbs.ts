import { SHIP_IDS } from "./ships";
import type { ShipId } from "./ships/types";

/**
 * Each ship's picture (1.64): her own 3D model in her real paint, from the
 * same three-quarter bow view, made by `scripts/shipwreck-thumbs.mjs`
 * (`npm run shipwreck:thumbs`). The folder is versioned because the files
 * are cached for a year: bump `THUMB_VERSION` (here only) when the pictures
 * already there change, and leave it when a new ship's is added.
 */
export const THUMB_VERSION = 2;
export const THUMB_DIR = `/shipwreck-thumbs/v${THUMB_VERSION}`;

/** Their size (16:9, sharp at 2x on a card). */
export const THUMB_WIDTH = 640;
export const THUMB_HEIGHT = 360;

export function thumbUrl(id: ShipId): string {
  return `${THUMB_DIR}/${id}.webp`;
}

/** Every ship's picture: the offline worker keeps them all from the first
 *  visit, also those that were never scrolled into view. */
export const THUMB_URLS: readonly string[] = SHIP_IDS.map(thumbUrl);

/** The Titanic's film (1.72), on its button. A changed picture needs a new
 *  name: it is cached for a year too. */
export const FILM_PICTURE = "/shipwreck-thumbs/film/titanic-1.webp";

/** The Games tab's pictures (a changed one needs a new name too). */
export const GAME_PICTURES = {
  unplug: "/shipwreck-thumbs/games/unplug-1.webp",
  bath: "/shipwreck-thumbs/games/bath-1.webp",
  challenges: "/shipwreck-thumbs/games/challenges-1.webp",
  beach: "/shipwreck-thumbs/games/beach-1.webp",
  dig: "/shipwreck-thumbs/games/dig-1.webp",
  lineup: "/shipwreck-thumbs/games/lineup-1.webp",
} as const;

/** What the offline worker keeps from the first visit. */
export const PICTURE_URLS: readonly string[] = [
  ...THUMB_URLS,
  FILM_PICTURE,
  ...Object.values(GAME_PICTURES),
];
