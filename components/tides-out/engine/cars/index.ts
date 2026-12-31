import type { CarId } from "@/lib/tides-out/cars";
import type { CarSpec } from "./spec";

export type { CarModel, CarSpec, WheelAt } from "./spec";
export { PAINT } from "./spec";

/** Filled as the cars are built; the rest drive as the buggy meanwhile. */
export const CAR_SPECS: Partial<Record<CarId, CarSpec>> = {};
