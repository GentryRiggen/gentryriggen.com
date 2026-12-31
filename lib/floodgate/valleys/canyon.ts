/**
 * Red Canyon: high tables of red rock, and sand between them.
 *
 * The river comes in on the top table, falls over its edge to a ledge and from
 * there to the canyon floor, gets out by a slot between two walls (the place
 * for a dam), and crosses the flats in front, by the town.
 * - Pool: at the foot of the falls, so the open gate wakes it.
 * - Far oasis: right on the flats, behind a bank of soft sand. Dig, and again:
 *   sand runs back.
 * - Shelf oasis: in the valley on the left. A gap in the wall leads there, well
 *   above the river: dam the slot and the lake runs through it.
 * - Gold mine: in the side canyon on the right, behind a rockfall: Boom.
 * - Cliff garden: beside the ledge between the falls, up a step no ordinary
 *   river climbs. A full tank does, or a dam of stone at the ledge's edge.
 */
import { STUFF, type Ground, type Valley } from "@/lib/floodgate/types";
import { rolls } from "./noise";
import {
  banked,
  blendMax,
  carve,
  ease,
  grove,
  inside,
  mix,
  mound,
  path,
  row,
} from "./shaping";

const river = path([
  // The ground behind the gate is high, so that nothing runs off at the back.
  [-4, -68, 28, 4, 3],
  [-4, -60.5, 27, 4, 3],
  [-4, -56.5, 21, 4.4, 3],
  [-1, -46, 20.6, 3.2, 3],
  // The first fall, down to the ledge.
  [3, -40.5, 20.2, 2.4, 2],
  [4, -38, 15.4, 3.2, 2.2],
  [4, -33, 14.6, 4.2, 2.6],
  // The second, into the pool.
  [1, -28.5, 14.9, 2.2, 1.8],
  [0.5, -26, 8.6, 3.6, 2.4],
  [0, -19, 7.6, 5, 4],
  [2, -10, 8.1, 3.4, 3],
  [4.5, -3, 7.9, 2.8, 2.6],
  // The slot.
  [5, 3, 7.6, 1.7, 1.4],
  [4, 11, 6.6, 1.7, 1.4],
  [5, 17, 5.2, 2.6, 3],
  [8, 24, 4.2, 2.6, 3.4],
  // Narrow here, so a flood backs up and comes over towards the town.
  [10, 32, 3.5, 0.8, 1.4],
  [14, 41, 2.2, 3, 5],
  [10, 54, 1.2, 3, 5],
  [8, 68, 0.3, 3.2, 5],
]);

/** Through the gap in the left wall to the shelf, then on to the front. */
export const SADDLE = 11.6;
const west = path([
  [-3, -9, SADDLE - 0.5, 2.2, 3],
  [-12, -8, SADDLE, 2, 2.4],
  [-21, -8.5, SADDLE - 0.5, 2.2, 3],
  [-29, -9, 9.8, 3, 4],
  [-35, -6, 9, 4, 4],
  [-37, 4, 9.2, 2, 4],
  [-38, 14, 6.6, 2.2, 4],
  [-35, 27, 3.8, 2.4, 5],
  // Narrow: what is sent this way to spare the town can come back to it.
  [-26, 42, 2.4, 1, 2.6],
  [-23, 50, 1.8, 2.6, 6],
  [-20, 68, 0.6, 3, 6],
]);

/** The side canyon with the mine. The river stands in its mouth. */
const mine = path([
  [3, -10, 7.9, 2, 3],
  [11, -10.5, 7.9, 2, 2.6],
  [18, -9.5, 7.9, 2, 2.4],
  [27, -7, 7.4, 2.2, 3],
  [36, -4, 6.4, 2.6, 4],
  [46, 1, 6, 2, 4],
  [56, 5, 5, 2.4, 5],
  [68, 8, 3.4, 2.8, 6],
]);

/** Up a step from the ledge to the garden, and over the edge from there. */
export const SILL = 17.9;
const garden = path([
  [7, -34, SILL - 0.3, 1.8, 1.8],
  [12, -34.5, SILL, 1.8, 1.8],
  [17, -33.5, 16.4, 2, 2.2],
  [23, -31, 16, 3.6, 2.6],
  [22, -26, 16.4, 1.5, 2],
  [18, -23, 15.8, 1.5, 2],
  [14.5, -21, 9.4, 2, 3],
  [7, -18, 8.4, 2, 3],
]);

/** From behind the sand bank to the far oasis, and out to the right. */
const east = path([
  [24, 21.5, 4.3, 2, 3],
  [32, 24, 4, 2.2, 4],
  [40, 29, 3.1, 3.8, 5],
  [49, 34, 3.4, 1.8, 5],
  [68, 42, 1.8, 2.6, 7],
]);

/** Where a flood comes over the bank, and the way it takes to the houses. The
 * open gate stays under the brim, a flood does not. */
const BRIM = 5;
const spill = path([
  [8, 27, BRIM, 3, 3],
  [3.5, 30, BRIM, 3, 3],
  [0, 34, 3.7, 3.4, 4],
  [-5, 39, 2.8, 6, 4],
]);

/** How far outside a rounded block of rock this is; under 0 on top of it. */
function off(
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  round = 4
): number {
  const dx = Math.abs(x - cx) - rx + round;
  const dz = Math.abs(z - cz) - rz + round;
  return (
    Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) +
    Math.min(Math.max(dx, dz), 0) -
    round
  );
}

/** The side of a table: cliff, ledge, cliff, and the scree at its foot. */
function side(d: number): number {
  if (d <= 0) return 1;
  return (
    0.36 * (1 - ease(0, 1.5, d)) +
    0.06 * (1 - ease(1.5, 3.6, d)) +
    0.33 * (1 - ease(3.4, 4.9, d)) +
    0.25 * (1 - ease(4.6, 9.5, d))
  );
}

/** Top, middle, half its size, and how round its corners are. */
type Table = readonly [
  high: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  round?: number,
];
const TABLES: readonly Table[] = [
  // The top table, and what stands on it.
  [24.6, 0, -62, 76, 21, 6],
  [34, -46, -56, 15, 7, 6],
  [31, -24, -62, 6, 6, 4],
  [36, 42, -58, 17, 6, 6],
  // The left wall, with the gap to the shelf.
  [20.5, -20, -27, 7, 11, 5],
  [16.6, -14.5, 6, 14, 6, 4],
  // The right wall, with the side canyon.
  [22, 26, -28, 7, 9, 5],
  [16.4, 22.5, 4.5, 12, 5.5, 4],
  // Outside, left and right.
  [25, -64, -22, 12, 22, 7],
  [18, -62, 10, 8, 10, 6],
  [27, 62, -32, 13, 13, 7],
  // What is left of older tables, out on the flats.
  [19, -47, 33, 4.5, 3.4, 3],
  [14, -56, 45, 3.6, 5, 3],
  [16, 51, 51, 5.5, 4, 3],
  [12.5, 40.5, 50, 1.8, 1.8, 1.7],
  // A reef between the river and the far oasis: the way is round it.
  [9.6, 24.5, 32, 1.6, 6, 1.5],
];

function shape(x: number, z: number): Ground {
  // Bites and buttresses in the cliffs.
  const wx = x + rolls(x, z, 15, 3, 61) * 4.4;
  const wz = z + rolls(x, z, 14, 3, 71) * 4.4;
  const soft = rolls(x, z, 26, 3, 81);
  const fine = rolls(x, z, 5, 3, 91);

  // The sand: high in the canyon, a step down to the flats.
  let floor = mix(7.4, 3.6, ease(14, 60, z));
  floor = mix(floor, 10.4, 1 - ease(8, 16, wz));
  floor = mix(floor, 8.8, ease(28, 38, wx) * (1 - ease(8, 20, z)));
  floor = mix(floor, 12, ease(-24, -30, wx) * (1 - ease(-4, 14, z)));
  floor += soft * 0.9;

  let y = floor;
  let cap = 0;
  for (const [high, cx, cz, rx, rz, round] of TABLES) {
    const d = off(wx, wz, cx, cz, rx, rz, round);
    if (d > 9.5) continue;
    y = Math.max(y, floor + (high + soft * 1.2 - floor) * side(d));
    if (d < -0.5) cap = 1;
  }
  const rise = y - floor;

  const w = west(x, z);
  const m = mine(x, z);
  const g = garden(x, z);
  const e = east(x, z);
  const r = river(x, z);
  y = banked(y, r, z < -42 ? 4 : z < -26 ? 3.6 : z < 14 ? 2.2 : 2.9, 5);
  // The bank of soft sand before the far oasis.
  y = blendMax(y, 8.2 * ease(0, 0.7, mound(x, z, 16.5, 22, 9, 13)), 1);
  y = carve(y, w);
  y = carve(y, m);
  y = carve(y, g);
  y = mix(y, Math.min(y, 16.6), inside(x, z, 20, -29, 2, 2));
  y = carve(y, e);
  // The town's flats.
  y = mix(y, 3.3 + soft * 0.2, inside(x, z, -6, 40, 9, 6));
  y = carve(y, spill(x, z));
  y = carve(y, r);
  // The rockfall in the mouth of the side canyon.
  const plug = ease(0.12, 0.5, mound(wx, z, 17.5, -9.8, 4.4, 6.4));
  y = Math.max(y, mix(y, 12.4 + fine * 1.4, plug));

  const inBed = 1 - ease(r.wide * 0.8, r.wide + r.bank * 0.6, r.d);
  const isFall = r.d < r.wide + 1 && z < -25 && z > -46;
  const isSlot = r.d < r.wide + 1 && z > -2 && z < 14;
  // The dry beds and hollows are pale sand, so the river's way can be read.
  const isWay =
    (w.d < w.wide * 1.25 && z < 6) ||
    (m.d < m.wide * 1.25 && x < 41) ||
    g.d < g.wide * 1.2 ||
    (e.d < e.wide * 1.25 && x < 45);
  // Steps of rock: no spade gets the river over them, it has to come up.
  const isStep =
    (g.d < g.wide + g.bank && z < -18) ||
    (w.d < w.wide + w.bank && z < 0 && x > -17 && x < -8);
  const isRock =
    plug > 0.3 ||
    isStep ||
    isFall ||
    isSlot ||
    (rise > 1.6 && inBed < 0.6 && !isWay);
  const isSand =
    !isRock &&
    (inBed > 0.35 ||
      isWay ||
      mound(x, z, 16.5, 22, 9, 13) > 0.2 ||
      soft > 0.32 + 0.2 * rolls(x, z, 5, 2, 95));
  y += fine * (isRock && !isFall && !isSlot ? (cap ? 0.35 : 0.55) : 0.14);
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 5, mix(11, -4, ease(-50, 50, z)))),
    hard: isRock ? 0.92 : inBed > 0.35 ? 0.42 : isSand ? 0.25 : 0.4,
    stuff: isRock ? STUFF.red : isSand ? STUFF.sand : STUFF.earth,
  };
}

export const CANYON: Valley = {
  id: "canyon",
  name: "Red Canyon",
  shape,
  look: {
    grass: 0x7c9446,
    dry: 0xc48a52,
    earth: 0x94482a,
    rock: 0xb4552f,
    sand: 0xe0a468,
    shallow: 0x6fc7b4,
    deep: 0x0d5560,
    skyTop: 0x5a7fa8,
    skyLow: 0xf7b27a,
    sun: 0xffc27e,
    sunYaw: -0.38,
    sunHigh: 0.5,
  },
  sources: [{ kind: "water", x: -4, z: -55, r: 3.2, rate: 44 }],
  sea: null,
  goals: [
    {
      id: "pool",
      kind: "water",
      drawn: "oasis",
      x: 0.5,
      z: -17,
      r: 3,
      need: 0.4,
    },
    {
      id: "far",
      kind: "water",
      drawn: "oasis",
      x: 40,
      z: 29,
      r: 3,
      need: 0.55,
      takes: 8,
    },
    {
      id: "shelf",
      kind: "water",
      drawn: "pond",
      x: -34.5,
      z: -6.5,
      r: 3.6,
      need: 0.5,
      takes: 14,
    },
    {
      id: "mine",
      kind: "water",
      drawn: "wheel",
      x: 36,
      z: -4,
      r: 2.2,
      need: 0.3,
      takes: 12,
    },
    {
      id: "garden",
      kind: "water",
      drawn: "field",
      x: 23,
      z: -31,
      r: 3.4,
      need: 0.25,
    },
  ],
  finds: [
    // In the sand on the flats. Clue: four stones set square, like the corners
    // of a building.
    { id: "pharaoh", x: -30, z: 34, y: 0.3, r: 2.6, yaw: 0.3 },
    // On the way to the shelf, in the gap. Clue: a ring of small bushes where
    // nothing else grows.
    { id: "pot", x: -26, z: -13.5, y: 9.2, r: 1.2, yaw: 0 },
    // In the soft bank before the far oasis, nose up. Clue: a fence round
    // nothing, and a sign.
    { id: "rocket", x: 17, z: 23, y: 1.3, r: 2.8, yaw: 0.9 },
  ],
  things: [
    // The town: one street, close together.
    { kind: "house", x: -9.5, z: 35, yaw: 0.3, size: 1.2 },
    { kind: "house", x: -3, z: 36, yaw: 0, size: 1.2 },
    { kind: "house", x: -10.5, z: 44, yaw: 2.9, size: 1.2 },
    { kind: "house", x: -4, z: 45, yaw: 3.3, size: 1.2 },
    { kind: "watertower", x: -15.5, z: 39, size: 1.25 },
    { kind: "shed", x: 1.8, z: 44.5, yaw: -0.4, size: 1.15 },
    { kind: "outhouse", x: -15, z: 45, yaw: 0.6 },
    { kind: "signpost", x: 2, z: 38, yaw: 0.6 },
    { kind: "bridge", x: 10.5, z: 33, yaw: -0.2, size: 1.2 },
    // The mine.
    { kind: "shed", x: 41, z: -9, yaw: -0.5, size: 1.35 },
    { kind: "watertower", x: 46, z: -6, size: 1.1 },
    { kind: "barrel", x: 38, z: -9.6 },
    { kind: "barrel", x: 40.2, z: -5.6 },
    ...row("fence", [44, 6], [52, 9], 3),
    { kind: "tent", x: -28.5, z: 0.5, yaw: 0.7, size: 1.2 },
    { kind: "tent", x: 46, z: 25, yaw: -0.6, size: 1.2 },
    { kind: "canoe", x: 9, z: 55, yaw: 1.1 },
    { kind: "canoe", x: 34, z: 25, yaw: 0.3 },
    { kind: "boulder", x: -33, z: 31, size: 0.5 },
    { kind: "boulder", x: -27, z: 31, size: 0.5 },
    { kind: "boulder", x: -33, z: 37, size: 0.5 },
    { kind: "boulder", x: -27, z: 37, size: 0.5 },
    { kind: "bush", x: -26, z: -15.7, size: 0.6 },
    { kind: "bush", x: -23.8, z: -13.3, size: 0.6 },
    { kind: "bush", x: -26.2, z: -11.3, size: 0.6 },
    { kind: "bush", x: -28.3, z: -13.6, size: 0.6 },
    ...row("fence", [14, 27], [20, 27], 3),
    { kind: "signpost", x: 13.6, z: 19.5, yaw: 0.4 },
    { kind: "palm", x: 9.5, z: -17, yaw: 1 },
    { kind: "palm", x: -8.5, z: -21, yaw: 2 },
    { kind: "palm", x: -7.5, z: -14.5, yaw: 4, size: 0.85 },
    ...grove(["palm"], -35, -7, 7.5, 5, 2, 3),
    ...grove(["palm"], 40, 29, 7, 4, 3, 3),
    ...grove(["cactus"], -40, 42, 8, 5, 8, 4),
    ...grove(["cactus", "boulder"], 34, 42, 8, 6, 9, 4),
    ...grove(["cactus"], 52, 16, 8, 5, 10, 4),
    ...grove(["cactus"], -46, 18, 7, 4, 14, 4),
  ],
  gate: { x: -4, z: -57.5, yaw: 0 },
  view: { yaw: -0.2, pitch: 0.8, far: 172, x: 0, z: 2 },
  tank: 0.8,
  hold: { town: { x: -7, z: 40, r: 9 }, earth: 420, step: 1.2, wear: 2 },
};
