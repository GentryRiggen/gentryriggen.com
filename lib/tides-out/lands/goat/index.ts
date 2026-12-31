import type { Land } from "../types";
import { avalanche } from "./avalanche";
import { butt } from "./butt";
import { echo } from "./echo";
import { peaks } from "./peaks";
import { goatPlace, stepPlace } from "./place";
import { snowball } from "./snowball";
import { LAND_LINE, PLACE } from "./words";
import { yeti } from "./yeti";

/** Goat Mountain: a village in the snow, a road to the top of the peak, a
 *  sea of cloud underneath, and goats on everything. */
export const goat: Land = {
  id: "goat",
  name: "Goat Mountain",
  line: LAND_LINE,
  weight: 1,
  says: Object.values(PLACE),
  levels: [snowball, butt, avalanche, yeti, echo, peaks],
  world: goatPlace,
  step: stepPlace,
};
