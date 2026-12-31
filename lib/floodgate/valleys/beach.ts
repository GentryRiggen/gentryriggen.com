/**
 * Castle Beach: a stream through the dunes, soft sand and a sea with waves.
 *
 * - Near rock pool: on the stream's own way to the sea.
 * - The castle's moat: a dry ring dug lower than the sea. Dig from the water's
 *   edge and the waves fill it, or lead the stream there.
 * - The high rock pool: up on the rocks at the right. Lead the stream behind the
 *   dunes, or dam the gap in them until the lake runs that way.
 */
import { STUFF, type Ground, type Valley } from "@/lib/floodgate/types";
import { ridges, rolls } from "./noise";
import {
  banked,
  carve,
  down,
  ease,
  grove,
  inside,
  mix,
  mound,
  path,
  row,
} from "./shaping";

const stream = path([
  [-4, -66, 10, 2.6, 5],
  [-5, -55, 9.4, 2.6, 5],
  [-12, -45, 8.6, 3, 6],
  [-9, -34, 7.7, 2.6, 4],
  [-10, -25, 6.7, 2.2, 4],
  [-15, -18.5, 5.8, 2.4, 3.4],
  // Narrow here, so a flood backs up and comes over to the houses.
  [-20, -13, 5.2, 1.2, 2],
  [-26, -8, 4.3, 2.6, 4],
  [-29, 2, 2.8, 2.8, 4],
  [-25, 13, 1.4, 2.6, 4],
  [-27, 24, -0.2, 3.4, 5],
  [-28, 36, -2.4, 5, 7],
]);
/** The low way behind the dunes to the high rock pool. */
const slack = path([
  [-6, -41, 10, 2.6, 5],
  [6, -38, 9.8, 2.6, 6],
  [20, -31, 8.4, 2.6, 6],
  [31, -21, 6.6, 2.6, 6],
  [37, -10, 4.9, 2.6, 5],
  [39, -2, 4.7, 3, 4],
  [41, 8, 3, 2.2, 4],
  [38, 22, 0, 2.8, 6],
]);

/** Where a flood comes over the bank, and the way it takes to the houses. The
 * open gate stays under the brim, a flood does not. */
const BRIM = 7;
const spill = path([
  [-14, -19, BRIM, 3, 3],
  [-10, -15.5, BRIM, 3, 3],
  [-7, -13, 4.7, 3.4, 4],
  [-4, -11, 4.3, 4, 4],
]);

function shape(x: number, z: number): Ground {
  const soft = rolls(x, z, 32, 3, 101);
  // The beach slopes into the water; the shore wanders.
  const out = z + soft * 7 - 6 * mound(x, z, 34, 24, 26, 20);
  let y = 12.4 - 9.6 * down(z) * 1.62;
  y = mix(y, -5.4, ease(8, 60, out));
  y += soft * 0.5;

  // Two rows of dunes, crests across the wind.
  const crest = 0.45 + 0.75 * ridges(x + z * 0.4, z * 1.8, 24, 3, 105);
  y += 7.5 * crest * mound(x, z, -40, -34, 32, 16, 0.15);
  y += 8.5 * crest * mound(x, z, 14, -27, 24, 11, -0.2);
  y += 9 * crest * mound(x, z, 44, -46, 34, 20, 0.1);
  y += 9 * crest * mound(x, z, -46, -58, 30, 18);
  y += 4 * mound(x, z, 14, -58, 18, 12);
  // The rocks on the right, and a few at the near pool.
  const knob = 0.4 + 0.8 * ridges(x, z, 11, 3, 111);
  const rocks =
    7.5 * knob * mound(x, z, 48, -4, 20, 22) +
    3.6 * knob * mound(x, z, -40, 3, 13, 12);
  y += rocks;

  y = mix(y, 4, inside(x, z, 39, -4, 3.6, 3));
  // The houses' flat behind a low bank of sand.
  y += 2.2 * mound(x, z, -4, -0.5, 20, 7, 0.25);
  y += 2.6 * mound(x, z, -14, -9, 9, 6, 0.5);
  const town = inside(x, z, 0, -10.5, 6.5, 4);
  y = mix(y, 4.4 + soft * 0.2, town);
  const s = stream(x, z);
  y = banked(y, s, 2.3 * ease(0, 2.5, s.y), 5);
  y = carve(y, slack(x, z));
  y = carve(y, spill(x, z));
  y = carve(y, s);
  y = mix(y, 2.4, inside(x, z, -28.5, 3, 3.8, 3));

  // The castle stands on a round of sand with a dry ring round it.
  const ring = Math.hypot(x - 10, z - 12);
  y = mix(y, 2.4, 1 - ease(9, 14, ring));
  y = mix(y, -0.7, 1 - ease(1.1, 2.4, Math.abs(ring - 6)));

  // Ripples on the sand.
  y += rolls(x * 0.7, z * 2, 5, 2, 121) * 0.16;
  const isRock = rocks > 1.5 && s.d > s.wide;
  const isGrass = !isRock && y > 7.6 + soft * 2.4;
  // The stream's own bed is darker, packed sand.
  const isBed = !isRock && s.d < s.wide + 1 && y > 0.4;
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 4, mix(3, -9, ease(-50, 30, z)))),
    hard: isRock ? 0.95 : isGrass ? 0.4 : isBed ? 0.3 : y < 2 ? 0.24 : 0.17,
    stuff: isRock
      ? STUFF.rock
      : isBed
        ? STUFF.earth
        : isGrass
          ? STUFF.grass
          : STUFF.sand,
  };
}

export const BEACH: Valley = {
  id: "beach",
  name: "Castle Beach",
  shape,
  look: {
    grass: 0x8fa35c,
    dry: 0xd9c48e,
    earth: 0xb8925f,
    rock: 0x7d7672,
    sand: 0xecd5a4,
    shallow: 0x79d6cc,
    deep: 0x12607e,
    skyTop: 0x6ea3c4,
    skyLow: 0xfde3c0,
    sun: 0xffe6b8,
    sunYaw: -0.23,
    sunHigh: 0.65,
  },
  sources: [{ kind: "water", x: -5, z: -56, r: 3, rate: 40 }],
  sea: { level: 0, sides: ["south"], wave: { height: 0.35, every: 7 } },
  goals: [
    {
      id: "near",
      kind: "water",
      drawn: "rockpool",
      x: -28.5,
      z: 3,
      r: 3,
      need: 0.4,
    },
    {
      id: "moat",
      kind: "water",
      drawn: "moat",
      x: 10,
      z: 12,
      r: 7,
      need: 0.2,
    },
    {
      id: "high",
      kind: "water",
      drawn: "rockpool",
      x: 39,
      z: -4,
      r: 2.8,
      need: 0.3,
    },
  ],
  finds: [
    // Low on the beach, still above the sea, or its hole would fill and hide
    // it. Clue: a post stands on the bare sand with nothing tied to it.
    { id: "anchor", x: -6, z: 16, y: 0.4, r: 1.8, yaw: 0.4 },
    // In the beach at the right. Clue: stones in two rows, like ribs.
    { id: "whale", x: 30, z: 11, y: -0.2, r: 3.4, yaw: 0.3 },
    // In the dune by the gap. Clue: a rowboat lies up there, far from any water.
    { id: "bottle", x: 5, z: -29, y: 11.4, r: 1.1, yaw: 0 },
  ],
  things: [
    { kind: "sandcastle", x: 10, z: 12 },
    { kind: "house", x: -4.5, z: -12.5, yaw: 0.3 },
    { kind: "house", x: 3, z: -13, yaw: 0 },
    { kind: "house", x: 8, z: -8, yaw: -0.4 },
    { kind: "beachhut", x: -12, z: 6, yaw: 0.1 },
    { kind: "beachhut", x: -8.4, z: 6.6, yaw: 0.05 },
    { kind: "beachhut", x: -4.8, z: 7, yaw: 0 },
    { kind: "jetty", x: -12, z: 24, yaw: 0 },
    { kind: "signpost", x: -6, z: 18.6 },
    { kind: "rowboat", x: 7.5, z: -27, yaw: 0.8 },
    { kind: "rowboat", x: -18, z: 14, yaw: 0.3 },
    { kind: "boulder", x: 27, z: 8.6, size: 0.45 },
    { kind: "boulder", x: 29.4, z: 8.2, size: 0.55 },
    { kind: "boulder", x: 31.8, z: 8.8, size: 0.5 },
    { kind: "boulder", x: 27.4, z: 13, size: 0.45 },
    { kind: "boulder", x: 29.8, z: 13.6, size: 0.55 },
    { kind: "boulder", x: 32, z: 13.4, size: 0.5 },
    { kind: "beachball", x: 18, z: 21 },
    { kind: "tent", x: 22, z: 2, yaw: 0.3 },
    ...row("fence", [-6, -17], [6, -19], 5),
    ...grove(["pine"], 46, -47, 11, 7, 4, 4),
    ...grove(["pine", "bush"], -48, -54, 10, 6, 5, 4),
    ...grove(["bush"], -42, -32, 10, 5, 6, 4),
  ],
  gate: { x: -5, z: -58, yaw: 0 },
  view: { yaw: -0.15, pitch: 0.75, far: 172, x: 0, z: 0 },
  hold: { town: { x: 2, z: -10, r: 8 }, earth: 470, step: 0.85 },
};
