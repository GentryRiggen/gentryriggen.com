/**
 * The ground is a square of cells, looked at from above. World units: x is
 * east, z is south (towards the player), y is up; the middle of the map is
 * (0, 0). A cell is at `z * N + x` in every list of a `Field`.
 */
export const N = 256;
/** One side of a cell, in world units. */
export const CELL = 0.5;
/** One side of the whole block, in world units. */
export const SIZE = N * CELL;
export const HALF = SIZE / 2;
/** Where the block of earth is cut off below. */
export const FLOOR = -14;

export const cellOf = (world: number): number =>
  Math.min(N - 1, Math.max(0, Math.floor((world + HALF) / CELL)));
/** The middle of a column or row, in world units. */
export const worldOf = (cell: number): number => (cell + 0.5) * CELL - HALF;
export const indexAt = (x: number, z: number): number =>
  cellOf(z) * N + cellOf(x);
export const isOnMap = (x: number, z: number): boolean =>
  Math.abs(x) < HALF && Math.abs(z) < HALF;
