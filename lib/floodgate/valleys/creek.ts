/**
 * Dry Creek: green hills with a dry stream bed down the middle.
 *
 * The river comes in high at the back, crosses a flat meadow and squeezes
 * through a gap between two hills: the place for a dam. Below it stands the
 * mill, then the village on the right bank, and out at the front.
 * - Mill: in the bed itself, so the open gate turns it.
 * - Fountain: on the low green on the right. Dig a ditch from the bed, or let
 *   the FLOOD come over the bank (houses and all).
 * - Pond: a dry hollow on the left behind a long low ridge. Dig or blast
 *   through the ridge, or dam the gap: the lake runs over the dip in the hills
 *   on the left and down to the pond.
 */
import { STUFF, type Ground, type Valley } from "@/lib/floodgate/types";
import { noise, ridges, rolls } from "./noise";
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
  steps,
} from "./shaping";

const river = path([
  [8, -66, 11.6, 2.8, 5],
  [6, -54, 10.8, 2.8, 5],
  [-3, -43, 9.9, 2.8, 6],
  [5, -31, 8.8, 2.8, 6],
  [2, -20, 7.8, 2.4, 4],
  [-3, -10, 6.8, 2.4, 4.5],
  [-5, 1, 5.8, 2.8, 4],
  [1, 10, 5, 2.6, 4],
  [5, 16, 4.4, 2.4, 3],
  // Narrow here, so a flood backs up and comes over the bank above it.
  [7, 21, 4, 1.2, 2.2],
  [6, 25, 3.7, 2.2, 3.4],
  [2, 33, 3, 2.8, 5],
  [-5, 45, 2, 3, 5],
  [0, 57, 1, 3, 5],
  [2, 68, 0.2, 3.2, 5],
]);

/** The way from the dip in the left hills to the pond, and out of it. */
const swale = path([
  [-4, -36, 11, 3, 5],
  [-14, -33, 10.9, 3, 6],
  [-26, -27, 10.4, 3, 6],
  [-34, -16, 8.4, 2.6, 7],
  [-38, -2, 5.4, 3, 7],
  [-37, 12, 3.4, 4, 7],
  [-36, 27, 4.6, 2.2, 6],
  [-30, 42, 3, 2.2, 7],
  [-28, 68, 1, 2.6, 8],
]);

/** Where a flood comes over the bank, and the way it takes to the houses. The
 * open gate stays under the brim, a flood does not. */
const BRIM = 5.9;
const spill = path([
  [5, 14, BRIM, 3, 3],
  [10.5, 15.5, BRIM, 3, 3],
  [14, 18, 4.9, 3.4, 4],
  [20, 20, 4.7, 4, 4],
]);

function shape(x: number, z: number): Ground {
  const t = down(z);
  const soft = rolls(x, z, 34, 4, 11);
  const fine = rolls(x, z, 7, 3, 23);

  // The valley floor falls towards the player; the hills stand on it.
  let y = mix(14.6, 3.2, t) + soft * 1.6;
  const crest = 0.62 + 0.5 * ridges(x, z, 26, 3, 5);
  y += 15 * crest * mound(x, z, -52, -50, 34, 30);
  y += 17 * crest * mound(x, z, 47, -50, 36, 30);
  y += 10 * crest * mound(x, z, 58, -8, 26, 36);
  y += 8 * crest * mound(x, z, -62, 4, 22, 34);
  // The two hills that make the gap.
  const gap =
    (0.45 + 0.75 * crest) *
    (9.6 * mound(x + fine * 5, z + soft * 6, -16, -17, 17, 14, 0.4) +
      10.6 * mound(x + fine * 5, z - soft * 6, 24, -20, 21, 14, -0.25));
  y += gap;
  // The rim of the lake that a dam makes, on the right.
  y += 5 * mound(x, z, 40, -26, 14, 14);
  // The long low ridge between the river and the pond.
  y -= 2.4 * mound(x, z, -38, 10, 30, 26);
  y += 2 * mound(x, z, -18, 10, 8, 24, 0.12);
  // Knolls at the front.
  y += 5 * mound(x, z, -56, 48, 20, 18);
  y += 5.5 * mound(x, z, 52, 53, 24, 18);

  // Old fields in steps on the slopes at the front, and crags at the back.
  const fields =
    0.75 * mound(x, z, 48, 44, 34, 34) + 0.5 * mound(x, z, -50, 44, 22, 26);
  y = mix(
    y,
    steps(y + fine * 1.4 + soft, 1.7, 0.55),
    Math.min(1, fields * 1.6)
  );
  const height = y - mix(14.6, 3.2, t);
  y = mix(y, steps(y + fine, 3.2, 0.45), 0.7 * ease(6, 10, height));

  const grassy = y;
  // The village green: flat, and below the river's bank up the valley.
  const green = inside(x, z, 29, 23, 11, 9);
  const r = river(x, z);
  y = banked(y, r, 2.7, 6);
  y = carve(y, swale(x, z));
  y = mix(y, 5 + soft * 0.2, green);
  y -= 0.8 * inside(x, z, 27, 22, 2.6, 2);
  y = carve(y, spill(x, z));
  y = carve(y, r);
  // The pond's hollow.
  const pond = inside(x, z, -37, 12, 6, 6);
  y = mix(y, 3.2, pond);

  const inBed = 1 - ease(r.wide * 0.8, r.wide + r.bank * 0.45, r.d);
  const steep = ease(5, 11, grassy - mix(14.6, 3.2, t));
  y += fine * mix(0.22, 0.8, steep) * (1 - inBed * 0.7) * (1 - green * 0.8);

  const isSand = inBed > 0.45 || pond > 0.75;
  // Bare rock on the crests, and where the river has cut the gap.
  const bare = 0.5 + 0.5 * noise(x / 6, z / 9, 41);
  const isRock =
    !isSand &&
    (steep * bare > 0.62 ||
      (gap > 1.6 && r.d < 8.5 + bare * 3) ||
      gap > 8.4 + bare);
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 5, mix(8, -4, t))),
    hard: isRock ? 0.93 : isSand ? 0.42 : 0.6,
    stuff: isRock ? STUFF.rock : isSand ? STUFF.sand : STUFF.grass,
  };
}

export const CREEK: Valley = {
  id: "creek",
  name: "Dry Creek",
  shape,
  look: {
    grass: 0x5f9438,
    dry: 0x9fa056,
    earth: 0x6b4a2f,
    rock: 0x8b857a,
    sand: 0xcdb27f,
    shallow: 0x7fc4b8,
    deep: 0x16505c,
    skyTop: 0x5d7f98,
    skyLow: 0xf0d3a2,
    sun: 0xffdca0,
    sunYaw: 3.47,
    sunHigh: 0.6,
  },
  sources: [{ kind: "water", x: 6, z: -55, r: 3, rate: 42 }],
  sea: null,
  goals: [
    {
      id: "mill",
      kind: "water",
      drawn: "wheel",
      x: -4.5,
      z: 2,
      r: 2.2,
      need: 0.35,
    },
    {
      id: "fountain",
      kind: "water",
      drawn: "fountain",
      x: 27,
      z: 22,
      r: 2.4,
      need: 0.3,
    },
    {
      id: "pond",
      kind: "water",
      drawn: "pond",
      x: -37,
      z: 12,
      r: 5,
      need: 0.5,
    },
  ],
  finds: [
    // Lies along the ridge to the pond, so whoever cuts through meets it. Clue:
    // a row of small stones on top, curved like ribs.
    { id: "trex", x: -18.5, z: 8, y: 5.4, r: 3.2, yaw: 1.4 },
    // Inside the hill on the right. Clue: a fence runs straight at the hill and
    // stops there, with an old barrel beside it.
    { id: "minecart", x: 37, z: -9, y: 8.7, r: 1.7, yaw: 0.4 },
    // In the meadow above the gap, where a lake eats its bank. Clue: two long
    // stones lean together like tusks.
    { id: "mammoth", x: 16, z: -36, y: 9.5, r: 2.8, yaw: -0.8 },
  ],
  things: [
    { kind: "windmill", x: -11.5, z: 3, yaw: 0.5 },
    // The village.
    { kind: "house", x: 19.5, z: 20.5, yaw: 0.6 },
    { kind: "house", x: 26, z: 32, yaw: 0.1 },
    { kind: "house", x: 34, z: 28, yaw: -0.6 },
    { kind: "house", x: 35, z: 18.5, yaw: -1.4 },
    { kind: "shed", x: 40, z: 24, yaw: -0.4 },
    { kind: "barn", x: 43, z: 34, yaw: -0.5 },
    { kind: "outhouse", x: 30.5, z: 36.5, yaw: 0.2 },
    { kind: "watertower", x: 28, z: 11.5 },
    { kind: "signpost", x: 17, z: 27, yaw: 0.9 },
    { kind: "bridge", x: 2, z: 33, yaw: 0.2 },
    // Left on the dry sand when the creek went away.
    { kind: "rowboat", x: -4.5, z: 44, yaw: 0.9 },
    { kind: "rowboat", x: -31, z: 19, yaw: -0.4 },
    { kind: "barrel", x: 32, z: -4 },
    ...row("fence", [24, 4], [33, -7], 5),
    { kind: "boulder", x: -18, z: 4, size: 0.4 },
    { kind: "boulder", x: -18.8, z: 6, size: 0.5 },
    { kind: "boulder", x: -19.2, z: 8, size: 0.55 },
    { kind: "boulder", x: -19, z: 10, size: 0.5 },
    { kind: "boulder", x: -18.3, z: 12, size: 0.4 },
    { kind: "boulder", x: 14.8, z: -34.5, size: 0.7, yaw: 0.6 },
    { kind: "boulder", x: 17.4, z: -34.5, size: 0.7, yaw: -0.6 },
    ...grove(["pine"], -50, -46, 13, 10, 3, 4),
    ...grove(["pine"], 48, -46, 13, 10, 4, 4),
    ...grove(["oak"], 53, 6, 8, 4, 5, 5),
    ...grove(["oak"], -14, 34, 5, 3, 9, 4.6),
    ...grove(["pine"], 24, -21, 6, 3, 11, 4),
    ...grove(["pine", "bush"], -17, -20, 5, 3, 12, 3.6),
    ...row("bush", [42, 44], [58, 40], 5, 0.9),
    ...row("fence", [20, 44], [32, 47], 4),
    ...grove(["oak", "bush"], -52, 34, 9, 5, 6, 4),
    ...grove(["oak", "bush"], 50, 54, 9, 5, 7, 4),
  ],
  gate: { x: 7, z: -57, yaw: -0.2 },
  view: { yaw: 0.22, pitch: 0.8, far: 172, x: 0, z: 2 },
  hold: { town: { x: 29, z: 25, r: 12 }, earth: 480, step: 0.85 },
};
