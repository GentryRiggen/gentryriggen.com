import { ball, drum, limb, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  archOf,
  bezel,
  CarSculpt,
  chip,
  CHROME,
  CREAM,
  cut,
  DARK,
  GLASS,
  GOLD,
  helm,
  loft,
  MAIN,
  plate,
  rbox,
  star,
  STEEL,
  studs,
  tailLamp,
  TRIM,
  type Corner,
} from "./kit";

/** A 1950s cruiser, all shoulders, with a hole in its roof for its driver. */

const FRONT = 3.35;
const REAR = -3.25;
const W = 2.95;
const SEAT: At = [-0.25, 4.2, 0];

function build(): CarModel {
  const s = new CarSculpt();
  body(s);
  cabin(s);
  law(s);
  return { body: s.car() };
}

function body(s: CarSculpt): void {
  // Each flank: high over the front wheel, and a hip over the back one.
  const side: Corner[] = [
    [-5.35, 1.35, 0.4],
    ...archOf(REAR, 1.4, 1.62, 178, 2, 10),
    [-1.2, 1, 0.1],
    [1.3, 1, 0.1],
    ...archOf(FRONT, 1.4, 1.62, 178, 2, 10),
    [5.3, 1.35, 0.3],
    [5.45, 3.35, 0.8],
    [2.2, 3.75, 1.2],
    [-1.2, 3.3, 1.2],
    [-3, 3.85, 1.2],
    [-5.3, 3.65, 0.9],
  ];
  s.both((z) => {
    s.add(cut(side, 0.95, 0.4, [], 4), MAIN, [0, 0, z * (W - 0.47)]);
    // Two-tone, the way they were: the doors in the other colour.
    s.add(
      cut(
        [
          [1.45, 1.15, 0.15],
          [1.55, 3.2, 0.5],
          [-1.3, 3.02, 0.4],
          [-1.45, 1.15, 0.15],
        ],
        0.12,
        0.04
      ),
      TRIM,
      [0, 0, z * W]
    );
    s.add(chip(0.05, 1.95, 0.05), DARK, [0.02, 2.12, z * (W + 0.05)]);
    s.add(chip(0.42, 0.12, 0.12), CHROME, [1.05, 3.4, z * (W + 0.01)]);
    s.add(chip(0.42, 0.12, 0.12), CHROME, [-0.75, 3.22, z * (W + 0.01)]);
    // A chrome spear along each end of it.
    s.add(chip(1.5, 0.14, 0.14), CHROME, [4.3, 3.05, z * (W + 0.02)]);
    s.add(chip(1.6, 0.14, 0.14), CHROME, [-4.2, 3.1, z * (W + 0.02)]);
    s.add(chip(2.6, 0.24, 0.16), CHROME, [0, 1.05, z * (W - 0.02)]);
    bezel(s, [5.42, 2.75, z * 2.2], 0.5, 0.5);
    s.add(drum(0.2, 0.2, 0.14, 10), 0xf0951c, [5.42, 1.95, z * 2.25], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    tailLamp(s, [-5.3, 2.85, z * 2.4], 0.34);
    tailLamp(s, [-5.32, 2.15, z * 2.4], 0.2);
  });
  // Bonnet, with a rise down its middle.
  s.add(
    loft(
      [
        { x: 5.4, y0: 1.3, y1: 3.3, w: 2.05, q: 0.4 },
        { x: 5.1, y0: 1.2, y1: 3.65, w: 2.15, q: 0.38 },
        { x: 3.5, y0: 1.2, y1: 4, w: 2.2, q: 0.38 },
        { x: 1.7, y0: 1.2, y1: 4.1, w: 2.25, q: 0.38 },
        { x: 1.5, y0: 1.2, y1: 4, w: 2.2, q: 0.38 },
      ],
      24
    ),
    MAIN
  );
  s.add(rbox(3.3, 0.24, 0.5, 0.11), TRIM, [3.35, 4, 0], 1, [0, 0, -0.07]);
  s.add(
    limb(
      [
        [4.2, 4.05, 0],
        [4.8, 4.12, 0],
        [5.25, 4.02, 0],
      ],
      [0.05, 0.15],
      6,
      7
    ),
    CHROME
  );
  // The boot.
  s.add(
    loft(
      [
        { x: -1.9, y0: 1.2, y1: 3.95, w: 2.2, q: 0.38 },
        { x: -2.1, y0: 1.2, y1: 4.05, w: 2.25, q: 0.38 },
        { x: -4.3, y0: 1.2, y1: 3.95, w: 2.2, q: 0.38 },
        { x: -5.15, y0: 1.2, y1: 3.6, w: 2.1, q: 0.4 },
        { x: -5.45, y0: 1.3, y1: 3.2, w: 2, q: 0.42 },
      ],
      24
    ),
    MAIN
  );
  s.add(plate(1.6, 0.6, 0.12, 0.12), CREAM, [-5.45, 2.1, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(chip(0.16, 0.18, 0.9), CHROME, [-5.47, 2.75, 0]);
  // The grille, grinning.
  s.add(plate(3.5, 1.2, 0.5, 0.22), CHROME, [5.4, 2.4, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(plate(3.15, 0.88, 0.36, 0.1), 0x101316, [5.5, 2.4, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  for (let i = -5; i <= 5; i += 1)
    s.add(chip(0.12, 0.86, 0.12), CHROME, [5.57, 2.4, i * 0.26]);
  // Fat bumpers.
  for (const [x, f] of [
    [5.65, 1],
    [-5.6, -1],
  ])
    s.add(
      limb(
        [
          [x - f * 1, 1.35, -W - 0.05],
          [x - f * 0.25, 1.35, -W + 0.1],
          [x, 1.35, -1.8],
          [x + f * 0.06, 1.35, 0],
          [x, 1.35, 1.8],
          [x - f * 0.25, 1.35, W - 0.1],
          [x - f * 1, 1.35, W + 0.05],
        ],
        0.3,
        18,
        8
      ),
      CHROME
    );
}

function cabin(s: CarSculpt): void {
  // Posts and a roof with a hole in it: glass all round.
  const roofY = 5.35;
  const slope = (x0: number, x1: number, w0: number, w1: number): At[] => [
    [x0, 3.7, w0],
    [(x0 + x1) / 2, (3.7 + roofY) / 2 + 0.12, (w0 + w1) / 2 + 0.08],
    [x1, roofY - 0.05, w1],
  ];
  s.both((z) => {
    for (const [x0, x1] of [
      [2, 1.25],
      [-2.75, -2.15],
    ])
      s.add(limb(slope(x0, x1, z * 2.3, z * 1.95), 0.17, 6, 7), MAIN);
    s.bar([-0.55, 3.5, z * 2.35], [-0.55, roofY, z * 2], 0.13, MAIN, 7);
    // Side windows: panes leaning in, the front one wound down.
    s.within([-1.5, 4.42, z * 2.19], [-z * 0.21, 0, 0], () =>
      s.add(
        cut(
          [
            [-1.12, -0.72, 0.1],
            [0.86, -0.72, 0.1],
            [0.86, 0.74, 0.1],
            [-0.6, 0.74, 0.3],
          ],
          0.1,
          0,
          [],
          2
        ),
        GLASS
      )
    );
    s.add(rbox(2.2, 0.18, 0.2, 0.08), CHROME, [0.6, 3.62, z * 2.38]);
    // The roof, either side of the driver.
    s.add(rbox(3.7, 0.36, 0.72, 0.17), TRIM, [-0.45, roofY + 0.05, z * 1.72]);
    s.bar([1.75, 3.75, z * 2.35], [1.85, 4.2, z * 2.95], 0.06, CHROME, 6);
    s.add(drum(0.36, 0.36, 0.12, 14), CHROME, [1.85, 4.35, z * 3.05], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  });
  s.add(rbox(0.75, 0.36, 3.9, 0.17), TRIM, [1.05, roofY + 0.05, 0]);
  s.add(rbox(0.75, 0.36, 3.9, 0.17), TRIM, [-1.95, roofY + 0.05, 0]);
  // Front and back glass on the slope.
  s.within([1.68, 4.5, 0], [0, 0, 0.44], () =>
    s.add(plate(4, 1.6, 0.25, 0.1), GLASS, [0, 0, 0], 1, [0, Math.PI / 2, 0])
  );
  s.within([-2.5, 4.5, 0], [0, 0, -0.36], () =>
    s.add(plate(4, 1.6, 0.3, 0.1), GLASS, [0, 0, 0], 1, [0, Math.PI / 2, 0])
  );
  s.add(chip(3.9, 0.2, 4), DARK, [-0.2, 2.45, 0]);
  s.add(rbox(0.5, 1.6, 3.6, 0.2), 0x7a2f22, [-1.7, 3.5, 0], 1, [0, 0, 0.12]);
  // A big cushion, to see out.
  s.add(rbox(1.7, 1.7, 2.2, 0.25), CREAM, [-0.3, 3.4, 0]);
  helm(s, SEAT, 0.88, DARK, 0.2);
}

function law(s: CarSculpt): void {
  // The light bar stands over the driver's head on four legs.
  const y = 7.25;
  s.both((z) => {
    s.bar([-1.95, 5.4, z * 1.65], [-1.7, y, z * 1.5], 0.12, CHROME, 7);
    s.bar([-0.95, 5.45, z * 1.72], [-1.3, y, z * 1.55], 0.12, CHROME, 7);
    s.add(drum(0.52, 0.46, 0.22, 14), CHROME, [-1.5, y + 0.24, z * 2.1]);
    // Its star, on the door.
    s.within([0.05, 2.08, z * (W + 0.07)], [0, z > 0 ? 0 : Math.PI, 0], () => {
      s.add(drum(0.86, 0.86, 0.1, 22), DARK, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
      s.add(star(0.82, 0.2), GOLD, [0, -0.03, 0.05]);
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        s.add(
          ball(6, 4),
          GOLD,
          [Math.cos(a) * 0.77, Math.sin(a) * 0.77 - 0.03, 0.08],
          0.1
        );
      }
    });
  });
  s.add(rbox(0.95, 0.22, 5.1, 0.1), CHROME, [-1.5, y + 0.05, 0]);
  s.add(rbox(1, 0.7, 1.8, 0.14), TRIM, [-1.5, y + 0.44, 0]);
  s.both((z) =>
    s.bar([-4, 0.95, z * 1.5], [-5.75, 0.95, z * 1.5], 0.2, CHROME, 9)
  );
  // A siren like a trumpet on the front wing of the roof.
  s.within([1.15, 5.85, -1.3], [0, 0, -Math.PI / 2], () => {
    s.add(drum(0.2, 0.3, 0.5, 10), CHROME, [0, -0.1, 0]);
    s.add(drum(0.3, 0.46, 0.35, 12), CHROME, [0, 0.32, 0]);
    s.add(drum(0.36, 0.36, 0.04, 12), DARK, [0, 0.5, 0]);
  });
  s.bar([1.1, 5.4, -1.3], [1.1, 5.8, -1.3], 0.09, CHROME, 6);
  // Push bar: two uprights and rubber across.
  s.both((z) => {
    s.add(
      cut(
        [
          [5.6, 0.85, 0.1],
          [6.1, 0.85, 0.2],
          [6.25, 2.2, 0.3],
          [6.05, 3.35, 0.2],
          [5.85, 3.35, 0.1],
          [5.85, 1.9, 0.2],
        ],
        0.3,
        0.08
      ),
      DARK,
      [0, 0, z * 0.95]
    );
    studs(s, [6.2, 1.6, z * 0.95], [6.2, 2.9, z * 0.95], 3, 0.09);
  });
  for (const y of [1.5, 2.95])
    s.add(rbox(0.26, 0.3, 3.2, 0.12), STEEL, [6.12, y, 0]);
  // An aerial, with a bend in it from going fast.
  s.add(
    limb(
      [
        [-4.2, 3.8, -1.7],
        [-4.4, 6, -1.72],
        [-5.2, 7.7, -1.75],
      ],
      [0.07, 0.035],
      8,
      5
    ),
    DARK
  );
  s.add(ball(8, 6), 0xd8301c, [-5.2, 7.75, -1.75], 0.17);
}

export const POLICE: CarSpec = {
  id: "police",
  build,
  wheels: [
    { x: FRONT, z: 2.7, r: 1.4, w: 1.2, isFront: true },
    { x: FRONT, z: -2.7, r: 1.4, w: 1.2, isFront: true },
    { x: REAR, z: 2.7, r: 1.4, w: 1.2, isFront: false },
    { x: REAR, z: -2.7, r: 1.4, w: 1.2, isFront: false },
  ],
  seat: { at: SEAT, size: 0.88 },
  roof: [-1.5, 8.03, 0],
  back: [-4.5, 3.95, 0],
  nose: [6.3, 1.9, 0],
  lamps: [
    { at: [5.42, 2.75, 2.2], r: 0.45 },
    { at: [5.42, 2.75, -2.2], r: 0.45 },
  ],
  pipes: [
    [-5.7, 0.95, 1.5],
    [-5.7, 0.95, -1.5],
  ],
  beacons: [
    { at: [-1.5, 7.9, 2.1], color: 0x2f6bff },
    { at: [-1.5, 7.9, -2.1], color: 0xff2a1f },
  ],
};
