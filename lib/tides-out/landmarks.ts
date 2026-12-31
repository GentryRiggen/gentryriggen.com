import type { SeaId } from "./ids";
import { BONES_FOOTPRINTS, BONES_MARKS, BONES_THROUGHS } from "./far/bones";
import { CITY_FOOTPRINTS, CITY_MARKS, CITY_THROUGHS } from "./far/city";
import {
  AIRPORT_FOOTPRINTS,
  AIRPORT_MARKS,
  AIRPORT_THROUGHS,
} from "./far/airport";
import { CANYON_FOOTPRINTS, CANYON_MARKS, CANYON_THROUGHS } from "./far/canyon";
import { CASTLE_FOOTPRINTS, CASTLE_MARKS, CASTLE_THROUGHS } from "./far/castle";
import type { Footprint, Solid } from "./shapes";
import { solid, wall } from "./shapes";

/**
 * Where the landmarks are solid and where they can be driven up, matching
 * what `components/tides-out/engine/models` draws. Pure. Ramps
 * rise as every ramp does, high × (0.55k² + 0.45k), and the models are bent to
 * it. One with a `base` is a deck: you can also drive under it. A solid under
 * a ramp is lower than the ramp there, or it would stop whoever is on top.
 */

export const LANDMARK_IDS = [
  "lighthouse",
  "plugrim",
  "deeppool",
  "temple",
  "archreef",
  "galleonribs",
  "linerbow",
  "linerstern",
  "containers",
  "crane",
  "geyser",
  "smokerstack",
  "basaltgate",
  "lavabridge",
  "icearch",
  "frozenship",
  "icesteps",
  "snowman",
  "whaleribs",
  "divingbell",
  "jellygarden",
  "anchorstone",
  ...BONES_MARKS,
  ...CITY_MARKS,
  ...AIRPORT_MARKS,
  ...CANYON_MARKS,
  ...CASTLE_MARKS,
] as const;
export type LandmarkId = (typeof LANDMARK_IDS)[number];

/** The ones every sea has. */
export const HOME_LANDMARKS = ["lighthouse", "plugrim", "deeppool"] as const;
export const SEA_LANDMARKS: Readonly<Record<SeaId, readonly LandmarkId[]>> = {
  coral: ["temple", "archreef", "galleonribs"],
  wrecks: ["linerbow", "linerstern", "containers", "crane"],
  smokers: ["geyser", "smokerstack", "basaltgate", "lavabridge"],
  ice: ["icearch", "frozenship", "icesteps", "snowman"],
  trench: ["whaleribs", "divingbell", "jellygarden", "anchorstone"],
};
/** What stands in the five places far out. */
export const FAR_LANDMARKS = {
  bones: BONES_MARKS,
  city: CITY_MARKS,
  airport: AIRPORT_MARKS,
  canyon: CANYON_MARKS,
  castle: CASTLE_MARKS,
} as const;

/** Small things, drawn by the dozen. */
export const PROP_IDS = [
  "kelp",
  "fancoral",
  "braincoral",
  "tubesponge",
  "starfish",
  "urchin",
  "rock",
  "slabrock",
  "shells",
  "crate",
  "barrel",
  "porthole",
  "chainpile",
  "rustplate",
  "basalt",
  "ember",
  "sulphur",
  "icespike",
  "iceblock",
  "snowdrift",
  "glowshroom",
  "glowkelp",
  "bone",
  "tubeworm",
  "fern",
  "dinoegg",
  "urn",
  "columnbit",
  "suitcase",
  "runwaylight",
  "redrock",
  "cactus",
  "sandpie",
  "giantshell",
] as const;
export type PropId = (typeof PROP_IDS)[number];

/** A way through a landmark, at least 17 wide and 11 high: its middle, the
 *  way it goes, and how long it is. */
export interface Through {
  x: number;
  z: number;
  yaw: number;
  long: number;
}

/** Rocks round the deep pool, but for the way in on +x. */
export const POOL_ROCKS: readonly Solid[] = Array.from(
  { length: 15 },
  (_, i) => {
    const a = 0.86 + (i / 14) * (Math.PI * 2 - 1.72);
    return solid(
      Math.cos(a) * 19.4,
      Math.sin(a) * 19.4,
      3.7 + 0.5 * Math.sin(i * 2.3),
      5 + 3 * Math.abs(Math.sin(i * 1.9))
    );
  }
);

/** The temple's columns: where, and how much of each still stands. */
export const TEMPLE_COLUMNS: readonly Solid[] = [
  [-22, 11.6, 5],
  [-22, -11.6, 15],
  [-11, 11.6, 15],
  [-11, -11.6, 15],
  [0, 11.6, 9],
  [0, -11.6, 15],
  [11, 11.6, 15],
  [11, -11.6, 7],
  [22, 11.6, 15],
  [22, -11.6, 15],
].map(([x, z, h]) => solid(x, z, 2.2, h));

/** Half the liner's bow's width, `u` of the way from the tear to the stem. */
export const bowHalf = (u: number): number =>
  14 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.25) / 0.75) ** 2.2));
export const BOW = { tear: -26, stem: 30 } as const;

/** Stalks in the jelly garden. */
export const JELLIES: readonly Solid[] = [
  [0, 0, 26],
  [13, 6, 17],
  [-12, 9, 21],
  [4, -15, 19],
  [-14, -9, 14],
  [17, -11, 11],
  [2, 18, 12],
].map(([x, z, h]) => solid(x, z, 1.6, h));

export const FOOTPRINTS: Readonly<Record<LandmarkId, Footprint>> = {
  // The paved apron, 40 across, is round (27, 0). The slipway goes up beside
  // the tower and off the end of the quay.
  lighthouse: {
    r: 48,
    solids: [solid(-13, -14, 12, 46), solid(4, -22, 2.4, 9)],
    ramps: [{ x: -8, z: 12, yaw: Math.PI, long: 30, wide: 15, high: 8 }],
  },
  // The rim is low enough to drive over; the plug leans on its rocks.
  plugrim: {
    r: 38,
    solids: wall(-29, -10, -29, 10, 4.4, 24),
    ramps: [],
  },
  deeppool: { r: 25, solids: POOL_ROCKS, ramps: [] },

  temple: {
    r: 32,
    solids: [...TEMPLE_COLUMNS, solid(6, -23, 4.6, 8)],
    ramps: [],
  },
  // Up from −z and off the end at +z; under it, along x.
  archreef: {
    r: 42,
    solids: [...wall(-7, -2, 7, -2, 3, 8), ...wall(-7, 25, 7, 25, 3.4, 13)],
    ramps: [
      { x: 0, z: -18, yaw: Math.PI / 2, long: 36, wide: 14, high: 15 },
      { x: 0, z: 14, yaw: Math.PI / 2, long: 28, wide: 14, high: 0, base: 15 },
    ],
  },
  galleonribs: {
    r: 38,
    solids: [-26, -19.5, -13, -6.5, 0, 6.5, 13, 19.5]
      .flatMap((x) => [solid(x, 11.8, 1.9, 13), solid(x, -11.8, 1.9, 13)])
      .concat(solid(28, 15, 3, 9)),
    ramps: [],
  },

  // In through the tear at −x or the hole in one side, out through the hole
  // in the other.
  linerbow: {
    r: 38,
    solids: Array.from({ length: 19 }, (_, i) => {
      const u = i / 18;
      const x = BOW.tear + (BOW.stem - BOW.tear) * u;
      const z = Math.max(0, bowHalf(u) - 1);
      return [solid(x, z, 2, 26), solid(x, -z, 2, 26)];
    })
      .flat()
      .filter((s) => Math.abs(s.x + 5) > 11.4),
    ramps: [],
  },
  // The hull is at −z; its deck has slid off to +z.
  linerstern: {
    r: 40,
    solids: [
      ...wall(-22, -21, 14, -21, 3, 28),
      ...wall(-22, -3, 14, -3, 3, 28),
      ...wall(-22, -12, 20, -12, 5, 28),
      solid(17, 8, 1.4, 10),
      solid(17, 20, 1.4, 10),
    ],
    ramps: [{ x: 0, z: 14, yaw: 0, long: 40, wide: 17, high: 14 }],
  },
  // The way through is along x at z = −17; the ramp climbs onto the one that
  // lies across, and off its far side.
  containers: {
    r: 46,
    solids: [
      ...wall(-22, -26.9, 18, -26.9, 0.8, 13),
      ...wall(-22, -7.1, 18, -7.1, 0.8, 13),
      ...wall(12, 0, 12, 30, 4, 10),
      ...wall(22, 0, 22, 30, 4, 10),
      ...wall(1, 11, 1, 21, 3, 7),
      solid(-4, -35, 7, 30),
      solid(17, -36, 6, 7),
    ],
    ramps: [
      { x: -12, z: 16, yaw: 0, long: 38, wide: 19, high: 13.4 },
      { x: 17, z: 15, yaw: 0, long: 20, wide: 40, high: 0, base: 13.4 },
    ],
  },
  crane: {
    r: 44,
    solids: [
      ...wall(17, -12, 17, 12, 3, 12),
      solid(22, -19, 6, 16),
      solid(10, -22, 4, 9),
    ],
    ramps: [{ x: -8, z: 0, yaw: 0, long: 58, wide: 12, high: 20 }],
  },

  // Low enough to drive over.
  geyser: { r: 13, solids: [], ramps: [] },
  smokerstack: {
    r: 18,
    solids: [solid(0, 0, 8, 34), solid(9, 6, 4.4, 20), solid(-7, 9, 3.6, 13)],
    ramps: [],
  },
  // Through it along x.
  basaltgate: {
    r: 28,
    solids: [-7.5, 0, 7.5].flatMap((x) => [
      solid(x, 15.5, 5.4, 22),
      solid(x, -15.5, 5.4, 26),
    ]),
    ramps: [],
  },
  // Up and over along x, or off the top; the lava runs under it along z.
  lavabridge: {
    r: 46,
    solids: [...wall(-14, -4, -14, 4, 3.4, 7), ...wall(14, -4, 14, 4, 3.4, 7)],
    ramps: [
      { x: -27, z: 0, yaw: 0, long: 34, wide: 15, high: 14 },
      { x: 0, z: 0, yaw: 0, long: 20, wide: 15, high: 0, base: 14 },
      { x: 27, z: 0, yaw: Math.PI, long: 34, wide: 15, high: 14 },
    ],
  },

  // Through it along x.
  icearch: {
    r: 38,
    solids: [-15, -7.5, 0, 7.5, 15].flatMap((x) => [
      solid(x, 16.5, 6, 30),
      solid(x, -16.5, 6, 30),
    ]),
    ramps: [],
  },
  // The ship is at −z, the slope beside her.
  frozenship: {
    r: 40,
    solids: [
      ...wall(-18, -9, 18, -9, 7, 16),
      ...wall(-16, -14, 16, -14, 6, 14),
    ],
    ramps: [{ x: 0, z: 9, yaw: 0, long: 38, wide: 16, high: 13 }],
  },
  // Up one, a hop, up the next, and off; the third stands apart.
  icesteps: {
    r: 38,
    solids: wall(13, -11, 13, -5, 4, 7),
    ramps: [
      { x: -20, z: -8, yaw: 0, long: 24, wide: 16, high: 8.5 },
      { x: 6, z: -8, yaw: 0, long: 28, wide: 16, high: 8.5, base: 6 },
      { x: 2, z: 18, yaw: Math.PI, long: 26, wide: 15, high: 9 },
    ],
  },
  snowman: { r: 14, solids: [solid(0, 0, 9, 28)], ramps: [] },

  // Through it along x; the tail bends away to −z.
  whaleribs: {
    r: 46,
    solids: [-26, -18, -10, -2, 6, 14]
      .flatMap((x) => [solid(x, 12, 1.6, 12), solid(x, -12, 1.6, 12)])
      .concat(
        wall(24, 13.4, 40, 10.6, 1.8, 5),
        wall(24, -13.4, 40, -10.6, 1.8, 5)
      ),
    ramps: [],
  },
  divingbell: {
    r: 17,
    solids: [solid(0, 0, 7.4, 20), solid(-10, 8, 3.4, 6)],
    ramps: [],
  },
  jellygarden: { r: 24, solids: JELLIES, ramps: [] },
  // In between the flukes, up the shank, and off past the ring.
  anchorstone: {
    r: 44,
    solids: [
      solid(-24, 16, 4.5, 16),
      solid(-24, -16, 4.5, 16),
      ...wall(16, -4, 16, 4, 5, 9),
    ],
    ramps: [{ x: 0, z: 0, yaw: 0, long: 48, wide: 12, high: 18 }],
  },
  ...BONES_FOOTPRINTS,
  ...CITY_FOOTPRINTS,
  ...AIRPORT_FOOTPRINTS,
  ...CANYON_FOOTPRINTS,
  ...CASTLE_FOOTPRINTS,
};

export const THROUGHS: Readonly<
  Partial<Record<LandmarkId, readonly Through[]>>
> = {
  temple: [{ x: 0, z: 0, yaw: 0, long: 60 }],
  archreef: [{ x: 0, z: 11.4, yaw: 0, long: 40 }],
  galleonribs: [{ x: 0, z: 0, yaw: 0, long: 76 }],
  linerbow: [{ x: -5, z: 0, yaw: Math.PI / 2, long: 60 }],
  containers: [{ x: -2, z: -17, yaw: 0, long: 60 }],
  basaltgate: [{ x: 0, z: 0, yaw: 0, long: 50 }],
  lavabridge: [{ x: 0, z: 0, yaw: Math.PI / 2, long: 50 }],
  icearch: [{ x: 0, z: 0, yaw: 0, long: 70 }],
  whaleribs: [{ x: 0, z: 0, yaw: 0, long: 88 }],
  ...BONES_THROUGHS,
  ...CITY_THROUGHS,
  ...AIRPORT_THROUGHS,
  ...CANYON_THROUGHS,
  ...CASTLE_THROUGHS,
};
