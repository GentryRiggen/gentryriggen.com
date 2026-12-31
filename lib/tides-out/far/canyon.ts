import type { Footprint } from "../shapes";
import type { Through } from "../landmarks";

export const CANYON_MARKS = [
  "rockarch",
  "mesa",
  "hoodoos",
  "goldmine",
] as const;
type Mark = (typeof CANYON_MARKS)[number];

export const CANYON_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  rockarch: { r: 40, solids: [], ramps: [] },
  mesa: { r: 40, solids: [], ramps: [] },
  hoodoos: { r: 40, solids: [], ramps: [] },
  goldmine: { r: 40, solids: [], ramps: [] },
};
export const CANYON_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {};
