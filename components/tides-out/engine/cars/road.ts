import { BUS } from "./road/bus";
import { FIRE } from "./road/fire";
import { HOTROD } from "./road/hotrod";
import { ICECREAM } from "./road/icecream";
import { MONSTER } from "./road/monster";
import { POLICE } from "./road/police";
import { RACER } from "./road/racer";
import type { CarSpec } from "./kinds";

/** Cars you might meet on a road. */
export const ROAD_CARS: Readonly<Record<string, CarSpec>> = {
  monster: MONSTER,
  hotrod: HOTROD,
  racer: RACER,
  icecream: ICECREAM,
  fire: FIRE,
  police: POLICE,
  bus: BUS,
};
