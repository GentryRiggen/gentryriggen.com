import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, STEEL, TRIM } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import { dash, lens, mirror, numberPlate, ring, seat, tub } from "./fittings";

/** The boxy sort that crosses deserts: flat sides, upright glass, a rack, a
 *  snorkel, and the spare on the back door. */

const [F, R] = [3.55, -3.15];
const SEAT: At = [-0.1, 2.15, -1.15];

function build(): CarModel {
  const c = new Coach({
    nose: 5.35,
    tail: -5.1,
    axles: [F, R],
    arch: [1.52, 1.52],
    half: [
      [5.35, 2.6],
      [5.1, 2.7],
      [-5.1, 2.7],
    ],
    sill: [
      [5.35, 1.75],
      [2, 1.55],
      [-2, 1.55],
      [-5.1, 1.75],
    ],
    belt: [
      [5.35, 3.86],
      [1.9, 4.0],
      [-5.1, 4.0],
    ],
    deck: [
      [5.35, 3.96],
      [1.9, 4.14],
      [-5.1, 4.05],
    ],
    side: [
      [0, 0.06],
      [0.08, 0],
      [0.72, 0],
      [0.78, 0.05],
      [0.96, 0.05],
      [1, 0.12],
    ],
    crown: 8,
    prow: [
      [1.7, 0],
      [3.9, -0.06],
    ],
    stern: [
      [1.7, 0],
      [4, 0],
    ],
    bow: [0.05, 0.02],
    hump: (x, t) => (x > 2 && t < 0.6 ? 0.1 * Math.min(1, (x - 2) * 3) : 0),
    across: [0.97, 0.88, 0.62, 0.54],
  });
  c.cabin({
    rail: [
      [1.95, 4.02],
      [1.28, 5.72],
      [0.95, 5.98],
      [-4.55, 6.0],
      [-4.85, 5.8],
      [-4.98, 4.02],
    ],
    top: [2, 3],
    base: [
      [1.95, 2.6],
      [-5, 2.6],
    ],
    lean: 0.09,
    bend: 0.02,
    crown: 0.1,
    bow: [0.14, 0.03],
    windows: [
      [
        [1.42, 4.2, 0.08],
        [0.98, 5.68, 0.1],
        [-0.55, 5.7, 0.08],
        [-0.55, 4.2, 0.08],
      ],
      [
        [-0.8, 4.2, 0.08],
        [-0.8, 5.7, 0.08],
        [-2.35, 5.7, 0.08],
        [-2.35, 4.2, 0.08],
      ],
      [
        [-2.62, 4.28, 0.14],
        [-2.62, 5.68, 0.14],
        [-4.45, 5.68, 0.14],
        [-4.5, 4.28, 0.14],
      ],
    ],
    front: [
      [-0.92, 0.1, 0.08],
      [0.92, 0.1, 0.08],
      [0.92, 0.9, 0.08],
      [-0.92, 0.9, 0.08],
    ],
    rear: [
      [-0.78, 0.2, 0.1],
      [0.78, 0.2, 0.1],
      [0.78, 0.86, 0.1],
      [-0.78, 0.86, 0.1],
    ],
    // A pale roof, whatever she is painted.
    roof: TRIM,
  });
  c.shell().house();
  nose(c);
  flanks(c);
  rack(c);
  tail(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  c.panel("front", oblong(0, 3.05, 4.9, 1.16, 0.14), TRIM, {
    lift: 0.06,
    da: 1,
    db: 0.8,
  });
  c.panel("front", oblong(0, 3.05, 2.5, 0.86, 0.1), BLACK, {
    lift: 0.1,
    da: 1,
    db: 0.9,
  });
  for (let i = 0; i < 5; i += 1)
    c.panel("front", oblong(-0.96 + i * 0.48, 3.05, 0.2, 0.8, 0), COAL, {
      lift: 0.16,
    });
  c.both((z) => {
    s.add(ring(0.42, 0.16, 12), CHROME, [5.5, 3.1, z * 1.83], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    c.head.add(lens(0.34, 0.12), 0xfff6dc, [5.54, 3.1, z * 1.83]);
    s.add(ring(0.17, 0.1, 10), BLACK, [5.47, 2.5, z * 2.2], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    c.tail.add(lens(0.14, 0.08, 10), LIGHT.amber, [5.5, 2.5, z * 2.2]);
  });
  // A steel bumper with a winch in it, and two hooks.
  s.add(chip(0.75, 0.62, 5.3), BLACK, [5.75, 1.98, 0]);
  s.add(chip(0.3, 0.42, 1.5), COAL, [6.05, 2.36, 0]);
  s.within([6.08, 2.4, 0], [Math.PI / 2, 0, 0], () =>
    s.bar([0, -0.55, 0], [0, 0.55, 0], 0.17, 0xb49a6a, 9)
  );
  s.add(chip(0.12, 0.26, 0.5), CHROME, [6.16, 2.0, 0]);
  c.both((z) => {
    s.add(chip(0.34, 0.16, 0.2), 0xc23018, [6.2, 1.86, z * 1.35]);
    s.bar([5.9, 2.25, z * 1.15], [5.72, 3.3, z * 1.15], 0.09, BLACK, 7);
  });
  s.bar([5.72, 3.3, -1.15], [5.72, 3.3, 1.15], 0.09, BLACK, 7);
  s.add(chip(1.4, 0.12, 3.4), STEEL, [5.3, 1.55, 0], 1, [0, 0, 0.4]);
  numberPlate(s, [6.14, 1.94, -1.9], 1, 0, 0.95);
  // The lid: hinges, handles, and the spare fuel's catch.
  c.shut("top", [
    [5.2, -2.1, 0.1],
    [5.2, 2.1, 0.1],
    [2.15, 2.1, 0.1],
    [2.15, -2.1, 0.1],
  ]);
  c.panel("top", oblong(3.4, 0, 0.9, 1.5, 0.1), BLACK, { lift: 0.04, da: 0.7 });
  for (const x of [3.12, 3.31, 3.5, 3.69])
    s.add(chip(0.08, 0.06, 1.35), COAL, [x, 4.24, 0]);
}

function flanks(c: Coach): void {
  const { s } = c;
  c.shut("side", [
    [1.75, 1.75, 0.1],
    [1.75, 3.98],
    [-0.66, 3.98],
    [-0.66, 1.75, 0.1],
  ]);
  c.shut("side", [
    [-0.66, 1.75, 0.1],
    [-0.66, 3.98],
    [-2.48, 3.98],
    [-2.48, 3.2, 0.3],
    [-1.72, 2.6, 0.4],
    [-1.55, 1.75, 0.1],
  ]);
  for (const x of [-0.28, -2.08])
    c.panel("side", oblong(x, 3.42, 0.46, 0.13, 0), BLACK, { lift: 0.1 });
  c.lips(BLACK, 0.3, { lift: 0.24, deep: 0.36, da: 0.9, db: 0.9 });
  c.both((z) => {
    s.bar([1.85, 1.25, z * 2.78], [-1.5, 1.25, z * 2.78], 0.14, BLACK, 8);
    for (const x of [1.4, -1.05])
      s.bar([x, 1.25, z * 2.78], [x, 1.75, z * 2.3], 0.08, BLACK, 5);
    s.add(chip(3.0, 0.05, 0.36), STEEL, [0.18, 1.39, z * 2.78]);
  });
  mirror(s, [1.55, 4.5, 2.6], BLACK, 1.15);
  // The snorkel: up the front pillar, its mouth looking ahead.
  s.bar([2.6, 3.55, 2.86], [2.1, 4.0, 2.86], 0.17, BLACK, 7);
  s.bar([2.1, 4.0, 2.86], [1.5, 5.85, 2.72], 0.15, BLACK, 7);
  s.add(chip(0.5, 0.42, 0.42), BLACK, [1.58, 6.0, 2.72]);
  s.add(chip(0.04, 0.26, 0.28), 0x0b0c0d, [1.85, 6.0, 2.72]);
}

function rack(c: Coach): void {
  const { s } = c;
  const y = 6.42;
  c.both((z) => {
    s.bar([0.85, y, z * 2.25], [-4.5, y, z * 2.25], 0.08, BLACK, 6);
    s.bar([0.85, y + 0.3, z * 2.32], [-4.5, y + 0.3, z * 2.32], 0.06, BLACK, 6);
    for (const x of [0.85, -0.95, -2.7, -4.5])
      s.bar([x, 5.92, z * 2.32], [x, y + 0.3, z * 2.32], 0.06, BLACK, 5);
    s.add(chip(5.0, 0.05, 0.3), BLACK, [-1.85, y, z * 1.4]);
    s.add(chip(5.0, 0.05, 0.3), BLACK, [-1.85, y, z * 0.48]);
  });
  for (const x of [0.85, -0.95, -2.7, -4.5])
    s.bar([x, y - 0.02, -2.25], [x, y - 0.02, 2.25], 0.06, BLACK, 5);
  s.bar([0.85, y + 0.3, -2.32], [0.85, y + 0.3, 2.32], 0.06, BLACK, 6);
  // Boards to get her out of the sand, a can, and a box.
  for (const [z, paint] of [
    [1.62, 0xe8792a],
    [1.86, 0xe8792a],
  ])
    s.add(chip(3.1, 0.62, 0.1), paint, [-2.5, y + 0.36, z]);
  s.add(chip(0.95, 0.72, 0.5), 0x4a5a34, [-3.9, y + 0.4, 0.9]);
  s.add(chip(1.5, 0.66, 1.7), 0x3a4146, [-3.55, y + 0.38, -0.9]);
  s.add(chip(1.54, 0.08, 1.74), 0x23282c, [-3.55, y + 0.56, -0.9]);
  // A long lamp at the front of it.
  s.add(chip(0.24, 0.3, 3.7), BLACK, [1.0, y + 0.12, 0]);
  for (let i = 0; i < 6; i += 1)
    c.head.add(chip(0.05, 0.18, 0.5), 0xfff3c4, [
      1.13,
      y + 0.12,
      -1.45 + i * 0.58,
    ]);
}

function tail(c: Coach): void {
  const { s } = c;
  c.shut("rear", oblong(0, 2.95, 4.0, 1.95, 0.1));
  // The spare in its soft cover, a little off the middle.
  s.within([-5.42, 3.2, 0.35], [0, 0, Math.PI / 2], () =>
    s.add(ring(1.24, 0.3), BLACK)
  );
  s.within([-5.62, 3.2, 0.35], [0, -Math.PI / 2, 0], () => {
    s.add(ring(0.62, 0.14), TRIM, [0, 0, 0.12], 1, [Math.PI / 2, 0, 0]);
  });
  c.both((z) => {
    const lamp = oblong(z * 2.36, 3.05, 0.3, 0.86, 0.06);
    c.panel("rear", lamp, LIGHT.tail, { lift: 0.09, to: c.tail });
    c.panel("rear", lamp, LIGHT.brake, { lift: 0.12, to: c.brake });
    c.panel("rear", oblong(z * 2.36, 2.44, 0.3, 0.26, 0.04), LIGHT.amber, {
      lift: 0.09,
      to: c.tail,
    });
    s.add(chip(0.55, 0.5, 1.5), BLACK, [-5.35, 1.98, z * 2.0]);
    s.add(chip(0.1, 0.2, 0.2), 0xc23018, [-5.66, 1.98, z * 1.5]);
  });
  s.add(chip(0.4, 0.34, 2.6), BLACK, [-5.3, 1.9, 0]);
  numberPlate(s, [-5.55, 2.02, 0], -1, 0, 1);
  // A ladder up to the rack.
  for (const z of [-1.55, -2.15])
    s.bar([-5.2, 3.6, z], [-5.05, 6.35, z], 0.05, BLACK, 5);
  for (let i = 0; i < 5; i += 1)
    s.bar(
      [-5.17 + i * 0.028, 3.9 + i * 0.52, -1.55],
      [-5.17 + i * 0.028, 3.9 + i * 0.52, -2.15],
      0.04,
      BLACK,
      5
    );
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -4.7, 1.8, 2.45, 1.75, 4.0);
  dash(s, 1.42, 3.8, 2.35, SEAT, 0.78);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(s, [SEAT[0] - 0.3, 2.25, z], 0x8a7350, 1.02, 0x2c2a26);
  s.add(chip(1.0, 0.5, 4.2), 0x8a7350, [-1.95, 2.4, 0]);
  s.add(chip(0.35, 1.7, 4.2), 0x8a7350, [-2.4, 3.3, 0]);
}

export const OFFROAD: CarSpec = {
  id: "offroad",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.34, r: 1.4, w: 1.06, isFront: true },
    { x: F, z: -2.34, r: 1.4, w: 1.06, isFront: true },
    { x: R, z: 2.34, r: 1.4, w: 1.06, isFront: false },
    { x: R, z: -2.34, r: 1.4, w: 1.06, isFront: false },
  ],
  seat: { at: SEAT, size: 0.78 },
  roof: [-0.6, 6.5, 0],
  back: [-4.5, 6.75, 0],
  nose: [6.25, 2.1, 0],
  lamps: [],
  pipes: [[-5.5, 1.45, 1.6]],
};
