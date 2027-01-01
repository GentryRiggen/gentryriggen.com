/**
 * Dry Creek: green hills with a dry stream bed down the middle.
 *
 * The river comes in on a high plateau at the back, falls over its edge into
 * the bowl, a meadow with a horseshoe of cliffs round it, and leaves that by
 * a gorge: the place for a dam. Below the gorge stand the mill and, on the
 * right bank, the village.
 * - Mill: in the bed below the gorge, so the open gate turns it.
 * - Fountain: on the upper green. Its old ditch stops short of the river, and
 *   somebody big lies in between.
 * - Pond: low on the left, outside the bowl. A dry channel comes down to it from
 *   a dip in the rim: dam the gorge and the lake runs over there.
 * - Pumpkin field: on the right terrace, outside the bowl. Its canal is choked
 *   by a plug of rock: Boom.
 * - Sawmill: up on the plateau, on a race that begins above the river. A
 *   full tank gets into it, or a dam at the edge of the falls.
 */
import { STUFF, type Ground, type Valley } from "@/lib/floodgate/types";
import { noise, rolls } from "./noise";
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

const river = path([
  // The ground behind the gate is high, so that nothing runs off at the back.
  [11, -68, 25, 3, 4],
  [9.4, -60.5, 24, 3, 3],
  [9, -57, 18.4, 3, 4],
  [1, -48, 17.8, 2.8, 4],
  [-7, -43, 17.5, 2.2, 3],
  // Over the edge, into its own deep pool.
  [-10, -38, 17.2, 2, 2.2],
  [-10.5, -35, 11, 3.4, 2.4],
  [-9.5, -31, 10, 4.2, 3.4],
  [-3, -25, 11, 3, 4],
  [4, -18, 10.9, 2.6, 4],
  // The gorge.
  [4.5, -11, 10.6, 2, 2],
  [2, -5, 9.4, 1.9, 1.8],
  [-1, 1, 7.6, 2.4, 2.6],
  [-4.5, 8, 6.6, 2.7, 4],
  [-1, 16, 5.8, 2.6, 4],
  [6, 22, 5.1, 2.4, 3.4],
  // Narrow here, so a flood backs up and comes over the bank above it.
  [8, 28, 4.7, 0.8, 1.5],
  [5, 34, 4, 2.4, 4],
  [-4, 41, 3.2, 2.9, 5],
  [-10, 50, 2.3, 3, 5],
  [-5, 60, 1.4, 3, 5],
  [-3, 68, 0.6, 3.2, 5],
]);

/** The horseshoe round the bowl, from the plateau to the gorge on both sides. */
const west = path([
  [-34, -40, 20, 4, 5],
  [-32, -28, 18.6, 3.6, 5],
  [-27, -16, 17.4, 3.6, 5],
  [-17, -8, 17.8, 4, 5],
  [-6, -5, 17, 3.4, 4.4],
]);
const east = path([
  [36, -42, 20.5, 4, 5],
  [34, -30, 18, 3.8, 5],
  [31, -18, 17.2, 3.6, 5],
  [23, -9, 18.4, 4.4, 5],
  [12, -6, 17.4, 3.6, 4.4],
]);

/** Where a lake in the bowl runs over: a dip in the rim, and down to the pond. */
export const SADDLE = 13.5;
const swale = path([
  [-20, -21, SADDLE - 0.6, 2.6, 3],
  [-29, -21, SADDLE, 2.2, 2.4],
  [-35, -19, SADDLE - 0.7, 2.2, 2.6],
  [-41, -12, 9.4, 2.4, 4],
  [-41, 0, 6.2, 2.6, 5],
  [-38, 11, 4.8, 4, 5],
  [-36, 24, 5.1, 2, 4],
  [-31, 38, 3.6, 2.2, 5],
  [-30, 52, 2.2, 2.4, 6],
  [-33, 68, 0.8, 2.6, 6],
]);

/** The canal to the pumpkins. The river stands in its mouth, up to the plug. */
const canal = path([
  [3, -20, 10.9, 2, 3],
  [12, -23, 11, 2, 3],
  [24, -22, 11.1, 2, 2.6],
  [31, -19, 11, 2, 2],
  [38, -14, 10.4, 2.2, 3],
  [45, -7, 8.8, 2.6, 4],
  [48, 1, 8.1, 3.6, 4],
  [54, 8, 8.1, 2, 4],
  [68, 13, 6, 2.4, 5],
]);

/** The race of the sawmill, over the edge beside the falls. */
export const SILL = 19.55;
const race = path([
  [-7, -45, SILL, 2, 2],
  [-14, -46, SILL - 0.1, 2, 2],
  [-21, -44.5, 18, 3, 2],
  [-24, -40.5, 19.2, 1.5, 2],
  [-24.5, -37, 18.6, 1.6, 2],
  [-24, -34, 13, 2, 3],
  [-18, -29, 11.8, 1.8, 4],
  [-10, -29, 11, 2, 4],
]);

/** The fountain's ditch: it stops well short of the river. */
const ditch = path([
  [13.5, 9.5, 6.8, 1.3, 2.4],
  [20, 11, 6.5, 1.3, 2.4],
  [27, 13, 5.9, 2.6, 2.6],
  [34, 14, 6.6, 1.2, 2.6],
  [43, 20, 5.8, 1.4, 3],
  [50, 34, 4.2, 1.6, 4],
  [68, 42, 2.4, 2, 5],
]);

/** Where a flood comes over the bank, and the way it takes to the houses. The
 * open gate stays under the brim, a flood does not. */
const BRIM = 6.45;
const spill = path([
  [6, 21, BRIM, 3, 3],
  [12, 23, BRIM, 3, 3],
  [17, 26, 5.2, 3.4, 4],
  [24, 30, 4.8, 5, 4],
]);

/** And from the other side, when a great flood comes over the rim to the
 * pumpkins: a low way behind the houses. */
const behind = path([
  [50, 6, 8.8, 2.6, 3],
  [47, 14, 7.9, 3, 4],
  [41, 23, 6.6, 3, 4],
  [33, 29, 5, 4, 4],
]);

/** Layered rock: as `y`, but in ledges wherever it stands over `foot`. */
function ledges(y: number, foot: number, high: number, wild: number): number {
  const over = y - foot;
  if (over <= 0) return y;
  return mix(y, foot + steps(over + wild, high, 0.42), ease(0.5, 2.5, over));
}

function shape(x: number, z: number): Ground {
  const t = down(z);
  const soft = rolls(x, z, 30, 3, 11);
  const fine = rolls(x, z, 6, 3, 23);
  const wild = rolls(x, z, 13, 3, 31);

  // The low land, in broad shallow terraces towards the player.
  const low = mix(11.6, 3, ease(0.3, 1, t)) + soft * 1.1;
  let y = mix(low, steps(low + wild * 0.5, 1.5, 0.6), 0.75);
  // The village stands on two of them, and the pumpkins on one of their own.
  y = blendMax(y, 9.4 * inside(x, z, 50, -4, 15, 6), 1);

  // The plateau, and the horseshoe that comes down from it on both sides.
  const wx = x + wild * 3.2;
  const wz = z + wild * 2.6;
  const edge = -36.5 + 2.4 * Math.sin(x / 9) - 0.0035 * x * x;
  const top = 20.6 + soft * 1.4;
  const foot = mix(y, 12.4, inside(x, z, 0, -24, 26, 8));
  let hill = mix(foot, top, 1 - ease(edge - 1.2, edge + 3.4, wz));
  for (const arm of [west(wx, wz), east(wx, wz)]) {
    const part = 1 - ease(arm.wide, arm.wide + arm.bank, arm.d);
    hill = Math.max(hill, mix(foot, arm.y + soft, part));
  }
  // Two tors on the plateau, and a hill at the front on the right.
  hill += 11 * ease(0.05, 0.75, mound(wx, wz, -50, -54, 24, 20));
  hill += 13 * ease(0.05, 0.8, mound(wx, wz, 46, -55, 30, 19));
  const cliff = ledges(hill, foot, 2.7, wild * 0.8);
  const rise = cliff - foot;
  y = Math.max(foot, cliff);
  y += 7 * ease(0, 0.9, mound(wx, wz, 54, 54, 24, 18));
  y += 6 * ease(0, 0.9, mound(wx, wz, -58, 36, 18, 26));

  const r = river(x, z);
  // The bowl's meadow, and banks that hold an ordinary river.
  y = mix(y, 12.5 + soft * 0.4, inside(x, z, 0, -23, 17, 9) * ease(4, 0, rise));
  y = banked(y, r, z < -38 ? 3.4 : z < -12 ? 1.6 : 2.7, 6);

  // The village: a lane by the river, and the upper green.
  const green = inside(x, z, 27, 13, 7, 5);
  const lane = inside(x, z, 25, 31, 9, 6);
  y = mix(y, 7.9 + soft * 0.2, green);
  y = mix(y, 5.1 + soft * 0.2, lane);

  const s = swale(x, z);
  const c = canal(x, z);
  const m = race(x, z);
  const d = ditch(x, z);
  // Its banks are high where it turns, or whatever rides it goes straight on.
  if (x < -34 && z < 10) y = banked(y, s, 2.6, 5);
  y = carve(y, s);
  y = carve(y, c);
  y = carve(y, m);
  y = carve(y, d);
  y = carve(y, spill(x, z));
  y = carve(y, behind(x, z));
  // The houses stand in a shallow dish: what gets there stays a while.
  y -= 0.35 * inside(x, z, 24.5, 31, 6, 6);
  // Pale sand shows the old ways, down to the places they lead to.
  const isWay =
    (s.d < s.wide * 1.3 && z < 15) ||
    (c.d < c.wide * 1.3 && x < 51) ||
    m.d < m.wide * 1.3 ||
    (d.d < d.wide * 1.3 && x < 30);
  y = carve(y, r);
  // The plug: great blocks that came down into the canal.
  const plug = ease(0.12, 0.5, mound(wx, z, 30.5, -19.2, 4.4, 6.5));
  y = Math.max(y, mix(y, 14.9 + fine, plug));

  const inBed = 1 - ease(r.wide * 0.8, r.wide + r.bank * 0.45, r.d);
  const steep = ease(1.4, 3.4, rise);
  const isLow = isWay || inBed > 0.45;
  y += fine * mix(0.14, 0.55, steep) * (isLow ? 0.3 : 1);

  const isGorge = z > -14 && z < 1 && r.d < 9;
  // Turf on the tops, bare rock on the faces.
  const isTop = cliff > top - 1.2 && noise(x / 7, z / 7, 41) > -0.25;
  // The lip of the falls and the floor of the gorge are rock: they stay.
  const isLip =
    r.d < r.wide + 1 && ((z > -46 && z < -33) || (z > -14 && z < 0));
  // So are the step into the race and the dip in the rim: no spade gets the
  // river in there, it has to come up.
  const isStep =
    (m.d < m.wide + m.bank && x < -9.5 && z < -35) ||
    (s.d < s.wide + s.bank && z < -10 && x > -34.5 && x < -24.5);
  // And the narrows below the bridge, or the first flood washes them wide.
  const isNarrows = z > 25.5 && z < 30.5 && r.d < r.wide + 2.6;
  const isRock =
    plug > 0.3 ||
    isNarrows ||
    isLip ||
    isStep ||
    (inBed < 0.6 && !isWay && steep > 0.5 && (isGorge || !isTop));
  const isSand = !isRock && isLow;
  return {
    ground: y,
    bed: Math.max(-11, Math.min(y - 5, mix(11, -4, t))),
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
  sources: [{ kind: "water", x: 8.5, z: -56, r: 2.8, rate: 42 }],
  sea: null,
  goals: [
    {
      id: "mill",
      kind: "water",
      drawn: "wheel",
      x: -3.5,
      z: 6.5,
      r: 2.2,
      need: 0.35,
    },
    {
      id: "fountain",
      kind: "water",
      drawn: "fountain",
      x: 27,
      z: 13,
      r: 2.4,
      need: 0.3,
    },
    {
      id: "pond",
      kind: "water",
      drawn: "pond",
      x: -38.5,
      z: 11,
      r: 4.6,
      need: 0.6,
      takes: 14,
    },
    {
      id: "pumpkins",
      kind: "water",
      drawn: "field",
      x: 48,
      z: 1,
      r: 4,
      need: 0.2,
      takes: 16,
    },
    {
      id: "sawmill",
      kind: "water",
      drawn: "wheel",
      x: -21,
      z: -44.5,
      r: 2.2,
      need: 0.35,
    },
  ],
  finds: [
    // Lies between the river and the fountain's ditch, so whoever joins them
    // meets it. Clue: a row of small stones on top, curved like ribs.
    { id: "trex", x: 7, z: 9.5, y: 4.4, r: 3.2, yaw: 1.4 },
    // Under the foot of the cliff on the right. Clue: a fence runs straight at
    // the cliff and stops there, with an old barrel beside it.
    { id: "minecart", x: 31, z: -5, y: 8, r: 1.7, yaw: 0.4 },
    // In the meadow of the bowl, by the dip the lake runs over. Clue: two long
    // stones lean together like tusks.
    { id: "mammoth", x: -16.5, z: -23, y: 9.7, r: 2.8, yaw: -0.8 },
  ],
  things: [
    { kind: "windmill", x: 19, z: 18.5, yaw: 0.5, size: 1.3 },
    // Round the upper green.
    { kind: "house", x: 33.5, z: 8, yaw: -0.5, size: 1.15 },
    { kind: "house", x: 34.5, z: 18, yaw: -1.5, size: 1.15 },
    { kind: "house", x: 26, z: 5.5, yaw: 0.2, size: 1.15 },
    { kind: "watertower", x: 40, z: 12.5, size: 1.15 },
    // The lane by the river: these get wet feet.
    { kind: "house", x: 18.5, z: 32, yaw: 0.7, size: 1.2 },
    { kind: "house", x: 24.5, z: 34, yaw: 0.1, size: 1.2 },
    { kind: "house", x: 30.5, z: 31, yaw: -0.6, size: 1.2 },
    { kind: "house", x: 25, z: 26.5, yaw: 2.9, size: 1.2 },
    { kind: "shed", x: 36, z: 33.5, yaw: -0.4, size: 1.2 },
    { kind: "barrel", x: 30, z: 37, yaw: 0.2 },
    { kind: "signpost", x: 13.5, z: 29.5, yaw: 0.9 },
    { kind: "bridge", x: 8, z: 28.3, yaw: 0.1, size: 1.25 },
    // The pumpkin farm.
    { kind: "barn", x: 55, z: -5.5, yaw: -0.6, size: 1.2 },
    ...row("fence", [42, 7], [50, 7.5], 3),
    // The sawmill and its logs, waiting for a ride.
    { kind: "shed", x: -28, z: -47, yaw: 0.5, size: 1.25 },
    { kind: "log", x: -18, z: -41.4, yaw: 0.2 },
    { kind: "log", x: -15.6, z: -42, yaw: 0.35 },
    { kind: "log", x: -17, z: -40.2, yaw: 0.1 },
    // Left on the dry sand when the creek went away.
    { kind: "rowboat", x: -6, z: 43, yaw: 0.9 },
    { kind: "rowboat", x: -33.5, z: 6, yaw: -0.4 },
    { kind: "barrel", x: 27.5, z: -1 },
    ...row("fence", [17, 3.5], [27, -3], 5),
    { kind: "boulder", x: 7.6, z: 6, size: 0.4 },
    { kind: "boulder", x: 6.8, z: 7.8, size: 0.5 },
    { kind: "boulder", x: 6.4, z: 9.7, size: 0.55 },
    { kind: "boulder", x: 6.6, z: 11.6, size: 0.5 },
    { kind: "boulder", x: 7.3, z: 13.3, size: 0.4 },
    { kind: "boulder", x: -17.7, z: -21.5, size: 0.7, yaw: 0.6 },
    { kind: "boulder", x: -15.3, z: -21.5, size: 0.7, yaw: -0.6 },
    ...grove(["pine"], -50, -52, 11, 11, 3, 3.6),
    ...grove(["pine"], 47, -54, 12, 11, 4, 3.6),
    ...grove(["pine", "pine", "bush"], -33, -52, 6, 4, 13, 3.6),
    ...grove(["pine", "bush"], 22, -45, 9, 6, 8, 4),
    ...grove(["oak", "bush"], -12.5, -11.5, 4, 2.6, 12, 3.4),
    ...grove(["pine", "bush"], 22, -10, 5, 4, 11, 3.6),
    ...grove(["oak"], -22, 14, 8, 5, 9, 4.6),
    ...grove(["oak", "bush"], -17, 36, 7, 5, 6, 4),
    ...grove(["oak", "pine"], -56, 38, 8, 7, 5, 4.4),
    ...grove(["oak", "bush"], 52, 54, 10, 8, 7, 4),
    ...row("bush", [14, 50], [30, 46], 6, 0.9),
    ...grove(["oak"], 57, -24, 6, 4, 15, 4.6),
  ],
  gate: { x: 9, z: -58, yaw: -0.2 },
  view: { yaw: 0.22, pitch: 0.8, far: 172, x: 0, z: 2 },
  tank: 1.2,
  hold: { town: { x: 27, z: 20, r: 17 }, earth: 600, step: 0.75, wear: 2.2 },
};
