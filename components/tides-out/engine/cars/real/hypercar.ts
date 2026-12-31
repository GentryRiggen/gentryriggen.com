import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { chip, MAIN, rbox, TRIM, type Corner } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import { blade, dash, numberPlate, seat, tip, tub } from "./fittings";

/** A drop of water with wheels: one bubble of glass, a fin down its back,
 *  tunnels through its hips, and a tail with nearly nothing in it. */

const [F, R] = [4.15, -3.85];
const SEAT: At = [0.45, 0.85, -0.92];

function build(): CarModel {
  const c = new Coach({
    nose: 6.0,
    tail: -6.3,
    axles: [F, R],
    arch: [1.27, 1.08],
    rearArch: [1.36, 1.16],
    half: [
      [6.0, 2.1],
      [5.5, 2.7],
      [4.3, 3.04],
      [2.4, 2.74],
      [0.6, 2.66],
      [-1.6, 2.98],
      [-3.8, 3.2],
      [-5.4, 2.98],
      [-6.3, 2.6],
    ],
    sill: [
      [6.0, 0.6],
      [0, 0.56],
      [-4.9, 0.8],
      [-6.3, 1.5],
    ],
    belt: [
      [6.0, 1.3],
      [5.2, 2.05],
      [4.2, 2.52],
      [2.6, 2.12],
      [0.8, 2.02],
      [-1.4, 2.46],
      [-3.5, 3.0],
      [-5, 2.86],
      [-6.3, 2.5],
    ],
    deck: [
      [6.0, 1.36],
      [4.6, 1.82],
      [3, 2.3],
      [0, 2.5],
      [-3, 2.86],
      [-5, 2.62],
      [-6.3, 2.36],
    ],
    side: [
      [0, 0.1],
      [0.12, 0],
      [0.34, 0.14],
      [0.66, 0.02],
      [0.86, 0.04],
      [1, 0.3],
    ],
    crown: 2.2,
    prow: [
      [0.6, 0.42],
      [0.85, 0.3],
      [1.3, 0.0],
    ],
    stern: [
      [1.2, -0.7],
      [1.9, -0.05],
      [2.5, 0.2],
    ],
    bow: [0.85, 0.12],
    flare: [0.1, 0.12, 0.9],
    ribs: [2.1, 1.2, 0.2, -0.8, -1.05, -1.3, -1.45, -1.6, -1.8, -2.05, -2.3],
    across: [0.97, 0.86, 0.5, 0.36, 0.2],
  });
  c.cabin({
    rail: [
      [3.75, 2.02],
      [2.4, 2.98],
      [1.1, 3.58],
      [-0.1, 3.72],
      [-1.5, 3.56],
      [-3.0, 3.14],
      [-4.8, 2.66],
    ],
    top: [3, 4],
    base: [
      [3.75, 1.9],
      [1.8, 2.3],
      [0, 2.35],
      [-2.4, 2.1],
      [-4.8, 1.75],
    ],
    lean: 0.4,
    bend: 0.14,
    crown: 0.16,
    bow: [0.7, 0.05],
    windows: [
      [
        [2.55, 2.42, 0.2],
        [1.35, 3.36, 0.4],
        [0.05, 3.52, 0.3],
        [-1.15, 3.36, 0.3],
        [-1.35, 2.62, 0.25],
        [0.6, 2.4, 0.3],
      ],
    ],
    front: [
      [-0.93, 0.08, 0.14],
      [0.93, 0.08, 0.14],
      [0.92, 0.97, 0.14],
      [-0.92, 0.97, 0.14],
    ],
    pillars: BLACK,
    roof: BLACK,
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
  // Two tunnels, one each side of a keel.
  c.panel(
    "front",
    [
      [0.32, 0.72, 0.08],
      [1.95, 0.78, 0.14],
      [1.9, 1.12, 0.2],
      [0.42, 1.02, 0.1],
    ],
    BLACK,
    { isBoth: true, lift: 0.02 }
  );
  s.add(blade(0.95, 2.45, 0.12, 0.05, 0.9), TRIM, [6.9, 0.52, 0]);
  // Four small lamps in a row down each wing.
  for (let i = 0; i < 4; i += 1) {
    const [x, z] = [5.42 - i * 0.27, 1.72 + i * 0.22];
    c.panel(
      "top",
      [
        [x + 0.13, z - 0.24, 0.02],
        [x + 0.05, z + 0.16, 0.02],
        [x - 0.1, z + 0.2, 0.02],
        [x - 0.02, z - 0.2, 0.02],
      ],
      0xffffff,
      { isBoth: true, lift: 0.05, da: 0.3, db: 0.3, to: c.head }
    );
  }
  // The second paint runs up the middle of the lid to the glass.
  c.panel(
    "top",
    [
      [5.85, -0.2, 0.05],
      [5.85, 0.2, 0.05],
      [3.8, 0.85, 0.1],
      [3.8, -0.85, 0.1],
    ],
    TRIM,
    { lift: 0.03, da: 0.4, db: 0.3 }
  );
  c.panel(
    "top",
    [
      [4.75, 0.85, 0.1],
      [4.4, 1.6, 0.15],
      [3.75, 1.72, 0.15],
      [4.2, 0.98, 0.1],
    ],
    BLACK,
    { isBoth: true, lift: 0.02, da: 0.25, db: 0.25 }
  );
  numberPlate(s, [6.98, 1.02, 0], 1, -0.4, 0.8);
}

function flanks(c: Coach): void {
  const { s } = c;
  c.shut("side", [
    [2.55, 0.9, 0.3],
    [2.75, 1.7, 0.3],
    [2.3, 2.1],
    [-0.75, 2.24],
    [-1.05, 1.4, 0.4],
    [-0.7, 0.9, 0.3],
  ]);
  // A blade of second paint sweeping up from the sill to the hip.
  c.panel(
    "side",
    [
      [2.6, 0.68, 0.04],
      [-0.9, 0.72, 0.2],
      [-1.75, 1.5, 0.4],
      [-1.62, 2.42, 0.1],
      [-1.38, 2.42, 0.1],
      [-1.32, 1.6, 0.4],
      [-0.8, 1.0, 0.3],
      [2.6, 0.86, 0.04],
    ],
    TRIM,
    { lift: 0.09, deep: 0.18, da: 0.16, db: 0.2 }
  );
  c.panel(
    "side",
    [
      [-1.85, 1.3, 0.15],
      [-2.45, 1.75, 0.15],
      [-2.25, 2.5, 0.2],
      [-1.8, 2.42, 0.15],
    ],
    BLACK,
    { lift: 0.03, da: 0.25 }
  );
  // Little cameras instead of mirrors.
  c.both((z) => {
    s.bar([2.35, 2.3, z * 2.3], [2.15, 2.56, z * 2.95], 0.05, BLACK, 5);
    s.add(rbox(0.42, 0.17, 0.2, 0.07), TRIM, [2.1, 2.58, z * 2.98]);
  });
}

function tail(c: Coach): void {
  const { s } = c;
  // A scoop on the roof, a fin behind it, the engine's ribs either side.
  s.add(rbox(1.0, 0.34, 0.95, 0.15), MAIN, [-0.75, 3.92, 0], 1, [0, 0, -0.08]);
  s.add(chip(0.06, 0.2, 0.72), BLACK, [-0.24, 3.94, 0]);
  const fin: At[] = [
    [-1.1, 3.98, 0],
    [-3.2, 3.62, 0],
    [-5.2, 3.35, 0],
  ];
  for (let i = 0; i + 1 < fin.length; i += 1)
    s.bar(fin[i], fin[i + 1], 0.05, MAIN, 6);
  s.add(chip(2.2, 0.62, 0.07), MAIN, [-2.15, 3.52, 0], 1, [0, 0, 0.17]);
  s.add(chip(2.1, 0.66, 0.07), MAIN, [-4.2, 3.12, 0], 1, [0, 0, 0.13]);
  for (let i = 0; i < 5; i += 1)
    c.both((z) =>
      s.add(
        chip(0.12, 0.08, 0.75 - i * 0.07),
        COAL,
        [-2.3 - i * 0.38, 3.52 - i * 0.12, z * 0.62],
        1,
        [0, 0, 0.3]
      )
    );
  // An open back: dark, a thread of light, and a big diffuser.
  c.panel(
    "rear",
    [
      [-2.3, 1.62, 0.2],
      [2.3, 1.62, 0.2],
      [2.45, 2.32, 0.15],
      [-2.45, 2.32, 0.15],
    ],
    BLACK,
    { lift: 0.02 }
  );
  const thread: Corner[] = [
    [-2.38, 2.08, 0.03],
    [2.38, 2.08, 0.03],
    [2.42, 2.2, 0.03],
    [-2.42, 2.2, 0.03],
  ];
  c.panel("rear", thread, LIGHT.tail, { lift: 0.06, to: c.tail });
  c.panel("rear", thread, LIGHT.brake, { lift: 0.09, to: c.brake });
  c.panel("rear", oblong(2.05, 1.86, 0.5, 0.12, 0.03), LIGHT.brake, {
    isBoth: true,
    lift: 0.06,
    to: c.brake,
  });
  s.add(chip(1.6, 0.1, 4.6), BLACK, [-5.75, 1.05, 0], 1, [0, 0, -0.32]);
  for (const z of [-1.9, -1.2, -0.5, 0.5, 1.2, 1.9])
    s.add(chip(1.5, 0.52, 0.07), TRIM, [-5.85, 1.0, z], 1, [0, 0, -0.32]);
  for (const [y, z] of [
    [1.78, 0.32],
    [1.78, -0.32],
  ])
    tip(s, [-6.45, y, z], 0.21, 0x6d777e, 0.5);
  numberPlate(s, [-6.72, 1.38, 0], -1, 0, 0.9);
  // The wing: as wide as she is, on two swan necks.
  s.add(
    blade(1.0, 2.95, 0.15, 0.12, 0.15),
    TRIM,
    [-5.95, 3.62, 0],
    1,
    [0, 0, -0.1]
  );
  c.both((z) => {
    s.add(chip(0.7, 0.8, 0.1), BLACK, [-5.65, 3.12, z * 1.5], 1, [0, 0, 0.35]);
    s.add(chip(1.0, 0.42, 0.07), MAIN, [-6.08, 3.72, z * 2.95]);
  });
}

function inside(c: Coach): void {
  tub(c.s, -1.3, 3.2, 2.02, 0.7, 2.15);
  dash(c.s, 2.7, 1.95, 1.8, SEAT, 0.56);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(c.s, [SEAT[0] - 0.25, 0.9, z], 0x2a2d31, 0.84);
}

export const HYPERCAR: CarSpec = {
  id: "hypercar",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.5, r: 1.1, w: 0.98, isFront: true },
    { x: F, z: -2.5, r: 1.1, w: 0.98, isFront: true },
    { x: R, z: 2.56, r: 1.17, w: 1.22, isFront: false },
    { x: R, z: -2.56, r: 1.17, w: 1.22, isFront: false },
  ],
  seat: { at: SEAT, size: 0.56 },
  roof: [0.2, 3.86, 0],
  back: [-4.7, 3.4, 0],
  nose: [6.85, 0.95, 0],
  lamps: [],
  pipes: [
    [-6.75, 1.78, 0.32],
    [-6.75, 1.78, -0.32],
  ],
};
