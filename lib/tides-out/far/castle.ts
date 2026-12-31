import type { Footprint } from "../shapes";
import type { Through } from "../landmarks";

export const CASTLE_MARKS = [
  "sandcastle",
  "giantbucket",
  "giantspade",
  "deckchair",
] as const;
type Mark = (typeof CASTLE_MARKS)[number];

export const CASTLE_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  sandcastle: { r: 40, solids: [], ramps: [] },
  giantbucket: { r: 40, solids: [], ramps: [] },
  giantspade: { r: 40, solids: [], ramps: [] },
  deckchair: { r: 40, solids: [], ramps: [] },
};
export const CASTLE_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {};
