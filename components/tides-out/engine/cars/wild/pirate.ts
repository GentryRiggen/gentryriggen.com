import {
  ball,
  beam,
  BRASS,
  crisp,
  drum,
  fade,
  GOLD,
  hoop,
  IRON,
  lathe,
  limb,
  metal,
  noise,
  patchy,
  rope,
  ROPE,
  sheet,
  smooth,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { BACKWARDS, both, CarSculpt, FORWARDS, plate } from "./shape";

/** A galleon off a very small ocean, on the wheels of a very big cart. */

const OAK = patchy(0x7a4a26, 0x9a6234, 0.8, 0.3);
const DARK = patchy(0x4a2c18, 0x5f3a20, 0.9, 0.3);
const GUN = metal(0x3b4046, 0.35);
const GILT = 0xd9962a;
const BLACK = 0x1c1d22;
const BONE = 0xf0e6cc;
const WHEELS = [
  { x: 2.7, z: 2.75, r: 1.4, w: 0.95, isFront: true },
  { x: -2.7, z: 2.85, r: 1.65, w: 1.15, isFront: false },
];

/** Half the hull's width along it, and where its foot and its rail are. */
const wide = (u: number) =>
  u > 0.5
    ? 2.12 * Math.max(0.03, 1 - ((u - 0.5) / 0.5) ** 2.4) ** 0.62
    : 1.78 + 0.34 * smooth(0, 0.45, u);
const foot = (u: number) =>
  1.35 + 1.3 * smooth(0.68, 1, u) ** 1.4 + 0.75 * smooth(0.3, 0, u);
const rail = (u: number) =>
  3.75 + 1.35 * smooth(0.44, 0.26, u) + 1.05 * smooth(0.6, 1, u);
/** On the right side: u from the stern to the bow, v from keel to rail. */
function hull(u: number, v: number, off = 0): At {
  const belly =
    0.3 + 0.7 * Math.sin(Math.min(1, Math.max(0, v) / 0.62) * (Math.PI / 2));
  const w = wide(u) * belly * (1 - 0.13 * smooth(0.65, 1, v));
  return [
    -4.5 +
      8.8 * u +
      0.75 * v * smooth(0.65, 1, u) -
      0.45 * v * smooth(0.2, 0, u),
    foot(u) + (rail(u) - foot(u)) * v,
    w + off,
  ];
}
const flip = (p: At, z: number): At => [p[0], p[1], p[2] * z];

const SAIL = { x: 0.95, low: 5.75, high: 8.35 };
/** The sail, blown back (a car makes its own wind): across from -1 to 1, up from 0 to 1. */
const sail = (a: number, v: number): At => {
  const half = 2.55 - 0.35 * v;
  const sag = 0.28 * (1 - a * a) * (1 - v);
  return [
    SAIL.x -
      0.24 -
      0.7 * (1 - a * a * 0.8) * Math.sin(Math.PI * (0.06 + 0.88 * v)),
    SAIL.low + sag + (SAIL.high - SAIL.low - sag) * v,
    a * half,
  ];
};

/** Skull and crossbones, 1 high, looking along +x and flat against a sail. */
function skull(s: CarSculpt): void {
  for (const k of [1, -1]) {
    s.add(
      limb(
        [
          [-0.05, -0.62, -0.78 * k],
          [-0.02, -0.28, 0],
          [-0.05, 0.08, 0.78 * k],
        ],
        0.085,
        6,
        5
      ),
      BONE
    );
    for (const [y, z] of [
      [-0.7, -0.76],
      [-0.56, -0.88],
      [0.16, 0.76],
      [0.02, 0.88],
    ])
      s.add(ball(5, 2), BONE, [-0.05, y, z * k], 0.12);
  }
  s.add(ball(12, 7), BONE, [0, 0.2, 0], [0.2, 0.52, 0.56]);
  s.add(beam(0.3, 0.42, 0.62, { worn: 0.25 }), BONE, [0, -0.32, 0]);
  both((z) => {
    s.add(
      ball(7, 4),
      BLACK,
      [0.14, 0.14, z * 0.22],
      [0.1, 0.17, 0.155],
      [z * 0.3, 0, 0]
    );
    s.add(beam(0.04, 0.24, 0.045), BLACK, [0.15, -0.38, z * 0.1]);
  });
  s.add(beam(0.04, 0.24, 0.045), BLACK, [0.15, -0.38, 0]);
  s.add(ball(5, 4), BLACK, [0.17, -0.08, 0], [0.06, 0.1, 0.06]);
}

function cannon(s: CarSculpt, long: number): void {
  s.add(
    lathe(
      [
        [0.3, -0.2],
        [0.31, 0.1],
        [0.21, long * 0.88],
        [0.3, long * 0.93],
        [0.29, long],
        [0.17, long],
        [0.15, long - 0.25],
        [0, long - 0.28],
      ],
      10,
      0.9
    ),
    GUN
  );
}

function lantern(s: CarSculpt, lit: CarSculpt, at: At, k: number): void {
  const [x, y, z] = at;
  s.add(
    lathe(
      [
        [0, -0.62],
        [0.16, -0.5],
        [0.34, -0.42],
        [0.34, -0.34],
        [0.2, -0.32],
      ].map(([r, h]): [number, number] => [r * k, h * k]),
      8,
      0.4
    ),
    GOLD,
    at
  );
  s.add(
    lathe(
      [
        [0.24, 0.3],
        [0.42, 0.32],
        [0.2, 0.58],
        [0.1, 0.7],
        [0.08, 0.86],
        [0, 0.9],
      ].map(([r, h]): [number, number] => [r * k, h * k]),
      8,
      0.4
    ),
    GOLD,
    at
  );
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    s.add(drum(0.035 * k, 0.035 * k, 0.7 * k, 4), GOLD, [
      x + Math.cos(a) * 0.29 * k,
      y,
      z + Math.sin(a) * 0.29 * k,
    ]);
  }
  lit.add(
    lathe(
      [
        [0.18 * k, -0.33 * k],
        [0.26 * k, 0],
        [0.2 * k, 0.32 * k],
      ],
      8
    ),
    fade(-0.3 * k, 0xff9a2e, 0.2 * k, 0xffe08a),
    at
  );
}

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  // Planks, each lapped over the one below: bare, then the painted band.
  const N = 9;
  for (let i = 0; i < N; i += 1) {
    const isPaint = i >= 4 && i < 8;
    both((z) => {
      const g = sheet(
        (u, v) => {
          const a = z > 0 ? u : 1 - u;
          return flip(
            hull(
              a,
              (i + v) / N - 0.004,
              0.02 + (isPaint ? 0.03 : 0) + 0.075 * (1 - v)
            ),
            z
          );
        },
        i < 2 ? 7 : 11,
        1,
        { thick: i < 5 ? 0 : 0.1, angle: 0.5 }
      );
      if (isPaint) s.coat(g, "main");
      else if (i === 8) s.coat(g, "trim");
      else s.add(g, i % 2 ? OAK : DARK);
    });
  }
  both((z) => {
    s.add(
      limb(
        Array.from({ length: 12 }, (_, i) => flip(hull(i / 11, 1.01, 0), z)),
        0.13,
        13,
        5
      ),
      DARK
    );
    // Gold along the top of the band.
    s.add(
      limb(
        Array.from({ length: 12 }, (_, i) =>
          flip(hull(i / 11, 4 / N, 0.09), z)
        ),
        0.065,
        14,
        4
      ),
      GOLD
    );
  });
  s.add(
    limb(
      [
        [4.35, 2.55, 0],
        [4.75, 3.3, 0],
        [5.08, 4.75, 0],
      ],
      [0.16, 0.2],
      6,
      7
    ),
    DARK
  );

  // Decks: the well, and the driver's one up at the back.
  const deck = (u0: number, u1: number, y: number, n: number) =>
    s.add(
      crisp(
        sheet(
          (v, u) => {
            const a = u0 + (u1 - u0) * u;
            return [
              hull(a, 0.8)[0],
              y + (u1 > 0.6 ? 0.9 * smooth(0.6, 1, a) : 0),
              (2 * v - 1) * wide(a) * 0.93,
            ];
          },
          11,
          n,
          { thick: 0 }
        )
      ),
      (c, x, _y, z) => {
        const k = Math.floor(z / 0.36 + 20);
        c.set(k % 2 ? 0xb08048 : 0x94683a);
        c.multiplyScalar(0.85 + 0.3 * noise(k * 3.1, x * 0.6, 1));
      }
    );
  deck(0.36, 0.97, 3.15, 6);
  deck(0, 0.37, 4.15, 3);
  s.add(beam(0.16, 1.05, 3.7), OAK, [hull(0.37, 0.8)[0], 3.68, 0]);
  s.add(beam(0.22, 0.16, 3.9), DARK, [hull(0.37, 0.8)[0], 4.2, 0]);

  // The stern: painted, carved, its cabin lit.
  s.within([-4.86, 3.6, 0], [0, 0, 0.12], () => {
    s.within([0, 0, 0], [0, Math.PI / 2, 0], () => {
      const half: [number, number][] = [
        [0.55, -1.5],
        [1.5, -1.05],
        [1.84, -0.1],
        [1.72, 1.2],
        [1.6, 1.62],
        [1.05, 1.72],
        [0.55, 1.98],
      ];
      s.coat(
        plate(
          [
            ...half,
            ...half
              .slice()
              .reverse()
              .map(([x, y]): [number, number] => [-x, y]),
          ],
          0.3,
          0.1
        ),
        "main"
      );
      const arch = (w: number, h: number): [number, number][] => [
        [-w, 0],
        [w, 0],
        [w, h * 0.65],
        [w * 0.6, h * 0.92],
        [0, h],
        [-w * 0.6, h * 0.92],
        [-w, h * 0.65],
      ];
      for (const x of [-0.98, 0, 0.98]) {
        s.add(plate(arch(0.38, 0.98), 0.42, 0.05, [], 1), GILT, [x, 0.15, 0]);
        for (const [w, h, y] of [
          [0.03, 0.82, 0.62],
          [0.4, 0.03, 0.62],
        ])
          s.add(beam(w * 1.6, h, 0.52), GILT, [x, y, 0]);
      }
      // A gallery under them.
      s.coat(
        plate(
          [
            [-1.72, -0.24],
            [1.72, -0.24],
            [1.72, 0.06],
            [-1.72, 0.06],
          ],
          0.75,
          0.09
        ),
        "trim"
      );
      // Scrolls along the top, and a sun in the middle.
      for (const z of [-1, 1])
        s.add(
          limb(
            [
              [z * 1.66, 1.3, 0],
              [z * 1.5, 1.72, 0],
              [z * 0.95, 1.82, 0],
              [z * 0.5, 2.1, 0],
              [z * 0.2, 1.98, 0],
              [z * 0.35, 1.8, 0],
            ],
            (u) => 0.13 - 0.06 * u,
            10,
            5
          ),
          GOLD,
          [0, 0, 0],
          [1, 1, 1.7]
        );
      s.add(drum(0.26, 0.26, 0.5, 12), GILT, [0, 1.62, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    });
  });
  // The panes, a little proud of the frames' middles.
  lit.within([-4.86, 3.6, 0], [0, 0, 0.12], () => {
    for (const z of [-0.98, 0, 0.98])
      lit.add(beam(0.46, 0.66, 0.54), fade(-0.3, 0xffa838, 0.3, 0xffdf88), [
        0,
        0.52,
        z,
      ]);
  });
  both((z) => {
    s.add(
      limb(
        [
          [-4.95, 5.05, z * 1.62],
          [-5.2, 5.5, z * 1.66],
          [-5.2, 5.75, z * 1.66],
        ],
        0.08,
        5,
        5
      ),
      GOLD
    );
    lantern(s, lit, [-5.2, 6.35, z * 1.66], 1);
    // Two guns that point the wrong way: the exhausts.
    s.within([-4.45, 2.72, z * 0.72], BACKWARDS, () => cannon(s, 1.25));
  });

  // Guns through the band, their lids up.
  both((z) => {
    for (const u of [0.42, 0.57]) {
      const [x, y, w] = hull(u, 0.6);
      s.within([x, y, z * w], [z * (Math.PI / 2 - 0.08), 0, 0], () => {
        s.add(beam(0.92, 0.26, 0.92, { worn: 0.1 }), DARK, [0, 0.04, 0]);
        s.add(beam(0.68, 0.3, 0.68, { worn: 0.05 }), 0x120c0a, [0, 0.05, 0]);
        cannon(s, 1.05);
      });
      s.within([x, y + 0.52, z * (w + 0.18)], [z * -0.35, 0, 0], () =>
        s.coat(
          plate(
            [
              [-0.42, 0],
              [0.42, 0],
              [0.42, 0.62],
              [-0.42, 0.62],
            ],
            0.12,
            0.04,
            [],
            1
          ),
          "trim"
        )
      );
    }
  });

  // Mast, yards, crow's nest.
  s.add(
    limb(
      [
        [SAIL.x, 3, 0],
        [SAIL.x, 6, 0],
        [SAIL.x - 0.05, 9.3, 0],
      ],
      [0.24, 0.16],
      6,
      9
    ),
    OAK
  );
  for (const y of [4, 5.4, 8])
    s.add(drum(0.26, 0.26, 0.16, 10), IRON, [SAIL.x, y, 0]);
  for (const [y, half] of [
    [SAIL.high + 0.04, 2.55],
    [SAIL.low - 0.05, 2.85],
  ])
    s.add(
      limb(
        [
          [SAIL.x - 0.24, y, -half],
          [SAIL.x - 0.24, y + 0.04, 0],
          [SAIL.x - 0.24, y, half],
        ],
        (u) => 0.13 - 0.12 * Math.abs(u - 0.5),
        6,
        7
      ),
      OAK
    );
  s.add(
    lathe(
      [
        [0.3, 8.72],
        [0.58, 8.8],
        [0.74, 9.4],
        [0.78, 9.44],
        [0.7, 9.46],
        [0.56, 8.95],
        [0, 8.92],
      ],
      12,
      0.5
    ),
    OAK,
    [SAIL.x - 0.03, 0, 0]
  );
  for (const [y, r] of [
    [9.38, 0.76],
    [8.92, 0.62],
  ])
    s.add(hoop(r, 0.045, 12, 4), IRON, [SAIL.x - 0.03, y, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);

  // The sail: black, patched, a bite or two out of its foot.
  const CLOTH: Tint = (c, _x, y, z) => {
    c.set(BLACK).multiplyScalar(0.85 + 0.5 * noise(y * 1.4, z * 0.5, 3));
  };
  s.add(
    sheet((u, v) => sail(1 - 2 * u, v), 12, 6, {
      thick: 0.06,
      angle: 1,
      keep: (u, v) => v > 0.12 || Math.sin(u * 40) > -0.55,
    }),
    CLOTH
  );
  const patch = (a: number, v: number, w: number, h: number, color: number) => {
    for (const side of [1, -1])
      s.add(
        sheet(
          (p, q) => {
            const k = side > 0 ? 1 - 2 * p : 2 * p - 1;
            const at = sail(
              a + k * w,
              v + (q - 0.5) * h + 0.02 * Math.sin(p * 5)
            );
            return [at[0] + (side > 0 ? 0.05 : -0.11), at[1], at[2]];
          },
          2,
          2,
          { thick: 0.03, angle: 1 }
        ),
        color
      );
  };
  patch(0.72, 0.24, 0.16, 0.24, 0x8e2f22);
  patch(-0.74, 0.72, 0.15, 0.2, 0x5d6470);
  patch(-0.62, 0.2, 0.12, 0.16, 0x8a6a3a);
  for (const side of [1, -1]) {
    const [x, y] = sail(0, 0.53);
    s.within(
      [x + (side > 0 ? 0.03 : -0.09), y, 0],
      [0, side > 0 ? 0 : Math.PI, 0],
      () => skull(s),
      1.12
    );
  }

  // Rigging.
  const line = (a: At, b: At, r = 0.05) =>
    s.add(limb([a, b], r, 1, 4), 0x8a744e);
  both((z) => {
    const top: At = [SAIL.x, 8.6, z * 0.12];
    for (const u of [0.62, 0.7, 0.78]) line(flip(hull(u, 1), z), top);
    for (const k of [0.16, 0.3, 0.44]) {
      const at = (u: number): At => {
        const p = flip(hull(u, 1), z);
        return [
          p[0] + (top[0] - p[0]) * k,
          p[1] + (top[1] - p[1]) * k,
          p[2] + (top[2] - p[2]) * k,
        ];
      };
      line(at(0.62), at(0.78), 0.04);
    }
    line([SAIL.x - 0.24, SAIL.low, z * 2.75], flip(hull(0.3, 1), z), 0.04);
  });
  line([SAIL.x, 8.7, 0], [6.55, 5.95, 0], 0.055);

  // The bowsprit, lashed down, with a gold fish under it.
  s.add(
    limb(
      [
        [3.3, 4.55, 0],
        [5, 5.2, 0],
        [6.9, 6, 0],
      ],
      [0.24, 0.11],
      6,
      8
    ),
    OAK
  );
  s.add(ball(8, 6), GOLD, [6.92, 6.01, 0], 0.17);
  for (const x of [4.5, 4.72])
    s.add(
      hoop(0.24, 0.07, 10, 4),
      ROPE,
      [x, 4.62 + (x - 3.3) * 0.385 - 0.1, 0],
      1,
      [0, Math.PI / 2, 0.39]
    );
  s.add(
    lathe(
      [
        [0, 0],
        [0.24, 0.2],
        [0.36, 0.7],
        [0.26, 1.2],
        [0.1, 1.5],
        [0, 1.52],
      ],
      10,
      1
    ),
    GOLD,
    [5.72, 4.95, 0],
    [1, 1, 0.75],
    [0, 0, 2.25]
  );
  s.add(
    plate(
      [
        [0, 0],
        [-0.5, 0.42],
        [-0.42, 0.02],
        [-0.55, -0.38],
      ],
      0.14,
      0.04,
      [],
      1
    ),
    GOLD,
    [4.78, 4.12, 0],
    1,
    [0, 0, 0.7]
  );
  both((z) =>
    s.add(ball(6, 4), BLACK, [5.5, 4.86, z * 0.2], [0.09, 0.09, 0.07])
  );

  // The wheel he steers by.
  s.within([-1.42, 5.1, 0], [0, 0, 0.12], () => {
    s.add(hoop(0.6, 0.075, 18, 5), OAK, [0, 0, 0], 1, [0, Math.PI / 2, 0]);
    s.add(ball(8, 6), BRASS, [0, 0, 0], 0.15);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI;
      const [c, d] = [Math.cos(a) * 0.88, Math.sin(a) * 0.88];
      s.add(
        limb(
          [
            [0, c, d],
            [0, 0, 0],
            [0, -c, -d],
          ],
          (u) => 0.045 + 0.03 * Math.abs(2 * u - 1),
          4,
          5
        ),
        OAK
      );
    }
  });
  s.strut([-1.28, 3.9, 0], [-1.3, 5.1, 0], 0.26, 0.3, DARK);

  // The cart: two baulks, iron-bound axles, chocks under the hull.
  both((z) => {
    s.strut([-3.7, 1.5, z * 0.8], [3.7, 1.5, z * 0.8], 0.36, 0.34, DARK);
    for (const w of WHEELS) {
      s.strut([w.x, w.r, 0], [w.x, w.r, z * (w.z - w.w / 2)], 0.42, 0.46, OAK);
      s.add(
        drum(0.34, 0.34, 0.14, 10),
        IRON,
        [w.x, w.r, z * (w.z - w.w / 2 - 0.22)],
        1,
        [Math.PI / 2, 0, 0]
      );
      s.strut(
        [w.x - 0.55, 1.5, z * 1.1],
        [w.x - 0.4, 2.6, z * 1.75],
        0.24,
        0.26,
        DARK
      );
    }
    // An anchor over each bow.
    s.within([3.35, 3.3, z * 2.02], [0, z * 0.62, 0], () => {
      s.strut([0, -0.45, 0], [0, 0.6, 0], 0.13, 0.13, GUN);
      s.add(
        limb(
          [
            [-0.46, -0.14, 0],
            [-0.28, -0.46, 0],
            [0, -0.56, 0],
            [0.28, -0.46, 0],
            [0.46, -0.14, 0],
          ],
          (u) => 0.09 - 0.12 * Math.abs(u - 0.5) + 0.02,
          8,
          5
        ),
        GUN
      );
      s.add(hoop(0.14, 0.04, 9, 4), GUN, [0, 0.74, 0]);
      s.strut([-0.32, 0.42, 0], [0.32, 0.42, 0], 0.11, 0.11, OAK);
    });
    // Lamps on brackets.
    s.add(
      lathe(
        [
          [0, -0.55],
          [0.2, -0.5],
          [0.42, -0.2],
          [0.44, 0.02],
          [0.36, 0.05],
        ],
        12,
        0.8
      ),
      BRASS,
      [4.35, 4.1, z * 1.25],
      1,
      FORWARDS
    );
    s.strut([4, 4.1, z * 1.2], [3.7, 4, z * 1], 0.14, 0.16, IRON);
  });
  s.add(
    rope(
      Array.from({ length: 10 }, (_, i): At => {
        const a = i * 1.1;
        return [2.6 + Math.cos(a) * 0.42, 3.75 + i * 0.03, Math.sin(a) * 0.42];
      }),
      0.09,
      16
    ),
    ROPE
  );
  return { body: s.car(), glow: lit.bare() };
}

export const pirate: CarSpec = {
  id: "pirate",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-2.85, 4.15, 0], size: 0.95 },
  roof: [SAIL.x, 9, 0],
  back: [-4.5, 5.3, 0],
  nose: [5.05, 3.9, 0],
  lamps: [1, -1].map((z) => ({ at: [4.35, 4.1, z * 1.25] as At, r: 0.34 })),
  pipes: [
    [-5.75, 2.72, 0.72],
    [-5.75, 2.72, -0.72],
  ],
};
