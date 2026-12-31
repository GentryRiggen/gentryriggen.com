import { solid, wall, type Footprint, type Solid } from "../shapes";
import type { Through } from "../landmarks";

export const BONES_MARKS = [
  "trexbones",
  "longneckbones",
  "dinoskull",
  "dinonest",
] as const;
type Mark = (typeof BONES_MARKS)[number];

/** The giant eggs, in a ring: the one that is hatching is the first. */
export const NEST_EGGS: readonly Solid[] = [
  -42, 42, 78, -78, 113, -113, 146, -146,
].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  return solid(
    Math.cos(a) * 29,
    Math.sin(a) * 29,
    i === 0 ? 7 : 5.8 + 0.7 * Math.abs(Math.sin(i * 2.3)),
    14
  );
});

export const BONES_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  // He strides over the way: his left foot forward, the right one behind.
  trexbones: {
    r: 58,
    solids: [
      solid(8, 17, 5, 5),
      solid(0, 17, 3.2, 22),
      solid(-6, -17, 5, 5),
      solid(-13, -17, 3.2, 22),
    ],
    ramps: [],
  },
  // Up the tail, along the back and off over the shoulders; across under the
  // belly, between the legs.
  longneckbones: {
    r: 60,
    solids: [
      solid(-9, 14, 3.4, 18),
      solid(-9, -14, 3.4, 18),
      solid(17, 14, 3.4, 18),
      solid(17, -14, 3.4, 18),
      // The rock its tail lies on.
      solid(-25.5, 0, 4.6, 6.6),
    ],
    ramps: [
      { x: -31, z: 0, yaw: 0, long: 54, wide: 14, high: 22 },
      { x: 8, z: 0, yaw: 0, long: 24, wide: 14, high: 0, base: 22 },
    ],
  },
  // In at the jaws on +x, out where the neck was.
  dinoskull: {
    r: 46,
    solids: [
      ...wall(-22, 15, -10, 15, 2.6, 22),
      ...wall(-22, -15, -10, -15, 2.6, 22),
      ...wall(-6, 14.6, 30, 12, 1.7, 5),
      ...wall(-6, -14.6, 30, -12, 1.7, 5),
      solid(-33, 20, 4.6, 7),
    ],
    ramps: [],
  },
  // In at +x, or up the slab behind and down into the middle of it.
  dinonest: {
    r: 55,
    solids: NEST_EGGS,
    ramps: [{ x: -37, z: 0, yaw: 0, long: 30, wide: 14, high: 10 }],
  },
};
export const BONES_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {
  trexbones: [
    { x: 0, z: 0, yaw: 0, long: 112 },
    { x: 28, z: 0, yaw: Math.PI / 2, long: 80 },
  ],
  longneckbones: [{ x: 4, z: 0, yaw: Math.PI / 2, long: 80 }],
  dinoskull: [{ x: 0, z: 0, yaw: 0, long: 88 }],
  dinonest: [{ x: 16, z: 0, yaw: 0, long: 64 }],
};
