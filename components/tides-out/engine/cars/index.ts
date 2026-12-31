import type { CarId } from "@/lib/tides-out/cars";
import { EARNED_SPECS } from "./earned";
import { ODD_CARS } from "./odd";
import { ROAD_CARS } from "./road";
import type { CarSpec } from "./kinds";
import { REAL_SPECS } from "./real";
import { WILD_CARS } from "./wild";
import { PRIZE_SPECS } from "./won";

export type { CarModel, CarSpec, WheelAt } from "./kinds";
export { PAINT } from "./kinds";

/** Filled as the cars are built; the rest drive as the buggy meanwhile. */
export const CAR_SPECS: Partial<Record<CarId, CarSpec>> = {
  ...ROAD_CARS,
  ...ODD_CARS,
  ...WILD_CARS,
  ...REAL_SPECS,
  ...EARNED_SPECS,
  ...PRIZE_SPECS,
};
