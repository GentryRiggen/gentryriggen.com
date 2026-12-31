import { drum, hoop, limb, type At } from "../../models/kit";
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
  guard,
  helm,
  MAIN,
  plate,
  rbox,
  STEEL,
  tailLamp,
  TRIM,
  type Corner,
} from "./kit";

/** A London double-decker, squashed short: half a cab, an open platform at
 *  the back with the stairs going up from it, and the driver on top. */

const FRONT = 3.75;
const REAR = -2.6;
const W = 2.95;
const ROOF = 8.45;
const SEAT: At = [2.75, ROOF + 0.3, 1.25];
/** Where the lower deck stops and the platform starts. */
const BACK = -4.15;
const HOLE = 0x101316;

function build(): CarModel {
  const s = new CarSculpt();
  below(s);
  platform(s);
  above(s);
  top(s);
  return { body: s.car() };
}

/** A window: its frame and its pane, facing +z or -z. */
function pane(s: CarSculpt, x: number, y: number, w: number, h: number) {
  s.both((z) => {
    s.add(plate(w, h, 0.24, 0.1), CREAM, [x, y, z * W]);
    s.add(plate(w - 0.2, h - 0.2, 0.16, 0.1), GLASS, [x, y, z * (W + 0.04)]);
  });
}
/** The same, facing along x. */
function pane2(
  s: CarSculpt,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number
) {
  const turn: At = [0, Math.PI / 2, 0];
  s.add(plate(w, h, 0.24, 0.1), CREAM, [x, y, z], 1, turn);
  s.add(
    plate(w - 0.2, h - 0.2, 0.16, 0.1),
    GLASS,
    [x + Math.sign(x) * 0.04, y, z],
    1,
    turn
  );
}

/** An 8: two hoops, looking along x. */
function eight(s: CarSculpt, at: At, size: number) {
  s.within(
    at,
    [0, Math.PI / 2, 0],
    () => {
      for (const y of [-0.24, 0.24])
        s.add(hoop(0.23, 0.075, 12, 4), 0xfff1c4, [0, y, 0]);
    },
    size
  );
}

function below(s: CarSculpt): void {
  const wheels = [
    ...archOf(REAR, 1.4, 1.66, 190, -10, 9),
    ...archOf(FRONT, 1.4, 1.66, 190, -10, 9),
  ];
  const cab: Corner[] = [
    [BACK, 1.05],
    ...wheels,
    [5.9, 1.05, 0.2],
    [6.1, 2.6, 0.4],
    [5.95, 4.6],
    [BACK, 4.6],
  ];
  // The other half stops short, with the bonnet in front of it.
  const bonnet: Corner[] = [
    [BACK, 1.05],
    ...wheels,
    [5.9, 1.05, 0.1],
    [5.9, 3.2, 0.5],
    [4.35, 3.4, 0.1],
    [4.35, 4.6],
    [BACK, 4.6],
  ];
  s.add(cut(cab, 2.65, 0.22), MAIN, [0, 0, W - 1.325]);
  s.add(cut(bonnet, 3.3, 0.22), MAIN, [0, 0, 1.65 - W]);
  s.both((z) => {
    for (const x of [REAR, FRONT])
      s.add(guard(1.68, 0.6, 2, 178, 0.18, 0.12, 9), TRIM, [
        x,
        1.4,
        z * (W + 0.1),
      ]);
    s.add(chip(2.95, 0.22, 0.1), TRIM, [0.55, 1.75, z * W]);
  });
  for (const x of [-3.25, -1.6, 0.05, 1.7]) pane(s, x, 3.78, 1.45, 1.15);
  // The cab's side window and its door, on the driver's side only.
  s.add(plate(1.5, 1.15, 0.24, 0.1), CREAM, [4.75, 3.78, W]);
  s.add(plate(1.3, 0.95, 0.16, 0.1), GLASS, [4.75, 3.78, W + 0.04]);
  s.within([6.03, 3.62, 1.62], [0, 0, 0.075], () => {
    s.add(plate(2.1, 1.45, 0.25, 0.1), CREAM, [0, 0, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(plate(1.9, 1.25, 0.18, 0.1), GLASS, [0.04, 0, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
  });
  // Over the bonnet, the front window of the lower deck.
  s.add(plate(2.2, 0.95, 0.2, 0.1), CREAM, [4.36, 3.98, -1.45], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(plate(2, 0.75, 0.14, 0.1), GLASS, [4.4, 3.98, -1.45], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  // The radiator, tall and proud, and its cap.
  s.within([5.92, 0, -0.95], [0, Math.PI / 2, 0], () => {
    s.add(plate(1.75, 2.35, 0.35, 0.36, 0.12), CHROME, [0, 2.2, 0]);
    s.add(plate(1.42, 1.95, 0.22, 0.1), HOLE, [0, 2.12, 0.16]);
    for (let i = -3; i <= 3; i += 1)
      s.add(chip(0.09, 1.9, 0.1), CHROME, [i * 0.19, 2.12, 0.21]);
    s.add(drum(0.16, 0.16, 0.22, 9), CHROME, [0, 3.46, 0]);
    s.add(drum(0.26, 0.26, 0.1, 14), 0xd8301c, [0, 3.2, 0.2], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
  for (let i = 0; i < 4; i += 1)
    s.add(
      chip(0.12, 0.7, 0.08),
      DARK,
      [5.5 - i * 0.24, 2.95, -W],
      [1, 0.55, 1]
    );
  bezel(s, [6.12, 2.05, 2.2], 0.42, 0.4);
  bezel(s, [6, 2.05, -2.42], 0.42, 0.4);
  s.add(rbox(0.4, 0.5, 6, 0.16), TRIM, [6.05, 1.05, 0]);
  // Mirrors.
  s.both((z) => {
    s.bar([5.75, 4.5, z * 2.8], [6.15, 4.3, z * 3.35], 0.06, CHROME, 6);
    s.add(rbox(0.18, 0.7, 0.42, 0.08), DARK, [6.15, 3.95, z * 3.4]);
  });
}

function platform(s: CarSculpt): void {
  // The floor, its ribs, and a step.
  s.add(rbox(2.1, 0.3, W * 2 - 0.1, 0.1), TRIM, [-5.05, 1.1, 0]);
  for (let i = -5; i <= 5; i += 1)
    s.add(chip(1.75, 0.06, 0.14), STEEL, [-5.05, 1.27, i * 0.48]);
  // The wall round the back of the stairs.
  s.add(
    cut(
      [
        [BACK + 0.1, 1.05],
        [-6.05, 1.05, 0.2],
        [-6.05, 4.6],
        [BACK + 0.1, 4.6],
      ],
      0.3,
      0.1
    ),
    MAIN,
    [0, 0, W - 0.15]
  );
  s.add(rbox(0.3, 3.5, 2, 0.1), MAIN, [-5.9, 2.85, W - 1]);
  s.add(plate(1.35, 1.2, 0.22, 0.1), CREAM, [-6.04, 3.5, 1.95], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(plate(1.15, 1, 0.15, 0.1), GLASS, [-6.08, 3.5, 1.95], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.add(plate(1.35, 1.2, 0.22, 0.1), CREAM, [-5.1, 3.75, W]);
  s.add(plate(1.15, 1, 0.15, 0.1), GLASS, [-5.1, 3.75, W + 0.04]);
  // The door into the lower deck.
  s.add(plate(1.6, 2.9, 0.2, 0.12), HOLE, [BACK - 0.02, 2.75, -1.75], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  // The stairs, up across the back.
  const n = 8;
  for (let i = 0; i < n; i += 1) {
    const z = -0.85 + i * 0.42;
    const y = 1.5 + i * 0.42;
    s.add(chip(1.25, 0.14, 0.52), TRIM, [-5.05, y, z]);
    s.add(chip(1.15, 0.42, 0.08), 0x7a2f22, [-5.05, y - 0.2, z - 0.18]);
  }
  s.both((side) => {
    const x = -5.05 + side * 0.66;
    s.add(
      cut(
        [
          [-1.05, 1.25],
          [-0.7, 1.25],
          [2.4, 4.35],
          [2.4, 4.6],
          [2.05, 4.6],
          [-1.05, 1.6],
        ],
        0.12,
        0
      ),
      MAIN,
      [x, 0, 0],
      1,
      [0, -Math.PI / 2, 0]
    );
  });
  s.add(
    limb(
      [
        [-5.72, 1.35, -1.05],
        [-5.72, 2.4, -1.05],
        [-5.72, 2.85, -0.7],
        [-5.72, 4.55, 1.0],
      ],
      0.08,
      10,
      6
    ),
    CHROME
  );
  // The pole to swing round.
  s.bar([-5.8, 1.2, -2.65], [-5.8, 4.7, -2.65], 0.13, CREAM, 9);
  s.bar([-4.35, 1.5, -W + 0.1], [-4.35, 4.4, -W + 0.1], 0.08, CHROME, 7);
  tailLamp(s, [-6.05, 1.75, 2.3], 0.26);
  s.add(plate(0.9, 0.42, 0.08, 0.1), CREAM, [-6.08, 2.2, 1.5], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.bar([-4.5, 0.85, 1.6], [-6.15, 0.85, 1.6], 0.19, CHROME, 9);
}

function above(s: CarSculpt): void {
  s.add(
    cut(
      [
        [-6.1, 4.5],
        [6, 4.5],
        [6.05, 6.2, 0.8],
        [5.7, ROOF, 1.1],
        [-6.1, ROOF, 0.9],
      ],
      W * 2,
      0.5,
      [],
      4
    ),
    MAIN
  );
  // The band between the decks, and a thin one under the roof.
  s.add(rbox(12.35, 0.42, W * 2 + 0.14, 0.12), TRIM, [-0.02, 4.72, 0]);
  s.both((z) => s.add(chip(11, 0.16, 0.1), TRIM, [-0.15, 7.62, z * W]));
  for (const x of [-4.75, -2.85, -0.95, 0.95, 2.85, 4.65])
    pane(s, x, 6.35, x > 4 ? 1.5 : 1.68, 1.75);
  // Two panes to sit behind upstairs, and the number over the cab.
  for (const z of [-1.3, 1.3])
    s.within([5.92, 6.55, z], [0, 0, 0.12], () => {
      s.add(plate(2.4, 1.75, 0.3, 0.16), CREAM, [0, 0, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      s.add(plate(2.2, 1.55, 0.22, 0.1), GLASS, [0.09, 0, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
    });
  s.add(plate(2.5, 0.72, 0.12, 0.2), HOLE, [6.02, 5.32, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  eight(s, [6.13, 5.32, 0], 0.62);
  pane2(s, -6.1, 6.35, 0.55, 3.1, 1.6);
  s.add(plate(1.15, 1.6, 0.15, 0.14), HOLE, [-6.1, 6.35, -1.85], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  eight(s, [-6.19, 6.35, -1.85], 1.25);
}

function top(s: CarSculpt): void {
  // One of the bus's own seats, bolted to the roof.
  s.add(rbox(1.9, 0.45, 2.1, 0.18), 0x2f5d52, [
    SEAT[0] - 0.1,
    ROOF + 0.12,
    SEAT[2],
  ]);
  s.add(
    rbox(0.35, 1, 2.1, 0.16),
    0x2f5d52,
    [SEAT[0] - 1.2, ROOF + 0.45, SEAT[2]],
    1,
    [0, 0, 0.18]
  );
  s.add(
    limb(
      [
        [SEAT[0] - 1.2, ROOF, SEAT[2] - 1.1],
        [SEAT[0] - 1.38, ROOF + 0.8, SEAT[2] - 1.08],
        [SEAT[0] - 1.42, ROOF + 1.02, SEAT[2] - 0.8],
        [SEAT[0] - 1.42, ROOF + 1.02, SEAT[2] + 0.8],
        [SEAT[0] - 1.38, ROOF + 0.8, SEAT[2] + 1.08],
        [SEAT[0] - 1.2, ROOF, SEAT[2] + 1.1],
      ],
      0.08,
      18,
      5
    ),
    CHROME
  );
  helm(s, SEAT, 0.95);
  s.bar(
    [SEAT[0] + 2.35, ROOF - 0.5, SEAT[2]],
    [SEAT[0] + 2.35, SEAT[1] + 1.8, SEAT[2]],
    0.1,
    STEEL,
    7
  );
  // Somebody's luggage.
  s.within([-2.7, ROOF, 1.35], [0, 0.12, 0], () => {
    s.add(rbox(1.7, 0.6, 1.5, 0.12), 0x8a4a2a, [0, 0.28, 0]);
    s.add(
      rbox(1.25, 0.45, 1.05, 0.1),
      0x2f6f7a,
      [0.08, 0.8, 0],
      1,
      [0, 0.35, 0]
    );
    for (const x of [-0.5, 0.5])
      s.add(chip(0.16, 0.64, 1.54), 0xd9a45a, [x, 0.28, 0]);
    s.add(hoop(0.18, 0.05, 8, 4, Math.PI), DARK, [0.08, 1.02, 0]);
  });
}

export const BUS: CarSpec = {
  id: "bus",
  build,
  wheels: [
    { x: FRONT, z: 2.75, r: 1.4, w: 1.15, isFront: true },
    { x: FRONT, z: -2.75, r: 1.4, w: 1.15, isFront: true },
    { x: REAR, z: 2.75, r: 1.4, w: 1.15, isFront: false },
    { x: REAR, z: -2.75, r: 1.4, w: 1.15, isFront: false },
  ],
  seat: { at: SEAT, size: 0.95 },
  roof: [0.4, ROOF, -1],
  back: [-4.9, ROOF, 0],
  nose: [6.25, 1.35, 0],
  lamps: [
    { at: [6.12, 2.05, 2.2], r: 0.38 },
    { at: [6, 2.05, -2.42], r: 0.38 },
  ],
  pipes: [[-6.2, 0.85, 1.6]],
};
