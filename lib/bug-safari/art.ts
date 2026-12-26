/**
 * Where the pictures are. They're drawn from the game's own 3D models by
 * `scripts/bug-safari-art.mjs`. Images are cached for a year, so a changed
 * picture needs a new ART_VERSION (and so a new folder).
 */
import { BABY_IDS, type BabyId } from "./babies";
import { TRICK_IDS, type TrickId } from "./tricks";
import { BUG_IDS, PLACE_IDS, type BugId, type PlaceId } from "./bugs";

export const ART_VERSION = 1;

export function thumbUrl(id: BugId): string {
  return `/bug-safari/v${ART_VERSION}/bug-${id}.webp`;
}

export function placeUrl(id: PlaceId | "garden" | "raise" | "rescue"): string {
  return `/bug-safari/v${ART_VERSION}/place-${id}.webp`;
}

/** The monarch's is the first there was: `place-raise`. */
export function babyUrl(id: BabyId): string {
  return id === "monarch"
    ? placeUrl("raise")
    : `/bug-safari/v${ART_VERSION}/raise-${id}.webp`;
}

export function trickUrl(id: TrickId): string {
  return `/bug-safari/v${ART_VERSION}/trick-${id}.webp`;
}

/** Every picture, kept on the device so the game plays with no internet. */
export const ALL_PICTURES: readonly string[] = [
  ...BUG_IDS.map(thumbUrl),
  ...[...PLACE_IDS, "garden" as const, "rescue" as const].map(placeUrl),
  ...BABY_IDS.map(babyUrl),
  ...TRICK_IDS.map(trickUrl),
];
