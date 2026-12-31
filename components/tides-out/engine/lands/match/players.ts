import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  crisp,
  drum,
  eye,
  hoop,
  lathe,
  limb,
  metal,
  patchy,
  CHROME,
  GOLD,
  type At,
} from "../../models/kit";
import { fun, mould, slab as flat, soft } from "../../toys/bits";
import { BIG, bands, bar, bun, HUE, wedges } from "./models";

/** Who is in the levels, and what they brought. */

const { red, cream, white, teal, navy, blue, yellow, orange, pink, dark } = HUE;
const SKIN = 0xe8562f;

/** The goalkeeper, all but his arms: his middle is at 0, 7 above the grass. */
export const keeper = fun(
  (s) => {
    const spots = patchy(SKIN, 0xf07a3c, 3.4, 0.05);
    s.add(
      mould(ball(28, 20), (v) => {
        const up = Math.max(0, v.y);
        v.set(
          v.x * (5 + 1.4 * up) - 1.2 * up,
          v.y * (v.y > 0 ? 9.6 : 4.6),
          v.z * (5.4 + 1.6 * up)
        );
      }),
      spots
    );
    // Eyes half shut: he has seen better.
    for (const z of [-1, 1]) {
      eye(s, [4.7, 2.2, z * 2.5], 1.9, [0, -z * 0.12, 0], white);
      s.add(
        bun(16, 9, 0),
        0xc43c1c,
        [4.7, 2.5, z * 2.5],
        [2.08, 1.8, 2.08],
        [z * 0.16, 0, -0.2]
      );
      s.add(soft(0.9, 0.8, 3.6, 0.3), 0x5a1408, [6.3, 5, z * 2.5], 1, [
        -z * 0.28,
        0,
        0,
      ]);
    }
    // Very pleased with himself.
    s.add(
      limb(
        [
          [5.2, -1.2, -2],
          [5.7, -1.9, -0.6],
          [5.6, -1.8, 1],
          [4.9, -0.6, 2.4],
        ],
        0.36,
        10,
        6
      ),
      0x5a1408
    );
    // His cap.
    s.add(
      mould(ball(22, 10), (v) =>
        v.set(v.x * 5, Math.max(0, v.y) * 3.4, v.z * 5.2)
      ),
      wedges(teal, 0x0f6f8a, 4),
      [-1.2, 7.4, 0],
      1,
      [0, 0, 0.12]
    );
    s.add(
      flat(
        Array.from({ length: 13 }, (_, i): [number, number] => {
          const a = (i / 12) * Math.PI;
          return [Math.cos(a) * 4.4, Math.sin(a) * 4.4];
        }),
        0.5,
        0.12
      )
        .rotateZ(-Math.PI / 2)
        .rotateY(0),
      0x0a4a5c,
      [2.8, 7.6, 0],
      1,
      [0, 0, -0.1]
    );
    s.add(ball(8, 6), yellow, [-1.5, 10.9, 0], 0.6);
  },
  { cell: 1, grain: 0.05 },
  true
);
/** One of eight, reaching along +x from its wrist. */
export const glove = fun(
  (s) => {
    s.add(drum(1, 1.1, 1, 12), white, [0.2, 0, 0], 1, [0, 0, Math.PI / 2]);
    s.add(soft(1.5, 2.3, 2.4, 0.6), yellow, [1.6, 0, 0]);
    for (const z of [-0.85, 0, 0.85])
      s.add(
        limb(
          [
            [2.1, 0.2, z],
            [3.6, 0.3, z * 1.25],
          ],
          0.46,
          3,
          7
        ),
        yellow
      );
    s.add(
      limb(
        [
          [1.3, 0.9, 0],
          [2, 2, -0.2],
        ],
        0.44,
        3,
        7
      ),
      yellow
    );
    s.add(soft(1, 0.3, 1.5, 0.1), dark, [1.6, -1.1, 0]);
  },
  { grain: 0.03 },
  true
);
/** Dizzy stars and all that: what his eyes do when he is flat out. */
export const dizzy = fun(
  (s) => {
    for (const z of [-1, 1])
      for (const t of [-1, 1])
        s.add(soft(0.5, 0.62, 2.8, 0.2), dark, [6.5, 2.3, z * 2.5], 1, [
          t * 0.78,
          0,
          0,
        ]);
  },
  { grain: 0 },
  true
);

/** A house, on a running track, with a hurdle's bar across it. The way
 *  through goes along x. */
export const house = fun((s, glow) => {
  const [LONG, WIDE, TALL] = [20, 30, 24];
  const wall = patchy(0xf6d9a8, 0xeec78c, 4);
  for (const z of [-1, 1])
    s.add(soft(LONG, 17, 6.5, 0.5), wall, [0, 8.5, z * (WIDE / 2 - 3.2)]);
  s.add(soft(LONG, TALL - 16, WIDE, 0.5), wall, [0, (TALL + 16) / 2, 0]);
  // The roof, and a chimney with smoke to come.
  const roof = bands(0xb8402a, 0xa03522, 1.6, 1);
  s.add(
    flat(
      [
        [-WIDE / 2 - 2.4, 0],
        [WIDE / 2 + 2.4, 0],
        [0, 14],
      ],
      LONG + 3,
      0.4
    ),
    roof,
    [0, TALL - 0.5, 0]
  );
  s.add(soft(4, 10, 4, 0.4), 0x9c5a3c, [-3, TALL + 9, 8]);
  s.add(soft(5, 1.4, 5, 0.4), 0x6b3a24, [-3, TALL + 14, 8]);
  for (const x of [-1, 1]) {
    // The bar, so that everyone knows what it is for.
    bar(s, 0.9, 3.2, WIDE + 5, 9, white, red, [x * (LONG / 2 + 0.5), 18.6, 0]);
    for (const z of [-1, 1])
      s.add(soft(0.6, 4.6, 3.6, 0.2), white, [x * (LONG / 2), 9.6, z * 11.6]);
  }
  for (const z of [-1, 1])
    for (const x of [-5, 5]) {
      // Sash windows, on the side the seats are.
      s.add(soft(4.6, 5.6, 0.6, 0.2), white, [x, 10.6, z * (WIDE / 2)]);
      glow.add(soft(1.7, 4.4, 0.7, 0.1), 0xffd98a, [
        x - 1,
        10.6,
        z * (WIDE / 2 + 0.1),
      ]);
      glow.add(soft(1.7, 4.4, 0.7, 0.1), 0xffd98a, [
        x + 1,
        10.6,
        z * (WIDE / 2 + 0.1),
      ]);
      s.add(soft(5.4, 1.2, 1.6, 0.3), 0x7a4218, [x, 7.2, z * (WIDE / 2 + 0.6)]);
      for (const k of [-1.6, 0, 1.6])
        s.add(ball(7, 5), pink, [x + k, 8.1, z * (WIDE / 2 + 0.8)], 0.8);
    }
  // Somebody was having breakfast.
  s.within([0, 19.4, WIDE / 2 + 0.6], [0, -Math.PI / 2, 0], () => {
    s.add(soft(0.6, 6.4, 6.4, 0.3), white, [-0.7, 1.4, 0]);
    s.add(soft(0.7, 5.4, 5.4, 0.2), navy, [-0.6, 1.4, 0]);
    s.add(ball(14, 10), 0xffc814, [0.6, 0.8, 0], [1.9, 2, 2]);
    s.add(bun(10, 6), orange, [2.7, 0.3, 0], [1.2, 0.4, 1]);
    eye(s, [2, 1.6, -0.75], 0.6, [0, 0, 0], white);
    eye(s, [2, 1.6, 0.75], 0.6, [0, 0, 0], white);
    s.add(
      mould(ball(12, 7), (v) =>
        v.set(v.x * 2, Math.max(0, v.y) * 2.6, v.z * 2)
      ),
      wedges(cream, blue, 5),
      [0.3, 2.2, 0]
    );
  });
}, BIG);

/** A great big gnome's face, with its mouth open. It is open along x, and
 *  what goes in is not seen again for a second or so. Faces -x. */
export const mouth = fun(
  (s) => {
    s.within([0, 0, 0], [0, Math.PI, 0], () => {
      const SKINNY = patchy(0xe9a57c, 0xdf9468, 8);
      // A ring of face round the way in.
      s.add(
        flat(
          Array.from({ length: 41 }, (_, i): [number, number] => {
            const a = (i / 40) * TURN;
            return [Math.cos(a) * 33, 26 + Math.sin(a) * 25];
          }),
          9,
          2.4
        ),
        SKINNY,
        [-7, 0, 0]
      );
      // The dark inside.
      s.add(
        flat(
          Array.from({ length: 31 }, (_, i): [number, number] => {
            const a = (i / 30) * TURN;
            return [Math.cos(a) * 18.5, 8 + Math.sin(a) * 11.5];
          }),
          1,
          0.1
        ),
        0x2a0508,
        [-2.6, 0, 0]
      );
      s.add(ball(18, 10), 0xe0566a, [0, 0.4, 0], [9, 1.6, 9]);
      s.add(soft(1.6, 3.4, 22, 0.6), white, [-1.2, 17, 0]);
      // Whiskers: a moustache like two whales.
      for (const z of [-1, 1]) {
        s.add(
          limb(
            [
              [1.5, 23, z * 2],
              [3.5, 23.6, z * 11],
              [1.5, 20, z * 21],
              [0, 24, z * 28],
            ],
            (u) => 0.8 + 4 * Math.sin(Math.min(1, 0.22 + u * 0.8) * Math.PI),
            22,
            12
          ),
          0xf6f0e2
        );
        eye(s, [0, 35.5, z * 10], 5.6, [0, -z * 0.1, 0], white);
        s.add(
          limb(
            [
              [4, 43, z * 3.6],
              [5, 45.4, z * 10],
              [3, 43, z * 17],
            ],
            1.9,
            10,
            8
          ),
          0xf6f0e2
        );
        for (let i = 0; i < 4; i += 1)
          s.add(
            ball(12, 8),
            0xf6f0e2,
            [-4, 4 + i * 7.4, z * (24 + 6 * Math.sin(i * 0.9))],
            [6, 7, 7.6]
          );
      }
      s.add(ball(20, 14), 0xe2794f, [5, 28.5, 0], [6, 6, 6.4]);
      // And his hat, mostly out of the picture.
      s.add(
        mould(ball(26, 14), (v) =>
          v.set(
            v.x * 11 * (1 - 0.6 * Math.max(0, v.y)),
            Math.max(0, v.y) ** 1.6 * 38,
            v.z * 32 * (1 - 0.62 * Math.max(0, v.y))
          )
        ),
        red,
        [-7, 46, 0]
      );
      s.add(soft(12, 5.4, 60, 2), 0x9c1420, [-5, 47, 0]);
    });
  },
  { cell: 3, grain: 0.05 }
);
/** Where she comes back up: a fat brass pipe out of the floor. */
export const pipe = fun(
  (s) => {
    s.add(
      lathe(
        [
          [7.4, -1],
          [7.4, 1.6],
          [9.4, 1.8],
          [9.6, 3],
          [8.8, 3.4],
          [7, 3.2],
          [6.8, -1],
        ],
        28
      ),
      metal(0xd08a2a, 0.15)
    );
    s.add(drum(7, 7, 0.2, 24), 0x05060a, [0, 0.5, 0]);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * TURN;
      s.add(ball(7, 5), CHROME, [Math.cos(a) * 9, 3.3, Math.sin(a) * 9], 0.45);
    }
  },
  { grain: 0.05 }
);
/** A length of blown-up tube along x: 20 long. */
export const tube = fun(
  (s) => {
    s.add(
      limb(
        [
          [-10, 0, 0],
          [0, 0, 0],
          [10, 0, 0],
        ],
        (u) => 3.1 + 0.26 * Math.sin(u * TURN * 4) ** 2,
        32,
        14
      ),
      bands(0x16b0c8, 0x46d0e0, 5, 0),
      [0, 2.8, 0]
    );
  },
  { grain: 0.03, cell: 1.6 }
);

/** The hole, which belongs to a mole. Flat on the grass, 7 across. */
export const hole = fun(
  (s) => {
    s.add(drum(6.3, 6.3, 0.2, 32), 0x030303, [0, 0.12, 0]);
    s.add(hoop(6.6, 0.5, 36, 7).rotateX(Math.PI / 2), white, [0, 0.25, 0]);
  },
  { grain: 0 }
);
/** Its owner: up to here in it, looking along +x, middle at 0. */
export const mole = fun(
  (s) => {
    const FUR = patchy(0x4a3a4a, 0x5a4656, 1.6);
    s.add(
      mould(ball(22, 16), (v) =>
        v.set(v.x * 3.9 + 0.7 * Math.max(0, v.y), v.y * 6, v.z * 4)
      ),
      FUR
    );
    s.add(ball(16, 11), 0x6e566a, [2.6, 2, 0], [2.6, 2.1, 2.3]);
    s.add(ball(12, 9), 0xff7f9c, [5.2, 2.8, 0], [1.05, 0.9, 1.1]);
    for (const z of [-1, 1]) {
      // Glasses as thick as jam jars.
      s.add(hoop(1.35, 0.3, 18, 7).rotateY(Math.PI / 2), dark, [
        3.9,
        4.3,
        z * 1.6,
      ]);
      eye(s, [3.4, 4.3, z * 1.6], 1.1, [0, -z * 0.3, 0], white);
      s.add(soft(0.5, 0.9, 0.7, 0.15), white, [4.6, 1, z * 0.4]);
      s.add(
        mould(ball(12, 8), (v) => v.set(v.x * 1.7, v.y * 0.7, v.z * 1.5)),
        0xff9db0,
        [2.6, -0.4, z * 5],
        1,
        [0, 0, 0]
      );
      for (const k of [-0.8, 0, 0.8])
        s.add(
          limb(
            [
              [3.8, -0.4, z * 5 + k],
              [5, -0.6, z * 5 + k * 1.3],
            ],
            [0.32, 0.12],
            3,
            6
          ),
          white
        );
    }
    // A miner's hat with a lamp on it.
    s.add(
      mould(ball(20, 10), (v) =>
        v.set(v.x * 3.9, Math.max(0, v.y) * 2.9, v.z * 3.9)
      ),
      yellow,
      [-0.1, 5, 0],
      1,
      [0, 0, 0.1]
    );
    s.add(drum(4.6, 4.7, 0.5, 24), 0xe09a08, [0.2, 5.1, 0], 1, [0, 0, 0.1]);
    s.add(drum(1.1, 1.1, 0.9, 14), CHROME, [3.7, 6.7, 0], 1, [0, 0, -1.4]);
  },
  { cell: 0.7, grain: 0.06 },
  true
);
export const heap = fun(
  (s) => {
    s.add(
      mould(ball(12, 6), (v) => {
        const k = 1 + 0.16 * Math.sin(v.x * 9 + v.z * 7);
        v.set(v.x * 2.6 * k, Math.max(-0.1, v.y) * 1.7, v.z * 2.6 * k);
      }),
      patchy(0x4a2a14, 0x7a4a24, 0.8)
    );
  },
  { grain: 0.3 }
);

/** A judge: the card is drawn apart. Facing +x, on a swimming-bath chair. */
export const judge = fun(
  (s) => {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        s.strut(
          [x * 2.4, 0, z * 2.4],
          [x * 1.8, 7, z * 1.8],
          0.45,
          0.45,
          CHROME
        );
    s.add(soft(4.6, 0.6, 4.6, 0.2), teal, [0, 7, 0]);
    s.add(bun(16, 11), 0xffc814, [0, 9.4, 0], [3.2, 2.4, 2.8]);
    s.add(ball(16, 11), 0xffc814, [0.8, 13, 0], 2.2);
    s.add(bun(12, 7), orange, [3, 12.5, 0], [1.4, 0.5, 1.3]);
    for (const z of [-1, 1]) {
      eye(s, [2.4, 13.8, z * 0.9], 0.72, [0, 0, 0], white);
      s.add(hoop(0.95, 0.16, 14, 5).rotateY(Math.PI / 2), dark, [
        2.9,
        13.8,
        z * 0.95,
      ]);
    }
  },
  { cell: 0.7, grain: 0.05 }
);

/** The tip and the plank of the long board: 70 along +x from 0, 10 across,
 *  its top at 0; `bend` is done where it is drawn. */
export const boardShape = (long: number, wide: number) =>
  fun(
    (s) => {
      const n = 14;
      for (let i = 0; i < n; i += 1)
        s.add(
          soft(long / n + 0.02, 1.3, wide, 0.02),
          i >= n - 2 ? red : i % 2 ? white : 0xe4eef4,
          [((i + 0.5) * long) / n, -0.65, 0]
        );
    },
    { cell: 2, grain: 0.03 },
    true
  );

/** Things for the top of a tower: a crow's nest of a platform. */
export const topping = fun(
  (s) => {
    s.add(crisp(drum(20, 17, 2.2, 28)), teal, [0, -1.15, 0]);
    s.add(crisp(drum(19, 19, 0.2, 28)), wedges(cream, 0xf4d9a0, 7), [0, 0, 0]);
    // A rail, but not where the board is.
    const r = 19;
    const at = (a: number, y: number): At => [
      Math.cos(a) * r,
      y,
      Math.sin(a) * r,
    ];
    for (const y of [2.6, 4.8])
      s.add(
        limb(
          Array.from({ length: 13 }, (_, i) => at(0.45 + (i / 12) * 0.75, y)),
          0.3,
          14,
          6
        ),
        white
      );
    for (const y of [2.6, 4.8])
      s.add(
        limb(
          Array.from({ length: 22 }, (_, i) => at(2.1 + (i / 21) * 3.7, y)),
          0.3,
          40,
          6
        ),
        white
      );
    for (let i = 0; i < 10; i += 1)
      s.add(drum(0.35, 0.35, 5, 7), white, at(2.1 + (i / 9) * 3.7, 2.4));
    // A sign nobody has read.
    s.add(soft(0.6, 9, 0.6, 0.15), HUE.wood, [-8, 4.5, -13]);
    s.add(ball(10, 7), GOLD, [-8, 9.4, -13], 0.7);
  },
  BIG,
  true
);
