import {
  ball,
  block,
  CHROME,
  crisp,
  drum,
  hoop,
  lathe,
  limb,
  patchy,
  sheet,
  strap,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { cut } from "../road/kit";
import {
  BACKWARDS,
  both,
  bowl,
  CarSculpt,
  guard,
  ovalLine,
  plate,
  steer,
} from "./shape";

/** Borrowed from outside the supermarket. The pineapple was already in it. */

const WHEELS = [
  { x: 3.15, z: 2.75, r: 1.2, w: 0.95, isFront: true },
  { x: -3, z: 3, r: 1.45, w: 1.15, isFront: false },
];
const LOW = 2.3;
/** The basket: `u` 0 at the back to 1 in front, `v` its floor to its rim. */
const long = (u: number, v: number) => -3.45 - 0.45 * v + u * (6.55 + 1.25 * v);
const tall = (u: number, v: number) => LOW + v * (2.75 - 0.55 * u);
const half = (u: number, v: number) => 1.55 - 0.25 * u + v * 0.62;
const side = (u: number, v: number, z: number): At => [
  long(u, v),
  tall(u, v),
  z * half(u, v),
];

const wire = (a: At, b: At, r = 0.05, sides = 4) =>
  limb([a, b], r, 1, sides, false, 0.9);

function build(): CarModel {
  const s = new CarSculpt();

  // The wire: uprights bent under to make the floor, and rails round it.
  const N = 16;
  for (let i = 0; i <= N; i += 1) {
    const u = i / N;
    both((z) => s.coat(wire(side(u, 0, z), side(u, 1, z)), "trim"));
    s.coat(wire(side(u, 0, 1), side(u, 0, -1)), "trim");
  }
  for (const [v, r] of [
    [0, 0.1],
    [0.2, 0.05],
    [0.4, 0.05],
    [0.6, 0.05],
    [0.8, 0.05],
  ]) {
    both((z) => s.coat(wire(side(0, v, z), side(1, v, z), r), "trim"));
    s.coat(wire(side(1, v, 1), side(1, v, -1), r, 6), "trim");
    if (v < 0.5) s.coat(wire(side(0, v, 1), side(0, v, -1), r, 6), "trim");
  }
  for (let i = -4; i <= 4; i += 1) {
    const k = i / 5;
    s.coat(wire(side(1, 0, k), side(1, 1, k)), "trim");
    s.coat(wire(side(0, 0, k), side(1, 0, k)), "trim");
    s.coat(wire(side(0, 0, k), side(0, 0.45, k)), "trim");
  }
  // Its rim, fat and round.
  const rim: At[] = [];
  for (const z of [1, -1]) {
    const us = z > 0 ? [0, 0.3, 0.6, 0.92] : [0.92, 0.6, 0.3, 0];
    for (const u of us) rim.push(side(u, 1.02, z));
    if (z > 0) rim.push(side(1, 1.02, 0.78), side(1, 1.02, -0.78));
  }
  s.coat(limb(rim, 0.15, 28, 6), "main");

  // The sign on its nose and the ones on its sides.
  const u0 = 1;
  s.within(
    [long(u0, 0.56) + 0.12, tall(u0, 0.56), 0],
    [0, Math.PI / 2, 0],
    () =>
      s.within([0, 0, 0], [0.5, 0, 0], () => {
        s.coat(block(2.6, 1.05, 0.16), "main");
        s.add(block(2.2, 0.72, 0.1), 0xfff4d6, [0, 0, 0.06]);
        // A price nobody could refuse: one, and a line through it.
        s.add(block(0.2, 0.52, 0.08), 0x1c2024, [-0.4, 0, 0.12]);
        s.add(
          plate(ovalLine(0.2, 0.26, 14), 0.08, 0.02, [], 1),
          0x1c2024,
          [0, 0, 0.12]
        );
        s.add(
          plate(ovalLine(0.1, 0.16, 12), 0.1, 0.02, [], 1),
          0xfff4d6,
          [0, 0, 0.13]
        );
        s.add(
          plate(ovalLine(0.2, 0.26, 14), 0.08, 0.02, [], 1),
          0x1c2024,
          [0.5, 0, 0.12]
        );
        s.add(
          plate(ovalLine(0.1, 0.16, 12), 0.1, 0.02, [], 1),
          0xfff4d6,
          [0.5, 0, 0.13]
        );
        s.add(ball(5, 4), 0x1c2024, [-0.2, -0.22, 0.13], 0.06);
      })
  );
  both((z) => {
    const p = side(0.5, 0.5, z);
    s.within([p[0], p[1], p[2] + z * 0.1], [z * 0.26, 0, 0], () => {
      s.coat(block(4.3, 1.05, 0.14), "main", [0, 0, 0], 1, [0, 0, -0.03]);
    });
  });

  // The handle, on two arms, with bright ends.
  both((z) => {
    s.coat(
      limb(
        [
          side(0.12, 1.02, z),
          [-4.2, 5.15, z * 2.12],
          [-4.75, 5.32, z * 2.05],
          [-4.95, 5.35, z * 1.9],
        ],
        0.15,
        10,
        7
      ),
      "main"
    );
    s.add(drum(0.27, 0.27, 0.3, 14), CHROME, [-4.95, 5.35, z * 1.82], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
  s.coat(drum(0.22, 0.22, 3.5, 14), "main", [-4.95, 5.35, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.add(block(0.5, 0.3, 0.8), 0xe8c22a, [-4.97, 5.37, -0.95]);
  s.add(block(0.56, 0.1, 0.5), 0x4a4238, [-4.97, 5.47, -0.95]);

  // The child seat: a flap with holes for legs, a shelf, a back.
  const holes = [-1, 1].map((z) =>
    ovalLine(0.4, 0.44, 14, 0.8)
      .map(([x, y]): [number, number] => [x + z * 0.62, y - 0.28])
      .reverse()
  );
  s.within([-3.85, 4.25, 0], [0, -Math.PI / 2, 0], () =>
    s.within([0, 0, 0], [-0.16, 0, 0], () => {
      s.coat(
        plate(ovalLine(1.75, 0.92, 26, 0.32), 0.2, 0.07, holes, 1),
        "main"
      );
      s.add(block(1.9, 0.26, 0.08), 0xfff4d6, [0, 0.62, 0.1]);
    })
  );
  s.coat(block(1.5, 0.16, 3.2), "main", [-3.05, 3.62, 0]);
  for (let i = -4; i <= 4; i += 1)
    s.coat(wire([-2.25, 3.6, i * 0.4], [-2.35, 4.75, i * 0.42], 0.05), "trim");
  s.coat(wire([-2.35, 4.78, -1.8], [-2.35, 4.78, 1.8], 0.09, 6), "trim");

  // Strapped in and enjoying it: a pineapple, in sunglasses, looking back.
  s.within(
    [-3.2, 5.4, 1.15],
    [0.1, 0, 0.1],
    () => {
      s.add(
        crisp(
          sheet(
            (u, v) => {
              const a = -u * Math.PI * 2;
              const r = 0.82 * Math.sin(Math.PI * (0.05 + 0.9 * v)) ** 0.5;
              return [Math.cos(a) * r, -1.3 + v * 2.35, Math.sin(a) * r];
            },
            16,
            9,
            { thick: 0, isLoop: true, angle: 1.4 }
          )
        ),
        (c, x, y, z) => {
          const v = (y + 1.3) / 2.35;
          const u = -Math.atan2(z, x) / (Math.PI * 2) + 2;
          const k = Math.floor(u * 16) + Math.floor(v * 9);
          c.set(k % 2 ? 0xe8a020 : 0xb9640f);
        }
      );
      for (let i = 0; i < 11; i += 1) {
        const a = i * 2.39996;
        const k = 1 - i / 11;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        s.within([c * 0.18 * k, 0.9, d * 0.18 * k], [0, -a, 0], () =>
          s.add(
            strap(
              [
                [0, 0, 0],
                [0.2 * k + 0.06, 0.5, 0],
                [0.75 * k + 0.05, 0.75 + 0.45 * (1 - k), 0],
              ],
              (u) => 0.17 * (1 - u * 0.95),
              3,
              0.04
            ),
            patchy(0x2f7a35, 0x4c9a3c, 0.5)
          )
        );
      }
      for (const z of [-0.3, 0.3])
        s.add(block(0.12, 0.34, 0.52, 0.3), 0x15181c, [-0.84, 0.3, z], 1, [
          z * 0.55,
          z * 0.7,
          0,
        ]);
      s.add(wire([-0.9, 0.38, -0.14], [-0.9, 0.38, 0.14], 0.045), 0x15181c);
      s.add(
        limb(
          [
            [-0.84, -0.06, -0.28],
            [-0.94, -0.2, 0],
            [-0.84, -0.02, 0.3],
          ],
          0.05,
          6,
          5
        ),
        0x5a2a10
      );
      s.add(
        hoop(0.84, 0.09, 16, 4),
        0x23566a,
        [0, -0.5, 0],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      );
    },
    0.84
  );

  // The shopping, all of it up front where it will fall on something.
  // A baguette.
  s.within([2.55, 4.1, 0.95], [0.18, 0, 1.12], () => {
    s.add(
      limb(
        [
          [-1.6, 0, 0],
          [0, 0.1, 0],
          [1.9, 0, 0],
        ],
        (u) => 0.12 + 0.24 * Math.sin(Math.PI * u) ** 0.4,
        8,
        8
      ),
      patchy(0xc98436, 0xa8621f, 0.8)
    );
    for (const x of [-0.6, 0, 0.6, 1.2])
      s.add(
        ball(8, 5),
        0xf0cf94,
        [x, 0.36, 0],
        [0.24, 0.08, 0.13],
        [0, 0.7, 0]
      );
  });
  // Milk, or something in a carton.
  s.within([2.75, 3.2, -0.72], [0, 0.35, 0], () => {
    s.add(block(0.95, 1.7, 0.95, 0.06), 0xf6f2e6);
    s.add(block(0.98, 0.7, 0.98, 0.06), 0x1c74c4, [0, -0.25, 0]);
    s.add(
      cut(
        [
          [-0.46, 0.84],
          [0.46, 0.84],
          [0.07, 1.32],
          [0.07, 1.55],
          [-0.07, 1.55],
          [-0.07, 1.32],
        ],
        0.94,
        0.03
      ),
      0xf6f2e6
    );
    s.add(
      drum(0.15, 0.15, 0.16, 10),
      0xc8321a,
      [0.27, 1.13, 0],
      1,
      [0, 0, -0.7]
    );
  });
  // A melon, some tins, and cheese.
  s.add(
    crisp(ball(18, 8)),
    (c, x, _y, z) =>
      c.set(
        Math.floor(((Math.atan2(z, x) + Math.PI) / Math.PI) * 9) % 2
          ? 0x2c6b30
          : 0x77b04a
      ),
    [1.55, 3.12, 0.62],
    [0.86, 0.78, 0.78],
    [0.6, 0, 0.4]
  );
  for (const [x, y, z, paint] of [
    [1.65, 2.82, -0.95, 0xc8321a],
    [1.62, 3.78, -0.92, 0x2f8a55],
  ]) {
    s.add(drum(0.46, 0.46, 0.92, 14), CHROME, [x, y, z]);
    s.add(drum(0.47, 0.47, 0.62, 14, 1, true), paint, [x, y, z]);
  }
  s.within([2.85, 4.62, -0.55], [0.3, 0.7, 0.2], () => {
    s.add(
      cut(
        [
          [-0.7, -0.3],
          [0.7, -0.3],
          [0.7, 0.35],
        ],
        0.7,
        0.05
      ),
      0xf2b824
    );
    for (const [x, y] of [
      [0.35, 0],
      [0.05, -0.16],
      [0.52, -0.2],
    ])
      s.add(ball(8, 4), 0xc88a12, [x, y, 0.35], [0.1, 0.1, 0.03]);
  });

  // Chassis: one bent tube a side, a shelf between, castors on the ends.
  both((z) => {
    s.coat(
      limb(
        [
          side(0.02, 0.5, z).map((x, i) => (i === 2 ? x + z * 0.14 : x)) as At,
          [-3.75, 2.6, z * 1.85],
          [-3.5, 1.75, z * 1.75],
          [-2.3, 1.5, z * 1.7],
          [1.5, 1.6, z * 1.55],
          [3.2, 1.75, z * 1.45],
          [3.5, 2.05, z * 1.35],
        ],
        0.2,
        12,
        6
      ),
      "main"
    );
    for (const u of [0.12, 0.45, 0.88]) {
      const p = side(u, 0, z);
      s.add(wire(p, [p[0], 1.55, z * 1.6], 0.1, 7), CHROME);
    }
    for (const w of WHEELS) {
      // A fork over each wheel, hung from a collar.
      const inner = w.z - w.w / 2 - 0.16;
      const outer = w.z + w.w / 2 + 0.24;
      const top = w.r * 2 + 0.24;
      s.add(
        limb(
          [
            [w.x, w.r, z * inner],
            [w.x, top - 0.2, z * inner],
            [w.x, top, z * (inner + 0.25)],
            [w.x, top, z * (outer - 0.25)],
            [w.x, top - 0.2, z * outer],
            [w.x, w.r, z * outer],
          ],
          0.13,
          10,
          6
        ),
        CHROME
      );
      s.add(drum(0.24, 0.24, 0.16, 12), CHROME, [w.x, w.r, z * outer], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(wire([w.x, w.r, 0], [w.x, w.r, z * inner], 0.14, 7), CHROME);
      s.coat(guard(w.r + 0.34, w.w + 0.2, 0.55, 2.6, 6), "main", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.add(
        wire([w.x, 1.62, z * 1.55], [w.x, w.r + 0.15, z * inner], 0.13, 7),
        CHROME
      );
    }
    bowl(s, [4.45, 2.45, z * 1.5], 0.38);
    s.add(wire([3.4, 2.1, z * 1.35], [4, 2.45, z * 1.5], 0.1), CHROME);
    // Exhausts.
    s.add(
      limb(
        [
          [0.6, 1.2, z * 0.7],
          [-2.5, 1.2, z * 0.85],
          [-4.2, 1.4, z * 0.95],
          [-4.7, 1.75, z * 0.95],
        ],
        0.21,
        7,
        7
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.21, -0.05],
          [0.34, 0.34],
          [0.29, 0.38],
          [0, 0.1],
        ],
        12
      ),
      CHROME,
      [-4.7, 1.75, z * 0.95],
      1,
      [0, 0, BACKWARDS[2] - 0.5]
    );
    // Reflectors, by law.
    s.add(block(0.12, 0.34, 0.5), 0xb81c16, [-3.98, 2.55, z * 1.5]);
  });
  // An engine on the bottom shelf, where the dog food goes.
  s.add(block(4.6, 0.16, 3.1), 0x33383c, [-0.4, 1.5, 0]);
  s.add(block(1.7, 0.62, 1.7, 0.2), 0x8d989e, [0.3, 1.88, 0]);
  for (let i = 0; i < 5; i += 1)
    s.add(block(0.12, 0.7, 1.9), CHROME, [-0.35 + i * 0.32, 1.88, 0]);
  s.coat(
    limb(
      [
        [3.5, 1.7, -2.05],
        [4.4, 1.75, -1.5],
        [4.7, 1.75, 0],
        [4.4, 1.75, 1.5],
        [3.5, 1.7, 2.05],
      ],
      0.2,
      14,
      8
    ),
    "main"
  );

  // Somewhere to sit: a sack of potatoes. And something to steer by.
  s.add(
    ball(12, 7),
    patchy(0xb08a52, 0x94703c, 0.7),
    [-0.95, 2.62, 0],
    [1.15, 0.5, 1.15]
  );
  s.add(
    ball(12, 7),
    patchy(0xb08a52, 0x94703c, 0.7),
    [-1.75, 3.2, -0.1],
    [0.42, 0.95, 1.05]
  );
  steer(s, [0.55, 4.35, 0], 0.52, 0.5);
  s.add(
    limb(
      [
        [1.45, 3.88, 0],
        [1.35, 3.1, -0.1],
        [0.7, 2.3, 0],
      ],
      0.08,
      6,
      6
    ),
    0x33363a
  );
  return { body: s.car() };
}

export const trolley: CarSpec = {
  id: "trolley",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.95, 2.98, 0], size: 0.98 },
  roof: [2.9, 4.85, -0.4],
  back: [-4.95, 5.55, 0],
  nose: [4.05, 3.5, 0],
  lamps: [1, -1].map((z) => ({ at: [4.45, 2.45, z * 1.5] as At, r: 0.38 })),
  pipes: [
    [-5.05, 1.95, 0.95],
    [-5.05, 1.95, -0.95],
  ],
};
