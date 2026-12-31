/**
 * Red Canyon: stepped red rock with soft sand between.
 *
 * The river fills a basin high at the back, falls down two steps into the
 * middle canyon, squeezes through a slot and comes out on the flats in front.
 * - The pool oasis: at the foot of the falls, so the open gate wakes it.
 * - The shelf oasis: halfway up on the left. Lead a ditch from the first step
 *   along the sand, or blast the thin wall of the basin: it all goes that way.
 * - The far oasis: low on the right behind a bank of soft sand. Dig through, or
 *   block the slot until the lake runs over.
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
  steps,
} from "./shaping";

const river = path([
  [-2, -58, 18.8, 5, 4],
  [-2, -46, 18.4, 6, 4],
  [4, -35, 18, 3, 3],
  [6, -31, 17.4, 2.4, 3],
  [7, -28, 13.4, 3, 3],
  [4, -19, 12.8, 3.6, 3],
  [0, -12, 12.2, 2.6, 2.6],
  [-1, -9, 8.2, 3, 3],
  [2, 0, 7.6, 4.2, 3.4],
  [4, 9, 7, 2.8, 3],
  [5, 14, 6.2, 2.2, 2.6],
  [4, 21, 4, 2.2, 3],
  [6.5, 27, 3.2, 2.6, 3.4],
  // Narrow here, so a flood backs up and comes over towards the town.
  [10, 33.5, 2.6, 1.2, 2.2],
  [14, 42, 1.9, 3, 5],
  [10, 54, 1, 3, 5],
  [8, 68, 0.2, 3.2, 5],
]);

/** From the basin's thin wall down to the shelf, then on to the front. */
const west = path([
  [-15, -46, 18.6, 2.4, 3],
  [-24, -40, 15, 2.4, 4],
  [-32, -27, 12.4, 2.8, 4],
  [-35, -12, 9.6, 4, 5],
  [-36, 2, 10, 2.4, 4],
  [-38, 10, 6.4, 2.4, 4],
  [-36, 26, 3.6, 2.8, 5],
  // Narrow: what is sent this way to spare the town can come back to it.
  [-26, 42, 2.4, 1, 2.6],
  [-23, 50, 1.8, 2.8, 6],
  [-20, 68, 0.6, 3, 6],
]);
/** From the first step across the sand to the shelf: nearly there already. */
const ledge = path([
  [1, -19, 14.5, 1.8, 4],
  [-10, -17, 14.2, 1.8, 4],
  [-20, -16, 13, 2, 4],
  [-30, -13, 10, 2.4, 4],
]);
/** From the far oasis out to the right edge. */
const east = path([
  [10, 3, 10.2, 2.4, 4],
  [20, 5, 9.9, 2.4, 5],
  [32, 11, 5.4, 3, 5],
  [40, 18, 4.8, 4, 5],
  [47, 30, 5.4, 2.2, 5],
  [68, 40, 2, 2.6, 7],
]);

/** Where a flood comes over the bank, and the way it takes to the houses. The
 * open gate stays under the brim, a flood does not. */
const BRIM = 4.35;
const spill = path([
  [6, 28, BRIM, 3, 3],
  [1.5, 30.5, BRIM, 3, 3],
  [-1, 34, 3.7, 3.4, 4],
  [-4, 38, 3.5, 4, 4],
]);

/** 1 on top of a table of rock, 0 below it: cliffs all round. */
const mesa = (
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  yaw = 0
): number => ease(0.1, 0.5, mound(x, z, cx, cz, rx, rz, yaw));

function shape(x: number, z: number): Ground {
  // Bites and buttresses in the cliffs, not round potatoes.
  const wx = x + rolls(x, z, 22, 4, 61) * 10;
  const wz = z + rolls(x, z, 20, 4, 71) * 10;
  const soft = rolls(x, z, 26, 3, 81);

  // Sand floor: three broad steps down to the front.
  let floor = mix(6.4, 3.4, ease(18, 64, z)) + soft * 0.9;
  floor = mix(floor, 10.8 + soft * 0.8, 1 - ease(14, 20, wz));
  floor = mix(floor, 15.8 + soft * 0.8, 1 - ease(-15, -9, wz));

  // Tables of rock, cut in layers.
  let rock = 0;
  const add = (high: number, part: number): void => {
    rock = blendMax(rock, high * part, 1.5);
  };
  /** A table on a wider table: the ledge between shows how high it is. */
  const table = (
    high: number,
    cx: number,
    cz: number,
    rx: number,
    rz: number,
    yaw = 0
  ): void => {
    add(high * 0.62, mesa(wx, wz, cx, cz, rx, rz, yaw));
    add(high, mesa(wx, wz, cx, cz, rx * 0.8, rz * 0.8, yaw));
  };
  add(23.5, 1 - ease(-39, -29, wz));
  table(30, -52, -50, 32, 30);
  table(32, 44, -52, 40, 28);
  table(21, 38, -20, 30, 20, 0.2);
  table(18, -62, -4, 24, 40);
  table(15.5, -17, 11, 20, 15, 0.1);
  table(16.5, 22, 21, 16, 12, -0.3);
  table(14, 60, 2, 20, 26);
  table(9.5, -58, 48, 20, 16);
  table(9, 54, 56, 20, 14);
  const cut = steps(rock + soft, 3.4, 0.5);
  let y = blendMax(floor, cut, 1.2);
  const rocky = ease(-0.4, 0.8, cut - floor);

  y = carve(y, west(x, z));
  y = carve(y, ledge(x, z));
  y = carve(y, east(x, z));
  y = mix(y, 9, inside(x, z, -35, -7, 4.6, 4));
  y = mix(y, 4.4, inside(x, z, 39, 16, 4.4, 4));
  // The town's flats.
  const r = river(x, z);
  y = banked(y, r, 2.8, 5);
  y = mix(y, 3.7 + soft * 0.2, inside(x, z, -5, 39, 9, 6));
  y = carve(y, spill(x, z));
  y = carve(y, r);
  // The basin's thin wall on the left.
  y = blendMax(y, 21.4 * mesa(x, z, -13, -46, 4.4, 16), 0.8);

  const inBed = 1 - ease(r.wide * 0.8, r.wide + r.bank * 0.6, r.d);
  const isRock = rocky > 0.5 && inBed < 0.6 && y > floor + 0.6;
  // The dry beds and hollows are pale sand, so the river's way can be read.
  const w = west(x, z);
  const e = east(x, z);
  const isSand =
    inBed > 0.35 ||
    w.d < w.wide * 1.25 ||
    e.d < e.wide * 1.25 ||
    soft > 0.32 + 0.2 * rolls(x, z, 5, 2, 95);
  y += rolls(x, z, 5, 3, 91) * (isRock ? 0.5 : 0.18);
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 5, mix(11, -4, ease(-50, 50, z)))),
    hard: isRock ? 0.86 : inBed > 0.35 ? 0.42 : isSand ? 0.2 : 0.3,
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
  sources: [{ kind: "water", x: -2, z: -53, r: 3.4, rate: 44 }],
  sea: null,
  goals: [
    { id: "pool", kind: "water", drawn: "oasis", x: 2, z: 1, r: 3, need: 0.4 },
    {
      id: "shelf",
      kind: "water",
      drawn: "oasis",
      x: -35,
      z: -7,
      r: 3,
      need: 0.4,
    },
    { id: "far", kind: "water", drawn: "oasis", x: 39, z: 16, r: 3, need: 0.4 },
  ],
  finds: [
    // In the sand on the flats. Clue: four stones set square, like the corners
    // of a building.
    { id: "pharaoh", x: -30, z: 38, y: 0.6, r: 2.6, yaw: 0.3 },
    // Beside the ditch to the shelf. Clue: a ring of small bushes where nothing
    // else grows.
    { id: "pot", x: -20, z: -12, y: 12.7, r: 1.2, yaw: 0 },
    // In the soft bank before the far oasis, nose up. Clue: a fence round
    // nothing, and a sign.
    { id: "rocket", x: 27, z: 4, y: 5.9, r: 2.8, yaw: 0.9 },
  ],
  things: [
    { kind: "house", x: -10, z: 36, yaw: 0.4 },
    { kind: "house", x: -2.5, z: 37, yaw: 0.1 },
    { kind: "house", x: -11, z: 44, yaw: 0.8 },
    { kind: "watertower", x: -16, z: 38 },
    { kind: "shed", x: -4, z: 48.5, yaw: 0.2 },
    { kind: "bridge", x: 13, z: 40, yaw: 0.3 },
    { kind: "tent", x: -28, z: -7, yaw: 0.7 },
    { kind: "tent", x: 45, z: 10, yaw: -0.6 },
    { kind: "canoe", x: 9, z: 53, yaw: 1.1 },
    { kind: "boulder", x: -33, z: 35, size: 0.5 },
    { kind: "boulder", x: -27, z: 35, size: 0.5 },
    { kind: "boulder", x: -33, z: 41, size: 0.5 },
    { kind: "boulder", x: -27, z: 41, size: 0.5 },
    { kind: "bush", x: -20, z: -14.2, size: 0.6 },
    { kind: "bush", x: -17.8, z: -11.6, size: 0.6 },
    { kind: "bush", x: -20.4, z: -9.8, size: 0.6 },
    { kind: "bush", x: -22.3, z: -12, size: 0.6 },
    ...row("fence", [24, 1], [30, 1], 3),
    { kind: "signpost", x: 23, z: 4, yaw: 0.4 },
    ...grove(["palm"], -35, -7, 7, 4, 2, 3),
    ...grove(["palm"], 39, 16, 7, 4, 3, 3),
    ...grove(["cactus"], -40, 44, 9, 5, 8, 4),
    ...grove(["cactus", "boulder"], 34, 46, 10, 6, 9, 4),
    ...grove(["cactus"], 20, -8, 5, 3, 10, 4),
  ],
  gate: { x: -2, z: -56, yaw: 0 },
  view: { yaw: -0.2, pitch: 0.8, far: 172, x: 0, z: 2 },
  hold: { town: { x: -8, z: 41, r: 9 }, earth: 420, step: 0.85 },
};
