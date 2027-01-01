import { Color, type BufferGeometry } from "three";
import {
  ball,
  bend,
  drum,
  hoop,
  lathe,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import {
  bar,
  boards,
  box,
  BRASS,
  CLAY,
  cone,
  corners,
  DARK_TIMBER,
  finish,
  GOLD,
  GREY_STONE,
  lampGlass,
  pane,
  pieces,
  pitched,
  sheet,
  slab,
  SLATE,
  stones,
  TIMBER,
  WARM_STONE,
  worn,
} from "./kit";
import { duck } from "./toys";

/** What a town that does well puts up: fronts to +z, foot at y = 0. */

const PI = Math.PI;
const CREAM = 0xf3ead2;
const RED = 0xc4402c;
const GREEN = 0x3c7a5a;
const BLUE = 0x2f7f9c;
const GOLDEN = 0xe9b43c;
const LAMP = lampGlass(0xf6d79a);
/** The moving parts are built this high: the shading takes y = 0 for ground. */
const UP = 20;

/** A foot of stone that goes down a little: the ground is never flat. */
function footing(s: Sculpt, w: number, d: number): void {
  const n = (wide: number) => Math.round(wide * 1.5);
  box(
    s,
    w,
    d,
    (wide, i) => stones(wide, 0.75, { rows: 2, n: n(wide), seed: i }),
    GREY_STONE,
    -0.3
  );
  s.add(slab(w + 0.08, 0.08, d + 0.08), GREY_STONE, [0, 0.47, 0]);
}

/** Cloth in stripes, out from a wall and down. */
function awning(
  s: Sculpt,
  [x, y, z]: At,
  w: number,
  out: number,
  paint: number,
  n = 9
): void {
  const fall = 0.42;
  const long = Math.hypot(out, fall);
  s.within([x, y, z], [Math.atan2(fall, out), 0, 0], () => {
    for (let i = 0; i < n; i += 1) {
      const hex = i % 2 ? CREAM : paint;
      const at = ((i + 0.5) / n - 0.5) * w;
      s.add(slab(w / n + 0.005, 0.05, long), hex, [at, 0, long / 2]);
      s.add(slab(w / n + 0.005, 0.24, 0.04), hex, [at, -0.1, long]);
    }
  });
}

/** Cloth sewn of strips that run from the rim to the top, each one colour. */
function gores(
  s: Sculpt,
  line: readonly (readonly [number, number])[],
  paints: readonly (number | Tint)[],
  n: number
): void {
  const last = line.length - 1;
  for (let i = 0; i < n; i += 1)
    s.add(
      sheet(
        (u, v) => {
          const a = ((i + u) / n) * PI * 2;
          const k = Math.min(last - 1, Math.floor(v * last));
          const f = v * last - k;
          const [r, y] = [0, 1].map(
            (j) => line[k][j] + (line[k + 1][j] - line[k][j]) * f
          );
          return [Math.sin(a) * r, y, Math.cos(a) * r];
        },
        2,
        last,
        { thick: 0, angle: 1.4 }
      ),
      paints[i % paints.length]
    );
}

/** A box of something round to eat. */
function crate(s: Sculpt, at: At, fruit: number, turn = 0, size = 1): void {
  s.within(at, [0.16, turn, 0], () => {
    const w = 0.56 * size;
    s.add(slab(w, 0.3, 0.44 * size), TIMBER, [0, 0.16, 0]);
    for (let i = 0; i < 6; i += 1)
      s.add(
        ball(6, 4),
        fruit,
        [((i % 3) - 1) * 0.17 * size, 0.34, (i < 3 ? -0.1 : 0.1) * size],
        0.105 * size
      );
  });
}

export function bakery(): BufferGeometry {
  const s = new Sculpt();
  const [w, d, wall] = [3.9, 3, 1.75];
  const plaster = worn(0xf0cf9c, 0x9a6b42, 0.3, 1.3, 0.55);
  footing(s, w + 0.1, d + 0.1);
  s.within([0, 0.48, 0], [0, 0, 0], () => {
    box(
      s,
      w,
      d,
      (wide, i) =>
        boards(wide, wall, {
          n: 6,
          proud: 0,
          vary: 0.06,
          foot: 0.82,
          gable: i % 2 ? 1.3 : 0,
        }),
      plaster
    );
    corners(s, w, d, wall, 0.17, DARK_TIMBER);
    for (const z of [-1, 1])
      s.add(slab(w + 0.14, 0.14, 0.1), DARK_TIMBER, [0, wall, (z * d) / 2]);
    for (const x of [-1, 1])
      pane(s, [(x * w) / 2 + x * 0.04, 1, 0], 0.7, 0.7, CREAM, {
        turn: (x * PI) / 2,
      });
    const f = d / 2;
    // The shop window, full of bread.
    pane(s, [0.72, 0.95, f + 0.05], 1.75, 0.95, CREAM);
    for (let i = 0; i < 5; i += 1)
      s.add(
        ball(8, 5),
        [0xc98436, 0xa9652a][i % 2],
        [0.06 + i * 0.33, 0.62 + 0.03 * (i % 2), f + 0.16],
        [0.17, 0.13, 0.13]
      );
    awning(s, [0.72, 1.78, f + 0.04], 2.2, 0.8, RED, 7);
    s.add(slab(0.84, 1.4, 0.12), CREAM, [-1.12, 0.68, f + 0.03]);
    s.add(boards(0.66, 1.28, { n: 4, foot: 0.85 }), 0x8a4a24, [
      -1.12,
      0,
      f + 0.1,
    ]);
    s.add(slab(1.1, 0.24, 0.6), GREY_STONE, [-1.12, -0.12, f + 0.34]);
    s.add(slab(1.4, 0.24, 0.3), GREY_STONE, [-1.12, -0.3, f + 0.72]);
    pitched(s, [0, wall + 1.34, 0], w + 0.5, f + 0.36, 1.62, CLAY, {
      rows: 7,
      n: 10,
      seed: 14,
      trim: 0x6a4526,
    });
    // The great oven's chimney, up the side.
    const brick = pieces(0xb0623f, 0x8f4a30, 0x6a5a50);
    s.within([-w / 2 - 0.3, -0.7, -0.2], [0, 0, 0], () => {
      const rows = (wide: number, i: number) =>
        stones(wide, 2.1, { rows: 7, n: 4, seed: i + 5, proud: 0.03 });
      box(s, 0.95, 1.3, rows, brick);
      s.add(slab(1.05, 0.12, 1.4), GREY_STONE, [0, 2.12, 0]);
      const upper = (wide: number, i: number) =>
        stones(wide, 2.5, { rows: 8, n: 2, seed: i + 9, proud: 0.03 });
      box(s, 0.62, 0.72, upper, brick, 2.1);
      s.add(slab(0.8, 0.13, 0.9), GREY_STONE, [0, 4.64, 0]);
      for (const z of [-0.2, 0.2])
        s.add(drum(0.12, 0.1, 0.28, 7), 0xa8512f, [0, 4.82, z]);
    });
  });
  // A loaf as long as an arm, so that nobody has to read.
  s.within([0.05, 3.0, d / 2 + 0.72], [0.1, 0, 0], () => {
    const crust: Tint = (c, _x, _y, _z, _nx, ny) => {
      c.set(0x9a5420).lerp(new Color(0xe0983c), smooth(-0.3, 0.8, ny));
    };
    s.add(ball(16, 8), crust, [0, 0.16, 0], [1.02, 0.36, 0.34]);
    for (let i = 0; i < 4; i += 1)
      s.add(
        slab(0.1, 0.05, 0.46),
        0xf3d79c,
        [(i - 1.5) * 0.4, 0.5 - 0.05 * Math.abs(i - 1.5), 0.05],
        1,
        [0.1, 0.5, 0]
      );
    for (const x of [-0.6, 0.6]) {
      bar(s, [x, 0.1, 0], [x, 0.1, -0.75], 0.07, 0.07, DARK_TIMBER);
      bar(s, [x, -0.3, -0.72], [x, 0.05, -0.12], 0.05, 0.05, DARK_TIMBER);
    }
  });
  return finish(s);
}

export function shop(): BufferGeometry {
  const s = new Sculpt();
  const [w, d, wall] = [3.5, 2.8, 2.1];
  footing(s, w + 0.1, d + 0.1);
  s.within([0, 0.48, 0], [0, 0, 0], () => {
    const wood = pieces(0x7fae9f, 0x6a9a8c, 0x9ab5a0);
    box(s, w, d, (wide, i) => boards(wide, wall, { n: 11, seed: i }), wood);
    const f = d / 2;
    // The front goes up higher than there is any house behind it.
    s.add(boards(w + 0.1, 3, { n: 12, seed: 7, vary: 0.2 }), wood, [
      0,
      0,
      f + 0.05,
    ]);
    s.add(slab(w + 0.36, 0.2, 0.34), CREAM, [0, 3.06, f + 0.08]);
    s.add(slab(1.7, 0.34, 0.2), CREAM, [0, 3.28, f + 0.08]);
    corners(s, w + 0.1, d + 0.1, wall, 0.16, CREAM);
    for (const x of [-1, 1])
      s.add(slab(0.18, 3, 0.16), CREAM, [(x * w) / 2, 1.5, f + 0.09]);
    // The sign: a basket of something.
    s.add(slab(2.5, 0.6, 0.1), 0x27454a, [0, 2.6, f + 0.14]);
    for (const x of [-0.85, 0.85])
      s.add(slab(0.44, 0.1, 0.05), GOLD, [x, 2.6, f + 0.21]);
    s.add(drum(0.18, 0.28, 0.26, 9), 0xc79648, [0, 2.53, f + 0.22]);
    for (let i = 0; i < 3; i += 1)
      s.add(
        ball(7, 5),
        [RED, GOLDEN, 0x8fb34a][i],
        [(i - 1) * 0.17, 2.72, f + 0.25],
        0.13
      );
    awning(s, [0, 2.12, f + 0.1], w + 0.1, 1, GREEN, 11);
    for (const x of [-1, 1])
      bar(
        s,
        [x * 1.66, -0.3, f + 1.02],
        [x * 1.66, 1.72, f + 1.02],
        0.09,
        0.09,
        CREAM
      );
    for (const x of [-1, 1])
      pane(s, [x * 1.02, 0.98, f + 0.13], 0.95, 1.05, CREAM);
    s.add(boards(0.72, 1.55, { n: 4, foot: 0.85 }), 0xb5502f, [0, 0, f + 0.14]);
    s.add(slab(0.4, 0.5, 0.05), LAMP, [0, 1.12, f + 0.22]);
    for (const x of [-1, 1])
      pane(s, [(x * w) / 2 + x * 0.1, 1.1, 0], 0.7, 0.8, CREAM, {
        turn: (x * PI) / 2,
      });
    s.add(slab(w + 0.2, 0.3, 1.15), TIMBER, [0, -0.17, f + 0.6]);
    crate(s, [-1.25, 0, f + 0.72], RED);
    crate(s, [-0.62, 0, f + 0.78], GOLDEN, 0.15);
    crate(s, [1.05, 0, f + 0.74], 0x7ea83c, -0.1);
    // Its own roof, low behind the front.
    s.within([0, 2.72, f - 0.05], [0, PI, 0], () =>
      s.within([0, 0, 0], [0.2, 0, 0], () => {
        s.add(slab(w + 0.3, 0.1, d + 0.3), SLATE, [0, 0, d / 2 + 0.1]);
        for (let i = 0; i < 7; i += 1)
          s.add(slab(0.07, 0.1, d + 0.3), 0x4a565e, [
            (i - 3) * 0.58,
            0.05,
            d / 2 + 0.1,
          ]);
      })
    );
  });
  return finish(s);
}

export function stall(): BufferGeometry {
  const s = new Sculpt();
  const [w, d] = [2.5, 1.5];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      bar(
        s,
        [(x * w) / 2, -0.15, (z * d) / 2],
        [(x * w) / 2, z > 0 ? 1.9 : 2.35, (z * d) / 2],
        0.1,
        0.1,
        TIMBER
      );
  s.add(boards(w, 0.8, { n: 9, seed: 4 }), pieces(0xa87a48, 0x8a5f36), [
    0,
    0,
    d / 2 - 0.08,
  ]);
  s.add(slab(w + 0.14, 0.09, 0.95), TIMBER, [0, 0.84, d / 2 - 0.42]);
  const fruit = [GOLDEN, RED, 0x7ea83c, 0xe07f2a];
  fruit.forEach((hex, i) =>
    crate(s, [(i - 1.5) * 0.6, 0.84, d / 2 - 0.36], hex, 0, 0.95)
  );
  // The cloth: two slopes of wide stripes, and a scalloped edge.
  const n = 9;
  for (let i = 0; i < n; i += 1) {
    const hex = i % 2 ? CREAM : BLUE;
    const wide = (w + 0.4) / n;
    const x = (i - (n - 1) / 2) * wide;
    for (const z of [-1, 1]) {
      bar(
        s,
        [x, 2.62, 0],
        [x, 2.05, z * (d / 2 + 0.32)],
        0.05,
        wide + 0.004,
        hex
      );
      s.add(
        drum(wide / 2, wide / 2, 0.05, 10),
        hex,
        [x, 2.02, z * (d / 2 + 0.33)],
        1,
        [PI / 2, 0, 0]
      );
    }
  }
  s.add(slab(w + 0.5, 0.08, 0.1), TIMBER, [0, 2.65, 0]);
  // Two barrels and a sack beside it.
  s.add(
    drum(0.28, 0.25, 0.62, 10),
    pieces(0x8a5f36, 0x6d4526),
    [1.62, 0.3, 0.45]
  );
  s.add(ball(8, 5), 0x7ea83c, [1.62, 0.64, 0.45], [0.25, 0.14, 0.25]);
  s.add(ball(8, 6), 0xd8c398, [1.66, 0.26, -0.2], [0.27, 0.34, 0.25]);
  return finish(s, { cell: 0.2 });
}

/** A bell on a bar, its rim at y = 0. */
function bell(s: Sculpt, at: At, size: number): void {
  s.add(
    lathe(
      [
        [0.5, 0],
        [0.44, 0.12],
        [0.33, 0.35],
        [0.28, 0.62],
        [0.14, 0.78],
        [0.01, 0.8],
      ],
      12,
      0.9
    ),
    GOLD,
    at,
    size
  );
  s.add(ball(6, 4), BRASS, [at[0], at[1] + 0.02, at[2]], 0.13 * size);
}

export function school(): BufferGeometry {
  const s = new Sculpt();
  const [w, d, wall] = [4.9, 3.1, 2];
  footing(s, w + 0.1, d + 0.1);
  s.within([0, 0.48, 0], [0, 0, 0], () => {
    const brick = pieces(0xc46a4a, 0xac5238, 0xb98262);
    box(
      s,
      w,
      d,
      (wide, i) =>
        stones(wide, wall, {
          rows: 6,
          n: Math.round(wide * 1.4),
          seed: i,
          proud: 0.02,
          vary: 0.25,
        }),
      brick
    );
    for (const x of [-1, 1])
      s.add(
        boards(d, 0.1, { n: 10, gable: 1.4, foot: 1, seed: 8 }),
        brick,
        [(x * w) / 2, wall, 0],
        1,
        [0, (x * PI) / 2, 0]
      );
    corners(s, w, d, wall, 0.2, CREAM);
    const f = d / 2;
    for (const z of [-1, 1])
      s.within([0, 0, 0], [0, z > 0 ? 0 : PI, 0], () => {
        for (const x of [-1.95, -1.2, 1.2, 1.95])
          pane(s, [x, 1.05, f + 0.07], 0.48, 1.05, CREAM);
      });
    for (const x of [-1, 1])
      pane(s, [(x * w) / 2 + x * 0.07, 1.05, 0], 1.1, 1, CREAM, {
        turn: (x * PI) / 2,
      });
    pitched(s, [0, wall + 1.5, 0], w + 0.5, f + 0.34, 1.7, SLATE, {
      rows: 7,
      n: 13,
      seed: 2,
      trim: CREAM,
    });
    // The porch, and over it the bell.
    s.within([0, 0, f + 0.35], [0, 0, 0], () => {
      box(
        s,
        1.5,
        0.8,
        (wide) =>
          stones(wide, 2.5, {
            rows: 7,
            n: Math.max(1, Math.round(wide * 1.6)),
            proud: 0.02,
            vary: 0.25,
          }),
        brick
      );
      corners(s, 1.5, 0.8, 2.5, 0.16, CREAM);
      s.add(slab(0.95, 1.55, 0.08), CREAM, [0, 0.77, 0.43]);
      for (const x of [-1, 1])
        s.add(boards(0.38, 1.42, { n: 3, foot: 0.85 }), 0x2f6a5c, [
          x * 0.2,
          0,
          0.48,
        ]);
      s.add(slab(0.8, 0.3, 0.05), LAMP, [0, 1.86, 0.44]);
      s.add(slab(1.8, 0.14, 1.1), CREAM, [0, 2.56, 0]);
      corners(s, 1.1, 0.66, 1.05, 0.14, CREAM, 2.6);
      bell(s, [0, 2.86, 0], 0.72);
      bar(s, [-0.5, 3.48, 0], [0.5, 3.48, 0], 0.09, 0.09, DARK_TIMBER);
      s.add(slab(1.5, 0.1, 1), CREAM, [0, 3.68, 0]);
      s.add(
        cone(0.72, 0.95, { rows: 4, n: 8, isSquare: true }),
        CLAY,
        [0, 3.72, 0]
      );
      s.add(ball(6, 4), GOLD, [0, 4.74, 0], 0.09);
      for (let i = 0; i < 3; i += 1)
        s.add(slab(1.5 + i * 0.3, 0.17, 0.3), GREY_STONE, [
          0,
          -0.08 - i * 0.16,
          0.56 + i * 0.26,
        ]);
    });
  });
  return finish(s);
}

export function museum(): BufferGeometry {
  const s = new Sculpt();
  const marble = worn(0xe9dfc8, 0xa98f68, 0.2, 2.4, 0.4);
  const [w, d, wall] = [5.2, 3.5, 2.3];
  for (let i = 0; i < 3; i += 1)
    s.add(slab(w + 0.7 - i * 0.22, 0.26, d + 0.9 - i * 0.28), marble, [
      0,
      0.02 + i * 0.2,
      0.2,
    ]);
  s.within([0, 0.55, 0], [0, 0, 0], () => {
    const hall = d - 0.7;
    s.within([0, 0, -0.4], [0, 0, 0], () => {
      box(
        s,
        w - 0.5,
        hall,
        (wide, i) =>
          stones(wide, wall, {
            rows: 5,
            n: Math.round(wide * 1.1),
            seed: i,
            proud: 0.03,
            vary: 0.14,
          }),
        WARM_STONE
      );
      for (const x of [-1, 1])
        for (const z of [-0.65, 0.65])
          pane(s, [x * (w / 2 - 0.2), 1.2, z], 0.6, 1.1, CREAM, {
            turn: (x * PI) / 2,
          });
    });
    const f = d / 2 + 0.25;
    const back = -0.4 + hall / 2;
    s.add(slab(1.15, 1.85, 0.1), CREAM, [0, 0.92, back + 0.06]);
    for (const x of [-1, 1])
      s.add(boards(0.47, 1.7, { n: 3, foot: 0.85 }), 0x7a3a22, [
        x * 0.25,
        0,
        back + 0.13,
      ]);
    for (const x of [-1.45, 1.45])
      pane(s, [x, 1.15, back + 0.08], 0.62, 1.1, CREAM);
    for (let i = 0; i < 6; i += 1) {
      const x = (i - 2.5) * 0.92;
      s.add(slab(0.5, 0.14, 0.5), marble, [x, 0.06, f - 0.35]);
      s.add(drum(0.2, 0.17, wall - 0.25, 10), marble, [x, wall / 2, f - 0.35]);
      s.add(slab(0.48, 0.16, 0.48), marble, [x, wall - 0.06, f - 0.35]);
    }
    s.add(slab(w + 0.3, 0.34, d + 0.55), marble, [0, wall + 0.17, 0.05]);
    // The roof, its ridge front to back, and a bone as long as a boat.
    const green = pieces(0x6f9c8a, 0x5b8878, 0x8aa88c);
    s.within([0, wall + 1.3, 0.05], [0, PI / 2, 0], () =>
      pitched(s, [0, 0, 0], d + 0.6, w / 2 + 0.18, 0.96, green, {
        rows: 6,
        n: 8,
        trim: 0xe0d5bb,
        vary: 0.25,
      })
    );
    for (const z of [f + 0.02, -d / 2 - 0.15])
      s.add(
        boards(w + 0.1, 0.02, { n: 8, gable: 0.9, foot: 1, vary: 0.05 }),
        0xd8cbb0,
        [0, wall + 0.33, z],
        1,
        [0, z > 0 ? 0 : PI, 0]
      );
    s.within([0, wall + 0.66, f + 0.14], [0, 0, 0.16], () => {
      s.add(drum(0.09, 0.09, 1.1, 8), 0xfff6df, [0, 0, 0], 1, [0, 0, PI / 2]);
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          s.add(ball(8, 6), 0xfff6df, [x * 0.58, y * 0.12, 0], 0.16);
    });
    // Two long flags between the pillars.
    for (const x of [-1.84, 1.84]) {
      s.add(slab(0.56, 1.75, 0.04), RED, [x, 1.25, f - 0.02]);
      s.add(slab(0.56, 0.1, 0.06), GOLD, [x, 0.5, f - 0.02]);
      s.add(drum(0.15, 0.15, 0.06, 10), GOLD, [x, 1.5, f], 1, [PI / 2, 0, 0]);
    }
  });
  return finish(s, { cell: 0.36 });
}

export function clocktower(): BufferGeometry {
  const s = new Sculpt();
  const sand = pieces(0xd6c19a, 0xbfa67c, 0xa39274);
  s.add(slab(2.9, 0.5, 2.9), GREY_STONE, [0, 0, 0]);
  const shaft = 5.1;
  box(
    s,
    1.95,
    1.95,
    (wide, i) =>
      stones(wide, shaft, { rows: 10, n: 3, seed: i + 2, proud: 0.04 }),
    sand,
    0.2
  );
  corners(s, 2.05, 2.05, shaft, 0.24, 0xe9dcbd, 0.2);
  for (const y of [1.9, 3.7])
    s.add(slab(2.22, 0.14, 2.22), 0xe9dcbd, [0, y, 0]);
  s.add(slab(0.9, 1.5, 0.14), 0xe9dcbd, [0, 0.95, 1]);
  s.add(boards(0.68, 1.34, { n: 4, foot: 0.85 }), 0x2f5f78, [0, 0.25, 1.08]);
  // The clock: as wide as the tower, and wider.
  const y = shaft + 1;
  s.add(slab(2.55, 0.24, 2.55), 0xe9dcbd, [0, shaft + 0.16, 0]);
  s.add(slab(2.25, 1.75, 2.25), 0x35606e, [0, y + 0.1, 0]);
  s.add(slab(2.65, 0.2, 2.65), 0xe9dcbd, [0, y + 1.02, 0]);
  for (let i = 0; i < 4; i += 1)
    s.within([0, 0, 0], [0, (i * PI) / 2, 0], () => {
      pane(s, [0, i ? 1 : 2.75, 1.02], 0.42, 0.7, CREAM);
      if (i) pane(s, [0, 2.8, 1.02], 0.42, 0.7, CREAM);
      const z = 1.13;
      s.add(hoop(0.74, 0.07, 24, 5), GOLD, [0, y + 0.1, z]);
      s.add(
        drum(0.72, 0.72, 0.05, 24),
        lampGlass(0xf8ecd0),
        [0, y + 0.1, z],
        1,
        [PI / 2, 0, 0]
      );
      for (let k = 0; k < 12; k += 1) {
        const a = (k * PI) / 6;
        s.add(
          slab(0.055, k % 3 ? 0.1 : 0.18, 0.03),
          0x20282c,
          [Math.sin(a) * 0.57, y + 0.1 + Math.cos(a) * 0.57, z + 0.04],
          1,
          [0, 0, -a]
        );
      }
      bar(
        s,
        [0, y + 0.1, z + 0.06],
        [-0.3, y + 0.28, z + 0.06],
        0.09,
        0.03,
        0x20282c
      );
      bar(
        s,
        [0, y + 0.1, z + 0.07],
        [0.22, y + 0.6, z + 0.07],
        0.065,
        0.03,
        0x20282c
      );
    });
  s.add(cone(1.34, 1.9, { rows: 7, n: 12, isSquare: true, seed: 3 }), SLATE, [
    0,
    y + 1.1,
    0,
  ]);
  s.add(ball(8, 6), GOLD, [0, y + 3.05, 0], 0.15);
  bar(s, [0, y + 3, 0], [0, y + 3.5, 0], 0.05, 0.05, GOLD);
  return finish(s, { cell: 0.34 });
}

export function bandstand(): BufferGeometry {
  const s = new Sculpt();
  const r = 2.05;
  const at = (i: number, rad: number, y: number): At => {
    const a = ((i + 0.5) / 8) * PI * 2;
    return [Math.sin(a) * rad, y, Math.cos(a) * rad];
  };
  s.add(drum(r + 0.2, r + 0.25, 0.8, 8), GREY_STONE, [0, 0.18, 0], 1, [
    0,
    PI / 8,
    0,
  ]);
  s.add(drum(r + 0.3, r + 0.3, 0.1, 8), TIMBER, [0, 0.62, 0], 1, [
    0,
    PI / 8,
    0,
  ]);
  for (let i = 0; i < 8; i += 1) {
    bar(s, at(i, r, 0.6), at(i, r, 2.6), 0.11, 0.11, CREAM);
    bar(s, at(i, r, 2.52), at(i + 1, r, 2.52), 0.18, 0.1, CREAM);
    // Lights along the eaves.
    const [a, b] = [at(i, r, 2.34), at(i + 1, r, 2.34)];
    for (const k of [0.25, 0.5, 0.75])
      s.add(
        ball(5, 4),
        LAMP,
        [
          a[0] + (b[0] - a[0]) * k,
          2.36 - 0.08 * Math.sin(k * PI),
          a[2] + (b[2] - a[2]) * k,
        ],
        0.07
      );
    if (i === 7) continue;
    bar(s, at(i, r, 1.25), at(i + 1, r, 1.25), 0.09, 0.1, CREAM);
    for (const k of [0.2, 0.4, 0.6, 0.8]) {
      const [p, q] = [at(i, r, 0), at(i + 1, r, 0)];
      const [x, z] = [p[0] + (q[0] - p[0]) * k, p[2] + (q[2] - p[2]) * k];
      s.add(slab(0.05, 0.6, 0.05), CREAM, [x, 0.95, z]);
    }
  }
  const red = pieces(RED, 0xa93322, 0xd0694a);
  s.within([0, 2.6, 0], [0, PI / 8, 0], () =>
    s.add(cone(r + 0.42, 1.15, { rows: 6, n: 16, seed: 4 }, 0.34), red)
  );
  s.add(drum(0.3, 0.3, 0.3, 8), CREAM, [0, 3.85, 0]);
  s.add(cone(0.42, 0.5, { rows: 2, n: 8 }), red, [0, 3.98, 0]);
  s.add(ball(6, 5), GOLD, [0, 4.55, 0], 0.11);
  // A drum and two stands, left ready.
  s.add(drum(0.34, 0.34, 0.36, 12), RED, [0, 0.98, -0.5], 1, [PI / 2, 0, 0]);
  s.add(drum(0.31, 0.31, 0.38, 12), CREAM, [0, 0.98, -0.5], 1, [PI / 2, 0, 0]);
  for (const x of [-0.7, 0.7]) {
    bar(s, [x, 0.65, 0.1], [x, 1.35, 0.1], 0.04, 0.04, 0x2b2b2b);
    s.add(slab(0.4, 0.28, 0.03), 0xfaf4e2, [x, 1.45, 0.12], 1, [-0.4, 0, 0]);
  }
  for (let i = 0; i < 2; i += 1)
    s.add(slab(1.3, 0.2, 0.34), GREY_STONE, [
      0,
      0.42 - i * 0.22,
      r + 0.3 + i * 0.3,
    ]);
  return finish(s, { cell: 0.26 });
}

/** The big wheel: its frame, the wheel about its hub, and one cabin. */
export const WHEEL_TOP = 9.5;
export const WHEEL_HUB: At = [0, 5.2, 0];
export const WHEEL_R = 3.75;
export const CABINS = 10;

export function bigwheel(): BufferGeometry {
  const s = new Sculpt();
  const [, y] = WHEEL_HUB;
  s.add(slab(5.6, 0.4, 2.9), pieces(0xa87a48, 0x8a5f36), [0, 0.02, 0]);
  s.add(slab(5.7, 0.1, 3), CREAM, [0, 0.24, 0]);
  for (const z of [-1, 1]) {
    for (const x of [-1, 1])
      bar(s, [x * 1.9, 0.2, z * 1.15], [0, y, z * 0.62], 0.24, 0.2, 0x2f6a78);
    bar(s, [-1.1, 2.1, z], [1.1, 2.1, z], 0.13, 0.1, CREAM);
    s.add(drum(0.34, 0.34, 0.2, 12), GOLD, [0, y, z * 0.68], 1, [PI / 2, 0, 0]);
  }
  bar(s, [0, y, -0.75], [0, y, 0.75], 0.2, 0.2, 0x3a3f42);
  // The ticket booth.
  s.within([2.25, 0.28, 0.95], [0, 0, 0], () => {
    s.add(slab(0.85, 1.2, 0.75), RED, [0, 0.6, 0]);
    s.add(slab(0.55, 0.5, 0.06), LAMP, [0, 0.75, 0.38]);
    s.add(
      cone(0.62, 0.55, { rows: 3, n: 8, isSquare: true }),
      CREAM,
      [0, 1.2, 0]
    );
  });
  for (let i = 0; i < 8; i += 1)
    s.add(slab(0.06, 0.5, 0.06), CREAM, [-2.6 + i * 0.5, 0.5, 1.4]);
  bar(s, [-2.65, 0.72, 1.4], [0.95, 0.72, 1.4], 0.07, 0.08, CREAM);
  const g = finish(s, { cell: 0.36 });
  g.boundingBox!.max.y = WHEEL_TOP;
  return g;
}

export const WHEEL = (): BufferGeometry => {
  const s = new Sculpt();
  s.within([0, UP, 0], [0, 0, 0], () => {
    const r = WHEEL_R;
    const at = (i: number, rad: number, z: number): At => {
      const a = (i / CABINS) * PI * 2;
      return [Math.sin(a) * rad, Math.cos(a) * rad, z];
    };
    for (const z of [-0.42, 0.42]) {
      s.add(hoop(r, 0.075, 40, 5), CREAM, [0, 0, z]);
      s.add(hoop(r * 0.62, 0.05, 30, 4), 0xe0a63c, [0, 0, z]);
      for (let i = 0; i < CABINS; i += 1)
        bar(s, at(i, 0.2, z), at(i, r, z), 0.09, 0.07, i % 2 ? RED : CREAM);
    }
    s.add(drum(0.36, 0.36, 1, 12), GOLD, [0, 0, 0], 1, [PI / 2, 0, 0]);
    for (let i = 0; i < CABINS; i += 1) {
      bar(s, at(i, r, -0.42), at(i, r, 0.42), 0.08, 0.08, 0x3a3f42);
      for (const z of [-0.5, 0.5])
        for (const k of [0.25, 0.75])
          s.add(ball(5, 4), LAMP, at(i + k, r, z), 0.085);
    }
  });
  return finish(s, { cell: 0.36, drop: UP });
};

/** Hangs from the origin. */
export const CABIN = (): BufferGeometry => {
  const s = new Sculpt();
  s.within([0, UP, 0], [0, 0, 0], () => {
    bar(s, [0, 0, 0], [0, -0.35, 0], 0.07, 0.07, 0x3a3f42);
    s.add(cone(0.5, 0.26, { rows: 2, n: 10 }), RED, [0, -0.46, 0]);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        bar(
          s,
          [x * 0.33, -0.46, z * 0.25],
          [x * 0.33, -0.85, z * 0.25],
          0.05,
          0.05,
          CREAM
        );
    s.add(drum(0.34, 0.47, 0.42, 10), BLUE, [0, -1, 0]);
    s.add(drum(0.48, 0.48, 0.07, 10), GOLDEN, [0, -0.8, 0]);
  });
  return finish(s, { cell: 0.2, drop: UP });
};

export function greenhouse(): BufferGeometry {
  const s = new Sculpt();
  const [w, d, wall] = [3.9, 2.5, 1.25];
  const white = 0xf4f1e6;
  box(
    s,
    w,
    d,
    (wide, i) =>
      stones(wide, 0.75, { rows: 3, n: Math.round(wide * 2), seed: i }),
    pieces(0xb0623f, 0x8f4a30, 0x9a7a5a),
    -0.2
  );
  // What grows in it is pressed against the glass from inside.
  const leaf: Tint = (c, x, y, z) => {
    const k = Math.sin(x * 9 + z * 5) * Math.sin(y * 11 + x * 3);
    c.set(0x79b98e).lerp(new Color(0x2f7a3a), 0.5 + 0.5 * k);
    c.lerp(new Color(0xd8f0e4), 0.35 + 0.35 * smooth(0.6, 2.4, y));
  };
  const glass = (g: BufferGeometry, at: At, turn?: At) =>
    s.add(g, leaf, at, 1, turn);
  const top = 2.45;
  const half = d / 2;
  const long = Math.hypot(half, top - wall);
  const tip = Math.atan2(top - wall, half);
  for (const z of [-1, 1]) {
    glass(slab(w - 0.08, wall - 0.5, 0.05), [
      0,
      0.5 + (wall - 0.5) / 2,
      z * (half - 0.04),
    ]);
    s.within([0, top, 0], [0, z > 0 ? 0 : PI, 0], () =>
      s.within([0, 0, 0], [tip, 0, 0], () => {
        glass(slab(w - 0.06, 0.05, long), [0, 0, long / 2]);
        for (let i = 0; i <= 6; i += 1)
          s.add(slab(0.07, 0.09, long + 0.1), white, [
            (i / 6 - 0.5) * w,
            0.03,
            long / 2,
          ]);
        for (const k of [0.5, 1])
          s.add(slab(w + 0.1, 0.07, 0.07), white, [0, 0.03, long * k]);
      })
    );
    for (let i = 0; i <= 6; i += 1)
      s.add(slab(0.07, wall - 0.5, 0.08), white, [
        (i / 6 - 0.5) * w,
        0.5 + (wall - 0.5) / 2,
        z * half,
      ]);
    s.add(slab(w + 0.1, 0.08, 0.14), white, [0, 0.55, z * half]);
  }
  for (const x of [-1, 1])
    s.within([0, 0, 0], [0, (x * PI) / 2, 0], () => {
      const f = w / 2 - 0.03;
      s.add(
        boards(d - 0.08, wall - 0.5, {
          n: 4,
          proud: 0,
          gable: top - wall,
          foot: 1,
          vary: 0.05,
        }),
        leaf,
        [0, 0.5, f]
      );
      for (const k of [-0.5, -0.18, 0.18, 0.5])
        s.add(slab(0.07, wall - 0.5 + (0.5 - Math.abs(k)) * 2.1, 0.08), white, [
          k * d,
          0.5 + (wall - 0.5 + (0.5 - Math.abs(k)) * 2.1) / 2,
          f + 0.02,
        ]);
      s.add(slab(d, 0.07, 0.08), white, [0, wall, f + 0.02]);
      if (x > 0) s.add(slab(0.7, 1.35, 0.06), 0x3a7a5c, [0, 0.66, f + 0.04]);
    });
  s.add(slab(w + 0.14, 0.1, 0.16), white, [0, top + 0.05, 0]);
  for (const x of [-1.3, 0, 1.3])
    s.add(ball(6, 4), GOLD, [x, top + 0.16, 0], 0.08);
  // Pots and a bed of something red along the front.
  s.add(slab(w - 0.3, 0.2, 0.45), DARK_TIMBER, [0, 0.06, half + 0.38]);
  for (let i = 0; i < 9; i += 1)
    s.add(
      ball(6, 4),
      i % 2 ? 0xd9452f : 0x4f8a34,
      [(i - 4) * 0.38, 0.27, half + 0.38],
      0.17
    );
  return finish(s, { cell: 0.24 });
}

export function lamppost(): BufferGeometry {
  const s = new Sculpt();
  const iron = pieces(0x2f4a4c, 0x263b3e);
  s.add(slab(0.62, 0.3, 0.62), GREY_STONE, [0, 0.05, 0]);
  s.add(
    lathe(
      [
        [0.22, 0.1],
        [0.2, 0.34],
        [0.09, 0.5],
        [0.07, 2.2],
        [0.15, 2.3],
        [0.05, 2.36],
      ],
      8,
      0.7
    ),
    iron
  );
  bar(s, [-0.34, 2.05, 0], [0.34, 2.05, 0], 0.06, 0.06, iron);
  s.add(drum(0.17, 0.27, 0.5, 6), lampGlass(0xf8dfa0), [0, 2.62, 0]);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2;
    bar(
      s,
      [Math.sin(a) * 0.18, 2.37, Math.cos(a) * 0.18],
      [Math.sin(a) * 0.28, 2.88, Math.cos(a) * 0.28],
      0.04,
      0.04,
      iron
    );
  }
  s.add(cone(0.36, 0.28, { rows: 2, n: 8 }), iron, [0, 2.87, 0]);
  s.add(ball(5, 4), GOLD, [0, 3.2, 0], 0.07);
  return finish(s, { cell: 0.14 });
}

export function washing(): BufferGeometry {
  const s = new Sculpt();
  const high = (x: number) => 1.75 - 0.16 * (1 - (x / 1.7) ** 2);
  for (const x of [-1.7, 1.7]) {
    bar(s, [x, -0.15, 0], [x * 1.03, 1.95, 0], 0.11, 0.11, TIMBER);
    bar(s, [x, 1.75, -0.3], [x, 1.75, 0.3], 0.07, 0.07, TIMBER);
  }
  for (let i = 0; i < 8; i += 1) {
    const [a, b] = [i, i + 1].map((k) => -1.7 + k * 0.425);
    bar(s, [a, high(a), 0], [b, high(b), 0], 0.03, 0.03, 0xe8dcc0);
  }
  const cloth = (x: number, w: number, h: number, hex: number, lean: number) =>
    s.add(
      sheet(
        (u, v) => [
          x + (u - 0.5) * w,
          high(x) - v * h,
          0.1 * v * Math.sin(u * 5 + x * 3) + lean * v * v,
        ],
        5,
        4,
        { thick: 0.025, angle: 1.2 }
      ),
      hex
    );
  cloth(-1.2, 0.72, 0.95, 0xf7f0e0, 0.18);
  // A shirt has arms.
  cloth(-0.5, 0.42, 0.62, RED, 0.1);
  for (const k of [-1, 1])
    bar(
      s,
      [-0.5 + k * 0.2, high(-0.5) - 0.06, 0.02],
      [-0.5 + k * 0.42, high(-0.5) - 0.3, 0.06],
      0.15,
      0.04,
      RED
    );
  cloth(0.02, 0.3, 0.34, GOLDEN, 0.06);
  // Trousers, two legs.
  for (const k of [-1, 1]) cloth(0.5 + k * 0.1, 0.18, 0.78, BLUE, 0.12);
  cloth(1.14, 0.66, 0.82, 0x8fc0b0, 0.16);
  // The basket.
  s.add(
    drum(0.22, 0.3, 0.26, 10),
    pieces(0xc79648, 0xa67b34),
    [0.1, 0.12, 0.55]
  );
  s.add(ball(8, 4), 0xf7f0e0, [0.1, 0.26, 0.55], [0.25, 0.12, 0.25]);
  return finish(s, { cell: 0.14 });
}

export function picnic(): BufferGeometry {
  const s = new Sculpt();
  // A chequered rug.
  const [a, b] = [new Color(RED), new Color(0xf7ecd8)];
  for (let i = 0; i < 6; i += 1)
    for (let j = 0; j < 5; j += 1)
      s.add(slab(0.401, 0.07, 0.401), (i + j) % 2 ? a.getHex() : b.getHex(), [
        (i - 2.5) * 0.4,
        0.06,
        (j - 2) * 0.4,
      ]);
  s.within([-0.45, 0, -0.35], [0.1, 0, 0.14], () => {
    bar(s, [0, 0, 0], [0, 1.5, 0], 0.07, 0.07, CREAM);
    gores(
      s,
      [
        [1.02, 1.18],
        [0.62, 1.46],
        [0.02, 1.62],
      ],
      [BLUE, 0xf7ecd8],
      10
    );
    s.add(ball(5, 4), GOLDEN, [0, 1.64, 0], 0.07);
  });
  // The basket, a melon, and plates.
  s.add(slab(0.5, 0.28, 0.34), pieces(0xc79648, 0xa67b34), [0.62, 0.22, -0.4]);
  s.add(hoop(0.2, 0.025, 10, 4), 0xa67b34, [0.62, 0.36, -0.4]);
  s.add(ball(8, 6), 0x3f7f3a, [0.1, 0.24, 0.42], [0.24, 0.18, 0.18]);
  for (const [x, z] of [
    [0.65, 0.3],
    [-0.5, 0.45],
  ])
    s.add(drum(0.16, 0.12, 0.05, 10), 0xfaf6ea, [x, 0.12, z]);
  return finish(s, { cell: 0.16 });
}

export function statue(): BufferGeometry {
  const s = new Sculpt();
  for (let i = 0; i < 2; i += 1)
    s.add(slab(2.3 - i * 0.45, 0.3, 2.3 - i * 0.45), GREY_STONE, [
      0,
      0.05 + i * 0.26,
      0,
    ]);
  box(
    s,
    1.25,
    1.25,
    (w, i) => stones(w, 1.3, { rows: 3, n: 2, seed: i, proud: 0.03 }),
    WARM_STONE,
    0.42
  );
  s.add(slab(1.5, 0.16, 1.5), 0xe9dcbd, [0, 1.78, 0]);
  s.add(slab(0.7, 0.34, 0.05), GOLD, [0, 1.1, 0.68]);
  // The duck, cast in bronze, looking at what was done here.
  const cast = duck();
  cast.deleteAttribute("color");
  cast.deleteAttribute("lit");
  cast.computeBoundingBox();
  const k = 2.15 / cast.boundingBox!.max.y;
  const bronze: Tint = (c, x, y, z, nx, ny) => {
    const up = ny + 0.2 * nx;
    c.set(0x5a3a16).lerp(new Color(0xb9802f), smooth(-0.6, 0.3, up));
    c.lerp(new Color(0xf0c868), 0.75 * smooth(0.4, 1, up));
    c.lerp(new Color(0x5f9a82), 0.3 * smooth(0.3, -0.7, ny));
  };
  s.add(cast, bronze, [0, 1.85, 0], k);
  // And the hard hat, which is gold.
  s.within([0, 1.85 + 2.0, 0.42 * k + 0.03], [0.1, 0, 0], () => {
    s.add(
      bend(ball(14, 8), (v) => {
        v.y = Math.max(0, v.y);
      }),
      GOLD,
      [0, 0, 0],
      [0.6, 0.46, 0.64]
    );
    s.add(drum(0.7, 0.72, 0.07, 16), GOLD, [0, 0.02, 0.06], [1, 1, 1.1]);
    s.add(slab(0.13, 0.1, 1.1), GOLD, [0, 0.42, 0]);
  });
  return finish(s, { cell: 0.2 });
}

export function slide(): BufferGeometry {
  const s = new Sculpt();
  const top = 2.35;
  // The tower you climb, and a flag on it.
  corners(s, 1, 1, top + 0.9, 0.13, TIMBER, -0.3);
  s.add(slab(1.15, 0.12, 1.15), TIMBER, [0, top, 0]);
  for (const x of [-1, 1]) {
    bar(
      s,
      [x * 0.5, top + 0.55, -0.5],
      [x * 0.5, top + 0.55, 0.5],
      0.08,
      0.08,
      RED
    );
    bar(s, [x * 0.5, 0.2, -0.5], [x * 0.5, top, 0.5], 0.07, 0.06, TIMBER);
    bar(
      s,
      [x * 0.28, -0.1, -1.1],
      [x * 0.28, top + 0.1, -0.55],
      0.09,
      0.08,
      TIMBER
    );
  }
  for (let i = 0; i < 6; i += 1) {
    const k = (i + 0.5) / 6;
    s.add(slab(0.6, 0.07, 0.08), CREAM, [0, k * top, -1.1 + 0.55 * k]);
  }
  // The slide itself: blue, wet, and it ends in the air.
  s.add(
    sheet(
      (u, v) => {
        const a = (u - 0.5) * PI;
        const drop = 1 - smooth(0, 0.92, v) * 0.78;
        return [
          Math.sin(a) * 0.42,
          (top + 0.05) * drop + 0.34 * (1 - Math.cos(a)) * 0.9 + 0.1 * v * v,
          0.5 + v * 2.5,
        ];
      },
      8,
      14,
      { thick: 0.05, angle: 1.2 }
    ),
    (c, x) => {
      c.set(BLUE).lerp(
        new Color(0xbfeaf0),
        0.7 * smooth(0.26, 0.05, Math.abs(x))
      );
    }
  );
  for (const z of [1.5, 2.6]) {
    const y = z < 2 ? 1.35 : 0.55;
    for (const x of [-1, 1])
      bar(s, [x * 0.42, -0.2, z], [x * 0.36, y, z], 0.09, 0.09, CREAM);
  }
  bar(s, [-0.5, top + 0.5, -0.5], [-0.5, top + 1.35, -0.5], 0.06, 0.06, TIMBER);
  s.add(slab(0.55, 0.34, 0.03), GOLDEN, [-0.2, top + 1.15, -0.5]);
  const g = finish(s, { cell: 0.2 });
  // Its middle, not its ladder, on the spot.
  g.translate(0, 0, -0.9);
  g.computeBoundingBox();
  return g;
}

/** The kite turns about the hand of the post that holds its string. */
export const KITE_TOP = 9;
export const KITE_AT: At = [0, 1.25, 0];

export function kite(): BufferGeometry {
  const s = new Sculpt();
  bar(s, [0, -0.3, 0], [0, 1.3, 0], 0.15, 0.15, TIMBER);
  s.add(drum(0.17, 0.17, 0.34, 10), 0xe8dcc0, [0, 1.12, 0]);
  for (const y of [0.94, 1.3])
    s.add(drum(0.24, 0.24, 0.06, 10), RED, [0, y, 0]);
  // A bench to lie on and look up.
  s.add(slab(1.3, 0.09, 0.4), TIMBER, [0, 0.48, 0.55]);
  for (const x of [-0.5, 0.5])
    s.add(slab(0.1, 0.55, 0.36), DARK_TIMBER, [x, 0.2, 0.55]);
  const g = finish(s, { cell: 0.14 });
  g.boundingBox!.max.y = KITE_TOP;
  return g;
}

export const KITE = (): BufferGeometry => {
  const s = new Sculpt();
  s.within([0, UP, 0], [0, 0, 0], () => {
    // The string hangs a little, out to where the wind has it.
    const at = (k: number): At => [
      2.1 * k ** 1.25,
      6.2 * k - 0.5 * Math.sin(k * PI),
      -0.5 * k,
    ];
    for (let i = 0; i < 8; i += 1)
      bar(s, at(i / 8), at((i + 1) / 8), 0.035, 0.035, 0xf7f0e0);
    s.within(at(1), [0.5, 0.25, -0.2], () => {
      // Four cloths, from its cross to its corners.
      const [up, out, down] = [0.95, 0.85, 1.35];
      const part = (x: number, y: number, hex: number) =>
        s.add(
          sheet(
            (u, v) => [x * out * u * (1 - v), y * v, 0.1 * u * (1 - v)],
            2,
            3,
            { thick: 0.03, angle: 1 }
          ),
          hex
        );
      part(-1, up, RED);
      part(1, up, GOLDEN);
      part(-1, -down, GOLDEN);
      part(1, -down, RED);
      bar(s, [0, up, 0.05], [0, -down, 0.05], 0.05, 0.04, DARK_TIMBER);
      bar(s, [-out, 0, 0.12], [out, 0, 0.12], 0.05, 0.04, DARK_TIMBER);
      // The tail, with its bows.
      const tail = (k: number): At => [
        0.3 * Math.sin(k * 7),
        -down - k * 2,
        -0.1 * k,
      ];
      for (let i = 0; i < 9; i += 1) {
        bar(s, tail(i / 9), tail((i + 1) / 9), 0.04, 0.03, 0xf7f0e0);
        if (i % 2) continue;
        const [x, y, z] = tail((i + 1) / 9);
        s.add(
          slab(0.42, 0.18, 0.04),
          [BLUE, RED, GOLDEN, BLUE, RED][i / 2],
          [x, y, z],
          1,
          [0, 0, 0.4 * (i % 4 ? 1 : -1)]
        );
      }
    });
  });
  return finish(s, { cell: 0.3, drop: UP });
};

/** The balloon bobs on its ropes over the ground it is tied to. */
export const BALLOON_TOP = 9;

export function balloon(): BufferGeometry {
  const s = new Sculpt();
  s.add(drum(1.5, 1.55, 0.3, 16), TIMBER, [0, 0.02, 0]);
  s.add(hoop(1.45, 0.07, 20, 4), CREAM, [0, 0.2, 0], 1, [PI / 2, 0, 0]);
  for (let i = 0; i < 4; i += 1) {
    const a = PI / 4 + (i * PI) / 2;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    s.add(slab(0.16, 0.6, 0.16), DARK_TIMBER, [x * 1.35, 0.3, z * 1.35]);
  }
  for (const a of [0.2, 1.9, 3.3, 5])
    s.add(
      ball(7, 5),
      0xd8c398,
      [Math.sin(a) * 1.15, 0.28, Math.cos(a) * 1.15],
      [0.22, 0.17, 0.2]
    );
  const g = finish(s, { cell: 0.24 });
  g.boundingBox!.max.y = BALLOON_TOP;
  return g;
}

/** With its foot where the basket hangs, and the ropes down to the pegs. */
export const BALLOON = (): BufferGeometry => {
  const s = new Sculpt();
  s.within([0, UP, 0], [0, 0, 0], () => {
    const warm = new Color(0xffb04a);
    // The fire lights its mouth from inside.
    const cloth = (hex: number): Tint => {
      const own = new Color(hex);
      return (c, _x, y) => c.copy(own).lerp(warm, 0.55 * smooth(4.4, 3.1, y));
    };
    const pale = cloth(0xf4e6c4);
    gores(
      s,
      [
        [0.5, 3.1],
        [0.75, 3.45],
        [1.5, 4.5],
        [2.02, 5.6],
        [2.14, 6.5],
        [1.92, 7.5],
        [1.35, 8.35],
        [0.6, 8.85],
        [0.01, 9],
      ],
      [cloth(RED), pale, cloth(BLUE), pale, cloth(GOLDEN), pale],
      12
    );
    s.add(hoop(2.13, 0.06, 24, 4), GOLDEN, [0, 6.1, 0], 1, [PI / 2, 0, 0]);
    for (let i = 0; i < 4; i += 1) {
      const a = PI / 4 + (i * PI) / 2;
      const [x, z] = [Math.sin(a), Math.cos(a)];
      bar(
        s,
        [x * 0.5, 1.9, z * 0.5],
        [x * 0.52, 3.2, z * 0.52],
        0.04,
        0.04,
        0xe8dcc0
      );
      bar(
        s,
        [x * 0.45, 1.2, z * 0.45],
        [x * 1.35, -0.2, z * 1.35],
        0.04,
        0.04,
        0xe8dcc0
      );
    }
    s.add(slab(0.95, 0.75, 0.95), pieces(0xb98240, 0x99672e), [0, 1.5, 0]);
    s.add(slab(1.08, 0.12, 1.08), 0x7a4a22, [0, 1.9, 0]);
    s.add(drum(0.16, 0.2, 0.3, 8), 0x50585c, [0, 2.65, 0]);
    s.add(ball(6, 5), lampGlass(0xffc860), [0, 2.95, 0], [0.13, 0.24, 0.13]);
  });
  return finish(s, { cell: 0.4, drop: UP });
};
