import type { Land } from "../types";
import { bowl } from "./bowl";
import { dive } from "./dive";
import { golf } from "./golf";
import { hurdle } from "./hurdle";
import { kick } from "./kick";
import { parkStep, parkWorld } from "./park";
import { sumo } from "./sumo";
import { LAND_LINE, PLACE, saidIn } from "./words";

/** The Big Match: six sports, and nobody has read the rules. */
export const match: Land = {
  id: "match",
  name: "The Big Match",
  line: LAND_LINE,
  weight: 1,
  says: saidIn(PLACE),
  levels: [kick, hurdle, bowl, golf, dive, sumo],
  world: parkWorld,
  step: parkStep,
};
