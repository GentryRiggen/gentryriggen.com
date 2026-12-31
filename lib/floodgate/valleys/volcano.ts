/**
 * Hot Rock Island: a volcano in the sea. The gate lets the lava out of the
 * crater and a stream out of the hills at the same time.
 *
 * By itself the lava fills a hollow half way down, then runs off to the right
 * into the sea; the stream runs down a gorge on the left.
 * - Pond: on the stream, so the open gate fills it.
 * - Fountain: in the village at the front. Dig a ditch from the stream.
 * - Lamp: the deep water before the lighthouse has to become land. The old lava
 *   bed goes there, shut off by a bank of ash: dig through it, or dam the lava's
 *   way out (earth, stone, or cold water, which makes a wall of it) until it
 *   comes over.
 * - Steps: they went across the gorge. A black chute comes down to them from the
 *   crater, plugged with rock at the top: blast it, and lava meets the stream.
 * - Field: on a shelf above the stream. A full tank gets up there, and so does
 *   the lake behind a dam in the narrows.
 */
import {
  STUFF,
  type Ground,
  type ThingId,
  type ThingPut,
  type Valley,
} from "@/lib/floodgate/types";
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
  type Beside,
} from "./shaping";

/** Out of the crater, into the hollow, and off to the right. */
const lava = path([
  [9, -20, 19.5, 3, 2],
  [14, -16, 17, 2.6, 3],
  [18.5, -11, 11.5, 2.4, 4],
  [22, -5, 8.4, 5, 3.4],
  [30, -4, 8.1, 2.6, 3],
  [38, -5, 5, 2.6, 4],
  [47, -4, 2, 3, 5],
  [61, -4, -2.4, 5, 6],
]);
/** Where it went long ago: from the hollow to the lighthouse. */
const oldBed = path([
  [23, -2, 8.4, 3.4, 3],
  [24.5, 6, 7.6, 2.6, 3.4],
  [28, 13, 5.4, 2.6, 3.6],
  [31, 20, 2.8, 2.8, 3.6],
  [35, 27, 0.2, 3, 4],
  [39, 32, -3, 3.4, 5],
]);
/** From the plug in the crater's rim down to the gorge. */
const chute = path([
  [-3, -23, 19.4, 2.2, 2],
  [-9, -19, 17, 2.2, 3],
  [-15, -13, 14.4, 2.2, 3],
  [-21, -7, 12.6, 2.2, 3],
  [-27, -5, 11.6, 2.2, 3],
]);
const stream = path([
  [-18, -36, 15.8, 2.8, 4],
  [-27, -32, 14.4, 3.4, 5],
  [-33, -23, 13.2, 3.2, 4],
  // The narrows: the place for a dam.
  [-32, -13, 11.6, 2, 2.6],
  [-28.5, -5, 9, 2.6, 2.6],
  [-27.6, -1, 8.4, 1.8, 2.4],
  [-25.5, 5, 5.6, 2.6, 4],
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
/** Ribs of old lava down the front of the mountain. */
const ribs = [
  path([
    [6, -13, 3.4, 0, 0],
    [8, -3, 2.6, 0, 0],
    [13, 6, 2, 0, 0],
    [14, 13, 0.6, 0, 0],
  ]),
  path([
    [-2, -13, 3, 0, 0],
    [-4, -4, 2.4, 0, 0],
    [-10, 3, 1.8, 0, 0],
    [-11, 10, 0.5, 0, 0],
  ]),
  path([
    [12, -36, 2.6, 0, 0],
    [24, -38, 2.4, 0, 0],
    [36, -34, 1, 0, 0],
  ]),
  path([
    [15, -27, 2.6, 0, 0],
    [28, -22, 2.4, 0, 0],
    [40, -18, 1, 0, 0],
  ]),
];
/** A back like a rope: high in the middle, steep at the sides. */
const rib = (p: Beside, wide: number): number =>
  p.y * (1 - ease(0.2 * wide, wide, p.d));

const PEAK = { x: 3, z: -26 };
const CRATER = 7.6;
const LAKE = 18.4;

function shape(x: number, z: number): Ground {
  const soft = rolls(x, z, 30, 4, 31);
  const fine = rolls(x, z, 7, 3, 37);
  // How far in from the shore: the coast wanders, with a bay at the front and a
  // cove at the left.
  const round = Math.hypot((x + 1) / 52, (z + 6) / 47);
  const shore =
    (1 - round) * 46 +
    soft * 8 -
    8 * mound(x, z, 12, 44, 17, 15) -
    8 * mound(x, z, -53, 17, 13, 10) +
    7 * mound(x, z, -48, 32, 12, 9);
  let y = -5.4 + 6 * ease(-14, 1, shore) + 3.8 * ease(0, 14, shore);
  y += 2.6 * mound(x, z, -56, 18, 16, 14) * ease(0, -8, shore);
  y += soft * 0.7 * ease(2, 12, shore);
  // Cliffs at the back and on the left, where the sea eats the old lava.
  const back = ease(13, -4, z + fine * 5);
  const cliff = back * ease(-1, 3.4, shore + fine * 2.4);
  y += 4.6 * cliff * (1 - ease(4, 26, shore) * 0.5);

  // The cone, with gullies down its sides.
  const cx = x - PEAK.x;
  const cz = z - PEAK.z;
  const far = Math.hypot(cx, cz);
  const turn = Math.atan2(cz, cx);
  const gully =
    noise(turn * 3.2, far / 30, 53) + 0.5 * noise(turn * 7, far / 16, 54);
  const cone =
    32 * Math.exp(-far / 19.5) * (1 + 0.12 * gully) + 1.5 * ease(34, 20, far);
  y += cone * ease(-2, 10, shore);
  for (const [i, line] of ribs.entries())
    y += rib(line(x, z), 3.2 - i * 0.2) * ease(1, 7, shore);

  // The crater: a broken crown of rock, higher at the back.
  const crown =
    24 -
    cz * 0.14 +
    2.2 * noise(turn * 2.6, 3, 61) +
    1.1 * noise(turn * 8, 7, 62);
  const lip = Math.abs(far - CRATER - 1.4);
  y = mix(y, crown - 0.5 * lip, 1 - ease(1.6, 6, lip));
  y = mix(
    y,
    LAKE + 0.4 * (far / CRATER) ** 2,
    1 - ease(CRATER - 1.8, CRATER + 0.6, far)
  );

  // Shoulders that make the gorge on the left, and the shelf for the field.
  const crest = 0.6 + 0.5 * ridges(x, z, 20, 3, 57);
  y += 7 * crest * mound(x, z, -50, -12, 11, 20, 0.1);
  y += 8 * crest * mound(x, z, -34, -42, 20, 13, -0.4);
  y += 5 * crest * mound(x, z, -20, -14, 9, 13);
  y += 5 * crest * mound(x, z, -40, -6, 10, 9);
  // High ground either side of the old bed.
  y += 3.4 * mound(x, z, 38, 9, 11, 12, 0.3);
  y += 2.6 * mound(x, z, 18, 14, 9, 10);

  // The lighthouse rock: ledges down to deep water.
  const rock = mound(
    x + fine * 2.6,
    z + 2.6 * noise(x / 5, z / 5, 59),
    50,
    45,
    15,
    14,
    0.5
  );
  y = blendMax(y, -7 + steps(13.2 * ease(0, 0.62, rock), 2.4, 0.45), 0.8);
  // Stacks off the back of the island: what is left of a sea arch.
  let stack = 0;
  for (const [sx, sz, r, high] of STACKS) {
    const up = ease(1.3, 0.5, Math.hypot(x - sx, z - sz) / r + fine * 0.35);
    stack = Math.max(stack, up);
    y = blendMax(y, -6 + high * up, 0.6);
  }

  const hollow = lava(x, z);
  const old = oldBed(x, z);
  y = carve(y, old);
  y = carve(y, hollow);
  // The bank of ash between the hollow and the old bed.
  const ash = inside(x, z, 24, 5, 4.4, 2.6);
  y = mix(y, Math.max(y, 10.6 + fine * 0.4), ash);
  const drop = chute(x, z);
  y = carve(y, drop);
  // The plug at the top of the chute, a little lower than the rim beside it.
  const plug = inside(x, z, -6, -21.2, 3.4, 2);
  y = mix(y, Math.max(y, 21.6 + fine * 0.5), plug);

  // The village green, a little below the stream's bank.
  const s = stream(x, z);
  y = banked(y, s, 2.4 * ease(0.5, 5, s.y), 5);
  const green = inside(x, z, -3, 23, 9, 7);
  y = mix(y, 3.5 + soft * 0.2, green);
  y += 1.1 * mound(x, z, -3, 35, 20, 6);
  // The fountain stands higher, towards the mountain.
  y = mix(y, 5.7 + soft * 0.2, inside(x, z, FOUNT.x, FOUNT.z, 3.6, 3));
  y -= 0.6 * inside(x, z, FOUNT.x, FOUNT.z, 1.8, 1);
  y = carve(y, spill(x, z));
  // The field's shelf and the brim before it.
  y = mix(y, 14 + soft * 0.2, inside(x, z, FIELD.x, FIELD.z, 4.4, 2.4));
  const field = Math.hypot(x - FIELD.x, z - FIELD.z);
  const rim = ease(4.6, 6, field) * ease(9.6, 7.4, field) * ease(-38, -41, x);
  y = mix(y, Math.max(y, 16.4), rim);
  y = mix(y, 15.5, inside(x, z, -38, -23, 1.6, 2));
  y = carve(y, s);
  y = mix(y, 3.2, inside(x, z, -23.5, 13, 3.6, 2.4));

  // Ropes and wrinkles in the old lava, down the mountain's sides.
  const flank = ease(9.5, 13, far) * ease(40, 26, far) * ease(6, 9, y);
  const calm = Math.min(
    ease(0, 2.4, hollow.d - hollow.wide),
    ease(0, 2.4, s.d - s.wide),
    ease(0, 2, drop.d - drop.wide),
    ease(4.5, 7, field)
  );
  y +=
    flank *
    calm *
    (0.75 * ridges(turn * 9 + soft, far / 9, 1.6, 2, 63) +
      0.5 * noise(turn * 22, far / 3.4, 64) -
      0.45);
  y += fine * mix(0.2, 0.9, ease(7, 14, y)) * (1 - green * 0.8);
  // Rock down to the bottom of the sea, or a wave would bring the cliff down.
  const crag =
    back *
    ease(12.5, 9, shore - fine * 2) *
    ease(1, 3, s.d - s.wide) *
    ease(3, 5, hollow.d) *
    (1 - inside(x, z, FIELD.x, FIELD.z, 4.4, 1));
  const isBed = hollow.d < hollow.wide + 2 || old.d < old.wide + 1.6;
  const isRock =
    (rock > 0.05 && y < 4 + fine * 2) ||
    stack > 0.02 ||
    plug > 0.3 ||
    (lip < 3.4 && drop.d > 3) ||
    false;
  const isAsh = ash > 0.35;
  const isField = inside(x, z, FIELD.x, FIELD.z, 5, 1.5) > 0.4;
  // Soft ground from the stream to the fountain: that is where to dig.
  const isMeadow =
    inside(x, z, -16, 9, 7.5, 4) > 0.4 + fine * 0.5 && y < 9.5 && drop.d > 4;
  const isBasalt =
    !isField &&
    !isAsh &&
    !isMeadow &&
    (y > 7.6 + soft * 3 || far < 24 + soft * 8 || isBed || drop.d < 4);
  // Green on top, black where it falls into the sea.
  const isFace = crag > 0.5 && shore < 5.5 + fine * 4 + soft * 3;
  const isSand =
    (!isBasalt && !isFace && y < 1.6 + soft * 0.6) || s.d < s.wide + 1;
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 4, mix(8, -8, ease(10, 46, far)))),
    hard:
      isRock || crag > 0.2
        ? 0.93
        : isSand
          ? 0.34
          : isBasalt
            ? 0.72
            : isAsh
              ? 0.4
              : 0.55,
    stuff: isRock
      ? STUFF.rock
      : isSand
        ? STUFF.sand
        : isBasalt || isFace
          ? STUFF.basalt
          : isAsh
            ? STUFF.earth
            : STUFF.grass,
  };
}

/** Things in a ring, as if somebody had put them so. */
const around = (
  kind: ThingId,
  x: number,
  z: number,
  r: number,
  n: number,
  size: number
): ThingPut[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { kind, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, size };
  });

const FOUNT = { x: -8, z: 14 };
const FIELD = { x: -43.5, z: -22 };
/** x, z, how wide, how high from the sea bed. */
const STACKS = [
  [47, -40, 4.6, 15],
  [54, -34, 3.4, 10],
  [56, -44, 2.6, 8],
  [-55, 44, 3.6, 9],
] as const;

export const VOLCANO: Valley = {
  id: "volcano",
  name: "Hot Rock Island",
  shape,
  look: {
    grass: 0x5a964a,
    dry: 0x9aa35a,
    earth: 0x6e4f3e,
    rock: 0x7c766e,
    sand: 0xcdb892,
    shallow: 0x5cc9c0,
    deep: 0x17647f,
    skyTop: 0x5f8ba8,
    skyLow: 0xefb088,
    sun: 0xffcf9e,
    sunYaw: 2.67,
    sunHigh: 0.68,
  },
  sources: [
    { kind: "lava", x: PEAK.x, z: PEAK.z, r: 3.4, rate: 30 },
    { kind: "water", x: -18.5, z: -35.6, r: 2.4, rate: 34 },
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
      x: FOUNT.x,
      z: FOUNT.z,
      r: 2.2,
      need: 0.3,
      // A great wave going by is not enough: it wants water that stays.
      takes: 5,
    },
    {
      id: "lamp",
      kind: "land",
      drawn: "lamp",
      x: 39.5,
      z: 33.5,
      r: 3,
      need: 0.2,
    },
    {
      id: "steps",
      kind: "land",
      drawn: "steps",
      x: -28.2,
      z: -4.8,
      r: 2.6,
      need: 9.95,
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
    // In the bay at the front. Clue: a pipe-straight log stands off a jetty that
    // leads nowhere.
    { id: "submarine", x: 11, z: 43, y: -6, r: 3, yaw: 0.5 },
    // In the rise beside the old lava bed. Clue: stones in a ring, all looking in.
    { id: "stonehead", x: 38, z: 9, y: 6.4, r: 2.2, yaw: 0.6 },
    // Over the cove on the left. Clue: four palms in an X with bare sand between.
    { id: "treasure", x: -40, z: 15, y: 1, r: 1.5, yaw: 0.2 },
  ],
  things: [
    { kind: "lighthouse", x: 50, z: 45, size: 1.2 },
    { kind: "house", x: -9.6, z: 24.6, yaw: 0.5, size: 1.35 },
    { kind: "house", x: -3.2, z: 28, yaw: 0.05, size: 1.35 },
    { kind: "house", x: 3.2, z: 26, yaw: -0.5, size: 1.35 },
    { kind: "house", x: 3.4, z: 19.2, yaw: -1.2, size: 1.35 },
    { kind: "shed", x: -0.4, z: 14, yaw: -0.6, size: 1.2 },
    { kind: "jetty", x: 11, z: 34.6, yaw: 0.2, size: 1.1 },
    { kind: "bridge", x: -26, z: 26, yaw: 0.2, size: 1.1 },
    ...around("boulder", 38, 9, 3, 5, 0.6),
    { kind: "palm", x: -42, z: 12.6 },
    { kind: "palm", x: -37.6, z: 13 },
    { kind: "palm", x: -42, z: 17.6 },
    { kind: "palm", x: -37.8, z: 17.4 },
    { kind: "rowboat", x: -14, z: 34, yaw: 0.5 },
    ...grove(["palm", "bush"], 14, 24, 5, 4, 3),
    ...grove(["palm", "bush"], 9, 13, 4, 4, 4),
    ...grove(["bush", "palm"], 44, 13, 4, 4, 5),
    ...row("fence", [-15, 22], [-15, 29], 3),
  ],
  gate: { x: -17.4, z: -36.6, yaw: -1 },
  view: { yaw: 0.15, pitch: 0.86, far: 172, x: 0, z: 2 },
  tank: 0.5,
  hold: { town: { x: -2, z: 24, r: 11 }, earth: 450, step: 0.55, wear: 1.3 },
};
