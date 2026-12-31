import { HOTROD } from "./road/hotrod";
import { ICECREAM } from "./road/icecream";
import { MONSTER } from "./road/monster";
import { RACER } from "./road/racer";
import type { CarSpec } from "./spec";

/** Cars you might meet on a road. */
export const ROAD_CARS: Readonly<Record<string, CarSpec>> = {
  monster: MONSTER,
  hotrod: HOTROD,
  racer: RACER,
  icecream: ICECREAM,
};
