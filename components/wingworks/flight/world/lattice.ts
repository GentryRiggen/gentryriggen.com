// The grid every island's land is drawn on: 0.3.0's home patch (half-side
// REACH round the origin, LAND_CELLS across) carried on over the sea, so
// each island's cells line up with home's and fields and orchard rows can
// follow whole cells wherever they are.

/** Half the side of the home island's terrain patch, m. */
export const REACH = 1150;
/** Terrain cells across home's patch. */
export const LAND_CELLS = 156;
/** One terrain cell, m (about 14.7). */
export const CELL = (2 * REACH) / LAND_CELLS;

/** The middle of the terrain cell under x (or z). */
export function snap(x: number): number {
  return (Math.floor((x + REACH) / CELL) + 0.5) * CELL - REACH;
}

/** The index of the terrain cell under x (or z), counted from home's edge. */
export function cellOf(x: number): number {
  return Math.floor((x + REACH) / CELL);
}
