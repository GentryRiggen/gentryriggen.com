import type { Footprint } from "../shapes";
import type { Through } from "../landmarks";

export const BONES_MARKS = [
  "trexbones",
  "longneckbones",
  "dinoskull",
  "dinonest",
] as const;
type Mark = (typeof BONES_MARKS)[number];

export const BONES_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  trexbones: { r: 40, solids: [], ramps: [] },
  longneckbones: { r: 40, solids: [], ramps: [] },
  dinoskull: { r: 40, solids: [], ramps: [] },
  dinonest: { r: 40, solids: [], ramps: [] },
};
export const BONES_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {};
