/**
 * Hot Rock Island: a volcano in the sea. The gate lets out lava from the
 * crater and water from a spring at the same time.
 *
 * Lava runs down the right side to the sea; the stream runs down the left.
 * - Pond: on the stream, so the open gate fills it.
 * - Fountain: in the village at the front. Dig a ditch from the stream, or let
 *   the FLOOD come over the bank.
 * - Steps and lamp: the shallow water between the island and the lighthouse
 *   rock has to become land. Turn the lava that way and let it harden, or pile
 *   and lay stone by hand.
 */
import { STUFF, type Ground, type Valley } from "@/lib/floodgate/types";
import { noise, ridges, rolls } from "./noise";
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

const lava = path([
  [2, -26, 21, 4, 3],
  [10, -21, 20.4, 2.8, 3],
  [17, -15, 14, 2.8, 4],
  [25, -9, 8.6, 3, 4],
  [32, -2, 5, 3, 4],
  [42, 1, 1.8, 3.4, 5],
  [54, 0, -2, 5, 6],
]);
const stream = path([
  [-18, -32, 15.6, 2.6, 4],
  [-27, -27, 14, 3.4, 5],
  [-32, -17, 11.8, 2.4, 3.4],
  [-30, -7, 9, 2.4, 3.4],
  [-26, 3, 6.2, 2.6, 4],
  [-23, 13, 4, 3.2, 4],
  // Narrow here, so a flood backs up and comes over to the village.
  [-24.5, 21, 3.2, 1.2, 2.4],
  [-26, 27, 2.4, 2.4, 4],
  [-30, 34, 1, 2.8, 5],
  [-32, 48, -2.4, 4, 7],
]);

/** Where a flood comes over the bank, and the way it takes to the houses. The
 * open gate stays under the brim, a flood does not. */
const BRIM = 4.5;
const spill = path([
  [-22, 16, BRIM, 3, 3],
  [-17, 17, BRIM, 3, 3],
  [-13, 20, 3.9, 3.4, 4],
  [-9, 23, 3.4, 4, 4],
]);

function shape(x: number, z: number): Ground {
  const soft = rolls(x, z, 30, 4, 31);
  const fine = rolls(x, z, 7, 3, 37);
  // How far in from the shore: the coast wanders, with a bay at the front.
  const round = Math.hypot(x / 51, (z + 6) / 47);
  const shore = (1 - round) * 46 + soft * 7 - 7 * mound(x, z, 14, 44, 18, 14);
  let y = -5 + 5.6 * ease(-14, 1, shore) + 3.8 * ease(0, 14, shore);
  y += soft * 0.7 * ease(2, 12, shore);

  // The cone, with gullies down its sides.
  const cx = x - 2;
  const cz = z + 26;
  const far = Math.hypot(cx, cz);
  const turn = Math.atan2(cz, cx);
  const gully =
    noise(turn * 3.2, far / 30, 53) + 0.5 * noise(turn * 7, far / 16, 54);
  const cone =
    31 * Math.exp(-far / 19) * (1 + 0.1 * gully) + 1.5 * ease(34, 20, far);
  y += cone * ease(-2, 10, shore);
  // The crater.
  const lip = 23.6 + gully * 1.1;
  if (far < 12) y = mix(Math.min(y, lip), 20.6, 1 - ease(4.5, 8, far));

  // Shoulders that make the ravine on the left.
  const crest = 0.6 + 0.5 * ridges(x, z, 20, 3, 57);
  y += 9 * crest * mound(x, z, -45, -17, 13, 17, 0.2);
  y += 9 * crest * mound(x, z, -34, -37, 19, 15, -0.5);
  y += 4 * crest * mound(x, z, -19, -13, 9, 12);
  // A low ridge keeps the lava off the lighthouse side.
  y += 2.6 * mound(x, z, 31, 11, 14, 7, 0.3);

  // The lighthouse rock and the shallows before it.
  y = mix(
    y,
    -1.1 + fine * 0.3,
    inside(x, z, 38, 34, 7, 5) * ease(6, -1, shore)
  );
  // The rock is broken: a high side for the light, ledges down to the water.
  const rock = mound(
    x + fine * 2.6,
    z + 2.6 * noise(x / 5, z / 5, 59),
    49,
    44,
    15,
    13,
    0.5
  );
  y = blendMax(y, -7 + steps(12.4 * ease(0, 0.62, rock), 2.4, 0.45), 0.8);

  y = carve(y, lava(x, z));
  // The village green, a little below the stream's bank.
  const s = stream(x, z);
  y = banked(y, s, 2.4 * ease(0.5, 5, s.y), 5);
  const green = inside(x, z, -3, 23, 9, 7);
  y = mix(y, 3.5 + soft * 0.2, green);
  y += 1.1 * mound(x, z, -3, 35, 20, 6);
  y -= 0.7 * inside(x, z, -5, 21, 2.4, 2);
  y = carve(y, spill(x, z));
  y = carve(y, s);
  y = mix(y, 3.2, inside(x, z, -23.5, 13, 3.6, 2.4));

  y += fine * mix(0.2, 0.9, ease(7, 14, y)) * (1 - green * 0.8);
  const isBasalt =
    y > 7.6 + soft * 3 || far < 24 + soft * 8 || lava(x, z).d < 5;
  const isRock = rock > 0.05 && y < 4 + fine * 2;
  const isSand = (!isBasalt && y < 1.6 + soft * 0.6) || s.d < s.wide + 1;
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 4, mix(8, -8, ease(10, 46, far)))),
    hard: isRock ? 0.9 : isSand ? 0.34 : isBasalt ? 0.72 : 0.55,
    stuff: isRock
      ? STUFF.rock
      : isSand
        ? STUFF.sand
        : isBasalt
          ? STUFF.basalt
          : STUFF.grass,
  };
}

export const VOLCANO: Valley = {
  id: "volcano",
  name: "Hot Rock Island",
  shape,
  look: {
    grass: 0x4f8a4a,
    dry: 0x83904f,
    earth: 0x4a3a34,
    rock: 0x4c4b49,
    sand: 0xa89c86,
    shallow: 0x3fa7a6,
    deep: 0x0b3148,
    skyTop: 0x36536c,
    skyLow: 0xefb088,
    sun: 0xffb98c,
    sunYaw: 2.67,
    sunHigh: 0.5,
  },
  sources: [
    { kind: "lava", x: 2, z: -26, r: 3, rate: 40 },
    { kind: "water", x: -19, z: -31.5, r: 2.4, rate: 34 },
  ],
  sea: {
    level: 0,
    sides: ["north", "south", "east", "west"],
    wave: { height: 0.25, every: 9 },
  },
  goals: [
    {
      id: "pond",
      kind: "water",
      drawn: "pond",
      x: -23.5,
      z: 13,
      r: 3.4,
      need: 0.4,
    },
    {
      id: "fountain",
      kind: "water",
      drawn: "fountain",
      x: -5,
      z: 21,
      r: 2.2,
      need: 0.3,
    },
    {
      id: "steps",
      kind: "land",
      drawn: "steps",
      x: 34,
      z: 30,
      r: 2.6,
      need: 0.3,
    },
    {
      id: "lamp",
      kind: "land",
      drawn: "lamp",
      x: 38.4,
      z: 34.6,
      r: 2,
      need: 0.3,
    },
  ],
  finds: [
    // In the bay at the front. Clue: a pipe-straight log stands off a jetty that
    // leads nowhere.
    { id: "submarine", x: 12, z: 42, y: -5, r: 3, yaw: 0.5 },
    // Under the grass between the lava and the lighthouse, where a ditch would
    // go. Clue: stones in a ring, all looking in.
    { id: "stonehead", x: 28, z: 14, y: 5.8, r: 2.2, yaw: 0.6 },
    // On the beach on the left. Clue: four palms in an X with bare sand between.
    { id: "treasure", x: -41, z: 18, y: -0.6, r: 1.5, yaw: 0.2 },
  ],
  things: [
    { kind: "lighthouse", x: 49, z: 44 },
    { kind: "house", x: -10.5, z: 25.5, yaw: 0.5 },
    { kind: "house", x: -3, z: 29.5, yaw: 0 },
    { kind: "house", x: 4, z: 26, yaw: -0.5 },
    { kind: "house", x: 4, z: 18, yaw: -1.2 },
    { kind: "shed", x: -12, z: 18.5, yaw: 1 },
    { kind: "jetty", x: 11, z: 34, yaw: 0.2 },
    { kind: "bridge", x: -26, z: 26, yaw: 0.2 },
    { kind: "boulder", x: 25.4, z: 13, size: 0.6 },
    { kind: "boulder", x: 27, z: 11, size: 0.6 },
    { kind: "boulder", x: 30.2, z: 12, size: 0.6 },
    { kind: "boulder", x: 30.4, z: 15.4, size: 0.6 },
    { kind: "boulder", x: 27.4, z: 16.8, size: 0.6 },
    { kind: "palm", x: -43, z: 15.6 },
    { kind: "palm", x: -38.6, z: 16 },
    { kind: "palm", x: -43, z: 20.6 },
    { kind: "palm", x: -38.8, z: 20.4 },
    { kind: "rowboat", x: -14, z: 34, yaw: 0.5 },
    ...grove(["palm", "bush"], 14, 24, 5, 4, 3),
    ...grove(["palm"], -14, 8, 6, 5, 4),
    ...grove(["bush", "palm"], 38, 6, 5, 4, 5),
    ...row("fence", [-15, 22], [-15, 29], 3),
  ],
  gate: { x: -18, z: -32, yaw: -1 },
  view: { yaw: 0.15, pitch: 0.86, far: 172, x: 0, z: 2 },
  hold: { town: { x: -2, z: 24, r: 11 }, earth: 320, step: 0.75 },
};
