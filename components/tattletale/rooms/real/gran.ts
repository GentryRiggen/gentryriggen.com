import { BAKE } from "./bake";
import { round, type Lamp } from "./lamps";
import type { Recipe } from "./recipe";

/** Gran's living room and hall, for the look: numbers as in real/room.py. */

const WARM = [1, 0.56, 0.25] as const;

const LAMPS: readonly Lamp[] = [
  {
    at: [5.5, 1.43, 4.6],
    to: [5.49, 0, 4.59],
    fov: 128,
    color: WARM,
    watts: 62,
    cone: 0.44,
  },
  ...round([4.9, 0.93, 1.0], [1, 0.55, 0.24], 9),
  {
    at: [3.1, 0.3, 0.3],
    to: [3.1, 0.25, 2],
    fov: 130,
    color: [1, 0.36, 0.09],
    watts: 34,
    fire: true,
  },
  {
    at: [0, 0, 0],
    to: [3.2, 0.4, 2.6],
    fov: 0,
    color: [0.36, 0.55, 1],
    watts: 7,
    sun: true,
  },
  {
    at: [2.45, 1.965, 0.5],
    to: [2.46, 0, 0.56],
    fov: 118,
    color: WARM,
    watts: 11,
    cone: 0.52,
  },
  {
    at: [3.75, 1.965, 0.5],
    to: [3.74, 0, 0.56],
    fov: 118,
    color: WARM,
    watts: 11,
    cone: 0.52,
  },
  {
    at: [-1.35, 2.15, 2.45],
    to: [-1.34, 0, 2.46],
    fov: 142,
    color: [1, 0.6, 0.3],
    watts: 38,
  },
];

const STUFF: Recipe["stuff"] = {
  atlas: {
    map: "atlas_color",
    normal: "atlas_normal",
    orm: "atlas_orm",
    roughMul: 0.9,
    double: true,
  },
  kinds: {
    map: "kinds_color",
    normal: "kinds_normal",
    orm: "kinds_orm",
    oneSided: true,
  },
  cutout: { map: "cutout_color", rough: 0.5, cutout: true, double: true },
  floor: {
    map: "floor_color",
    normal: "floor_normal",
    orm: "floor_orm",
    roughMul: 0.82,
    bump: 0.9,
  },
  walnut: {
    map: "walnut_color",
    orm: "walnut_orm",
    roughMul: 0.72,
  },
  paper: {
    map: "wallpaper_color",
    normal: "plaster_normal",
    rough: 0.66,
    repeat: [0.37, 0.37],
    bump: 1.1,
    matte: true,
  },
  paint: {
    color: [0.205, 0.225, 0.155],
    rough: 0.36,
    normal: "plaster_normal",
    repeat: [1.3, 1.3],
    bump: 0.7,
  },
  plaster: {
    color: [0.62, 0.56, 0.45],
    rough: 0.85,
    normal: "plaster_normal",
    bump: 1.2,
    matte: true,
  },
  brick: {
    map: "brick_color",
    normal: "brick_normal",
    rough: 0.9,
    bump: 1.3,
    matte: true,
  },
  rug: {
    map: "rug_color",
    normal: "carpet_normal",
    rough: 0.95,
    repeat: [4, 6],
    bump: 0.9,
    matte: true,
    sheen: true,
  },
  velvet: {
    color: [0.25, 0.035, 0.028],
    normal: "velvet_normal",
    rough: 0.86,
    bump: 0.7,
    matte: true,
    sheen: true,
    double: true,
  },
  linen: {
    color: [0.72, 0.62, 0.46],
    normal: "linen_normal",
    rough: 0.9,
    double: true,
  },
  books: {
    map: "books_color",
    normal: "linen_normal",
    rough: 0.55,
    repeat: [9, 3],
    bump: 0.5,
    double: true,
  },
  granny: {
    map: "granny_color",
    normal: "granny_normal",
    rough: 0.95,
    matte: true,
    bump: 1.2,
    sheen: true,
    double: true,
  },
  brass: { color: [0.78, 0.53, 0.23], metal: 1, rough: 0.27 },
  iron: { color: [0.03, 0.028, 0.026], metal: 0.5, rough: 0.42 },
  tile: { color: [0.016, 0.085, 0.062], rough: 0.07 },
  slate: { color: [0.045, 0.045, 0.048], rough: 0.24 },
  log: {
    color: [0.045, 0.027, 0.018],
    rough: 0.95,
    normal: "brick_normal",
    repeat: [3, 3],
    bump: 1.5,
  },
};

/** Two sashes of six panes each, in the wall x = 6. */
const PANE = /* glsl */ `
  float pane(vec3 p) {
    if (p.x > 6.0 || p.x < 0.0) return 0.0;
    float t = (6.1 - p.x) / uMoon.x;
    vec2 e = vec2(0.02 + 0.035 * t);
    vec2 w = p.yz + uMoon.yz * t; // where this ray of moon crossed the glass
    vec2 a = smoothstep(vec2(0.79, 2.04) - e, vec2(0.79, 2.04) + e, w) * (1.0 - smoothstep(vec2(2.24, 3.10) - e, vec2(2.24, 3.10) + e, w));
    float in_ = a.x * a.y;
    float m = min(abs(w.y - 2.57) - 0.045, min(abs(w.y - 2.145), abs(w.y - 2.995)) - 0.011);
    float r = min(abs(w.x - 1.28), abs(w.x - 1.77)) - 0.011;
    return in_ * smoothstep(-e.x * 0.4, e.x, min(m, r));
  }
`;

const PICTURES = [
  "atlas_color",
  "atlas_normal",
  "atlas_orm",
  "cutout_color",
  "floor_color",
  "floor_normal",
  "floor_orm",
  "walnut_color",
  "walnut_orm",
  "brick_color",
  "brick_normal",
  "plaster_normal",
  "carpet_normal",
  "velvet_normal",
  "linen_normal",
  "rug_color",
  "wallpaper_color",
  "books_color",
  "garden_color",
  "granny_color",
  "granny_normal",
  "kinds_color",
  "kinds_normal",
  "kinds_orm",
  "light",
];

/** What comes away to look in from outside, as named in room.py. */
const WALLS: Recipe["walls"] = {
  far: ["wall_n", "hall_n"],
  near: ["wall_s", "hall_s"],
  west: ["hall_w"],
  east: ["wall_e"],
  ceiling: ["ceiling"],
  "wall-back": ["wall_w"],
  "wall-front": ["wall_w"],
  "wall-over": ["wall_w"],
};

export const GRAN: Recipe = {
  base: "/tattletale/rooms/real/",
  bake: BAKE,
  pictures: PICTURES,
  stuff: STUFF,
  glows: {
    shade: { color: [1, 0.5, 0.2], power: 1.25, isShade: true },
    globe: { color: [1, 0.78, 0.56], power: 2.4, map: "atlas_color" },
    night: { color: [0.5, 0.72, 1], power: 0.52, map: "garden_color" },
    fairy: { color: [1, 0.55, 0.2], power: 9 },
    pane: { color: [0.09, 0.17, 0.36], power: 0.5 },
  },
  bulbs: [
    [5.5, 1.41, 4.6, 0.2],
    [2.45, 1.965, 0.5, 0.07],
    [3.75, 1.965, 0.5, 0.07],
  ],
  lamps: LAMPS,
  // The hall's lamp is nothing to most of the room, and the other way about.
  isNear: (lamp, x, radius) =>
    LAMPS[lamp].at[0] < 0 && !LAMPS[lamp].sun
      ? x - radius < 2.5
      : x + radius > -1.5,
  moon: [1, 0.62, -0.2],
  haze: [
    [0, 0.0015],
    [1, 0.0008],
    [6, 0.0009],
    [7, 0.0009],
    [4, 0.0012],
  ],
  beam: {
    pane: PANE,
    color: [0.00195, 0.00325, 0.0065],
    far: 7,
    motes: 190,
    // Spread along the moonbeam, from the window down to the rug.
    mote(r) {
      const t = r() * 4.6;
      return [
        5.9 - t,
        Math.max(0.1, 0.8 + r() * 1.5 - t * 0.62),
        2.0 + r() * 1.15 + t * 0.2,
      ];
    },
  },
  flames: [
    [3.05, 0.155, 0.2, 0.3, 0.27, 0.2],
    [3.17, 0.155, 0.24, 0.24, 0.2, 0.7],
    [2.99, 0.155, 0.25, 0.2, 0.17, 1.3],
  ],
  // Her own cup, on the low table: nobody can be that one.
  steam: { at: [3.12, 0.628, 2.6], wide: 0.17, tall: 0.3 },
  fire: [2.06, 0.74, 0.185],
  walls: WALLS,
  views: ["night"],
  exposure: 3.4,
  strings: 12,
  hasHall: true,
};
