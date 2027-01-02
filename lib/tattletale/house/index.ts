import type { House, HouseId } from "../types";
import { BOAT } from "./boat";
import { GRANS_HOUSE } from "./gran";

/** Every house there is. A new one is a new row, and nothing else here. */
export const HOUSES: Readonly<Record<HouseId, House>> = {
  gran: GRANS_HOUSE,
  boat: BOAT,
};

export const HOUSE_IDS = Object.keys(HOUSES) as HouseId[];
