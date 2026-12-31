import { HUE } from "@/lib/tides-out/lands/arcade/bits";
import type { LandModel } from "../types";
import { blocks } from "./voxel";

/** Who lives in here: all of them made of blocks. */
const INK = 0x10142c;
const WHITE = 0xf4f8ff;
const SKIN = 0xf3a27c;

/** A garden gnome, more or less: hat, beard and all. Facing +x. */
const blockgnome = (coat: number, hat: number, size = 0.74) =>
  blocks((b) => {
    for (const s of [-1, 1])
      b.box([-1, 0, s === 1 ? 1 : -3], [2, 1, s === 1 ? 3 : -1], 0x5a3420);
    b.box([-1, 2, -3], [1, 6, 3], coat);
    b.box([-1, 3, -3], [1, 3, 3], INK).box([2, 3, 0], [2, 3, 0], HUE.yellow);
    b.box([-1, 4, -4], [1, 6, -4], coat).box([-1, 4, 4], [1, 6, 4], coat);
    b.box([0, 3, -4], [1, 3, -4], SKIN).box([0, 3, 4], [1, 3, 4], SKIN);
    // His face, and the beard down his front.
    b.box([-1, 7, -2], [1, 9, 2], SKIN);
    b.box([2, 5, -1], [2, 6, 1], WHITE).box([2, 7, -2], [2, 7, 2], WHITE);
    b.box([2, 4, 0], [2, 4, 0], WHITE);
    b.pair(1, 7, 3, WHITE).pair(1, 8, 3, WHITE);
    b.box([2, 8, 0], [3, 8, 0], 0xff7d6a);
    b.pair(2, 9, 1, INK);
    b.box([-2, 10, -3], [2, 10, 3], hat);
    b.box([-1, 11, -2], [1, 12, 2], hat);
    b.box([-1, 13, -1], [1, 14, 1], hat).box([-1, 15, 0], [0, 16, 0], hat);
  }, size);
/** The ones who come to clap: as big as a gnome is anywhere. */
export const smallgnome = blockgnome(0x2f6bff, 0xff3b52, 0.35);

const FROG = 0x4fd43f;
const FROG_LOW = 0x2f9a35;
/** A frog, sat in something much too small. */
const frogOn = (
  b: Parameters<Parameters<typeof blocks>[0]>[0],
  x: number,
  y: number
) => {
  b.box([x - 2, y, -2], [x + 2, y + 2, 2], FROG);
  b.box([x + 2, y, -1], [x + 2, y + 1, 1], 0xe9f7a8);
  b.box([x + 3, y + 2, -2], [x + 3, y + 2, 2], FROG_LOW);
  b.box([x - 1, y + 3, -2], [x + 2, y + 3, 2], FROG);
  for (const z of [-2, 2]) {
    b.box([x + 1, y + 4, z], [x + 2, y + 4, z], WHITE);
    b.box([x + 2, y + 4, z], [x + 2, y + 4, z], INK);
    b.box([x, y + 4, z], [x, y + 4, z], FROG_LOW);
  }
  // Both hands on the wheel. It does not help.
  b.pair(x + 3, y, 2, FROG_LOW).pair(x + 4, y, 1, FROG_LOW);
};
const frogcar = (paint: number, trim: number) =>
  blocks((b) => {
    b.box([-5, 1, -3], [6, 2, 3], paint);
    b.box([-5, 3, -3], [-4, 3, 3], paint).box([4, 3, -2], [5, 3, 2], paint);
    b.box([-5, 1, -3], [6, 1, 3], trim);
    for (const x of [-4, 3])
      for (const z of [-4, 4]) b.box([x, 0, z], [x + 2, 2, z], INK);
    b.box([-6, 3, -3], [-6, 4, 3], trim);
    frogOn(b, -1, 3);
    b.pair(6, 2, 2, 0xfff2b0, true).pair(-6, 2, 2, 0xff3040, true);
  }, 0.88);

/** The other side of the road: grass, daisies, and four wheels. */
const lorry = blocks((b) => {
  b.box([-17, 1, -5], [10, 1, 5], INK);
  b.box([-17, 2, -6], [10, 2, 6], 0x6b4a2c);
  b.fill([17, 1, 6], (x, y, z) =>
    y === 0 || x > 10
      ? null
      : (x * 7 + z * 13 + 300) % 5 === 0
        ? 0x2fa84c
        : 0x3fc85c
  );
  // That lies on the boards.
  b.box([-17, 1, -6], [10, 1, 6], INK);
  b.box([-17, 3, -6], [10, 3, 6], 0x3fc85c);
  for (const [x, z] of [
    [-14, -4],
    [-11, 3],
    [-6, -5],
    [-7, 4],
    [4, -4],
    [7, 3],
    [2, 5],
  ]) {
    b.box([x, 4, z], [x, 4, z], WHITE);
    b.box([x + 1, 3, z], [x + 1, 3, z], 0x2fa84c);
  }
  b.box([11, 2, -5], [17, 4, 5], 0xf2571a).box(
    [11, 5, -5],
    [12, 8, 5],
    0xf2571a
  );
  frogOn(b, 14, 5);
  b.pair(17, 3, 4, 0xfff2b0, true).pair(-17, 2, 5, 0xff3040, true);
  for (const x of [-14, -9, 12])
    for (const z of [-6, 6]) b.box([x, 0, z], [x + 2, 1, z], 0x05060c);
}, 0.92);

/** One more piece of her. */
const tail = (hue: number, top: number) =>
  blocks((b) => {
    b.box([-2, 1, -2], [2, 4, 2], hue);
    b.box([-1, 5, -1], [1, 5, 1], top, true);
    b.box([-2, 4, -2], [-2, 4, -2], null).box([2, 4, 2], [2, 4, 2], null);
    b.box([-2, 4, 2], [-2, 4, 2], null).box([2, 4, -2], [2, 4, -2], null);
    for (const x of [-1, 1])
      for (const z of [-3, 3]) b.box([x, 0, z], [x, 1, z], INK);
    b.box([3, 2, 0], [3, 2, 0], INK);
  }, 0.98);

const food = blocks((b) => {
  b.box([-1, 0, -1], [1, 2, 1], HUE.yellow, true);
  for (const x of [-2, 2])
    for (const y of [-1, 3])
      for (const z of [-2, 2]) b.box([x, y, z], [x, y, z], HUE.orange);
}, 1.15);

const lamp = (hue: number, isLit: boolean) =>
  blocks((b) => {
    b.box([-1, 0, -1], [1, 0, 1], INK).box([-1, 1, -1], [1, 1, 1], hue, isLit);
  }, 1.1);
const pillar = blocks((b) => {
  b.box([-4, 0, -4], [4, 1, 4], 0x2a2f66).box([-3, 2, -3], [3, 5, 3], 0x1b2050);
  b.box([-4, 6, -4], [4, 6, 4], 0x2a2f66);
  for (const [x, z] of [
    [-3, -3],
    [3, -3],
    [-3, 3],
    [3, 3],
  ])
    b.box([x, 2, z], [x, 5, z], HUE.yellow, true);
}, 1.15);

/** A honk, on its way. */
const beep = blocks((b) => {
  [1, 2, 3].forEach((half, i) => {
    const x = i * 2;
    b.box([x, 0, -half], [x, 0, half], HUE.yellow, true);
    b.box([x - 1, 0, -half - 1], [x - 1, 0, -half - 1], HUE.yellow, true);
    b.box([x - 1, 0, half + 1], [x - 1, 0, half + 1], HUE.yellow, true);
  });
}, 0.85);
const welly = blocks((b) => {
  b.box([-1, 1, -1], [1, 6, 1], 0x2c8a4a).box([2, 1, -1], [4, 2, 1], 0x2c8a4a);
  b.box([-1, 0, -1], [4, 0, 1], INK).box([-1, 6, -1], [1, 6, 1], 0xd9f27a);
  b.box([0, 6, 0], [0, 6, 0], INK);
}, 0.72);

const blob = (hue: number, low: number) =>
  blocks((b) => {
    b.fill([4, 6, 4], (x, y, z) => {
      const edge = Math.max(Math.abs(x), Math.abs(z));
      const isCorner = Math.abs(x) + Math.abs(z) > (y > 5 ? 5 : y > 4 ? 6 : 7);
      if (isCorner) return null;
      // Its hem has gaps in it.
      if (y === 0) return edge === 4 || (x + z) % 2 ? null : low;
      return y < 2 ? low : hue;
    });
    // Eyes on top, looking where it is going: that is where we are, too.
    for (const s of [-1, 1]) {
      const [z0, z1] = s > 0 ? [1, 3] : [-3, -1];
      b.box([1, 7, z0], [3, 7, z1], WHITE);
      b.box([2, 7, s > 0 ? 1 : -2], [3, 7, s > 0 ? 2 : -1], INK);
      b.box([4, 4, z0], [4, 5, z1], WHITE);
      b.box([4, 4, s * 2], [4, 4, s * 2], INK);
    }
  }, 0.95);
const blobsorry = blocks((b) => {
  b.fill([4, 6, 4], (x, y, z) => {
    if (Math.abs(x) + Math.abs(z) > (y > 5 ? 5 : y > 4 ? 6 : 7)) return null;
    if (y === 0) return (x + z) % 2 ? null : 0x2536a8;
    return y < 2 ? 0x2536a8 : 0x3d55e8;
  });
  // A wobbly mouth, and eyes full of regret.
  for (const s of [-1, 1]) {
    b.box([2, 7, s * 2], [2, 7, s * 2], WHITE, true);
    b.box([3, 7, s * 2], [3, 7, s * 2], 0x9fd8ff);
  }
  [-3, -2, -1, 0, 1, 2, 3].forEach((z) => {
    const x = z % 2 ? -1 : 0;
    if (Math.abs(z) < 4) b.box([x - 1, 7, z], [x - 1, 7, z], 0xcfe4ff);
  });
}, 0.95);

const bigone = blocks((b) => {
  b.fill([3, 6, 3], (x, y, z) => {
    const d = Math.hypot(x, y - 3, z);
    return d > 3.35 ? null : HUE.yellow;
  });
}, 0.95);
/** All of it is light. */
const shining = (make: () => LandModel) => (): LandModel => {
  const { body } = make();
  return {
    body: body.clone().scale(0.6, 0.6, 0.6).translate(0, 1, 0),
    glow: body,
  };
};

const ball = blocks((b) => {
  b.fill([2, 4, 2], (x, y, z) =>
    Math.hypot(x, y - 2, z) > 2.5 ? null : x === 0 || y === 2 ? WHITE : HUE.pink
  );
}, 1.15);

export const CAST: Readonly<Record<string, () => LandModel>> = {
  blockgnome0: blockgnome(0x2f6bff, 0xff3b52),
  blockgnome1: blockgnome(0x14b8a0, 0xffb52e),
  blockgnome2: blockgnome(0x8d4bff, 0x35d06a),
  blockgnome3: blockgnome(0xffcf2e, 0xff3d9a),
  frogcar: frogcar(0xff4a5e, 0x8a1a34),
  frogcar2: frogcar(0x3f8cff, 0x173a9a),
  frogcar3: frogcar(0xffc52e, 0xb8661a),
  lorry,
  tail0: tail(0x22c98a, 0xb6ffd8),
  tail1: tail(0x1fb4d8, 0xb6f2ff),
  tail2: tail(0x5a7bff, 0xcdd6ff),
  tail3: tail(0xa45cff, 0xe6ccff),
  tail4: tail(0xff4f9e, 0xffcfe4),
  food,
  lampoff: lamp(0x39407a, false),
  lampon: lamp(HUE.yellow, true),
  pillar,
  beep,
  welly,
  blob0: blob(0xff4058, 0xb51f3c),
  blob1: blob(0xff9a2e, 0xc2601a),
  blob2: blob(0x3fe08a, 0x1f9a5c),
  blob3: blob(0xe06bff, 0x9a35c2),
  blobsorry,
  bigone: shining(bigone),
  ball,
};
