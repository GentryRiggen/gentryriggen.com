import { Color } from "three";
import type { SecretId } from "@/lib/tides-out/ids";
import { cannon as gun } from "./coral";
import { bell as shipsBell } from "./home";
import { addCrown } from "./items";
import {
  ball,
  beam,
  bend,
  blob,
  block,
  BRASS,
  CHROME,
  crease,
  crisp,
  dice,
  drum,
  eye,
  fbm,
  GOLD,
  hoop,
  lathe,
  limb,
  metal,
  noise,
  patchy,
  rope,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Finish,
  type Model,
} from "./kit";

/**
 * The secrets: each lies half buried in the sea bed, then rides on the
 * buggy's roof. About 3.5 long, at most 3 high, the foot at 0, facing +x.
 */

const small: Finish = { cell: 0.13, grain: 0.14, shade: [0.4, 0.34, 0.36] };
const one =
  (build: (s: Sculpt, glow: Sculpt) => void, look: Finish = {}) =>
  (): Model => {
    const s = new Sculpt();
    const glow = new Sculpt();
    build(s, glow);
    return {
      body: s.done({ ...small, ...look }),
      ...(glow.triangles ? { glow: glow.bare() } : {}),
    };
  };
/** Used and used again while painting. */
const LIGHT = new Color();
const WOOD = patchy(0x6d4526, 0x8a5c36, 0.5, 0.3);

/** A letter in a bottle, corked and sealed with red wax. */
const bottle = one((s) => {
  s.within([-0.2, 0.92, 0], [0, 0, -Math.PI / 2 + 0.12], () => {
    s.add(
      lathe(
        [
          [0, -1.5],
          [0.5, -1.55],
          [0.84, -1.42],
          [0.88, -1.2],
          [0.88, 0.35],
          [0.74, 0.72],
          [0.36, 1.05],
          [0.31, 1.7],
          [0.42, 1.74],
          [0.42, 1.92],
          [0.3, 1.96],
          [0, 1.96],
        ],
        22,
        0.5
      ),
      (c, _x, _y, _z, nx, ny) =>
        c
          .set(0x1f7a5c)
          .lerp(
            LIGHT.set(0xa6e6c4),
            0.2 + 0.5 * Math.abs(ny) ** 3 + 0.35 * smooth(0.5, 1, nx)
          )
    );
    // The letter, up against the glass on both sides.
    for (const a of [0, Math.PI])
      s.within([0, 0, 0], [0, a, 0], () => {
        s.add(
          sheet(
            (u, v) => {
              const b = (u - 0.5) * 1.5;
              return [
                0.885 * Math.sin(b),
                -1.05 + v * 1.4,
                0.885 * Math.cos(b),
              ];
            },
            7,
            2,
            { thick: 0.03, angle: 1.2 }
          ),
          0xf0e2b4
        );
        for (let i = 0; i < 6; i += 1)
          s.add(
            strap(
              [
                [-0.42, 0, 0.79],
                [0, 0, 0.9],
                [i === 5 ? 0 : 0.42, 0, i === 5 ? 0.9 : 0.79],
              ],
              () => 0.02,
              5,
              0.035
            ),
            0x6d5636,
            [0, 0.18 - i * 0.2, 0]
          );
      });
    s.add(drum(0.27, 0.31, 0.5, 10), 0xb98a54, [0, 2.02, 0]);
    s.add(
      lathe(
        [
          [0.44, 1.5],
          [0.46, 1.9],
          [0.36, 2.02],
          [0.3, 1.98],
        ],
        12
      ),
      0xb02418
    );
    for (const [a, l] of [
      [0, 0.5],
      [2, 0.3],
      [4, 0.42],
    ])
      s.add(
        ball(6, 5),
        0xb02418,
        [Math.cos(a) * 0.4, 1.5 - l * 0.4, Math.sin(a) * 0.4],
        [0.1, l * 0.5, 0.1]
      );
    s.add(hoop(0.35, 0.07, 14, 5), 0xb0946a, [0, 1.3, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
  s.within([1.05, 1.3, 0.5], [0.4, 0.3, -0.25], () => {
    s.add(beam(0.72, 0.06, 0.44), 0xf0dfb2);
    s.add(beam(0.4, 0.075, 0.06), 0x8a2a1a, [0, 0.01, 0]);
  });
});

/** Somebody's sock. Striped, darned, and not washed for a century. */
const sock = one((s) => {
  const long = (u: number) =>
    0.52 +
    0.1 * Math.sin(u * 9) +
    0.16 * smooth(0.3, 0.55, u) * smooth(1, 0.6, u) -
    0.12 * smooth(0.86, 1, u);
  const [SEG, SIDES] = [36, 14];
  const knit = crisp(
    limb(
      [
        [-0.95, 2.95, 0],
        [-0.9, 2, 0.05],
        [-0.95, 1.15, 0],
        [-0.4, 0.55, 0],
        [0.6, 0.6, 0],
        [1.6, 0.56, 0.05],
        [1.95, 0.6, 0.05],
      ],
      (u) => (u > 0.985 ? 0.3 : long(u)),
      SEG,
      SIDES,
      false,
      1.4
    )
  );
  // Striped by the ring, not by the place.
  const ring = knit.getAttribute("mid");
  for (let i = 0; i < ring.count; i += 1)
    ring.setX(i, Math.floor(i / 6 / SIDES));
  s.add(knit, (c, i) =>
    c.set(
      (i > 13 && i < 19) || i > 31
        ? 0xf2b632
        : Math.floor(i / 2) % 2
          ? 0xd63b2a
          : 0xf4ead2
    )
  );
  s.add(hoop(0.56, 0.13, 16, 6), 0xf2b632, [-0.95, 2.82, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.add(ball(12, 6), 0x1a1014, [-0.95, 2.93, 0], [0.5, 0.06, 0.5]);
  // The toe came through, and a hermit crab has the view.
  s.add(ball(10, 7), 0xe99a86, [2.02, 0.86, 0.12], [0.26, 0.24, 0.24]);
  s.within([0.45, 1.24, 0.12], [-0.35, 0, 0], () => {
    s.add(block(0.7, 0.07, 0.6, 0.3), 0x2f8a8a);
    for (const x of [-0.36, -0.12, 0.12, 0.36])
      for (const z of [-0.3, 0.3])
        s.add(beam(0.05, 0.05, 0.2), 0xf4ead2, [x, 0.04, z]);
  });
  for (let i = 0; i < 2; i += 1)
    s.add(
      limb(
        [
          [-0.95, 2.9, 0.1 - i * 0.3],
          [-0.85, 3, 0.1 - i * 0.25],
          [-0.7, 2.98, 0.14 - i * 0.3],
        ],
        0.08,
        4,
        5
      ),
      0xe2571c
    );
});

/** A megalodon's tooth, root down, taller than the driver. */
const tooth = one((s) => {
  s.within([0, 0.98, 0], [0, 0, 0.1], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const w = 1.62 * (1 - v) ** 0.72 + 0.02;
          const c = Math.cos(a);
          const saw =
            v > 0.03 ? 0.035 * (Math.round(v * 28) % 2) * Math.abs(c) ** 6 : 0;
          const bow = 0.24 * v * v;
          return [
            Math.sin(a) * (0.42 * (1 - v) ** 0.8 + 0.01) + bow,
            v * 2.05,
            c * (w + saw),
          ];
        },
        22,
        28,
        { thick: 0, isLoop: true, angle: 0.7 }
      ),
      (c, x, y, z) =>
        c
          .set(0x3f4a52)
          .lerp(
            LIGHT.set(0xb9bfb8),
            smooth(0.35, 0.75, noise(x * 3, y * 0.9, z * 5)) * 0.75
          )
          .lerp(LIGHT.set(0xe8e2cc), smooth(1.2, 2.05, y) * 0.7)
    );
    // The gum line, and a root like two knuckles.
    s.add(
      limb(
        [
          [0.36, 0.12, -1.45],
          [0.44, -0.12, -0.7],
          [0.46, -0.24, 0],
          [0.44, -0.12, 0.7],
          [0.36, 0.12, 1.45],
        ],
        0.12,
        14,
        6
      ),
      0x1f2428
    );
    s.add(
      bend(blob(3, 5, 0.22, 0.4), (v) => {
        const z = v.z * 1.75;
        v.set(v.x * 0.58, v.y * 0.62 - 0.34 * (z / 1.75) ** 2 + 0.05, z);
      }),
      patchy(0x7a5a3a, 0xa98458, 0.5, 0.3),
      [0, -0.38, 0]
    );
  });
});

/** The golden duck: the bath's own, and very pleased about it. */
const goldduck = one(
  (s) => {
    const TIN = metal(0xf2a40c);
    s.add(
      bend(ball(26, 18), (v) => {
        const tail = Math.max(0, -v.x - 0.3);
        v.set(
          v.x * 1.65,
          Math.max(-0.82, v.y) * 0.86 + tail * tail * 1.6,
          v.z * (1.18 - 0.5 * tail)
        );
      }),
      TIN,
      [-0.15, 0.98, 0]
    );
    s.add(ball(24, 16), TIN, [0.62, 2.08, 0], [0.78, 0.76, 0.74]);
    for (const [y, t, k] of [
      [2.06, 0.18, 1],
      [1.88, -0.1, 0.8],
    ])
      s.add(
        bend(ball(14, 8), (v) => {
          v.set(v.x * 0.5 + 0.3, v.y * 0.1 + 0.14 * v.x * v.x, v.z * 0.44);
        }),
        0xb8480c,
        [1.2, y, 0],
        k,
        [0, 0, t]
      );
    for (const z of [-1, 1]) {
      s.add(ball(9, 7), 0x101014, [1.22, 2.3, z * 0.34], [0.1, 0.14, 0.12]);
      s.add(ball(5, 4), 0xffffff, [1.31, 2.35, z * 0.33], 0.04);
      for (let i = 0; i < 3; i += 1)
        s.add(
          bend(ball(12, 7), (v) => {
            v.set(
              v.x * (0.85 - i * 0.16),
              v.y * (0.4 - i * 0.07) + 0.2 * Math.max(0, -v.x) ** 2,
              v.z * 0.14
            );
          }),
          TIN,
          [-0.3 - i * 0.14, 1.2 - i * 0.17, z * (1.13 + 0.02 * i)],
          1,
          [z * -0.15, 0, 0]
        );
    }
    s.add(
      limb(
        [
          [0.35, 2.76, 0],
          [0.2, 2.96, 0],
          [0.02, 2.94, 0],
        ],
        [0.12, 0.05],
        4,
        5
      ),
      TIN
    );
  },
  { shade: [0.42, 0.24, 0.12] }
);

const bell = one(
  (s) => {
    // On its beam, as it hung.
    for (const z of [-1, 1]) {
      s.add(beam(0.4, 2.7, 0.34), WOOD, [0, 1.35, z * 1.42]);
      s.add(
        limb(
          [
            [-0.85, 0.12, z * 1.42],
            [-0.4, 0.4, z * 1.42],
            [-0.1, 1.2, z * 1.42],
          ],
          [0.2, 0.13],
          5,
          5
        ),
        WOOD
      );
      s.add(
        limb(
          [
            [0.85, 0.12, z * 1.42],
            [0.4, 0.4, z * 1.42],
            [0.1, 1.2, z * 1.42],
          ],
          [0.2, 0.13],
          5,
          5
        ),
        WOOD
      );
    }
    s.add(beam(0.5, 0.36, 3.5), WOOD, [0, 2.78, 0]);
    s.within([0, 0, 0], [0.12, 0, 0], () => shipsBell(s, [0, 2.55, 0.32], 1));
  },
  { shade: [0.4, 0.26, 0.16] }
);

/** A ship's wheel, standing in its own cradle. */
const wheel = one((s) => {
  s.within([0, 1.5, 0], [0.1, 0, 0], () => {
    for (const x of [-0.12, 0.12])
      s.add(hoop(0.98, 0.09, 30, 6), BRASS, [x, 0, 0], 1, [0, Math.PI / 2, 0]);
    s.add(
      crisp(crease(hoop(0.98, 0.16, 32, 8), 0.8)),
      (c, x, y) =>
        c.set(
          Math.floor((Math.atan2(y, x) / Math.PI) * 4 + 8.5) % 2
            ? 0x5f3820
            : 0x7d4c2a
        ),
      [0, 0, 0],
      1,
      [0, Math.PI / 2, 0]
    );
    s.add(drum(0.33, 0.33, 0.5, 14), WOOD, [0, 0, 0], 1, [0, 0, Math.PI / 2]);
    s.add(ball(12, 8), BRASS, [0.26, 0, 0], [0.14, 0.22, 0.22]);
    for (let i = 0; i < 8; i += 1)
      s.within([0, 0, 0], [(i / 8) * Math.PI * 2, 0, 0], () => {
        if (i === 5) {
          // One handle gone, a stub left.
          s.add(
            lathe(
              [
                [0.09, 0.3],
                [0.13, 0.6],
                [0.08, 0.86],
              ],
              7
            ),
            WOOD
          );
          return;
        }
        s.add(
          lathe(
            [
              [0.09, 0.3],
              [0.14, 0.6],
              [0.08, 0.86],
              [0.09, 1.1],
              [0.15, 1.24],
              [0.13, 1.42],
              [0.05, 1.5],
              [0, 1.5],
            ],
            8,
            0.8
          ),
          i ? WOOD : 0xc22a1a
        );
      });
  });
  s.add(
    rope(
      [
        [0.2, 2.4, -0.2],
        [0.35, 1.9, -0.9],
        [0.3, 0.9, -1.2],
        [0.5, 0.15, -1.1],
        [0.9, 0.1, -0.6],
      ],
      0.06,
      18
    ),
    0xb0946a
  );
  for (const z of [-1, 1]) s.add(beam(1.5, 0.3, 0.3), WOOD, [0, 0.15, z * 0.7]);
  s.add(beam(0.4, 0.5, 1.6), WOOD, [0, 0.3, 0]);
});

const cannon = one(
  (s) => {
    s.within([0, 0, 0], [0, 0, 0], () => gun(s, 1.55, BRASS));
    // Loaded with a cork, on a string.
    s.add(drum(0.34, 0.28, 0.6, 12), 0xc69a62, [2.45, 1.18, 0], 1, [
      0,
      0,
      -Math.PI / 2 + 0.09,
    ]);
    s.add(
      rope(
        [
          [2.5, 0.86, 0],
          [2.3, 0.4, 0.2],
          [1.4, 0.5, 0.4],
          [0.7, 1, 0.45],
        ],
        0.045,
        14
      ),
      0xe8dcc0
    );
    s.add(
      rope(
        [
          [-1.9, 1, 0],
          [-2.1, 1.35, 0.1],
          [-1.95, 1.7, 0.05],
        ],
        0.05,
        6
      ),
      0xd8d0b8
    );
  },
  { shade: [0.4, 0.26, 0.18] }
);

/** A brass lucky cat: it waves for good weather. */
const cat = one(
  (s) => {
    const COIN = metal(0xd9930f, 0.1);
    s.add(blob(4, 4, 0.05), COIN, [-0.05, 0.86, 0], [0.92, 0.95, 1]);
    s.add(ball(22, 16), COIN, [0.12, 2.02, 0], [0.72, 0.68, 0.86]);
    for (const z of [-1, 1]) {
      s.add(
        crease(
          bend(ball(10, 8), (v) => {
            v.set(v.x * 0.16, v.y * 0.4, v.z * 0.3 * (1 - 0.7 * v.y));
          }),
          0.9
        ),
        COIN,
        [0.1, 2.66, z * 0.5],
        1,
        [z * 0.25, 0, 0]
      );
      s.add(
        ball(8, 6),
        0xc2302a,
        [0.22, 2.62, z * 0.49],
        [0.09, 0.22, 0.14],
        [z * 0.25, 0, 0]
      );
      // Eyes shut, smiling.
      s.add(
        limb(
          [
            [0.79, 2.08, z * 0.18],
            [0.79, 2.18, z * 0.3],
            [0.72, 2.08, z * 0.43],
          ],
          0.035,
          6,
          4
        ),
        0x20140c
      );
      s.add(
        limb(
          [
            [0.88, 1.8, 0],
            [0.86, 1.74, z * 0.09],
            [0.82, 1.82, z * 0.2],
          ],
          0.03,
          5,
          4
        ),
        0x20140c
      );
      for (const y of [1.84, 1.95])
        s.add(
          limb(
            [
              [0.72, y, z * 0.42],
              [0.62, y + (y - 1.88) * 1.4, z * 0.95],
            ],
            0.018,
            2,
            3
          ),
          0x3a2410
        );
      s.add(ball(12, 8), COIN, [0.78, 0.2, z * 0.52], [0.42, 0.22, 0.3]);
      for (const k of [-0.1, 0.1])
        s.add(beam(0.12, 0.2, 0.03), 0x6a3f10, [1.14, 0.22, z * 0.52 + k]);
    }
    s.add(ball(8, 6), 0xd8465a, [0.9, 1.9, 0], [0.06, 0.06, 0.08]);
    // One paw up, one on its big coin.
    s.add(
      limb(
        [
          [0.2, 1.2, -0.8],
          [0.4, 1.7, -1.18],
          [0.42, 2.35, -1.16],
          [0.5, 2.62, -1.1],
        ],
        [0.26, 0.24],
        9,
        9
      ),
      COIN
    );
    s.add(ball(12, 9), COIN, [0.55, 2.66, -1.1], [0.28, 0.3, 0.29]);
    for (const k of [-0.1, 0, 0.1])
      s.add(
        ball(5, 4),
        0xc2302a,
        [0.8, 2.74 - Math.abs(k), -1.1 + k * 1.2],
        0.05
      );
    s.add(
      limb(
        [
          [0.2, 1.2, 0.78],
          [0.75, 1.05, 0.85],
          [0.98, 0.95, 0.5],
        ],
        [0.25, 0.22],
        7,
        8
      ),
      COIN
    );
    s.within([0.98, 0.92, 0.12], [0, 0, 0.12], () => {
      s.add(
        drum(0.48, 0.48, 0.14, 24),
        GOLD,
        [0, 0, 0],
        [1, 1, 0.78],
        [0, 0, Math.PI / 2]
      );
      s.add(
        hoop(0.42, 0.05, 22, 5),
        GOLD,
        [0.08, 0, 0],
        [0.78, 1, 1],
        [0, Math.PI / 2, 0]
      );
      s.add(beam(0.06, 0.24, 0.24), 0x7a4a08, [0.07, 0, 0]);
    });
    s.add(
      hoop(0.66, 0.1, 22, 6),
      0xc2302a,
      [0.02, 1.48, 0],
      [1, 1.05, 1],
      [Math.PI / 2, 0.1, 0]
    );
    s.add(ball(10, 8), GOLD, [0.72, 1.36, 0], 0.15);
    s.add(
      limb(
        [
          [-0.8, 0.4, 0],
          [-1.5, 0.5, 0.1],
          [-1.6, 1.2, 0.1],
          [-1.3, 1.5, 0],
        ],
        [0.24, 0.16],
        9,
        8
      ),
      COIN
    );
  },
  { shade: [0.42, 0.24, 0.14] }
);

/** Volcano glass, chipped to a point long before there were buggies. */
const obsidian = one(
  (s) => {
    const roll = dice(9);
    const chips = Array.from({ length: 60 }, () => [
      roll() * 2 - 1,
      roll(),
      roll(),
    ]);
    s.within([0, 0.12, 0], [0.16, 0, 0.12], () => {
      s.add(
        crisp(
          sheet(
            (u, v) => {
              const a = u * Math.PI * 2;
              const y = v * 2.7;
              const w =
                v < 0.2
                  ? 0.42 + 0.1 * Math.sin(v * 16)
                  : v < 0.26
                    ? 0.5 + (v - 0.2) * 14
                    : 1.34 * (1 - (v - 0.26) / 0.74) ** 0.72;
              const c = Math.cos(a);
              const nick =
                0.07 *
                Math.abs(c) ** 4 *
                (noise(v * 34, Math.sign(c), 2) - 0.5) *
                2;
              const flat =
                0.27 *
                Math.min(1, w * 1.6) *
                Math.sin(a) *
                (0.8 + 0.4 * noise(c * 5, v * 11, 3));
              return [flat, y, c * Math.max(0.01, w + nick)];
            },
            18,
            20,
            { thick: 0, isLoop: true, angle: 0.12 }
          )
        ),
        (c, x, y, z, nx, ny, nz) => {
          const i =
            Math.floor(noise(z * 1.9 + y, y * 1.7, Math.sign(nx) * 2) * 60) %
            60;
          const [a, b] = chips[i];
          c.set(0x0b0c12).lerp(LIGHT.set(0x4d5a7a), 0.16 + 0.14 * a);
          c.lerp(
            LIGHT.set(0xc9d6ff),
            smooth(
              0.72,
              1.05,
              Math.abs(ny) * 0.7 + Math.abs(nz) * 0.7 + b * 0.3
            ) * 0.7
          );
        }
      );
      // Still tied to a bit of its shaft.
      for (let i = 0; i < 4; i += 1)
        s.add(
          hoop(0.42, 0.075, 14, 5),
          0xa07a48,
          [0, 0.12 + i * 0.13, 0],
          [0.75, 1.05, 1],
          [Math.PI / 2, 0.12 * (i % 2 ? 1 : -1), 0]
        );
    });
    s.add(
      limb(
        [
          [-1.75, 0.18, 0.2],
          [-0.7, 0.2, 0.1],
          [0.3, 0.17, 0],
          [0.7, 0.2, 0],
        ],
        0.17,
        7,
        8
      ),
      WOOD
    );
    s.add(
      strap(
        [
          [-1.3, 0.2, 0.1],
          [-1.7, 0.6, 0.2],
          [-2, 0.75, 0.2],
        ],
        (u) => 0.3 * Math.sin(Math.PI * (0.15 + 0.8 * u)),
        5,
        0.05
      ),
      0xe8dcc0
    );
  },
  { grain: 0.04, shade: [0.6, 0.6, 0.65] }
);

/** Somebody important left their trident. */
const trident = one(
  (s) => {
    const lean = (build: () => void) =>
      s.within([0, 1.36, 0], [0, 0, 0.5], () =>
        s.within([0, 0, 0], [0.95, 0, 0], build)
      );
    lean(() => {
      s.add(
        limb(
          [
            [-2.1, 0, 0],
            [-0.5, 0.02, 0],
            [0.7, 0, 0],
          ],
          0.13,
          10,
          10
        ),
        GOLD
      );
      for (const x of [-1.9, -0.9, -0.75, 0.3, 0.62])
        s.add(hoop(0.15, 0.07, 12, 5), GOLD, [x, 0, 0], 1, [0, Math.PI / 2, 0]);
      s.add(
        limb(
          [
            [-0.7, 0.01, 0],
            [0.1, 0.02, 0],
            [0.24, 0.02, 0],
          ],
          0.17,
          6,
          8
        ),
        0x0f7f86
      );
      s.add(ball(12, 8), GOLD, [-2.12, 0, 0], 0.22);
      s.add(
        ball(12, 9),
        (c, _x, y) =>
          c.set(0x0f8f9a).lerp(LIGHT.set(0x9ff2ea), smooth(0, 0.3, y)),
        [0.86, 0, 0],
        0.27
      );
      const tip = (x: number, z: number) =>
        s.add(
          sheet(
            (u, v) => {
              const a = u * Math.PI * 2;
              const w = v < 0.2 ? 0.09 + v : 0.32 * (1 - v) + 0.005;
              return [v * 0.85, Math.sin(a) * w * 0.4, Math.cos(a) * w];
            },
            8,
            7,
            { thick: 0, isLoop: true, angle: 0.5 }
          ),
          GOLD,
          [x, 0, z]
        );
      s.add(
        limb(
          [
            [0.95, 0, 0],
            [1.7, 0, 0],
          ],
          [0.15, 0.1],
          4,
          8
        ),
        GOLD
      );
      tip(1.62, 0);
      for (const z of [-1, 1]) {
        s.add(
          limb(
            [
              [0.86, 0, 0],
              [0.92, 0, z * 0.5],
              [1.1, 0, z * 0.9],
              [1.5, 0, z * 0.86],
            ],
            [0.15, 0.1],
            10,
            8
          ),
          GOLD
        );
        tip(1.4, z * 0.86);
        s.add(
          limb(
            [
              [0.98, 0, z * 0.7],
              [0.7, 0, z * 0.95],
              [0.5, 0, z * 0.75],
              [0.62, 0, z * 0.62],
            ],
            [0.09, 0.05],
            7,
            6
          ),
          GOLD
        );
      }
    });
    // A stand of coral to lean on.
    s.add(blob(7, 3, 0.4), 0xd0503e, [-0.05, 0.36, 0], [0.62, 0.5, 0.55]);
    s.add(
      limb(
        [
          [0, 0.5, 0.28],
          [0.1, 1, 0.3],
          [0.05, 1.45, 0.24],
        ],
        [0.2, 0.12],
        5,
        7
      ),
      0xd0503e
    );
    s.add(
      limb(
        [
          [0, 0.5, -0.28],
          [0.1, 1, -0.3],
          [0.05, 1.4, -0.24],
        ],
        [0.2, 0.12],
        5,
        7
      ),
      0xd0503e
    );
    s.add(
      limb(
        [
          [-0.4, 0.4, 0],
          [-1, 0.2, 0.2],
          [-1.3, 0.12, 0.1],
        ],
        [0.24, 0.12],
        5,
        7
      ),
      0xd0503e
    );
  },
  { shade: [0.42, 0.26, 0.16] }
);

/** An old boot. There is always an old boot. */
const boot = one((s) => {
  const LEATHER = patchy(0x4a2c1a, 0x74482a, 0.6, 0.3);
  s.add(
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const t = Math.max(0, Math.min(1, v));
        // Round the ankle, then along the foot to a turned-up toe.
        const bendAt = smooth(0.38, 0.66, t) * (Math.PI / 2 - 0.05);
        const run = Math.max(0, t - 0.52) / 0.48;
        const cx = -0.85 + 2.35 * run;
        const cy =
          2.8 - 2.15 * smooth(0, 1, Math.min(1, t / 0.56)) + 0.22 * run ** 3;
        const r =
          (0.62 +
            0.07 * Math.sin(t * 19) * (1 - run) +
            0.1 * Math.sin(run * Math.PI)) *
          (t > 0.9
            ? Math.sqrt(Math.max(0.0004, 1 - ((t - 0.9) / 0.1) ** 2))
            : 1);
        const [c, d] = [Math.cos(a) * r, Math.sin(a) * r];
        return [
          cx + c * Math.cos(bendAt),
          Math.max(0.2, cy + c * Math.sin(bendAt) * 0.92),
          d * (1 + 0.12 * run),
        ];
      },
      20,
      26,
      { thick: 0, isLoop: true, angle: 1 }
    ),
    LEATHER
  );
  s.add(hoop(0.62, 0.1, 18, 6), 0x3a2214, [-0.85, 2.78, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.add(ball(14, 6), 0x120c0a, [-0.85, 2.76, 0], [0.6, 0.05, 0.6]);
  s.add(
    bend(ball(20, 6), (v) => {
      v.set(
        v.x * 1.5 + 0.35,
        v.y * 0.14 + 0.1 * Math.max(0, v.x) ** 3,
        v.z * (0.72 + 0.1 * v.x)
      );
    }),
    0x241712,
    [0, 0.2, 0]
  );
  s.add(block(0.8, 0.34, 1.1), 0x241712, [-0.9, 0.17, 0]);
  // Laces, one undone.
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = [-0.18 + i * 0.05 + (i === 0 ? 0.3 : 0), 1.18 + i * 0.38];
    s.add(
      limb(
        [
          [x - 0.12, y, -0.36],
          [x + 0.1, y + 0.08, 0],
          [x - 0.12, y + 0.16, 0.36],
        ],
        0.055,
        5,
        5
      ),
      0xd9c9a0
    );
    for (const z of [-0.38, 0.38])
      s.add(ball(6, 5), BRASS, [x - 0.12, y + (z > 0 ? 0.16 : 0), z], 0.09);
  }
  s.add(
    limb(
      [
        [-0.15, 2.5, 0.2],
        [0.35, 2.4, 0.4],
        [0.4, 1.6, 0.7],
        [0.6, 0.9, 0.85],
      ],
      0.05,
      9,
      5
    ),
    0xd9c9a0
  );
  // A fern has made it home.
  for (let i = 0; i < 4; i += 1)
    s.add(
      strap(
        [
          [0, 0, 0],
          [0.12, 0.25, 0],
          [0.5, 0.34, 0],
          [0.85, 0.1, 0],
        ],
        (u) => 0.12 * (1 - 0.8 * u) + 0.02,
        5,
        0.03,
        0.4
      ),
      0x5c8a34,
      [-0.85, 2.72, 0],
      0.9 + 0.15 * (i % 2),
      [0, i * 1.6 + 0.4, 0]
    );
});

/** A small stone dragon off some temple's gatepost. */
const dragon = one((s) => {
  const JADE = (
    c: Color,
    x: number,
    y: number,
    z: number,
    _a: number,
    ny: number
  ) => {
    c.set(0x5c7a68)
      .lerp(LIGHT.set(0x9ab89c), fbm(x * 2, y * 2, z * 2))
      .lerp(
        LIGHT.set(0x5a7a2c),
        0.7 *
          smooth(0.35, 0.9, ny) *
          smooth(0.45, 0.65, noise(x * 1.7, y, z * 1.7))
      );
  };
  s.add(
    block(2.9, 0.4, 1.7, 0.2),
    patchy(0x7a746a, 0x9a9284, 0.7),
    [0, 0.2, 0]
  );
  s.add(
    blob(5, 4, 0.08),
    JADE,
    [-0.3, 1.02, 0],
    [0.92, 0.72, 0.72],
    [0, 0, 0.45]
  );
  s.add(
    limb(
      [
        [0.1, 1.2, 0],
        [0.55, 1.65, 0],
        [0.55, 2.05, 0],
      ],
      [0.52, 0.4],
      7,
      10
    ),
    JADE
  );
  // The head: a brow, a snout, and a grin.
  s.within([0.7, 2.2, 0], [0, 0, -0.08], () => {
    s.add(ball(16, 12), JADE, [0, 0, 0], [0.55, 0.46, 0.52]);
    s.add(block(0.75, 0.34, 0.68, 0.35), JADE, [0.55, -0.02, 0]);
    s.add(
      block(0.62, 0.17, 0.58, 0.35),
      JADE,
      [0.46, -0.32, 0],
      1,
      [0, 0, -0.14]
    );
    for (const z of [-1, 1]) {
      eye(s, [0.38, 0.24, z * 0.33], 0.15, [0, -z * 0.5, 0], 0xf2d04a);
      s.add(
        limb(
          [
            [0.52, 0.42, z * 0.36],
            [0.2, 0.5, z * 0.4],
            [-0.1, 0.42, z * 0.5],
          ],
          0.09,
          5,
          5
        ),
        JADE
      );
      s.add(ball(7, 5), JADE, [0.88, 0.16, z * 0.2], 0.12);
      s.add(
        limb(
          [
            [-0.15, 0.32, z * 0.25],
            [-0.5, 0.52, z * 0.38],
            [-0.7, 0.42, z * 0.46],
          ],
          [0.14, 0.03],
          6,
          6
        ),
        0xc9bd98
      );
      for (let i = 0; i < 3; i += 1)
        s.add(
          drum(0.055, 0, 0.16, 4),
          0xefe6cc,
          [0.84 - i * 0.2, -0.24, z * 0.28],
          1,
          [Math.PI, 0, 0]
        );
      s.add(
        strap(
          [
            [0, 0, 0],
            [-0.3, 0.1, 0],
            [-0.62, 0, 0],
          ],
          (u) => 0.18 * (1 - u) + 0.02,
          4,
          0.06
        ),
        JADE,
        [-0.22, -0.12, z * 0.42],
        1,
        [z * 1.1, z * 0.5, 0]
      );
    }
  });
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [0.35, 1.15, z * 0.45],
          [0.7, 0.85, z * 0.58],
          [0.72, 0.5, z * 0.5],
        ],
        [0.27, 0.19],
        6,
        7
      ),
      JADE
    );
    s.add(ball(9, 6), JADE, [0.86, 0.48, z * 0.5], [0.3, 0.15, 0.24]);
    s.add(ball(12, 9), JADE, [-0.55, 0.78, z * 0.58], [0.5, 0.42, 0.3]);
    s.add(ball(9, 6), JADE, [-0.15, 0.48, z * 0.7], [0.36, 0.14, 0.2]);
    // Wings that never lifted anything.
    s.add(
      sheet(
        (u, v) => [
          -0.35 - 0.95 * u,
          1.35 +
            0.95 * v * (0.6 + 0.4 * Math.cos(u * 9)) * (1 - 0.35 * u) -
            0.3 * u,
          z * (0.5 + 0.5 * v + 0.1 * u),
        ],
        9,
        4,
        { thick: z * 0.08, angle: 0.8 }
      ),
      JADE
    );
  }
  s.add(
    limb(
      [
        [-1, 0.8, 0],
        [-1.4, 0.6, 0.15],
        [-1.5, 0.95, 0.5],
        [-1.15, 1.2, 0.75],
        [-0.85, 0.95, 0.9],
      ],
      [0.32, 0.07],
      12,
      7
    ),
    JADE
  );
  for (let i = 0; i < 7; i += 1) {
    const u = i / 6;
    s.add(
      drum(0.13, 0, 0.36, 4),
      0x3f5c48,
      [0.24 - 1.25 * u, 2.18 - 1 * u + 0.05 * Math.sin(u * 6), 0],
      [1, 1, 0.5],
      [0, 0, 0.75]
    );
  }
});

/** A mammoth's tusk on a bit of ice. */
const mammoth = one((s) => {
  const IVORY = (c: Color, x: number, y: number, z: number) =>
    c
      .set(0xb99a68)
      .lerp(
        LIGHT.set(0xf4e8cc),
        smooth(0.25, 0.7, noise(x * 1.2, y * 5, z * 5))
      );
  s.add(
    limb(
      [
        [-1.65, 0.75, 0.25],
        [-0.7, 0.42, 0.45],
        [0.6, 0.45, 0.35],
        [1.5, 1.15, 0],
        [1.6, 2.1, -0.4],
        [1.05, 2.8, -0.6],
      ],
      (u) => 0.44 * (1 - u) ** 0.62 + 0.03,
      34,
      12
    ),
    IVORY
  );
  for (const u of [0, 1, 2])
    s.add(
      hoop(0.42 - u * 0.01, 0.07, 16, 5),
      u === 1 ? 0xb02a1c : BRASS,
      [-1.36 + u * 0.16, 0.63 - u * 0.045, 0.31 + u * 0.03],
      1,
      [0, Math.PI / 2 + 0.2, -0.3]
    );
  s.add(blob(3, 3, 0.4), 0x5a3a24, [-1.6, 0.78, 0.22], [0.24, 0.42, 0.42]);
  // Its wool is still on.
  const roll = dice(4);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    s.add(
      limb(
        [
          [-1.6, 0.76 + 0.36 * Math.sin(a), 0.22 + 0.36 * Math.cos(a)],
          [-1.8, 0.7 + 0.46 * Math.sin(a), 0.2 + 0.46 * Math.cos(a)],
          [
            -1.95 - 0.2 * roll(),
            0.42 + 0.44 * Math.sin(a),
            0.2 + 0.5 * Math.cos(a),
          ],
        ],
        [0.1, 0.02],
        4,
        4
      ),
      [0x7a4a28, 0x5f3a20, 0x93603a][i % 3]
    );
  }
  s.add(
    bend(blob(11, 3, 0.35), (v) => {
      v.y = Math.max(-0.4, v.y);
    }),
    (c, _x, y, _z, _a, ny) =>
      c
        .set(0x5fa6c8)
        .lerp(LIGHT.set(0xe9f7ff), smooth(0.2, 0.9, ny) * 0.8 + 0.1 * y),
    [0.1, 0.16, 0.1],
    [1.15, 0.42, 0.85]
  );
});

/** A snow globe, with the lighthouse in it. */
const snowglobe = one(
  (s, glow) => {
    s.add(
      lathe(
        [
          [1.12, 0],
          [1.16, 0.14],
          [1.02, 0.24],
          [0.96, 0.5],
          [1.06, 0.62],
          [1.02, 0.74],
          [0.86, 0.78],
          [0, 0.78],
        ],
        26
      ),
      patchy(0x5a2f1c, 0x7a4526, 0.6)
    );
    s.add(hoop(1.04, 0.06, 30, 5), GOLD, [0, 0.66, 0], 1, [Math.PI / 2, 0, 0]);
    s.within([1, 0.36, 0], [0, 0, 0.1], () =>
      s.add(block(0.09, 0.24, 0.9, 0.3), GOLD)
    );
    // The glass faces inwards, so only the far side of it is ever drawn.
    glow.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const t = 0.2 + v * 0.8;
          const [r, y] = [
            1.12 * Math.sin(t * Math.PI),
            -1.12 * Math.cos(t * Math.PI),
          ];
          return [Math.cos(a) * r, y + 1.82, Math.sin(a) * r];
        },
        26,
        14,
        { thick: 0, isLoop: true, angle: 1.4 }
      ),
      (c, _x, y) =>
        c.set(0x2a6f9e).lerp(LIGHT.set(0xb5e2f4), smooth(0.8, 2.9, y))
    );
    for (const [a, t, l] of [
      [0.6, 0.85, 0.42],
      [0.35, 1.05, 0.16],
      [-0.75, 2, 0.3],
      [2.6, 0.95, 0.4],
      [3.9, 0.9, 0.36],
      [4.9, 1, 0.3],
    ]) {
      const pts: At[] = [];
      for (let i = 0; i <= 5; i += 1) {
        const b = t + (i / 5 - 0.5) * l * 2;
        pts.push([
          1.13 * Math.sin(b) * Math.cos(a),
          1.82 + 1.13 * Math.cos(b),
          1.13 * Math.sin(b) * Math.sin(a),
        ]);
      }
      s.add(limb(pts, 0.035, 6, 4), 0xffffff);
    }
    s.add(heapOf(0.92, 0.42), 0xf4fbff, [0, 0.78, 0]);
    s.add(
      crisp(
        lathe(
          [
            [0.24, 0],
            [0.2, 0.3],
            [0.18, 0.55],
            [0.15, 0.8],
            [0.14, 0.95],
          ],
          10,
          1
        )
      ),
      (c, _x, y) => c.set(Math.floor(y / 0.27) % 2 ? 0xf6efe0 : 0xd23a26),
      [-0.1, 1.12, 0.12]
    );
    s.add(
      lathe(
        [
          [0.24, 1.18],
          [0.25, 0.94],
          [0, 0.94],
        ].reverse() as [number, number][],
        10
      ),
      0x3a3f44,
      [-0.1, 1.12, 0.12]
    );
    glow.add(drum(0.12, 0.12, 0.2, 8), 0xffd77a, [-0.1, 2.16, 0.12]);
    s.add(
      lathe(
        [
          [0.2, 0],
          [0, 0.22],
        ],
        10
      ),
      0xd23a26,
      [-0.1, 2.27, 0.12]
    );
    for (const [x, z, h] of [
      [0.32, -0.42, 0.55],
      [0.08, -0.62, 0.42],
    ])
      for (let i = 0; i < 3; i += 1)
        s.add(
          drum(0.2 - i * 0.05, 0.02, h * 0.5, 7),
          i % 2 ? 0x2d6a48 : 0x3a7d55,
          [x, 1.16 + i * h * 0.3, z]
        );
    const roll = dice(8);
    for (let i = 0; i < 26; i += 1) {
      const [a, y] = [roll() * 6.28, 1.25 + 1.4 * roll()];
      const r =
        0.95 * Math.sqrt(Math.max(0, 1 - ((y - 1.82) / 1.1) ** 2)) * roll();
      s.add(ball(4, 3), 0xffffff, [Math.cos(a) * r, y, Math.sin(a) * r], 0.035);
    }
  },
  { grain: 0.06 }
);
const heapOf = (r: number, h: number) =>
  bend(ball(16, 8), (v) => v.set(v.x * r, Math.max(0, v.y) * h, v.z * r));

/** A stuffed penguin, well loved, in a scarf somebody knitted. */
const penguin = one((s) => {
  const FELT = patchy(0x20283a, 0x323d56, 0.3, 0.4);
  s.add(blob(2, 5, 0.06), FELT, [0, 1.14, 0], [0.92, 1.14, 0.98]);
  s.add(blob(6, 4, 0.05), 0xf2ead8, [0.2, 1.02, 0], [0.8, 0.94, 0.78]);
  s.add(ball(22, 16), FELT, [0.05, 2.26, 0], [0.7, 0.68, 0.74]);
  for (const z of [-1, 1]) {
    s.add(ball(14, 10), 0xf2ead8, [0.36, 2.2, z * 0.27], [0.4, 0.42, 0.33]);
    // Button eyes, one hanging on by its thread.
    const at: At = z > 0 ? [0.76, 2.36, 0.27] : [0.8, 2.18, -0.3];
    s.within(at, [0, -z * 0.3, z > 0 ? 0.15 : -0.2], () => {
      s.add(
        drum(0.13, 0.13, 0.06, 12),
        z > 0 ? 0x14161c : 0x8a2a1c,
        [0, 0, 0],
        1,
        [0, 0, Math.PI / 2]
      );
      for (const k of [-0.04, 0.04])
        s.add(ball(4, 3), 0xf2ead8, [0.035, k, k], 0.022);
    });
    if (z < 0)
      s.add(
        limb(
          [
            [0.74, 2.38, -0.27],
            [0.86, 2.3, -0.29],
          ],
          0.018,
          2,
          3
        ),
        0xf2ead8
      );
    s.add(
      bend(ball(12, 9), (v) => {
        v.set(v.x * 0.36, v.y * 0.72 - 0.05, v.z * 0.14);
      }),
      FELT,
      [0, 1.2, z * 1.06],
      1,
      [z * -0.5, 0, 0.12]
    );
    s.add(
      ball(12, 7),
      0xf0921c,
      [0.55, 0.14, z * 0.46],
      [0.52, 0.16, 0.34],
      [0, -z * 0.25, 0]
    );
  }
  s.add(
    bend(ball(12, 8), (v) => {
      v.set(
        v.x * 0.34 + 0.12,
        v.y * 0.17 * (1 - 0.5 * v.x),
        v.z * 0.24 * (1 - 0.5 * v.x)
      );
    }),
    0xf0921c,
    [0.72, 2.12, 0]
  );
  s.add(
    hoop(0.66, 0.2, 24, 8),
    (c, x, y) =>
      c.set(
        Math.floor((Math.atan2(y, x) / Math.PI) * 7 + 14) % 2
          ? 0xd2342a
          : 0xf2b632
      ),
    [0.03, 1.74, 0],
    [1, 1.04, 0.85],
    [Math.PI / 2, 0.06, 0]
  );
  s.add(
    strap(
      [
        [0, 0, 0],
        [0.14, -0.3, 0],
        [0.1, -0.7, 0],
        [0.18, -1, 0],
      ],
      () => 0.22,
      8,
      0.07
    ),
    (c, _x, y) => c.set(Math.floor(y * 5 + 20) % 2 ? 0xd2342a : 0xf2b632),
    [0.78, 1.66, 0.35],
    1,
    [0, -0.3, 0]
  );
  // A patch, and stitches up its tummy.
  s.within([-0.1, 1.5, -0.93], [-Math.PI / 2 + 0.2, 0, 0], () => {
    s.add(block(0.5, 0.05, 0.46, 0.4), 0x3f8a86);
    for (const k of [-0.18, 0, 0.18])
      for (const z of [-0.23, 0.23])
        s.add(beam(0.03, 0.04, 0.14), 0xf2ead8, [k, 0.03, z]);
  });
  for (let i = 0; i < 4; i += 1)
    s.add(beam(0.04, 0.03, 0.2), 0xb98a54, [
      0.99 - 0.03 * Math.abs(i - 1),
      0.75 + i * 0.17,
      0,
    ]);
});

const crown = one(
  (s) => {
    // On a cushion that has been wet before.
    s.add(
      bend(ball(24, 14), (v) => {
        const [x, z] = [
          Math.sign(v.x) * Math.abs(v.x) ** 0.62,
          Math.sign(v.z) * Math.abs(v.z) ** 0.62,
        ];
        v.set(
          x * 1.6,
          v.y * 0.42 * (1 - 0.35 * Math.max(Math.abs(x), Math.abs(z)) ** 3) -
            0.12 * Math.max(0, 1 - 1.6 * Math.hypot(x, z)),
          z * 1.6
        );
      }),
      patchy(0x4c1f66, 0x6d3390, 0.6),
      [0, 0.42, 0]
    );
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        s.add(ball(8, 6), GOLD, [x * 1.42, 0.42, z * 1.42], 0.15);
        s.add(
          lathe(
            [
              [0.18, -0.4],
              [0.07, 0],
            ],
            8
          ),
          GOLD,
          [x * 1.52, 0.36, z * 1.52]
        );
      }
    addCrown(s, [0, 0.76, 0], 1.32, [0.05, 0, 0.07]);
  },
  { shade: [0.42, 0.24, 0.16] }
);

/** A diver's lamp: it still works, which nobody can explain. */
const lamp = one(
  (s, glow) => {
    s.add(
      lathe(
        [
          [0.95, 0],
          [1, 0.14],
          [0.86, 0.3],
          [0.8, 0.62],
          [0.9, 0.7],
          [0.88, 0.8],
          [0, 0.8],
        ],
        24
      ),
      BRASS
    );
    s.add(
      lathe(
        [
          [0.88, 1.9],
          [0.9, 2.02],
          [0.72, 2.2],
          [0.4, 2.36],
          [0.36, 2.52],
          [0, 2.55],
        ],
        24
      ),
      BRASS
    );
    glow.add(
      lathe(
        [
          [0, 0.78],
          [0.55, 0.8],
          [0.68, 1.1],
          [0.68, 1.6],
          [0.55, 1.92],
          [0, 1.94],
        ],
        18,
        1.2
      ),
      (c, _x, y) =>
        c
          .set(0xff9a2e)
          .lerp(LIGHT.set(0xfff2c0), smooth(0.8, 0.2, Math.abs(y - 1.35)))
    );
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      s.add(
        limb(
          [
            [Math.cos(a) * 0.82, 0.74, Math.sin(a) * 0.82],
            [Math.cos(a) * 0.94, 1.35, Math.sin(a) * 0.94],
            [Math.cos(a) * 0.82, 1.96, Math.sin(a) * 0.82],
          ],
          0.065,
          6,
          6
        ),
        BRASS
      );
    }
    s.add(hoop(0.93, 0.06, 28, 5), BRASS, [0, 1.35, 0], 1, [Math.PI / 2, 0, 0]);
    s.add(
      limb(
        [
          [0, 2.2, -0.82],
          [0, 2.75, -0.62],
          [0, 2.94, 0],
          [0, 2.75, 0.62],
          [0, 2.2, 0.82],
        ],
        0.09,
        14,
        7
      ),
      0x5a3a22
    );
    for (const z of [-1, 1])
      s.add(drum(0.14, 0.14, 0.2, 10), BRASS, [0, 2.14, z * 0.84], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    s.add(
      limb(
        [
          [-0.8, 0.4, 0],
          [-1.4, 0.35, 0.2],
          [-1.5, 0.12, 0.8],
          [-0.9, 0.12, 1.3],
          [0, 0.12, 1.4],
        ],
        0.11,
        16,
        7
      ),
      0x1f2426
    );
    s.add(ball(10, 7), 0xc22a1a, [0.92, 0.46, 0], [0.09, 0.15, 0.15]);
  },
  { shade: [0.42, 0.26, 0.16] }
);

/** A telephone from before pockets, its receiver off. Someone is on hold. */
const telephone = one(
  (s) => {
    const BLACK = (
      c: Color,
      _x: number,
      _y: number,
      _z: number,
      nx: number,
      ny: number
    ) =>
      c
        .set(0x9c1f18)
        .lerp(LIGHT.set(0xff8a6a), 0.55 * smooth(0.55, 1, ny * 0.8 + nx * 0.4));
    s.add(
      bend(ball(28, 18), (v) => {
        const q = (k: number) => Math.sign(k) * Math.abs(k) ** 0.45;
        const y = (q(v.y) + 1) / 2;
        const f = 1 - 0.38 * y * y;
        v.set(q(v.x) * 1.2 * f - 0.18 * y, y * 1.42 + 0.02, q(v.z) * 1.25 * f);
      }),
      BLACK
    );
    // The dial.
    s.within([0.88, 0.84, 0], [0, 0, 0.42], () => {
      s.add(drum(0.62, 0.62, 0.12, 26), CHROME, [0, 0, 0], 1, [
        0,
        0,
        -Math.PI / 2,
      ]);
      s.add(drum(0.55, 0.55, 0.12, 26), 0xf2ead6, [0.04, 0, 0], 1, [
        0,
        0,
        -Math.PI / 2,
      ]);
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 12) * Math.PI * 2 + 0.6;
        s.add(
          ball(8, 5),
          0x1a1512,
          [0.1, Math.cos(a) * 0.39, Math.sin(a) * 0.39],
          [0.03, 0.085, 0.085]
        );
      }
      s.add(drum(0.2, 0.2, 0.12, 14), 0xd8a02a, [0.07, 0, 0], 1, [
        0,
        0,
        -Math.PI / 2,
      ]);
      s.add(beam(0.05, 0.22, 0.06), CHROME, [0.14, -0.38, 0.3], 1, [0.7, 0, 0]);
    });
    // The cradle, with a starfish where the receiver goes.
    for (const z of [-1, 1]) {
      s.add(
        limb(
          [
            [-0.55, 1.3, z * 0.6],
            [-0.5, 1.62, z * 0.7],
            [-0.5, 1.8, z * 0.95],
          ],
          0.09,
          5,
          6
        ),
        CHROME
      );
      s.add(
        limb(
          [
            [0.1, 1.3, z * 0.6],
            [0.05, 1.62, z * 0.7],
            [0.05, 1.8, z * 0.95],
          ],
          0.09,
          5,
          6
        ),
        CHROME
      );
    }
    s.within([-0.25, 2.12, 0.12], [0.16, 0.12, 0], () => {
      s.add(
        limb(
          [
            [0, 0, -1.2],
            [0, 0.32, -0.7],
            [0, 0.36, 0],
            [0, 0.32, 0.7],
            [0, 0, 1.2],
          ],
          (u) => 0.2 + 0.05 * Math.cos((u - 0.5) * 9),
          18,
          10
        ),
        BLACK
      );
      for (const z of [-1, 1]) {
        s.add(
          lathe(
            [
              [0, -0.4],
              [0.36, -0.4],
              [0.43, -0.3],
              [0.4, -0.1],
              [0.24, 0.06],
              [0, 0.1],
            ],
            16
          ),
          BLACK,
          [0, 0, z * 1.2],
          1,
          [-z * 0.35, 0, 0]
        );
        s.add(drum(0.28, 0.28, 0.05, 12), 0x1a1512, [0, -0.39, z * 1.33], 1, [
          -z * 0.35,
          0,
          0,
        ]);
      }
    });
    // The curly cord.
    const cord: At[] = [];
    for (let i = 0; i <= 90; i += 1) {
      const u = i / 90;
      const a = u * Math.PI * 2 * 15;
      const [x, y, z] = [
        -0.3 - 1.15 * Math.sin(u * Math.PI),
        1.75 * (1 - u) ** 1.6 + 0.2,
        1.42 - 1.5 * u,
      ];
      cord.push([
        x + 0.1 * Math.cos(a),
        y + 0.1 * Math.sin(a),
        z + 0.05 * Math.cos(a),
      ]);
    }
    s.add(limb(cord, 0.035, 190, 4), 0x2a1a18);
  },
  { grain: 0.06 }
);

/** A very small saucer. Its driver has gone to ask the way. */
const ufo = one(
  (s, glow) => {
    s.add(
      lathe(
        [
          [0.3, 0.62],
          [0.9, 0.72],
          [1.62, 1.04],
          [1.72, 1.16],
          [1.6, 1.26],
          [0.95, 1.5],
          [0.72, 1.58],
          [0, 1.6],
        ],
        34,
        0.4
      ),
      CHROME
    );
    s.add(hoop(1.7, 0.07, 36, 5), 0x6a4a9a, [0, 1.16, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    glow.add(
      bend(ball(20, 12), (v) => {
        v.y = Math.max(0, v.y);
      }),
      (c, _x, y, _z, _a, ny) =>
        c
          .set(0x1f8a5c)
          .lerp(
            LIGHT.set(0xc8ffd8),
            0.15 + 0.75 * smooth(0.2, 1, ny) + 0.05 * y
          ),
      [0, 1.54, 0],
      [0.74, 0.86, 0.74]
    );
    s.add(hoop(0.76, 0.08, 26, 6), CHROME, [0, 1.57, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      glow.add(
        ball(8, 6),
        [0xffd24a, 0xff5a8a, 0x5af0ff][i % 3],
        [Math.cos(a) * 1.32, 1.4, Math.sin(a) * 1.32],
        [0.14, 0.09, 0.14]
      );
      s.add(
        hoop(0.14, 0.035, 9, 4),
        0x59616b,
        [Math.cos(a) * 1.32, 1.39, Math.sin(a) * 1.32],
        1,
        [Math.PI / 2, 0, 0]
      );
    }
    glow.add(drum(0.3, 0.42, 0.12, 18), 0x8affc0, [0, 0.66, 0]);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      s.add(
        limb(
          [
            [Math.cos(a) * 0.8, 0.8, Math.sin(a) * 0.8],
            [Math.cos(a) * 1.15, 0.1, Math.sin(a) * 1.15],
          ],
          0.06,
          2,
          6
        ),
        CHROME
      );
      s.add(
        ball(9, 5),
        CHROME,
        [Math.cos(a) * 1.17, 0.08, Math.sin(a) * 1.17],
        [0.2, 0.08, 0.2]
      );
    }
    s.add(
      limb(
        [
          [0, 2.36, 0],
          [0.05, 2.62, 0],
          [0, 2.86, 0],
        ],
        0.03,
        4,
        4
      ),
      CHROME
    );
    glow.add(ball(8, 6), 0xff5a8a, [0, 2.88, 0], 0.09);
    // An L-plate.
    s.within([-1.42, 1.02, 0], [0, 0, -0.45], () => {
      s.add(block(0.06, 0.5, 0.5, 0.2), 0xf6f2e6);
      s.add(beam(0.08, 0.3, 0.08), 0xd2201c, [-0.01, 0, -0.08]);
      s.add(beam(0.08, 0.08, 0.24), 0xd2201c, [-0.01, -0.11, 0]);
    });
  },
  { grain: 0.05, shade: [0.4, 0.42, 0.5] }
);

/** The skull of a pirate cat, who was mostly hat. */
const skull = one((s) => {
  const OLD = patchy(0xd9caa4, 0xf4ecd4, 0.5, 0.35);
  s.add(ball(24, 18), OLD, [-0.1, 1.05, 0], [0.98, 0.85, 1.02]);
  s.add(
    bend(blob(3, 4, 0.05), (v) => {
      v.set(v.x * 0.52, v.y * 0.42, v.z * 0.62);
    }),
    OLD,
    [0.72, 0.72, 0]
  );
  for (const z of [-1, 1]) {
    // Ears, which cats' skulls do not have; nobody told this one.
    s.add(
      crease(
        bend(ball(12, 8), (v) => {
          v.set(v.x * 0.16, v.y * 0.5, v.z * 0.36 * (1 - 0.75 * v.y));
        }),
        0.9
      ),
      OLD,
      [-0.05, 1.78, z * 0.74],
      1,
      [z * 0.42, 0, 0]
    );
    s.add(ball(12, 8), OLD, [0.42, 0.66, z * 0.72], [0.42, 0.2, 0.26]);
    s.add(
      limb(
        [
          [1.12, 0.6, z * 0.22],
          [1.2, 0.32, z * 0.24],
          [1.14, 0.1, z * 0.25],
        ],
        [0.11, 0.02],
        5,
        7
      ),
      0xfffaf0
    );
    for (const y of [0.62, 0.76])
      s.add(
        limb(
          [
            [1.05, y, z * 0.4],
            [1.2, y + 0.06, z * 0.95],
            [1.05, y + (y - 0.66) * 2.4, z * 1.45],
          ],
          0.022,
          6,
          3
        ),
        0x3a2c20
      );
  }
  s.add(
    ball(16, 12),
    0x1c1210,
    [0.7, 1.14, -0.42],
    [0.2, 0.32, 0.3],
    [0, 0.3, 0.15]
  );
  s.add(
    ball(7, 5),
    0xffd23a,
    [0.86, 1.14, -0.44],
    [0.07, 0.17, 0.08],
    [0, 0.3, 0]
  );
  s.add(
    crease(
      bend(ball(8, 6), (v) => {
        v.set(v.x * 0.1, v.y * 0.1, v.z * 0.14 * (1 + 0.8 * v.y));
      }),
      0.8
    ),
    0x5a2a26,
    [1.2, 0.86, 0]
  );
  s.add(beam(0.05, 0.2, 0.03), 0x7a6248, [1.23, 0.72, 0]);
  // Its patch.
  s.add(
    ball(16, 10),
    0x17161b,
    [0.72, 1.14, 0.42],
    [0.22, 0.34, 0.33],
    [0, -0.3, 0.15]
  );
  s.add(
    limb(
      [
        [0.62, 1.5, -0.62],
        [0.86, 1.48, 0],
        [0.76, 1.3, 0.5],
        [0.3, 1.02, 0.98],
        [-0.6, 1, 0.92],
      ],
      0.05,
      16,
      5
    ),
    0x17161b
  );
  // The hat, with crossed fish bones.
  s.within([-0.12, 1.66, 0], [0, 0, 0.1], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const up =
            0.52 + 0.45 * Math.abs(Math.cos(a)) ** 2 + 0.1 * Math.cos(a);
          const r = 0.8 + 0.42 * Math.sin(v * 1.9);
          return [
            Math.cos(a) * r * 0.8,
            -0.05 + v * up,
            -Math.sin(a) * r * (1.12 + 0.18 * Math.abs(Math.sin(a))),
          ];
        },
        32,
        5,
        { thick: 0.09, isLoop: true, angle: 0.9 }
      ),
      (c, _x, y, z) =>
        c
          .set(0x1d1c24)
          .lerp(
            LIGHT.set(0xd9a02c),
            smooth(
              0.72,
              0.8,
              y / (0.52 + 0.42 * (1 - Math.min(1, Math.abs(z)) ** 2))
            )
          )
    );
    s.add(ball(18, 10), 0x24222c, [0, 0.2, 0], [0.68, 0.78, 0.86]);
    s.within([0.93, 0.44, 0], [0, 0, -0.3], () => {
      for (const t of [-0.6, 0.6])
        s.within([0, 0, 0], [t, 0, 0], () => {
          s.add(beam(0.05, 0.05, 0.66), 0xf4ecd4);
          for (const k of [-0.16, 0, 0.16])
            s.add(beam(0.05, 0.24 - Math.abs(k) * 0.5, 0.04), 0xf4ecd4, [
              0,
              0,
              k,
            ]);
          s.add(ball(6, 5), 0xf4ecd4, [0, 0, 0.36], [0.05, 0.1, 0.12]);
        });
    });
    s.add(
      strap(
        [
          [0, 0, 0],
          [-0.25, 0.5, 0],
          [-0.75, 0.72, 0],
          [-1.25, 0.5, 0],
        ],
        (u) => 0.2 * Math.sin(Math.PI * (0.12 + 0.82 * u)),
        8,
        0.05,
        0.3
      ),
      0xc8301e,
      [-0.1, 0.5, 0.95],
      0.9,
      [0.2, 0.2, 0]
    );
  });
});

export const buildTopper: Record<SecretId, () => Model> = {
  bottle,
  sock,
  tooth,
  goldduck,
  bell,
  wheel,
  cannon,
  cat,
  obsidian,
  trident,
  boot,
  dragon,
  mammoth,
  snowglobe,
  penguin,
  crown,
  lamp,
  telephone,
  ufo,
  skull,
};
