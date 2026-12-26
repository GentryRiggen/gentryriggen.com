/**
 * Where the pictures are. They're drawn from the game's own 3D models by
 * `scripts/bug-safari-art.mjs`. Images are cached for a year, so a changed
 * picture needs a new ART_VERSION (and so a new folder).
 */
import { BABY_IDS, type BabyId } from "./babies";
import { HAT_IDS, type HatId } from "./hats";
import { RARE_IDS, type RareId } from "./rare";
import { READY_TRICKS, type TrickId } from "./tricks";
import { ALL_BUGS, PLACE_IDS, type BugId, type PlaceId } from "./bugs";

export const ART_VERSION = 1;

export function thumbUrl(id: BugId): string {
  return `/bug-safari/v${ART_VERSION}/bug-${id}.webp`;
}

export function placeUrl(
  id: PlaceId | "garden" | "raise" | "rescue" | "dress" | "race"
): string {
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

export function rareUrl(id: RareId): string {
  return `/bug-safari/v${ART_VERSION}/rare-${id}.webp`;
}

export function hatUrl(id: HatId): string {
  return `/bug-safari/v${ART_VERSION}/hat-${id}.webp`;
}

/** Every picture, kept on the device so the game plays with no internet. */
export const ALL_PICTURES: readonly string[] = [
  ...ALL_BUGS.map((bug) => thumbUrl(bug.id)),
  ...[
    ...PLACE_IDS,
    "garden" as const,
    "rescue" as const,
    "dress" as const,
    "race" as const,
  ].map(placeUrl),
  ...BABY_IDS.map(babyUrl),
  ...READY_TRICKS.map(trickUrl),
  ...RARE_IDS.map(rareUrl),
  ...HAT_IDS.map(hatUrl),
];
