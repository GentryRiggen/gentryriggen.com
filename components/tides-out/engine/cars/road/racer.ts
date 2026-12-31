import { crease, drum, hoop, lathe, limb, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  CarSculpt,
  chip,
  CHROME,
  CREAM,
  cut,
  DARK,
  GLASS,
  helm,
  loft,
  MAIN,
  plate,
  rbox,
  STEEL,
  TRIM,
} from "./kit";

/** Grand prix, about 1978: a needle on four fat tyres. */

const FRONT = 3.7;
const REAR = -3.9;
const SEAT: At = [-0.35, 0.95, 0];
const HOLE = 0x111417;

function build(): CarModel {
  const s = new CarSculpt();
  // The needle.
  s.add(
    loft(
      [
        { x: 6.35, y0: 0.95, y1: 1.25, w: 0.22, q: 0.8 },
        { x: 6.1, y0: 0.82, y1: 1.4, w: 0.48, q: 0.7 },
        { x: 5, y0: 0.72, y1: 1.72, w: 0.82, q: 0.6 },
        { x: 3.4, y0: 0.62, y1: 2.15, w: 1.1, q: 0.5 },
        { x: 1.9, y0: 0.55, y1: 2.6, w: 1.5, q: 0.45 },
        { x: 1.55, y0: 0.55, y1: 2.5, w: 1.55, q: 0.42 },
      ],
      24
    ),
    MAIN
  );
  // A stripe over the nose and two thin ones beside it.
  for (const [z, w] of [
    [0, 0.42],
    [-0.42, 0.14],
    [0.42, 0.14],
  ])
    s.add(
      cut(
        [
          [1.6, 2.2],
          [1.92, 2.625],
          [3.4, 2.175],
          [5, 1.745 - Math.abs(z) * 0.12],
          [5.9 - Math.abs(z) * 0.6, 1.49 - Math.abs(z) * 0.1],
          [5.6 - Math.abs(z) * 0.6, 1.2],
          [3.4, 1.7],
        ],
        w,
        0.02
      ),
      TRIM,
      [0, 0, z]
    );
  // The cockpit: two sides, a floor and a padded back.
  s.both((z) => {
    s.add(
      cut(
        [
          [1.8, 0.6, 0.1],
          [1.8, 2.5, 0.2],
          [0.9, 2.55, 0.5],
          [-1.4, 2.35, 0.5],
          [-2.4, 2.9, 0.2],
          [-2.4, 0.6, 0.1],
        ],
        0.34,
        0.13
      ),
      MAIN,
      [0, 0, z * 1.42]
    );
    s.add(
      limb(
        [
          [1.7, 2.58, z * 1.42],
          [0.8, 2.6, z * 1.44],
          [-1.4, 2.42, z * 1.44],
          [-2.1, 2.75, z * 1.42],
        ],
        0.13,
        12,
        6
      ),
      0x2a2d31
    );
  });
  s.add(chip(4.4, 0.2, 2.7), DARK, [-0.4, 0.72, 0]);
  s.add(rbox(0.5, 1.9, 2.4, 0.2), 0xb4452c, [-2, 1.8, 0], 1, [0, 0, 0.25]);
  for (const z of [-0.45, 0.45])
    s.add(chip(0.06, 1.5, 0.2), CREAM, [-1.72, 1.85, z], 1, [0, 0, 0.25]);
  helm(s, SEAT, 0.88);
  // A little curved screen.
  s.add(
    loft(
      [
        { x: 2.3, y0: 2.3, y1: 2.5, w: 1, q: 0.6 },
        { x: 1.75, y0: 2.3, y1: 3.05, w: 1.28, q: 0.7 },
        { x: 1.65, y0: 2.3, y1: 3.0, w: 1.2, q: 0.7 },
      ],
      18
    ),
    GLASS
  );
  // Behind: a low cover with the engine standing out of it.
  s.add(
    loft(
      [
        { x: -2.25, y0: 0.6, y1: 2.75, w: 1.4, q: 0.45, top: 0.8 },
        { x: -2.45, y0: 0.6, y1: 2.9, w: 1.42, q: 0.42, top: 0.8 },
        { x: -3.7, y0: 0.7, y1: 2.6, w: 1.15, q: 0.45, top: 0.8 },
        { x: -4.8, y0: 0.95, y1: 2.05, w: 0.8, q: 0.5, top: 0.8 },
        { x: -5.2, y0: 1.1, y1: 1.8, w: 0.55, q: 0.55 },
      ],
      22
    ),
    MAIN
  );
  s.add(rbox(1.7, 0.4, 1.35, 0.12), STEEL, [-3.4, 2.75, 0]);
  s.both((z) => {
    s.add(rbox(1.75, 0.3, 0.42, 0.12), 0xc7271c, [-3.4, 2.82, z * 0.78], 1, [
      z * 0.5,
      0,
      0,
    ]);
    for (let i = 0; i < 4; i += 1)
      s.within([-2.8 - i * 0.4, 2.9, z * 0.34], [z * 0.2, 0, 0], () => {
        s.add(
          lathe(
            [
              [0.11, 0],
              [0.11, 0.42],
              [0.21, 0.62],
              [0.19, 0.64],
              [0.09, 0.45],
              [0, 0.42],
            ],
            10,
            0.7
          ),
          CHROME
        );
      });
  });
  // The hoop behind the driver's head, with a small plate for the roof.
  s.add(
    limb(
      [
        [-2.35, 2.7, -1.15],
        [-2.25, 3.9, -1.02],
        [-2.15, 4.4, -0.6],
        [-2.15, 4.48, 0],
        [-2.15, 4.4, 0.6],
        [-2.25, 3.9, 1.02],
        [-2.35, 2.7, 1.15],
      ],
      0.13,
      16,
      7
    ),
    CHROME
  );
  s.add(rbox(0.85, 0.15, 1.1, 0.06), TRIM, [-2.15, 4.6, 0]);
  s.both((z) => {
    s.bar([-2.2, 4, z * 0.95], [-4.2, 2.1, z * 0.75], 0.09, CHROME, 7);
  });
  s.both((z) => {
    // Sidepods, open in front, louvred on top.
    s.add(
      loft(
        [
          { x: 1.45, y0: 0.6, y1: 1.95, w: 0.74, q: 0.3 },
          { x: 1.2, y0: 0.5, y1: 2.08, w: 0.82, q: 0.3 },
          { x: -1.2, y0: 0.5, y1: 2, w: 0.82, q: 0.3 },
          { x: -2.25, y0: 0.55, y1: 1.55, w: 0.62, q: 0.4 },
          { x: -2.5, y0: 0.6, y1: 1.3, w: 0.5, q: 0.5 },
        ],
        18
      ),
      TRIM,
      [0, 0, z * 2.3]
    );
    s.add(plate(1.16, 1.02, 0.18, 0.06), HOLE, [1.47, 1.28, z * 2.3], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    for (const y of [1, 1.28, 1.56])
      s.add(chip(0.08, 0.07, 1.1), STEEL, [1.52, y, z * 2.3]);
    for (let i = 0; i < 5; i += 1)
      s.add(
        chip(0.12, 0.08, 1),
        HOLE,
        [0.4 - i * 0.36, 2.08, z * 2.3],
        1,
        [0, 0, 0.5]
      );
    // Its number: a plain disc and a 7.
    s.within([0, 1.26, z * 3.12], [0, z > 0 ? 0 : Math.PI, 0], () => {
      s.add(drum(0.62, 0.62, 0.08, 20), CREAM, [0, 0, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(chip(0.56, 0.16, 0.06), DARK, [0, 0.3, 0.05]);
      s.add(chip(0.8, 0.17, 0.06), DARK, [0.02, -0.04, 0.05], 1, [0, 0, 1.12]);
    });
    // Wishbones, front and back, and springs you can see.
    for (const [x, inner] of [
      [FRONT, 0.9],
      [REAR, 0.95],
    ]) {
      const y = x > 0 ? 1.45 : 1.6;
      for (const d of [-0.75, 0.75]) {
        s.bar(
          [x + d, y + 0.35, z * inner],
          [x, y + 0.45, z * 2.2],
          0.08,
          CHROME,
          5
        );
        s.bar(
          [x + d, y - 0.55, z * inner],
          [x, y - 0.45, z * 2.2],
          0.08,
          CHROME,
          5
        );
      }
      s.bar(
        [x + 0.15, y - 0.4, z * 1.9],
        [x + 0.15, y + 0.9, z * 0.9],
        0.19,
        0xe9a51e,
        8
      );
    }
    s.bar([REAR, 1.6, z * 0.6], [REAR, 1.6, z * 2.2], 0.17, STEEL, 7);
    // Mirrors on stalks.
    s.bar([1.35, 2.5, z * 1.45], [1.45, 3.05, z * 1.95], 0.06, CHROME, 5);
    s.add(rbox(0.3, 0.42, 0.72, 0.13), TRIM, [1.45, 3.2, z * 2.05]);
    s.add(plate(0.54, 0.28, 0.1, 0.05), GLASS, [1.29, 3.2, z * 2.05], 1, [
      0,
      -Math.PI / 2,
      0,
    ]);
    // Exhausts, four into one each side.
    s.add(
      crease(
        limb(
          [
            [-3.4, 1.9, z * 1.1],
            [-4.4, 1.55, z * 1.25],
            [-5.5, 1.5, z * 0.72],
            [-6.05, 1.62, z * 0.72],
          ],
          (u) => 0.18 + 0.09 * u,
          12,
          9
        ),
        1
      ),
      CHROME
    );
    s.add(drum(0.2, 0.2, 0.05, 9), HOLE, [-6.07, 1.625, z * 0.72], 1, [
      0,
      0,
      Math.PI / 2 - 0.2,
    ]);
    // Wing ends, front and back.
    s.add(
      cut(
        [
          [6.75, 0.35, 0.2],
          [6.6, 1.35, 0.3],
          [5.35, 1.45, 0.2],
          [5.3, 0.35, 0.15],
        ],
        0.14,
        0.05
      ),
      TRIM,
      [0, 0, z * 2.7]
    );
    s.add(
      cut(
        [
          [-4.75, 1.7, 0.2],
          [-4.75, 3.25, 0.25],
          [-6.2, 3.45, 0.25],
          [-6.2, 2, 0.4],
        ],
        0.16,
        0.05
      ),
      TRIM,
      [0, 0, z * 1.8]
    );
  });
  // The wings themselves, thick at the front and thin behind.
  const wing = (long: number, thick: number, wide: number) =>
    cut(
      [
        [long * 0.5, 0, thick * 0.9],
        [long * 0.3, thick, long * 0.2],
        [-long * 0.5, thick * 0.35],
        [-long * 0.5, 0],
      ],
      wide,
      0.02
    );
  s.add(wing(1.35, 0.3, 5.3), MAIN, [5.95, 0.5, 0], 1, [0, 0, -0.1]);
  s.add(wing(0.6, 0.14, 5.3), MAIN, [5.4, 0.92, 0], 1, [0, 0, -0.4]);
  s.add(wing(1.15, 0.26, 3.5), MAIN, [-5.35, 2.78, 0], 1, [0, 0, -0.16]);
  s.add(wing(0.5, 0.14, 3.5), TRIM, [-6.02, 3.18, 0], 1, [0, 0, -0.55]);
  s.add(chip(0.7, 1.5, 0.14), DARK, [-5.1, 2.2, 0]);
  // The gearbox, and a rain light.
  s.add(rbox(1.1, 0.75, 0.8, 0.14), STEEL, [-5.3, 1.3, 0]);
  s.add(rbox(0.16, 0.3, 0.5, 0.06), 0xe02a1c, [-5.88, 1.4, 0]);
  s.add(hoop(0.2, 0.06, 10, 5), 0xd8301c, [-5.85, 0.85, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  // The floor it all sits on.
  s.add(
    cut(
      [
        [2.2, -1.1, 0.3],
        [1.7, -2.9, 0.4],
        [-2.2, -2.9, 0.5],
        [-3, -1.2, 0.4],
        [-3, 1.2, 0.4],
        [-2.2, 2.9, 0.5],
        [1.7, 2.9, 0.4],
        [2.2, 1.1, 0.3],
      ],
      0.14,
      0.04
    ),
    DARK,
    [0, 0.48, 0],
    1,
    [Math.PI / 2, 0, 0]
  );
  return { body: s.car() };
}

export const RACER: CarSpec = {
  id: "racer",
  build,
  wheels: [
    { x: FRONT, z: 2.95, r: 1.4, w: 1.4, isFront: true },
    { x: FRONT, z: -2.95, r: 1.4, w: 1.4, isFront: true },
    { x: REAR, z: 3, r: 1.65, w: 2, isFront: false },
    { x: REAR, z: -3, r: 1.65, w: 2, isFront: false },
  ],
  seat: { at: SEAT, size: 0.88 },
  roof: [-2.1, 4.68, 0],
  back: [-5.3, 3.1, 0],
  nose: [6.35, 1.1, 0],
  lamps: [
    { at: [4.95, 1.42, 0.68], r: 0.24 },
    { at: [4.95, 1.42, -0.68], r: 0.24 },
  ],
  pipes: [
    [-6.1, 1.64, 0.72],
    [-6.1, 1.64, -0.72],
  ],
};
