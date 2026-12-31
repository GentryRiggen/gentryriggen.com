import { Vector3 } from "three";
import {
  ball,
  block,
  chain,
  CHROME,
  crisp,
  drum,
  fade,
  IRON,
  lathe,
  limb,
  metal,
  patchy,
  sheet,
  strap,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  both,
  bowl,
  CarSculpt,
  guard,
  ovalLine,
  plate,
  rivets,
  steer,
} from "./shape";

/** The finest motor car a plumber ever built. Nobody involved is joking. */

const PORCELAIN = 0xf4f1e8;
const GILT = metal(0xd9a032, 0.15);
const FLOOR = 1.62;
const RIM = 4.05;
const WHEELS = [
  { x: 2.55, z: 2.7, r: 1.3, w: 1, isFront: true },
  { x: -2.5, z: 2.9, r: 1.7, w: 1.4, isFront: false },
];
/** Lying flat: what `plate` draws in x, y goes to x, -z. */
const FLAT: At = [-Math.PI / 2, 0, 0];

/** The bowl's outline from its foot to its rim: height, and how far it goes
 *  back, forwards and out to the side. */
const BOWL = [
  [FLOOR, 1.5, 1.55, 1.22],
  [1.8, 1.48, 1.52, 1.2],
  [2.1, 1.2, 1.15, 0.92],
  [2.5, 1.15, 1.2, 0.95],
  [2.9, 1.35, 1.65, 1.25],
  [3.35, 1.55, 2.05, 1.54],
  [3.75, 1.62, 2.24, 1.68],
  [RIM, 1.66, 2.34, 1.76],
] as const;
const oval = (a: number, back: number, front: number, side: number): At => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [(c > 0 ? front : back) * c, 0, side * s];
};

function build(): CarModel {
  const s = new CarSculpt();
  // The floor it stands on, tiled.
  s.coat(
    plate(ovalLine(3.85, 1.95, 24, 0.32), 0.36, 0.12, [], 1),
    "trim",
    [-0.15, 1.4, 0],
    1,
    FLAT
  );
  s.add(
    crisp(
      sheet((u, v) => [-3.75 + u * 7.2, FLOOR, 1.7 - v * 3.4], 15, 7, {
        thick: 0,
      })
    ),
    (c, x, _y, z) => {
      const [i, j] = [
        Math.floor((x + 3.75) / 0.48),
        Math.floor((1.7 - z) / 0.4857),
      ];
      c.set((i + j) % 2 ? 0x20252b : 0xf1ece0);
    }
  );

  // The bowl.
  s.coat(
    sheet(
      (u, v) => {
        const k = Math.min(
          BOWL.length - 1.001,
          Math.max(0, v * (BOWL.length - 1))
        );
        const i = Math.floor(k);
        const t = k - i;
        const [y, b, f, w] = BOWL[i].map(
          (x, n) => x + (BOWL[i + 1][n] - x) * t
        );
        const p = oval(-u * Math.PI * 2, b, f, w);
        return [p[0], y, p[2]];
      },
      26,
      BOWL.length - 1,
      { thick: 0, isLoop: true, angle: 1 }
    ),
    "main"
  );
  const round = (y: number, grow: number, n = 20): At[] =>
    Array.from({ length: n }, (_, i): At => {
      const p = oval(
        (i / n) * Math.PI * 2,
        1.62 + grow,
        2.3 + grow,
        1.72 + grow
      );
      return [p[0], y, p[2]];
    });
  s.coat(limb(round(RIM, 0.04), 0.17, 26, 6, true), "main");
  s.add(
    sheet(
      (u, v) => {
        const p = oval(u * Math.PI * 2, 1.6 * v, 2.28 * v, 1.7 * v);
        return [p[0], RIM - 0.25, p[2]];
      },
      20,
      1,
      { thick: 0, isLoop: true }
    ),
    0x4a7f8c
  );
  s.add(
    limb(
      round(1.72, -0.02).map(([x, y, z]): At => [x * 0.72 - 0.05, y, z * 0.72]),
      0.09,
      20,
      4,
      true
    ),
    CHROME
  );
  // Bolts that hold it down, under brass caps.
  both((z) =>
    s.add(ball(8, 5), GILT, [-0.4, 1.68, z * 1.36], [0.16, 0.18, 0.16])
  );

  // The seat, and its lid up behind the driver.
  const ring = ovalLine(2.02, 1.72, 22).map(([x, y]): [number, number] => [
    x > 0 ? x * 1.12 : x * 0.88,
    y,
  ]);
  s.coat(
    plate(ring, 0.26, 0.11, [ovalLine(1.34, 1.14, 16).reverse()]),
    "trim",
    [0.05, RIM + 0.28, 0],
    1,
    FLAT
  );
  s.within([-1.72, RIM + 0.3, 0], [0, 0, 0.2], () => {
    s.coat(
      plate(
        ovalLine(1.62, 1.5, 22, 0.86).map(([z, y]): [number, number] => [
          z,
          y > 0 ? y * 0.32 + 0.82 : y * 0.42 + 0.82,
        ]),
        0.24,
        0.1
      ),
      "trim",
      [0, 0, 0],
      1,
      [0, Math.PI / 2, 0]
    );
    // Buttoned leather on it: this is a gentleman's car.
    s.add(
      ball(14, 8),
      patchy(0x6b2a1a, 0x7d3420, 0.6),
      [0.12, 0.84, 0],
      [0.17, 0.44, 1.18]
    );
    for (const [y, z] of [
      [1, -0.5],
      [1, 0.5],
      [0.84, 0],
      [0.62, -0.5],
      [0.62, 0.5],
      [0.84, -0.88],
      [0.84, 0.88],
    ])
      s.add(ball(4, 2), GILT, [0.27, y, z], 0.07);
  });
  both((z) =>
    s.add(drum(0.13, 0.13, 0.4, 9), CHROME, [-1.66, RIM + 0.36, z * 0.62], 1, [
      Math.PI / 2,
      0,
      0,
    ])
  );

  // The cistern.
  s.coat(
    plate(ovalLine(0.74, 1.82, 20, 0.3), 2.05, 0.16),
    "main",
    [-2.88, 3.92, 0],
    1,
    FLAT
  );
  s.coat(
    plate(ovalLine(0.9, 1.98, 20, 0.3), 0.34, 0.13),
    "main",
    [-2.88, 5.1, 0],
    1,
    FLAT
  );
  s.add(
    limb(
      ovalLine(0.77, 1.85, 24, 0.3).map(([x, z]): At => [x - 2.88, 3.12, z]),
      0.06,
      24,
      4,
      true
    ),
    GILT
  );
  // The maker's arms on the back of it: a crown over a shield.
  s.within([-3.66, 4.05, 0], [0, -Math.PI / 2, 0], () => {
    s.add(plate(ovalLine(0.72, 0.56, 20), 0.12, 0.05, [], 1), GILT);
    s.coat(plate(ovalLine(0.6, 0.45, 20), 0.18, 0.05, [], 1), "trim");
    s.add(
      plate(
        [
          [-0.26, 0],
          [-0.32, 0.24],
          [-0.14, 0.12],
          [0, 0.3],
          [0.14, 0.12],
          [0.32, 0.24],
          [0.26, 0],
        ],
        0.26,
        0.04
      ),
      GILT,
      [0, -0.02, 0]
    );
    s.add(block(0.56, 0.1, 0.26), GILT, [0, -0.16, 0]);
  });
  rivets(
    s,
    [-1, 1].flatMap((z) => [4.62, 3.45].map((y): At => [-3.62, y, z * 1.48])),
    GILT,
    0.12
  );
  // Two fat pipes down from it into the works.
  both((z) => {
    s.add(
      limb(
        [
          [-2.9, 3, z * 0.6],
          [-2.9, 2.3, z * 0.6],
          [-2.4, 1.95, z * 0.55],
          [-1.2, 2.2, z * 0.4],
        ],
        0.26,
        7,
        7
      ),
      CHROME
    );
    s.add(drum(0.36, 0.36, 0.16, 12), GILT, [-2.9, 2.72, z * 0.6]);
  });

  // The chain: up over the driver's left hand.
  s.add(drum(0.28, 0.2, 0.3, 12), CHROME, [-2.9, 5.4, -1.45]);
  s.add(
    limb(
      [
        [-2.9, 5.4, -1.45],
        [-2.9, 7, -1.75],
        [-2.55, 7.6, -1.95],
        [-1.7, 7.65, -2.05],
        [-1.35, 7.35, -2.05],
      ],
      0.11,
      13,
      6
    ),
    CHROME
  );
  chain(
    s,
    [
      [-1.35, 7.25, -2.05],
      [-1.42, 6.5, -2.08],
      [-1.6, 5.85, -2.1],
    ],
    0.34,
    CHROME,
    4,
    6
  );
  s.within([-1.66, 5.6, -2.1], [0, 0, -0.25], () => {
    s.coat(
      lathe(
        [
          [0, -0.62],
          [0.2, -0.56],
          [0.24, -0.38],
          [0.12, -0.1],
          [0.15, 0.1],
          [0.07, 0.24],
          [0, 0.26],
        ],
        12,
        0.9
      ),
      "trim"
    );
  });
  // A brush for an aerial.
  s.add(
    lathe(
      [
        [0.26, 0],
        [0.42, 0.08],
        [0.4, 0.75],
        [0.46, 0.82],
        [0.3, 0.8],
        [0, 0.5],
      ],
      14
    ),
    CHROME,
    [-3, 5.24, 1.5]
  );
  s.add(
    limb(
      [
        [-3, 5.6, 1.5],
        [-3.05, 6.9, 1.62],
        [-3.3, 8, 1.72],
      ],
      [0.1, 0.07],
      8,
      7
    ),
    GILT
  );
  s.within([-3.42, 8.45, 1.75], [0.1, 0, 0.22], () => {
    s.add(ball(8, 6), 0xc4d6d8, [0, 0, 0], [0.35, 0.58, 0.35]);
    const up = new Vector3();
    for (let i = 0; i < 44; i += 1) {
      const y = 1 - (2 * (i + 0.5)) / 44;
      const a = i * 2.39996;
      const r = Math.sqrt(1 - y * y);
      up.set(Math.cos(a) * r, y * 0.6, Math.sin(a) * r).normalize();
      s.stand(
        lathe(
          [
            [0.12, 0],
            [0, 0.24],
          ],
          4,
          1
        ),
        fade(0, 0xb4cdd3, 0.2, 0xffffff),
        [Math.cos(a) * r * 0.31, y * 0.54, Math.sin(a) * r * 0.31],
        up,
        1,
        a
      );
    }
  });

  // The front: a heated towel rail, with the towel on it.
  both((z) => {
    s.add(
      limb(
        [
          [3.55, 1.5, z * 1.2],
          [3.6, 2.6, z * 1.2],
          [3.55, 3.55, z * 1.12],
          [3.4, 3.72, z * 0.95],
        ],
        0.13,
        9,
        7
      ),
      CHROME
    );
    bowl(s, [3.75, 2.95, z * 1.68], 0.42);
    s.strut([3.4, 2.95, z * 1.6], [3.58, 2.9, z * 1.15], 0.14, 0.16, CHROME);
  });
  for (const y of [1.85, 2.2, 2.55, 2.9, 3.25])
    s.add(drum(0.085, 0.085, 2.4, 8), CHROME, [3.58, y, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  s.add(drum(0.13, 0.13, 1.95, 9), CHROME, [3.4, 3.72, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.within([3.72, 0, 0.42], [0, 0, 0], () =>
    s.add(
      crisp(
        sheet(
          (u, v) => [
            0.06 * Math.sin(u * 9) + (v > 0.85 ? -0.5 * (v - 0.85) : 0),
            2.12 + v * 1.24,
            0.5 - u,
          ],
          4,
          9,
          { thick: 0.1 }
        )
      ),
      (c, _x, y) => c.set(y < 2.55 && y > 2.28 ? 0xc8321a : PORCELAIN)
    )
  );
  s.add(
    limb(
      [
        [3.85, 1.35, -2],
        [4.15, 1.4, -1.2],
        [4.25, 1.42, 0],
        [4.15, 1.4, 1.2],
        [3.85, 1.35, 2],
      ],
      0.2,
      11,
      7
    ),
    CHROME
  );
  both((z) =>
    s.strut([3.2, 1.4, z * 0.8], [4.2, 1.42, z * 0.8], 0.2, 0.26, IRON)
  );

  // To steer by.
  steer(s, [1.55, 5.45, 0], 0.62, 0.55);
  s.add(
    limb(
      [
        [2.45, 4.88, 0],
        [2.85, 4.2, 0],
        [2.85, 1.6, 0],
      ],
      0.13,
      10,
      8
    ),
    CHROME
  );
  s.add(drum(0.3, 0.22, 0.3, 12), GILT, [2.85, 1.75, 0]);

  both((z) => {
    // Paper to either side, where the mirrors would be.
    s.add(
      limb(
        [
          [1.4, RIM - 0.1, z * 1.6],
          [1.5, 4.9, z * 2.1],
          [1.5, 5.3, z * 2.35],
        ],
        0.09,
        8,
        7
      ),
      CHROME
    );
    s.within([1.5, 5.35, z * 2.85], [0, -z * 0.45, 0], () => {
      s.add(
        lathe(
          [
            [0.2, -0.5],
            [0.55, -0.5],
            [0.58, -0.46],
            [0.58, 0.46],
            [0.55, 0.5],
            [0.2, 0.5],
          ],
          16
        ),
        PORCELAIN,
        [0, 0, 0],
        1,
        [Math.PI / 2, 0, 0]
      );
      s.add(drum(0.205, 0.205, 1.02, 10), 0x9a7248, [0, 0, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(drum(0.1, 0.1, 1.3, 8), CHROME, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
      // The loose end, flying.
      s.add(
        strap(
          [
            [0.15, 0.55, 0],
            [-0.35, 0.56, 0],
            [-1.05, 0.25, 0],
            [-1.75, 0.5, 0],
            [-2.35, 0.2, 0],
          ],
          () => 0.44,
          7,
          0.03
        ),
        PORCELAIN
      );
    });
    // Exhausts, four of them, bent by a man who does U-bends.
    for (const [k, y] of [
      [1.05, 2.05],
      [1.62, 1.75],
    ]) {
      s.add(
        limb(
          [
            [0.6, 2, z * 1.1],
            [0, y - 0.05, z * (k + 0.2)],
            [-2.6, y - 0.1, z * k],
            [-3.7, y, z * k],
            [-4.35, y + 0.5, z * k],
          ],
          0.22,
          8,
          7
        ),
        CHROME
      );
      s.add(
        lathe(
          [
            [0.22, -0.12],
            [0.32, 0.16],
            [0.31, 0.24],
            [0, 0.02],
          ],
          10,
          0.9
        ),
        CHROME,
        [-4.36, y + 0.51, z * k],
        1,
        [0, 0, Math.PI / 2 - 0.6]
      );
    }
    for (const w of WHEELS) {
      s.add(
        drum(0.17, 0.17, w.z - w.w / 2, 8),
        CHROME,
        [w.x, w.r, (z * (w.z - w.w / 2)) / 2],
        1,
        [Math.PI / 2, 0, 0]
      );
      s.coat(guard(w.r + 0.3, w.w + 0.3, 0.3, 2.75, 9), "main", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.strut(
        [w.x, w.r * 2 + 0.2, z * (w.z - 0.2)],
        [w.x, FLOOR - 0.1, z * 1.7],
        0.14,
        0.2,
        CHROME
      );
    }
  });
  return { body: s.car() };
}

export const toilet: CarSpec = {
  id: "toilet",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.05, 4.1, 0], size: 0.95 },
  roof: [3.3, 3.8, 0],
  back: [-2.9, 5.28, 0],
  nose: [4.3, 1.9, 0],
  lamps: [1, -1].map((z) => ({ at: [3.75, 2.95, z * 1.68] as At, r: 0.42 })),
  pipes: [
    [-4.6, 2.7, 1.05],
    [-4.6, 2.7, -1.05],
    [-4.6, 2.4, 1.62],
    [-4.6, 2.4, -1.62],
  ],
};
