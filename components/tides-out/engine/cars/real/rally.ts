import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, MAIN, rbox, TRIM, type Corner } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT } from "./coach";
import {
  blade,
  dash,
  lens,
  mirror,
  numberPlate,
  ring,
  seat,
  tip,
  tub,
} from "./fittings";

/** A boxy little hatch from the eighties, dressed for the forest: wide
 *  arches, mud flaps, four spotlights and a wing over the back window. */

const [F, R] = [3.35, -3.2];
const SEAT: At = [-0.3, 1.45, -1.1];

function build(): CarModel {
  const c = new Coach({
    nose: 5.35,
    tail: -5.2,
    axles: [F, R],
    arch: [1.28, 1.2],
    half: [
      [5.35, 2.62],
      [5.0, 2.74],
      [0, 2.8],
      [-4.8, 2.76],
      [-5.2, 2.66],
    ],
    sill: [
      [5.35, 1.0],
      [0, 0.92],
      [-5.2, 1.15],
    ],
    belt: [
      [5.35, 2.72],
      [3, 2.98],
      [1.6, 3.06],
      [-5.2, 3.16],
    ],
    deck: [
      [5.35, 2.78],
      [3, 3.1],
      [1.6, 3.22],
      [-5.2, 3.2],
    ],
    side: [
      [0, 0.1],
      [0.12, 0.02],
      [0.58, 0],
      [0.64, 0.07],
      [0.92, 0.1],
      [1, 0.2],
    ],
    crown: 5,
    prow: [
      [1, 0.12],
      [1.5, 0.16],
      [1.75, 0.02],
      [2.75, -0.1],
    ],
    stern: [
      [1.1, 0.08],
      [1.8, 0.12],
      [2.0, 0],
      [3.2, -0.12],
    ],
    bow: [0.2, 0.12],
    flare: [0.26, 0.28, 0.8],
  });
  c.cabin({
    rail: [
      [1.75, 3.02],
      [0.55, 4.18],
      [0.0, 4.5],
      [-3.7, 4.52],
      [-4.15, 4.32],
      [-5.0, 3.16],
    ],
    top: [2, 3],
    base: [
      [1.75, 2.55],
      [-5, 2.58],
    ],
    lean: 0.2,
    bend: 0.04,
    crown: 0.1,
    bow: [0.36, 0.14],
    windows: [
      [
        [1.18, 3.18, 0.08],
        [0.0, 4.3, 0.14],
        [-1.45, 4.32, 0.06],
        [-1.45, 3.2, 0.06],
      ],
      [
        [-1.65, 3.2, 0.06],
        [-1.65, 4.32, 0.06],
        [-3.0, 4.32, 0.14],
        [-3.5, 3.24, 0.12],
      ],
    ],
    front: [
      [-0.93, 0.07, 0.08],
      [0.93, 0.07, 0.08],
      [0.92, 0.93, 0.08],
      [-0.92, 0.93, 0.08],
    ],
    rear: [
      [-0.86, 0.12, 0.1],
      [0.86, 0.12, 0.1],
      [0.84, 0.84, 0.1],
      [-0.84, 0.84, 0.1],
    ],
  });
  c.shell().house();
  nose(c);
  flanks(c);
  tail(c);
  inside(c);
  return c.done();
}

const square = (
  z: number,
  y: number,
  w: number,
  h: number,
  r = 0.05
): Corner[] => [
  [z - w / 2, y - h / 2, r],
  [z + w / 2, y - h / 2, r],
  [z + w / 2, y + h / 2, r],
  [z - w / 2, y + h / 2, r],
];

function nose(c: Coach): void {
  const { s } = c;
  c.panel("front", square(0, 2.3, 4.9, 0.66, 0.08), BLACK, { lift: 0.03 });
  for (let i = 0; i < 4; i += 1)
    c.panel("front", square(0, 2.08 + i * 0.15, 2.7, 0.05, 0), COAL, {
      lift: 0.08,
      da: 1,
    });
  c.panel("front", square(1.93, 2.3, 0.94, 0.5), 0xfff6dc, {
    isBoth: true,
    lift: 0.09,
    to: c.head,
  });
  c.panel("front", square(0, 1.42, 5.1, 0.5, 0.1), BLACK, {
    lift: 0.09,
    deep: 0.2,
  });
  c.panel("front", square(2.0, 1.42, 0.6, 0.24), LIGHT.amber, {
    isBoth: true,
    lift: 0.14,
    to: c.tail,
  });
  numberPlate(s, [5.86, 1.32, 0], 1);
  // The four big lamps for the night stages, on a bar.
  s.bar([5.75, 1.92, -1.85], [5.75, 1.92, 1.85], 0.07, CHROME, 6);
  for (const z of [-1.5, -0.52, 0.52, 1.5]) {
    s.add(ring(0.42, 0.2), BLACK, [5.92, 2.14, z], 1, [0, 0, -Math.PI / 2]);
    c.head.add(lens(0.34, 0.14), 0xfff3c4, [5.98, 2.14, z]);
  }
  // Vents and pins in the lid.
  c.shut("top", [
    [5.1, -2.35, 0.1],
    [5.1, 2.35, 0.1],
    [1.95, 2.35, 0.1],
    [1.95, -2.35, 0.1],
  ]);
  c.panel(
    "top",
    [
      [3.7, 0.5, 0.08],
      [3.7, 1.7, 0.08],
      [3.0, 1.7, 0.08],
      [3.0, 0.5, 0.08],
    ],
    BLACK,
    { isBoth: true, lift: 0.03 }
  );
  for (const x of [3.18, 3.35, 3.52])
    c.both((z) => s.add(chip(0.07, 0.1, 1.1), MAIN, [x, 3.12, z * 1.1]));
}

function flanks(c: Coach): void {
  c.shut("side", [
    [1.55, 1.12, 0.12],
    [1.55, 3.0],
    [-1.55, 3.06],
    [-1.55, 1.12, 0.12],
  ]);
  // The second paint, all along below the crease, and the number on it.
  c.panel(
    "side",
    [
      [2.0, 1.2],
      [-1.9, 1.2],
      [-1.9, 1.5],
      [2.0, 1.5],
    ],
    TRIM,
    { lift: 0.03, da: 1.2 }
  );
  c.panel("side", square(0, 2.2, 1.3, 1.1, 0.12), 0xf6f4ea, { lift: 0.035 });
  // A seven, the right way round on both sides.
  for (const [where, k] of [
    ["right", 1],
    ["left", -1],
  ] as const)
    for (const bar of [
      [
        [-0.32, 2.42],
        [0.32, 2.42],
        [0.32, 2.6],
        [-0.32, 2.6],
      ],
      [
        [-0.14, 1.8],
        [0.08, 1.8],
        [0.32, 2.46],
        [0.1, 2.46],
      ],
    ])
      c.panel(
        where,
        bar.map(([x, y]): Corner => [x * k, y]),
        BLACK,
        { lift: 0.09, deep: 0 }
      );
  c.panel("side", square(-1.15, 2.72, 0.46, 0.12, 0.03), BLACK, { lift: 0.07 });
  c.both((z) => {
    for (const x of [F - 1.42, R - 1.42])
      c.s.add(
        chip(0.07, 0.95, 0.95),
        TRIM,
        [x, 0.78, z * 2.45],
        1,
        [0, 0, -0.1]
      );
  });
  mirror(c.s, [1.2, 3.42, 2.6], MAIN, 0.95);
}

function tail(c: Coach): void {
  const { s } = c;
  c.panel("rear", square(0, 2.45, 5.0, 0.72, 0.08), BLACK, { lift: 0.03 });
  const lamp = square(1.92, 2.45, 0.98, 0.56);
  c.panel("rear", lamp, LIGHT.tail, { isBoth: true, lift: 0.09, to: c.tail });
  c.panel("rear", lamp, LIGHT.brake, { isBoth: true, lift: 0.12, to: c.brake });
  c.panel("rear", square(1.92, 2.62, 0.98, 0.14, 0), LIGHT.amber, {
    isBoth: true,
    lift: 0.13,
    to: c.tail,
  });
  numberPlate(s, [-5.46, 2.45, 0], -1);
  c.panel("rear", square(0, 1.5, 5.1, 0.55, 0.1), BLACK, {
    lift: 0.09,
    deep: 0.2,
  });
  tip(s, [-5.45, 1.08, 1.5], 0.24);
  // The wing at the top of the back window.
  s.add(
    blade(1.15, 2.35, 0.2, -0.12, 0.05),
    MAIN,
    [-4.55, 4.72, 0],
    1,
    [0, 0, -0.1]
  );
  s.add(blade(0.5, 2.2, 0.14, -0.1), TRIM, [-5.0, 3.42, 0], 1, [0, 0, -0.2]);
  // Air for whoever is inside.
  s.add(rbox(0.9, 0.3, 0.9, 0.1), MAIN, [-0.7, 4.68, 0]);
  s.add(chip(0.06, 0.16, 0.7), BLACK, [-0.24, 4.7, 0]);
  s.bar([-3.2, 4.55, 1.2], [-3.9, 5.75, 1.2], 0.03, BLACK, 4);
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -4.6, 1.5, 2.36, 1.02, 3.0);
  dash(s, 1.15, 2.85, 2.2, SEAT, 0.7);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(s, [SEAT[0] - 0.3, 1.55, z], 0xb5281e, 1, 0x1d2023);
  // A roll cage.
  for (const x of [-1.9, -3.6]) {
    c.both((z) =>
      s.bar([x, 1.1, z * 2.1], [x, 4.25, z * 1.95], 0.07, 0xd8dee2, 5)
    );
    s.bar([x, 4.28, -1.95], [x, 4.28, 1.95], 0.07, 0xd8dee2, 5);
  }
  s.bar([-1.9, 4.2, -1.95], [-3.6, 1.2, 1.95], 0.07, 0xd8dee2, 5);
}

export const RALLY: CarSpec = {
  id: "rally",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.56, r: 1.14, w: 0.96, isFront: true },
    { x: F, z: -2.56, r: 1.14, w: 0.96, isFront: true },
    { x: R, z: 2.58, r: 1.14, w: 0.96, isFront: false },
    { x: R, z: -2.58, r: 1.14, w: 0.96, isFront: false },
  ],
  seat: { at: SEAT, size: 0.74 },
  roof: [-2, 4.62, 0],
  back: [-4.1, 4.66, 0],
  nose: [5.85, 1.45, 0],
  lamps: [],
  pipes: [[-5.6, 1.08, 1.5]],
};
