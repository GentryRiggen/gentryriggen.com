/** Whose feet get wet. */
import { waterAt } from "./sim";
import type { Field, Valley } from "./types";

interface At {
  readonly x: number;
  readonly z: number;
}

/** The houses in the town of one of the four valleys. */
export function homesIn(valley: Valley): readonly At[] {
  const { town } = valley;
  return valley.things.filter(
    (put) =>
      put.kind === "house" &&
      Math.hypot(put.x - town.x, put.z - town.z) <= town.r
  );
}

/** How deep it stands at the door, the middle counting double. */
export function deepAt(field: Field, { x, z }: At, off = 1.5): number {
  const deep =
    waterAt(field, x, z) * 2 +
    waterAt(field, x + off, z) +
    waterAt(field, x - off, z) +
    waterAt(field, x, z + off) +
    waterAt(field, x, z - off);
  return deep / 6;
}

/** More water than `most` stands at one of these doors. */
export const isAnyWet = (
  homes: readonly At[],
  field: Field,
  most: number
): boolean => homes.some((home) => deepAt(field, home) > most);
