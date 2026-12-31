import type { EARNED_CARS } from "@/lib/tides-out/looks";
import {
  ball,
  drum,
  hoop,
  lathe,
  limb,
  patchy,
  sheet,
  type At,
  type Model,
  type Tint,
} from "../../models/kit";
import { CarSculpt, chip, CHROME, DARK, rbox } from "../road/kit";
import { Form } from "../wild/shape";
import { engine, paw, ribs, skull, tail } from "./boneshaker";
import { seahorse, shell } from "./chariot";
import { burner, roundel, tailfin, wing } from "./jumpjet";
import { carapace, claw, leg, stalk } from "./kingcrab";
import { heapOf, pick, setStone, tubOf } from "./nugget";
import {
  crown,
  cutStone,
  gilt,
  GILT,
  hewn,
  lump,
  pair,
  sparkle,
  through,
  trident,
  type Wear,
} from "./shape";

/** The earned cars in bits: what is found out in the far places, five of each,
 *  each a thing you would know if you tripped over it. */

export type EarnedId = (typeof EARNED_CARS)[number];
type Five = readonly [
  () => Model,
  () => Model,
  () => Model,
  () => Model,
  () => Model,
];

const BONE = patchy(0xf3e2ba, 0xe2c994, 0.9, 0.3);
const TEAL: Wear = { main: patchy(0x0fa39c, 0x0b8a8c, 0.8, 0.3), trim: GILT };
const JET: Wear = { main: 0x55606a, trim: 0xff8a1a };
const CRAB: Wear = { main: patchy(0xe8362a, 0xcf2620, 0.8, 0.3), trim: GILT };
const ORE = gilt(0x9a4f08, 0xf0a020, 0xffe58c);

/** Built twice: once to see how big it came out, then the right size, its
 *  foot on the ground and its middle over 0, 0. */
function piece(
  across: number,
  make: (s: CarSculpt, lit: CarSculpt) => void,
  turn: At = [0, 0, 0]
): () => Model {
  return () => {
    const once = new CarSculpt();
    const glow = new CarSculpt();
    pair(once, glow, [0, 0, 0], turn, () => make(once, glow));
    const g = once.bare();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    g.dispose();
    const k = across / Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
    const s = new CarSculpt();
    const lit = new CarSculpt();
    const at: At = [
      (-k * (min.x + max.x)) / 2,
      -k * min.y,
      (-k * (min.z + max.z)) / 2,
    ];
    pair(
      s,
      lit,
      at,
      [0, 0, 0],
      () => pair(s, lit, [0, 0, 0], turn, () => make(s, lit)),
      k
    );
    return {
      body: s.done({ cell: 0.4, grain: 0.12, shade: [0.32, 0.28, 0.3] }),
      glow: lit.triangles ? lit.bare() : undefined,
    };
  };
}

// -------------------------------------------------------------- Bonecrusher

const boneshaker: Five = [
  piece(8.4, (s, lit) => skull(s, lit, BONE, 0.34, true)),
  piece(7.4, (s) => {
    const spine = (x: number) => 4.2 + 0.25 * Math.sin(x * 0.9);
    ribs(
      s,
      [-2.2, -1.32, -0.44, 0.44, 1.32, 2.2],
      spine,
      through([
        [-2.4, 1.45],
        [0, 1.95],
        [2.4, 1.35],
      ]),
      (x) => 0.35 + 0.08 * x * x,
      BONE,
      0.21
    );
    tail(
      s,
      [
        [3, spine(3), 0],
        [0, spine(0), 0],
        [-3.2, spine(-3.2), 0],
      ],
      7,
      1.05,
      0.95,
      BONE
    );
    s.add(
      limb(
        [
          [-1.8, 0.62, 0],
          [0.4, 0.3, 0],
          [3, 0.66, 0],
        ],
        (u) => 0.32 - 0.1 * u,
        7,
        7
      ),
      BONE
    );
  }),
  piece(8.6, (s) =>
    tail(
      s,
      [
        [3.4, 1.0, 0],
        [1.4, 0.62, 0],
        [-0.8, 0.8, 0],
        [-2.6, 1.9, 0],
        [-3.3, 3.5, 0],
      ],
      9,
      1.35,
      0.42,
      BONE
    )
  ),
  piece(7.4, (s) => {
    s.within([0, 0, 0], [0, 0, -0.18], () => paw(s, BONE, 1.6, 9));
    s.add(
      limb(
        [
          [-0.1, 0.1, 0],
          [-0.7, 1.4, 0],
          [-0.5, 2.7, 0],
        ],
        (u) => 0.32 + 0.24 * Math.abs(2 * u - 1) ** 2.4,
        8,
        9
      ),
      BONE
    );
    for (const z of [0.24, -0.24])
      s.add(ball(9, 7), BONE, [-0.5, 2.78, z], 0.46);
  }),
  piece(7.4, (s, lit) =>
    pair(s, lit, [0, 0.8, 0], [0, 0, 0], () =>
      engine(s, lit, 0xd8301a, (i, z) => {
        const x = 0.78 - i * 0.52;
        return [
          [x, 0.5, z * 0.8],
          [x, 0.3, z * 1.25],
          [x - 0.12, 0.42, z * 1.6],
          [x - 0.3, 0.95, z * 1.75],
          [x - 0.5, 1.5, z * 1.82],
        ];
      })
    )
  ),
];

// ------------------------------------------------- the Sea King's Chariot

const chariot: Five = [
  piece(8, (s, lit) => {
    // A seat out of half a shell, a cushion in it.
    s.within([-0.5, 0.5, 0], [0, Math.PI, -0.25], () => shell(s, 3, GILT));
    s.add(
      lathe(
        [
          [1.2, 0],
          [1.62, 0.22],
          [1.6, 0.55],
          [1.1, 0.82],
          [0, 0.9],
        ],
        18,
        1.2
      ),
      0x8f2a52,
      [0.6, 0.35, 0],
      [0.92, 0.9, 1.1]
    );
    s.add(drum(1.35, 1.5, 0.42, 16), GILT, [0.6, 0.2, 0], [0.98, 1, 1.12]);
    lit.add(cutStone(8), sparkle(0xff3d6e), [2.05, 0.24, 0], 0.3, [
      0,
      0,
      -Math.PI / 2,
    ]);
  }),
  piece(7.6, (s, lit) => goldWheel(s, lit)),
  piece(8.8, (s, lit) => seahorse(s, lit, TEAL, { seg: 34, sides: 10 })),
  piece(9, (s, lit) => trident(s, lit, GILT, CHROME, 6, 1.25), [0, 0, 0.28]),
  piece(7.2, (s, lit) => crown(s, lit, GILT, { points: 7 })),
];

/** A chariot's wheel, stood up: a rim, eight spokes, a stone in the hub. */
function goldWheel(s: CarSculpt, lit: CarSculpt): void {
  s.add(
    lathe(
      [
        [1.6, -0.22],
        [1.92, -0.3],
        [2.02, -0.16],
        [2.02, 0.16],
        [1.92, 0.3],
        [1.6, 0.22],
        [1.52, 0],
        [1.6, -0.22],
      ],
      30,
      0.6
    ),
    GILT,
    [0, 2.02, 0],
    1,
    [Math.PI / 2, 0, 0]
  );
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const at = (r: number): At => [Math.cos(a) * r, 2.02 + Math.sin(a) * r, 0];
    s.add(
      limb(
        [at(0.3), at(0.95), at(1.62)],
        (u) => 0.1 + 0.09 * Math.sin(Math.PI * u) ** 2,
        6,
        7
      ),
      GILT
    );
    for (const z of [1, -1])
      s.add(ball(6, 4), 0xfff1ea, [at(1.78)[0], at(1.78)[1], z * 0.26], 0.13);
  }
  for (const z of [1, -1]) {
    s.add(
      lathe(
        [
          [0.62, 0],
          [0.6, 0.24],
          [0.42, 0.42],
          [0.3, 0.44],
        ],
        16,
        0.7
      ),
      GILT,
      [0, 2.02, 0],
      1,
      [(z * Math.PI) / 2, 0, 0]
    );
    lit.add(cutStone(8), sparkle(0x35e0f0), [0, 2.02, z * 0.42], 0.34, [
      (z * Math.PI) / 2,
      0,
      0,
    ]);
  }
}

// ------------------------------------------------------------------ Jump Jet

const jumpjet: Five = [
  piece(
    8.6,
    (s) => {
      // The front of her, standing on its cut end, tipped a little.
      const cone = new Form([
        [0, 0, 1.05, 1.05],
        [1.2, 0, 1.0, 1.0],
        [2.6, 0, 0.74, 0.74],
        [3.8, 0, 0.4, 0.4],
        [4.6, 0, 0.06, 0.06],
      ]);
      s.add(cone.skin(0, 1.5, 4, 26, 1), JET.main);
      s.add(cone.skin(1.5, 1.72, 1, 26, 1, 0.02), 0xf4f7fa);
      s.add(cone.skin(1.72, 4.6, 9, 26, 1, 0.01), JET.trim);
      s.add(drum(1.06, 1.06, 0.3, 26), 0x8d979f, [0.02, 0, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
      s.add(drum(0.9, 0.9, 0.36, 20), DARK, [-0.02, 0, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
      s.bar([4.5, 0, 0], [5.3, 0, 0], 0.05, CHROME, 6);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        s.add(
          ball(5, 3),
          CHROME,
          [0.32, Math.cos(a) * 1.06, Math.sin(a) * 1.06],
          0.06
        );
      }
      s.both((z) =>
        s.add(chip(0.7, 0.1, 0.1), JET.trim, [0.85, 0.3, z * 0.98])
      );
    },
    [0, 0, 0.62]
  ),
  piece(8.6, (s, lit) => {
    s.within([0, 0, 0], [-Math.PI / 2 + 0.22, 0, 0], () => {
      wing(s, JET, 3.7);
      for (const y of [1, -1])
        roundel(s, [-1.0, y * 0.18, 1.85], 0.72, [
          y * (-Math.PI / 2),
          0,
          y * (-Math.PI / 2),
        ]);
      s.add(rbox(3.9, 0.62, 0.5, 0.12), JET.main, [-0.1, 0, -0.1]);
      for (const x of [-1.5, -0.1, 1.3])
        s.add(drum(0.16, 0.16, 0.36, 9), CHROME, [x, 0, -0.42], 1, [
          Math.PI / 2,
          0,
          0,
        ]);
    });
    lit.within([0, 0, 0], [-Math.PI / 2 + 0.22, 0, 0], () =>
      lit.add(ball(9, 6), 0x2cff7a, [-1.5, 0, 3.72], [0.4, 0.15, 0.14])
    );
  }),
  piece(7.8, (s, lit) => {
    burner(s, lit, JET.main, 1.0, 18);
    // The rest of it: a drum of pipes, and the fan that feeds it.
    s.add(
      lathe(
        [
          [0.98, 0],
          [1.02, 0.9],
          [1.16, 1.2],
          [1.2, 2.3],
          [1.08, 2.42],
          [1.0, 2.2],
          [0.9, 2.05],
          [0, 2.05],
        ],
        20,
        0.5
      ),
      (c, _x, y, _z, _nx, ny) => c.set(ny > 0.7 || y > 2 ? 0x2a3036 : 0x8d979f),
      [0.2, 0, 0],
      1,
      [0, 0, -Math.PI / 2]
    );
    for (let i = 0; i < 12; i += 1)
      s.within([2.42, 0, 0], [(i / 12) * Math.PI * 2, 0, 0], () =>
        s.add(chip(0.06, 0.8, 0.26), CHROME, [0, 0.55, 0], 1, [0, 0.6, 0])
      );
    s.add(
      lathe(
        [
          [0.3, 0],
          [0.2, 0.3],
          [0, 0.44],
        ],
        12,
        1
      ),
      JET.trim,
      [2.44, 0, 0],
      1,
      [0, 0, -Math.PI / 2]
    );
    for (const [x, r] of [
      [0.6, 1.02],
      [1.45, 1.2],
      [2.5, 1.18],
    ])
      s.add(hoop(r, 0.08, 20, 5), JET.trim, [x, 0, 0], 1, [0, Math.PI / 2, 0]);
    s.both((z) =>
      s.add(
        limb(
          [
            [0.5, 0.75, z * 0.75],
            [1.0, 1.05, z * 0.85],
            [1.6, 1.0, z * 0.9],
            [2.2, 0.7, z * 1.05],
          ],
          0.09,
          8,
          6
        ),
        0xc87a3a
      )
    );
    // A trolley's cradle, so that it does not roll away.
    for (const x of [0.2, 2.0])
      s.add(chip(0.3, 0.7, 2.1), 0xe8b020, [x, -1.15, 0]);
  }),
  piece(8.2, (s, lit) => {
    tailfin(s, JET, 3.4);
    s.both((z) => {
      roundel(s, [-0.62, 1.4, z * 0.16], 0.62, [0, z > 0 ? 0 : Math.PI, 0]);
      lit.add(
        chip(0.12, 1.1, 0.05),
        0x4fe0ff,
        [-0.05, 1.3, z * 0.15],
        1,
        [0, 0, 0.42]
      );
    });
    s.add(rbox(3.3, 0.5, 0.95, 0.16), JET.main, [-0.1, -0.2, 0]);
    s.add(chip(3.1, 0.12, 1.02), JET.trim, [-0.1, -0.16, 0]);
  }),
  piece(7.2, (s, lit) => helmet(s, lit)),
];

/** A pilot's helmet, its dark visor down. */
function helmet(s: CarSculpt, lit: CarSculpt): void {
  const dome = (a: number, b: number, r: number): At => [
    Math.cos(b) * Math.cos(a) * r * 1.08 - 0.05,
    Math.sin(b) * r + 1.05,
    Math.cos(b) * Math.sin(a) * r * 0.98,
  ];
  s.add(
    sheet(
      (u, v) => dome(-u * Math.PI * 2, -0.62 + v * (Math.PI / 2 + 0.62), 1.2),
      24,
      9,
      {
        thick: 0.1,
        isLoop: true,
        angle: 1.2,
        // Open in front.
        keep: (u, v) => v > 0.56 || Math.abs(((u + 0.5) % 1) - 0.5) > 0.17,
      }
    ),
    0xf6f8fa
  );
  // Stripes over the top.
  for (const [k, w, hex] of [
    [0, 0.17, 0xff8a1a],
    [0.27, 0.05, 0x1c3f86],
    [-0.27, 0.05, 0x1c3f86],
  ])
    s.add(
      sheet(
        (u, v) => {
          const t = 0.62 + (Math.PI - 0.35) * u;
          const z = k + (0.5 - v) * 2 * w;
          const r = Math.sqrt(1.25 ** 2 - z * z);
          return [Math.cos(t) * r * 1.08 - 0.05, Math.sin(t) * r + 1.05, z];
        },
        12,
        1,
        { thick: -0.03, angle: 1.2 }
      ),
      hex
    );
  // The visor: gold as a sunset, and a rim round it.
  const face = (u: number, v: number, r: number) =>
    dome((0.5 - u) * 2.5, -0.42 + v * 0.98, r);
  s.add(
    sheet((u, v) => face(u, v, 1.28), 11, 5, { thick: 0.08, angle: 1.2 }),
    VISOR
  );
  s.add(
    limb(
      Array.from({ length: 24 }, (_, i): At => {
        const t = (i / 24) * Math.PI * 2;
        const q = (x: number) => Math.sign(x) * Math.abs(x) ** 0.5;
        return face(
          0.5 + 0.5 * q(Math.cos(t)),
          0.5 + 0.5 * q(Math.sin(t)),
          1.27
        );
      }),
      0.075,
      28,
      4,
      true
    ),
    0x20262c
  );
  s.both((z) => {
    s.add(drum(0.4, 0.34, 0.2, 14), 0x20262c, [-0.1, 0.98, z * 1.2], 1, [
      (z * Math.PI) / 2,
      0,
      0,
    ]);
    lit.add(drum(0.16, 0.16, 0.05, 10), 0x4fe0ff, [-0.1, 0.98, z * 1.32], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
  // The mask, and the hose off it.
  s.add(ball(12, 8), 0x3a434b, [1.05, 0.36, 0], [0.5, 0.42, 0.52]);
  s.add(drum(0.24, 0.28, 0.2, 12), 0xff8a1a, [1.52, 0.3, 0], 1, [
    0,
    0,
    -Math.PI / 2 - 0.2,
  ]);
  s.add(
    limb(
      [
        [1.3, 0.1, 0.1],
        [1.45, -0.32, 0.35],
        [1.0, -0.42, 0.95],
        [0.2, -0.42, 1.25],
        [-0.6, -0.42, 1.35],
      ],
      (u) => 0.13 + 0.025 * Math.cos(u * 24 * Math.PI),
      24,
      5
    ),
    0x59636c
  );
  s.add(
    hoop(0.98, 0.11, 18, 4),
    0x20262c,
    [-0.02, 0.36, 0],
    [1.06, 0.98, 1],
    [Math.PI / 2, 0, 0]
  );
}
const VISOR: Tint = (c, _x, y) => {
  c.set(y > 1.35 ? 0xffc24a : y > 0.95 ? 0xe8761c : 0x7a2a4a);
};

// --------------------------------------------------------- the Golden Nugget

const nugget: Five = [
  piece(8, (s, lit) => {
    // A tyre with teeth, on a wheel hacked out of gold.
    s.add(
      lathe(
        [
          [1.15, -0.7],
          [1.75, -0.74],
          [2.0, -0.55],
          [2.05, 0],
          [2.0, 0.55],
          [1.75, 0.74],
          [1.15, 0.7],
          [1.12, 0],
          [1.15, -0.7],
        ],
        22,
        0.7
      ),
      0x2a2d31,
      [0, 2.3, 0],
      1,
      [Math.PI / 2, 0, 0]
    );
    for (let i = 0; i < 14; i += 1)
      s.within([0, 2.3, 0], [0, 0, (i / 14) * Math.PI * 2], () =>
        s.both((z) =>
          s.add(chip(0.44, 0.52, 0.82), 0x34383d, [0, 2.02, z * 0.42], 1, [
            0,
            z * 0.35,
            0,
          ])
        )
      );
    s.both((z) => {
      s.add(
        hewn(
          lathe(
            [
              [1.24, 0],
              [1.2, 0.2],
              [0.95, 0.1],
              [0.5, 0.3],
              [0, 0.42],
            ],
            10,
            0.01
          ),
          0.14
        ),
        ORE,
        [0, 2.3, z * 0.56],
        1,
        [(z * Math.PI) / 2, 0, 0]
      );
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        lit.add(
          cutStone(6),
          sparkle([0xf0244e, 0x18c46c, 0x2a7dff, 0xb04cff, 0xff8a1a][i]),
          [Math.cos(a) * 0.82, 2.3 + Math.sin(a) * 0.82, z * 0.78],
          0.2,
          [(z * Math.PI) / 2, 0, 0]
        );
      }
      s.add(lump(5, 1, 0.25), ORE, [0, 2.3, z * 0.92], 0.36);
    });
  }),
  piece(7.4, (s, lit) => {
    // A diamond as big as a dustbin lid, in its gold claws, on a bracket.
    pair(s, lit, [0, 2.3, 0], [0, 0, -Math.PI / 2 + 0.16], () =>
      setStone(s, lit, ORE, 0x8fe4ff, 1.5, 10)
    );
    s.add(hoop(1.72, 0.17, 22, 5), ORE, [0.02, 2.3, 0], 1, [
      0,
      Math.PI / 2,
      0.16,
    ]);
    s.bar([-0.9, 1.6, 0], [-0.7, 0.3, 0], 0.26, 0x3b4148, 8);
    s.add(hewn(rbox(2.0, 0.42, 1.9, 0.12), 0.16), ORE, [-0.45, 0.2, 0]);
    s.both((z) =>
      s.bar([-0.75, 1.5, z * 1.35], [-0.6, 0.36, z * 0.66], 0.13, 0x3b4148, 6)
    );
  }),
  piece(7.8, (s, lit) => {
    pair(s, lit, [0, 0.72, 0], [0, 0, 0], () => {
      tubOf(s, 0x39404a, ORE);
      pair(s, lit, [0, 1.75, 0], [0, 0, 0], () =>
        heapOf(s, lit, ORE, { n: 12, r: 0.74, detail: 0 })
      );
    });
    // Its own four wheels.
    for (const x of [-0.95, 0.95])
      s.both((z) => {
        s.add(
          lathe(
            [
              [0, -0.16],
              [0.72, -0.16],
              [0.74, -0.02],
              [0.58, 0],
              [0.56, 0.14],
              [0.2, 0.12],
              [0.16, 0.24],
              [0, 0.26],
            ],
            14,
            0.5
          ),
          0x59626b,
          [x, 0.62, z * 1.3],
          1,
          [(z * Math.PI) / 2, 0, 0]
        );
      });
  }),
  piece(8.2, (s) => {
    // Two picks crossed over an iron grille.
    s.add(rbox(0.3, 2.5, 3.5, 0.12), 0x1b1714, [-0.15, 1.5, 0]);
    for (let i = 0; i < 7; i += 1)
      s.add(chip(0.16, 2.3, 0.15), 0x7d8790, [0.06, 1.5, -1.38 + i * 0.46]);
    for (const y of [0.24, 2.76])
      s.add(hewn(rbox(0.6, 0.42, 4.0, 0.12), 0.14), ORE, [-0.05, y, 0]);
    s.both((z) =>
      s.add(hewn(rbox(0.6, 2.7, 0.42, 0.12), 0.14), ORE, [-0.05, 1.5, z * 1.8])
    );
    for (const z of [1, -1])
      s.within([0.38 + z * 0.13, 0.05, z * 1.35], [0, Math.PI / 2, 0], () =>
        s.within([0, 0, 0], [0, 0, z * -0.72], () => pick(s, ORE, 4.1, 1.05))
      );
  }),
  piece(7.6, (s, lit) => {
    s.add(lump(12, 3, 0.2), ORE, [0, 1.0, 0], [1.45, 1.08, 1.15]);
    for (const [x, y, z, r, i] of [
      [1.1, 0.42, 0.75, 0.5, 21],
      [-1.0, 0.45, 0.8, 0.58, 22],
      [-0.65, 1.75, -0.35, 0.5, 23],
      [0.85, 1.5, -0.45, 0.45, 24],
      [0.2, 0.35, 1.05, 0.42, 25],
      [1.35, 0.3, -0.5, 0.4, 26],
    ])
      s.add(lump(i, 1), ORE, [x, y, z], r);
    for (const [x, y, z, a, b] of [
      [0.75, 1.75, 0.55, 0.5, -0.5],
      [-0.6, 1.3, 1.0, 1.1, 0.5],
      [-1.35, 1.25, -0.1, 0, 1.3],
    ])
      lit.add(
        // A glint: four thin points.
        lathe(
          [
            [0, -0.05],
            [0.09, 0],
            [0, 0.05],
          ],
          4,
          0.01
        ),
        0xfffbe0,
        [x, y, z],
        3.4,
        [a, 0.4, b]
      );
  }),
];

// ----------------------------------------------------------------- King Crab

const kingcrab: Five = [
  piece(8.6, (s) => claw(s, CRAB, 0.42, 14), [0, Math.PI / 2, 0]),
  piece(8, (s) =>
    leg(
      s,
      CRAB,
      [
        [-2.0, 1.6, 0],
        [-0.7, 3.2, 0],
        [1.1, 2.7, 0],
        [1.9, 0, 0],
      ],
      0.72,
      12
    )
  ),
  piece(7.4, (s) => {
    s.both((z) =>
      s.within([0, 0.5, z * 0.55], [z * 0.24, z * -0.14, 0], () =>
        stalk(s, CRAB.main, 1.7, 1.45)
      )
    );
    s.add(ball(18, 9), CRAB.main, [-0.1, 0.42, 0], [1.05, 0.55, 1.35]);
    s.add(
      hoop(1.14, 0.13, 26, 6),
      GILT,
      [-0.1, 0.2, 0],
      [0.92, 1.18, 1.4],
      [Math.PI / 2, 0, 0]
    );
  }),
  // Propped up on its edge, so that it is seen.
  piece(8.4, (s) => carapace(s, CRAB, { nu: 40, nv: 9 }), [0, 0, -0.95]),
  piece(7.6, (s, lit) =>
    crown(s, lit, GILT, {
      points: 9,
      n: 34,
      tall: 0.85,
      cap: 0x9c1638,
      gems: [0xff3b30, 0x35e0f0],
      lean: 0.3,
    })
  ),
];

export const CAR_PIECES: Readonly<Record<EarnedId, Five>> = {
  boneshaker,
  chariot,
  jumpjet,
  nugget,
  kingcrab,
};
