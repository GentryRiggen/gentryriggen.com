/**
 * Castle Beach: a stream through the dunes, soft sand and a sea with waves.
 *
 * - Pond: on the stream's own way to the sea.
 * - The castle's moat: a dry ring dug lower than the sea. Dig from the water's
 *   edge and the waves fill it, or lead the stream there.
 * - Mill: behind the dunes on the right, higher than the stream. Dam the gap in
 *   the dunes and the lake runs there; or cut deep from far up the stream.
 * - Rock pool: in the headland, lower than the sea, with a wall of rock between.
 *   One blast and the sea does the rest.
 * - Field: on a shelf beside the gate, over a brim that only a full tank gets
 *   over. Or a dam just below it.
 */
import { STUFF, type Ground, type Valley } from "@/lib/floodgate/types";
import { noise, ridges, rolls } from "./noise";
import {
  banked,
  blendMax,
  carve,
  down,
  ease,
  grove,
  inside,
  mix,
  mound,
  path,
  row,
  steps,
} from "./shaping";

const stream = path([
  [-4, -66, 11.2, 2.6, 5],
  [-5, -55, 10.4, 2.8, 5],
  [-12, -45, 9.2, 3, 5],
  [-9, -34, 7.9, 2.6, 4],
  // The gap in the dunes: the place for a dam.
  [-10, -25, 6.7, 2.2, 4],
  [-15, -18.5, 5.8, 2.4, 3.4],
  // Narrow here, so a flood backs up and comes over to the houses.
  [-20, -13, 5.2, 1.2, 2],
  [-26, -8, 4.3, 2.6, 4],
  [-29, 2, 2.8, 2.8, 4],
  [-25, 13, 1.4, 3, 5],
  // It spreads out over the sand and is gone.
  [-27, 24, 0.1, 5, 8],
  [-28, 36, -2.4, 8, 12],
  [-28, 50, -5, 10, 14],
]);
/** The low way behind the dunes, past the mill and out to the sea. */
const slack = path([
  [-4, -40, 10.6, 2.6, 4],
  [6, -38, 10.3, 2.6, 6],
  [20, -31, 8.6, 2.6, 6],
  [28, -23, 7, 2.4, 5],
  [33, -14, 5.2, 2.6, 6],
  [32, -2, 3.8, 2.8, 6],
  [31, 10, 2, 3, 7],
  [31, 22, 0, 4, 9],
  [31, 34, -3, 6, 11],
  [30, 46, -5, 8, 12],
]);

/** Where a flood comes over the bank, and the way it takes to the houses. The
 * open gate stays under the brim, a flood does not. */
const BRIM = 7.3;
const spill = path([
  [-14, -19, BRIM, 3, 3],
  [-10, -15.5, BRIM, 3, 3],
  [-7, -13, 4.7, 3.4, 4],
  [-4, -11, 4.3, 4, 4],
]);
/** The sea's own way in to the wall of the rock pool. */
const inlet = path([
  [44, 50, -5, 4, 5],
  [46, 34, -3.6, 3, 3],
  [47, 23.8, -2.4, 2.4, 1.6],
]);

const CASTLE = { x: 10, z: 12 };
const FIELD = { x: -24, z: -46 };
const POOL = { x: 47, z: 14.5 };
/** x, z, how wide, how high from the sea bed: what is left of the headland. */
const STACKS = [
  [37.5, 43, 3, 10],
  [57, 45, 4.2, 12.5],
  [51.5, 50, 2.4, 8],
] as const;

/** Rows of dunes, gentle where the wind comes from and steep behind. */
function dunes(x: number, z: number): number {
  const bend = rolls(x, z, 34, 2, 131);
  const at = z / 15 + bend * 0.9 + x * 0.012;
  const n = Math.floor(at);
  const t = at - n;
  const crest = 0.55 + 0.6 * noise(x / 17 + n * 3.1, n * 7.3, 133);
  return crest * (t < 0.7 ? ease(0, 0.72, t) : 1 - ease(0.7, 1, t));
}

function shape(x: number, z: number): Ground {
  const soft = rolls(x, z, 32, 3, 101);
  // The beach slopes into the water; the shore wanders, with a bay in the middle.
  const out = z + soft * 7 + 4 * mound(x, z, 8, 34, 26, 22);
  let y = 12.4 - 9.6 * down(z) * 1.62;
  y = mix(y, -5.6, ease(8, 58, out));
  y += soft * 0.5;
  // What the last tide left: a low bank along the top of the beach.
  y += 0.55 * ease(12, 16, out) * ease(21, 17, out);

  // Dunes, high at both sides, lower where the wind blows through.
  const wild =
    mound(x, z, -46, -30, 30, 30) +
    0.85 * mound(x, z, 16, -25, 27, 14, -0.2) +
    1.1 * mound(x, z, 50, -44, 34, 26, 0.1) +
    0.9 * mound(x, z, -48, -60, 34, 20) +
    0.5 * mound(x, z, 14, -60, 22, 14);
  y += wild * (3.4 + 7.4 * dunes(x, z));
  // Hummocks with grass on them above the beach on the left.
  y += 2.6 * mound(x, z, -52, 4, 14, 12) * (0.7 + dunes(z, x));

  // The headland: steps of old stone, cliffs into the sea.
  const knob = rolls(x, z, 9, 3, 111);
  const cape = mound(x + knob * 3, z + knob * 3, 56, 12, 26, 32, 0.12);
  // Rugged at the edge, a calm back of turf: no pits in it.
  const top =
    11.5 * ease(0, 0.42, cape) +
    3 * knob * mix(1, 0.25, ease(0.4, 0.55, cape)) +
    1.4 * ease(0.45, 0.95, cape);
  const stone = -5.6 + steps(top + 3.2, 2.1, 0.5);
  const isCape = cape > 0.03 && top > 1.2 && stone > y - 0.4;
  y = blendMax(y, stone, 0.7);
  let stack = 0;
  for (const [sx, sz, r, high] of STACKS) {
    const up = ease(1.3, 0.5, Math.hypot(x - sx, z - sz) / r + knob * 0.3);
    stack = Math.max(stack, up);
    y = blendMax(y, -6 + high * up, 0.6);
  }

  // The houses' flat behind a low bank of sand.
  y += 2.2 * mound(x, z, -4, -0.5, 20, 7, 0.25);
  y += 1.8 * mound(x, z, 10, -1, 12, 6, 0.1);
  y += 2.6 * mound(x, z, -14, -9, 9, 6, 0.5);
  const town = inside(x, z, 0, -10.5, 6.5, 4);
  y = mix(y, 4.4 + soft * 0.2, town);
  const s = stream(x, z);
  y = banked(y, s, 2.3 * ease(0, 2.5, s.y), 5);
  const low = slack(x, z);
  y = banked(y, low, 1.6 * ease(1, 4, low.y), 4);
  y = carve(y, low);
  y = carve(y, spill(x, z));
  // The field's shelf, and the brim between it and the stream.
  const field = Math.hypot(x - FIELD.x, z - FIELD.z);
  y = mix(y, 11 + soft * 0.2, 1 - ease(4.4, 6.6, field));
  const lip = ease(4.8, 6.4, field) * ease(9.4, 7.6, field);
  y = mix(y, Math.max(y, 13.4), lip * ease(-20, -24, x));
  y = carve(y, s);
  y = mix(y, 2.4, inside(x, z, -28.5, 3, 3.8, 3));

  // The rock pool in its bowl, and the low wall that keeps the sea out.
  const bowl = Math.hypot(x - POOL.x, z - POOL.z);
  y = mix(y, 2.6 + knob * 0.4, inside(x, z, POOL.x, POOL.z + 5.4, 3.4, 2));
  const way = inlet(x, z);
  y = carve(y, way);
  y = mix(y, -1.5, 1 - ease(3.2, 4.6, bowl));

  // The castle stands on a round of sand with a dry ring round it.
  const ring = Math.hypot(x - CASTLE.x, z - CASTLE.z);
  y = mix(y, 2.4, 1 - ease(9, 14, ring));
  y = mix(y, -0.7, 1 - ease(1.1, 2.4, Math.abs(ring - 6)));

  // Turf on top of the headland.
  const isTurf =
    isCape && top > 10.6 && bowl > 9 && way.d > way.wide + way.bank + 1.4;
  const isRock =
    !isTurf && ((isCape && low.d > low.wide + 1) || stack > 0.02 || bowl < 7);
  // Ripples on the sand.
  if (!isRock) y += rolls(x * 0.7, z * 2, 5, 2, 121) * 0.16;
  const isField = field < 5;
  const isGrass =
    !isRock &&
    (isTurf ||
      isField ||
      y > 8.2 + soft * 2.4 + noise(x / 4, z / 4, 141) * 1.6);
  // The stream's own bed is darker, packed sand; so is each line of the tide.
  const isBed =
    !isRock && s.d < s.wide + 1 && s.y > 2 + noise(x / 3, z / 3, 145) * 1.3;
  const line = y + noise(x / 5, z / 5, 143) * 0.16;
  const isLine =
    !isRock &&
    z > 10 &&
    (Math.abs(line - 1.1) < 0.05 || Math.abs(line - 0.62) < 0.035);
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 4, mix(3, -9, ease(-50, 30, z)))),
    hard:
      isRock || isTurf
        ? 0.95
        : isGrass
          ? 0.4
          : isBed
            ? 0.3
            : y < 2
              ? 0.24
              : 0.17,
    stuff: isRock
      ? STUFF.rock
      : isBed || isLine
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
    grass: 0x7f9f4e,
    dry: 0xa9ab62,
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
  sea: { level: 0, sides: ["south"], wave: { height: 0.45, every: 7 } },
  goals: [
    {
      id: "pond",
      kind: "water",
      drawn: "pond",
      x: -28.5,
      z: 3,
      r: 3.4,
      need: 0.4,
    },
    {
      id: "moat",
      kind: "water",
      drawn: "moat",
      x: CASTLE.x,
      z: CASTLE.z,
      r: 7,
      need: 0.2,
    },
    {
      id: "mill",
      kind: "water",
      drawn: "wheel",
      x: 28,
      z: -23,
      r: 2.2,
      need: 0.3,
    },
    {
      id: "pool",
      kind: "water",
      drawn: "rockpool",
      x: POOL.x,
      z: POOL.z,
      r: 3,
      need: 0.4,
    },
    {
      id: "field",
      kind: "water",
      drawn: "field",
      x: FIELD.x,
      z: FIELD.z,
      r: 3.6,
      need: 0.25,
    },
  ],
  finds: [
    // Low on the beach, still above the sea, or its hole would fill and hide
    // it. Clue: a post stands on the bare sand with nothing tied to it.
    { id: "anchor", x: -6, z: 16, y: 0.4, r: 1.8, yaw: 0.4 },
    // In the beach at the right. Clue: stones in two rows, like ribs.
    { id: "whale", x: 25, z: 3, y: 0.7, r: 3.4, yaw: 0.3 },
    // In the dune by the gap. Clue: a rowboat lies up there, far from any water.
    { id: "bottle", x: 5, z: -27, y: 8.6, r: 1.1, yaw: 0 },
  ],
  things: [
    { kind: "sandcastle", x: CASTLE.x, z: CASTLE.z, size: 1.1 },
    { kind: "house", x: -4.8, z: -12, yaw: 0.35, size: 1.35 },
    { kind: "house", x: 1.6, z: -13.4, yaw: 0, size: 1.35 },
    { kind: "house", x: 7.2, z: -9, yaw: -0.4, size: 1.35 },
    { kind: "beachhut", x: -12, z: 6.6, yaw: 0.1, size: 1.25 },
    { kind: "beachhut", x: -8.4, z: 7, yaw: 0.05, size: 1.25 },
    { kind: "beachhut", x: -4.8, z: 7.4, yaw: 0, size: 1.25 },
    { kind: "jetty", x: -12, z: 24, yaw: 0, size: 1.1 },
    { kind: "signpost", x: -6, z: 18.6 },
    { kind: "rowboat", x: 7.5, z: -25, yaw: 0.8 },
    { kind: "rowboat", x: -17, z: 15, yaw: 0.3 },
    { kind: "boulder", x: 22, z: 0.6, size: 0.45 },
    { kind: "boulder", x: 24.4, z: 0.2, size: 0.55 },
    { kind: "boulder", x: 26.8, z: 0.8, size: 0.5 },
    { kind: "boulder", x: 22.4, z: 5, size: 0.45 },
    { kind: "boulder", x: 24.8, z: 5.6, size: 0.55 },
    { kind: "boulder", x: 27, z: 5.4, size: 0.5 },
    { kind: "beachball", x: 18, z: 21 },
    { kind: "tent", x: 20, z: -5, yaw: 0.3, size: 1.1 },
    ...row("fence", [-6, -17], [6, -19], 5),
    ...grove(["pine"], 50, -50, 9, 6, 4, 4),
    ...grove(["pine", "bush"], -48, -54, 10, 6, 5, 4),
    ...grove(["bush"], -46, -30, 10, 5, 6, 4),
  ],
  gate: { x: -5, z: -58, yaw: 0 },
  view: { yaw: -0.15, pitch: 0.75, far: 172, x: 0, z: 0 },
  tank: 0.4,
  hold: { town: { x: 2, z: -10, r: 8 }, earth: 470, step: 0.9 },
};
