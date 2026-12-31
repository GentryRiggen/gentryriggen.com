import { solid, wall, type Footprint } from "../shapes";
import type { Through } from "../landmarks";

/**
 * The Lost Airfield: old planes that came down gently on the sea bed one day
 * and never left. See `../landmarks` for what a footprint must keep to.
 */
export const AIRPORT_MARKS = [
  "jumbojet",
  "controltower",
  "hangar",
  "seaplane",
] as const;
type Mark = (typeof AIRPORT_MARKS)[number];

export const AIRPORT_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  // Up the nose ramp, along inside her and down the one under the tail. On
  // +z the flap is let down to the sand: up it, over the wing and off the
  // front. The wing on −z is high enough to drive under.
  jumbojet: {
    r: 60,
    solids: [
      ...wall(-34, -9.2, 34, -9.2, 2, 23),
      ...wall(-34, 9.2, 34, 9.2, 2, 23),
      solid(17, 17, 3, 9),
      solid(17, -17, 3, 9),
      solid(3, 43, 3, 9),
      solid(3, -43, 3, 9),
    ],
    ramps: [
      { x: 47, z: 0, yaw: Math.PI, long: 24, wide: 14, high: 7.5 },
      { x: 0, z: 0, yaw: Math.PI, long: 70, wide: 14, high: 0, base: 7.5 },
      { x: -47, z: 0, yaw: 0, long: 24, wide: 14, high: 7.5 },
      { x: -29.5, z: 30, yaw: 0, long: 33, wide: 13, high: 13 },
      { x: -5, z: 30, yaw: 0, long: 16, wide: 13, high: 0, base: 13 },
    ],
  },
  // Between the tower's legs along x. Beside it, up onto the roof of the
  // waiting room and off the end.
  controltower: {
    r: 48,
    solids: [
      ...[-12, 12].flatMap((x) => [
        solid(x, 12.6, 2.8, 14),
        solid(x, -12.6, 2.8, 14),
      ]),
      ...wall(3, 21.5, 3, 30.5, 3.4, 8),
      ...wall(12.5, 21.5, 12.5, 30.5, 3.4, 9),
      ...wall(-25.5, -25, -7.5, -25, 1.9, 4),
    ],
    ramps: [
      { x: -19, z: 26, yaw: 0, long: 26, wide: 14, high: 10 },
      { x: 5, z: 26, yaw: 0, long: 22, wide: 14, high: 0, base: 10 },
    ],
  },
  // Through it along x; over its roof along z.
  hangar: {
    r: 53,
    solids: [
      ...wall(-24.5, 16.8, 24.5, 16.8, 1.6, 9),
      ...wall(-24.5, -16.8, 24.5, -16.8, 1.6, 9),
      ...wall(28, 18, 28, 29, 1.2, 14),
      ...wall(28, -18, 28, -29, 1.2, 14),
      ...wall(-5, 21.5, 5, 21.5, 2, 6),
      ...wall(-5, -21.5, 5, -21.5, 2, 6),
      solid(-17, 12.6, 2.6, 4),
      solid(15.4, -13, 2.4, 4),
      ...wall(-13, -13.6, -5, -13.6, 1.8, 4),
    ],
    ramps: [
      { x: 0, z: -30, yaw: Math.PI / 2, long: 42, wide: 14, high: 18 },
      { x: 0, z: 0, yaw: Math.PI / 2, long: 18, wide: 14, high: 0, base: 18 },
      { x: 0, z: 30, yaw: -Math.PI / 2, long: 42, wide: 14, high: 18 },
    ],
  },
  // Under one wing along x; from −z, up the jetty and over her back.
  seaplane: {
    r: 50,
    solids: [
      ...wall(-22, 0, 24, 0, 5, 8.5),
      solid(30, 0, 3, 8),
      solid(-28, 0, 2.6, 20),
      solid(2, 37, 2.4, 9),
      solid(2, -37, 2.4, 9),
    ],
    ramps: [{ x: -17, z: -24, yaw: Math.PI / 2, long: 32, wide: 13, high: 12 }],
  },
};
export const AIRPORT_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {
  jumbojet: [{ x: -4, z: -30, yaw: 0, long: 70 }],
  controltower: [{ x: 0, z: 0, yaw: 0, long: 70 }],
  hangar: [{ x: 0, z: 0, yaw: 0, long: 84 }],
  seaplane: [{ x: 0, z: 21.5, yaw: 0, long: 80 }],
};
