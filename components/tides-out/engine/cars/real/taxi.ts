import { PlaneGeometry } from "three";
import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, CREAM, rbox, TRIM } from "../road/kit";
import { BLACK, Coach, LIGHT, oblong } from "./coach";
import {
  dash,
  lens,
  mirror,
  numberPlate,
  ring,
  tip,
  tub,
  tube,
} from "./fittings";

/** The cab in every old film: tall enough for a hat, round at the corners,
 *  chrome teeth, a band of checks and a sign on the roof with its light on. */

const [F, R] = [3.55, -3.4];
const SEAT: At = [-0.05, 1.98, -1.15];

function build(): CarModel {
  const c = new Coach({
    nose: 5.75,
    tail: -5.75,
    axles: [F, R],
    arch: [1.2, 1.1],
    half: [
      [5.75, 2.72],
      [5.1, 2.94],
      [3, 3.06],
      [-3, 3.08],
      [-5, 2.94],
      [-5.75, 2.7],
    ],
    sill: [
      [5.75, 1.05],
      [4.8, 0.86],
      [-4.6, 0.86],
      [-5.75, 1.08],
    ],
    belt: [
      [5.75, 2.92],
      [4.4, 3.12],
      [1.5, 3.2],
      [-2.5, 3.2],
      [-4.4, 3.12],
      [-5.75, 2.86],
    ],
    deck: [
      [5.75, 3.12],
      [4.6, 3.46],
      [2, 3.66],
      [-3, 3.62],
      [-4.7, 3.44],
      [-5.75, 3.02],
    ],
    side: [
      [0, 0.24],
      [0.14, 0.05],
      [0.5, 0],
      [0.86, 0.05],
      [1, 0.24],
    ],
    crown: 2.6,
    prow: [
      [1, -0.18],
      [1.7, 0.02],
      [2.5, 0.05],
      [3.2, -0.22],
    ],
    stern: [
      [1, -0.2],
      [1.7, 0],
      [2.5, 0.04],
      [3.1, -0.16],
    ],
    bow: [0.36, 0.3],
    flare: [0.07, 0.07, 0.6],
    across: [0.97, 0.86, 0.6, 0.3],
  });
  c.cabin({
    rail: [
      [2.05, 3.42],
      [1.28, 4.72],
      [0.72, 5.1],
      [-1.95, 5.16],
      [-2.75, 4.86],
      [-3.85, 3.42],
    ],
    top: [2, 3],
    base: [
      [2.05, 2.66],
      [0, 2.8],
      [-2, 2.8],
      [-3.85, 2.5],
    ],
    lean: 0.17,
    bend: 0.05,
    crown: 0.2,
    bow: [0.46, 0.34],
    windows: [
      [
        [1.52, 3.5, 0.12],
        [0.78, 4.74, 0.2],
        [-0.38, 4.8, 0.1],
        [-0.38, 3.48, 0.1],
      ],
      [
        [-0.62, 3.48, 0.1],
        [-0.62, 4.8, 0.1],
        [-1.78, 4.78, 0.2],
        [-2.1, 3.48, 0.14],
      ],
      [
        [-2.3, 3.5, 0.08],
        [-2.02, 4.62, 0.12],
        [-2.4, 4.5, 0.2],
        [-2.95, 3.56, 0.1],
      ],
    ],
    front: [
      [-0.92, 0.12, 0.14],
      [0.92, 0.12, 0.14],
      [0.88, 0.92, 0.16],
      [-0.88, 0.92, 0.16],
    ],
    rear: [
      [-0.74, 0.24, 0.16],
      [0.74, 0.24, 0.16],
      [0.68, 0.82, 0.18],
      [-0.68, 0.82, 0.18],
    ],
  });
  c.shell().house();
  nose(c);
  flanks(c);
  tail(c);
  sign(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  // A wide smile of chrome teeth.
  c.panel("front", oblong(0, 2.06, 3.3, 0.98, 0.42), CHROME, {
    lift: 0.07,
    deep: 0.12,
  });
  c.panel("front", oblong(0, 2.06, 3.06, 0.78, 0.34), BLACK, { lift: 0.09 });
  for (let i = -5; i <= 5; i += 1)
    c.panel(
      "front",
      oblong(i * 0.25, 2.06, 0.1, 0.76 - Math.max(0, Math.abs(i) - 3) * 0.1, 0),
      CHROME,
      { lift: 0.15, deep: 0.08 }
    );
  c.both((z) => {
    const x = 5.86;
    s.within([x, 2.34, z * 2.15], [0, 0, -Math.PI / 2], () => {
      s.add(ring(0.42, 0.2, 13), CHROME);
    });
    c.head.add(lens(0.34, 0.16), 0xfff6dc, [x + 0.06, 2.34, z * 2.15]);
    c.tail.add(lens(0.13, 0.08, 10), LIGHT.amber, [5.86, 1.72, z * 2.18]);
    // Bumper horns.
    s.add(chip(0.26, 0.66, 0.24), CHROME, [6.3, 1.32, z * 1.1]);
  });
  s.add(
    tube(
      [
        [4.95, 1.25, -3.08],
        [5.7, 1.25, -2.92],
        [6.08, 1.25, -2],
        [6.24, 1.25, 0],
        [6.08, 1.25, 2],
        [5.7, 1.25, 2.92],
        [4.95, 1.25, 3.08],
      ],
      0.19,
      16,
      6
    ),
    CHROME
  );
  numberPlate(s, [6.45, 1.24, 0], 1, 0, 1.1);
  // The bonnet: a ridge, an ornament, and the gap round it.
  c.line(
    "top",
    [
      [5.55, 0],
      [2.55, 0],
    ],
    { wide: 0.12, paint: 0xc9d3da, lift: 0.03 }
  );
  s.add(chip(0.7, 0.14, 0.16), CHROME, [5.3, 3.36, 0], 1, [0, 0, -0.2]);
  c.line("top", [
    [2.4, -2.1],
    [4.4, -2.1],
    [5.35, -1.75],
    [5.55, 0],
    [5.35, 1.75],
    [4.4, 2.1],
    [2.4, 2.1],
  ]);
}

function flanks(c: Coach): void {
  const { s } = c;
  // The checks: two rows along her waist, nose to tail.
  const [N, w, x0, y0] = [31, 0.3, 4.65, 2.42];
  c.panel(
    "side",
    [
      [x0 + 0.02, y0 - 0.03],
      [x0 + 0.02, y0 + 2 * w + 0.03],
      [x0 - N * w - 0.02, y0 + 2 * w + 0.03],
      [x0 - N * w - 0.02, y0 - 0.03],
    ],
    CREAM,
    { lift: 0.02, deep: 0, da: 0.9, db: 0.35 }
  );
  for (let i = 0; i < N; i += 1)
    c.panel(
      "side",
      oblong(x0 - (i + 0.5) * w, y0 + (i % 2 ? 1.5 : 0.5) * w, w, w, 0),
      TRIM,
      { lift: 0.035, deep: 0 }
    );
  for (const [a, b, slant] of [
    [1.62, -0.5, 0.1],
    [-0.5, -2.12, 0],
  ]) {
    const isRear = b < -2;
    c.line(
      "side",
      [
        [a, 3.18],
        [a + slant, 1.02],
        [isRear ? -1.95 : b, 1.02],
        ...(isRear ? [[-2.12, 1.9] as const] : []),
        [b, 3.18],
      ],
      { lift: 0.05 }
    );
    c.panel("side", oblong(b + 0.34, 2.24, 0.46, 0.11, 0.03), CHROME, {
      lift: 0.1,
    });
  }
  c.line(
    "side",
    [
      [2.25, 1.0],
      [-2.1, 1.0],
    ],
    { wide: 0.12, paint: 0xc9d3da, lift: 0.03 }
  );
  mirror(s, [1.55, 3.6, 2.72], CHROME, 0.85);
}

function tail(c: Coach): void {
  const { s } = c;
  c.both((z) => {
    s.within([-5.68, 2.2, z * 2.28], [0, 0, 0], () => {
      s.add(rbox(0.34, 1.0, 0.46, 0.15), CHROME);
    });
    for (const [y, paint] of [
      [2.42, LIGHT.tail],
      [1.96, LIGHT.amber],
    ])
      c.tail.add(chip(0.12, 0.36, 0.32), paint, [-5.84, y, z * 2.28]);
    c.brake.add(chip(0.14, 0.38, 0.34), LIGHT.brake, [-5.85, 2.42, z * 2.28]);
    s.add(chip(0.26, 0.6, 0.24), CHROME, [-6.24, 1.36, z * 1.2]);
  });
  s.add(
    tube(
      [
        [-4.95, 1.28, -3.08],
        [-5.7, 1.28, -2.9],
        [-6.04, 1.28, -2],
        [-6.18, 1.28, 0],
        [-6.04, 1.28, 2],
        [-5.7, 1.28, 2.9],
        [-4.95, 1.28, 3.08],
      ],
      0.18,
      16,
      6
    ),
    CHROME
  );
  numberPlate(s, [-6.12, 2.2, 0], -1, 0, 1.1);
  s.add(chip(0.2, 0.12, 1.3), CHROME, [-6.1, 2.5, 0]);
  c.line("top", [
    [-4.2, -2.1],
    [-5.3, -1.95],
    [-5.6, -1.2],
    [-5.62, 0],
    [-5.6, 1.2],
    [-5.3, 1.95],
    [-4.2, 2.1],
  ]);
  tip(s, [-6.1, 0.92, 1.7], 0.17);
}

/** TAXI, both ways, and lit from inside. */
function sign(c: Coach): void {
  const { s } = c;
  const [x, y] = [0.1, 5.78];
  s.add(chip(0.8, 0.12, 2.5), CHROME, [x, y - 0.42, 0]);
  s.add(chip(0.68, 0.16, 2.36), TRIM, [x, y - 0.33, 0]);
  s.add(chip(0.68, 0.12, 2.36), TRIM, [x, y + 0.38, 0]);
  c.tail.add(chip(0.6, 0.62, 2.28), 0xffe9a0, [x, y + 0.03, 0]);
  for (const way of [1, -1])
    s.within([x + way * 0.31, y + 0.03, 0], [0, (way * Math.PI) / 2, 0], () => {
      const bar = (a: number, b: number, u: number, v: number) =>
        s.add(
          new PlaneGeometry(Math.hypot(u - a, v - b) + 0.05, 0.1),
          BLACK,
          [(a + u) / 2, (b + v) / 2, 0],
          1,
          [0, 0, Math.atan2(v - b, u - a)]
        );
      const h = 0.2;
      bar(-0.94, h, -0.5, h);
      bar(-0.72, h, -0.72, -h);
      bar(-0.4, -h, -0.2, h);
      bar(-0.2, h, 0, -h);
      bar(-0.31, -0.07, -0.09, -0.07);
      bar(0.14, -h, 0.5, h);
      bar(0.14, h, 0.5, -h);
      bar(0.74, h, 0.74, -h);
    });
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -3.3, 1.85, 2.55, 1.05, 3.2);
  dash(s, 1.62, 3.1, 2.4, SEAT, 0.8);
  // Benches: one in front, a wide one for whoever is paying.
  for (const [x, y] of [
    [SEAT[0] - 0.25, 1.85],
    [-2.35, 1.95],
  ]) {
    s.add(chip(1.3, 0.5, 4.5), 0x7a2f24, [x, y, 0]);
    s.add(
      chip(0.4, 1.75, 4.4),
      0x7a2f24,
      [x - 0.72, y + 0.85, 0],
      1,
      [0, 0, 0.16]
    );
  }
}

export const TAXI: CarSpec = {
  id: "taxi",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.52, r: 1.08, w: 0.86, isFront: true },
    { x: F, z: -2.52, r: 1.08, w: 0.86, isFront: true },
    { x: R, z: 2.52, r: 1.08, w: 0.9, isFront: false },
    { x: R, z: -2.52, r: 1.08, w: 0.9, isFront: false },
  ],
  seat: { at: SEAT, size: 0.82 },
  roof: [-1.4, 5.34, 0],
  back: [-4.9, 3.36, 0],
  nose: [6.4, 1.5, 0],
  lamps: [],
  pipes: [[-6.25, 0.92, 1.7]],
};
