import { Vector3 } from "three";
import {
  ball,
  block,
  BRASS,
  CHROME,
  GOLD,
  lathe,
  limb,
  patchy,
  rock,
  Sculpt,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { cut, rbox, star } from "../road/kit";
import {
  BACKWARDS,
  both,
  bowl,
  CarSculpt,
  FORWARDS,
  plate,
  porthole,
  rivets,
} from "./shape";

/** A proper steam engine, brass polished every morning, that got bored of
 *  going only where the rails went. */

/** The boiler's middle, and how fat it is. */
const Y = 4.15;
const R = 1.4;
const FLOOR = 3.14;
const SOOT = patchy(0x24282b, 0x34383b, 0.8);
const STEEL = 0xa9b4ba;
const BIG = { z: 2.85, r: 1.45, w: 0.9, isFront: false };
const DRIVERS = [
  { x: 0.55, ...BIG },
  { x: -3.05, ...BIG },
];
const WHEELS = [
  { x: 3.95, z: 2.85, r: 0.98, w: 0.8, isFront: true },
  ...DRIVERS,
];
/** Where the rods are pinned to a driving wheel, from its hub. */
const PIN = [0.34, 0.56] as const;
const OUT = 3.52;

const rod = (a: At, b: At, r: number, sides = 7) =>
  limb([a, b], r, 1, sides, false, 0.9);

function build(): CarModel {
  const s = new CarSculpt();
  const glow = new Sculpt();

  // The boiler, its bands and the smokebox.
  s.coat(
    lathe(
      [
        [0, 0],
        [R, 0],
        [R, 5.7],
      ],
      28
    ),
    "main",
    [-1.9, Y, 0],
    1,
    FORWARDS
  );
  for (const x of [-1.35, 0.35, 2.05, 3.72])
    s.add(
      lathe(
        [
          [R - 0.02, -0.11],
          [R + 0.07, -0.08],
          [R + 0.07, 0.08],
          [R - 0.02, 0.11],
        ],
        22
      ),
      BRASS,
      [x, Y, 0],
      1,
      FORWARDS
    );
  s.add(
    lathe(
      [
        [R, 0],
        [R + 0.1, 0.06],
        [R + 0.1, 1.38],
        [R, 1.5],
        [1.12, 1.52],
        [1.1, 1.66],
        [0.8, 1.84],
        [0, 1.94],
      ],
      28,
      0.5
    ),
    SOOT,
    [3.78, Y, 0],
    1,
    FORWARDS
  );
  rivets(
    s,
    Array.from({ length: 14 }, (_, i): At => {
      const a = ((i + 0.5) / 14) * Math.PI * 2;
      return [5.3, Y + Math.sin(a) * 1.27, Math.cos(a) * 1.27];
    }),
    BRASS,
    0.075
  );
  // Its number plate: a star, because it is one.
  s.add(
    lathe(
      [
        [0.62, 0],
        [0.62, 0.16],
        [0.52, 0.2],
        [0.48, 0.14],
        [0, 0.14],
      ],
      20
    ),
    BRASS,
    [5.58, Y, 0],
    1,
    FORWARDS
  );
  s.coat(star(0.44, 0.14), "trim", [5.71, Y, 0], 1, [0, Math.PI / 2, 0]);
  both((z) => {
    // The door's hinges.
    s.strut(
      [5.5, Y + z * 0.42, 0.66],
      [5.38, Y + z * 0.5, 1.12],
      0.13,
      0.1,
      BRASS
    );
  });

  // Up on top: the funnel, a bell, a dome, two whistles.
  s.within([4.3, Y + R, 0], [0, 0, 0], () => {
    s.add(
      lathe(
        [
          [0.78, -0.12],
          [0.62, 0.1],
          [0.42, 0.24],
          [0.46, 0.95],
          [0.92, 1.42],
        ],
        20
      ),
      SOOT
    );
    s.coat(
      lathe(
        [
          [0.92, 1.42],
          [0.99, 1.5],
          [0.99, 1.62],
          [0.74, 1.98],
        ],
        20
      ),
      "trim"
    );
    s.add(
      lathe(
        [
          [0.72, 1.95],
          [0.79, 2],
          [0.79, 2.1],
          [0.64, 2.12],
          [0.52, 1.7],
          [0, 1.6],
        ],
        20
      ),
      BRASS
    );
    s.add(
      lathe(
        [
          [0.46, 0.88],
          [0.56, 0.94],
          [0.5, 1.05],
        ],
        18
      ),
      BRASS
    );
  });
  s.add(
    lathe(
      [
        [0.92, -0.16],
        [0.72, 0.06],
        [0.62, 0.2],
        [0.62, 0.62],
        [0.68, 0.68],
        [0.56, 0.92],
        [0.3, 1.1],
        [0.12, 1.16],
        [0.1, 1.28],
        [0, 1.32],
      ],
      20
    ),
    GOLD,
    [1.2, Y + R, 0]
  );
  s.within([2.85, Y + R - 0.05, 0], [0, 0, 0], () => {
    both((z) => s.add(rod([0, 0, z * 0.42], [0, 0.98, z * 0.42], 0.06), STEEL));
    s.add(rod([0, 0.95, -0.5], [0, 0.95, 0.5], 0.06), STEEL);
    s.add(
      lathe(
        [
          [0.36, 0.2],
          [0.38, 0.26],
          [0.27, 0.42],
          [0.22, 0.72],
          [0.12, 0.88],
          [0, 0.92],
        ],
        16
      ),
      GOLD
    );
    s.add(ball(6, 4), STEEL, [0, 0.2, 0], 0.1);
  });
  for (const [x, z, h] of [
    [-0.75, 0.32, 0.8],
    [-0.75, -0.32, 0.6],
  ])
    s.add(
      lathe(
        [
          [0.08, -0.1],
          [0.08, h * 0.45],
          [0.15, h * 0.5],
          [0.15, h],
          [0.05, h + 0.1],
          [0, h + 0.12],
        ],
        10
      ),
      BRASS,
      [x, Y + R, z]
    );

  // The cab: open at the back, where you shovel.
  both((z) =>
    s.within([0, 0, z * 2.12], [0, 0, 0], () => {
      s.coat(
        cut(
          [
            [-4.25, 2.75, 0.1],
            [-1.65, 2.75, 0.1],
            [-1.65, 7.1, 0.1],
            [-3.95, 7.1, 0.1],
            [-3.95, 4.95, 0.3],
            [-4.25, 4.75, 0.2],
          ],
          0.18,
          0.05,
          [
            [
              [-3.55, 4.95, 0.3],
              [-2.05, 4.95, 0.3],
              [-2.05, 6.5, 0.4],
              [-3.55, 6.5, 0.4],
            ],
          ],
          2
        ),
        "main"
      );
      // A panel let in below the window, lined out in brass.
      s.coat(block(1.75, 1.15, 0.1), "trim", [-2.9, 3.95, z * 0.08]);
      const line: At[] = [
        [-3.88, 3.28, z * 0.12],
        [-1.92, 3.28, z * 0.12],
        [-1.92, 4.62, z * 0.12],
        [-3.88, 4.62, z * 0.12],
      ];
      line.forEach((p, i) => s.add(rod(p, line[(i + 1) % 4], 0.045, 5), BRASS));
      s.add(block(1.75, 0.13, 0.36), BRASS, [-2.8, 4.95, z * 0.06]);
      s.add(rod([-4.32, 3, z * 0.05], [-4.32, 4.5, z * 0.05], 0.06), BRASS);
    })
  );
  s.coat(
    cut(
      [
        [-2.1, 2.9],
        [2.1, 2.9],
        [2.1, 7.05],
        [-2.1, 7.05],
      ],
      0.16,
      0
    ),
    "main",
    [-1.75, 0, 0],
    1,
    [0, Math.PI / 2, 0]
  );
  both((z) =>
    porthole(s, [-1.66, 6.12, z * 1.35], new Vector3(1, 0, 0), 0.36, BRASS, 0)
  );
  s.coat(
    sheet(
      (u, v) => {
        const k = 1 - 2 * v;
        return [-4.35 + 3.1 * u, 7.62 - 0.62 * k * k, k * 2.55];
      },
      2,
      12,
      { thick: 0.2 }
    ),
    "trim"
  );
  for (const x of [-4.36, -1.24])
    s.add(
      limb(
        Array.from({ length: 9 }, (_, i): At => {
          const k = 1 - i / 4;
          return [x, 7.54 - 0.62 * k * k, k * 2.55];
        }),
        0.1,
        8,
        5
      ),
      BRASS
    );
  // The firebox: a door, a gauge or two, and what is behind the door.
  s.add(
    lathe(
      [
        [1.2, 0],
        [1.2, 0.12],
        [0, 0.2],
      ],
      20
    ),
    SOOT,
    [-1.84, 4.2, 0],
    1,
    BACKWARDS
  );
  glow.add(ball(12, 6), 0xff8a1e, [-2, 3.95, 0], [0.12, 0.42, 0.6]);
  s.add(
    limb(
      Array.from({ length: 12 }, (_, i): At => {
        const a = (i / 12) * Math.PI * 2;
        return [-2.06, 3.95 + Math.sin(a) * 0.46, Math.cos(a) * 0.64];
      }),
      0.08,
      14,
      5,
      true
    ),
    BRASS
  );
  for (const [z, r] of [
    [-0.75, 0.26],
    [0.75, 0.26],
  ]) {
    s.add(
      lathe(
        [
          [r, 0],
          [r, 0.2],
          [r * 0.85, 0.24],
        ],
        12
      ),
      BRASS,
      [-1.84, 5.5, z],
      1,
      BACKWARDS
    );
    s.add(ball(10, 4), 0xf6efda, [-2.04, 5.5, z], [0.04, r * 0.88, r * 0.88]);
  }
  s.add(rod([-1.9, 4.85, 0.1], [-2.35, 5.2, -0.55], 0.06), CHROME);
  s.add(ball(8, 6), 0xc8321a, [-2.35, 5.2, -0.55], 0.14);

  // Underneath and behind: the frames, the floor, and the coal.
  both((z) =>
    s.strut([-5.4, 2.15, z * 1.25], [5.2, 2.15, z * 1.25], 0.75, 0.26, SOOT)
  );
  s.add(block(4.1, 0.2, 4.2), 0x5a3a24, [-3.7, FLOOR - 0.12, 0]);
  s.coat(rbox(1.35, 1.6, 4.4, 0.16), "main", [-5.05, 3.6, 0]);
  s.add(block(1.5, 0.16, 4.55, 0.3), BRASS, [-5.05, 4.4, 0]);
  const heaps: At[] = [
    [-5, 4.45, 0],
    [-5.1, 4.45, 1.1],
    [-4.95, 4.45, -1.05],
    [-5, 4.42, 1.75],
    [-5.1, 4.42, -1.7],
    [-5.05, 4.72, 0.45],
    [-5, 4.72, -0.6],
  ];
  heaps.forEach((p, i) =>
    s.add(
      rock(i + 3, 1, 8),
      patchy(0x1c1e22, 0x33373d, 0.4),
      p,
      [0.55, 0.38, 0.55]
    )
  );
  s.within([-5.74, 3.55, 0], [0, -Math.PI / 2, 0], () => {
    s.coat(block(3.7, 1.05, 0.1), "trim");
    s.add(
      lathe(
        [
          [0.5, 0],
          [0.5, 0.1],
          [0.4, 0.14],
          [0, 0.14],
        ],
        18
      ),
      BRASS,
      [0, 0, 0.03],
      1,
      [Math.PI / 2, 0, 0]
    );
    s.coat(star(0.34, 0.1), "main", [0, 0, 0.17]);
  });
  s.coat(block(0.3, 0.72, 5, 0.25), "trim", [-5.65, 2.3, 0]);
  both((z) => {
    s.add(
      lathe(
        [
          [0.18, 0],
          [0.18, 0.4],
          [0.42, 0.42],
          [0.42, 0.52],
          [0, 0.6],
        ],
        14
      ),
      CHROME,
      [-5.78, 2.35, z * 1.45],
      0.72,
      BACKWARDS
    );
    // Tail lamps: a signalman would approve.
    s.add(
      lathe(
        [
          [0.34, 0],
          [0.34, 0.24],
          [0.25, 0.28],
        ],
        12
      ),
      BRASS,
      [-5.75, 3.55, z * 1.55],
      1,
      BACKWARDS
    );
    s.add(ball(10, 6), 0xb81c16, [-6, 3.55, z * 1.55], [0.12, 0.26, 0.26]);
  });

  // The front: beam, buffers and the cowcatcher.
  s.coat(block(0.32, 0.72, 5.3, 0.25), "trim", [5.2, 2.35, 0]);
  s.add(block(1.7, 0.16, 4.6), SOOT, [4.55, 2.8, 0]);
  const toe = (k: number): At => [6.55 - Math.abs(k) * 0.95, 0.52, k * 2.25];
  for (let i = -5; i <= 5; i += 1) {
    const k = i / 5;
    const [x, y, z] = toe(k);
    s.coat(
      limb(
        [
          [5.3, 2.1, k * 2.35],
          [5.5 + (x - 5.5) * 0.42, 1.2, k * 2.3],
          [x, y, z],
        ],
        0.115,
        2,
        5
      ),
      "trim"
    );
  }
  both((z) => s.add(rod(toe(0), toe(z), 0.14), CHROME));
  s.add(ball(8, 6), CHROME, toe(0), 0.17);
  s.add(rod([5.34, 2.12, -2.5], [5.34, 2.12, 2.5], 0.11), CHROME);

  both((z) => {
    // Running boards over the wheels, and a rail to hold on by.
    s.add(block(6.4, 0.14, 1.72), SOOT, [1.5, 3.1, z * 2.2]);
    s.coat(block(6.45, 0.26, 0.12, 0.25), "trim", [1.5, 3.08, z * 3.07]);
    s.strut([4.62, 3.05, z * 2.2], [5.1, 2.72, z * 2.2], 0.12, 1.5, SOOT);
    s.add(
      rod([-1.6, Y + 0.72, z * 1.36], [5.1, Y + 0.72, z * 1.44], 0.055, 6),
      BRASS
    );
    for (const x of [-0.5, 1.2, 2.9, 4.6])
      s.add(ball(5, 3), BRASS, [x, Y + 0.72, z * 1.32], [0.08, 0.1, 0.16]);

    // The works: steam pipe, cylinder, and the rods it pushes.
    s.add(
      limb(
        [
          [4.3, 4, z * 1.35],
          [4.05, 3.7, z * 2.05],
          [3.5, 2.9, z * 2.75],
        ],
        0.24,
        7,
        8
      ),
      SOOT
    );
    s.within([3, 2.42, z * 3.12], [0, 0, 0.1], () => {
      s.coat(
        lathe(
          [
            [0.46, -0.78],
            [0.46, 0.78],
          ],
          16
        ),
        "main",
        [0, 0, 0],
        1,
        FORWARDS
      );
      for (const x of [-1, 1])
        s.add(
          lathe(
            [
              [0, -0.12],
              [0.52, -0.1],
              [0.54, 0],
              [0.52, 0.1],
              [0, 0.16],
            ],
            16
          ),
          BRASS,
          [x * 0.78, 0, 0],
          1,
          x > 0 ? FORWARDS : BACKWARDS
        );
      s.add(rod([-0.8, 0, z * 0.2], [-1.35, -0.02, z * 0.38], 0.1), CHROME);
      s.add(block(0.4, 0.36, 0.26), STEEL, [-1.35, -0.02, z * 0.38]);
    });
    const [a, b] = DRIVERS.map((w): At => [
      w.x + PIN[0],
      w.r + PIN[1],
      z * OUT,
    ]);
    s.strut([1.66, 2.28, z * OUT], a, 0.24, 0.12, CHROME);
    s.strut(b, a, 0.3, 0.14, CHROME);
    for (const [i, p] of [a, b].entries()) {
      s.add(
        lathe(
          [
            [0.3, -0.14],
            [0.3, 0.12],
            [0.16, 0.2],
            [0, 0.2],
          ],
          12
        ),
        BRASS,
        p,
        1,
        [(z * Math.PI) / 2, 0, 0]
      );
      s.add(rod([p[0], p[1], z * OUT], [p[0], p[1], z * 2.5], 0.13), STEEL);
      s.add(
        rod([DRIVERS[i].x, 1.45, 0], [DRIVERS[i].x, 1.45, z * 2.5], 0.2),
        STEEL
      );
    }
    s.add(rod([3.95, 0.98, 0], [3.95, 0.98, z * 2.5], 0.16), STEEL);
    s.strut([3.95, 0.98, z * 1.25], [3.95, 2, z * 1.25], 0.4, 0.3, SOOT);

    // Lamps on the beam.
    bowl(s, [5.42, 3.2, z * 1.85], 0.3, BRASS);
    s.add(rod([5.2, 2.65, z * 1.85], [5.2, 3.1, z * 1.85], 0.09), BRASS);
    // ... and where it puffs from when it is in a hurry.
    s.add(rod([-2.4, 1.75, z * 0.8], [-5.5, 1.75, z * 0.8], 0.2, 8), CHROME);
    s.add(
      lathe(
        [
          [0.2, 0],
          [0.32, 0.5],
          [0.27, 0.52],
          [0, 0.1],
        ],
        12
      ),
      CHROME,
      [-5.45, 1.75, z * 0.8],
      1,
      BACKWARDS
    );
  });
  // The big lamp, on its shelf before the funnel.
  s.add(block(0.7, 0.1, 0.8), BRASS, [5.2, Y + R + 0.18, 0]);
  s.add(rbox(0.62, 0.84, 0.84, 0.12), BRASS, [5.1, Y + R + 0.62, 0]);
  s.add(
    plate(
      [
        [-0.5, 0],
        [0.5, 0],
        [0, 0.3],
      ],
      0.62,
      0.05,
      [],
      1
    ),
    BRASS,
    [5.1, Y + R + 1.06, 0],
    1,
    [0, Math.PI / 2, 0]
  );
  bowl(s, [5.45, Y + R + 0.62, 0], 0.36, GOLD);
  return { body: s.car(), glow: glow.bare() };
}

export const train: CarSpec = {
  id: "train",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-3.2, FLOOR, 0], size: 0.98 },
  roof: [-3, 7.6, 0],
  back: [-5.05, 4.7, 0],
  nose: [5.7, 2.7, 0],
  lamps: [
    { at: [5.45, Y + R + 0.62, 0], r: 0.36 },
    { at: [5.42, 3.2, 1.85], r: 0.3 },
    { at: [5.42, 3.2, -1.85], r: 0.3 },
  ],
  pipes: [
    [-6, 1.75, 0.8],
    [-6, 1.75, -0.8],
  ],
};
