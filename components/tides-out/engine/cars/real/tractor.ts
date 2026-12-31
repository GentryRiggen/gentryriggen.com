import { Vector3 } from "three";
import { drum, hoop, lathe, Sculpt, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  CarSculpt,
  CHROME,
  chip,
  cut,
  guard,
  loft,
  MAIN,
  rbox,
  STEEL,
  studs,
  TRIM,
  type Rib,
} from "../road/kit";
import { BLACK, COAL, LIGHT } from "./coach";
import { lens, ring, tube } from "./fittings";

/** Two enormous wheels with an engine out in front: a tin bonnet, a chimney,
 *  a sprung seat and a roof on four posts for when it rains. */

const [F, R] = [3.35, -2.0];
const [RF, RR] = [1.26, 2.22];
const SEAT: At = [-1.6, 3.12, 0];
const IRON = 0x3a4147;

function build(): CarModel {
  const s = new CarSculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const brake = new Sculpt();
  bonnet(s, head);
  engine(s);
  axles(s);
  wings(s, tail, brake);
  seatAndWheel(s);
  shade(s, head);
  hitch(s);
  return {
    body: s.car(),
    glow: tail.bare(),
    lamps: head.bare(),
    brakes: brake.bare(),
  };
}

function bonnet(s: CarSculpt, head: Sculpt): void {
  const rib = (x: number, y0: number, y1: number, w: number): Rib => ({
    x,
    y0,
    y1,
    w,
    q: 0.34,
    top: 0.88,
  });
  s.add(
    loft(
      [
        rib(4.5, 2.42, 3.6, 0.84),
        rib(4.44, 2.36, 3.74, 0.92),
        rib(3.9, 2.34, 3.86, 0.96),
        rib(2.0, 2.34, 4.0, 1.0),
        rib(0.72, 2.34, 4.08, 1.02),
      ],
      28,
      0.5
    ),
    MAIN
  );
  // Second paint in a long arrow down each side, and the gap where it lifts.
  s.both((z) => {
    s.within([2.5, 3.3, z * 0.985], [0, z * 0.024, 0], () => {
      s.add(
        cut(
          [
            [-1.7, -0.14],
            [1.55, -0.1],
            [1.75, 0.03],
            [1.55, 0.12],
            [-1.7, 0.18],
          ],
          0.07,
          0
        ),
        TRIM
      );
      // Louvres, for the heat.
      for (let i = 0; i < 6; i += 1)
        s.add(chip(0.11, 0.5, 0.06), BLACK, [-1.35 + i * 0.26, -0.56, 0]);
    });
  });
  s.add(chip(3.5, 0.05, 0.07), BLACK, [2.35, 3.99, 0], 1, [0, 0, -0.05]);
  // The nose: a tall frame, bars across a dark mouth, a lamp each side.
  s.add(rbox(0.36, 1.62, 1.86, 0.16), TRIM, [4.56, 2.98, 0]);
  s.add(chip(0.1, 1.34, 1.46), BLACK, [4.72, 2.96, 0]);
  for (let i = 0; i < 6; i += 1)
    s.add(chip(0.08, 0.07, 1.44), CHROME, [4.77, 2.42 + i * 0.215, 0]);
  s.add(chip(0.1, 1.36, 0.12), CHROME, [4.79, 2.96, 0]);
  s.both((z) => {
    s.bar([4.3, 3.1, z * 0.8], [4.3, 3.1, z * 1.35], 0.08, IRON, 6);
    s.within([4.42, 3.1, z * 1.42], [0, 0, -Math.PI / 2], () => {
      s.add(
        lathe(
          [
            [0, -0.42],
            [0.2, -0.36],
            [0.36, -0.1],
            [0.36, 0.04],
          ],
          13,
          0.7
        ),
        MAIN
      );
      s.add(ring(0.33, 0.12, 13), CHROME);
    });
    head.add(lens(0.27, 0.12, 13), 0xfff6dc, [4.47, 3.1, z * 1.42]);
  });
  s.add(drum(0.2, 0.2, 0.14, 10), CHROME, [4.05, 3.88, 0]);
}

function engine(s: CarSculpt): void {
  // The block, the sump, the bell and the gearbox, one iron lump to the back.
  s.add(rbox(2.7, 0.95, 1.15, 0.14), 0x4a5258, [2.55, 1.98, 0]);
  s.add(rbox(2.2, 0.42, 0.92, 0.14), IRON, [2.55, 1.36, 0]);
  s.add(
    loft(
      [
        { x: 1.3, y0: 1.2, y1: 2.6, w: 0.86, q: 0.5 },
        { x: 0.7, y0: 1.24, y1: 2.6, w: 0.8, q: 0.5 },
        { x: -1.1, y0: 1.5, y1: 2.7, w: 0.62, q: 0.5 },
        { x: -2.9, y0: 1.5, y1: 3.0, w: 0.72, q: 0.5 },
      ],
      14,
      0.7
    ),
    IRON
  );
  studs(s, [1.31, 1.55, 0.8], [1.31, 2.3, 0.84], 3, 0.06, STEEL);
  // The side she shows off: four pipes into one, and up the chimney.
  for (let i = 0; i < 4; i += 1)
    s.bar(
      [3.4 - i * 0.5, 2.24, 0.5],
      [3.4 - i * 0.5, 2.14, 0.86],
      0.1,
      0x8a5a3c,
      6
    );
  s.bar([3.5, 2.14, 0.88], [1.6, 2.14, 0.88], 0.13, 0x8a5a3c, 7);
  s.add(
    tube(
      [
        [1.75, 2.14, 0.88],
        [1.5, 2.2, 1.12],
        [1.48, 2.7, 1.22],
        [1.48, 3.6, 1.22],
      ],
      0.13,
      8,
      7
    ),
    0x8a5a3c
  );
  s.bar([1.48, 3.4, 1.22], [1.48, 6.5, 1.22], 0.12, CHROME, 9);
  s.add(
    lathe(
      [
        [0.12, 0],
        [0.27, 0.12],
        [0.27, 1.5],
        [0.12, 1.62],
      ],
      13,
      0.5
    ),
    CHROME,
    [1.48, 3.7, 1.22]
  );
  // Its flap, open: she is running.
  s.within([1.36, 6.5, 1.22], [0, 0, 0.75], () => {
    s.add(drum(0.16, 0.16, 0.04, 10), STEEL, [0.15, 0.02, 0]);
  });
  // The other side: a filter, a pump, and a can to breathe through.
  s.add(drum(0.2, 0.2, 0.6, 10), 0xc23018, [2.9, 1.95, -0.78]);
  s.add(drum(0.2, 0.2, 0.6, 10), 0xf0efe8, [2.4, 1.95, -0.78]);
  s.bar([1.48, 2.4, -0.7], [1.48, 4.7, -1.2], 0.11, IRON, 7);
  s.add(
    lathe(
      [
        [0.13, 0],
        [0.3, 0.1],
        [0.3, 0.55],
        [0.4, 0.6],
        [0.3, 0.82],
        [0, 0.9],
      ],
      12,
      0.6
    ),
    BLACK,
    [1.48, 4.55, -1.2]
  );
}

function axles(s: CarSculpt): void {
  s.add(rbox(0.6, 0.6, 0.9, 0.12), IRON, [F + 0.05, 1.5, 0]);
  s.add(rbox(0.42, 0.36, 3.2, 0.1), TRIM, [F, 1.36, 0]);
  s.bar([F - 0.42, 1.22, -1.55], [F - 0.42, 1.22, 1.55], 0.05, CHROME, 5);
  s.both((z) => {
    s.bar([F, 1.05, z * 1.58], [F, 1.72, z * 1.58], 0.15, IRON, 8);
    s.bar([F, RF, z * 1.55], [F, RF, z * 1.85], 0.14, STEEL, 7);
    s.bar([1.4, 1.35, z * 0.6], [F - 0.2, 1.3, z * 1.3], 0.07, IRON, 5);
    // The axle's trumpets.
    s.stand(
      drum(0.62, 0.36, 1.6, 12),
      IRON,
      [R, RR, z * 1.2],
      new Vector3(0, 0, z)
    );
  });
  for (let i = -2; i <= 2; i += 1)
    s.add(rbox(0.5, 0.72, 0.2, 0.06), IRON, [4.88, 1.72, i * 0.26]);
  s.add(chip(1.3, 0.24, 1.3), IRON, [4.3, 1.78, 0]);
}

function wings(s: CarSculpt, tail: Sculpt, brake: Sculpt): void {
  s.both((z) => {
    s.within([R, RR, z * 2.5], [0, 0, 0], () => {
      s.add(guard(2.66, 1.7, 14, 158, 0.12, 0.06, 15), MAIN);
      s.add(guard(2.7, 0.16, 14, 158, 0.1, 0.03, 15), TRIM, [0, 0, z * 0.82]);
    });
    // Their inner walls, down to the floor.
    s.add(
      cut(
        [
          ...Array.from({ length: 13 }, (_, i) => {
            const a = ((14 + i * 12) * Math.PI) / 180;
            return [R + Math.cos(a) * 2.63, RR + Math.sin(a) * 2.63] as const;
          }),
          [R - 1.7, 2.7],
          [R + 1.7, 2.45],
        ],
        0.1,
        0
      ),
      MAIN,
      [0, 0, z * 1.68]
    );
    // A lamp and a glint on each.
    s.add(rbox(0.2, 0.62, 0.42, 0.08), BLACK, [R - 2.38, 3.62, z * 2.5]);
    tail.add(chip(0.1, 0.24, 0.32), LIGHT.tail, [R - 2.48, 3.76, z * 2.5]);
    tail.add(chip(0.1, 0.18, 0.32), LIGHT.amber, [R - 2.48, 3.47, z * 2.5]);
    brake.add(chip(0.12, 0.26, 0.34), LIGHT.brake, [R - 2.49, 3.76, z * 2.5]);
    s.bar([R - 2.35, 3.62, z * 2.5], [R - 2.1, 3.66, z * 2.4], 0.1, BLACK, 6);
    // Steps up to the floor.
    for (const [x, y] of [
      [0.62, 1.35],
      [0.5, 1.95],
    ])
      s.add(chip(0.66, 0.1, 0.62), STEEL, [x, y, z * 1.48]);
    for (const x of [0.36, 0.84])
      s.bar([x, 1.35, z * 1.22], [x - 0.08, 2.6, z * 1.22], 0.05, IRON, 5);
  });
  s.add(chip(3.1, 0.14, 3.2), IRON, [-0.62, 2.62, 0]);
  for (let i = 0; i < 5; i += 1)
    s.add(chip(0.06, 0.04, 2.9), STEEL, [0.7 - i * 0.24, 2.7, 0]);
}

function seatAndWheel(s: CarSculpt): void {
  // A sprung bucket, a column, dials, and levers with bright knobs.
  s.add(drum(0.4, 0.28, 0.4, 10), IRON, [-1.85, 2.86, 0]);
  s.add(rbox(1.8, 0.26, 1.7, 0.12), 0x202327, [-1.95, 3.06, 0]);
  s.within([-2.92, 3.1, 0], [0, 0, 0.14], () => {
    s.add(rbox(0.3, 1.5, 1.7, 0.14), 0x202327, [0, 0.72, 0]);
    s.add(chip(0.06, 1.0, 1.2), TRIM, [0.16, 0.78, 0]);
  });
  s.add(rbox(0.5, 1.3, 1.6, 0.14), COAL, [0.56, 3.6, 0]);
  s.within([0.4, 4.26, 0], [0, 0, 0.5], () => {
    s.add(rbox(0.2, 0.46, 1.2, 0.08), COAL);
    for (const z of [-0.32, 0.32])
      s.add(drum(0.17, 0.17, 0.04, 12), 0xf0efe8, [-0.11, 0.02, z], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
  });
  const at: At = [SEAT[0] + 1.62, SEAT[1] + 1.5, 0];
  s.bar([0.4, 3.9, 0], at, 0.08, CHROME, 7);
  s.within(at, [0, 0, 0.75], () => {
    s.add(hoop(0.72, 0.075, 20, 6), BLACK, [0, 0, 0], 1, [0, Math.PI / 2, 0]);
    s.add(drum(0.16, 0.16, 0.1, 9), TRIM, [0, 0, 0], 1, [0, 0, Math.PI / 2]);
    for (const a of [0.5, 2.64, 4.71])
      s.bar(
        [0, 0, 0],
        [0, Math.sin(a) * 0.7, Math.cos(a) * 0.7],
        0.05,
        STEEL,
        5
      );
  });
  for (const [z, paint] of [
    [-1.2, 0xc23018],
    [1.15, 0x2456a8],
    [1.35, 0xf0c020],
  ]) {
    s.bar([-0.7, 2.7, z], [-0.45, 3.6, z], 0.04, CHROME, 5);
    s.add(drum(0.1, 0.1, 0.2, 7), paint, [-0.44, 3.66, z]);
  }
}

/** The roof on its posts. */
function shade(s: CarSculpt, head: Sculpt): void {
  const [front, rear] = [0.55, -3.35];
  s.both((z) => {
    s.bar([front, 2.62, z * 1.46], [front - 0.25, 6.86, z * 1.42], 0.1, BLACK);
    s.bar([rear, 3.4, z * 1.6], [rear + 0.1, 6.86, z * 1.42], 0.1, BLACK);
    s.bar([front - 0.2, 6.2, z * 1.43], [-0.5, 6.82, z * 1.42], 0.06, BLACK, 5);
    // Work lamps under its edge, and a mirror on a stalk.
    s.add(rbox(0.3, 0.34, 0.5, 0.1), BLACK, [front + 0.36, 6.62, z * 1.2]);
    head.add(chip(0.05, 0.22, 0.36), 0xfff6dc, [front + 0.52, 6.62, z * 1.2]);
    s.bar(
      [front - 0.12, 5.2, z * 1.44],
      [front + 0.1, 5.35, z * 2.2],
      0.04,
      BLACK,
      5
    );
    s.add(rbox(0.14, 0.7, 0.46, 0.06), BLACK, [front + 0.1, 5.3, z * 2.35]);
    s.add(chip(0.03, 0.56, 0.34), 0x9fb4c0, [front + 0.02, 5.3, z * 2.35]);
  });
  s.bar([rear + 0.1, 5.0, -1.5], [rear + 0.1, 5.0, 1.5], 0.08, BLACK, 7);
  s.add(
    loft(
      [
        { x: 1.25, y0: 6.84, y1: 6.94, w: 1.78, q: 0.3 },
        { x: 1.1, y0: 6.82, y1: 7.08, w: 1.9, q: 0.3 },
        { x: -1.4, y0: 6.82, y1: 7.22, w: 1.96, q: 0.3 },
        { x: -3.7, y0: 6.82, y1: 7.08, w: 1.9, q: 0.3 },
        { x: -3.85, y0: 6.84, y1: 6.94, w: 1.78, q: 0.3 },
      ],
      24,
      0.5
    ),
    TRIM
  );
}

function hitch(s: CarSculpt): void {
  // Two arms and a bar to pull the world along by.
  s.both((z) => {
    s.bar([-2.6, 1.55, z * 0.55], [-4.5, 1.25, z * 0.9], 0.1, IRON, 6);
    s.bar([-3.0, 2.9, z * 0.62], [-3.9, 1.38, z * 0.78], 0.06, CHROME, 5);
    s.add(drum(0.16, 0.16, 0.2, 9), STEEL, [-4.5, 1.25, z * 0.9], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
  s.add(chip(1.9, 0.12, 0.34), IRON, [-3.5, 1.02, 0]);
  s.bar([-2.7, 1.05, 0], [-2.7, 1.6, 0], 0.12, IRON, 6);
  s.bar([-4.28, 1.0, 0], [-4.28, 1.36, 0], 0.08, CHROME, 7);
  s.add(rbox(0.5, 0.7, 0.8, 0.1), IRON, [-3.05, 2.2, 0]);
}

export const TRACTOR: CarSpec = {
  id: "tractor",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.2, r: RF, w: 0.86, isFront: true },
    { x: F, z: -2.2, r: RF, w: 0.86, isFront: true },
    { x: R, z: 2.56, r: RR, w: 1.5, isFront: false },
    { x: R, z: -2.56, r: RR, w: 1.5, isFront: false },
  ],
  seat: { at: SEAT, size: 0.96 },
  roof: [-1.35, 7.2, 0],
  back: [-3.35, 7.02, 0],
  nose: [5.12, 1.9, 0],
  lamps: [],
  pipes: [[1.2, 6.6, 1.22]],
};
