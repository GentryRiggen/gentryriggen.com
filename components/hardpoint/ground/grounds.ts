import type { FactionId } from "@/lib/hardpoint/battle/types";

/**
 * Where battles are fought (0.66.0, the Reset): each faction's own ground,
 * and your farm. Painted since 0.71.0 by `scripts/hardpoint-paint/paint.mjs`;
 * a changed picture needs a new GROUND_VERSION (and GROUND_VERSION there).
 */
export type GroundId = FactionId | "farm";

export const GROUND_VERSION = 2;

export const GROUND_NAME: Readonly<Record<GroundId, string>> = {
  farm: "Your farm",
  brass: "The terraces",
  rattlers: "The cliffs",
  quiet: "The drowned tower",
  overwatch: "Above the clouds",
};

/** A ground's picture: `wide` for a screen on its side, else `tall`. */
export function groundArt(id: GroundId, isWide: boolean): string {
  return `/hardpoint/grounds/${GROUND_VERSION}/ground-${id}-${isWide ? "wide" : "tall"}.webp`;
}
