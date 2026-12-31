import type { World } from "../world";
import type { WonkId } from "../wonk";

/**
 * Lands beyond the sea bed: through a door that stands in the sand. Each has
 * a small place of its own to drive about in, and six joke levels of about
 * twenty seconds with a flag at the end. Three flags and the next land opens;
 * every one can be gone back to for ever. Append only: a save holds these ids.
 */
export const LAND_IDS = ["moon", "kitchen"] as const;
export type LandId = (typeof LAND_IDS)[number];
export type LevelId = `${LandId}-${1 | 2 | 3 | 4 | 5 | 6}`;
/** Flags in a land before the next one opens. */
export const FLAGS_TO_OPEN = 3;

export interface Flag {
  x: number;
  z: number;
  /** It may walk off, fly or hide: where it is at `t` seconds. */
  at?(
    t: number,
    d: { x: number; z: number }
  ): { x: number; y?: number; z: number };
}
export interface Level {
  id: LevelId;
  /** A pun, on the card: "Car-ton of eggs". */
  name: string;
  /** Said and shown as it starts; and one of these when she wins. */
  line: string;
  won: readonly string[];
  /** What she is, all the way through; null: her own car. */
  wonk: WonkId | null;
  /** Seconds for the golden gnome's respect: "Quick!" */
  quick: number;
  /** Laid out from a seed. Falling off it puts her back where she was last
   *  on her feet, at once. */
  world(seed: number): LandWorld;
}
export interface LandWorld extends World {
  flag: Flag | null;
  /** One little golden gnome, hidden: never in the same place twice. */
  gnome: { x: number; y?: number; z: number } | null;
  /** Lower than this is off it. */
  floor: number;
}
export interface Land {
  id: LandId;
  name: string;
  /** Said the first time she drives in. */
  line: string;
  /** Times as heavy: the Moon is light. */
  weight: number;
  world(seed: number): LandWorld;
  levels: readonly Level[];
}
