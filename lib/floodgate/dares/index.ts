import type { Dare, DareId, Drops, ValleyId } from "../types";
import { BEACH_DARES } from "./beach";
import { CANYON_DARES } from "./canyon";
import { CREEK_DARES } from "./creek";
import { VOLCANO_DARES } from "./volcano";

export const DARES: Readonly<Record<ValleyId, readonly Dare[]>> = {
  creek: CREEK_DARES,
  canyon: CANYON_DARES,
  volcano: VOLCANO_DARES,
  beach: BEACH_DARES,
};

export function dareOf(id: DareId): Dare {
  const dare = Object.values(DARES)
    .flat()
    .find((d) => d.id === id);
  if (!dare) throw new Error(`No dare ${id}`);
  return dare;
}

export const dropsFor = (dare: Dare, swipes: number): Drops =>
  swipes <= dare.par ? 3 : swipes <= dare.par + 2 ? 2 : 1;
