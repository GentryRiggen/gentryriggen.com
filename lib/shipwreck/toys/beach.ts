import { findsFor } from "../dive/finds";
import type { DiveFind } from "../dive/types";

/**
 * The beach (the Tokio Express's "Go to the beach!"): a Cornish beach after
 * a storm, where her toys wash up, as they really do. Pure: what lies
 * where, and what is said. The finds are her dive's (`dive/finds.ts`), so
 * one found here counts there too.
 */

export interface BeachThing {
  id: string;
  /** Metres along the beach, and down it toward the sea (−). */
  x: number;
  z: number;
  /** How it lies: turned, and tipped into the sand. */
  yaw: number;
  tip: number;
}

export const BEACH_HALF_M = 13;

export const beachFinds = (): readonly DiveFind[] => findsFor("tokio");

export const LITTER = [
  { id: "bottle", name: "a plastic bottle" },
  { id: "cup", name: "a cup" },
  { id: "rope", name: "a bit of old rope" },
  { id: "top", name: "a bottle top" },
  { id: "can", name: "a drinks can" },
] as const;
export type LitterId = (typeof LITTER)[number]["id"];

function hash(n: number): number {
  const s = Math.sin(n * 78.233 + 11.1) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Where the finds and the litter lie on tide number `tide`: spread along
 * the beach, a different place each time, never on top of each other.
 */
export function beachLayout(tide: number): BeachThing[] {
  const ids = [
    ...beachFinds().map((f) => f.id),
    ...LITTER.map((l): string => l.id),
  ];
  // Each gets its own stretch of sand; which one is shuffled by the tide.
  const order = ids
    .map((id, i) => ({ id, key: hash(tide * 37 + i * 5 + 1) }))
    .sort((a, b) => a.key - b.key);
  const step = (2 * BEACH_HALF_M) / ids.length;
  return order.map(({ id }, i) => ({
    id,
    x: -BEACH_HALF_M + (i + 0.5) * step + (hash(tide + i * 9) - 0.5) * 0.7,
    z: [-2.6, 0.5, -1.1][i % 3] + (hash(tide * 3 + i * 7) - 0.5) * 0.9,
    yaw: (hash(tide * 5 + i * 11) - 0.5) * 2.4,
    tip: (hash(tide * 7 + i * 13) - 0.5) * 0.7,
  }));
}

export const BEACH_HELLO =
  "A beach in Cornwall, after a storm. Drag to walk along it, and tap what you find!";
export const BEACH_KIND =
  "Plastic doesn't belong in the sea, so beachcombers pick it up. You can help on any beach!";

export function litterWords(id: LitterId, bagged: number): string {
  const name = LITTER.find((l) => l.id === id)?.name ?? "some litter";
  return bagged >= LITTER.length
    ? "That's all the litter. What a clean beach! Thank you!"
    : `Into the bag goes ${name}. Good job!`;
}
