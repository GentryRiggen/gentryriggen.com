import { Color, Vector3 } from "three";
import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  crisp,
  drum,
  eye,
  fade,
  hoop,
  lathe,
  limb,
  metal,
  patchy,
  BRASS,
  CHROME,
  GOLD,
  type At,
  type Sculpt,
  type Tint,
} from "../../models/kit";
import {
  button,
  fun,
  mould,
  slab as flat,
  soft,
  starShape,
} from "../../toys/bits";
import { buildFun, buildToy } from "../../toys";
import { plainGnome, weld } from "../gear";
import type { LandModel } from "../types";

/** What stands about in the park, and who. Feet at y = 0, facing +x. */

export const HUE = {
  red: 0xd3202c,
  cream: 0xfff3dc,
  white: 0xfaf8f0,
  teal: 0x0b8f8a,
  navy: 0x16324a,
  blue: 0x2a6fc0,
  yellow: 0xffc21e,
  orange: 0xf2691a,
  pink: 0xef4c8b,
  wood: 0x9a5f2c,
  dark: 0x14181e,
} as const;
const { red, cream, white, teal, navy, blue, yellow, orange, pink, dark } = HUE;
const BIG = { cell: 1.6, grain: 0.06 };

/** `a` and `b` by turns, `wide` each, along x, y or z. */
export const bands =
  (a: number, b: number, wide: number, axis: 0 | 1 | 2 = 1): Tint =>
  (c, x, y, z) =>
    c.set(Math.floor([x, y, z][axis] / wide + 1000.001) % 2 === 0 ? a : b);
/** Round a thing that stands, in `n` pairs. */
export const wedges =
  (a: number, b: number, n: number): Tint =>
  (c, x, _y, z) =>
    c.set(Math.sin(Math.atan2(z, x) * n) > 0 ? a : b);

/** A striped bar across z, in `n` pieces: paint is by the corner, so each
 *  stripe is its own. */
export function bar(
  s: Sculpt,
  long: number,
  high: number,
  wide: number,
  n: number,
  a: number,
  b: number,
  at: At
): void {
  for (let i = 0; i < n; i += 1)
    s.add(
      soft(long, high, wide / n + 0.02, Math.min(0.12, high / 6)),
      i % 2 ? b : a,
      [at[0], at[1], at[2] + ((i + 0.5) / n - 0.5) * wide]
    );
}
/** Fat, soft and rounder than a box. */
export const bun = (n = 16, m = 11, low = -0.75) =>
  mould(ball(n, m), (v) => v.set(v.x, Math.max(low, v.y), v.z));

// ---- The cup

/** What it stands on. The cup itself is gold, and drawn as gold. */
const trophy = fun((s) => {
  const flat8 = (a: number, b: number, h: number) =>
    crisp(drum(a, b, h, 8)).rotateY(Math.PI / 8);
  s.add(flat8(10.6, 12.6, 9), 0x6b2f16, [0, 6.4, 0]);
  s.add(flat8(13.4, 14, 2), navy, [0, 1, 0]);
  s.add(flat8(11.4, 11.4, 1.2), 0x4a1e0e, [0, 11.4, 0]);
  s.add(soft(0.6, 4.4, 8.4, 0.3), GOLD, [10.8, 6.6, 0], 1, [0, 0, 0.2]);
}, BIG);
export const cup = fun((s) => {
  s.add(
    lathe(
      [
        [0, 0],
        [8.6, 0],
        [8.4, 1.4],
        [4.6, 3],
        [2.2, 6],
        [1.8, 9],
        [3.2, 10.4],
        [1.9, 12],
        [2.6, 14],
        [8.6, 18],
        [12.4, 24],
        [13.8, 32],
        [14, 39],
        [15.2, 40],
        [15, 41.2],
        [13, 41],
        [12.4, 34],
        [0, 24],
      ],
      36
    ),
    0xffc42e,
    [0, 12, 0]
  );
  for (const k of [-1, 1])
    s.add(
      limb(
        [
          [0, 49, k * 13.6],
          [0, 51.5, k * 19],
          [0, 46, k * 24],
          [0, 38, k * 22],
          [0, 33, k * 15],
          [0, 32.4, k * 10.4],
        ],
        1.15,
        28,
        9
      ),
      0xffc42e
    );
  s.add(flat(starShape(5.4), 1.2, 0.3), 0xffc42e, [14, 42, 0], 1, [0, 0, -0.1]);
}, BIG);
/** Asleep in it. He won it fair and square. */
export const cupduck = fun((s) => {
  s.add(bun(18, 12), 0xffc814, [0, 0, 0], [11.6, 6, 11.6]);
  s.add(ball(18, 12), 0xffc814, [5.5, 6.8, 2], 5);
  s.add(bun(), orange, [10.6, 5.8, 3.4], [2.6, 0.8, 2.4], [0, -0.3, -0.2]);
  for (const z of [-0.4, 3.4])
    s.add(
      hoop(0.9, 0.24, 10, 5, 3.2)
        .rotateZ(Math.PI)
        .rotateY(Math.PI / 2),
      dark,
      [10, 8, z + 1]
    );
  s.add(ball(14, 8), 0xf2b20c, [-1, 2.4, 10], [6, 3, 2.4], [0.3, 0.2, 0]);
}, BIG);

// ---- Ducks and gnomes with jobs

/** The big one. He is not talking to anybody. */
export const sulker = fun(
  (s) => {
    const [Y, Y2] = [0xffd21c, 0xf7b50c];
    s.add(
      mould(ball(30, 20), (v) => {
        const tail = Math.max(0, -v.x - 0.3);
        v.set(
          v.x * 10.6,
          Math.max(-0.82, v.y) * 7 + tail * tail * 9,
          v.z * (10 - 3 * tail)
        );
      }),
      Y,
      [0, 5.8, 0]
    );
    s.add(ball(26, 18), Y, [2.6, 14, 0], [5.3, 4.9, 5.4]);
    // Cheeks: he is holding something back.
    for (const z of [-1, 1]) {
      s.add(ball(12, 9), 0xff9f5a, [5.8, 12.6, z * 3.3], [1.5, 1.3, 1.5]);
      eye(s, [6.5, 15, z * 2.2], 1.35, [0, -z * 0.18, 0], white);
      // Lids half down, and a brow that means it.
      s.add(
        bun(14, 8, -0.1),
        Y2,
        [6.5, 15.35, z * 2.2],
        [1.5, 1.35, 1.5],
        [z * 0.26, 0, -0.12]
      );
      s.add(soft(0.8, 0.75, 3.2, 0.3), 0x6b3a08, [7.7, 16.6, z * 2.1], 1, [
        z * 0.42,
        0,
        0,
      ]);
      // Wings folded across his front, like arms.
      s.add(
        mould(ball(16, 9), (v) =>
          v.set(v.x * 1.5 + v.z * v.z * -2.4 * 0.4, v.y * 2.3, v.z * 5.4)
        ),
        Y2,
        [10, 8.2 + z * 0.8, z * 3.4],
        1,
        [z * 0.24, -z * 0.5, 0]
      );
      s.add(bun(12, 7, -0.3), orange, [5.6, 0.7, z * 4.4], [4.2, 1, 2.6]);
    }
    s.add(bun(16, 9), 0xf0590f, [8.2, 13.1, 0], [2.7, 0.95, 2.7], [0, 0, -0.1]);
    // His belt, and the knot in it.
    s.add(
      lathe(
        [
          [10.3, -1.5],
          [11, -1.2],
          [11.1, 1.2],
          [10.4, 1.5],
        ],
        34
      ),
      navy,
      [0, 4.3, 0],
      [1, 1, 0.95]
    );
    for (const z of [-3, -1.5, 0, 1.5, 3])
      s.add(soft(0.6, 3.6, 0.9, 0.2), red, [10.4, 1.9, z], 1, [0, 0, 0.12]);
    s.add(ball(12, 9), 0x1a1410, [-0.6, 18.4, 0], [1.9, 1.5, 1.7]);
    s.add(ball(12, 8), 0x1a1410, [0.8, 18.2, 0], [3, 0.9, 2.6]);
    s.add(hoop(1.2, 0.26, 12, 6), red, [0.6, 18.7, 0], 1, [
      0,
      Math.PI / 2,
      0.3,
    ]);
  },
  { cell: 1, grain: 0.05 }
);
/** The bottom of his bill, for when he can't help it. */
export const jaw = fun(
  (s) => {
    s.add(bun(14, 8), 0xd3440a, [1.6, 0, 0], [2.4, 0.7, 2.3]);
    s.add(ball(10, 7), 0x8a1a1a, [1.3, 0.55, 0], [1.9, 0.4, 1.8]);
  },
  { grain: 0.03 },
  true
);

const wear = (
  build: (s: Sculpt) => void,
  body = plainGnome().body
): LandModel => ({
  body: weld([body, fun(build, { grain: 0.04 }, true)().body]),
});
/** A whistle, a card, and no idea. */
export const referee = (): LandModel =>
  wear((s) => {
    s.add(
      crisp(
        lathe(
          [
            [1.1, 0.5],
            [1.28, 1.2],
            [1.24, 1.5],
            [1.06, 2.1],
          ],
          16
        )
      ),
      wedges(dark, white, 6)
    );
    s.add(
      limb(
        [
          [0, 1.9, -1],
          [0.3, 3, -1.8],
          [0.3, 4.4, -1.9],
        ],
        0.3,
        6,
        6
      ),
      dark
    );
    s.add(soft(0.12, 1.3, 0.95, 0.05), red, [0.3, 5.3, -1.9]);
    s.add(drum(0.2, 0.2, 0.5, 8), GOLD, [1.2, 2.75, 0], 1, [Math.PI / 2, 0, 0]);
  });
/** A clipboard, and a loudhailer as big as he is. */
const coach = (): LandModel =>
  wear((s) => {
    s.add(
      lathe(
        [
          [0.25, 0],
          [0.4, 0.8],
          [1.2, 2.4],
          [1.35, 2.5],
          [1, 2.2],
          [0, 0.8],
        ],
        14
      ),
      (c, _x, y) => c.set(y > 2.2 ? white : orange),
      [1.2, 2.8, 0],
      1,
      [0, 0, -Math.PI / 2 + 0.15]
    );
    s.add(
      limb(
        [
          [0, 1.9, 1],
          [1, 2.1, 1.3],
          [1.9, 2.5, 0.4],
        ],
        0.28,
        6,
        6
      ),
      blue
    );
  });

// ---- Kit

/** 14 across and 6 up to the top of its bar: scale it to the height. */
export const hurdle = fun(
  (s) => {
    for (const z of [-1, 1]) {
      s.add(soft(0.55, 5.4, 0.55, 0.14), CHROME, [0, 2.7, z * 6]);
      s.add(soft(4.4, 0.6, 0.7, 0.18), CHROME, [-1.5, 0.3, z * 6]);
      s.add(ball(8, 6), red, [-3.7, 0.4, z * 6], 0.55);
    }
    bar(s, 0.62, 1.6, 14, 7, white, red, [0.1, 5.2, 0]);
  },
  { grain: 0.04 }
);
/** Two eyes on stalks, to go along the top of something that hasn't any. */
export const peepers = fun(
  (s) => {
    for (const z of [-1, 1]) {
      s.add(drum(0.22, 0.26, 1.1, 8), dark, [0, 0.4, z * 1.35]);
      eye(s, [0, 1.75, z * 1.35], 1.25, [0, -z * 0.12, 0], white);
      s.add(soft(0.5, 0.42, 1.9, 0.18), dark, [0.7, 3.2, z * 1.35], 1, [
        -z * 0.3,
        0,
        0,
      ]);
    }
  },
  { grain: 0.03 },
  true
);
/** A running shoe, its ankle at 0. */
export const shoe = fun(
  (s) => {
    s.add(
      mould(ball(12, 8), (v) =>
        v.set(v.x * 1.6 + 0.5, Math.max(-0.6, v.y) * (0.9 - 0.25 * v.x), v.z)
      ),
      red,
      [0, 0, 0],
      [1, 1, 0.85]
    );
    s.add(soft(3.4, 0.42, 1.75, 0.18), white, [0.5, -0.72, 0]);
    s.add(drum(0.62, 0.66, 0.9, 10), white, [-0.35, 0.8, 0]);
    s.add(soft(1, 0.16, 1, 0.06), white, [0.9, 0.62, 0], 1, [0, 0, -0.35]);
  },
  { grain: 0.03 },
  true
);
/** A leg from 0 to 1 up y, about 1 thick: stripy socks, all the way up. */
export const shin = fun(
  (s) => {
    s.add(drum(0.5, 0.5, 1, 10), bands(white, blue, 0.17), [0, 0.5, 0]);
    s.add(ball(10, 6), white, [0, 1, 0], [0.5, 0.12, 0.5]);
  },
  { grain: 0 },
  true
);

const crashmat = fun((s) => {
  s.add(soft(17, 2.6, 13, 0.7), blue, [0, 1.35, 0]);
  s.add(soft(16, 0.8, 12, 0.35), 0x5aa2ea, [0, 2.7, 0]);
  s.add(
    flat(starShape(3.6), 0.3, 0.05).rotateZ(Math.PI / 2),
    yellow,
    [0, 3.15, 0]
  );
  for (const z of [-1, 1])
    s.add(
      limb(
        [
          [-2, 1.6, z * 6.4],
          [0, 1, z * 7.4],
          [2, 1.6, z * 6.4],
        ],
        0.25
      ),
      cream
    );
});

/** Very high, and nobody measured anything. The boards look along +x. */
const tower = fun((s) => {
  const H = 76;
  const hues = [red, cream, teal, yellow, pink, cream, blue];
  const lean = (y: number) => 1.6 * Math.sin(y * 0.09);
  for (let i = 0; i < 7; i += 1) {
    const y = (i * H) / 7;
    const y1 = y + H / 7;
    const r = 5.4 - i * 0.32;
    for (const [x, z] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ])
      s.strut(
        [x * r + lean(y), y, z * r],
        [x * (r - 0.32) + lean(y1), y1, z * (r - 0.32)],
        0.8,
        0.8,
        hues[i]
      );
    for (const k of [-1, 1]) {
      s.strut(
        [r + lean(y), y + 1, k * r],
        [r - 0.3 + lean(y1), y1 - 1, -k * r],
        0.4,
        0.4,
        white
      );
      s.strut(
        [-r + lean(y), y + 1, k * r],
        [-r + 0.3 + lean(y1), y1 - 1, -k * r],
        0.4,
        0.4,
        white
      );
    }
    s.add(soft(r * 2 + 2, 0.8, r * 2 + 2, 0.25), navy, [lean(y1), y1, 0]);
    // A board at every floor, each more foolish than the last.
    if (i > 0) {
      const long = 7 + i * 1.7;
      s.add(
        soft(long, 0.55, 3.4, 0.2),
        i % 2 ? white : cream,
        [lean(y1) + r + long / 2 - 1, y1 + 0.7, (i % 3) - 1],
        1,
        [0, (i % 3) * 0.12 - 0.1, 0]
      );
    }
  }
  // The ladder, up the back.
  for (const z of [-1, 1])
    s.strut([-7.2, 0, z], [-5.4 + lean(H), H + 3, z], 0.3, 0.3, CHROME);
  for (let y = 2; y < H; y += 3)
    s.strut(
      [-7.2 + y * 0.03, y, -1],
      [-7.2 + y * 0.03, y, 1],
      0.24,
      0.24,
      CHROME
    );
  // And somebody who has just looked down.
  const x = lean(H) + 12;
  s.within([x, H + 1.2, 0], [0, 0, 0], () => {
    s.add(bun(14, 10), 0xffc814, [0, 1.5, 0], [2.6, 1.8, 2]);
    s.add(ball(14, 10), 0xffc814, [1.2, 4.3, 0], 1.6);
    s.add(bun(10, 6), orange, [2.8, 3.9, 0], [1, 0.35, 0.9]);
    eye(s, [2.4, 5, -0.6], 0.55, [0, 0, -0.5], white);
    eye(s, [2.4, 5, 0.6], 0.55, [0, 0, -0.5], white);
    s.add(hoop(2.5, 0.75, 18, 8), wedges(red, white, 4), [0, 1.7, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
}, BIG);

/** A windmill with a road through it, all but the sails. Its door is towards
 *  +x, and 15 across. */
const windmill = fun((s) => {
  const wall = patchy(0xfffaf0, 0xf2e4c8, 5);
  for (const z of [-1, 1]) {
    s.add(soft(21, 14, 5.5, 0.8), wall, [0, 7, z * 10.4]);
    s.add(soft(22, 2.2, 6.6, 0.6), 0x8c94a0, [0, 1.1, z * 10.4]);
    // A window each, with a box of something red.
    s.add(soft(0.5, 4, 3, 0.2), navy, [10.5, 8.6, z * 10.4]);
    s.add(soft(1.4, 1.1, 3.8, 0.3), 0x7a4218, [11, 6.2, z * 10.4]);
    for (const k of [-1, 0, 1])
      s.add(ball(7, 5), red, [11.3, 7, z * 10.4 + k * 1.1], 0.7);
  }
  // Over the door, round-topped.
  s.add(
    crisp(
      lathe(
        [
          [0, 13],
          [13.6, 13],
          [13.8, 14.5],
          [12.4, 15.4],
          [8.6, 33],
          [9.6, 33.6],
          [9.4, 34.8],
          [0, 35],
        ],
        10
      )
    ),
    (c, x, y, z, nx, ny, nz) =>
      y < 15 || y > 33 ? c.set(teal) : wall(c, x, y, z, nx, ny, nz)
  );
  s.add(
    mould(ball(20, 10), (v) =>
      v.set(v.x * 9.4, Math.max(0, v.y) * 8, v.z * 9.4)
    ),
    red,
    [0, 34.6, 0]
  );
  s.add(ball(10, 8), GOLD, [0, 43.2, 0], 1.1);
  s.add(soft(0.5, 5, 4, 0.2), navy, [10, 24, 0], 1, [0, 0, 0.22]);
  // The way through is painted, so that it can be seen.
  s.add(
    hoop(7.6, 0.7, 20, 7, Math.PI).rotateY(Math.PI / 2),
    yellow,
    [10.9, 6.2, 0]
  );
  for (const z of [-1, 1])
    s.add(soft(1.4, 6.4, 1.4, 0.3), yellow, [10.9, 3.2, z * 7.6]);
  s.add(drum(1.1, 1.4, 6, 12), 0x7a4218, [11.4, 27, 0], 1, [
    0,
    0,
    -Math.PI / 2,
  ]);
}, BIG);
/** Its four sails, about their hub, one of them straight down. */
export const sails = fun(
  (s) => {
    s.add(ball(14, 9), GOLD, [0.6, 0, 0], [1.6, 2, 2]);
    for (let i = 0; i < 4; i += 1)
      s.within([0, 0, 0], [(i * TURN) / 4, 0, 0], () => {
        s.add(soft(0.9, 24, 1, 0.25), 0x7a4218, [0, -12, 0]);
        s.add(
          soft(0.5, 18, 5.6, 0.2),
          i % 2 ? white : red,
          [0.4, -14.6, 3],
          1,
          [0, 0.14, 0]
        );
        for (const y of [-7, -11, -15, -19, -22.4])
          s.add(
            soft(0.9, 0.5, 6, 0.15),
            0x9a5f2c,
            [0.5, y, 3],
            1,
            [0, 0.14, 0]
          );
      });
  },
  BIG,
  true
);

/** Still going, bless it: along +x. */
export const snail = fun(
  (s) => {
    const BODY = fade(0, 0x8a6a48, 3, 0xd9b98a);
    s.add(
      limb(
        [
          [-5.4, 0.3, 0],
          [-2, 0.8, 0],
          [2, 0.9, 0],
          [4.2, 1.8, 0],
          [4.8, 3.8, 0],
        ],
        (u) => 0.3 + 1.1 * Math.sin(Math.min(1, u * 1.25) * 2.2),
        18,
        10
      ),
      BODY
    );
    for (let i = 0; i < 4; i += 1)
      s.add(
        hoop(2.9 - i * 0.78, 1.05 - i * 0.2, 26 - i * 4, 9),
        i % 2 ? 0xffb03a : 0xd8480f,
        [-1.1 + i * 0.14, 4.1 - i * 0.12, 0],
        [1, 1, 1.5 + i * 0.36]
      );
    for (const z of [-1, 1]) {
      s.add(
        limb(
          [
            [5, 4.4, z * 0.5],
            [5.5, 6, z * 1],
          ],
          0.2,
          4,
          6
        ),
        0xd9b98a
      );
      eye(s, [5.6, 6.5, z * 1.05], 0.72, [0, 0, 0], white);
    }
    // A sweatband.
    s.add(hoop(1.2, 0.34, 16, 6).rotateX(Math.PI / 2), red, [4.8, 4, 0]);
    s.add(soft(1.9, 1.5, 0.2, 0.08), white, [1.6, 2.2, 1.45], 1, [0.2, 0, 0]);
    s.add(soft(1.9, 1.5, 0.2, 0.08), white, [1.6, 2.2, -1.45], 1, [-0.2, 0, 0]);
  },
  { grain: 0.05 }
);

/** Black and white, 6 in radius. */
export const football = fun(
  (s) => {
    const t = (1 + Math.sqrt(5)) / 2;
    const tips: At[] = [];
    for (const a of [-1, 1])
      for (const b of [-t, t]) tips.push([0, a, b], [a, b, 0], [b, 0, a]);
    s.add(ball(30, 20), white, [0, 0, 0], 6);
    const [up, at] = [new Vector3(), new Vector3()];
    for (const p of tips) {
      up.set(...p).normalize();
      at.copy(up).multiplyScalar(5.62);
      s.stand(crisp(button(2.05, 0.46, 5)), 0x15171c, at.toArray() as At, up);
    }
  },
  { grain: 0.04 },
  true
);

/** A lamp on a stalk, taller than the stand. */
export const floodlight = fun((s, glow) => {
  s.strut([0, 0, 0], [-4, 104, 0], 2.4, 2.4, 0x4a5a6a, {
    taper: (u) => 1 - 0.5 * u,
  });
  s.within([-3, 108, 0], [0, 0, -0.42], () => {
    s.add(soft(2, 13, 24, 0.5), navy);
    for (const y of [-4, 0, 4])
      for (const z of [-9, -4.5, 0, 4.5, 9]) {
        s.add(drum(1.9, 1.6, 0.8, 10), CHROME, [1.2, y, z], 1, [
          0,
          0,
          -Math.PI / 2,
        ]);
        glow.add(ball(8, 5), 0xfff1c4, [-1.4 + 3, y, z], [0.5, 1.5, 1.5]);
      }
  });
}, BIG);

/** Round and neat, like a toy one. */
export const tree = fun((s) => {
  s.add(drum(1.1, 1.7, 9, 8), 0x7a4a22, [0, 4.5, 0]);
  const leaf: Tint = (c, x, y, z, _nx, ny) =>
    c
      .set(0x2f6b22)
      .lerp(LEAF.set(0x74b23a), 0.5 + 0.5 * ny + 0.01 * (x + y + z));
  s.add(ball(12, 9), leaf, [0, 14, 0], [7, 8, 7]);
  s.add(ball(10, 7), leaf, [3.4, 10.6, 3], [4.6, 4.4, 4.6]);
  s.add(ball(10, 7), leaf, [-3, 11, -3.4], [4.4, 4.2, 4.4]);
}, BIG);
const LEAF = new Color();

/** Blown up, and full: 10 across the middle of its rim. */
export const pool = fun((s) => {
  for (const [y, hue, hue2] of [
    [1.1, pink, 0xff86b4],
    [2.9, yellow, 0xffe27a],
    [4.6, blue, 0x6fb4f0],
  ] as const)
    s.add(hoop(10, 1.15, 40, 10).rotateX(Math.PI / 2), wedges(hue, hue2, 8), [
      0,
      y,
      0,
    ]);
  s.add(drum(9.6, 9.6, 0.3, 32), 0x2f8fd0, [0, 0.4, 0]);
});
export const poolwater = fun(
  (s) => {
    s.add(drum(9.5, 9.5, 0.3, 32), (c, x, _y, z) =>
      c.set(Math.sin(x * 0.9 + Math.sin(z * 0.7)) > 0.72 ? 0xc9f4ff : 0x35b6e8)
    );
  },
  { grain: 0 },
  true
);

/** The pin: 8.7 high, with its face towards -x. */
export const pin = (isLaughing: boolean) =>
  fun(
    (s) => {
      s.add(
        lathe(
          [
            [0, 0],
            [1.1, 0],
            [1.3, 0.3],
            [2, 2.6],
            [1.96, 3.6],
            [1.2, 5.6],
            [1.05, 6.2],
            [1.4, 7.3],
            [1.28, 8.1],
            [0.7, 8.6],
            [0, 8.7],
          ],
          22
        ),
        (c, _x, y) =>
          c.set((y > 5.35 && y < 5.75) || (y > 6.05 && y < 6.45) ? red : white)
      );
      s.within([0, 0, 0], [0, Math.PI, 0], () => {
        for (const z of [-1, 1]) {
          if (isLaughing)
            s.add(hoop(0.42, 0.13, 9, 5, 3.3).rotateY(Math.PI / 2), dark, [
              1.95,
              3.9,
              z * 0.72,
            ]);
          else {
            eye(s, [1.62, 4.1, z * 0.68], 0.55, [0, -z * 0.1, 0], white);
            s.add(soft(0.24, 0.24, 1, 0.08), dark, [1.9, 4.95, z * 0.7], 1, [
              -z * 0.3,
              0,
              0,
            ]);
          }
          s.add(ball(8, 5), 0xff9a8a, [1.72, 3, z * 1.05], [0.2, 0.3, 0.42]);
          // Two arms, for holding its sides.
          s.add(
            limb(
              isLaughing
                ? [
                    [0, 3.2, z * 1.9],
                    [0.8, 2.6, z * 2.9],
                    [1.7, 2, z * 1.3],
                  ]
                : [
                    [0, 3.2, z * 1.9],
                    [0.2, 2.2, z * 2.6],
                    [0.7, 1.4, z * 2.3],
                  ],
              0.26,
              7,
              6
            ),
            white
          );
          s.add(
            ball(8, 6),
            red,
            isLaughing ? [1.9, 2, z * 1.1] : [0.8, 1.2, z * 2.3],
            0.45
          );
        }
        if (isLaughing) {
          s.add(ball(12, 8), 0x6a0f14, [1.72, 2.7, 0], [0.4, 0.72, 0.7]);
          s.add(ball(8, 6), 0xff7a8a, [1.98, 2.35, 0], [0.24, 0.3, 0.42]);
        } else s.add(ball(9, 6), 0x6a0f14, [1.88, 2.95, 0], [0.2, 0.26, 0.24]);
      });
    },
    { cell: 0.4, grain: 0.03 }
  );

export const goal = buildFun.goal;
export const toyduck = (): LandModel => {
  const { body } = buildToy.duck();
  body.computeBoundingBox();
  return { body: body.translate(0, -body.boundingBox!.min.y, 0) };
};

export const parkModels: Readonly<Record<string, () => LandModel>> = {
  trophy,
  tower,
  windmill,
  goal,
  crashmat,
  sulker,
  referee,
  coach,
  hurdle,
};
export { BIG, BRASS, metal, teal, cream };
