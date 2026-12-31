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
  tube,
} from "./fittings";

/** Late sixties: a mile of bonnet, a short boot, hips, and a scoop. */

const [F, R] = [3.7, -3.55];
const SEAT: At = [-1.05, 1.15, -1.1];

function build(): CarModel {
  const c = new Coach({
    nose: 6.3,
    tail: -6.1,
    axles: [F, R],
    arch: [1.24, 1.12],
    rearArch: [1.3, 1.16],
    half: [
      [6.3, 2.78],
      [5.9, 2.92],
      [3, 3.02],
      [-0.5, 2.95],
      [-3, 3.1],
      [-5.4, 2.95],
      [-6.1, 2.75],
    ],
    sill: [
      [6.3, 0.98],
      [5, 0.82],
      [0, 0.78],
      [-5, 0.9],
      [-6.1, 1.12],
    ],
    belt: [
      [6.3, 2.62],
      [4, 2.78],
      [1, 2.78],
      [-1.4, 2.74],
      [-3, 3.02],
      [-5, 3.02],
      [-6.1, 2.86],
    ],
    deck: [
      [6.3, 2.7],
      [3, 2.96],
      [1.4, 2.98],
      [-1, 2.98],
      [-4, 3.1],
      [-6.1, 2.95],
    ],
    side: [
      [0, 0.22],
      [0.2, 0.06],
      [0.62, 0],
      [0.7, 0.07],
      [0.9, 0.06],
      [1, 0.2],
    ],
    crown: 4,
    prow: [
      [0.9, -0.25],
      [1.4, -0.06],
      [2.1, 0.06],
      [2.7, 0.14],
    ],
    stern: [
      [1, -0.3],
      [1.7, 0],
      [2.4, 0.06],
      [2.95, 0.2],
    ],
    bow: [0.34, 0.16],
    flare: [0.05, 0.1, 0.7],
    hump: (x, t) =>
      x > 1.9 && x < 6 && t < 0.3
        ? 0.1 * Math.min(1, (6 - x) * 0.8, (x - 1.9) * 3)
        : 0,
    across: [0.97, 0.86, 0.6, 0.34, 0.26],
  });
  c.cabin({
    rail: [
      [1.55, 2.76],
      [0.35, 3.72],
      [-0.35, 4.05],
      [-1.8, 4.05],
      [-2.6, 3.82],
      [-4.5, 3.02],
    ],
    top: [2, 4],
    base: [
      [1.55, 2.62],
      [-1.5, 2.62],
      [-4.5, 2.4],
    ],
    lean: 0.34,
    bend: 0.08,
    crown: 0.12,
    bow: [0.5, 0.2],
    windows: [
      [
        [0.98, 2.94, 0.1],
        [-0.32, 3.86, 0.2],
        [-1.5, 3.88, 0.06],
        [-1.5, 2.92, 0.06],
      ],
      [
        [-1.66, 2.94, 0.06],
        [-1.66, 3.86, 0.08],
        [-1.95, 3.82, 0.15],
        [-2.85, 3.16, 0.1],
      ],
    ],
    front: [
      [-0.93, 0.08, 0.1],
      [0.93, 0.08, 0.1],
      [0.91, 0.95, 0.1],
      [-0.91, 0.95, 0.1],
    ],
    rear: [
      [-0.8, 0.12, 0.12],
      [0.8, 0.12, 0.12],
      [0.76, 0.88, 0.12],
      [-0.76, 0.88, 0.12],
    ],
  });
  c.shell().house();
  nose(c);
  flanks(c);
  tail(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  // One wide mouth, slatted, the lamps inside it at the ends.
  c.panel(
    "front",
    [
      [-2.62, 1.68, 0.12],
      [2.62, 1.68, 0.12],
      [2.62, 2.5, 0.16],
      [-2.62, 2.5, 0.16],
    ],
    BLACK,
    { lift: 0.03 }
  );
  for (let i = 0; i < 5; i += 1)
    c.panel(
      "front",
      [
        [-1.45, 1.78 + i * 0.15],
        [1.45, 1.78 + i * 0.15],
        [1.45, 1.83 + i * 0.15],
        [-1.45, 1.83 + i * 0.15],
      ],
      CHROME,
      { lift: 0.08, da: 0.7 }
    );
  for (const [z, x] of [
    [2.24, 6.52],
    [1.72, 6.62],
  ])
    c.both((side) => {
      s.within([x, 2.09, side * z], [0, 0, -Math.PI / 2], () => {
        s.add(ring(0.3), CHROME);
      });
      c.head.add(lens(0.235), 0xfff6dc, [x + 0.02, 2.09, side * z]);
    });
  // Chrome bumper wrapped round the corners, plate and valance under it.
  s.add(
    tube(
      [
        [5.35, 1.4, -3.02],
        [6.2, 1.4, -2.88],
        [6.62, 1.4, -1.9],
        [6.8, 1.4, 0],
        [6.62, 1.4, 1.9],
        [6.2, 1.4, 2.88],
        [5.35, 1.4, 3.02],
      ],
      0.17,
      18,
      6
    ),
    CHROME
  );
  numberPlate(s, [6.94, 1.2, 0], 1, 0, 1.1);
  c.both((z) =>
    c.tail.add(chip(0.06, 0.16, 0.5), LIGHT.amber, [6.32, 1.12, z * 1.9])
  );
  // Bonnet, with a scoop standing out of it.
  c.line("top", [
    [6.0, -2.2],
    [6.05, 0],
    [6.0, 2.2],
  ]);
  for (const z of [1, -1])
    c.line("top", [
      [6.0, 2.2 * z],
      [5.6, 2.42 * z],
      [2.0, 2.42 * z],
    ]);
  s.add(rbox(2.1, 0.42, 1.5, 0.16), MAIN, [3.6, 3.14, 0], 1, [0, 0, 0.05]);
  s.add(chip(0.1, 0.22, 1.24), BLACK, [4.64, 3.12, 0]);
}

function flanks(c: Coach): void {
  const door: Corner[] = [
    [1.5, 0.98, 0.15],
    [1.5, 2.74],
    [-1.6, 2.72],
    [-1.6, 0.98, 0.15],
  ];
  c.shut("side", door);
  c.line("side", [
    [5.9, 1.55],
    [4.98, 1.55],
  ]);
  // A thin chrome line along the sill and round the arches.
  c.line(
    "side",
    [
      [2.4, 0.92],
      [-2.2, 0.92],
    ],
    { wide: 0.1, paint: 0xc9d3da, lift: 0.03 }
  );
  c.panel(
    "side",
    [
      [-0.95, 2.4, 0.04],
      [-1.45, 2.4, 0.04],
      [-1.45, 2.5, 0.04],
      [-0.95, 2.5, 0.04],
    ],
    CHROME,
    { lift: 0.09 }
  );
  mirror(c.s, [1.05, 3.14, 2.66], CHROME, 0.85);
}

function tail(c: Coach): void {
  const { s } = c;
  c.panel(
    "rear",
    [
      [-2.6, 1.78, 0.1],
      [2.6, 1.78, 0.1],
      [2.6, 2.56, 0.1],
      [-2.6, 2.56, 0.1],
    ],
    BLACK,
    { lift: 0.03 }
  );
  // Three tall lamps a side.
  for (let i = 0; i < 3; i += 1) {
    const z = 1.02 + i * 0.54;
    const lamp: Corner[] = [
      [z, 1.9, 0.06],
      [z + 0.4, 1.9, 0.06],
      [z + 0.4, 2.44, 0.06],
      [z, 2.44, 0.06],
    ];
    c.panel("rear", lamp, LIGHT.tail, { isBoth: true, lift: 0.08, to: c.tail });
    c.panel("rear", lamp, LIGHT.brake, {
      isBoth: true,
      lift: 0.11,
      to: c.brake,
    });
  }
  numberPlate(s, [-6.42, 2.16, 0], -1, 0, 1.1);
  s.add(
    tube(
      [
        [-5.4, 1.45, -3.02],
        [-6.1, 1.45, -2.88],
        [-6.42, 1.45, -1.8],
        [-6.5, 1.45, 0],
        [-6.42, 1.45, 1.8],
        [-6.1, 1.45, 2.88],
        [-5.4, 1.45, 3.02],
      ],
      0.17,
      16,
      6
    ),
    CHROME
  );
  for (const z of [-1.75, -1.4, 1.4, 1.75]) tip(s, [-6.25, 0.98, z], 0.16);
  c.shut("top", [
    [-4.75, -2.3, 0.2],
    [-4.75, 2.3, 0.2],
    [-5.95, 2.3, 0.2],
    [-5.95, -2.3, 0.2],
  ]);
  s.add(blade(0.55, 2.6, 0.2, -0.1), TRIM, [-5.9, 3.06, 0], 1, [0, 0, -0.25]);
}

function inside(c: Coach): void {
  tub(c.s, -2.9, 1.3, 2.4, 0.9, 2.72);
  dash(c.s, 1.0, 2.55, 2.3, SEAT, 0.66);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(c.s, [SEAT[0] - 0.3, 1.25, z], COAL, 0.92, 0x4a5056);
  c.s.add(rbox(1, 0.5, 3.8, 0.16), COAL, [-2.5, 1.5, 0]);
  c.s.add(rbox(0.4, 1.3, 3.8, 0.16), COAL, [-3, 2.1, 0], 1, [0, 0, 0.2]);
}

export const MUSCLE: CarSpec = {
  id: "muscle",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.52, r: 1.1, w: 0.86, isFront: true },
    { x: F, z: -2.52, r: 1.1, w: 0.86, isFront: true },
    { x: R, z: 2.5, r: 1.15, w: 1.08, isFront: false },
    { x: R, z: -2.5, r: 1.15, w: 1.08, isFront: false },
  ],
  seat: { at: SEAT, size: 0.64 },
  roof: [-1.1, 4.17, 0],
  back: [-5.2, 3.1, 0],
  nose: [6.9, 1.4, 0],
  lamps: [],
  pipes: [
    [-6.4, 0.98, 1.57],
    [-6.4, 0.98, -1.57],
  ],
};
