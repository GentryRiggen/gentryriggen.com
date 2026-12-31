import type { CarSpec } from "./kinds";
import { BIGRIG } from "./real/bigrig";
import { DRIFT } from "./real/drift";
import { HYPERCAR } from "./real/hypercar";
import { INTERCEPTOR } from "./real/interceptor";
import { LOWRIDER } from "./real/lowrider";
import { MUSCLE } from "./real/muscle";
import { OFFROAD } from "./real/offroad";
import { PICKUP } from "./real/pickup";
import { QUAD } from "./real/quad";
import { RALLY } from "./real/rally";
import { ROADSTER } from "./real/roadster";
import { SUPERCAR } from "./real/supercar";

/** Cars like the ones in the street, or on a poster. */
export const REAL_SPECS: Readonly<Record<string, CarSpec>> = {
  supercar: SUPERCAR,
  muscle: MUSCLE,
  rally: RALLY,
  pickup: PICKUP,
  offroad: OFFROAD,
  roadster: ROADSTER,
  hypercar: HYPERCAR,
  drift: DRIFT,
  bigrig: BIGRIG,
  interceptor: INTERCEPTOR,
  quad: QUAD,
  lowrider: LOWRIDER,
};
