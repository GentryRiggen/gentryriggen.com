import type { PlaceId } from "@/lib/tides-out/lands";
import { arcadeLook } from "./arcade";
import { fairLook } from "./fair";
import { goatLook } from "./goat";
import { kitchenLook } from "./kitchen";
import { matchLook } from "./match";
import { middleLook } from "./middle";
import { moonLook } from "./moon";
import type { LandLook } from "./types";

/** How each land looks: every land in lib/tides-out/lands needs one. */
export const LAND_LOOKS: Record<PlaceId, LandLook> = {
  middle: middleLook,
  moon: moonLook,
  match: matchLook,
  kitchen: kitchenLook,
  fair: fairLook,
  goat: goatLook,
  arcade: arcadeLook,
};
