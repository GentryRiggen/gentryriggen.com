import type { Footprint } from "../shapes";
import type { Through } from "../landmarks";

export const CITY_MARKS = [
  "colossus",
  "citygate",
  "arena",
  "aqueduct",
] as const;
type Mark = (typeof CITY_MARKS)[number];

export const CITY_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  colossus: { r: 40, solids: [], ramps: [] },
  citygate: { r: 40, solids: [], ramps: [] },
  arena: { r: 40, solids: [], ramps: [] },
  aqueduct: { r: 40, solids: [], ramps: [] },
};
export const CITY_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {};
