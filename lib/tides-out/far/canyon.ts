import { solid, wall, type Footprint, type Solid } from "../shapes";
import type { Through } from "../landmarks";

/**
 * Red Canyon: what the sea has cut out of old red stone. See `../landmarks`
 * for what a footprint must keep to.
 */
export const CANYON_MARKS = [
  "rockarch",
  "mesa",
  "hoodoos",
  "goldmine",
] as const;
type Mark = (typeof CANYON_MARKS)[number];

/** The stone pillars, with room to weave between any two. */
export const HOODOOS: readonly Solid[] = [
  [-33, -16, 4, 17],
  [-26, 16, 4.2, 25],
  [-14, -16, 4.6, 33],
  [0, 17.5, 5, 41],
  [12, -16, 4, 22],
  [26, 16, 4.4, 30],
  [31, -19, 4.2, 26],
  [-1, -34, 4.4, 27],
  [-17, 34, 3.8, 19],
  [17, 35, 4.2, 23],
].map(([x, z, r, h]) => solid(x, z, r, h));

/** The flat top of the mesa: its middle, and half its length and width. */
export const MESA = { x: 5.7, z: 0, a: 20.2, b: 21, h: 16 } as const;
/** The tall rocks behind it. */
export const BUTTES: readonly Solid[] = [
  solid(9, -37, 10, 50),
  solid(-14, -37, 6, 27),
];

export const CANYON_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  // Wide enough for two ways: along x on the sand at −z, and at +z up the
  // ramp and through it in the air.
  rockarch: {
    r: 60,
    solids: [
      ...[-7, 0, 7].flatMap((x) => [solid(x, 32, 6, 50), solid(x, -32, 6, 50)]),
      ...wall(-12, 8, -12, 16, 3, 7),
    ],
    ramps: [{ x: -26, z: 12, yaw: 0, long: 34, wide: 14, high: 13 }],
  },
  // Up from −x onto the top, and off it anywhere but the back.
  mesa: {
    r: 56,
    solids: [
      ...wall(-7, -13, 19, -13, 5, 13),
      ...wall(-7, 13, 19, 13, 5, 13),
      ...wall(19, -13, 19, 13, 5, 13),
      ...wall(-4, -13, -4, 13, 5, 13),
      ...wall(-17, -4, -17, 4, 4, 9),
      ...BUTTES,
    ],
    ramps: [
      { x: -33, z: 0, yaw: 0, long: 38, wide: 15, high: 16 },
      { x: 5, z: 0, yaw: 0, long: 38, wide: 36, high: 0, base: 16 },
    ],
  },
  hoodoos: { r: 44, solids: HOODOOS, ramps: [] },
  // Through the hill along x; beside it, up the old tip and off the end.
  goldmine: {
    r: 54,
    solids: [
      ...wall(-20, 17.6, 20, 17.6, 6, 26),
      ...wall(-20, -17.6, 20, -17.6, 6, 26),
      solid(31, 15.5, 3, 5),
      ...wall(7, 31.5, 7, 40.5, 2.6, 9),
    ],
    ramps: [{ x: -9, z: 36, yaw: 0, long: 38, wide: 14, high: 14 }],
  },
};
export const CANYON_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {
  rockarch: [{ x: 0, z: -12, yaw: 0, long: 100 }],
  hoodoos: [{ x: 0, z: 0, yaw: 0, long: 80 }],
  goldmine: [{ x: 0, z: 0, yaw: 0, long: 86 }],
};
