import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  beam,
  BRASS,
  bend,
  CHROME,
  crease,
  crisp,
  drum,
  GOLD,
  hoop,
  lathe,
  limb,
  metal,
  type At,
  type Sculpt,
  type Tint,
} from "../../models/kit";
import { fun, rounded, slab as flat, soft } from "../../toys/bits";
import { plainGnome, weld } from "../gear";
import type { LandModel } from "../types";

/** Everything at the fair that is small enough to pick up, or to drive at. */

export const CREAM = 0xfff0d8;
export const RED = 0xd9282e;
export const TEAL = 0x159a9c;
export const PINK = 0xef4c8b;
export const PLUM = 0x5a2a86;
export const NAVY = 0x1c2350;
export const SUN = 0xffc02a;

/** Round and round: `a` and `b` by turns, `n` of each. */
export const stripes =
  (n: number, a: number, b: number): Tint =>
  (c, x, _y, z) =>
    c.set(Math.floor((Math.atan2(z, x) / TURN + 1) * n * 2) % 2 ? a : b);

/** One off a roundabout: leaping, for ever. */
export const horse =
  (coat: number, cloth: number, hair: number | Tint) => (): LandModel =>
    fun((s) => {
      s.add(ball(18, 12), coat, [-0.1, 4.7, 0], [2.9, 1.42, 1.3]);
      s.add(ball(14, 10), coat, [1.75, 4.95, 0], [1.45, 1.45, 1.2]);
      s.add(ball(14, 10), coat, [-1.9, 4.85, 0], [1.45, 1.4, 1.28]);
      s.add(
        limb(
          [
            [1.9, 5.3, 0],
            [3, 6.8, 0],
            [3.5, 8.2, 0],
          ],
          [1.12, 0.66],
          8,
          10
        ),
        coat
      );
      s.add(
        limb(
          [
            [3.1, 8.5, 0],
            [4.1, 8.3, 0],
            [5.4, 7.3, 0],
          ],
          (u) => 0.72 - 0.24 * u,
          8,
          10
        ),
        coat
      );
      s.add(ball(10, 8), coat, [3.3, 8.45, 0], 0.76);
      s.add(ball(10, 8), 0xe9a8a0, [5.35, 7.3, 0], [0.5, 0.46, 0.46]);
      for (const z of [-1, 1]) {
        s.add(drum(0.24, 0.02, 0.9, 6), coat, [3.15, 9.4, 0.36 * z], 1, [
          0.2 * z,
          0,
          0.15,
        ]);
        s.add(ball(8, 6), 0x1a1016, [4.05, 8.55, 0.58 * z], [0.24, 0.28, 0.12]);
        // Front ones tucked up, back ones flung out behind.
        s.add(
          limb(
            [
              [1.9, 4.3, 0.75 * z],
              [3.5, 3.5, 0.8 * z],
              [3.1 - 0.5 * z, 1.9, 0.8 * z],
            ],
            [0.62, 0.32],
            7,
            8
          ),
          coat
        );
        s.add(
          limb(
            [
              [-2, 4.3, 0.75 * z],
              [-2.9, 2.9, 0.8 * z],
              [-4.4 + 0.5 * z, 1.7, 0.8 * z],
            ],
            [0.72, 0.32],
            7,
            8
          ),
          coat
        );
        s.add(drum(0.5, 0.36, 0.7, 8), GOLD, [3 - 0.5 * z, 1.5, 0.8 * z]);
        s.add(
          drum(0.5, 0.36, 0.7, 8),
          GOLD,
          [-4.8 + 0.5 * z, 1.45, 0.8 * z],
          1,
          [0, 0, -0.9]
        );
      }
      // Mane and tail, in fat curls.
      for (let i = 0; i < 6; i += 1) {
        const u = i / 5;
        s.add(
          ball(9, 7),
          hair,
          [2.85 - 1.3 * u - 0.1, 9.05 - 3 * u, 0],
          [0.72, 0.62, 0.5],
          [0, 0, -0.9]
        );
      }
      s.add(
        limb(
          [
            [-3, 5.4, 0],
            [-4.2, 6, 0],
            [-5.2, 5, 0],
            [-5.4, 3.4, 0],
          ],
          (u) => 0.36 + 0.5 * Math.sin(Math.PI * Math.min(0.9, u + 0.1)),
          10,
          8
        ),
        hair
      );
      // Saddle, cloth and girth.
      s.add(
        hoop(1.52, 0.28, 20, 6),
        cloth,
        [-0.1, 4.7, 0],
        [1, 1, 1.5],
        [0, Math.PI / 2, 0]
      );
      s.add(soft(2.6, 0.5, 2.4, 0.2), cloth, [-0.2, 6, 0]);
      s.add(soft(1.7, 0.6, 1.5, 0.25), GOLD, [-0.2, 6.35, 0]);
      s.add(soft(0.5, 1, 1.5, 0.2), GOLD, [-1.1, 6.75, 0]);
      s.add(hoop(1.14, 0.2, 16, 5), cloth, [2.5, 5.9, 0], 1, [0, 1.2, 0.6]);
      s.add(ball(8, 6), GOLD, [3.45, 5.4, 0], 0.4);
    })();

/** Bumpers all round, and a gnome who has done this before. */
export const dodgem = (paint: number | Tint, trim: number) => (): LandModel => {
  const car = fun((s, glow) => {
    s.add(soft(9.4, 1.5, 7.4, 0.7), 0x20202a, [0, 1.1, 0]);
    s.add(soft(9.6, 0.4, 7.6, 0.18), trim, [0, 1.15, 0]);
    s.add(soft(8, 2.2, 6, 0.9), paint, [0, 2.5, 0]);
    s.add(soft(2.8, 1, 5.2, 0.45), paint, [2.4, 3.7, 0], 1, [0, 0, -0.16]);
    s.add(soft(3, 1.4, 4.2, 0.4), 0x2a1a30, [-1, 3.1, 0]);
    s.add(soft(1, 2.8, 4.6, 0.45), trim, [-2.9, 4.2, 0], 1, [0, 0, 0.14]);
    s.add(hoop(0.75, 0.16, 14, 6), 0x20202a, [0.9, 4.3, 0], 1, [
      0,
      Math.PI / 2,
      0.5,
    ]);
    s.add(flat(rounded(2.6, 1, 0.3), 0.3, 0.1), CHROME, [4.05, 2.7, 0]);
    for (const z of [-1.9, 1.9]) {
      s.add(ball(10, 8), CHROME, [3.6, 3.2, z], [0.7, 0.7, 0.7]);
      glow.add(ball(10, 8), 0xfff0c0, [3.95, 3.2, z], [0.5, 0.52, 0.52]);
    }
    s.add(drum(0.16, 0.2, 7.6, 7), CHROME, [-3.7, 6.6, 0]);
    glow.add(ball(8, 6), 0x9fe8ff, [-3.7, 10.5, 0], 0.42);
  })();
  const { body } = plainGnome();
  return {
    ...car,
    body: weld([car.body, body.scale(0.92, 0.92, 0.92).translate(-1, 2.9, 0)]),
  };
};

/** A sheet over something about `r` wide and `high`, with a wavy hem. */
function sheetOf(
  s: Sculpt,
  high: number,
  r: number,
  paint: number | Tint,
  long = 1,
  waves = 7
) {
  const line: [number, number][] = [
    [r * 1.22, 0],
    [r * 1.06, high * 0.14],
    [r * 0.96, high * 0.36],
    [r * 0.88, high * 0.58],
    [r * 0.8, high * 0.74],
    [r * 0.64, high * 0.87],
    [r * 0.38, high * 0.96],
    [0.001, high],
  ];
  const g = bend(lathe(line, 40, 3), (v) => {
    const u = 1 - Math.min(1, v.y / (high * 0.75));
    const a = Math.atan2(v.z, v.x);
    const k = 1 + 0.17 * Math.max(0, u) ** 1.3 * Math.cos(a * waves);
    v.x *= k * long;
    v.z *= k;
    v.y += 0.09 * high * Math.max(0, u) ** 3 * Math.cos(a * waves + 1);
  });
  s.add(crease(g, 1.4), paint);
}
const eyes = (s: Sculpt, x: number, y: number, k = 1, gap = 0.95) => {
  for (const z of [-gap, gap]) {
    s.add(ball(12, 10), 0x15101c, [x, y, z], [0.36 * k, 0.78 * k, 0.52 * k]);
    s.add(
      ball(6, 5),
      0xffffff,
      [x + 0.28 * k, y + 0.34 * k, z - 0.14 * k],
      0.15 * k
    );
  }
};
const LINEN: Tint = (c, _x, y, _z, _nx, ny) =>
  c.set(0xf4f0ff).multiplyScalar(0.8 + 0.2 * Math.min(1, y / 5 + 0.3 * ny));

/** Three sorts of ghost: all of them worried. */
export const ghost = (kind: 1 | 2 | 3) =>
  fun(
    (s) => {
      sheetOf(s, 8, 2.7, LINEN, 1, 6 + kind);
      eyes(s, 2.05, 5.4, 1);
      // Mouths: an O, a wobble, and a gulp.
      if (kind === 2)
        s.add(ball(8, 6), 0x15101c, [2.45, 3.7, 0], [0.2, 0.24, 0.85]);
      else
        s.add(
          ball(10, 8),
          0x15101c,
          [2.4, 3.6, 0],
          [0.24, kind === 1 ? 0.72 : 0.42, 0.45]
        );
      for (const z of [-1, 1]) {
        s.add(
          ball(10, 8),
          LINEN,
          [1.1, kind === 3 ? 4.6 : 3.7, 2.55 * z],
          [0.75, 0.75, 1.15],
          [0.5 * z, 0, 0]
        );
        // Up go the eyebrows.
        s.add(soft(0.18, 0.2, 0.9, 0.08), 0x15101c, [1.95, 6.65, 0.95 * z], 1, [
          -0.45 * z,
          0,
          0,
        ]);
      }
      if (kind === 3) {
        s.add(crisp(drum(1.6, 1.6, 0.25, 18)), 0x2a1a3c, [0, 7.9, 0]);
        s.add(crisp(drum(1, 1.1, 1.7, 18)), 0x2a1a3c, [0, 8.8, 0]);
        s.add(crisp(drum(1.06, 1.08, 0.4, 18)), PINK, [0, 8.3, 0]);
      }
    },
    { cell: 0.7, grain: 0.02 },
    true
  );

/** The same at a glance; but it doesn't mind her one bit. */
export const stillSheet = (kind: "mop" | "hats" | "hoover") =>
  fun((s) => {
    sheetOf(s, kind === "hats" ? 9.4 : 8, 2.5, LINEN, 1, 8);
    eyes(s, 1.95, 5.3, 1);
    s.add(ball(8, 6), 0x15101c, [2.3, 3.7, 0], [0.2, 0.16, 0.7]);
    // Something is sticking up under there.
    if (kind === "mop") s.add(ball(10, 8), LINEN, [0, 8.2, 0], [0.6, 0.9, 0.6]);
    if (kind === "hats")
      for (const z of [-1, 1])
        s.add(ball(10, 8), LINEN, [0, 7.2, 2 * z], [0.9, 0.9, 1.1]);
    if (kind === "hoover")
      s.add(ball(10, 8), LINEN, [1.6, 0.9, 0], [2.4, 1, 1.8]);
  });

export const mop = fun((s) => {
  s.add(
    crisp(
      lathe(
        [
          [0, 0],
          [2, 0],
          [2.5, 3.4],
          [2.3, 3.4],
          [1.9, 0.4],
          [0, 0.4],
        ],
        20
      )
    ),
    metal(0x9fb0bd, 0.2)
  );
  s.add(drum(0.26, 0.26, 10, 8), 0xc98a4a, [0.3, 5.4, 0], 1, [0, 0, -0.1]);
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * TURN;
    s.add(
      limb(
        [
          [0.8, 10.6, 0],
          [0.8 + Math.cos(a) * 1.5, 10.4, Math.sin(a) * 1.5],
          [0.8 + Math.cos(a) * 2.1, 8.2, Math.sin(a) * 2.1],
        ],
        0.42,
        7,
        6
      ),
      i % 2 ? 0xfff4dc : 0xe6d8b8
    );
  }
});
export const hats = fun((s) => {
  s.add(drum(0.3, 0.4, 10, 10), 0x6a3a1c, [0, 5, 0]);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TURN + 0.4;
    s.add(
      limb(
        [
          [0, 0.9, 0],
          [Math.cos(a) * 1.4, 0.8, Math.sin(a) * 1.4],
          [Math.cos(a) * 2.1, 0.1, Math.sin(a) * 2.1],
        ],
        0.26,
        6,
        6
      ),
      0x6a3a1c
    );
    s.add(
      limb(
        [
          [0, 8, 0],
          [Math.cos(a) * 1.5, 8.2, Math.sin(a) * 1.5],
          [Math.cos(a) * 2, 9, Math.sin(a) * 2],
        ],
        0.2,
        6,
        6
      ),
      0x6a3a1c
    );
  }
  const top = (at: At, brim: number, r: number, h: number, hue: number) => {
    s.add(crisp(drum(brim, brim, 0.22, 20)), hue, at);
    s.add(crisp(drum(r, r * 0.92, h, 20)), hue, [at[0], at[1] + h / 2, at[2]]);
    s.add(crisp(drum(r * 1.05, r * 1.04, 0.35, 20)), CREAM, [
      at[0],
      at[1] + 0.35,
      at[2],
    ]);
  };
  top([0, 10, 0], 1.9, 1.15, 2.1, 0x2a1a3c);
  top([1.9, 9, 0.8], 1.5, 0.95, 0.9, RED);
  top([-1.8, 9, -0.8], 1.5, 0.95, 1, TEAL);
});
export const hoover = fun((s, glow) => {
  s.add(soft(4.6, 2.6, 3.6, 1.1), RED, [0, 1.9, 0]);
  s.add(soft(4.8, 0.5, 3.8, 0.2), 0x20202a, [0, 1.3, 0]);
  s.add(crisp(drum(1.2, 1.2, 0.5, 18)), 0x20202a, [-0.4, 3.3, 0]);
  s.add(
    limb(
      [
        [2, 2.4, 0],
        [3.8, 4.8, 0],
        [5.4, 4.4, 1.2],
        [5.6, 2.4, 2.4],
        [5.4, 0.7, 3],
      ],
      0.5,
      18,
      9
    ),
    0x3a3a48
  );
  s.add(soft(1.4, 0.8, 3.2, 0.3), 0x20202a, [5.5, 0.4, 3.4]);
  // It is having a rest.
  for (const z of [-0.75, 0.75])
    s.add(soft(0.2, 0.2, 0.9, 0.08), 0x20202a, [2.3, 2.3, z]);
  glow.add(ball(6, 5), 0x7dff9a, [-0.4, 3.65, 0], 0.32);
});

/** Over her: two eyes, and four wheels nobody is to mention. */
export const shroud = fun(
  (s) => {
    sheetOf(s, 8.4, 4.8, LINEN, 1.28, 9);
    eyes(s, 4.7, 5.2, 1.5, 1.7);
    s.add(ball(10, 8), 0x15101c, [5.45, 3.1, 0], [0.24, 0.6, 0.7]);
  },
  { cell: 0.9, grain: 0.02 },
  true
);
/** Very tall, very thin, and very well dressed. */
export const tallghost = fun((s) => {
  sheetOf(s, 23, 3, LINEN, 1, 7);
  s.add(ball(12, 10), LINEN, [0, 23, 0], [1.15, 1, 1.15]);
  eyes(s, 2.25, 17.2, 1.15, 0.95);
  s.add(hoop(0.95, 0.13, 20, 6), GOLD, [2.65, 17.2, 0.95], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(ball(8, 6), 0x15101c, [2.65, 15.1, 0], [0.2, 0.14, 0.7]);
  for (const z of [-1, 1])
    s.add(ball(10, 8), RED, [2.95, 13.2, 0.85 * z], [0.35, 0.65, 0.85]);
  s.add(ball(8, 6), RED, [3.1, 13.2, 0], 0.36);
});

export const table = fun((s, glow) => {
  s.add(crisp(drum(7.4, 7.4, 0.7, 36)), 0x7a3f1c, [0, 5.6, 0]);
  s.add(
    crisp(
      lathe(
        [
          [7.6, 5.95],
          [7.7, 4.4],
          [7.2, 3.4],
          [7.3, 4.6],
          [7.3, 5.9],
        ],
        36
      )
    ),
    stripes(9, PLUM, 0x7c43ac)
  );
  s.add(crisp(drum(7.3, 7.3, 0.12, 36)), 0x7c43ac, [0, 6, 0]);
  s.add(drum(2.6, 1, 0.9, 14), 0x5a2c12, [0, 0.45, 0]);
  s.add(drum(0.8, 0.6, 5, 12), 0x5a2c12, [0, 3, 0]);
  // Candles, in a thing for candles.
  s.add(drum(0.2, 0.2, 3, 8), BRASS, [0, 7.5, 0]);
  for (const x of [-1.8, 0, 1.8]) {
    s.add(drum(0.55, 0.65, 0.3, 10), BRASS, [0, 9, x]);
    s.add(drum(0.3, 0.3, 1.5, 9), CREAM, [0, 9.8, x]);
    glow.add(ball(8, 7), 0xffd070, [0, 11, x], [0.28, 0.6, 0.28]);
  }
  s.add(beam(0.3, 0.3, 4, { worn: 0.3 }), BRASS, [0, 8.8, 0]);
  for (const a of [0.6, 2.4, 4.1]) {
    s.add(crisp(drum(1.2, 1.4, 0.16, 18)), CREAM, [
      Math.cos(a) * 4.9,
      6.15,
      Math.sin(a) * 4.9,
    ]);
    s.add(
      ball(8, 6),
      PINK,
      [Math.cos(a) * 4.9, 6.6, Math.sin(a) * 4.9],
      [0.6, 0.5, 0.6]
    );
  }
});
export const clock = fun((s, glow) => {
  const WOOD = 0x6b2f1a;
  s.add(soft(4.6, 2, 6.6, 0.3), WOOD, [0, 1, 0]);
  s.add(soft(3.8, 13, 5, 0.3), WOOD, [0, 8, 0]);
  s.add(soft(4.4, 6, 6, 0.4), WOOD, [0, 16.6, 0]);
  s.add(ball(12, 8), GOLD, [0, 20.6, 0], 0.9);
  s.add(flat(rounded(2.8, 9, 0.4), 0.3, 0.1), 0x2a1218, [1.9, 7.6, 0]);
  s.add(crisp(drum(1, 1, 0.3, 18)), GOLD, [2.2, 5.6, 0.5], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  s.add(beam(0.2, 5, 0.25), GOLD, [2.1, 8.4, 0.25], 1, [0.1, 0, 0]);
  glow.add(crisp(drum(2.1, 2.1, 0.3, 28)), 0xb08a50, [2.2, 16.6, 0], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  s.add(beam(0.2, 1.8, 0.3), 0x15101c, [2.5, 17.3, 0]);
  s.add(beam(0.2, 0.3, 1.3), 0x15101c, [2.5, 16.6, 0.5]);
});
export const chest = fun((s, glow) => {
  s.add(soft(6, 3.4, 9, 0.4), 0x7a3f1c, [0, 1.8, 0]);
  s.add(
    bend(
      soft(6.2, 1.8, 9.2, 0.5),
      (v) => (v.y += 0.8 * (1 - (v.x / 3.1) ** 2))
    ),
    0x8f4f24,
    [0, 4.3, 0]
  );
  for (const z of [-3, 3]) s.add(soft(6.5, 5.4, 0.8, 0.15), BRASS, [0, 2.9, z]);
  s.add(soft(0.6, 1.6, 1.6, 0.2), BRASS, [3.1, 3.4, 0]);
  // Somebody lives in it.
  for (const z of [-0.6, 0.6])
    glow.add(ball(8, 6), 0xffe070, [3.05, 3.62, z + 2], [0.12, 0.26, 0.26]);
});

/** A big soft bear nobody has ever won. */
export const bear = fun((s) => {
  const FUR = 0xb06a34;
  const PALE = 0xf0cfa0;
  s.add(ball(16, 12), FUR, [0, 3.2, 0], [2.5, 2.8, 2.7]);
  s.add(ball(14, 10), PALE, [0.7, 3, 0], [2.05, 2.1, 1.9]);
  s.add(ball(16, 12), FUR, [0.4, 7.2, 0], [2.1, 1.95, 2.25]);
  s.add(ball(12, 9), PALE, [2, 6.8, 0], [0.95, 0.8, 1]);
  s.add(ball(8, 6), 0x20141c, [2.8, 7.2, 0], [0.32, 0.32, 0.45]);
  for (const z of [-1, 1]) {
    s.add(ball(8, 6), 0x20141c, [2.05, 7.95, 0.85 * z], 0.28);
    s.add(ball(10, 8), FUR, [0.1, 8.9, 1.65 * z], [0.55, 0.85, 0.85]);
    s.add(
      ball(10, 8),
      FUR,
      [1, 4.4, 2.6 * z],
      [1.5, 0.85, 0.95],
      [0, 0.4 * z, 0.4]
    );
    s.add(ball(10, 8), FUR, [2, 0.95, 1.5 * z], [1.75, 0.95, 0.95]);
    s.add(ball(8, 6), PALE, [3.6, 1, 1.5 * z], [0.22, 0.66, 0.66]);
    s.add(ball(8, 6), RED, [2, 5.4, 0.7 * z], [0.3, 0.55, 0.75]);
  }
});

/** A stall: counter, striped roof, and a row of whatever it is for. */
const booth = (s: Sculpt, glow: Sculpt, a: number, b: number) => {
  s.add(soft(6.5, 4.4, 13, 0.4), a, [0, 2.2, 0]);
  for (let i = -3; i <= 3; i += 1)
    s.add(soft(0.4, 4, 1.1, 0.15), i % 2 ? b : SUN, [3.3, 2.2, i * 1.85]);
  s.add(soft(7.6, 0.6, 14, 0.25), 0x8a4a24, [0.3, 4.6, 0]);
  s.add(soft(0.5, 9, 13, 0.2), 0x3a1c40, [-3, 6.5, 0]);
  for (const z of [-6.2, 6.2])
    for (const x of [-3, 3]) s.add(drum(0.3, 0.3, 11, 8), CREAM, [x, 6, z]);
  // The roof, in slices, with a scalloped front.
  for (let i = 0; i < 8; i += 1) {
    const z = (i - 3.5) * 1.9;
    const hue = i % 2 ? b : CREAM;
    s.add(soft(5.4, 0.5, 1.92, 0.12), hue, [2.1, 12.4, z], 1, [0, 0, -0.45]);
    s.add(soft(5.4, 0.5, 1.92, 0.12), hue, [-2.4, 12.4, z], 1, [0, 0, 0.45]);
    s.add(ball(8, 6), hue, [4.5, 11, z], [0.22, 0.95, 0.95]);
    glow.add(ball(6, 5), i % 2 ? 0xffd890 : 0xff9ac8, [4.75, 9.9, z], 0.32);
  }
};
export const stall = fun((s, glow) => {
  booth(s, glow, PLUM, TEAL);
  for (let i = -2; i <= 2; i += 1) {
    s.add(
      ball(12, 9),
      [SUN, PINK, TEAL, RED, SUN][i + 2],
      [-1.4, 6.6, i * 2.4],
      1.05
    );
    s.add(
      ball(10, 8),
      [PINK, TEAL, SUN, PINK, RED][i + 2],
      [-2, 9.2, i * 2.4],
      0.95
    );
  }
});
/** Candyfloss: far too much of it. */
export const candystall = fun((s, glow) => {
  booth(s, glow, PINK, RED);
  s.add(
    crisp(
      lathe(
        [
          [0, 0],
          [1.6, 0],
          [2.6, 1.8],
          [2.4, 1.9],
          [1.4, 0.4],
          [0, 0.4],
        ],
        22
      )
    ),
    CHROME,
    [0, 4.9, -2.6]
  );
  for (const [x, y, z, r, hue] of [
    [0, 7, -2.6, 1.7, 0xffa6d2],
    [0.4, 7, 2, 1.25, 0xa8ddff],
    [0.4, 7, 4.8, 1.35, 0xffa6d2],
  ] as const)
    floss(s, [x, y, z], r, hue);
  s.add(drum(0.12, 0.12, 2.4, 6), CREAM, [0.4, 5.6, 2]);
  s.add(drum(0.12, 0.12, 2.4, 6), CREAM, [0.4, 5.6, 4.8]);
  // The big one on the roof.
  s.add(drum(1.4, 0.4, 5, 14), CREAM, [0, 15, 0], [1, -1, 1]);
  floss(s, [0, 19.4, 0], 4, 0xff9acb);
});
export function floss(s: Sculpt, [x, y, z]: At, r: number, hue: number) {
  const puff: Tint = (c, _x, _y, _z, _nx, ny) =>
    c.set(hue).multiplyScalar(0.86 + 0.16 * ny);
  s.add(ball(14, 10), puff, [x, y, z], r * 0.86);
  for (let i = 0; i < 9; i += 1) {
    const h = 1 - (2 * (i + 0.5)) / 9;
    const a = i * 2.4;
    const w = Math.sqrt(1 - h * h);
    s.add(
      ball(10, 8),
      puff,
      [
        x + Math.cos(a) * w * r * 0.55,
        y + h * r * 0.6,
        z + Math.sin(a) * w * r * 0.55,
      ],
      r * 0.56
    );
  }
}

/** Fair pearls: a coin with a hole nobody has explained. */
export const token = fun(
  (s) => {
    s.add(crisp(drum(1.25, 1.25, 0.34, 22)), GOLD, [0, 0, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(hoop(1.2, 0.2, 22, 6), BRASS, [0, 0, 0], 1, [0, Math.PI / 2, 0]);
    s.add(ball(8, 6), RED, [0, 0, 0], [0.3, 0.45, 0.45]);
  },
  {},
  true
);
