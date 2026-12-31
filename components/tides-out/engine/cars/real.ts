import type { CarSpec } from "./kinds";
import { MUSCLE } from "./real/muscle";
import { PICKUP } from "./real/pickup";
import { RALLY } from "./real/rally";
import { SUPERCAR } from "./real/supercar";

/** Cars like the ones in the street, or on a poster. */
export const REAL_SPECS: Readonly<Record<string, CarSpec>> = {
  supercar: SUPERCAR,
  muscle: MUSCLE,
  rally: RALLY,
  pickup: PICKUP,
};
