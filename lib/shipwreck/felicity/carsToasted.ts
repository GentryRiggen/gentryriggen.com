import type { ShipSpec } from "../ships/types";
import { fireState } from "./fireState";

/**
 * The "cars toasted" counter (her R8): how many of the Felicity Ace's cars
 * have burnt by a moment on her clock, from the same fire the scene draws
 * (`fireState`). Every car was lost, but nobody knows which burned when:
 * each make goes at the same pace (ours).
 *
 * Counts by make and the values: Wikipedia's "Felicity Ace" (her design's
 * [WP]). The five makes sum to 3,896 of the 3,965 aboard; the other 69
 * are Volkswagen Group cars with no make given. The value is the highest
 * estimate, $401 million (the lowest is $334 million): say "about $400
 * million".
 */
export const CARS_ABOARD = {
  audi: 1944,
  porsche: 1117,
  vw: 561,
  bentley: 189,
  lamborghini: 85,
  other: 69,
} as const;

export type CarMake = keyof typeof CARS_ABOARD;

export const CAR_MAKES = Object.keys(CARS_ABOARD) as readonly CarMake[];
export const CARS_TOTAL = 3965;
export const CARS_VALUE_USD = 401_000_000;

export interface CarsToasted {
  byMake: Readonly<Record<CarMake, number>>;
  total: number;
  dollars: number;
}

/** Is the counter hers to show? Only in her own story with the fire: in a
 *  crossover the other ship carries no cars (R12). */
export function countsCars(
  ship: Pick<ShipSpec, "id" | "story" | "cause" | "fireNeverStarts">
): boolean {
  return (
    ship.id === "felicity" &&
    (ship.story ?? ship.id) === "felicity" &&
    ship.cause === "carfire" &&
    ship.fireNeverStarts !== true
  );
}

/** Her cars burnt by clock `clockS` (s after 06:00 on Day 1). */
export function carsToasted(
  clockS: number,
  ship: Pick<ShipSpec, "cause" | "fireNeverStarts">
): CarsToasted {
  const { burnt } = fireState(clockS, ship);
  const share = burnt.reduce((sum, b) => sum + b, 0) / burnt.length;
  const byMake = Object.fromEntries(
    CAR_MAKES.map((make) => [make, Math.floor(CARS_ABOARD[make] * share)])
  ) as Record<CarMake, number>;
  return {
    byMake,
    total: CAR_MAKES.reduce((sum, make) => sum + byMake[make], 0),
    dollars: Math.round(CARS_VALUE_USD * share),
  };
}
