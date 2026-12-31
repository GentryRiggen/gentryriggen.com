import {
  ball,
  beam,
  blob,
  crisp,
  drum,
  GOLD,
  heap,
  hoop as ring,
  lathe,
  limb,
  metal,
  patchy,
  rope,
  ROPE,
  sheet,
  smooth,
  type At,
} from "../models/kit";
import { button, fun, mould, slab, soft, starShape, wedge } from "./bits";

/** What the car stops for: boxes, signs and visitors. */

const [CORAL, TEAL, CREAM, INK] = [0xf0573f, 0x149aa4, 0xfff4e0, 0x23262e];
const WOOD = patchy(0x7d5230, 0xa3713f, 1.6, 0.35);
const DARK = patchy(0x54351d, 0x6f4828, 1.6, 0.35);

export const box = fun(
  (s, glow) => {
    s.add(soft(5.3, 5.3, 5.3, 0.4), TEAL);
    // A fat coral frame, its corners capped in gold.
    const e = 2.52;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        s.add(soft(4.6, 0.96, 0.96, 0.24), CORAL, [0, a * e, b * e]);
        s.add(soft(0.96, 4.6, 0.96, 0.24), CORAL, [a * e, 0, b * e]);
        s.add(soft(0.96, 0.96, 4.6, 0.24), CORAL, [a * e, b * e, 0]);
        for (const c of [-1, 1])
          s.add(soft(1.3, 1.3, 1.3, 0.36), GOLD, [
            a * 2.35,
            b * 2.35,
            c * 2.35,
          ]);
      }
    for (let i = 0; i < 4; i += 1) {
      const turn: At = [0, (i * Math.PI) / 2, 0];
      const mark = (into: typeof s, r: number, x: number, paint: number) =>
        into.within([0, 0, 0], turn, () => {
          into.add(
            limb(
              [
                [x, 0.85, 0.8],
                [x, 1.42, 0.62],
                [x, 1.64, 0],
                [x, 1.36, -0.68],
                [x, 0.76, -0.74],
                [x, 0.24, -0.3],
                [x, -0.2, 0],
                [x, -0.6, 0],
              ],
              r,
              11,
              6
            ),
            paint
          );
          into.add(
            ball(8, 6),
            paint,
            [x, -1.5, 0],
            [r * 0.7, r * 1.25, r * 1.25]
          );
        });
      // Dark behind, so it reads against the glow.
      mark(s, 0.46, 2.52, 0x0b4e58);
      mark(glow, 0.32, 2.82, 0xffd657);
    }
    for (const y of [-1, 1]) {
      s.add(slab(starShape(1.75), 0.3, 0.1), GOLD, [0, y * 2.7, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
      glow.add(slab(starShape(1), 0.3, 0.06), 0xffe9a0, [0, y * 2.8, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
    }
  },
  { cell: 0.4, grain: 0.04 },
  true
);

export const sign = fun(
  (s) => {
    s.add(drum(0.62, 0.5, 9.2, 9, 3), DARK, [0, 4.6, 0], 1, [0, 0, 0.02]);
    s.add(soft(1.5, 0.5, 1.5, 0.2), WOOD, [-0.1, 9.15, 0]);
    s.add(ball(8, 6), GOLD, [-0.1, 9.6, 0], 0.4);
    // One arrow you can't miss, the same from both sides.
    const arrow = (k: number): [number, number][] => {
      const g = 0.32 * k;
      return [
        [-3.7 + g * 1.5, -1.25 + g],
        [2.1 + g * 0.2, -1.25 + g],
        [2.1 + g * 0.2, -2.35 + g * 2.1],
        [5.4 - g * 1.6, 0],
        [2.1 + g * 0.2, 2.35 - g * 2.1],
        [2.1 + g * 0.2, 1.25 - g],
        [-3.7 + g * 1.5, 1.25 - g],
        [-2.9 + g * 1.4, 0],
      ];
    };
    s.within([0.2, 6.8, 0], [0, 0, 0.045], () => {
      s.add(wedge(arrow(0), 1.3, 0.16), CREAM);
      s.add(wedge(arrow(1), 1.58, 0.08), CORAL);
      for (const z of [-1, 1]) {
        for (const x of [-2.1, -0.6, 0.9])
          s.add(beam(0.07, 1.7, 0.05), 0xa9301f, [x, 0, z * 0.78]);
        for (const [x, y] of [
          [-2.5, 0.6],
          [-2.5, -0.6],
          [1.6, 0.6],
          [1.6, -0.6],
          [4, 0],
        ])
          s.add(button(0.2, 0.14, 7), GOLD, [x, y, z * 0.77], 1, [
            (z * Math.PI) / 2,
            0,
            0,
          ]);
      }
    });
    // Lashed on, and dug in.
    for (const y of [4.55, 4.85, 5.15])
      s.add(ring(0.6, 0.17, 14, 5).rotateX(Math.PI / 2), ROPE, [0, y, 0]);
    s.add(
      rope(
        [
          [0.5, 4.6, 0.4],
          [0.75, 3.9, 0.55],
          [0.6, 3.1, 0.6],
        ],
        0.15,
        8
      ),
      ROPE
    );
    for (let i = 0; i < 7; i += 1) {
      const a = i * 0.9 + 0.3;
      const r = 1.15 + 0.25 * Math.sin(i * 3);
      s.add(
        blob(i + 2, 1, 0.4),
        i % 3 ? 0x8d8577 : 0xa59b88,
        [Math.cos(a) * r, 0.28, Math.sin(a) * r],
        [0.75, 0.55 + 0.2 * Math.sin(i * 5), 0.65],
        [0, i, 0]
      );
    }
    s.add(heap(2.3, 2.1, 0.45, 3, 12), 0xc9a06a);
    // Somebody has stuck a starfish on it.
    s.add(
      slab(starShape(0.62, 0.42), 0.26, 0.1),
      0xffb21e,
      [0.6, 2.2, 0],
      1,
      [0.3, 0, 0.05]
    );
  },
  { cell: 0.4, grain: 0.16 }
);

export const ufo = fun(
  (s, glow) => {
    const STEEL = metal(0x9fb0bd, 0.25);
    const DEEP = metal(0x64748a, 0.3);
    s.add(
      crisp(
        lathe(
          [
            [4.6, -2.6],
            [6.4, -2.2],
            [10.6, -1.15],
            [13.3, -0.5],
            [14, 0],
            [13.4, 0.5],
            [10, 1.35],
            [7.2, 2.1],
            [5.6, 2.7],
            [5.4, 2.95],
            [4.9, 2.95],
            [4.7, 2.2],
            [0, 2],
          ],
          30,
          0.45
        )
      ),
      (c, x, y, z, nx, ny, nz) => {
        const r = Math.hypot(x, z);
        const i = Math.floor(
          (Math.atan2(z, x) / (Math.PI * 2) + 1) * 12 + 0.01
        );
        if (r > 13) c.set(0x37d0c4);
        else if (r < 4.85 && y > 0) c.set(0x232a3a);
        else if (r < 5.8 && y > 2.4) GOLD(c, x, y, z, nx, ny, nz);
        // Seen from below, against the light: no shine, but not black.
        else if (ny < -0.3) c.set(i % 2 ? 0xa9bccb : 0x7f93aa);
        else (i % 2 ? STEEL : DEEP)(c, x, y, z, nx, ny, nz);
      }
    );
    // The underside: one great lamp, rings within rings.
    glow.add(
      crisp(
        lathe(
          [
            [0, -3.35],
            [1.5, -3.3],
            [2.6, -3.12],
            [3.6, -2.9],
            [4.6, -2.6],
          ],
          20,
          1
        )
      ),
      (c, x, _y, z) => {
        const r = Math.hypot(x, z);
        c.set(
          r < 1.5
            ? 0xffffff
            : r < 2.6
              ? 0xc8ffd9
              : r < 3.6
                ? 0x6dffb0
                : 0x2fe08d
        );
      }
    );
    glow.add(
      lathe(
        [
          [8, -1.88],
          [8.9, -1.66],
        ],
        30
      ),
      0x6dffb0
    );
    const LAMPS = [0xff5a4a, 0xffd23f, 0x4affd0];
    for (let i = 0; i < 18; i += 1) {
      const a = ((i + 0.5) / 18) * Math.PI * 2;
      glow.add(
        ball(6, 4),
        LAMPS[i % 3],
        [Math.cos(a) * 11.6, 0.98, Math.sin(a) * 11.6],
        [0.62, 0.42, 0.62]
      );
    }
    // Feet, tucked up.
    for (let i = 0; i < 3; i += 1)
      s.within([0, 0, 0], [0, (i / 3) * Math.PI * 2 + 0.5, 0], () => {
        s.strut([8.2, -1.6, 0], [9.6, -3.4, 0], 0.5, 0.5, DEEP);
        s.add(
          lathe(
            [
              [0, -0.3],
              [1.1, -0.3],
              [1, 0],
              [0, 0.35],
            ],
            10,
            0.6
          ),
          0x37d0c4,
          [9.7, -3.5, 0]
        );
      });
    // The driver, who has had a long trip and missed the turning.
    const SKIN = 0x7ccf3a;
    s.add(
      lathe(
        [
          [1.9, 2],
          [1.75, 3.2],
          [1, 4],
          [0.6, 4.4],
        ],
        10,
        0.9
      ),
      0x7a3fb0
    );
    s.add(
      mould(ball(13, 9), (v) => {
        const up = Math.max(0, v.y);
        v.set(v.x * (1.55 + 0.55 * up), v.y * 1.75, v.z * (1.75 + 0.85 * up));
      }),
      SKIN,
      [0.1, 5.8, 0]
    );
    for (const z of [-1, 1]) {
      s.within([1.45, 6.3, z * 0.95], [0, z * -0.28, 0], () => {
        s.add(ball(11, 8), 0xffffff, [0, 0, 0], 0.78);
        s.add(ball(8, 6), INK, [0.45, -0.04, 0], [0.38, 0.44, 0.42]);
        s.add(ball(4, 3), 0xffffff, [0.78, 0.12, 0.14], 0.1);
      });
      // Lids at half mast.
      s.add(
        mould(ball(8, 4), (v) => v.set(v.x, Math.max(0, v.y), v.z)),
        0x5fae28,
        [1.45, 6.38, z * 0.95],
        0.86,
        [z * -0.2, z * -0.28, -0.12]
      );
      s.add(
        limb(
          [
            [-0.2, 7.2, z * 0.8],
            [-0.5, 8.1, z * 1.1],
            [-0.2, 8.9, z * 1.5],
          ],
          0.13,
          4,
          5
        ),
        SKIN
      );
      glow.add(ball(6, 5), 0xffe24a, [-0.2, 9, z * 1.52], 0.36);
      s.add(
        limb(
          [
            [0.2, 3.5, z * 1.3],
            [1.3, 3.2, z * 2],
            [2.7, 3.7, z * 1.1],
          ],
          [0.34, 0.26],
          5,
          6
        ),
        SKIN
      );
    }
    s.add(
      limb(
        [
          [1.62, 4.86, -0.6],
          [1.78, 4.98, 0],
          [1.62, 4.8, 0.62],
        ],
        0.1,
        5,
        4
      ),
      0x2c5a16
    );
    // The wheel, and the glass behind and round it.
    s.add(
      ring(1.25, 0.2, 16, 5).rotateY(Math.PI / 2),
      INK,
      [2.9, 3.6, 0],
      1,
      [0, 0, 0.5]
    );
    s.add(
      sheet(
        (u, v) => {
          const a = Math.PI * (0.62 + 0.76 * u);
          const t = v * 1.12;
          return [
            Math.cos(a) * 5.1 * Math.cos(t),
            2.9 + 5.4 * Math.sin(t),
            -Math.sin(a) * 5.1 * Math.cos(t),
          ];
        },
        12,
        5,
        { thick: 0.16, angle: 1.2 }
      ),
      (c, _x, y, _z, nx) =>
        c
          .set(0x58c4e0)
          .lerp(c.clone().set(0xd8fbff), 0.75 * smooth(4, 8, y) + 0.15 * nx)
    );
  },
  { cell: 0.7, grain: 0.05 },
  true
);
