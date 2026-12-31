import type { CarSpec } from "./kinds";
import { BIGRIG } from "./real/bigrig";
import { CAMPER } from "./real/camper";
import { DRAGSTER } from "./real/dragster";
import { DRIFT } from "./real/drift";
import { HYPERCAR } from "./real/hypercar";
import { INTERCEPTOR } from "./real/interceptor";
import { KART } from "./real/kart";
import { LEMANS } from "./real/lemans";
import { LIMO } from "./real/limo";
import { LOWRIDER } from "./real/lowrider";
import { MIXER } from "./real/mixer";
import { MUSCLE } from "./real/muscle";
import { OFFROAD } from "./real/offroad";
import { PICKUP } from "./real/pickup";
import { QUAD } from "./real/quad";
import { RALLY } from "./real/rally";
import { ROADSTER } from "./real/roadster";
import { SUPERCAR } from "./real/supercar";
import { TAXI } from "./real/taxi";
import { TRACTOR } from "./real/tractor";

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
  taxi: TAXI,
  limo: LIMO,
  lemans: LEMANS,
  camper: CAMPER,
  dragster: DRAGSTER,
  kart: KART,
  tractor: TRACTOR,
  mixer: MIXER,
};
