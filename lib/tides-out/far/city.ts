import { solid, wall, type Footprint, type Solid } from "../shapes";
import type { Through } from "../landmarks";

export const CITY_MARKS = [
  "colossus",
  "citygate",
  "arena",
  "aqueduct",
] as const;
type Mark = (typeof CITY_MARKS)[number];

/** The aqueduct's piers, along x. */
export const PIERS = [6, -14.67, -35.33, -56] as const;
/** The arena: its sand, its outside, and half of each way in. */
export const ARENA = { sand: 30, out: 48, gap: 10.4 } as const;

/** What stands of the arena's ring, but for the ways in and the slope. */
const ring = (): Solid[] => {
  const out: Solid[] = [];
  for (const [far, r, h] of [
    [35, 4.6, 7],
    [43.4, 4.2, 14],
  ])
    for (let i = 0; i < 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
      if (Math.min(Math.abs(x), Math.abs(z)) < ARENA.gap + r) continue;
      out.push(solid(x, z, r, h));
    }
  return out;
};

export const CITY_FOOTPRINTS: Readonly<Record<Mark, Footprint>> = {
  // Between his feet along x: on the sand at −z, or off his fallen shield at
  // +z. The trident stands on the plinth by his foot.
  colossus: {
    r: 48,
    solids: [
      ...wall(-6, 25, 7, 25, 7, 9),
      ...wall(-6, -25, 7, -25, 7, 9),
      solid(33, 27, 5, 6),
    ],
    ramps: [{ x: 31, z: 9.4, yaw: Math.PI, long: 25, wide: 13, high: 8.5 }],
  },
  // Through it along x. Up the causeway from +z, along the gallery over the
  // arch and off the other end.
  citygate: {
    r: 60,
    solids: [
      ...[-6, 0, 6].flatMap((x) => [
        solid(x, 15.4, 4.4, 12),
        solid(x, -15.4, 4.4, 12),
      ]),
      ...[-9.4, 9.4].flatMap((x) =>
        [-18, -13, 13, 18].map((z) => solid(x, z, 1.3, 31))
      ),
      solid(0, 25, 5, 5.8),
      solid(0, 29, 5, 5.8),
    ],
    ramps: [
      { x: 0, z: 38, yaw: -Math.PI / 2, long: 40, wide: 14, high: 17 },
      { x: 0, z: 0, yaw: -Math.PI / 2, long: 36, wide: 14, high: 0, base: 17 },
    ],
  },
  // Ways in at +x, −x and −z. At +z the seats have come down: up them and
  // out over the wall.
  arena: {
    r: 50,
    solids: ring().concat(solid(-3, 43, 4, 6.7), solid(3, 43, 4, 6.7)),
    ramps: [{ x: 0, z: 31, yaw: Math.PI / 2, long: 32, wide: 15, high: 13.5 }],
  },
  // Under each arch along z. Up the broken end at +x, along the top and off
  // where the rest of it has gone.
  aqueduct: {
    r: 60,
    solids: PIERS.flatMap((x) =>
      [-6.4, -2.2, 2.2, 6.4].map((z) => solid(x, z, 2.1, 18))
    ).concat(solid(16, 0, 5, 9), solid(24.5, 0, 5, 7.8)),
    ramps: [
      { x: 33, z: 0, yaw: Math.PI, long: 50, wide: 14, high: 22 },
      { x: -24.5, z: 0, yaw: Math.PI, long: 65, wide: 14, high: 0, base: 22 },
    ],
  },
};
export const CITY_THROUGHS: Readonly<
  Partial<Record<Mark, readonly Through[]>>
> = {
  colossus: [{ x: 0, z: -7.6, yaw: 0, long: 90 }],
  citygate: [{ x: 0, z: 0, yaw: 0, long: 70 }],
  arena: [
    { x: 0, z: 0, yaw: 0, long: 100 },
    { x: 0, z: -18, yaw: Math.PI / 2, long: 64 },
  ],
  aqueduct: [0, 1, 2].map((i) => ({
    x: (PIERS[i] + PIERS[i + 1]) / 2,
    z: 0,
    yaw: Math.PI / 2,
    long: 60,
  })),
};
