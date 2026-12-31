import { crease, drum, hoop, limb, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  archOf,
  bezel,
  CarSculpt,
  chip,
  CHROME,
  coil,
  CREAM,
  cut,
  DARK,
  GLASS,
  guard,
  helm,
  loft,
  MAIN,
  plate,
  rbox,
  STEEL,
  studs,
  tailLamp,
  TRIM,
  type Corner,
} from "./kit";

/** A pickup on wheels as tall as its driver: everything under it shows. */

const AXLE = 3.35;
const R = 3.1;
/** How far the body is jacked up over all that. */
const LIFT = 0.45;
const SEAT: At = [-0.75, 6.85, 0];
const YELLOW = 0xf4b81e;

function build(): CarModel {
  const s = new CarSculpt();
  chassis(s);
  s.within([0, LIFT, 0], [0, 0, 0], () => shell(s));
  return { body: s.car() };
}

function shell(s: CarSculpt): void {
  // One side, wheel arches to bed rail, with the dip where a door would be.
  const side: Corner[] = [
    [-6.05, 6.05, 0.1],
    ...archOf(-AXLE, R, 3.55, 124, 44.5),
    [-0.75, 5.5, 0.1],
    [0.75, 5.5, 0.1],
    ...archOf(AXLE, R, 3.55, 135.5, 56),
    [6.05, 6.05, 0.1],
    [6.15, 7.75, 0.35],
    [1.75, 8.45, 0.3],
    [1.3, 7.75, 0.5],
    [-1.75, 7.75, 0.5],
    [-2.05, 8.45, 0.25],
    [-6.15, 8.45, 0.25],
  ];
  s.both((z) => {
    s.add(cut(side, 0.5, 0.16), MAIN, [0, 0, z * 2.35]);
    for (const x of [-AXLE, AXLE])
      s.add(guard(3.62, 0.95, 46, 134, 0.18, 0.12, 9), TRIM, [x, R, z * 2.85]);
    // A flash of trim along the side, and the door in it.
    s.add(
      cut(
        [
          [-1.95, 7.15],
          [1.9, 7.15],
          [2.5, 7.5],
          [-2.5, 7.5],
        ],
        0.08,
        0.02
      ),
      TRIM,
      [0, 0, z * 2.61]
    );
    s.add(chip(0.5, 0.13, 0.1), CHROME, [-1.1, 6.85, z * 2.65]);
    for (const x of [-1.5, 1.35])
      s.add(chip(0.05, 1.5, 0.06), DARK, [x, 6.55, z * 2.6]);
    // Mirrors.
    s.bar([1.6, 8.2, z * 2.45], [1.5, 8.75, z * 3.1], 0.07, CHROME, 6);
    s.add(rbox(0.28, 0.85, 0.55, 0.13), TRIM, [1.5, 9, z * 3.2]);
    s.add(plate(0.4, 0.66, 0.1, 0.05), GLASS, [1.34, 9, z * 3.2], 1, [
      0,
      -Math.PI / 2,
      0,
    ]);
  });
  // The bonnet, its scoop, and the grille: the whole face is one mouth.
  s.add(
    loft(
      [
        { x: 6.1, y0: 6.1, y1: 7.7, w: 2.2, q: 0.2 },
        { x: 5.8, y0: 6, y1: 7.95, w: 2.3, q: 0.2 },
        { x: 4, y0: 6.4, y1: 8.4, w: 2.3, q: 0.24 },
        { x: 1.4, y0: 6.6, y1: 8.72, w: 2.3, q: 0.24 },
        { x: 1.25, y0: 6.6, y1: 8.6, w: 2.2, q: 0.24 },
      ],
      20
    ),
    MAIN
  );
  s.add(
    loft(
      [
        { x: 4.6, y0: 8, y1: 9.02, w: 0.85, q: 0.35 },
        { x: 4.3, y0: 8, y1: 9.15, w: 0.95, q: 0.35 },
        { x: 2.2, y0: 8.3, y1: 8.95, w: 0.8, q: 0.4 },
      ],
      16
    ),
    TRIM
  );
  s.add(plate(1.4, 0.56, 0.18, 0.1), 0x0c0e10, [4.63, 8.74, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(plate(4.5, 1.65, 0.3, 0.3, 0.1), CHROME, [6.12, 6.92, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(plate(4.1, 1.25, 0.2, 0.1), 0x0c0e10, [6.27, 6.92, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  for (let i = -4; i <= 4; i += 1)
    s.add(chip(0.16, 1.24, 0.14), CHROME, [6.33, 6.92, i * 0.27]);
  s.add(chip(0.22, 0.2, 2.5), CHROME, [6.36, 6.92, 0]);
  s.both((z) => bezel(s, [6.42, 6.92, z * 1.62], 0.44, 0.3));
  // Bumpers, with hooks.
  s.add(rbox(0.6, 0.75, 5.6, 0.22), TRIM, [6.35, 5.55, 0]);
  s.add(rbox(0.5, 0.65, 5.4, 0.2), TRIM, [-6.2, 5.75, 0]);
  s.both((z) => {
    s.add(hoop(0.26, 0.1, 10, 5, 4.4), 0xd8301c, [6.7, 5.45, z * 1.5], 1, [
      Math.PI / 2,
      0,
      -2.2,
    ]);
    tailLamp(s, [-6.3, 7.5, z * 2.15], 0.3);
  });
  // Tailgate.
  s.add(rbox(0.35, 2.3, 4.4, 0.12), MAIN, [-6, 7.2, 0]);
  s.add(plate(3, 1.1, 0.25, 0.1), TRIM, [-6.2, 7.3, 0], 1, [
    0,
    -Math.PI / 2,
    0,
  ]);
  s.add(chip(0.14, 0.18, 0.8), CHROME, [-6.28, 7.95, 0]);
  // Floors, and the wall behind the seat.
  s.add(chip(4.2, 0.3, 4.3), DARK, [-3.9, 6.9, 0]);
  for (let i = -3; i <= 3; i += 1)
    s.add(chip(4, 0.1, 0.22), STEEL, [-3.9, 7.08, i * 0.58]);
  s.add(chip(3.4, 0.3, 4.3), DARK, [-0.2, 6.55, 0]);
  s.add(rbox(0.3, 1.9, 4.3, 0.1), MAIN, [-1.95, 7.5, 0]);
  s.add(rbox(0.5, 1.7, 3.1, 0.22), CREAM, [-1.62, 7.75, 0], 1, [0, 0, 0.12]);
  for (let i = -2; i <= 2; i += 1)
    s.add(
      chip(0.08, 1.4, 0.06),
      0xc9b892,
      [-1.37, 7.8, i * 0.5],
      1,
      [0, 0, 0.12]
    );
  helm(s, SEAT, 1, DARK, 0.4);
  // Windscreen.
  s.within([1.45, 8.55, 0], [0, 0, 0.35], () => {
    s.add(plate(4.3, 1.15, 0.25, 0.1), GLASS, [0, 0.55, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(
      limb(
        [
          [0, 0, -2.2],
          [0, 0.7, -2.18],
          [0, 1.17, -1.9],
          [0, 1.2, 0],
          [0, 1.17, 1.9],
          [0, 0.7, 2.18],
          [0, 0, 2.2],
        ],
        0.1,
        18,
        5
      ),
      CHROME
    );
  });
  // Roll bar: two hoops, four lamps on top.
  for (const [x, lean] of [
    [-2.35, 0],
    [-3.1, -0.9],
  ])
    s.add(
      limb(
        [
          [x + lean, 7, -2],
          [x + lean * 0.5, 9.2, -1.98],
          [x, 10.4, -1.55],
          [x, 10.55, 0],
          [x, 10.4, 1.55],
          [x + lean * 0.5, 9.2, 1.98],
          [x + lean, 7, 2],
        ],
        0.17,
        16,
        6
      ),
      DARK
    );
  s.add(rbox(1.5, 0.2, 2.6, 0.08), TRIM, [-2.7, 10.76, 0]);
  s.both((z) => {
    s.bar([-3.1, 10.45, z * 1.2], [-0.7, 10.6, z * 1.2], 0.13, DARK, 6);
    for (const y of [0.55, 1.55])
      s.add(drum(0.36, 0.3, 0.34, 12), DARK, [-0.5, 10.62, z * y], 1, [
        0,
        0,
        -Math.PI / 2,
      ]);
    s.bar([-0.7, 10.6, z * 1.2], [-0.62, 10.6, z * 1.75], 0.13, DARK, 6);
    // Stacks.
    s.add(
      crease(
        limb(
          [
            [-2.7, 7, z * 1.75],
            [-2.7, 8.6, z * 1.75],
            [-2.72, 9.4, z * 1.75],
            [-3.05, 9.95, z * 1.75],
          ],
          0.24,
          8,
          9
        ),
        1
      ),
      CHROME
    );
  });
}

/** High and bright. */
function chassis(s: CarSculpt): void {
  s.both((z) => {
    s.add(chip(11.4, 0.55, 0.42), YELLOW, [0, 4.95, z * 0.95]);
    studs(s, [-5, 4.95, z * 1.17], [5, 4.95, z * 1.17], 7, 0.09, DARK);
    s.add(chip(0.7, 1.2, 0.5), DARK, [0, 5.4, z * 1.3]);
  });
  for (const x of [-5.3, -1.6, 1.6, 5.3])
    s.add(chip(0.45, 0.42, 1.7), YELLOW, [x, 4.95, 0]);
  s.add(rbox(3, 1.3, 1.5, 0.3), STEEL, [0.9, 4.7, 0]);
  s.bar([-3.3, 3.2, 0], [0, 4.4, 0], 0.17, CHROME, 7);
  s.bar([3.3, 3.2, 0], [1.6, 4.3, 0], 0.17, CHROME, 7);
  for (const x of [-AXLE, AXLE]) {
    const f = Math.sign(x);
    s.bar([x, R, -2], [x, R, 2], 0.3, DARK, 9);
    s.add(drum(0.85, 0.85, 0.6, 14), DARK, [x, R, 0], 1, [0, 0, Math.PI / 2]);
    s.add(drum(0.62, 0.35, 0.5, 14), 0xd8301c, [x + f * 0.5, R, 0], 1, [
      0,
      0,
      (-f * Math.PI) / 2,
    ]);
    s.both((z) => {
      s.bar(
        [x - f * 0.2, 2.75, z * 1.35],
        [-f * -0.4, 4.6, z * 0.95],
        0.14,
        CHROME,
        6
      );
      // A spring over its damper, on the outside where it shows.
      s.within([x + f * 0.75, R, z * 1.35], [z * 0.1, 0, f * 0.12], () => {
        s.add(coil(0.42, 2.3, 0.12), 0xd8301c, [0, 0.3, 0]);
        s.bar([0, -0.1, 0], [0, 3, 0], 0.17, CHROME, 7);
        s.add(drum(0.52, 0.52, 0.14, 9), DARK, [0, 0.25, 0]);
        s.add(drum(0.52, 0.52, 0.14, 9), DARK, [0, 2.65, 0]);
      });
    });
  }
}

export const MONSTER: CarSpec = {
  id: "monster",
  build,
  wheels: [
    { x: AXLE, z: 3, r: R, w: 2.5, isFront: true },
    { x: AXLE, z: -3, r: R, w: 2.5, isFront: true },
    { x: -AXLE, z: 3, r: R, w: 2.5, isFront: false },
    { x: -AXLE, z: -3, r: R, w: 2.5, isFront: false },
  ],
  seat: { at: [SEAT[0], SEAT[1] + LIFT, 0], size: 1 },
  roof: [-2.7, 10.85 + LIFT, 0],
  back: [-5.3, 8.45 + LIFT, 0],
  nose: [6.65, 5.55 + LIFT, 0],
  lamps: [
    { at: [6.4, 6.92 + LIFT, 1.62], r: 0.4 },
    { at: [6.4, 6.92 + LIFT, -1.62], r: 0.4 },
    ...[-1.55, -0.55, 0.55, 1.55].map((z) => ({
      at: [-0.36, 10.62 + LIFT, z] as At,
      r: 0.28,
    })),
  ],
  pipes: [
    [-3.1, 10 + LIFT, 1.75],
    [-3.1, 10 + LIFT, -1.75],
  ],
};
