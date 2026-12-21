// Which parts a child has, by total stars (job stars plus discoveries).
// This table is the one source: parts carry no unlock number themselves.
import type { PartId } from "../parts/types";

/** The 12 parts of 0.1: always in the tray. */
export const STARTING_KIT: readonly PartId[] = [
  "cockpit",
  "fuselage",
  "nose-cone",
  "tail-cone",
  "wing-small",
  "wing-big",
  "tail-fin",
  "tailplane",
  "propeller",
  "tank-small",
  "wheels-small",
  "cargo-box",
];

export interface UnlockTier {
  stars: number;
  parts: readonly PartId[];
}

/** Ascending by stars. */
export const UNLOCKS: readonly UnlockTier[] = [
  { stars: 1, parts: ["wheels-big", "tank-big"] },
  { stars: 2, parts: ["balloon", "parachute"] },
  { stars: 3, parts: ["twin-prop", "cargo-big"] },
  { stars: 4, parts: ["booster", "floats"] },
  { stars: 6, parts: ["wing-delta", "fuselage-long", "fin-big"] },
  { stars: 8, parts: ["jet", "tank-wing", "skid"] },
  { stars: 10, parts: ["wing-biplane", "cockpit-big", "wedge"] },
];

/** Six jobs of three stars and seven discoveries. */
export const MAX_STARS = 25;

/** The parts open at `totalStars`, plus any that stay open for good. */
export function unlockedParts(
  totalStars: number,
  extra: readonly PartId[]
): ReadonlySet<PartId> {
  const out = new Set<PartId>(STARTING_KIT);
  for (const t of UNLOCKS) {
    if (t.stars <= totalStars) for (const p of t.parts) out.add(p);
  }
  for (const p of extra) out.add(p);
  return out;
}

/** Stars needed for a part: 0 for the starting kit. */
export function starsFor(part: PartId): number {
  for (const t of UNLOCKS) if (t.parts.includes(part)) return t.stars;
  return 0;
}

/** Parts that open going from `before` to `after` stars. */
export function newlyUnlocked(before: number, after: number): PartId[] {
  const out: PartId[] = [];
  for (const t of UNLOCKS) {
    if (t.stars > before && t.stars <= after) out.push(...t.parts);
  }
  return out;
}

/** The next tier above `totalStars`, or null when all are open. */
export function nextUnlock(totalStars: number): UnlockTier | null {
  return UNLOCKS.find((t) => t.stars > totalStars) ?? null;
}
