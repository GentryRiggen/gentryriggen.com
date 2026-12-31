import type { Footprint } from "../shapes";
import type { Through } from "../landmarks";

export const AIRPORT_MARKS = [
  "jumbojet",
  "controltower",
  "hangar",
  "seaplane",
] as const;
type Mark = (typeof AIRPORT_MARKS)[number];

export const AIRPORT_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  jumbojet: { r: 40, solids: [], ramps: [] },
  controltower: { r: 40, solids: [], ramps: [] },
  hangar: { r: 40, solids: [], ramps: [] },
  seaplane: { r: 40, solids: [], ramps: [] },
};
export const AIRPORT_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {};
