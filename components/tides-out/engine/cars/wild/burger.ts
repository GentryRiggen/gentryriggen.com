import { Vector3 } from "three";
import {
  ball,
  block,
  CHROME,
  crisp,
  drum,
  fade,
  fbm,
  GOLD,
  hoop,
  IRON,
  lathe,
  limb,
  patchy,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { both, bowl, CarSculpt, FORWARDS, guard } from "./shape";

/** Served in its basket. Please keep your wings inside the bun. */

/** Half as long and half as wide as the whole order; every layer is drawn
 *  round, 1 across, and stretched to this. */
const L = 4.35;
const W = 3.05;
const WHEELS = [
  { x: 3.05, z: 3.3, r: 1.3, w: 1.05, isFront: true },
  { x: -3, z: 3.35, r: 1.5, w: 1.25, isFront: false },
];
const TAU = Math.PI * 2;
/** The bun's crust: how high it is, `r` out from its middle. */
const CROWN = 4.72;
const dome = (r: number) =>
  CROWN + 1.2 * Math.max(0, 1 - (r / 0.98) ** 2.5) ** 0.55;

/** A ring of the order: at `u` round it, from `v` 0 (within) to 1 (out). */
const ring = (
  at: (a: number, v: number) => readonly [r: number, y: number],
  n: number,
  rows: number,
  thick = 0
) =>
  sheet(
    (u, v) => {
      const a = -u * TAU;
      const [r, y] = at(a, v);
      return [Math.cos(a) * r * L, y, Math.sin(a) * r * W];
    },
    n,
    rows,
    { thick, isLoop: true, angle: 1.1 }
  );
/** Through heights given at even steps. */
const through = (list: readonly (readonly [number, number])[], v: number) => {
  const k = Math.min(list.length - 1.0001, Math.max(0, v * (list.length - 1)));
  const i = Math.floor(k);
  const t = k - i;
  return [
    list[i][0] + (list[i + 1][0] - list[i][0]) * t,
    list[i][1] + (list[i + 1][1] - list[i][1]) * t,
  ] as const;
};

function build(): CarModel {
  const s = new CarSculpt();
  const round = (
    line: readonly (readonly [number, number])[],
    n: number,
    angle = 0.8
  ) => lathe(line, n, angle).scale(L, 1, W);

  // The basket: its floor, open weave all round, and a fat rim.
  s.coat(
    round(
      [
        [0, 1.34],
        [0.8, 1.34],
        [0.87, 1.42],
        [0.885, 1.6],
      ],
      30
    ),
    "main"
  );
  const weave = (v: number) => 0.875 + 0.1 * v;
  s.coat(
    sheet(
      (u, v) => {
        const a = -u * TAU;
        const r = weave(v);
        return [Math.cos(a) * r * L, 1.58 + 0.84 * v, Math.sin(a) * r * W];
      },
      44,
      3,
      {
        thick: 0.1,
        isLoop: true,
        angle: 1,
        keep: (u, v) => {
          const i = Math.floor(u * 44);
          return Math.abs(v - 0.5) > 0.3 || i % 2 === 0;
        },
      }
    ),
    "main"
  );
  s.coat(
    limb(
      Array.from({ length: 24 }, (_, i): At => {
        const a = (i / 24) * TAU;
        return [Math.cos(a) * 0.985 * L, 2.46, Math.sin(a) * 0.985 * W];
      }),
      0.13,
      32,
      6,
      true
    ),
    "main"
  );
  // Striped paper, standing up in points.
  const point = (a: number) => 0.34 * Math.abs(Math.sin(a * 4 + 0.4)) + 0.12;
  s.add(
    crisp(
      ring(
        (a, v) => {
          const up = point(a);
          return through(
            [
              [0.82, 1.62],
              [0.92, 2.3],
              [0.96 + 0.05 * up, 2.62 + up],
            ],
            v
          );
        },
        56,
        2
      )
    ),
    (c, x, _y, z) => {
      const i = Math.floor((Math.atan2(z / W, x / L) / TAU + 1) * 56);
      c.set(i % 2 ? 0xf8f2e4 : 0xc0302a);
    }
  );

  // The bottom bun.
  const CRUST = fade(2.3, 0xc4782a, 3.05, 0xeab566);
  s.add(
    round(
      [
        [0.8, 2.1],
        [0.9, 2.5],
        [0.93, 2.8],
        [0.9, 3.02],
        [0.6, 3.05],
      ],
      30
    ),
    CRUST
  );
  // Lettuce, all frill.
  s.coat(
    ring(
      (a, v) => {
        const wave =
          Math.sin(a * 13) +
          0.55 * Math.sin(a * 21 + 1) +
          0.5 * Math.sin(a * 5);
        return [
          0.72 + v * (0.35 + 0.03 * Math.sin(a * 9 + 2)),
          3.12 + v * v * (0.13 * wave - 0.1),
        ];
      },
      64,
      3,
      0.07
    ),
    "trim"
  );
  // The patty: charred, thick, a little rough.
  s.add(
    ring(
      (a, v) => {
        const [r, y] = through(
          [
            [0.7, 3.16],
            [0.92, 3.18],
            [0.985, 3.36],
            [0.985, 3.68],
            [0.93, 3.86],
            [0.7, 3.9],
          ],
          v
        );
        const k = fbm(Math.cos(a) * 6 + 9, y * 2.4, Math.sin(a) * 5 + 9) - 0.5;
        return [r + 0.055 * k, y + 0.1 * k];
      },
      40,
      5
    ),
    patchy(0x5a2d17, 0x33180d, 0.45)
  );
  // Cheese, on its way down.
  const drip = (a: number) =>
    0.1 +
    0.62 * Math.max(0, Math.sin(a * 3 + 0.5)) ** 5 +
    0.5 * Math.max(0, Math.sin(a * 5 + 2.4)) ** 7 +
    0.36 * Math.max(0, Math.sin(a * 7 + 1.1)) ** 6;
  s.add(
    ring(
      (a, v) => {
        const d = drip(a);
        return through(
          [
            [0.7, 3.98],
            [0.96, 3.98],
            [1.012, 3.9],
            [1.02, 3.9 - d * 0.6],
            [1.008, 3.88 - d],
          ],
          1 - v
        );
      },
      64,
      4
    ),
    patchy(0xffb41e, 0xf59a10, 2.5)
  );
  // What holds the top on: sauce, mostly.
  s.add(
    round(
      [
        [0.9, 3.9],
        [0.88, 4.46],
      ],
      24
    ),
    0xe9b46a
  );
  // Tomato: six slices, hanging out as far as they dare.
  for (const [x, z, y] of [
    [2.65, 0.75, 4.02],
    [2.35, -1.1, 4.1],
    [-0.1, 1.5, 4.1],
    [0.1, -1.62, 4.04],
    [-2.45, 1.05, 4.04],
    [-2.65, -0.75, 4.1],
  ])
    s.coat(
      lathe(
        [
          [1.5, 0],
          [1.68, 0.07],
          [1.68, 0.19],
          [1.58, 0.26],
          [1.2, 0.26],
        ],
        17,
        0.7
      ),
      "main",
      [x, y, z],
      1,
      [z * 0.03, 0, -x * 0.02]
    );
  // Pickles, cut the wavy way.
  for (const a of [0.35, 1.25, 2.1, 2.85, 3.75, 4.5, 5.5]) {
    const at: At = [Math.cos(a) * 0.86 * L, 4.32, Math.sin(a) * 0.86 * W];
    s.within(at, [Math.sin(a) * 0.16, a, -Math.cos(a) * 0.16], () => {
      s.add(ringed(0.64, 0.17), (c, x, _y, z) =>
        c.set(Math.hypot(x, z) > 0.52 ? 0x4c6b1a : 0x93ad3e)
      );
    });
  }

  // The bun on top, shiny, with a hole cut for the driver.
  s.add(
    round(
      [
        [0.7, 4.42],
        [0.9, 4.4],
        [0.975, 4.52],
        [0.985, CROWN],
        ...[0.96, 0.92, 0.85, 0.74, 0.6, 0.44, 0.25].map(
          (r) => [r, dome(r)] as const
        ),
        [0, dome(0)],
      ],
      28,
      1.2
    ),
    fade(4.4, 0xb9651c, 5.75, 0xe39a3c)
  );
  // Sesame.
  const HATCH = -0.35;
  for (let i = 0; i < 58; i += 1) {
    const r = Math.sqrt((i + 0.5) / 58) * 0.93;
    const a = i * 2.39996;
    const [x, z] = [Math.cos(a) * r * L, Math.sin(a) * r * W];
    if (Math.hypot((x - HATCH) / 1.55, z / 1.5) < 1) continue;
    const e = 0.01;
    const slope = (dome(r + e) - dome(r - e)) / (2 * e);
    const up = new Vector3(
      (-slope * Math.cos(a)) / L,
      1,
      (-slope * Math.sin(a)) / W
    ).normalize();
    s.stand(
      ball(6, 2),
      0xf8e6b8,
      [x, dome(r) + 0.02, z],
      up,
      [0.17, 0.06, 0.1],
      i * 1.7
    );
  }
  const edge = Array.from({ length: 16 }, (_, i): At => {
    const t = (i / 16) * TAU;
    const [x, z] = [HATCH + Math.cos(t) * 1.28, Math.sin(t) * 1.2];
    return [x, dome(Math.hypot(x / L, z / W)) + 0.05, z];
  });
  s.coat(limb(edge, 0.17, 20, 6, true), "main");
  s.add(
    sheet(
      (u, v) => {
        const t = -u * TAU;
        const [x, z] = [HATCH + Math.cos(t) * 1.26 * v, Math.sin(t) * 1.18 * v];
        return [x, dome(Math.hypot(x / L, z / W)) + 0.03, z];
      },
      18,
      2,
      { thick: 0, isLoop: true }
    ),
    0x5a2f14
  );

  // An onion ring to steer by, on a chip.
  s.within([1.05, 6.85, 0], [0, 0, -0.62], () => {
    s.add(
      hoop(0.54, 0.15, 16, 6),
      patchy(0xd99a3a, 0xb87320, 0.2),
      [0, 0, 0],
      1,
      [0, Math.PI / 2, 0]
    );
    s.add(block(2.2, 0.2, 0.2, 0.2), 0xf2c752, [0.98, 0, 0]);
    s.add(block(0.18, 1, 0.16, 0.2), 0xf2c752);
  });

  // A flag on a stick, with an olive on it to keep it honest.
  s.within([-2.75, 4.95, 1.2], [0.06, 0, 0.1], () => {
    s.add(
      limb(
        [
          [0, 0, 0],
          [0, 3.55, 0],
        ],
        [0.08, 0.06],
        1,
        6
      ),
      0xd8b06a
    );
    s.add(ball(10, 7), 0x6f8a2a, [0, 0.85, 0], [0.32, 0.38, 0.32]);
    s.add(ball(6, 3), 0xc8321a, [0, 1.22, 0], [0.12, 0.06, 0.12]);
    s.coat(
      sheet(
        (u, v) => [
          -1.55 * u,
          2.45 + 0.95 * v + 0.12 * Math.sin(u * 5) + (v - 0.5) * 0.2 * u,
          0.16 * Math.sin(u * 6),
        ],
        7,
        2,
        {
          thick: 0.05,
          keep: (u, v) => u < 0.86 || v > 0.99,
        }
      ),
      "trim"
    );
    s.add(ball(6, 4), GOLD, [0, 3.58, 0], 0.11);
  });

  both((z) => {
    // Bendy straws, for blowing bubbles out of the back.
    const pipe: At[] = [
      [-1.5, 1.5, z * 1.15],
      [-3.6, 1.35, z * 1.15],
      [-4.5, 1.7, z * 1.15],
      [-5.1, 2.35, z * 1.15],
    ];
    s.add(crisp(limb(pipe, 0.27, 12, 8)), (c, x) =>
      c.set(Math.floor((x + 9.02) / 0.62) % 2 ? 0xf8f2e4 : 0xc0302a)
    );
    s.add(
      ball(8, 4),
      0x2a1a14,
      [-5.12, 2.37, z * 1.15],
      [0.05, 0.2, 0.2],
      [0, 0, -0.8]
    );
    for (const w of WHEELS) {
      const inner = w.z - w.w / 2;
      s.add(
        limb(
          [
            [w.x, w.r, 0],
            [w.x, w.r, z * inner],
          ],
          0.17,
          1,
          8
        ),
        CHROME
      );
      s.coat(guard(w.r + 0.3, w.w + 0.24, 0.35, 2.8, 6), "main", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.strut(
        [w.x, w.r * 2 + 0.2, z * (w.z - 0.2)],
        [w.x * 0.86, 2.2, z * 2],
        0.14,
        0.24,
        IRON
      );
    }
    s.strut([-3.6, 1.28, z * 0.9], [3.7, 1.28, z * 0.9], 0.3, 0.3, IRON);
    bowl(s, [4.55, 2.15, z * 1.4], 0.42);
    s.strut([3.8, 1.9, z * 1.2], [4.3, 2.1, z * 1.4], 0.18, 0.18, CHROME);
    // Tail lamps: a dab of ketchup each.
    s.add(drum(0.26, 0.3, 0.2, 10), CHROME, [-4.3, 2, z * 0.62], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(ball(8, 5), 0xb81c16, [-4.42, 2, z * 0.62], [0.12, 0.23, 0.23]);
  });
  // Chips across the front, in case it bumps into anybody hungry.
  s.within([4.72, 1.38, 0], [0, 0, 0], () => {
    s.add(
      limb(
        [
          [-1.1, 0, -2.1],
          [-0.2, 0, -1.4],
          [0, 0, 0],
          [-0.2, 0, 1.4],
          [-1.1, 0, 2.1],
        ],
        0.19,
        10,
        7
      ),
      CHROME
    );
    for (let i = 0; i < 9; i += 1) {
      const k = (i - 4) / 4;
      const h = 0.95 + 0.4 * ((i * 0.618) % 1);
      s.add(
        block(0.22, h, 0.24, 0.16),
        i % 3 ? 0xf6cc58 : 0xe8b23c,
        [0.02 - 0.16 * k * k, h / 2 - 0.18, k * 0.95],
        1,
        [k * 0.12, 0, -0.1]
      );
    }
    s.coat(
      limb(
        [
          [0.08, 0.12, -1.2],
          [0.22, 0.12, 0],
          [0.08, 0.12, 1.2],
        ],
        0.16,
        6,
        6
      ),
      "main"
    );
  });
  s.add(drum(0.3, 0.3, 1.2, 10), CHROME, [4.1, 1.36, 0], 1, FORWARDS);
  return { body: s.car() };
}

/** A round of pickle with a wavy edge, lying flat about 0, 0, 0. */
const ringed = (r: number, thick: number) =>
  sheet(
    (u, v) => {
      const a = -u * TAU;
      const k = Math.min(1, Math.min(v, 1 - v) * 3);
      const out = k * (r + 0.035 * Math.cos(a * 9));
      return [Math.cos(a) * out, (v - 0.5) * thick, Math.sin(a) * out];
    },
    15,
    3,
    { thick: 0, isLoop: true, angle: 0.8 }
  );

export const burger: CarSpec = {
  id: "burger",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.4, 5.45, 0], size: 0.95 },
  roof: [3, 5.5, 0],
  back: [-3.2, 5.42, 0],
  nose: [4.95, 2.2, 0],
  lamps: [1, -1].map((z) => ({ at: [4.55, 2.15, z * 1.4] as At, r: 0.42 })),
  pipes: [
    [-5.3, 2.55, 1.15],
    [-5.3, 2.55, -1.15],
  ],
};
