import { drum, hoop, Sculpt, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  CarSculpt,
  CHROME,
  chip,
  cut,
  MAIN,
  rbox,
  STEEL,
  TRIM,
  type Corner,
} from "../road/kit";
import { BLACK, COAL, LIGHT, shrunk } from "./coach";
import { numberPlate, tip, tube } from "./fittings";
import { fill, type Face } from "./skin";

/** Four fat tyres, a saddle, and not much else: every pipe, spring and bolt
 *  is out in the open. */

const [F, R] = [2.75, -2.6];
const SEAT: At = [-0.75, 3.12, 0];

/** A mudguard: a sheet bent round a wheel, `from` to `to` in turns of a
 *  circle, its corners round. */
function guard(
  s: CarSculpt,
  x: number,
  y: number,
  r: number,
  corners: readonly Corner[],
  side: 1 | -1
): void {
  const face: Face = {
    out: [0, 1, 0],
    on: (a, z) => {
      const out = Math.max(0, z - 1.4);
      return [
        x - Math.cos(a) * r * (1 + 0.04 * out),
        y + Math.sin(a) * r * 0.92 - out * out * 0.1,
        side * z,
      ];
    },
  };
  const step = { da: 0.24, db: 0.4 };
  s.add(fill(face, corners, { ...step, deep: 0.16 }), MAIN);
  s.add(
    fill(face, shrunk(corners, 0.04, 0.08), {
      ...step,
      lift: -0.14,
      isBack: true,
    }),
    BLACK
  );
}

function build(): CarModel {
  const s = new CarSculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const brake = new Sculpt();
  frame(s);
  engine(s);
  legs(s);

  // Her middle: a tank between the knees, a long saddle, a nose with lamps.
  s.add(
    cut(
      [
        [1.95, 2.35, 0.2],
        [2.1, 3.1, 0.3],
        [1.3, 3.72, 0.35],
        [0.35, 3.66, 0.35],
        [-0.15, 3.0, 0.2],
        [-0.1, 2.45, 0.2],
      ],
      1.35,
      0.26
    ),
    MAIN
  );
  s.add(drum(0.2, 0.22, 0.16, 12), BLACK, [0.72, 3.8, 0]);
  s.add(
    cut(
      [
        [0.1, 3.0, 0.15],
        [0.25, 3.35, 0.2],
        [-0.7, 3.2, 0.5],
        [-2.2, 3.42, 0.3],
        [-3.3, 3.5, 0.25],
        [-3.25, 3.1, 0.15],
        [-1, 2.8, 0.3],
      ],
      1.5,
      0.22
    ),
    0x202327
  );
  s.add(
    cut(
      [
        [1.5, 2.95, 0.2],
        [2.3, 3.62, 0.25],
        [3.4, 3.3, 0.3],
        [3.85, 2.75, 0.2],
        [3.5, 2.3, 0.2],
        [2.1, 2.35, 0.2],
      ],
      1.7,
      0.28
    ),
    MAIN
  );
  s.add(chip(0.1, 0.36, 0.9), BLACK, [3.86, 2.6, 0], 1, [0, 0, 0.5]);
  s.add(chip(1.0, 0.06, 0.55), TRIM, [2.85, 3.52, 0], 1, [0, 0, -0.28]);
  s.both((z) => {
    // Side covers in the second paint.
    s.add(
      cut(
        [
          [-0.1, 2.3, 0.15],
          [0.05, 2.95, 0.15],
          [-1.6, 3.05, 0.3],
          [-2.4, 2.95, 0.2],
          [-1.7, 2.4, 0.3],
        ],
        0.12,
        0.04
      ),
      TRIM,
      [0, 0, z * 0.72]
    );
    // Lamps with a brow over each.
    s.add(rbox(0.5, 0.44, 0.62, 0.14), BLACK, [3.5, 3.0, z * 0.98]);
    head.add(rbox(0.1, 0.28, 0.44, 0.05), 0xffffff, [3.76, 3.0, z * 0.98]);
    guard(
      s,
      F,
      1.42,
      1.82,
      [
        [0.42, 0.72, 0.1],
        [0.55, 2.7, 0.4],
        [2.3, 3.0, 0.5],
        [2.62, 0.72, 0.1],
      ],
      z
    );
    guard(
      s,
      R,
      1.46,
      1.88,
      [
        [0.5, 0.66, 0.1],
        [0.72, 2.95, 0.5],
        [2.35, 3.0, 0.5],
        [2.6, 0.66, 0.1],
      ],
      z
    );
    tail.add(rbox(0.1, 0.22, 0.5, 0.05), LIGHT.tail, [-4.02, 2.98, z * 0.62]);
    brake.add(chip(0.12, 0.24, 0.52), LIGHT.brake, [-4.04, 2.98, z * 0.62]);
  });
  s.add(rbox(0.5, 0.36, 1.9, 0.12), BLACK, [-3.8, 2.98, 0]);
  numberPlate(s, [-4.1, 2.45, 0], -1, 0.15, 0.9);
  bars(s);
  racks(s);
  return {
    body: s.car(),
    glow: tail.bare(),
    lamps: head.bare(),
    brakes: brake.bare(),
  };
}

function frame(s: CarSculpt): void {
  s.both((z) => {
    s.add(
      tube(
        [
          [3.4, 2.2, z * 0.5],
          [2.4, 1.35, z * 0.62],
          [-1.4, 1.35, z * 0.62],
          [-2.6, 2.1, z * 0.6],
          [-3.6, 2.85, z * 0.55],
        ],
        0.11,
        12,
        6
      ),
      TRIM
    );
    s.bar([1.7, 1.4, z * 0.62], [1.5, 2.9, z * 0.5], 0.09, TRIM, 6);
    // A bar and a net to stand on.
    s.add(
      tube(
        [
          [1.35, 1.35, z * 0.7],
          [1.2, 1.35, z * 2.4],
          [0.7, 1.35, z * 2.75],
          [-0.6, 1.35, z * 2.75],
          [-0.95, 1.35, z * 2.4],
          [-1.05, 1.35, z * 0.7],
        ],
        0.1,
        14,
        6
      ),
      BLACK
    );
    for (let i = 0; i < 4; i += 1)
      s.add(chip(0.1, 0.05, 1.9), STEEL, [0.8 - i * 0.42, 1.38, z * 1.7]);
    s.add(chip(0.5, 0.14, 1.0), STEEL, [0.4, 1.5, z * 1.9]);
  });
  // The front bumper, and a plate under it all.
  s.add(
    tube(
      [
        [3.3, 1.5, -0.8],
        [4.25, 1.75, -0.95],
        [4.45, 2.35, -0.8],
        [4.45, 2.4, 0.8],
        [4.25, 1.75, 0.95],
        [3.3, 1.5, 0.8],
      ],
      0.1,
      16,
      6
    ),
    BLACK
  );
  s.bar([4.28, 1.8, -0.95], [4.28, 1.8, 0.95], 0.08, BLACK, 6);
  s.add(chip(4.6, 0.08, 1.25), STEEL, [0.4, 1.2, 0]);
  s.add(chip(1.1, 0.08, 1.25), STEEL, [3.2, 1.62, 0], 1, [0, 0, 0.65]);
}

function engine(s: CarSculpt): void {
  s.add(rbox(1.7, 0.95, 1.05, 0.2), 0x4a5258, [0.45, 1.75, 0]);
  s.add(drum(0.46, 0.46, 1.4, 14), 0x5b646b, [0.05, 1.72, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.add(drum(0.3, 0.3, 1.52, 12), CHROME, [0.05, 1.72, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  for (let i = 0; i < 4; i += 1)
    s.add(
      chip(0.86, 0.07, 0.96),
      STEEL,
      [0.85, 2.28 + i * 0.14, 0],
      1,
      [0, 0, -0.15]
    );
  // Its pipe, all the way to the back.
  s.add(
    tube(
      [
        [1.25, 2.3, 0.35],
        [1.55, 1.95, 0.7],
        [0.6, 1.95, 0.95],
        [-1.2, 2.1, 0.9],
        [-2.2, 2.45, 0.95],
      ],
      0.13,
      14,
      7
    ),
    CHROME
  );
  s.add(drum(0.3, 0.3, 1.5, 12), 0x9aa4ab, [-2.95, 2.55, 0.98], 1, [
    0,
    0,
    Math.PI / 2 - 0.1,
  ]);
  tip(s, [-3.75, 2.63, 0.98], 0.18, CHROME, 0.3);
}

/** Arms, springs and axles. */
function legs(s: CarSculpt): void {
  s.both((z) => {
    for (const x of [F + 0.5, F - 0.5]) {
      s.bar([x, 1.5, z * 0.55], [F, 1.2, z * 2.0], 0.08, TRIM, 6);
      s.bar([x, 2.0, z * 0.55], [F, 1.65, z * 1.95], 0.07, TRIM, 6);
    }
    s.add(chip(0.3, 0.75, 0.24), COAL, [F, 1.42, z * 2.0]);
    spring(s, [F + 0.1, 1.45, z * 1.55], [F - 0.1, 2.85, z * 0.75]);
    spring(s, [R + 0.55, 1.45, z * 0.95], [R + 1.1, 2.8, z * 0.6]);
  });
  s.bar([F, 1.38, -2.1], [F, 1.38, 2.1], 0.09, STEEL, 6);
  s.bar([R, 1.42, -2.1], [R, 1.42, 2.1], 0.17, STEEL, 8);
  s.add(rbox(0.8, 0.72, 0.8, 0.2), COAL, [R, 1.42, 0]);
  s.bar([R, 1.42, 0], [-0.6, 1.6, 0], 0.2, COAL, 7);
}

function spring(s: CarSculpt, from: At, to: At): void {
  s.bar(from, to, 0.09, CHROME, 7);
  const n = 6;
  const way = [0, 1, 2].map((i) => to[i] - from[i]);
  const long = Math.hypot(...way);
  const tilt: At = [
    Math.atan2(way[2], way[1]) + Math.PI / 2,
    0,
    -Math.asin(way[0] / long),
  ];
  for (let i = 1; i <= n; i += 1) {
    const k = 0.15 + (i / n) * 0.7;
    s.add(
      hoop(0.2, 0.045, 10, 4),
      0xe0341f,
      [from[0] + way[0] * k, from[1] + way[1] * k, from[2] + way[2] * k],
      1,
      tilt
    );
  }
}

/** Handlebars, grips, levers, and a little screen. */
function bars(s: CarSculpt): void {
  const [x, y] = [SEAT[0] + 1.55, SEAT[1] + 1.3];
  s.bar([1.35, 3.2, 0], [x + 0.1, y - 0.15, 0], 0.13, BLACK, 7);
  s.add(
    tube(
      [
        [x - 0.28, y + 0.02, -1.55],
        [x - 0.05, y + 0.06, -0.9],
        [x + 0.1, y - 0.12, -0.3],
        [x + 0.1, y - 0.12, 0.3],
        [x - 0.05, y + 0.06, 0.9],
        [x - 0.28, y + 0.02, 1.55],
      ],
      0.07,
      16,
      6
    ),
    CHROME
  );
  s.add(rbox(0.3, 0.26, 0.75, 0.1), TRIM, [x + 0.08, y - 0.02, 0]);
  s.add(rbox(0.34, 0.3, 0.42, 0.1), BLACK, [x + 0.3, y + 0.12, 0]);
  s.both((z) => {
    s.bar(
      [x - 0.32, y + 0.02, z * 1.68],
      [x - 0.12, y + 0.05, z * 1.1],
      0.11,
      BLACK,
      8
    );
    s.bar(
      [x - 0.02, y + 0.02, z * 1.0],
      [x + 0.02, y - 0.02, z * 1.6],
      0.035,
      CHROME,
      5
    );
    s.bar(
      [x, y + 0.02, z * 0.75],
      [x + 0.05, y + 0.55, z * 1.15],
      0.035,
      BLACK,
      5
    );
    s.add(rbox(0.1, 0.3, 0.42, 0.05), BLACK, [x + 0.05, y + 0.68, z * 1.2]);
    s.add(chip(0.02, 0.22, 0.34), 0x9fb4c0, [x - 0.01, y + 0.68, z * 1.2]);
  });
}

/** Pipes front and back to tie things to. */
function racks(s: CarSculpt): void {
  for (const [x, y, long, half] of [
    [3.05, 3.86, 1.4, 1.35],
    [-3.15, 3.78, 1.5, 1.5],
  ]) {
    const [a, b] = [x - long / 2, x + long / 2];
    s.both((z) => {
      s.bar([a, y, z * half], [b, y, z * half], 0.07, BLACK, 6);
      s.bar([x, y, z * half * 0.7], [x, y - 0.75, z * 0.6], 0.07, BLACK, 5);
    });
    for (let i = 0; i < 4; i += 1) {
      const at = a + (long * i) / 3;
      s.bar([at, y, -half], [at, y, half], 0.06, BLACK, 6);
    }
  }
}

export const QUAD: CarSpec = {
  id: "quad",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.45, r: 1.36, w: 1.1, isFront: true },
    { x: F, z: -2.45, r: 1.36, w: 1.1, isFront: true },
    { x: R, z: 2.4, r: 1.4, w: 1.4, isFront: false },
    { x: R, z: -2.4, r: 1.4, w: 1.4, isFront: false },
  ],
  seat: { at: SEAT, size: 0.95 },
  roof: [3.05, 3.92, 0],
  back: [-3.3, 3.85, 0],
  nose: [4.5, 2.1, 0],
  lamps: [],
  pipes: [[-4.0, 2.66, 0.98]],
};
