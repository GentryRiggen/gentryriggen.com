import type { Lamp } from "../../../rooms/real/lamps";
import type { Recipe } from "../../../rooms/real/recipe";
import { BAKE } from "./bake";

/** The armoury, for the look: numbers as in tattletale-rooms/armoury/room.py. */

const FIRE = [1, 0.57, 0.27] as const;
/** Where each torch burns, and which way it comes out of which wall. */
const TORCHES = [
  [3.2, 2.2, 0.42, 0, 1, "far"],
  [6.4, 2.2, 0.42, 0, 1, "far"],
  [0.3, 2.2, 3.95, 1, 0, "west"],
  [4.8, 2.2, 6.1, 0, -1, "near"],
] as const;

const LAMPS: readonly Lamp[] = [
  ...TORCHES.map(([x, y, z, dx, dz]): Lamp => ({
    at: [x + dx * 0.03, y + 0.14, z + dz * 0.03],
    // Down and out: under it is where its own row stands.
    to: [x + dx * 1.03, y - 1.1, z + dz * 1.03],
    fov: 148,
    color: FIRE,
    watts: 84,
    fire: true,
  })),
  {
    at: [4.8, 2.6, 3.25],
    to: [4.81, 0, 3.26],
    fov: 150,
    color: [1, 0.75, 0.52],
    watts: 20,
  },
  {
    at: [0, 0, 0],
    to: [7.4, 1.1, 3.4],
    fov: 0,
    color: [0.42, 0.62, 1],
    watts: 13,
    sun: true,
  },
];

const STUFF: Recipe["stuff"] = {
  kinds: {
    map: "kinds_color",
    normal: "kinds_normal",
    orm: "kinds_orm",
    oneSided: true,
  },
  clank: {
    map: "clank_color",
    normal: "clank_normal",
    orm: "clank_orm",
    oneSided: true,
  },
  plume: {
    color: [0.42, 0.016, 0.014],
    rough: 0.85,
    sheen: true,
    double: true,
  },
  stone: {
    map: "stone_color",
    normal: "stone_normal",
    orm: "stone_orm",
    color: [0.84, 0.94, 1.1],
    bump: 1.2,
    matte: true,
  },
  flags: {
    map: "flags_color",
    normal: "flags_normal",
    orm: "flags_orm",
    color: [0.74, 0.85, 1],
    roughMul: 0.8,
  },
  oak: {
    map: "oak_color",
    normal: "oak_normal",
    orm: "oak_orm",
    roughMul: 0.9,
  },
  ashlar: {
    color: [0.2, 0.195, 0.18],
    normal: "grit_normal",
    rough: 0.82,
    matte: true,
  },
  iron: { color: [0.022, 0.021, 0.02], metal: 0.7, rough: 0.5 },
  steel: { color: [0.55, 0.56, 0.58], metal: 1, rough: 0.3 },
  red: { color: [0.27, 0.022, 0.018], rough: 0.92, sheen: true, double: true },
  cream: { color: [0.62, 0.52, 0.36], rough: 0.92, double: true },
  blue: { color: [0.03, 0.07, 0.24], rough: 0.92, sheen: true, double: true },
  gold: { color: [0.62, 0.36, 0.07], rough: 0.85, double: true },
  wax: { color: [0.75, 0.62, 0.42], rough: 0.6 },
};

/** Three slits in a wall two feet thick, x = 9.6 to 10.22. */
const PANE = /* glsl */ `
  float pane(vec3 p) {
    if (p.x > 9.6 || p.x < 0.0) return 0.0;
    float t = (10.22 - p.x) / uMoon.x;
    float e = 0.012 + 0.022 * t;
    vec2 w = p.yz + uMoon.yz * t; // where this ray of moon crossed the wall
    float s = abs(w.y - 3.2);
    s = min(s, abs(s - 1.65));
    return smoothstep(1.35 - e, 1.35 + e, w.x) * (1.0 - smoothstep(2.95 - e, 2.95 + e, w.x))
      * (1.0 - smoothstep(0.1 - e, 0.1 + e, s));
  }
`;

const flame = ([x, y, z, , , wall]: (typeof TORCHES)[number], i: number) =>
  [
    [x - 0.012, y - 0.035, z, 0.17, 0.31, i * 1.7, wall],
    [x + 0.018, y - 0.03, z + 0.012, 0.12, 0.21, i * 1.7 + 0.6, wall],
  ] as const;

export const ARMOURY_RECIPE: Recipe = {
  base: "/tattletale/rooms/armoury/",
  bake: BAKE,
  pictures: [
    "kinds_color",
    "kinds_normal",
    "kinds_orm",
    "clank_color",
    "clank_normal",
    "clank_orm",
    "stone_color",
    "stone_normal",
    "stone_orm",
    "flags_color",
    "flags_normal",
    "flags_orm",
    "oak_color",
    "oak_normal",
    "oak_orm",
    "grit_normal",
    "light",
  ],
  stuff: STUFF,
  glows: {
    night: { color: [0.2, 0.36, 0.9], power: 1.6 },
    // For whoever looks down from outside.
    sky: { color: [0.008, 0.021, 0.072], power: 1 },
    star: { color: [0.8, 0.9, 1], power: 1.5 },
    lead: { color: [0.002, 0.003, 0.004], power: 1 },
    wick: { color: [1, 0.6, 0.26], power: 9 },
  },
  lamps: LAMPS,
  moon: [1, 0.58, -0.16],
  moonBox: { wide: 3.4, tall: 2.4, deep: 14 },
  haze: [
    [0, 0.0015],
    [1, 0.0015],
    [2, 0.0015],
    [3, 0.0012],
    [4, 0.0009],
  ],
  beam: {
    pane: PANE,
    color: [0.0042, 0.0068, 0.0132],
    far: 9,
    motes: 170,
    // Down the three beams, from the slits to the flags.
    mote(r) {
      const t = r() * 4.4;
      const slit = [1.55, 3.2, 4.85][Math.floor(r() * 3)];
      return [
        9.5 - t,
        Math.max(0.1, 1.0 + r() * 1.6 - t * 0.58),
        slit + (r() - 0.5) * 0.3 + t * 0.16,
      ];
    },
  },
  flames: TORCHES.flatMap(flame),
  fire: [1.56, 0.89, 0.42],
  flicker: 0.32,
  walls: {
    far: ["wall_n"],
    near: ["wall_s"],
    west: ["wall_w"],
    east: ["wall_e", "outside_e"],
    ceiling: ["ceiling"],
  },
  exposure: 3.7,
  // Seen from outside it is the whole hall: lighter, and still night.
  open: { fill: [0.2, 0.18, 0.18], night: [0.0021, 0.0028, 0.0052] },
  extras: ["clank"],
};
