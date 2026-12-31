import { drum, hoop, Sculpt, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  CarSculpt,
  CHROME,
  chip,
  cut,
  loft,
  MAIN,
  plate,
  rbox,
  STEEL,
  TRIM,
  type Rib,
} from "../road/kit";
import { BLACK, COAL, LIGHT } from "./coach";
import { tip, tube } from "./fittings";

/** The seat of your trousers an inch off the track: some pipe, four slicks,
 *  a bucket, and an engine buzzing by your elbow. */

const [F, R] = [2.95, -2.75];
const SEAT: At = [-0.85, 0.98, 0];
const PIPE = 0x3a4147;

function build(): CarModel {
  const s = new CarSculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const brake = new Sculpt();
  frame(s);
  bodywork(s, head);
  bucket(s);
  wheel(s);
  engine(s);
  back(s, tail, brake);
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
          [4.0, 0.78, z * 0.7],
          [2.9, 0.72, z * 0.95],
          [1.6, 0.68, z * 1.35],
          [-1.4, 0.68, z * 1.4],
          [-3.6, 0.8, z * 1.2],
        ],
        0.1,
        14,
        6
      ),
      PIPE
    );
    // Stub axles, with a kingpin each, and the rods that steer them.
    s.bar([F, 0.98, z * 0.95], [F, 0.98, z * 2.3], 0.1, STEEL, 7);
    s.bar([F, 0.7, z * 1.85], [F, 1.3, z * 1.85], 0.1, CHROME, 7);
    s.bar([F - 0.45, 0.98, z * 1.8], [1.55, 0.92, z * 0.1], 0.05, CHROME, 5);
    s.bar([F, 0.98, z * 1.85], [F - 0.45, 0.98, z * 1.8], 0.07, STEEL, 5);
    // Pedals.
    s.bar([3.1, 0.75, z * 0.5], [2.95, 1.4, z * 0.5], 0.05, CHROME, 5);
    s.add(chip(0.08, 0.36, 0.4), z > 0 ? 0x2f9e5b : 0xc23018, [
      2.93,
      1.42,
      z * 0.5,
    ]);
    s.add(rbox(0.36, 0.5, 0.24, 0.08), COAL, [R, 1.0, z * 1.35]);
  });
  // The floor, and the axle right across the back with its brake on it.
  s.add(chip(3.9, 0.07, 2.3), 0x9aa4ab, [1.35, 0.6, 0]);
  s.bar([R, 1.05, -2.2], [R, 1.05, 2.2], 0.12, CHROME, 9);
  s.add(drum(0.62, 0.62, 0.08, 18), STEEL, [R, 1.05, -0.75], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.add(rbox(0.42, 0.36, 0.3, 0.1), 0xc23018, [R + 0.52, 1.25, -0.75]);
}

function bodywork(s: CarSculpt, head: Sculpt): void {
  const rib = (
    x: number,
    y0: number,
    y1: number,
    w: number,
    q = 0.45
  ): Rib => ({ x, y0, y1, w, q, top: 0.82 });
  // The nose: wide, low, its corners swept back round the tyres.
  s.add(
    cut(
      [
        [4.25, -2.75, 0.3],
        [4.62, -2.62, 0.3],
        [5.05, -1.3, 0.9],
        [5.05, 1.3, 0.9],
        [4.62, 2.62, 0.3],
        [4.25, 2.75, 0.3],
        [4.18, 1.4, 0.4],
        [4.18, -1.4, 0.4],
      ],
      0.52,
      0.18
    ),
    MAIN,
    [0, 0.82, 0],
    1,
    [Math.PI / 2, 0, 0]
  );
  s.add(
    cut(
      [
        [4.42, -2.3, 0.2],
        [4.7, -2.2, 0.2],
        [5.03, -1.1, 0.6],
        [5.03, 1.1, 0.6],
        [4.7, 2.2, 0.2],
        [4.42, 2.3, 0.2],
      ],
      0.1,
      0
    ),
    TRIM,
    [0.1, 0.56, 0],
    1,
    [Math.PI / 2, 0, 0]
  );
  s.both((z) => {
    s.add(chip(0.06, 0.2, 0.62), BLACK, [5.05, 0.86, z * 0.66], 1, [
      0,
      z * -0.05,
      0,
    ]);
    head.add(chip(0.06, 0.16, 0.42), 0xfff6dc, [4.96, 0.86, z * 1.52], 1, [
      0,
      z * -0.27,
      0,
    ]);
  });
  // The shield between knees and wind, with a number's place on it.
  s.add(
    loft(
      [
        rib(4.5, 1.0, 1.16, 0.5),
        rib(3.7, 0.98, 1.62, 0.62),
        rib(2.6, 1.3, 2.3, 0.72),
        rib(1.95, 1.75, 2.72, 0.72),
        rib(1.8, 1.95, 2.72, 0.66),
      ],
      20,
      0.8
    ),
    MAIN
  );
  s.within([3.02, 2.02, 0], [0, 0, -0.62], () => {
    s.add(chip(1.15, 0.06, 0.74), TRIM, [0, 0.07, 0]);
  });
  // The pods, full of nothing but there if anybody bumps you.
  s.both((z) => {
    s.within([0.1, 1.0, z * 2.42], [0, 0, 0], () => {
      s.add(
        cut(
          [
            [-1.72, -0.42, 0.2],
            [1.6, -0.42, 0.25],
            [1.82, 0.0, 0.3],
            [1.2, 0.42, 0.4],
            [-1.3, 0.6, 0.3],
            [-1.75, 0.35, 0.25],
          ],
          1.05,
          0.24
        ),
        MAIN
      );
      s.add(
        cut(
          [
            [-1.55, -0.14, 0.1],
            [1.5, -0.14, 0.2],
            [1.25, 0.1, 0.1],
            [-1.55, 0.24, 0.1],
          ],
          0.05,
          0
        ),
        TRIM,
        [0, 0, z * 0.53]
      );
      s.add(chip(0.05, 0.4, 0.6), BLACK, [1.66, 0.02, 0], 1, [0, 0, 0.5]);
    });
    s.bar([1.1, 0.75, z * 1.3], [1.1, 0.8, z * 2.1], 0.07, PIPE, 5);
    s.bar([-1.0, 0.75, z * 1.3], [-1.0, 0.8, z * 2.1], 0.07, PIPE, 5);
  });
}

function bucket(s: CarSculpt): void {
  s.add(chip(2.0, 0.18, 1.5), COAL, [-0.95, 0.9, 0], 1, [0, 0, 0.06]);
  s.within([-2.08, 0.95, 0], [0, 0, 0.26], () => {
    s.add(rbox(0.24, 2.0, 1.75, 0.12), COAL, [0, 0.9, 0]);
    s.add(chip(0.05, 1.5, 0.7), TRIM, [0.13, 0.95, 0]);
  });
  s.both((z) =>
    s.add(
      cut(
        [
          [0.05, 0.85, 0.2],
          [0.0, 1.2, 0.3],
          [-1.2, 1.5, 0.5],
          [-2.1, 2.35, 0.3],
          [-2.4, 2.3, 0.1],
          [-2.05, 0.85, 0.2],
        ],
        0.17,
        0.06
      ),
      COAL,
      [0, 0, z * 0.95]
    )
  );
  // The tank, between the knees.
  s.add(rbox(0.8, 0.62, 0.7, 0.18), 0xf0efe8, [0.72, 1.0, 0]);
  s.add(drum(0.14, 0.14, 0.12, 9), 0xc23018, [0.72, 1.36, 0]);
}

function wheel(s: CarSculpt): void {
  const at: At = [SEAT[0] + 1.75, SEAT[1] + 1.55, 0];
  s.bar([1.75, 0.95, 0], [at[0], at[1], 0], 0.09, CHROME, 7);
  s.within(at, [0, 0, 0.95], () => {
    // Flat at the top and the bottom, as racers' are.
    s.add(
      hoop(0.66, 0.095, 18, 6),
      BLACK,
      [0, 0, 0],
      [1, 0.84, 1],
      [0, Math.PI / 2, 0]
    );
    s.add(drum(0.19, 0.19, 0.12, 10), TRIM, [0, 0, 0], 1, [0, 0, Math.PI / 2]);
    for (const a of [0, Math.PI, -Math.PI / 2])
      s.bar(
        [0, 0, 0],
        [0, Math.sin(a) * 0.52, Math.cos(a) * 0.62],
        0.06,
        STEEL,
        5
      );
    // A little clock to say how long that lap was.
    s.add(rbox(0.12, 0.26, 0.42, 0.05), COAL, [0.02, 0.34, 0]);
    s.add(chip(0.02, 0.17, 0.32), 0x9fd0b8, [-0.05, 0.34, 0]);
  });
}

/** On her right, where everybody can admire it. */
function engine(s: CarSculpt): void {
  const [x, z] = [-1.65, 1.62];
  s.add(rbox(1.15, 0.72, 0.8, 0.16), 0x5b646b, [x, 1.2, z]);
  s.add(drum(0.36, 0.36, 0.14, 14), CHROME, [x - 0.1, 1.2, z + 0.46], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  // The barrel, all fins, leaning forward.
  s.within([x + 0.12, 1.5, z], [0, 0, -0.22], () => {
    for (let i = 0; i < 6; i += 1)
      s.add(chip(0.92, 0.07, 0.82), i > 3 ? TRIM : 0xaab4ba, [
        0,
        0.1 + i * 0.15,
        0,
      ]);
    s.add(drum(0.3, 0.3, 0.95, 10), 0x4a5258, [0, 0.45, 0]);
    s.bar([0, 0.9, 0], [0, 1.2, 0], 0.06, 0xf0efe8, 6);
    s.add(drum(0.09, 0.09, 0.16, 7), BLACK, [0, 1.24, 0]);
  });
  s.add(
    tube(
      [
        [x, 2.62, z],
        [x - 0.4, 2.55, z - 0.1],
        [x - 0.55, 1.9, z],
        [x - 0.4, 1.5, z],
      ],
      0.04,
      8,
      5
    ),
    BLACK
  );
  // It breathes in at the front and out at the back.
  s.add(rbox(0.72, 0.52, 0.56, 0.16), BLACK, [x + 1.05, 1.62, z]);
  s.add(
    tube(
      [
        [x - 0.35, 1.75, z],
        [x - 0.8, 1.85, z],
        [x - 1.2, 1.72, z - 0.2],
        [x - 1.55, 1.7, z - 0.65],
      ],
      0.13,
      10,
      7
    ),
    CHROME
  );
  s.within([x - 1.75, 1.7, 0.45], [0, Math.PI / 2, 0], () => {
    s.add(drum(0.29, 0.29, 1.5, 14), 0xaab4ba, [0, 0, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    for (const k of [-0.76, 0.76])
      s.add(drum(0.31, 0.31, 0.07, 14), CHROME, [k, 0, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
  });
  tip(s, [x - 2.12, 1.7, 0.0], 0.13, CHROME, 0.35);
  // The chain, round two cogs.
  for (const [cx, r] of [
    [x, 0.2],
    [R, 0.46],
  ])
    s.add(drum(r, r, 0.07, 14), 0xc79a3a, [cx, 1.08, 1.02], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  s.bar([x, 1.3, 1.02], [R, 1.52, 1.02], 0.045, COAL, 4);
  s.bar([x, 0.88, 1.02], [R, 0.62, 1.02], 0.045, COAL, 4);
}

function back(s: CarSculpt, tail: Sculpt, brake: Sculpt): void {
  s.add(
    tube(
      [
        [-3.35, 0.85, -1.2],
        [-4.1, 0.95, -1.5],
        [-4.2, 0.95, -2.75],
        [-4.2, 1.45, -2.75],
        [-4.25, 1.45, 0],
        [-4.2, 1.45, 2.75],
        [-4.2, 0.95, 2.75],
        [-4.1, 0.95, 1.5],
        [-3.35, 0.85, 1.2],
      ],
      0.1,
      30,
      6
    ),
    PIPE
  );
  s.add(rbox(0.2, 0.52, 3.6, 0.09), MAIN, [-4.3, 1.2, 0]);
  s.within([-4.42, 1.2, 0], [0, -Math.PI / 2, 0], () => {
    s.add(plate(1.05, 0.44, 0.1, 0.04), TRIM);
  });
  s.both((z) => {
    s.add(chip(0.1, 0.26, 0.62), BLACK, [-4.4, 1.2, z * 1.4]);
    tail.add(chip(0.08, 0.17, 0.5), LIGHT.tail, [-4.44, 1.2, z * 1.4]);
    brake.add(chip(0.1, 0.19, 0.52), LIGHT.brake, [-4.45, 1.2, z * 1.4]);
  });
}

export const KART: CarSpec = {
  id: "kart",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.62, r: 0.98, w: 0.95, isFront: true },
    { x: F, z: -2.62, r: 0.98, w: 0.95, isFront: true },
    { x: R, z: 2.72, r: 1.06, w: 1.4, isFront: false },
    { x: R, z: -2.72, r: 1.06, w: 1.4, isFront: false },
  ],
  seat: { at: SEAT, size: 0.98 },
  roof: [3.2, 2.0, 0],
  back: [-3.75, 1.75, 0],
  nose: [5.05, 0.95, 0],
  lamps: [],
  pipes: [[-4.0, 1.7, 0.0]],
};
