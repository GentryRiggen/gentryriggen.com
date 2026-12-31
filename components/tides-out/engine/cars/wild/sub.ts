import {
  ball,
  BRASS,
  crisp,
  drum,
  fade,
  hoop,
  IRON,
  lathe,
  limb,
  metal,
  type At,
} from "../../models/kit";
import { PAINT, type CarModel, type CarSpec } from "../kinds";
import {
  BACKWARDS,
  both,
  bowl,
  CarSculpt,
  Form,
  FORWARDS,
  guard,
  plate,
  porthole,
  rivets,
} from "./shape";

/** A little submarine that has run out of sea and carried on. */

const HULL = new Form([
  [-4.6, 3.2, 0.42, 0.42],
  [-3.9, 3.12, 0.85, 0.8],
  [-2.5, 3, 1.42, 1.38],
  [-0.6, 2.95, 1.7, 1.68],
  [1.8, 2.95, 1.7, 1.68],
  [3.4, 2.92, 1.5, 1.48],
  [4.3, 2.9, 1.22, 1.2],
]);
const TOWER: At = [-0.55, 0, 0];
const LIP = 5.55;
const WATERLINE = (-15 * Math.PI) / 180;
const WHEELS = [
  { x: 2.65, z: 2.75, r: 1.35, w: 1.05, isFront: true },
  { x: -2.45, z: 2.8, r: 1.5, w: 1.2, isFront: false },
];

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  // The hull: one colour above the waterline and another below.
  const skin = crisp(HULL.skin(-4.6, 4.3, 11, 24));
  s.add(skin, (c, x, y) => {
    const [mid, h] = HULL.slice(x);
    c.set((y - mid) / h < -0.25 ? PAINT.trim : PAINT.main);
  });
  both((z) =>
    s.add(
      limb(
        [-4.4, -3, -1, 1, 3, 4.25].map((x) => {
          const p = HULL.on(x, WATERLINE, 0.02);
          return [p[0], p[1], p[2] * z];
        }),
        0.085,
        13,
        4
      ),
      BRASS
    )
  );
  // Seams, each with its rivets.
  for (const x of [-3, 0.95, 3]) {
    const [y, h] = HULL.slice(x);
    s.add(hoop(h + 0.01, 0.06, 22, 4), BRASS, [x, y, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    rivets(
      s,
      Array.from({ length: 12 }, (_, i) =>
        HULL.on(x - 0.22, ((i + 0.5) / 12) * Math.PI * 2, 0.01)
      ),
      0xd8b25a
    );
  }
  // One big round eye in front.
  s.add(
    lathe(
      [
        [1.22, -0.1],
        [1.36, 0.02],
        [1.36, 0.22],
        [1.2, 0.32],
        [1.02, 0.26],
      ],
      24
    ),
    BRASS,
    [4.3, 2.9, 0],
    1,
    FORWARDS
  );
  s.coat(
    lathe(
      [
        [1.06, 0.2],
        [0.9, 0.52],
        [0.52, 0.78],
        [0, 0.88],
      ],
      20,
      1.2
    ),
    "glass",
    [4.3, 2.9, 0],
    1,
    FORWARDS
  );
  for (const a of [0, Math.PI / 2])
    s.add(
      limb(
        [
          [4.5, 2.9 + Math.cos(a) * 1.14, Math.sin(a) * 1.14],
          [4.95, 2.9 + Math.cos(a) * 0.85, Math.sin(a) * 0.85],
          [5.24, 2.9, 0],
          [4.95, 2.9 - Math.cos(a) * 0.85, -Math.sin(a) * 0.85],
          [4.5, 2.9 - Math.cos(a) * 1.14, -Math.sin(a) * 1.14],
        ],
        0.06,
        12,
        5
      ),
      BRASS
    );
  rivets(
    s,
    Array.from({ length: 10 }, (_, i): At => {
      const a = ((i + 0.5) / 10) * Math.PI * 2;
      return [4.6, 2.9 + Math.cos(a) * 1.24, Math.sin(a) * 1.24];
    }),
    0x6a4a18,
    0.09
  );

  // The tower, its hatch thrown open to the left.
  s.within(TOWER, [0, 0, 0], () => {
    s.coat(
      lathe(
        [
          [1.5, 4],
          [1.42, 4.5],
          [1.34, 5.2],
          [1.32, LIP],
          [1.12, LIP],
        ],
        26
      ),
      "main",
      [0, 0, 0],
      [1.28, 1, 1]
    );
    s.add(
      drum(1.15, 1.15, 0.08, 22),
      0x14181c,
      [0, LIP - 0.12, 0],
      [1.28, 1, 1]
    );
    s.add(
      hoop(1.24, 0.14, 24, 6),
      BRASS,
      [0, LIP, 0],
      [1.28, 1, 1],
      [Math.PI / 2, 0, 0]
    );
    s.coat(
      hoop(1.43, 0.13, 24, 5),
      "trim",
      [0, 4.72, 0],
      [1.28, 1, 1],
      [Math.PI / 2, 0, 0]
    );
  });
  s.within([-0.55, LIP + 0.1, -1.42], [-0.3 - Math.PI / 2, 0, 0], () => {
    s.within([0, 0, 1.2], [0, 0, 0], () => {
      s.coat(
        lathe(
          [
            [0, -0.1],
            [1.16, -0.1],
            [1.2, 0.06],
            [0.95, 0.26],
            [0, 0.4],
          ],
          22
        ),
        "main",
        [0, 0, 0],
        [1.24, 1, 1]
      );
      s.add(hoop(0.42, 0.07, 14, 5), BRASS, [0, -0.34, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(drum(0.09, 0.09, 0.3, 7), BRASS, [0, -0.22, 0]);
      for (const a of [0, 1.05, 2.1])
        s.add(
          limb(
            [
              [Math.cos(a) * 0.42, -0.34, Math.sin(a) * 0.42],
              [-Math.cos(a) * 0.42, -0.34, -Math.sin(a) * 0.42],
            ],
            0.04,
            1,
            4
          ),
          BRASS
        );
    });
    for (const x of [-0.45, 0.45])
      s.add(drum(0.11, 0.11, 0.36, 8), BRASS, [x, 0, 0], 1, FORWARDS);
  });

  // The periscope, and the pipe it breathes through.
  s.add(
    limb(
      [
        [1.75, 4.2, 0.62],
        [1.75, 6, 0.62],
        [1.75, 7.35, 0.62],
        [1.95, 7.72, 0.62],
        [2.5, 7.75, 0.62],
      ],
      0.17,
      13,
      8
    ),
    BRASS
  );
  s.add(
    lathe(
      [
        [0.2, 0],
        [0.24, 0.1],
        [0.4, 0.55],
        [0.4, 0.68],
        [0.3, 0.68],
      ],
      14
    ),
    BRASS,
    [2.35, 7.75, 0.62],
    1,
    FORWARDS
  );
  s.coat(ball(12, 8), "glass", [2.98, 7.75, 0.62], [0.16, 0.31, 0.31]);
  for (const y of [4.75, 6.4])
    s.add(drum(0.25, 0.25, 0.22, 10), IRON, [1.75, y, 0.62]);
  both((z) =>
    s.add(
      limb(
        [
          [1.75, 5.7, 0.62 + z * 0.14],
          [1.68, 5.66, 0.62 + z * 0.5],
        ],
        0.07,
        2,
        5
      ),
      0x2a1a12
    )
  );
  s.add(
    limb(
      [
        [1.75, 4.2, -0.62],
        [1.75, 5.9, -0.62],
        [1.6, 6.25, -0.62],
        [1.3, 6.2, -0.62],
      ],
      0.12,
      12,
      7
    ),
    BRASS
  );
  s.add(
    drum(0.26, 0.14, 0.24, 10),
    BRASS,
    [1.28, 6.08, -0.62],
    1,
    [0, 0, -0.3]
  );

  // Fins behind, and a cage round the propeller.
  s.coat(
    plate(
      [
        [-2.55, 4.15],
        [-3.3, 5],
        [-4.2, 5.5],
        [-4.75, 5.4],
        [-4.55, 4.6],
        [-4.35, 3.5],
      ],
      0.26,
      0.1
    ),
    "trim"
  );
  const CAGE = -5.35;
  s.coat(
    lathe(
      [
        [1.52, -0.36],
        [1.62, -0.3],
        [1.66, 0.3],
        [1.56, 0.38],
        [1.44, 0.3],
        [1.4, -0.28],
        [1.52, -0.36],
      ],
      22
    ),
    "trim",
    [CAGE, 3.2, 0],
    1,
    BACKWARDS
  );
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    s.add(
      limb(
        [
          [-3.7, 3.12 + d * 0.85, c * 0.85],
          [-4.6, 3.2 + d * 1.25, c * 1.25],
          [CAGE + 0.2, 3.2 + d * 1.5, c * 1.5],
        ],
        0.1,
        6,
        6
      ),
      BRASS
    );
    s.within([CAGE, 3.2, 0], [a + 0.5, 0, 0], () =>
      s.add(
        ball(8, 6),
        metal(0xc8821c, 0.1),
        [0, 0.72, 0],
        [0.07, 0.66, 0.36],
        [0, 0.7, 0]
      )
    );
  }
  s.add(
    lathe(
      [
        [0.42, 0],
        [0.3, 0.5],
        [0.24, 0.9],
        [0.2, 1.15],
        [0, 1.3],
      ],
      14,
      0.9
    ),
    BRASS,
    [-4.55, 3.2, 0],
    1,
    BACKWARDS
  );

  both((z) => {
    for (const [x, r] of [
      [2.1, 0.42],
      [0.2, 0.42],
      [-1.7, 0.42],
    ]) {
      const a = z > 0 ? 0.24 : Math.PI - 0.24;
      porthole(s, HULL.on(x, a), HULL.out(x, a), r, BRASS);
      // Somebody left the lights on.
      const o = HULL.out(x, a);
      const p = HULL.on(x, a);
      lit.stand(
        lathe(
          [
            [r * 0.62, 0.11],
            [0, 0.16],
          ],
          10
        ),
        fade(-0.1, 0xffb040, 0.2, 0xffe08a),
        p,
        o
      );
    }
    // Little wings to dive with.
    s.within([3.35, 3.35, z * 1.3], [z * (Math.PI / 2 - 0.12), 0, 0], () =>
      s.coat(
        plate(
          [
            [0.62, 0],
            [0.3, 1.25],
            [-0.05, 1.5],
            [-0.55, 1.45],
            [-0.72, 0],
          ],
          0.24,
          0.09
        ),
        "trim"
      )
    );
    // Hot pipes over the back wheels.
    s.add(
      limb(
        [
          [-2.2, 4, z * 0.7],
          [-2.5, 4.75, z * 0.95],
          [-3.2, 5.05, z * 1.05],
          [-4.1, 5.1, z * 1.05],
        ],
        0.2,
        9,
        8
      ),
      BRASS
    );
    s.add(
      lathe(
        [
          [0.2, 0],
          [0.31, 0.3],
          [0.31, 0.38],
          [0.2, 0.36],
          [0, 0.1],
        ],
        12
      ),
      metal(0x6a5a50, 0.2),
      [-4.02, 5.1, z * 1.05],
      1,
      BACKWARDS
    );
    // The cart under it.
    s.strut([-3.3, 1.45, z * 0.95], [3.4, 1.45, z * 0.95], 0.3, 0.26, IRON);
    for (const w of WHEELS) {
      s.strut([w.x, w.r, 0], [w.x, w.r, z * (w.z - w.w / 2)], 0.3, 0.3, IRON);
      s.strut(
        [w.x + 0.3, w.r + 0.1, z * (w.z - w.w / 2 - 0.15)],
        [w.x + 0.2, 2.6, z * 1.5],
        0.2,
        0.24,
        BRASS
      );
      s.coat(guard(w.r + 0.28, w.w + 0.25, 0.5, 2.65), "main", [
        w.x,
        w.r,
        z * w.z,
      ]);
    }
    bowl(s, [4.05, 4.35, z * 0.75], 0.36, BRASS);
    s.strut([3.75, 4.3, z * 0.72], [3.55, 4, z * 0.6], 0.16, 0.18, BRASS);
  });
  // A rail along the front deck.
  both((z) => {
    s.add(
      limb(
        [
          [2.05, 4.55, z * 0.95],
          [2.2, 5.1, z * 0.92],
          [3.2, 4.9, z * 0.82],
          [3.5, 4.35, z * 0.78],
        ],
        0.055,
        10,
        4
      ),
      BRASS
    );
  });
  return { body: s.car(), glow: lit.bare() };
}

export const sub: CarSpec = {
  id: "sub",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.6, 4.55, 0], size: 0.95 },
  roof: [3, 4.6, 0],
  back: [-3.6, 5.1, 0],
  nose: [5.2, 2.3, 0],
  lamps: [1, -1].map((z) => ({ at: [4.05, 4.35, z * 0.75] as At, r: 0.36 })),
  pipes: [
    [-4.4, 5.1, 1.05],
    [-4.4, 5.1, -1.05],
  ],
};
