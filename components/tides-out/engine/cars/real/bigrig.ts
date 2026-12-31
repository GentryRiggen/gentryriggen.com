import { drum, lathe, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  archOf,
  CHROME,
  chip,
  cut,
  MAIN,
  rbox,
  STEEL,
  TRIM,
} from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import { dash, numberPlate, seat, tub } from "./fittings";

/** The long-nosed sort: a tower of a grille, two chimneys, tanks like
 *  mirrors, a bedroom behind the seats and ten tyres. */

const [F, R1, R2] = [4.55, -3.55, -6.2];
const SEAT: At = [-0.35, 2.45, -1.2];

function build(): CarModel {
  const c = new Coach({
    nose: 6.05,
    tail: -2.45,
    axles: [F, R1],
    arch: [1.5, 1.3],
    isBare: true,
    half: [
      [6.05, 1.62],
      [4, 1.72],
      [2, 1.95],
      [1.72, 2.1],
      [1.45, 2.72],
      [1.2, 2.8],
      [-2.45, 2.8],
    ],
    sill: [
      [6.05, 1.75],
      [2, 1.75],
      [1.3, 1.62],
      [-2.45, 1.62],
    ],
    belt: [
      [6.05, 3.95],
      [2, 4.22],
      [1.4, 4.34],
      [-2.45, 4.36],
    ],
    deck: [
      [6.05, 4.2],
      [2, 4.58],
      [1.2, 4.6],
      [-2.45, 4.5],
    ],
    side: [
      [0, 0.04],
      [0.06, 0],
      [0.8, 0],
      [1, 0.12],
    ],
    crown: 3.4,
    prow: [
      [1.7, 0.02],
      [4, -0.06],
    ],
    stern: [
      [1.6, 0],
      [4.4, 0],
    ],
    bow: [0.12, 0],
    ribs: [2, 1.86, 1.72, 1.6, 1.45, 1.3, 1.2],
    across: [0.97, 0.86, 0.6, 0.3],
  });
  c.cabin({
    rail: [
      [1.3, 4.42],
      [0.98, 5.9],
      [0.62, 6.26],
      [-2.1, 6.72],
      [-2.4, 6.5],
      [-2.44, 4.42],
    ],
    top: [2, 3],
    base: [
      [1.3, 2.66],
      [-2.45, 2.7],
    ],
    lean: 0.06,
    bend: 0.02,
    crown: 0.12,
    bow: [0.3, 0],
    windows: [
      [
        [0.92, 4.62, 0.1],
        [0.66, 5.92, 0.14],
        [-0.72, 5.94, 0.1],
        [-0.72, 4.62, 0.1],
      ],
      [
        [-1.3, 4.95, 0.12],
        [-1.3, 5.85, 0.12],
        [-2.1, 5.85, 0.12],
        [-2.1, 4.95, 0.12],
      ],
    ],
    front: [
      [-0.91, 0.12, 0.08],
      [0.91, 0.12, 0.08],
      [0.9, 0.84, 0.08],
      [-0.9, 0.84, 0.08],
    ],
  });
  c.shell().house();
  nose(c);
  cab(c);
  chassis(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  // The grille: a tall bright frame full of upright bars.
  s.add(rbox(0.34, 2.5, 3.5, 0.16), CHROME, [6.1, 2.98, 0]);
  s.add(chip(0.1, 2.16, 3.06), BLACK, [6.26, 2.98, 0]);
  for (let i = 0; i < 9; i += 1)
    s.add(chip(0.1, 2.14, 0.13), CHROME, [6.31, 2.98, -1.32 + i * 0.33]);
  // A bumper to push the weather aside with.
  s.add(rbox(0.5, 1.05, 6.5, 0.18), CHROME, [6.62, 1.05, 0]);
  s.add(chip(0.06, 0.34, 2.0), BLACK, [6.86, 1.05, 0]);
  numberPlate(s, [6.9, 1.05, 0], 1, 0, 1.2);
  c.both((z) => {
    c.tail.add(chip(0.06, 0.16, 0.42), LIGHT.amber, [6.87, 1.3, z * 2.65]);
    c.head.add(chip(0.06, 0.24, 0.42), 0xfff3c4, [6.87, 0.92, z * 2.0]);
    // Lamps in pairs, on brackets beside the grille.
    s.add(rbox(0.6, 0.62, 1.16, 0.14), CHROME, [5.98, 3.2, z * 2.42]);
    s.bar([5.9, 3.0, z * 1.6], [5.9, 3.0, z * 2.1], 0.12, STEEL, 6);
    for (const k of [2.17, 2.68])
      c.head.add(rbox(0.1, 0.4, 0.42, 0.04), 0xffffff, [6.28, 3.22, z * k]);
    // Front wings, with a step down behind them.
    s.add(
      cut(
        [...archOf(F, 1.3, 1.86, -4, 158), ...archOf(F, 1.3, 1.62, 158, -4)],
        1.35,
        0.09
      ),
      MAIN,
      [0, 0, z * 2.5]
    );
    s.add(chip(4.0, 0.9, 0.7), COAL, [4.2, 2.2, z * 1.35]);
    // The air cleaners.
    s.add(
      lathe(
        [
          [0, 1.02],
          [0.3, 0.98],
          [0.46, 0.8],
          [0.48, 0.66],
          [0.43, 0.6],
          [0.43, -0.6],
          [0.48, -0.66],
          [0.4, -0.85],
          [0, -0.9],
        ],
        12,
        0.5
      ),
      CHROME,
      [2.12, 3.62, z * 2.56]
    );
    // The side of the bonnet: vents, a line of second paint.
    c.panel(z > 0 ? "right" : "left", oblong(4.25, 3.62, 3.3, 0.14, 0), TRIM, {
      lift: 0.035,
      da: 1.2,
    });
    for (let i = 0; i < 5; i += 1)
      c.panel(
        z > 0 ? "right" : "left",
        oblong(3.3 + i * 0.3, 2.95, 0.12, 0.7, 0),
        BLACK,
        { lift: 0.04 }
      );
  });
  c.line("top", [
    [5.9, 0],
    [2.1, 0],
  ]);
  s.add(chip(0.7, 0.2, 0.1), CHROME, [5.75, 4.4, 0], 1, [0, 0, -0.08]);
}

function cab(c: Coach): void {
  const { s } = c;
  c.shut("side", [
    [1.08, 1.8, 0.12],
    [1.08, 4.32],
    [-0.9, 4.33],
    [-0.9, 1.8, 0.12],
  ]);
  c.panel("side", oblong(-0.6, 3.92, 0.46, 0.14, 0), CHROME, { lift: 0.09 });
  // Second paint in two bands, all the way back.
  for (const [y, h] of [
    [3.4, 0.4],
    [3.02, 0.12],
  ])
    c.panel("side", oblong(-0.62, y, 3.5, h, 0), TRIM, { lift: 0.03, da: 1.4 });
  c.line(
    "side",
    [
      [-1.12, 1.7],
      [-1.12, 4.34],
    ],
    { wide: 0.09, lift: 0.045 }
  );
  // A peak over the windscreen, the lamps along the roof, and two horns.
  s.add(chip(1.3, 0.1, 4.75), MAIN, [0.98, 6.12, 0], 1, [0, 0, -0.3]);
  s.add(chip(0.09, 1.3, 0.1), BLACK, [1.42, 5.25, 0], 1, [0, 0, 0.2]);
  for (let i = -2; i <= 2; i += 1) {
    s.add(chip(0.34, 0.12, 0.3), CHROME, [0.5, 6.44, i * 0.92]);
    c.tail.add(chip(0.24, 0.14, 0.22), LIGHT.amber, [0.56, 6.55, i * 0.92]);
  }
  c.both((z) => {
    s.within([-0.25, 6.86, z * 1.35], [0, 0, 0], () => {
      s.add(
        lathe(
          [
            [0.07, -1.5],
            [0.09, -0.4],
            [0.16, -0.1],
            [0.3, 0.05],
            [0.24, 0.02],
            [0.05, -0.3],
          ],
          10,
          0.7
        ),
        CHROME,
        [0, 0, 0],
        1,
        [0, 0, -Math.PI / 2]
      );
      s.bar([-0.35, 0, 0], [-0.35, -0.4, 0], 0.05, CHROME, 5);
      s.bar([-1.25, 0, 0], [-1.25, -0.4, 0], 0.05, CHROME, 5);
    });
    // Mirrors as tall as a child, on two arms.
    for (const y of [4.75, 5.75])
      s.bar([1.05, y, z * 2.6], [1.25, y, z * 3.25], 0.045, CHROME, 5);
    s.add(rbox(0.2, 1.35, 0.5, 0.08), CHROME, [1.25, 5.25, z * 3.35]);
    s.add(chip(0.03, 1.12, 0.38), 0x9fb4c0, [1.14, 5.25, z * 3.35]);
    // The tanks: steps on top of them, straps round them.
    s.add(drum(0.74, 0.74, 2.9, 16), CHROME, [-0.45, 1.12, z * 2.42], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    for (const x of [-1.4, 0.5])
      s.add(drum(0.765, 0.765, 0.12, 16), BLACK, [x, 1.12, z * 2.42], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
    s.add(chip(1.5, 0.08, 0.62), STEEL, [0.2, 1.88, z * 2.75]);
    s.add(chip(0.9, 1.1, 0.8), COAL, [1.62, 1.32, z * 2.4]);
    s.add(chip(0.8, 0.07, 0.9), STEEL, [1.62, 1.9, z * 2.45]);
    // The chimneys.
    s.bar([-2.78, 2.7, z * 2.35], [-2.78, 7.0, z * 2.35], 0.2, CHROME, 10);
    s.bar([-2.78, 3.4, z * 2.35], [-2.78, 5.6, z * 2.35], 0.3, CHROME, 12);
    s.within([-2.78, 7.0, z * 2.35], [0, 0, 0.45], () => {
      s.add(drum(0.2, 0.2, 1.1, 10), CHROME, [0, 0.42, 0]);
      s.add(drum(0.16, 0.16, 0.04, 10), 0x0b0c0d, [0, 0.97, 0]);
    });
  });
}

function chassis(c: Coach): void {
  const { s } = c;
  // Two long rails, a deck of steel plate, and the turntable.
  c.both((z) => {
    s.add(chip(13.2, 0.55, 0.32), COAL, [-0.6, 1.42, z * 1.0]);
    for (const x of [R1, R2])
      s.add(
        cut(
          [...archOf(x, 1.3, 1.6, 18, 162), ...archOf(x, 1.3, 1.48, 162, 18)],
          1.6,
          0,
          [],
          1
        ),
        TRIM,
        [0, 0, z * 2.32]
      );
    s.add(chip(0.07, 1.2, 1.5), BLACK, [-7.62, 1.15, z * 2.32]);
    s.add(chip(0.1, 0.1, 1.5), CHROME, [-7.66, 1.75, z * 2.32]);
    c.tail.add(chip(0.1, 0.26, 0.7), LIGHT.tail, [-7.36, 1.5, z * 0.62]);
    c.brake.add(chip(0.12, 0.28, 0.72), LIGHT.brake, [-7.37, 1.5, z * 0.62]);
  });
  s.add(chip(1.6, 0.1, 3.6), STEEL, [-3.2, 1.8, 0]);
  s.add(chip(0.4, 0.5, 2.3), BLACK, [-7.1, 1.45, 0]);
  s.add(drum(1.15, 1.15, 0.2, 18), 0x33393e, [-5.0, 1.95, 0]);
  s.add(chip(1.3, 0.24, 0.42), 0x33393e, [-6.0, 1.9, 0], 1, [0, 0, 0.12]);
  s.add(drum(0.2, 0.2, 0.24, 10), 0x15181b, [-5.0, 1.96, 0]);
  for (const x of [F, R1, R2])
    s.bar([x, 1.3, -2.2], [x, 1.3, 2.2], 0.2, BLACK, 7);
  // Curly pipes for the trailer she hasn't got.
  for (const [z, paint] of [
    [-0.4, 0xc23018],
    [0.4, 0x2456a8],
  ])
    s.bar([-2.55, 3.9, z], [-3.5, 1.9, z * 1.6], 0.06, paint, 5);
  s.add(chip(0.1, 1.4, 2.2), STEEL, [-2.5, 3.2, 0]);
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -2.3, 1.2, 2.5, 1.9, 4.4);
  dash(s, 0.92, 4.02, 2.4, SEAT, 0.8);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(s, [SEAT[0] - 0.3, 2.55, z], 0x7a2f24, 1.02, 0x2b2320);
  // The bedroom's curtain.
  s.add(chip(0.08, 2.0, 4.4), 0x7a2f24, [-1.5, 5.2, 0]);
}

export const BIGRIG: CarSpec = {
  id: "bigrig",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.48, r: 1.3, w: 0.86, isFront: true },
    { x: F, z: -2.48, r: 1.3, w: 0.86, isFront: true },
    ...[R1, R2].flatMap((x) =>
      [2.3, -2.3].map((z) => ({ x, z, r: 1.3, w: 1.4, isFront: false }))
    ),
  ],
  seat: { at: SEAT, size: 0.8 },
  roof: [-1.0, 6.68, 0],
  back: [-3.4, 1.9, 0],
  nose: [6.95, 1.3, 0],
  lamps: [],
  pipes: [
    [-3.3, 7.9, 2.35],
    [-3.3, 7.9, -2.35],
  ],
};
