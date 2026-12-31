import { lathe, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, rbox, STEEL, TRIM, type Corner } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT } from "./coach";
import { dash, mirror, numberPlate, seat, tip, tub } from "./fittings";

/** A full-size pickup, four doors, lifted, with an honest metal bed. */

const [F, R] = [4.05, -3.75];
const SEAT: At = [0.55, 2.0, -1.25];
/** The bed: from the cab's back to the tailgate. */
const [B0, B1] = [-2.25, -6.0];

function build(): CarModel {
  const c = new Coach({
    nose: 6.3,
    tail: -6.35,
    axles: [F, R],
    arch: [1.5, 1.5],
    half: [
      [6.3, 2.9],
      [5.8, 3.06],
      [0, 3.12],
      [-6.35, 3.06],
    ],
    sill: [
      [6.3, 1.5],
      [0, 1.38],
      [-6.35, 1.6],
    ],
    belt: [
      [6.3, 3.7],
      [4, 3.92],
      [2, 3.95],
      [-6.35, 4.0],
    ],
    deck: [
      [6.3, 3.8],
      [4, 4.14],
      [2, 4.2],
      [-6.35, 4.0],
    ],
    side: [
      [0, 0.16],
      [0.14, 0.02],
      [0.5, 0.05],
      [0.72, 0],
      [0.9, 0.06],
      [1, 0.18],
    ],
    crown: 5,
    prow: [
      [1.5, 0.2],
      [2.2, 0.22],
      [2.4, 0.05],
      [3.8, -0.02],
    ],
    stern: [
      [1.5, 0.15],
      [2.1, 0.15],
      [2.2, 0],
      [4, 0],
    ],
    bow: [0.24, 0.08],
    flare: [0.2, 0.2, 0.36],
    hump: (x, t) =>
      x > 2.2 && t < 0.62 && t > 0.2
        ? 0.09 * Math.min(1, (x - 2.2) * 2, (6.3 - x) * 2)
        : 0,
    across: [0.97, 0.88, 0.66, 0.58, 0.24],
  });
  c.cabin({
    rail: [
      [2.55, 3.95],
      [1.45, 5.15],
      [0.9, 5.5],
      [-1.75, 5.52],
      [-2.05, 5.3],
      [-2.2, 3.98],
    ],
    top: [2, 3],
    base: [
      [2.55, 2.85],
      [-2.2, 2.86],
    ],
    lean: 0.2,
    bend: 0.05,
    crown: 0.12,
    bow: [0.4, 0.04],
    windows: [
      [
        [1.95, 4.12, 0.1],
        [0.85, 5.3, 0.16],
        [0.05, 5.32, 0.06],
        [0.05, 4.12, 0.06],
      ],
      [
        [-0.16, 4.12, 0.06],
        [-0.16, 5.32, 0.06],
        [-1.6, 5.3, 0.14],
        [-1.75, 4.14, 0.1],
      ],
    ],
    front: [
      [-0.93, 0.07, 0.08],
      [0.93, 0.07, 0.08],
      [0.92, 0.93, 0.08],
      [-0.92, 0.93, 0.08],
    ],
    rear: [
      [-0.8, 0.18, 0.1],
      [0.8, 0.18, 0.1],
      [0.8, 0.86, 0.1],
      [-0.8, 0.86, 0.1],
    ],
  });
  c.open(B1, B0);
  c.shell().house();
  nose(c);
  flanks(c);
  bed(c);
  inside(c);
  return c.done();
}

const box = (
  z: number,
  y: number,
  w: number,
  h: number,
  r = 0.06
): Corner[] => [
  [z - w / 2, y - h / 2, r],
  [z + w / 2, y - h / 2, r],
  [z + w / 2, y + h / 2, r],
  [z - w / 2, y + h / 2, r],
];

function nose(c: Coach): void {
  const { s } = c;
  // A grille you could post a dog through, framed in the second paint.
  c.panel("front", box(0, 3.0, 5.4, 1.1, 0.16), TRIM, { lift: 0.05 });
  c.panel("front", box(0, 3.0, 3.35, 0.86, 0.14), BLACK, { lift: 0.09 });
  for (let i = 0; i < 3; i += 1)
    c.panel("front", box(0, 2.74 + i * 0.26, 3.2, 0.1, 0.03), CHROME, {
      lift: 0.15,
      da: 0.8,
    });
  c.panel("front", box(2.2, 3.02, 0.92, 0.86, 0.12), BLACK, {
    isBoth: true,
    lift: 0.08,
  });
  for (const y of [2.82, 3.2])
    c.panel("front", box(2.2, y, 0.74, 0.28, 0.05), 0xfff8e6, {
      isBoth: true,
      lift: 0.13,
      to: c.head,
    });
  c.panel("side", box(6.02, 3.02, 0.34, 0.7, 0.05), LIGHT.amber, {
    lift: 0.05,
    to: c.tail,
  });
  // Steel bumper with hooks and a plate under it.
  s.add(rbox(0.75, 0.7, 5.9, 0.18), CHROME, [6.55, 1.9, 0]);
  s.add(chip(0.1, 0.3, 2.3), BLACK, [6.94, 1.9, 0]);
  s.add(chip(1.2, 0.12, 3.6), STEEL, [6.2, 1.4, 0], 1, [0, 0, 0.35]);
  c.both((z) => s.add(chip(0.4, 0.16, 0.2), 0xc23018, [6.95, 1.58, z * 1.5]));
  numberPlate(s, [6.98, 1.98, 0], 1);
  c.line("top", [
    [6.05, -2.5],
    [6.1, 0],
    [6.05, 2.5],
  ]);
  for (const z of [1, -1])
    c.line("top", [
      [6.05, 2.5 * z],
      [2.9, 2.62 * z],
    ]);
}

function flanks(c: Coach): void {
  const { s } = c;
  c.shut("side", [
    [2.25, 1.75, 0.15],
    [2.25, 3.95],
    [-0.06, 3.96],
    [-0.06, 1.75, 0.15],
  ]);
  c.shut("side", [
    [-0.06, 1.75, 0.15],
    [-0.06, 3.96],
    [-2.0, 3.97],
    [-2.0, 2.7, 0.4],
    [-1.75, 1.75, 0.3],
  ]);
  c.line(
    "side",
    [
      [-2.28, 1.45],
      [-2.28, 3.98],
    ],
    { wide: 0.1 }
  );
  for (const x of [0.4, -1.5])
    c.panel("side", box(x, 3.52, 0.52, 0.14, 0.05), CHROME, { lift: 0.1 });
  // Black arches, and a step to climb in by.
  for (const [cx, z] of [
    [F, 0],
    [R, 0],
  ]) {
    const corners: Corner[] = [];
    for (let i = 0; i <= 9; i += 1) {
      const a = (i / 9) * Math.PI;
      corners.push([cx + Math.cos(a) * 1.74, 1.5 + Math.sin(a) * 1.74 + z]);
    }
    for (let i = 9; i >= 0; i -= 1) {
      const a = (i / 9) * Math.PI;
      corners.push([cx + Math.cos(a) * 1.5, 1.5 + Math.sin(a) * 1.5]);
    }
    c.panel("side", corners, BLACK, { lift: 0.07, deep: 0.16, da: 0.5 });
  }
  c.both((z) => {
    s.bar([2.2, 1.18, z * 3.1], [-1.9, 1.18, z * 3.1], 0.15, STEEL, 8);
    for (const x of [1.7, 0.1, -1.5])
      s.bar([x, 1.18, z * 3.1], [x, 1.55, z * 2.5], 0.08, BLACK, 5);
  });
  mirror(s, [2.0, 4.42, 2.98], TRIM, 1.35);
}

function bed(c: Coach): void {
  const { s } = c;
  const long = B0 - B1;
  const mid = (B0 + B1) / 2;
  // Ribbed floor and lined sides, rails along the top.
  tub(s, B1, B0, 2.62, 2.45, 4.0, COAL, 0x2b3034);
  for (let i = -3; i <= 3; i += 1)
    s.add(chip(long - 0.1, 0.07, 0.26), 0x3a4146, [mid, 2.48, i * 0.7]);
  c.both((z) => {
    s.add(chip(1.9, 0.62, 0.6), COAL, [R, 2.72, z * 2.34]);
    s.add(chip(long + 0.3, 0.12, 0.44), BLACK, [mid, 4.03, z * 2.78]);
  });
  // A hoop with lamps behind the cab.
  c.both((z) => {
    s.bar([B0 - 0.35, 4.0, z * 2.5], [B0 - 0.35, 5.6, z * 2.2], 0.13, BLACK, 7);
    s.bar([B0 - 0.35, 5.4, z * 2.2], [B0 - 1.9, 4.05, z * 2.6], 0.1, BLACK, 6);
  });
  s.bar([B0 - 0.35, 5.6, -2.26], [B0 - 0.35, 5.6, 2.26], 0.13, BLACK, 7);
  for (const z of [-1.5, -0.5, 0.5, 1.5]) {
    s.add(chip(0.3, 0.42, 0.72), BLACK, [B0 - 0.3, 5.92, z]);
    c.head.add(chip(0.06, 0.28, 0.56), 0xfff3c4, [B0 - 0.13, 5.92, z]);
  }
  // The spare, lying down, with a strap over it.
  s.within([-3.6, 2.92, 0.5], [0, 0, 0], () => {
    s.add(wheelLying(), 0x1d2022);
    s.add(chip(2.5, 0.05, 0.22), 0xe8892a, [0, 0.42, 0]);
  });
  s.add(chip(0.9, 0.75, 1.5), 0xb5281e, [-5.35, 2.88, -1.3]);
  s.add(chip(0.94, 0.1, 1.54), 0x8d1d15, [-5.35, 3.16, -1.3]);
  // The tailgate.
  c.shut("rear", box(0, 3.05, 4.6, 1.72, 0.1));
  s.add(chip(0.4, 0.12, 5.5), BLACK, [-6.2, 4.03, 0]);
  s.add(chip(0.12, 0.16, 0.8), BLACK, [-6.5, 3.55, 0]);
  const lamp = box(2.62, 3.1, 0.42, 1.3, 0.08);
  c.panel("rear", lamp, LIGHT.tail, { isBoth: true, lift: 0.06, to: c.tail });
  c.panel("rear", lamp, LIGHT.brake, { isBoth: true, lift: 0.09, to: c.brake });
  c.panel("rear", box(2.62, 2.85, 0.42, 0.3, 0.02), 0xfff2dc, {
    isBoth: true,
    lift: 0.1,
    to: c.tail,
  });
  s.add(rbox(0.6, 0.55, 5.8, 0.16), CHROME, [-6.62, 1.95, 0]);
  s.add(chip(0.5, 0.1, 1.6), BLACK, [-6.66, 2.24, 0]);
  numberPlate(s, [-6.95, 1.95, 0], -1);
  for (const z of [1.9, -1.9]) tip(s, [-6.55, 1.42, z], 0.2);
}

/** A spare wheel on its side. */
const wheelLying = () => {
  const r = 1.2;
  return lathe(
    [
      [0, -0.3],
      [r * 0.55, -0.3],
      [r * 0.95, -0.36],
      [r, -0.2],
      [r, 0.2],
      [r * 0.95, 0.36],
      [r * 0.6, 0.38],
      [r * 0.55, 0.2],
      [0, 0.18],
    ],
    20,
    0.5
  );
};

function inside(c: Coach): void {
  tub(c.s, -1.95, 2.4, 2.66, 1.5, 3.95);
  dash(c.s, 1.95, 3.72, 2.55, SEAT, 0.78);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(c.s, [SEAT[0] - 0.35, 2.1, z], 0x6b4a33, 1.05, 0x2c2521);
  c.s.add(rbox(1.0, 0.5, 4.4, 0.16), 0x6b4a33, [-1.35, 2.3, 0]);
  c.s.add(rbox(0.35, 1.6, 4.4, 0.16), 0x6b4a33, [-1.75, 3.2, 0]);
}

export const PICKUP: CarSpec = {
  id: "pickup",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.62, r: 1.4, w: 1.08, isFront: true },
    { x: F, z: -2.62, r: 1.4, w: 1.08, isFront: true },
    { x: R, z: 2.62, r: 1.4, w: 1.08, isFront: false },
    { x: R, z: -2.62, r: 1.4, w: 1.08, isFront: false },
  ],
  seat: { at: SEAT, size: 0.8 },
  roof: [-0.3, 5.64, 0],
  back: [-5.2, 4.05, 0],
  nose: [7.0, 1.9, 0],
  lamps: [],
  pipes: [
    [-6.7, 1.42, 1.9],
    [-6.7, 1.42, -1.9],
  ],
};
