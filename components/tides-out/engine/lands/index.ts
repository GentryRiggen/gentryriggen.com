import type { LandId } from "@/lib/tides-out/lands";
import { kitchenLook } from "./kitchen";
import { moonLook } from "./moon";
import type { LandLook } from "./types";

/** How each land looks: every land in lib/tides-out/lands needs one. */
export const LAND_LOOKS: Partial<Record<LandId, LandLook>> = {
  moon: moonLook,
  kitchen: kitchenLook,
};
