import type { CarId } from "../cars";
import { isEarned } from "../far/pieces";
import type { PRIZE_CARS } from "../looks";
import type { Progress } from "../progress";
import { LAND_IDS, LEVEL_IDS, landOf, type LandId } from "./types";

/**
 * A car for every land, hers once she has all its flags. Nothing is saved
 * for it: the flags say so, and a save from before there were any prizes has
 * the ones it had already won.
 */
export type PrizeId = (typeof PRIZE_CARS)[number];
export const PRIZES: Readonly<Record<LandId, PrizeId>> = {
  moon: "stomper",
  match: "bigcup",
  kitchen: "toastbird",
  fair: "dodgem",
  goat: "billy",
  arcade: "glitch",
};
/** How many flags it takes. A land that grows another level later must never
 *  take a car back, so this stays as it is. */
export const PRIZE_FLAGS = 6;

type Flags = Pick<Progress, "lands">;
/** Counted from the ids alone, as the save is read before any land is. */
export const flagsFor = (p: Flags, land: LandId): number =>
  Math.min(
    PRIZE_FLAGS,
    LEVEL_IDS.filter((id) => landOf(id) === land && p.lands[id]).length
  );
/** The land a car is the prize of, if it is one. */
export const landFor = (car: CarId): LandId | undefined =>
  LAND_IDS.find((id) => PRIZES[id] === car);

/** Whether she may drive it: free, or found, or won. The one place to ask. */
export function hasCar(
  p: Pick<Progress, "lands" | "pieces">,
  car: CarId
): boolean {
  const land = landFor(car);
  return land ? flagsFor(p, land) === PRIZE_FLAGS : isEarned(p.pieces, car);
}

/** In the garage, while it isn't hers; `name` is the land's. */
export const prizeWords = (name: string, isAwake: boolean): string => {
  const where = name.replace(/^The /, "the ");
  return isAwake
    ? `This one's a prize! Win every flag in ${where}, and it's yours!`
    : `This one's a prize! It's in ${where}, and that's still asleep. Win more flags to wake it up!`;
};
