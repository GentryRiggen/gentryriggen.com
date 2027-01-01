import type { TownPlan, ValleyId } from "../types";
import { BEACH_TOWN } from "./beach";
import { CANYON_TOWN } from "./canyon";
import { CREEK_TOWN } from "./creek";
import { VOLCANO_TOWN } from "./volcano";

/** How each valley's town grows. */
export const TOWNS: Readonly<Record<ValleyId, TownPlan>> = {
  creek: CREEK_TOWN,
  canyon: CANYON_TOWN,
  volcano: VOLCANO_TOWN,
  beach: BEACH_TOWN,
};
