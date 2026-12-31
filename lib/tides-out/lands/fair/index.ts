import type { Land } from "../types";
import { claw } from "./claw";
import { coaster } from "./coaster";
import { dodge } from "./dodge";
import { ghosts } from "./ghosts";
import { fairStep, fairWorld } from "./place";
import { rings } from "./rings";
import { wheel } from "./wheel";
import { LAND_LINE, PLACE, saidIn } from "./words";

/** The Funfair: everything still on, and nobody has gone to bed. */
export const fair: Land = {
  id: "fair",
  name: "The Funfair",
  line: LAND_LINE,
  weight: 1,
  world: fairWorld,
  step: fairStep,
  says: saidIn(PLACE),
  levels: [rings, dodge, wheel, ghosts, claw, coaster],
};
