import { CatmullRomCurve3, type BufferGeometry, Vector3 } from "three";
import {
  ball,
  BRASS,
  CHROME,
  crisp,
  hoop,
  IRON,
  lathe,
  limb,
  patchy,
  Sculpt,
  sheet,
  smooth,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  BACKWARDS,
  both,
  bowl,
  CarSculpt,
  Form,
  guard,
  plate,
  steer,
} from "./shape";

/** Four wheels, two wings and one very ticklish nose. */

type Key = readonly [u: number, value: number];
/** Smoothly from one value to the next. */
export const keyed =
  (keys: readonly Key[]) =>
  (u: number): number => {
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1][0]) i += 1;
    const [a, b] = [keys[i], keys[i + 1]];
    return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], u);
  };

/** A long bent body, back to front, that never leaves the middle of the car:
 *  `high` and `wide` are how far out its skin is at u, 0 to 1 along it. */
export class Spine {
  private readonly line: CatmullRomCurve3;
  constructor(
    points: readonly (readonly [x: number, y: number])[],
    readonly high: (u: number) => number,
    readonly wide: (u: number) => number = high
  ) {
    this.line = new CatmullRomCurve3(
      points.map(([x, y]) => new Vector3(x, y, 0))
    );
  }
  /** `a` round it: 0 its right side, a quarter turn its back. */
  on(u: number, a: number, lift = 0): At {
    const t = Math.min(1, Math.max(0, u));
    const c = this.line.getPointAt(t);
    const d = this.line.getTangentAt(t);
    const up = Math.sin(a) * (this.high(t) + lift);
    return [
      c.x - d.y * up,
      c.y + d.x * up,
      Math.cos(a) * (this.wide(t) + lift),
    ];
  }
  /** Which way it is going there: up is this much turned from +x. */
  lean(u: number): number {
    const d = this.line.getTangentAt(u);
    return Math.atan2(d.y, d.x);
  }
  out(u: number, a: number): Vector3 {
    const [p, q] = [this.on(u, a), this.on(u, a, 0.1)];
    return new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
  }
  skin(
    [u0, u1]: readonly [number, number],
    [a0, a1]: readonly [number, number],
    along: number,
    round: number,
    lift: (u: number, a: number) => number = () => 0
  ): BufferGeometry {
    return sheet(
      (i, j) => {
        const u = u0 + (u1 - u0) * i;
        const a = a0 + (a1 - a0) * j;
        return this.on(u, a, lift(u, a));
      },
      along,
      round,
      { thick: 0, angle: 1 }
    );
  }
}

const BODY = new Spine(
  [
    [-5.62, 5.1],
    [-5.1, 3.95],
    [-3.95, 3.08],
    [-2, 2.75],
    [0, 2.8],
    [1.7, 3.1],
    [2.8, 4.05],
    [3.25, 5.35],
    [4, 6.35],
  ],
  keyed([
    [0, 0.08],
    [0.12, 0.3],
    [0.28, 0.72],
    [0.44, 1.16],
    [0.58, 1.22],
    [0.68, 1.1],
    [0.8, 0.78],
    [0.92, 0.62],
    [1, 0.66],
  ]),
  keyed([
    [0, 0.08],
    [0.12, 0.28],
    [0.28, 0.72],
    [0.44, 1.3],
    [0.58, 1.38],
    [0.68, 1.15],
    [0.8, 0.72],
    [0.92, 0.58],
    [1, 0.66],
  ])
);

/** The skull about its own middle, nose along +x. */
const JAW = -0.1;
const SKULL = new Form([
  [-1.05, 0.05, 0.5, 0.52],
  [-0.6, 0.18, 0.78, 0.86, 0.85],
  [0.1, 0.22, 0.86, 0.94, 0.75],
  [0.8, 0.1, 0.62, 0.68, 0.7],
  [1.6, 0.04, 0.48, 0.52, 0.72],
  [2.2, 0.06, 0.46, 0.5, 0.75],
  [2.5, 0.04, 0.26, 0.3, 0.85],
  [2.56, 0.04, 0.06, 0.08],
]);
const CHIN = new Form([
  [-0.1, 0, 0.3, 0.66, 0.8],
  [0.9, 0, 0.26, 0.6, 0.72],
  [1.9, 0.02, 0.22, 0.42, 0.75],
  [2.2, 0.05, 0.12, 0.22, 0.85],
  [2.25, 0.05, 0.03, 0.06],
]);
const IVORY = 0xf2e6c8;
const HORN = 0x3a2c2a;
const LEATHER = patchy(0x5a2c16, 0x743c22, 0.5);
const MOUTH = patchy(0x7a1a1e, 0xa82c30, 0.5);
const HEAD: At = [4.15, 6.35, 0];
const TILT = -0.16;
const WHEELS = [
  { x: 2.85, z: 2.75, r: 1.3, w: 1, isFront: true },
  { x: -2.7, z: 2.9, r: 1.6, w: 1.25, isFront: false },
];

const claw = (r: number, h: number, n = 5) =>
  lathe(
    [
      [r, 0],
      [r * 0.7, h * 0.5],
      [0, h],
    ],
    n,
    1.2
  );

function build(): CarModel {
  const s = new CarSculpt();
  const glow = new Sculpt();

  // Hide over the back and sides; plates, one lapping the next, below.
  const [A, B] = [-0.72, Math.PI + 0.72];
  s.coat(BODY.skin([0, 1], [A, B], 22, 14), "main");
  const PLATES = 13;
  s.coat(
    BODY.skin([0.1, 1], [B, A + Math.PI * 2], PLATES * 2, 5, (u, a) => {
      const k = ((u - 0.1) / 0.9) * PLATES;
      const t = k - Math.floor(k + 1e-6);
      return (
        0.1 * (1 - t) * Math.min(1, (a - B) * 5, (A + Math.PI * 2 - a) * 5)
      );
    }),
    "trim"
  );
  s.coat(BODY.skin([0, 0.1], [B, A + Math.PI * 2], 4, 6), "main");

  // Spikes all down the back, but not where you sit.
  for (let i = 0; i < 16; i += 1) {
    const u = 0.05 + (i / 15) * 0.9;
    if (u > 0.4 && u < 0.67) continue;
    const at = BODY.on(u, Math.PI / 2, -0.08);
    const k = 0.35 + 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.35 + 0.02));
    s.coat(
      plate(
        [
          [0.42, -0.1],
          [0.1, 0.55],
          [-0.42, 1.12],
          [-0.3, 0.45],
          [-0.42, -0.1],
        ],
        0.2,
        0.06,
        [],
        1
      ),
      "trim",
      at,
      Math.max(0.34, k),
      [0, 0, BODY.lean(u)]
    );
  }
  // The spade on the end of its tail.
  s.within([-5.61, 5.08, 0], [0, 0, BODY.lean(0.01) + Math.PI], () =>
    s.coat(
      plate(
        [
          [-0.15, -0.12],
          [0.12, -0.72],
          [0.5, -0.4],
          [1.25, 0],
          [0.5, 0.4],
          [0.12, 0.72],
          [-0.15, 0.12],
        ],
        0.24,
        0.09
      ),
      "trim",
      [0, 0, 0],
      1,
      [Math.PI / 2, 0, 0]
    )
  );

  // The head.
  s.within(HEAD, [0, 0, TILT], () => {
    const top = SKULL.skin(-1.05, 2.56, 6, 16, 1);
    const at = top.getAttribute("position");
    for (let i = 0; i < at.count; i += 1)
      if (at.getX(i) > 0.2) at.setY(i, Math.max(at.getY(i), JAW));
    top.deleteAttribute("normal");
    top.computeVertexNormals();
    s.coat(top, "main");
    s.add(
      sheet(
        (u, v) => {
          const x = 0.2 + 2.3 * u;
          return [x, JAW - 0.02, (1 - 2 * v) * SKULL.slice(x)[2] * -0.92];
        },
        6,
        2,
        { thick: 0 }
      ),
      MOUTH
    );
    s.within([0.05, -0.36, 0], [0, 0, -0.32], () => {
      s.coat(CHIN.skin(-0.1, 2.25, 4, 12, 1), "main");
      s.add(
        sheet(
          (u, v) => {
            const x = 2.1 * u;
            const w = CHIN.slice(x)[2] * 0.82;
            const k = 1 - 2 * v;
            return [x, CHIN.top(x, k * w) + 0.02, k * w];
          },
          5,
          4,
          { thick: 0 }
        ),
        MOUTH
      );
      // A forked tongue.
      for (const z of [-1, 1])
        s.add(
          limb(
            [
              [0.6, 0.3, 0],
              [1.4, 0.36, 0],
              [2, 0.42, z * 0.06],
              [2.5, 0.62, z * 0.24],
            ],
            (u) => 0.12 - 0.09 * u,
            6,
            5
          ),
          0xd8424c
        );
      both((z) => {
        for (let i = 0; i < 5; i += 1) {
          const x = 0.85 + i * 0.29;
          const w = CHIN.slice(x)[2] * 0.82;
          s.add(
            claw(0.08, i === 4 ? 0.4 : 0.24),
            IVORY,
            [x, CHIN.top(x, w) - 0.03, z * w],
            1,
            [z * 0.12, 0, 0.12]
          );
        }
      });
    });
    // Something is cooking at the back of there.
    glow.within(HEAD, [0, 0, TILT], () =>
      glow.add(ball(10, 6), 0xff9a24, [0.5, -0.24, 0], [0.42, 0.2, 0.4])
    );
    both((z) => {
      [0.26, 0.3, 0.26, 0.34, 0.52, 0.34].forEach((h, i) => {
        const x = 0.85 + i * 0.28;
        const w = SKULL.slice(x)[2] * 0.88;
        s.add(claw(0.09, h), IVORY, [x, JAW + 0.05, z * w], 1, [
          Math.PI - z * 0.1,
          0,
          0,
        ]);
      });
      // Horns: two long, swept back and up at the tips.
      s.add(
        limb(
          [
            [-0.35, 0.85, z * 0.5],
            [-1.05, 1.35, z * 0.8],
            [-1.95, 1.6, z * 0.98],
            [-2.75, 2.15, z * 0.85],
          ],
          (u) => (0.29 + (Math.round(u * 9) % 2) * 0.05) * (1 - u) + 0.02,
          9,
          7
        ),
        (c, x) => c.set(x < -1.9 ? 0x8a6a4c : HORN)
      );
      // Short ones off the cheeks, and a frill between.
      for (const [x, y, w, l] of [
        [-0.45, 0.3, 0.82, 1],
        [-0.35, -0.08, 0.78, 0.8],
      ])
        s.add(
          limb(
            [
              [x, y, z * w],
              [x - 0.5 * l, y - 0.02, z * (w + 0.36 * l)],
              [x - 1.05 * l, y + 0.12, z * (w + 0.42 * l)],
            ],
            (u) => 0.15 * (1 - u) + 0.015,
            4,
            5
          ),
          HORN
        );
      // Eyes, narrow, under a brow.
      s.within([0.52, 0.5, z * 0.68], [0, z * -0.55, 0], () => {
        s.add(ball(10, 7), 0xffd21c, [0, 0, 0], [0.26, 0.24, 0.24]);
        s.add(ball(6, 5), 0x0c0c10, [0.16, 0, 0], [0.11, 0.21, 0.06]);
        s.add(ball(4, 2), 0xffffff, [0.24, 0.09, z * 0.05], 0.04);
      });
      s.coat(
        limb(
          [
            [-0.05, 0.86, z * 0.84],
            [0.4, 0.78, z * 0.82],
            [0.95, 0.52, z * 0.52],
          ],
          (u) => 0.06 + 0.13 * Math.sin(Math.PI * u ** 0.7),
          6,
          7
        ),
        "main"
      );
      // Nostrils, and what comes of not sneezing.
      s.coat(ball(8, 6), "main", [2.12, 0.44, z * 0.26], [0.3, 0.2, 0.19]);
      s.add(ball(6, 4), 0x140a0c, [2.3, 0.5, z * 0.3], [0.12, 0.09, 0.08]);
      s.coat(
        lathe(
          [
            [0.13, 0],
            [0, 0.36],
          ],
          5,
          1.2
        ),
        "trim",
        [1.35, SKULL.top(1.35, 0.2) - 0.04, z * 0.2],
        1,
        [0, 0, 0.35]
      );
    });
  });

  // Wings, half folded, so there is room to steer between them.
  both((z) => {
    const p = (x: number, y: number, w: number): At => [x, y, z * w];
    const shoulder = p(1, 3.75, 0.95);
    const elbow = p(-0.1, 5.35, 2.2);
    const wrist = p(1.05, 6.95, 2.95);
    const tips = [
      p(-3.9, 7.7, 4.25),
      p(-4.25, 6, 4.1),
      p(-3.7, 4.55, 3.35),
      p(-2.2, 3.75, 1.55),
    ];
    s.coat(
      limb([shoulder, p(0.2, 4.65, 1.75), elbow], [0.36, 0.22], 6, 8),
      "main"
    );
    s.coat(limb([elbow, p(0.35, 6.3, 2.7), wrist], [0.24, 0.17], 5, 8), "main");
    s.coat(ball(9, 6), "main", elbow, 0.26);
    s.coat(ball(9, 6), "main", wrist, 0.22);
    s.add(
      limb([wrist, p(1.5, 7.25, 3), p(1.75, 7.75, 2.95)], [0.14, 0.02], 4, 5),
      IVORY
    );
    // Where each finger is, u along it: a little bowed.
    const finger = (i: number, u: number): At => {
      const from = i === 3 ? shoulder : wrist;
      const to = tips[i];
      const sag = Math.sin(Math.PI * u) * (i === 3 ? 0.1 : 0.42);
      return [
        from[0] + (to[0] - from[0]) * u,
        from[1] + (to[1] - from[1]) * u + sag,
        from[2] + (to[2] - from[2]) * u + z * sag * 0.35,
      ];
    };
    for (let i = 0; i < 3; i += 1)
      s.coat(
        limb(
          [0, 0.33, 0.66, 1].map((u) => finger(i, u)),
          (u) => 0.13 - 0.09 * u,
          5,
          5
        ),
        "main"
      );
    // Skin between them, scalloped at the edge.
    const skin = (from: number, to: number) => {
      const g = sheet(
        (u, v) => {
          const reach = 1 - 0.2 * Math.sin(Math.PI * v);
          const w = v;
          const a = finger(from, u * reach);
          // The last piece ends on the body, by way of the elbow.
          const b = finger(to, u * reach);
          const belly = Math.sin(Math.PI * v) * Math.sin(Math.PI * u) * 0.22;
          return [
            a[0] + (b[0] - a[0]) * w,
            a[1] + (b[1] - a[1]) * w,
            a[2] + (b[2] - a[2]) * w - z * belly,
          ];
        },
        5,
        4,
        { thick: 0.07 * z, angle: 1.2 }
      );
      return g;
    };
    for (let i = 0; i < 2; i += 1)
      s.within([0, 0, 0], [0, 0, 0], () => s.coat(skin(i, i + 1), "trim"));
    s.coat(
      sheet(
        (u, v) => {
          const reach = 1 - 0.2 * Math.sin(Math.PI * v);
          const a = finger(2, u * reach);
          const b = finger(3, u * reach);
          // Its front edge runs down the arm.
          const bent = Math.sin(Math.PI * v) * (1 - u);
          return [
            a[0] + (b[0] - a[0]) * v - 1.1 * bent,
            a[1] + (b[1] - a[1]) * v,
            a[2] + (b[2] - a[2]) * v + z * 0.25 * bent,
          ];
        },
        6,
        5,
        { thick: 0.07 * z, angle: 1.2 }
      ),
      "trim"
    );
    s.coat(ball(10, 6), "main", [0.95, 3.6, z * 0.85], [0.85, 0.7, 0.6]);

    // Haunches and feet: claws round the footpegs.
    s.coat(
      ball(10, 7),
      "main",
      [-1.35, 2.75, z * 1.15],
      [1.2, 1.12, 0.72],
      [0, 0, -0.35]
    );
    s.coat(
      limb(
        [
          [-0.9, 2.2, z * 1.6],
          [-0.15, 1.85, z * 1.85],
          [-0.55, 1.35, z * 1.9],
          [-0.1, 1.02, z * 1.9],
        ],
        (u) => 0.44 - 0.22 * u,
        6,
        6
      ),
      "main"
    );
    s.coat(
      limb(
        [
          [1.9, 3, z * 0.85],
          [2, 2.35, z * 1.25],
          [2.65, 2.75, z * 1.4],
          [3.35, 2.9, z * 1.15],
        ],
        (u) => 0.36 - 0.2 * u,
        6,
        6
      ),
      "main"
    );
    for (const k of [-1, 0, 1]) {
      s.add(
        limb(
          [
            [-0.12, 1.06, z * 1.9 + k * 0.1],
            [0.35, 1.05, z * 1.9 + k * 0.26],
            [0.78, 0.82, z * 1.9 + k * 0.3],
          ],
          [0.14, 0.02],
          3,
          4
        ),
        IVORY
      );
      s.add(
        limb(
          [
            [3.3, 2.92, z * 1.15 + k * 0.08],
            [3.65, 3.02, z * 1.15 + k * 0.2],
            [3.95, 2.78, z * 1.15 + k * 0.22],
          ],
          [0.11, 0.02],
          2,
          4
        ),
        IVORY
      );
    }

    // What it rides on.
    s.strut([-3.3, 1.4, z * 0.7], [3.4, 1.5, z * 0.7], 0.28, 0.26, IRON);
    s.strut([3.3, 1.5, z * 0.7], [3.75, 2.6, z * 0.6], 0.2, 0.22, IRON);
    s.strut([0.1, 0.92, z * 0.7], [0.1, 0.92, z * 2.3], 0.18, 0.2, CHROME);
    for (const w of WHEELS) {
      s.strut([w.x, w.r, 0], [w.x, w.r, z * (w.z - w.w / 2)], 0.3, 0.3, IRON);
      s.strut(
        [w.x - 0.15, w.r, z * (w.z - w.w / 2 - 0.2)],
        [w.x - 0.35, 2.75, z * 0.85],
        0.2,
        0.22,
        CHROME
      );
      s.coat(guard(w.r + 0.3, w.w + 0.24, 0.45, 2.7, 5), "trim", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.strut(
        [w.x, w.r * 2 + 0.2, z * w.z],
        [w.x - 0.1, 2.6, z * 1],
        0.12,
        0.2,
        IRON
      );
    }
    bowl(s, [4.1, 2.35, z * 1.55], 0.36);
    s.strut([3.75, 2.2, z * 0.6], [3.9, 2.3, z * 1.5], 0.14, 0.16, CHROME);
    s.add(
      limb(
        [
          [-0.8, 1.55, z * 0.95],
          [-2.6, 1.5, z * 1.2],
          [-4.1, 1.8, z * 1.1],
          [-4.75, 2.25, z * 1.1],
        ],
        0.22,
        6,
        6
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.22, -0.1],
          [0.35, 0.22],
          [0.33, 0.3],
          [0, 0.02],
        ],
        11
      ),
      CHROME,
      [-4.76, 2.26, z * 1.1],
      1,
      [0, 0, BACKWARDS[2] - 0.5]
    );
    // Reins, for show. Nobody steers a dragon.
    s.add(
      limb(
        [
          [5.35, 6.1, z * 0.62],
          [4, 6, z * 0.95],
          [2.3, 5.6, z * 0.72],
          [1.05, 5.35, z * 0.45],
        ],
        0.05,
        5,
        3
      ),
      0x3a1d10
    );
    s.add(hoop(0.15, 0.045, 7, 3), BRASS, [5.38, 6.12, z * 0.6]);
  });
  s.add(
    limb(
      [
        [3.4, 1.75, -2.1],
        [4, 1.85, -1.4],
        [4.2, 1.88, 0],
        [4, 1.85, 1.4],
        [3.4, 1.75, 2.1],
      ],
      0.19,
      8,
      6
    ),
    CHROME
  );

  // The saddle: a blanket, a seat with a high back, and girths.
  s.add(
    crisp(BODY.skin([0.47, 0.645], [0.35, Math.PI - 0.35], 5, 7, () => 0.08)),
    (c, x) =>
      c.set([0xc8321a, 0xf0e2c0, 0x23566a][Math.floor((x + 6) / 0.32) % 3])
  );
  s.add(
    sheet(
      (u, v) => BODY.on(0.49 + 0.14 * u, 0.7 + (Math.PI - 1.4) * v, 0.22),
      3,
      6,
      { thick: 0.2, angle: 1 }
    ),
    LEATHER
  );
  s.add(
    limb(
      [
        [-1.35, 4, -0.95],
        [-1.6, 4.65, -0.78],
        [-1.7, 4.95, 0],
        [-1.6, 4.65, 0.78],
        [-1.35, 4, 0.95],
      ],
      0.18,
      9,
      6
    ),
    LEATHER
  );
  s.add(
    ball(10, 6),
    LEATHER,
    [-1.55, 4.45, 0],
    [0.15, 0.48, 0.78],
    [0, 0, 0.2]
  );
  steer(s, [0.72, 5.15, 0], 0.5, 0.5);
  return { body: s.car(), glow: glow.bare() };
}

export const dragon: CarSpec = {
  id: "dragon",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.65, 4.08, 0], size: 0.95 },
  roof: [4.2, 7.35, 0],
  back: [-2.9, 3.8, 0],
  nose: [6.7, 5.95, 0],
  lamps: [1, -1].map((z) => ({ at: [4.1, 2.35, z * 1.55] as At, r: 0.36 })),
  pipes: [
    [-5.05, 2.45, 1.1],
    [-5.05, 2.45, -1.1],
  ],
};
