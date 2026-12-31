import { solid, wall, type Footprint } from "../shapes";
import type { Through } from "../landmarks";

/**
 * Sandcastle Shore: a giant was here for the day, and will be back. See
 * `../landmarks` for what a footprint must keep to.
 */
export const CASTLE_MARKS = [
  "sandcastle",
  "giantbucket",
  "giantspade",
  "deckchair",
] as const;
type Mark = (typeof CASTLE_MARKS)[number];

export const CASTLE_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  // In at one gate, over the courtyard and out at the other, along x. On +z,
  // up outside onto the wide wall, along it and off the front.
  sandcastle: {
    r: 60,
    solids: [
      ...[24, -26].flatMap((x) => [
        solid(x, 14.4, 4.8, 22),
        solid(x, -14.4, 4.8, 22),
      ]),
      ...wall(24, -20, 24, -26, 2.6, 13),
      ...wall(-26, -20, -26, -26, 2.6, 13),
      ...wall(-20, -33, 18, -33, 2.6, 13),
      solid(24, -32, 7, 28),
      solid(-26, -32, 7, 32),
      solid(-1, -27, 11, 50),
      solid(-15, -23, 5, 34),
      solid(12, -23.5, 5, 28),
      ...wall(-6, 28, 13.5, 28, 6.4, 11),
      solid(-13, 28, 5, 8),
      solid(33, 28, 6, 4),
    ],
    ramps: [
      { x: -32, z: 28, yaw: 0, long: 30, wide: 14, high: 12 },
      { x: 1.5, z: 28, yaw: 0, long: 37, wide: 14, high: 0, base: 12 },
    ],
  },
  // In at its mouth and out where its bottom was, along x. Beside it, up a
  // lolly stick onto the pie it made, and off.
  giantbucket: {
    r: 51,
    solids: [
      ...wall(-15, 13.4, 21, 17, 2, 22),
      ...wall(-15, -13.4, 21, -17, 2, 22),
      solid(6.5, 32, 8, 8.5),
      solid(12, 32, 9, 9.5),
    ],
    ramps: [
      { x: -17, z: 32, yaw: 0, long: 28, wide: 13, high: 10 },
      { x: 7.5, z: 32, yaw: 0, long: 21, wide: 13, high: 0, base: 10 },
    ],
  },
  // Up the handle, up the blade and off its tip. Under the blade, along z.
  giantspade: {
    r: 50,
    solids: wall(-2, -4.5, -2, 4.5, 4.4, 7),
    ramps: [
      { x: -24, z: 0, yaw: 0, long: 44, wide: 12.5, high: 10 },
      { x: 12, z: 0, yaw: 0, long: 28, wide: 19, high: 12, base: 10 },
    ],
  },
  // Up the cloth and off the top; under the high end of it along z.
  deckchair: {
    r: 54,
    solids: [
      ...wall(-26, 10.4, -3, 10.4, 1.2, 6),
      ...wall(-26, -10.4, -3, -10.4, 1.2, 6),
      solid(1.4, 10.4, 1.4, 14),
      solid(1.4, -10.4, 1.4, 14),
      solid(28.6, 10.4, 1.6, 22),
      solid(28.6, -10.4, 1.6, 22),
      solid(-6, -33, 2.4, 40),
      solid(-18, 33, 8.6, 18),
    ],
    ramps: [{ x: -4, z: 0, yaw: 0, long: 56, wide: 16, high: 22 }],
  },
};
export const CASTLE_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {
  sandcastle: [{ x: 0, z: 0, yaw: 0, long: 112 }],
  giantbucket: [{ x: 0, z: 0, yaw: 0, long: 80 }],
  giantspade: [{ x: 17, z: 0, yaw: Math.PI / 2, long: 60 }],
  deckchair: [{ x: 14.6, z: 0, yaw: Math.PI / 2, long: 50 }],
};
