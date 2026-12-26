/**
 * Where the pictures are. They're drawn from the game's own 3D models by
 * `scripts/bug-safari-art.mjs`. Images are cached for a year, so a changed
 * picture needs a new ART_VERSION (and so a new folder).
 */
import { BUG_IDS, PLACE_IDS, type BugId, type PlaceId } from "./bugs";

export const ART_VERSION = 1;

export function thumbUrl(id: BugId): string {
  return `/bug-safari/v${ART_VERSION}/bug-${id}.webp`;
}

export function placeUrl(id: PlaceId | "garden" | "raise"): string {
  return `/bug-safari/v${ART_VERSION}/place-${id}.webp`;
}

/** Every picture, kept on the device so the game plays with no internet. */
export const ALL_PICTURES: readonly string[] = [
  ...BUG_IDS.map(thumbUrl),
  ...[...PLACE_IDS, "garden" as const, "raise" as const].map(placeUrl),
];
