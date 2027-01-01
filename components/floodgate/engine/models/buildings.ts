import { Color, type BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  crease,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  noise,
  rusty,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import {
  bar,
  boards,
  box,
  CLAY,
  cone,
  corners,
  DARK_TIMBER,
  finish,
  GREY_STONE,
  OLD_TIMBER,
  pane,
  pieces,
  pitched,
  round,
  sheet,
  slab,
  SLATE,
  stones,
  THATCH,
  tiles,
  TIMBER,
  worn,
} from "./kit";

/** Everything built that stands in a valley: fronts to +z, foot at y = 0. */

const PI = Math.PI;

export function house(): BufferGeometry {
  const s = new Sculpt();
  const cream = worn(0xe9d9b4, 0x8a6b45, 0.1, 1.1, 0.6);
  const [w, d, wall] = [3.5, 2.7, 1.55];
  // Its foot is stone, and goes down a little: the ground is never flat.
  box(
    s,
    w + 0.12,
    d + 0.12,
    (wide, i) =>
      stones(wide, 0.75, {
        rows: 2,
        n: Math.round(wide * 1.5),
        seed: i,
      }),
    GREY_STONE,
    -0.3
  );
  s.add(slab(w + 0.2, 0.08, d + 0.2), GREY_STONE, [0, 0.47, 0]);
  s.within([0, 0.48, 0], [0, 0, 0], () => {
    // Plaster, in rows so that the damp shows at its foot.
    for (let i = 0; i < 4; i += 1) {
      const [wide, out] = i % 2 ? [d, w / 2] : [w, d / 2];
      s.within([0, 0, 0], [0, (i * PI) / 2, 0], () => {
        s.add(
          boards(wide, wall, {
            n: 6,
            proud: 0,
            vary: 0.06,
            foot: 0.8,
            gable: i % 2 ? 1.22 : 0,
          }),
          cream,
          [0, 0, out]
        );
        // Timber frame.
        const t = out + 0.02;
        for (const y of [0.06, wall - 0.04])
          s.add(slab(wide + 0.1, 0.13, 0.09), DARK_TIMBER, [0, y, t]);
        for (const u of i % 2 ? [-0.5, 0, 0.5] : [-0.5, -0.17, 0.17, 0.5])
          s.add(slab(0.13, wall, 0.09), DARK_TIMBER, [u * wide, wall / 2, t]);
        if (i % 2) {
          s.add(slab(0.12, 1.1, 0.08), DARK_TIMBER, [0, wall + 0.55, t]);
          for (const k of [-1, 1])
            bar(
              s,
              [k * 0.75, wall, t],
              [k * 0.05, wall + 0.72, t],
              0.11,
              0.07,
              DARK_TIMBER
            );
          pane(s, [0.68 * (i - 2), 0.86, out + 0.05], 0.5, 0.62, 0xf3ead2);
          bar(
            s,
            [-0.68 * (i - 2) - 0.5, 0.1, t],
            [-0.68 * (i - 2) + 0.5, wall - 0.1, t],
            0.11,
            0.07,
            DARK_TIMBER
          );
        } else
          for (const x of i ? [-1.16, 0, 1.16] : [-1.16, 1.16])
            pane(s, [x, 0.86, out + 0.05], 0.46, 0.66, 0xf3ead2, {
              shutters: i ? undefined : 0x2f6a5c,
            });
      });
    }
    // The door, its step and its little roof.
    const f = d / 2;
    s.add(slab(0.78, 1.3, 0.12), 0xf0e4c4, [0, 0.65, f + 0.04]);
    s.add(boards(0.6, 1.18, { n: 4, foot: 0.8 }), 0xa8432a, [0, 0, f + 0.11]);
    s.add(ball(5, 4), 0xe0b050, [0.2, 0.6, f + 0.19], 0.05);
    s.add(slab(1.1, 0.24, 0.55), GREY_STONE, [0, -0.12, f + 0.32]);
    s.add(slab(1.4, 0.24, 0.3), GREY_STONE, [0, -0.3, f + 0.68]);
    s.within([0, 1.5, f], [0.5, 0, 0], () => {
      s.add(tiles(1.15, 0.66, { rows: 3, n: 5, seed: 9 }), CLAY);
      s.add(slab(1.1, 0.05, 0.62), DARK_TIMBER, [0, -0.05, 0.32]);
    });
    for (const x of [-0.46, 0.46])
      bar(s, [x, 0.95, f + 0.02], [x, 1.2, f + 0.42], 0.07, 0.07, DARK_TIMBER);
    // Boxes of flowers under the front windows.
    for (const x of [-1.16, 1.16]) {
      s.add(slab(0.62, 0.15, 0.2), DARK_TIMBER, [x, 0.4, f + 0.18]);
      for (let i = 0; i < 5; i += 1)
        s.add(
          ball(5, 3),
          [0xd9452f, 0x4f7a32, 0xe9b43c, 0x5d8a3a, 0xd9452f][i],
          [x - 0.24 + i * 0.12, 0.51, f + 0.19],
          0.085
        );
    }
    pitched(s, [0, wall + 1.27, 0], w + 0.5, d / 2 + 0.34, 1.52, CLAY, {
      rows: 7,
      n: 10,
      seed: 4,
      thick: 0.07,
      trim: 0x6a4526,
    });
    // The chimney.
    s.within([-1.05, wall + 0.5, -0.45], [0, 0, 0], () => {
      box(
        s,
        0.5,
        0.46,
        (wide, i) =>
          stones(wide, 1.3, { rows: 5, n: 2, seed: i + 5, proud: 0.03 }),
        pieces(0xa35a3c, 0x87452e, 0x6a5a50)
      );
      s.add(slab(0.64, 0.1, 0.6), GREY_STONE, [0, 1.32, 0]);
      s.add(drum(0.13, 0.1, 0.26, 7), 0xa8512f, [0, 1.48, 0]);
      s.add(drum(0.07, 0.07, 0.02, 6), 0x1c1512, [0, 1.62, 0]);
    });
  });
  return finish(s);
}

/** Wavy iron, w by long, lying flat: ridges run down z. */
const iron = (w: number, long: number, n = 14) =>
  sheet(
    (u, v) => [
      (u - 0.5) * w,
      0.035 * Math.cos(u * n * PI),
      v * long * (0.97 + 0.03 * Math.sin(Math.floor(u * 4) * 9)),
    ],
    n,
    3,
    { thick: 0, angle: 1.4 }
  );

export function shed(): BufferGeometry {
  const s = new Sculpt();
  const [w, d] = [2.05, 1.7];
  const grey = pieces(0x7f7465, 0x9b8f7b, 0x6b7a72);
  const [front, back] = [1.95, 1.45];
  s.add(slab(w + 0.1, 0.4, d + 0.1), GREY_STONE, [0, -0.08, 0]);
  s.add(boards(w, front, { n: 10, seed: 2, vary: 0.45 }), grey, [
    0,
    0.05,
    d / 2,
  ]);
  s.add(
    boards(w, back, { n: 9, seed: 3, vary: 0.45 }),
    grey,
    [0, 0.05, -d / 2],
    1,
    [0, PI, 0]
  );
  for (const x of [-1, 1])
    s.add(
      bend(boards(d, 1, { n: 7, seed: 5 + x, vary: 0.45 }), (v) => {
        const z = -x * v.x;
        v.y *= back + ((front - back) * (z + d / 2)) / d;
      }),
      grey,
      [(x * w) / 2, 0.05, 0],
      1,
      [0, (x * PI) / 2, 0]
    );
  corners(s, w, d, back, 0.12, OLD_TIMBER, 0.05);
  const tip = Math.atan2(front - back, d);
  s.within([0, back + 0.02, -d / 2 - 0.2], [-tip, 0, 0], () => {
    s.add(iron(w + 0.4, d + 0.55), rusty(0x8fa0a3, 0.75, 0.9), [0, 0.1, 0]);
    s.add(slab(w + 0.36, 0.06, d + 0.5), OLD_TIMBER, [0, 0.02, d / 2 + 0.26]);
  });
  // The door, hung a little crooked, and what leans beside it.
  s.within([-0.4, 0.1, d / 2 + 0.09], [0, 0, -0.03], () => {
    s.add(boards(0.8, 1.5, { n: 5, seed: 8 }), 0x4f7f86);
    for (const y of [0.3, 1.2])
      s.add(slab(0.74, 0.12, 0.05), 0x3f6a72, [0, y, 0.07]);
    bar(s, [-0.3, 0.36, 0.07], [0.3, 1.14, 0.07], 0.1, 0.05, 0x3f6a72);
    s.add(slab(0.05, 0.16, 0.08), 0x2c2a28, [0.3, 0.76, 0.1]);
  });
  pane(s, [0.68, 1.15, d / 2 + 0.06], 0.42, 0.4, 0xc9bfa6);
  // A spade and a rake.
  bar(
    s,
    [0.55, 0.05, d / 2 + 0.42],
    [0.42, 1.5, d / 2 + 0.12],
    0.06,
    0.06,
    TIMBER
  );
  s.add(
    slab(0.24, 0.34, 0.04),
    0x5d666c,
    [0.555, 0.2, d / 2 + 0.41],
    1,
    [-0.2, 0, 0.09]
  );
  bar(
    s,
    [0.95, 0.05, d / 2 + 0.38],
    [1.0, 1.6, d / 2 + 0.12],
    0.05,
    0.05,
    TIMBER
  );
  s.add(slab(0.4, 0.06, 0.06), 0x6a3a26, [1.0, 1.6, d / 2 + 0.12]);
  for (let i = 0; i < 5; i += 1)
    s.add(slab(0.03, 0.14, 0.03), 0x6a3a26, [
      0.84 + i * 0.08,
      1.52,
      d / 2 + 0.16,
    ]);
  // A pile of logs down the side.
  for (let i = 0; i < 9; i += 1) {
    const row = i < 4 ? 0 : i < 7 ? 1 : 2;
    const k = i - [0, 4, 7][row];
    s.add(
      drum(0.13, 0.13, 0.5, 7),
      (c, x, y, z) => {
        c.set(Math.abs(y) > 0.24 ? 0xd2a468 : 0x5f452e);
        if (Math.abs(y) > 0.24 && Math.hypot(x, z) > 0.11) c.set(0x5f452e);
      },
      [w / 2 + 0.32, 0.13 + row * 0.23, -0.5 + k * 0.27 + row * 0.13],
      1,
      [0, 0, PI / 2]
    );
  }
  return finish(s);
}

export function barn(): BufferGeometry {
  const s = new Sculpt();
  const red = pieces(0xa8321f, 0x8c2818, 0x9a5038);
  const white = 0xeee2c8;
  const [w, d, wall] = [4.0, 5.2, 2.3];
  // Half the outline of its end, from the wall top to the ridge.
  const knee: [number, number] = [1.35, 1.25];
  const top = 1.95;
  box(
    s,
    w + 0.1,
    d + 0.1,
    (wide, i) =>
      stones(wide, 0.7, { rows: 2, n: Math.round(wide * 1.2), seed: i }),
    GREY_STONE,
    -0.35
  );
  for (const x of [-1, 1])
    s.add(
      boards(d, wall - 0.3, { n: 17, seed: 4 + x }),
      red,
      [(x * w) / 2, 0.3, 0],
      1,
      [0, (x * PI) / 2, 0]
    );
  for (const z of [-1, 1])
    s.within([0, 0.3, 0], [0, z > 0 ? 0 : PI, 0], () => {
      const f = d / 2;
      s.add(boards(w, wall - 0.3, { n: 14, seed: 7 + z }), red, [0, 0, f]);
      s.add(
        bend(boards(w, 1, { n: 14, seed: 9 + z, foot: 1 }), (v) => {
          const x = Math.abs(v.x);
          const over =
            x > knee[0]
              ? (knee[1] * (w / 2 - x)) / (w / 2 - knee[0])
              : knee[1] + ((top - knee[1]) * (knee[0] - x)) / knee[0];
          v.y *= over;
        }),
        red,
        [0, wall - 0.3, f]
      );
      // The great door: two leaves, each with its cross.
      const isFront = z > 0;
      const [dw, dh] = isFront ? [0.86, 1.72] : [0.55, 1.5];
      for (const x of [-1, 1])
        s.within([(x * dw) / 2 + x * 0.02, 0, f + 0.08], [0, 0, 0], () => {
          s.add(boards(dw, dh, { n: 5, seed: 12, proud: 0.03 }), 0x7a2214);
          for (const y of [0.07, dh - 0.07])
            s.add(slab(dw, 0.12, 0.07), white, [0, y, 0.05]);
          for (const k of [-1, 1]) {
            s.add(slab(0.11, dh, 0.07), white, [
              k * (dw / 2 - 0.05),
              dh / 2,
              0.05,
            ]);
            bar(
              s,
              [-k * (dw / 2 - 0.08), 0.12, 0.05],
              [k * (dw / 2 - 0.08), dh - 0.12, 0.05],
              0.1,
              0.05,
              white
            );
          }
        });
      s.add(slab(dw * 2 + 0.3, 0.14, 0.14), white, [0, dh + 0.1, f + 0.09]);
      if (!isFront) return;
      // The loft: open, with hay in it and a beam to haul it up.
      s.add(slab(1.0, 0.95, 0.1), white, [0, 2.75, f + 0.05]);
      s.add(slab(0.78, 0.75, 0.04), 0x1d130e, [0, 2.75, f + 0.1]);
      s.add(slab(0.72, 0.4, 0.14), THATCH, [0, 2.57, f + 0.12]);
      bar(s, [0, 3.5, f - 0.1], [0, 3.5, f + 0.75], 0.14, 0.12, DARK_TIMBER);
      bar(s, [0, 3.42, f + 0.62], [0, 2.95, f + 0.62], 0.03, 0.03, 0xb79c6a);
      for (const x of [-1.42, 1.42])
        pane(s, [x, 1.2, f + 0.05], 0.36, 0.5, white);
    });
  corners(s, w, d, wall, 0.16, white);
  // The bent roof: a steep side and a flat one, twice.
  const slate = pieces(0x5b5f63, 0x474b52, 0x77705c);
  const Y = wall;
  const eave = 0.28;
  for (const x of [-1, 1])
    s.within([0, 0, 0], [0, (x * PI) / 2, 0], () => {
      const low = Math.hypot(w / 2 - knee[0], knee[1]);
      const upper = Math.hypot(knee[0], top - knee[1]);
      s.within(
        [0, Y + top + 0.06, 0],
        [Math.atan2(top - knee[1], knee[0]), 0, 0],
        () => {
          s.add(
            tiles(d + 0.5, upper + 0.06, { rows: 4, n: 12, seed: 3 + x }),
            slate
          );
          s.add(slab(d + 0.46, 0.07, upper), 0x6e4a30, [0, -0.05, upper / 2]);
          for (const k of [-1, 1])
            s.add(slab(0.08, 0.2, upper), white, [
              k * (d / 2 + 0.26),
              -0.05,
              upper / 2,
            ]);
        }
      );
      s.within(
        [0, Y + knee[1] + 0.06, knee[0]],
        [Math.atan2(knee[1], w / 2 - knee[0]), 0, 0],
        () => {
          const long = low + eave;
          s.add(tiles(d + 0.5, long, { rows: 4, n: 12, seed: 6 + x }), slate);
          s.add(slab(d + 0.46, 0.07, long), 0x6e4a30, [0, -0.05, long / 2]);
          for (const k of [-1, 1])
            s.add(slab(0.08, 0.2, long), white, [
              k * (d / 2 + 0.26),
              -0.05,
              long / 2,
            ]);
        }
      );
    });
  s.add(slab(0.24, 0.1, d + 0.5), slate, [0, Y + top + 0.1, 0]);
  // A little tower for air, with a weather vane.
  s.within([0, Y + top, 0], [0, 0, 0], () => {
    box(s, 0.6, 0.6, (wide) => boards(wide, 0.5, { n: 3, foot: 1 }), 0xe4d8bc);
    s.add(
      cone(0.42, 0.5, { rows: 3, n: 8, isSquare: true }),
      slate,
      [0, 0.5, 0]
    );
    bar(s, [0, 0.9, 0], [0, 1.4, 0], 0.04, 0.04, 0x2f2a28);
    bar(s, [-0.22, 1.25, 0.1], [0.24, 1.25, -0.1], 0.05, 0.03, 0xc08a34);
    s.add(slab(0.14, 0.18, 0.03), 0xc08a34, [-0.2, 1.27, 0.09], 1, [0, 0.4, 0]);
  });
  return finish(s, { cell: 0.36 });
}

export function windmill(): BufferGeometry {
  const s = new Sculpt();
  const h = 4.6;
  s.add(
    stones(8, h, {
      rows: 11,
      n: 13,
      isLoop: true,
      seed: 3,
      proud: 0.05,
      bend: round(1.42, 0.92, h),
    }),
    pieces(0xd9c8a2, 0xc2ad83, 0x9c8a6a),
    [0, -0.3, 0]
  );
  // The door and windows sit in frames that stand out of the round wall.
  s.add(slab(0.86, 1.5, 0.3), DARK_TIMBER, [0, 0.7, 1.3], 1, [-0.1, 0, 0]);
  s.add(
    boards(0.62, 1.3, { n: 4 }),
    0x3f6f78,
    [0, 0.05, 1.48],
    1,
    [-0.1, 0, 0]
  );
  pane(s, [0, 2.4, 1.18], 0.42, 0.5, 0x5a3b22);
  for (const a of [PI / 2, -PI / 2, PI])
    s.within([0, 0, 0], [0, a, 0], () =>
      pane(s, [0, 2.9, 1.14], 0.36, 0.44, 0x5a3b22)
    );
  // A walkway round it.
  s.add(
    lathe(
      [
        [1.1, 1.72],
        [1.62, 1.72],
        [1.62, 1.82],
        [1.1, 1.82],
      ],
      14,
      0.4
    ),
    TIMBER
  );
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * PI * 2;
    s.add(slab(0.05, 0.42, 0.05), DARK_TIMBER, [
      Math.sin(a) * 1.55,
      2.02,
      Math.cos(a) * 1.55,
    ]);
  }
  s.add(hoop(1.55, 0.035, 14, 4), DARK_TIMBER, [0, 2.23, 0], 1, [PI / 2, 0, 0]);
  s.add(cone(1.14, 1.05, { rows: 5, n: 12, seed: 5 }), SLATE, [0, h - 0.32, 0]);
  s.add(ball(6, 5), 0xc08a34, [0, h + 0.8, 0], 0.11);
  bar(s, [0, h - 0.05, 0], [0, h - 0.05, 1.5], 0.26, 0.26, DARK_TIMBER);
  const g = finish(s, { cell: 0.32 });
  // As high as its sails reach, though they are drawn apart.
  g.boundingBox!.max.y = SAIL_TOP;
  return g;
}
export const SAIL_TOP = 7.26;
/** Where the sails turn, on the mill as it was built. */
export const HUB: At = [0, 4.55, 1.42];

/** The four sails, about the middle of their hub. */
export const SAILS = (): BufferGeometry => {
  const s = new Sculpt();
  // The shading takes y = 0 for the ground, so they are built well above it.
  s.within([0, 6, 0], [0, 0, 0.32], () => {
    s.add(drum(0.24, 0.2, 0.22, 8), DARK_TIMBER, [0, 0, 0.02], 1, [
      PI / 2,
      0,
      0,
    ]);
    for (let i = 0; i < 4; i += 1)
      s.within([0, 0, 0], [0, 0, (i * PI) / 2], () => {
        bar(s, [0, 0, 0], [0, 2.75, 0], 0.12, 0.09, DARK_TIMBER);
        const canvas = worn(0xf0e3c2, 0xb08d5c, 0.4, 2.6, 0.5);
        s.within([0.06, 0, 0.02], [0, 0.22, 0], () => {
          s.add(slab(0.62, 2.0, 0.025), canvas, [0.33, 1.62, 0]);
          for (let k = 0; k < 6; k += 1)
            s.add(slab(0.72, 0.045, 0.06), TIMBER, [
              0.33,
              0.62 + k * 0.4,
              0.02,
            ]);
          for (const x of [0.33, 0.68])
            s.add(slab(0.045, 2.04, 0.06), TIMBER, [x, 1.62, 0.02]);
        });
      });
  });
  return finish(s, { cell: 0.32, drop: 6 });
};

/** Its legs go on so far into the ground, which may be dug away. */
const DOWN = 3.6;
export function bridge(): BufferGeometry {
  const s = new Sculpt();
  const long = 7.2;
  const wide = 1.9;
  const top = (x: number) =>
    0.55 + 0.85 * (1 - (2 * x) / long) * (1 + (2 * x) / long);
  const n = 24;
  const roll = dice(4);
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * long;
    const tip = Math.atan2(top(x + 0.1) - top(x - 0.1), 0.2);
    s.add(
      slab(long / n - 0.03, 0.11, wide + (roll() - 0.5) * 0.16),
      pieces(0x9c7647, 0x7f5c37, 0xa89a80),
      [x, top(x) + (roll() - 0.5) * 0.03, 0],
      1,
      [0, (roll() - 0.5) * 0.03, tip]
    );
  }
  const steps = Array.from({ length: 9 }, (_, i) => (i / 8 - 0.5) * long);
  for (const z of [-1, 1]) {
    const side = (z * wide) / 2;
    for (let i = 0; i < 8; i += 1) {
      const [a, b] = [steps[i], steps[i + 1]];
      // The long beam under it, the rail over it.
      bar(
        s,
        [a, top(a) - 0.17, side * 0.82],
        [b, top(b) - 0.17, side * 0.82],
        0.26,
        0.2,
        DARK_TIMBER
      );
      bar(
        s,
        [a, top(a) + 0.78, side],
        [b, top(b) + 0.78, side],
        0.11,
        0.13,
        TIMBER
      );
      bar(
        s,
        [a, top(a) + 0.42, side],
        [b, top(b) + 0.42, side],
        0.07,
        0.06,
        TIMBER
      );
    }
    for (const x of steps) {
      s.add(slab(0.14, 1.1, 0.14), DARK_TIMBER, [x, top(x) + 0.35, side]);
      s.add(slab(0.19, 0.06, 0.19), TIMBER, [x, top(x) + 0.92, side]);
    }
    // Legs, braced.
    for (const x of [-1.8, 1.8]) {
      bar(
        s,
        [x, -DOWN, side],
        [x, top(x) - 0.2, side * 0.8],
        0.24,
        0.24,
        DARK_TIMBER
      );
      bar(
        s,
        [x, 0.1, side * 0.9],
        [x + (x > 0 ? -0.9 : 0.9), top(0.9) - 0.3, side * 0.8],
        0.14,
        0.12,
        DARK_TIMBER
      );
    }
  }
  for (const x of [-1.8, 1.8])
    s.add(slab(0.16, 0.18, wide), DARK_TIMBER, [x, 0.35, 0]);
  // Stone at both ends.
  for (const x of [-1, 1])
    s.within([x * (long / 2 - 0.12), 0, 0], [0, (x * PI) / 2, 0], () => {
      s.add(slab(wide + 0.3, 1.0, 0.5), GREY_STONE, [0, 0.02, 0.05]);
      s.add(slab(wide + 0.1, DOWN - 0.3, 0.42), GREY_STONE, [
        0,
        -(DOWN + 0.3) / 2,
        0.05,
      ]);
      for (const z of [-1, 1])
        s.within([(z * (wide + 0.25)) / 2, -0.4, 0], [0, 0, 0], () => {
          box(
            s,
            0.5,
            0.5,
            (w, i) =>
              stones(w, 1.6, { rows: 4, n: 1, seed: i + z * 3, proud: 0.05 }),
            GREY_STONE
          );
          s.add(slab(0.66, 0.12, 0.66), GREY_STONE, [0, 1.66, 0]);
        });
    });
  return finish(s);
}

export function fence(): BufferGeometry {
  const s = new Sculpt();
  const roll = dice(9);
  for (let i = 0; i < 4; i += 1) {
    const x = -1.5 + i;
    s.add(beam(1.45, 0.17, 0.17), OLD_TIMBER, [x, 0.42, 0], 1, [
      0,
      0,
      PI / 2 + (roll() - 0.5) * 0.12,
    ]);
    if (i === 3) continue;
    for (const y of [0.4, 0.68, 0.95]) {
      const [a, b] = [(roll() - 0.5) * 0.08, (roll() - 0.5) * 0.08];
      bar(
        s,
        [x - 0.12, y + a, 0.11],
        [x + 1.1, y + b, 0.11],
        0.13,
        0.07,
        OLD_TIMBER
      );
    }
  }
  return finish(s, { cell: 0.2 });
}

export function outhouse(): BufferGeometry {
  const s = new Sculpt();
  const wood = pieces(0x9a7248, 0x7f5c3a, 0xa09078);
  const [w, d] = [1.15, 1.1];
  s.add(slab(w + 0.16, 0.36, d + 0.16), GREY_STONE, [0, 0, 0]);
  for (let i = 0; i < 4; i += 1) {
    const [wide, out] = i % 2 ? [d, w / 2] : [w, d / 2];
    s.within([0, 0.16, 0], [0, (i * PI) / 2, 0], () =>
      s.add(
        boards(wide, 1.65, { n: 6, seed: i + 3, gable: i % 2 ? 0 : 0.42 }),
        wood,
        [0, 0, out]
      )
    );
  }
  // The door, with its moon.
  s.within([0, 0.2, d / 2 + 0.09], [0, 0, 0.02], () => {
    s.add(boards(0.78, 1.52, { n: 5, seed: 20, proud: 0.03 }), 0xb07a45);
    for (const y of [0.25, 1.28])
      s.add(slab(0.74, 0.11, 0.05), DARK_TIMBER, [0, y, 0.06]);
    s.add(
      sheet(
        (u, v) => {
          const a = -1.35 + 2.7 * u;
          const [ox, oy] = [Math.cos(a) * 0.17, Math.sin(a) * 0.17];
          const ix = Math.cos(a) * 0.17 * 0.35 + 0.0;
          return [ix + (ox - ix) * v, oy, 0];
        },
        8,
        1,
        { thick: 0.02 }
      ),
      0x1a120c,
      [-0.03, 1.0, 0.075],
      [1, 1, -1]
    );
    s.add(slab(0.06, 0.16, 0.08), 0x2c2622, [0.3, 0.72, 0.06]);
  });
  // The ridge runs front to back.
  s.within([0, 2.3, 0], [0, PI / 2, 0], () =>
    pitched(
      s,
      [0, 0, 0],
      d + 0.42,
      w / 2 + 0.22,
      0.6,
      pieces(0x7d5a3a, 0x64452c, 0x6a7a4a),
      {
        rows: 5,
        n: 6,
        seed: 6,
      }
    )
  );
  return finish(s, { cell: 0.2 });
}

export function tent(): BufferGeometry {
  const s = new Sculpt();
  const [w, d, h] = [1.25, 1.4, 1.75];
  const canvas = worn(0xd9a441, 0x8a5f30, 0.05, 0.9, 0.55);
  // Two sagging sides.
  for (const x of [-1, 1])
    s.add(
      sheet(
        (u, v) => {
          const sag = 0.12 * Math.sin(v * PI) * (0.6 + 0.4 * Math.sin(u * PI));
          const ridge = h - 0.12 * Math.sin(u * PI);
          return [
            x * (w * v - sag * 0.9),
            ridge * (1 - v) - sag * 0.5 + 0.02,
            (u - 0.5) * 2 * d * (1 + 0.04 * v) * -x,
          ];
        },
        10,
        8,
        { thick: 0.03, angle: 1.2 }
      ),
      canvas
    );
  // The back is shut, the front has two flaps tied open.
  const end = (z: number, x0: number, x1: number, lean: number) =>
    s.add(
      sheet(
        (u, v) => {
          const x = (x0 + (x1 - x0) * u) * (1 - v);
          return [x * w, h * v * 0.97, z + lean * (1 - v) * Math.sin(u * PI)];
        },
        6,
        5,
        { thick: 0.025, angle: 1 }
      ),
      worn(0xc48b34, 0x7a5228, 0.05, 0.9, 0.5)
    );
  end(d * 0.96, -1, -0.45, 0.16);
  end(d * 0.96, 0.45, 1, 0.16);
  s.within([0, 0, 0], [0, PI, 0], () => end(d * 0.96, -1, 1, 0.05));
  s.add(slab(w * 1.9, 0.05, d * 1.9), 0x6d4a34, [0, 0.03, 0]);
  s.add(slab(0.62, 0.16, 1.7), 0x3d5f8a, [-0.35, 0.13, -0.1]);
  s.add(ball(8, 6), 0xe8dcc0, [-0.35, 0.25, 0.62], [0.26, 0.12, 0.17]);
  for (const z of [-1, 1]) {
    bar(
      s,
      [0, 0, z * d * 0.99],
      [0, h + 0.18, z * d * 0.99],
      0.08,
      0.08,
      TIMBER
    );
    bar(s, [0, h, z * d], [0, 0.02, z * (d + 0.75)], 0.03, 0.03, 0xe6d8b4);
    bar(
      s,
      [0, -0.05, z * (d + 0.75)],
      [0, 0.18, z * (d + 0.82)],
      0.07,
      0.07,
      DARK_TIMBER
    );
    for (const x of [-1, 1]) {
      bar(
        s,
        [x * w * 0.8, h * 0.2, z * d * 0.7],
        [x * (w + 0.36), 0.02, z * d * 0.8],
        0.028,
        0.028,
        0xe6d8b4
      );
      bar(
        s,
        [x * (w + 0.34), -0.05, z * d * 0.8],
        [x * (w + 0.42), 0.16, z * d * 0.8],
        0.06,
        0.06,
        DARK_TIMBER
      );
    }
  }
  return finish(s, { cell: 0.2 });
}

export function beachhut(): BufferGeometry {
  const s = new Sculpt();
  const [w, d, wall] = [1.75, 1.9, 1.75];
  // Stripes: every other board white.
  const [blue, white] = [new Color(0x2f86a3), new Color(0xf5ecd6)];
  const stripes: Tint = (c, x) =>
    c.copy(Math.abs(Math.round((x - 3 * 5) * (8 / 9.7)) % 2) ? blue : white);
  for (const x of [-1, 1])
    for (const z of [-1, 0, 1])
      s.add(slab(0.18, 0.75, 0.18), OLD_TIMBER, [
        (x * (w - 0.2)) / 2,
        0.02,
        (z * (d - 0.2)) / 2,
      ]);
  s.add(slab(w + 0.14, 0.12, d + 0.1), TIMBER, [0, 0.4, 0]);
  s.add(slab(w + 0.14, 0.1, 0.6), TIMBER, [0, 0.4, d / 2 + 0.34]);
  for (let i = 0; i < 2; i += 1)
    s.add(slab(0.8, 0.08, 0.26), TIMBER, [
      0,
      0.28 - i * 0.17,
      d / 2 + 0.76 + i * 0.22,
    ]);
  for (let i = 0; i < 4; i += 1) {
    const [wide, out] = i % 2 ? [d, w / 2] : [w, d / 2];
    s.within([0, 0.46, 0], [0, (i * PI) / 2, 0], () =>
      s.add(
        boards(wide, wall - (i % 2 ? 0 : 0), {
          n: 8,
          seed: 5,
          vary: 0.1,
          foot: 0.82,
          gable: i % 2 ? 0 : 0.62,
        }),
        stripes,
        [0, 0, out]
      )
    );
  }
  corners(s, w, d, wall, 0.12, 0xf5ecd6, 0.46);
  s.within([0, 0.46, d / 2 + 0.07], [0, 0, 0], () => {
    s.add(slab(0.84, 1.5, 0.06), 0xf5ecd6, [0, 0.75, 0]);
    s.add(boards(0.68, 1.38, { n: 4, proud: 0.025 }), 0xe0603a, [0, 0, 0.05]);
    s.add(ball(5, 4), 0xe8c25a, [0.24, 0.66, 0.12], 0.05);
    // A ring for the sea over the door.
    const [red, pale] = [new Color(0xcc3b28), new Color(0xf5ecd6)];
    s.add(
      hoop(0.17, 0.06, 16, 5),
      (c, x, y) =>
        c.copy(Math.floor((Math.atan2(y, x) / PI) * 4 + 8) % 2 ? red : pale),
      [0, 1.86, 0.02]
    );
  });
  s.within([0, 2.96, 0], [0, PI / 2, 0], () =>
    pitched(
      s,
      [0, 0, 0],
      d + 0.6,
      w / 2 + 0.26,
      0.92,
      pieces(0xe0603a, 0xc94f2e, 0xd98a5a),
      {
        rows: 6,
        n: 8,
        seed: 3,
        vary: 0.25,
        trim: 0xf5ecd6,
      }
    )
  );
  // Bunting between two posts of the porch.
  const flags = [0xe8b83c, 0xcc3b28, 0x2f86a3, 0xf5ecd6, 0xe8b83c, 0xcc3b28];
  flags.forEach((hex, i) => {
    const u = (i + 0.5) / flags.length;
    s.add(
      drum(0.0, 0.085, 0.18, 3),
      hex,
      [(u - 0.5) * w, 2.12 - 0.2 * Math.sin(u * PI), d / 2 + 0.16],
      [1, 1, 0.3]
    );
  });
  return finish(s, { cell: 0.24 });
}

const DAMP_SAND: Tint = (c, x, y, z) => {
  c.set(0xe2bd7c).lerp(
    new Color(0xb98a50),
    0.75 * (1 - smooth(0.0, 0.7, y + 0.4 * (noise(x * 3, y * 6, z * 3) - 0.5)))
  );
};

interface Castle {
  readonly wall: Tint | number;
  /** The teeth on top, the slits for windows, and the roof. */
  readonly teeth: number;
  readonly slit: number;
  readonly roof: number;
  /** Shells pressed into the walls. */
  readonly hasShells: boolean;
}
export const sandcastle = (): BufferGeometry =>
  castleOf({
    wall: DAMP_SAND,
    teeth: 0xe8c587,
    slit: 0x6b4a2a,
    roof: 0xdcb676,
    hasShells: true,
  });
/** The real one, in the town. */
export const castle = (): BufferGeometry =>
  castleOf({
    wall: 0x9a9c98,
    teeth: 0xb9bab2,
    slit: 0x2e2c2b,
    roof: 0x54708a,
    hasShells: false,
  });
function castleOf({
  wall,
  teeth,
  slit,
  roof,
  hasShells,
}: Castle): BufferGeometry {
  const s = new Sculpt();
  /** A bucket turned out: ribs, and teeth round the top. */
  const tower = (x: number, z: number, r: number, h: number, seed: number) => {
    s.within([x, 0, z], [0, seed, 0], () => {
      s.add(
        bend(drum(r * 1.2, r, h, 20, 3), (v) => {
          const a = Math.atan2(v.z, v.x);
          const k =
            1 +
            0.035 * Math.cos(a * 10) -
            0.05 * noise(v.x * 5, v.y * 5 + seed, v.z * 5);
          v.x *= k;
          v.z *= k;
        }),
        wall,
        [0, h / 2, 0]
      );
      s.add(drum(r * 1.12, r * 1.12, 0.1, 14), wall, [0, h, 0]);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * PI * 2;
        s.add(
          slab(r * 0.42, r * 0.36, r * 0.26),
          teeth,
          [Math.sin(a) * r * 0.96, h + 0.05 + r * 0.17, Math.cos(a) * r * 0.96],
          1,
          [0, a, 0]
        );
      }
      // Slits for windows.
      for (let i = 0; i < 3; i += 1)
        s.add(
          slab(0.1, 0.24, 0.06),
          slit,
          [
            Math.sin(i * 2.1) * r * 1.04,
            h * 0.68,
            Math.cos(i * 2.1) * r * 1.04,
          ],
          1,
          [0, i * 2.1, 0]
        );
    });
  };
  s.add(
    bend(drum(2.0, 1.75, 0.35, 24), (v) => {
      const k = 1 + 0.12 * (noise(v.x * 1.4 + 4, 0, v.z * 1.4) - 0.5);
      v.x *= k;
      v.z *= k;
    }),
    wall,
    [0, 0.12, 0]
  );
  const r = 1.12;
  for (let i = 0; i < 4; i += 1) {
    const a = PI / 4 + (i * PI) / 2;
    tower(
      Math.sin(a) * r * 1.35,
      Math.cos(a) * r * 1.35,
      0.36,
      1.25 + 0.12 * (i % 2),
      i
    );
    s.within([0, 0.25, 0], [0, (i * PI) / 2, 0], () => {
      s.add(slab(1.75, 0.75, 0.3), wall, [0, 0.35, r - 0.05]);
      for (let k = 0; k < 5; k += 1)
        s.add(slab(0.19, 0.17, 0.3), teeth, [(k - 2) * 0.34, 0.8, r - 0.05]);
      if (i === 0) {
        s.add(drum(0.26, 0.26, 0.1, 12), 0x5f4126, [0, 0.36, r + 0.08], 1, [
          PI / 2,
          0,
          0,
        ]);
        s.add(slab(0.52, 0.42, 0.1), 0x5f4126, [0, 0.16, r + 0.08]);
        // Driftwood for a bridge.
        s.add(
          slab(0.5, 0.06, 0.66),
          OLD_TIMBER,
          [0, 0.1, r + 0.46],
          1,
          [0.1, 0, 0]
        );
      } else if (hasShells)
        for (const x of [-0.45, 0.05, 0.5])
          s.add(
            ball(6, 4),
            [0xf2e2d0, 0xe79a86, 0xb9c6cf][(i + Math.round(x * 2) + 3) % 3],
            [x, 0.35, r + 0.11],
            [0.1, 0.09, 0.05]
          );
    });
  }
  tower(0, 0, 0.55, 1.95, 5);
  s.add(
    cone(0.46, 0.55, { rows: 3, n: 10, vary: 0.12, thick: 0.03 }),
    roof,
    [0, 2.0, 0]
  );
  bar(s, [0, 2.4, 0], [0.03, 3.05, 0], 0.035, 0.035, 0x8a6a42);
  s.add(
    sheet(
      (u, v) => [
        0.55 * u,
        (v - 0.5) * 0.34 * (1 - u * 0.9),
        0.05 * Math.sin(u * 7),
      ],
      6,
      2,
      { thick: 0.015 }
    ),
    0xcc3b28,
    [0.03, 2.86, 0]
  );
  return finish(s, { cell: 0.22, grain: 0.35 });
}

export function lighthouse(): BufferGeometry {
  const s = new Sculpt();
  const h = 6.4;
  s.add(
    stones(12, 1.5, {
      rows: 4,
      n: 13,
      isLoop: true,
      proud: 0.08,
      bend: round(2.0, 1.7, 1.5),
    }),
    GREY_STONE,
    [0, -0.5, 0]
  );
  s.add(drum(1.78, 1.78, 0.12, 18), GREY_STONE, [0, 1.02, 0]);
  // Red and white bands, each its own ring so the edges are clean.
  const r = (u: number) => 1.32 - 0.5 * u ** 0.8;
  const bands = 6;
  for (let i = 0; i < bands; i += 1) {
    const [a, b] = [i / bands, (i + 1) / bands];
    const hex = i % 2 ? 0xf3e9d2 : 0xc23a26;
    s.add(
      drum(r(a), r(b), h / bands, 20, 2, true),
      worn(hex, i % 2 ? 0xa58a62 : 0x6a2418, -0.55, 0.3, 0.42),
      [0, 1.05 + ((a + b) / 2) * h, 0]
    );
  }
  s.add(slab(0.8, 1.35, 0.3), 0xe7dcc2, [0, 1.7, 1.26]);
  s.add(boards(0.58, 1.18, { n: 4 }), 0x2d5b66, [0, 1.06, 1.42]);
  s.add(slab(0.9, 0.5, 0.7), GREY_STONE, [0, 0.8, 1.75]);
  s.add(slab(1.0, 0.4, 0.4), GREY_STONE, [0, 0.45, 2.1]);
  [
    [0, 3.7],
    [2.2, 3.0],
    [4.0, 4.3],
    [0.4, 5.9],
    [3.1, 6.2],
  ].forEach(([a, y]) =>
    s.within([0, y, 0], [0, a, 0], () =>
      pane(s, [0, 0, r((y - 1) / h) + 0.0], 0.28, 0.46, 0xe7dcc2)
    )
  );
  // The gallery and its rail.
  const top = 1.05 + h;
  s.add(
    lathe(
      [
        [0.78, -0.3],
        [1.24, 0],
        [1.24, 0.12],
        [0.5, 0.12],
      ],
      16,
      0.4
    ),
    0x3a3f44,
    [0, top, 0]
  );
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * PI * 2;
    s.add(slab(0.045, 0.5, 0.045), 0x2e3236, [
      Math.sin(a) * 1.17,
      top + 0.36,
      Math.cos(a) * 1.17,
    ]);
  }
  for (const y of [0.36, 0.6])
    s.add(hoop(1.17, 0.028, 16, 4), 0x2e3236, [0, top + y, 0], 1, [
      PI / 2,
      0,
      0,
    ]);
  // The lamp room.
  s.add(drum(0.66, 0.66, 0.3, 10), 0xc23a26, [0, top + 0.27, 0]);
  s.add(
    drum(0.56, 0.56, 0.75, 10),
    (c, _x, y) => {
      c.set(0xffd98a).lerp(
        new Color(0x7c96a0),
        smooth(0, 0.38, Math.abs(y)) * 0.6
      );
    },
    [0, top + 0.8, 0]
  );
  for (let i = 0; i < 10; i += 1) {
    const a = ((i + 0.5) / 10) * PI * 2;
    s.add(slab(0.06, 0.78, 0.06), 0x2e3236, [
      Math.sin(a) * 0.59,
      top + 0.8,
      Math.cos(a) * 0.59,
    ]);
  }
  s.add(cone(0.78, 0.6, { rows: 3, n: 10, vary: 0.15 }), 0xa82e1e, [
    0,
    top + 1.17,
    0,
  ]);
  s.add(ball(8, 6), 0xc99a3e, [0, top + 1.82, 0], 0.13);
  bar(s, [0, top + 1.85, 0], [0, top + 2.35, 0], 0.035, 0.035, 0x2e3236);
  return finish(s, { cell: 0.34 });
}

export function jetty(): BufferGeometry {
  const s = new Sculpt();
  const [long, wide, deck] = [6.2, 1.7, 0.95];
  const roll = dice(12);
  const n = 21;
  for (let i = 0; i < n; i += 1)
    s.add(
      slab(long / n - 0.04, 0.09, wide + (roll() - 0.5) * 0.24),
      pieces(0xa08a6a, 0x826c50, 0xb5ab96),
      [
        ((i + 0.5) / n - 0.5) * long,
        deck + (roll() - 0.5) * 0.04,
        (roll() - 0.5) * 0.08,
      ],
      1,
      [(roll() - 0.5) * 0.03, (roll() - 0.5) * 0.04, 0]
    );
  const wet: Tint = (c, x, y, z) => {
    OLD_TIMBER(c, x, y, z, 0, 0, 0);
    c.lerp(new Color(0x3f4a2c), 0.8 * (1 - smooth(-0.75, 0.2, y)));
  };
  for (const z of [-1, 1]) {
    s.add(slab(long - 0.2, 0.18, 0.14), DARK_TIMBER, [
      0,
      deck - 0.14,
      z * 0.58,
    ]);
    for (let i = 0; i < 4; i += 1) {
      const x = -2.75 + i * 1.83;
      const tall = i === 3 || (i === 1 && z > 0) ? 2.45 : 1.9;
      s.add(
        drum(0.14, 0.12, tall, 8, 3),
        wet,
        [x, tall / 2 - 0.7, z * 0.9],
        1,
        [(roll() - 0.5) * 0.06, 0, (roll() - 0.5) * 0.06]
      );
      s.add(drum(0.15, 0.13, 0.05, 8), 0xc9b48c, [x, tall - 0.7, z * 0.9]);
      if (i < 3)
        bar(
          s,
          [x, 0.05, z * 0.82],
          [x + 1.83, 0.8, z * 0.82],
          0.09,
          0.07,
          DARK_TIMBER
        );
    }
  }
  // A ladder at the end, a coil of rope and a crab pot.
  for (const z of [-0.25, 0.25])
    s.add(slab(0.07, 1.7, 0.07), TIMBER, [long / 2 + 0.06, 0.5, z]);
  for (let i = 0; i < 4; i += 1)
    s.add(slab(0.06, 0.06, 0.5), TIMBER, [long / 2 + 0.06, -0.1 + i * 0.3, 0]);
  for (let i = 0; i < 3; i += 1)
    s.add(
      hoop(0.24 - i * 0.03, 0.045, 12, 4),
      0xd2b478,
      [1.2, deck + 0.09 + i * 0.075, -0.45],
      1,
      [PI / 2, 0, i]
    );
  s.add(
    slab(0.5, 0.34, 0.4),
    0x7a5a34,
    [-1.0, deck + 0.22, 0.45],
    1,
    [0, 0.3, 0]
  );
  for (let i = 0; i < 3; i += 1)
    s.add(
      slab(0.05, 0.4, 0.46),
      0xc9a566,
      [-1.17 + i * 0.17, deck + 0.24, 0.45 - (i - 1) * 0.05],
      1,
      [0, 0.3, 0]
    );
  return finish(s, { cell: 0.24 });
}

export function watertower(): BufferGeometry {
  const s = new Sculpt();
  const [foot, top, h] = [1.35, 0.95, 3.5];
  const leg = (i: number, y: number): At => {
    const a = PI / 4 + (i * PI) / 2;
    const r = (foot + ((top - foot) * y) / h) * 1.2;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  for (let i = 0; i < 4; i += 1) {
    bar(s, leg(i, -0.4), leg(i, h), 0.2, 0.2, DARK_TIMBER);
    s.add(slab(0.5, 0.4, 0.5), GREY_STONE, [leg(i, 0)[0], -0.05, leg(i, 0)[2]]);
    for (const [y0, y1] of [
      [0.35, 1.75],
      [1.75, 3.25],
    ]) {
      bar(s, leg(i, y0), leg(i + 1, y1), 0.09, 0.07, TIMBER);
      bar(s, leg(i + 1, y0), leg(i, y1), 0.09, 0.07, TIMBER);
      bar(s, leg(i, y1), leg(i + 1, y1), 0.13, 0.11, DARK_TIMBER);
    }
  }
  s.add(drum(1.5, 1.5, 0.14, 14), TIMBER, [0, h + 0.05, 0]);
  // The tank: staves, held by hoops.
  s.add(
    bend(boards(2, 2.0, { n: 22, proud: 0.05, seed: 3, foot: 0.7 }), (v) => {
      const a = (v.x / 2) * PI * 2;
      const r = 1.28 - 0.05 * v.y + v.z;
      v.set(Math.sin(a) * r, v.y, Math.cos(a) * r);
    }),
    pieces(0xa87046, 0x8a5836, 0x7c7a66),
    [0, h + 0.1, 0]
  );
  for (const y of [0.25, 0.95, 1.65])
    s.add(
      hoop(1.35 - 0.05 * y, 0.045, 22, 4),
      0x4a3a34,
      [0, h + 0.1 + y, 0],
      1,
      [PI / 2, 0, 0]
    );
  s.add(
    cone(1.42, 0.95, { rows: 4, n: 14, seed: 8 }),
    rusty(0x7f8d8c, 0.7, 1),
    [0, h + 2.05, 0]
  );
  s.add(ball(6, 5), 0x4a3a34, [0, h + 3.02, 0], 0.1);
  // The pipe, the spout and a ladder.
  s.add(drum(0.14, 0.14, h, 7), rusty(0x6d7a7c, 0.6, 0.8), [0, h / 2, 0]);
  s.add(
    limb(
      [
        [0, h + 0.35, 1.25],
        [0, h + 0.3, 1.7],
        [0, h - 0.4, 2.0],
      ],
      0.1,
      6,
      6
    ),
    rusty(0x6d7a7c, 0.6, 0.8)
  );
  for (const x of [-0.17, 0.17])
    bar(s, [1.62, 0, x], [1.42, h + 1.9, x], 0.05, 0.05, DARK_TIMBER);
  for (let i = 0; i < 12; i += 1)
    s.add(slab(0.05, 0.05, 0.34), DARK_TIMBER, [
      1.6 - i * 0.0165,
      0.4 + i * 0.44,
      0,
    ]);
  return finish(s, { cell: 0.32 });
}

export function signpost(): BufferGeometry {
  const s = new Sculpt();
  s.add(beam(2.5, 0.17, 0.17), OLD_TIMBER, [0, 0.95, 0], 1, [
    0.02,
    0,
    PI / 2 + 0.03,
  ]);
  s.add(cone(0.16, 0.16, { rows: 1, n: 4 }), DARK_TIMBER, [-0.03, 2.18, 0], 1, [
    0,
    PI / 4,
    0,
  ]);
  /** A board with a pointed end, along +x. */
  const arrow = (
    y: number,
    yaw: number,
    tilt: number,
    hex: number,
    long: number
  ) =>
    s.within([-0.02, y, 0], [0, yaw, tilt], () => {
      s.add(
        crease(
          sheet(
            (u, v) => {
              const x = -0.28 + u * long;
              const half = 0.17 * Math.min(1, (long - 0.28 - x) / 0.2);
              return [x, (v - 0.5) * 2 * half, 0.13];
            },
            8,
            1,
            { thick: 0.07 }
          ),
          0.4
        ),
        worn(hex, 0x7a5a38, -0.3, 0.1, 0.4)
      );
      // Lines where the words would be: worn away long ago.
      for (const [x, w] of [
        [0.06, 0.3],
        [0.4, 0.22],
      ])
        s.add(slab(w, 0.05, 0.02), 0x3b2a1c, [x, 0.01, 0.135]);
    });
  arrow(1.86, 0.25, 0.04, 0xe6d3a4, 1.15);
  arrow(1.46, PI - 0.5, -0.05, 0xc96f3a, 1.0);
  arrow(1.08, -0.5, 0.03, 0x6f9a92, 0.95);
  // Stones round its foot.
  const roll = dice(3);
  for (let i = 0; i < 6; i += 1) {
    const a = i * 1.05;
    s.add(
      ball(6, 4),
      GREY_STONE,
      [Math.cos(a) * 0.22, 0.03, Math.sin(a) * 0.22],
      [0.13 + roll() * 0.06, 0.09 + roll() * 0.05, 0.12]
    );
  }
  return finish(s, { cell: 0.18 });
}
