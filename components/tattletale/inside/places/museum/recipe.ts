import type { Recipe } from "@/components/tattletale/rooms/real/recipe";
import { BAKE } from "./bake";
import { LAMPS, MOON } from "./lights";

/** The museum's hall, for the look: numbers as in museum/room.py. */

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
  bones: {
    map: "bones_color",
    normal: "bones_normal",
    orm: "bones_orm",
    roughMul: 0.95,
    bump: 1.15,
  },
  floor: { map: "floor_color", orm: "floor_orm" },
  blocks: {
    map: "blocks_color",
    normal: "blocks_normal",
    rough: 0.8,
    matte: true,
  },
  stone: {
    color: [0.36, 0.3, 0.22],
    normal: "plaster_normal",
    rough: 0.8,
    matte: true,
  },
  plaster: {
    color: [0.4, 0.34, 0.26],
    normal: "plaster_normal",
    rough: 0.9,
    matte: true,
  },
  marble: { map: "marble_color", rough: 0.3 },
  green: { color: [0.028, 0.075, 0.058], rough: 0.25 },
  walnut: {
    map: "walnut_color",
    normal: "walnut_normal",
    orm: "walnut_orm",
    bump: 0.6,
    double: true,
  },
  brass: { color: [0.78, 0.53, 0.23], metal: 1, rough: 0.28, double: true },
  iron: { color: [0.022, 0.036, 0.05], metal: 0.4, rough: 0.45, double: true },
  velvet: {
    color: [0.17, 0.014, 0.018],
    normal: "velvet_normal",
    rough: 0.8,
    sheen: true,
    matte: true,
    double: true,
  },
  felt: {
    color: [0.05, 0.085, 0.075],
    normal: "velvet_normal",
    rough: 0.95,
    matte: true,
  },
};

/**
 * The roof is one long vault of glass: 14 m of it, from z 1.82 to 7.18, with
 * an iron arch every metre and a half. What is under the galleries the moon
 * only reaches from the side.
 */
const PANE = /* glsl */ `
  float pane(vec3 p) {
    if (p.x < 0.0 || p.x > 14.0 || p.z < 0.0 || p.z > 9.0 || p.y > 8.2) return 0.0;
    float up = max(0.0, 7.4 - p.y) / uMoon.y;
    vec2 w = p.xz + uMoon.xz * up; // where this ray of moon crossed the glass
    vec2 g = p.xz + uMoon.xz * max(0.0, 3.62 - p.y) / uMoon.y; // and the galleries
    float e = 0.04 + 0.022 * up;
    float in_ = smoothstep(2.25 - e, 2.25 + e, w.y) * (1.0 - smoothstep(6.75 - e, 6.75 + e, w.y))
      * smoothstep(0.0, 2.0 * e, w.x) * (1.0 - smoothstep(14.0 - 2.0 * e, 14.0, w.x));
    if (p.y < 3.62) in_ *= smoothstep(1.75 - e, 1.75 + e, g.y) * (1.0 - smoothstep(7.25 - e, 7.25 + e, g.y));
    float rib = abs(fract(w.x / 1.4) - 0.5) * 1.4;
    float bar = abs(w.y - 4.5);
    return in_ * smoothstep(0.03, 0.06 + e, 0.7 - rib) * smoothstep(0.02, 0.05 + e, bar);
  }
`;

/** What comes away to look in from outside, as named in room.py. */
const WALLS: Recipe["walls"] = {
  far: ["back", "roof_back"],
  near: ["front"],
  west: ["west"],
  east: ["east"],
  ceiling: ["roof_front"],
};

export const MUSEUM: Recipe = {
  base: "/tattletale/rooms/museum/",
  bake: BAKE,
  pictures: [
    "atlas_color",
    "atlas_normal",
    "atlas_orm",
    "floor_color",
    "floor_orm",
    "blocks_color",
    "blocks_normal",
    "marble_color",
    "plaster_normal",
    "velvet_normal",
    "walnut_color",
    "walnut_normal",
    "walnut_orm",
    "sky_color",
    "bones_color",
    "bones_normal",
    "bones_orm",
    "kinds_color",
    "kinds_normal",
    "kinds_orm",
    "light",
  ],
  stuff: STUFF,
  glows: {
    sky: { color: [0.75, 0.9, 1.1], power: 0.34, map: "sky_color" },
    globe: { color: [1, 0.66, 0.34], power: 2.2 },
    bulb: { color: [1, 0.62, 0.3], power: 6 },
    // What is left of the near pillars, cut off to look in.
    stub: { color: [1, 0.72, 0.45], power: 0.13, map: "marble_color" },
  },
  lamps: LAMPS,
  isNear: (lamp, x, radius) =>
    LAMPS[lamp].sun || Math.abs(x - LAMPS[lamp].at[0]) < 4.2 + radius,
  moon: MOON,
  moonBox: { wide: 8, tall: 9, deep: 26 },
  haze: LAMPS.flatMap((l, i): [number, number][] =>
    l.sun ? [] : [[i, l.watts > 50 ? 0.0011 : 0.0009]]
  ),
  beam: {
    pane: PANE,
    color: [0.0012, 0.0021, 0.0042],
    far: 16,
    motes: 260,
    mote: (r) => [0.6 + r() * 12.8, 0.15 + r() * 4.2, 2.3 + r() * 4.4],
  },
  flames: [],
  fire: [0, 0, 0],
  walls: WALLS,
  exposure: 2.1,
  // In among it all, and with his eyes, more of it is lamplight than moon.
  lens: {
    eyes: {
      focus: 3,
      blur: 0.14,
      near: 0.2,
      grain: 0.03,
      corners: 0.45,
      light: 1.7,
    },
    place: {
      focus: 3,
      blur: 0.3,
      near: 0.6,
      grain: 0.03,
      corners: 0.6,
      light: 1.25,
    },
  },
  lampsAtOnce: 2,
  extras: ["bones"],
};
