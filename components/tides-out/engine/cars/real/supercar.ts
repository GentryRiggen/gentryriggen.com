import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { chip, MAIN, rbox, TRIM, type Corner } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT } from "./coach";
import { blade, dash, mirror, numberPlate, seat, tip, tub } from "./fittings";

/** A mid-engined wedge: nose on the floor, engine under glass behind you. */

const [F, R] = [3.95, -3.72];
const SEAT: At = [-0.35, 0.95, -1.02];

function build(): CarModel {
  const c = new Coach({
    nose: 6.15,
    tail: -6.05,
    axles: [F, R],
    arch: [1.26, 1.08],
    rearArch: [1.34, 1.14],
    half: [
      [6.15, 2.45],
      [5.7, 2.78],
      [4.4, 2.98],
      [1.6, 2.92],
      [-0.6, 2.95],
      [-3, 3.12],
      [-4.8, 3.1],
      [-6.05, 2.72],
    ],
    sill: [
      [6.15, 0.62],
      [4.9, 0.6],
      [0, 0.62],
      [-4.9, 0.85],
      [-6.05, 1.2],
    ],
    belt: [
      [6.15, 1.42],
      [5.4, 1.98],
      [4.2, 2.52],
      [2.8, 2.42],
      [0.5, 2.46],
      [-1.6, 2.7],
      [-3.4, 3.04],
      [-5, 2.98],
      [-6.05, 2.72],
    ],
    deck: [
      [6.15, 1.5],
      [4.6, 2.02],
      [2.6, 2.6],
      [0, 2.7],
      [-3, 3.02],
      [-5, 2.98],
      [-6.05, 2.78],
    ],
    side: [
      [0, 0.12],
      [0.14, 0],
      [0.3, 0.1],
      [0.62, 0],
      [0.86, 0.06],
      [1, 0.26],
    ],
    crown: 2.6,
    prow: [
      [0.6, 0.22],
      [0.85, 0.18],
      [1.2, 0.02],
      [1.6, -0.35],
    ],
    stern: [
      [0.9, -0.55],
      [1.5, -0.1],
      [2.2, 0.05],
      [2.8, 0.22],
    ],
    bow: [0.62, 0.3],
    flare: [0.1, 0.14, 0.9],
    ribs: [2.2, 1.2, 0.2, -0.8, -1.7],
  });
  c.cabin({
    rail: [
      [3.0, 2.42],
      [1.7, 3.18],
      [0.35, 3.78],
      [-0.9, 3.86],
      [-2.1, 3.66],
      [-4.5, 3.02],
    ],
    top: [2, 4],
    base: [
      [3, 2.35],
      [0, 2.5],
      [-2, 2.45],
      [-4.5, 1.9],
    ],
    lean: 0.36,
    bend: 0.1,
    crown: 0.14,
    bow: [0.75, 0.1],
    windows: [
      [
        [2.2, 2.56, 0.12],
        [0.35, 3.62, 0.3],
        [-0.85, 3.66, 0.2],
        [-1.05, 2.78, 0.12],
      ],
      [
        [-1.3, 2.86, 0.1],
        [-1.12, 3.6, 0.12],
        [-2.3, 3.32, 0.1],
        [-2.5, 3.02, 0.1],
      ],
    ],
    front: [
      [-0.9, 0.05, 0.1],
      [0.9, 0.05, 0.1],
      [0.88, 0.95, 0.1],
      [-0.88, 0.95, 0.1],
    ],
    rear: [
      [-0.8, 0.14, 0.1],
      [0.8, 0.14, 0.1],
      [0.8, 0.9, 0.1],
      [-0.8, 0.9, 0.1],
    ],
    pillars: MAIN,
  });
  c.shell().house();
  nose(c);
  flanks(c);
  tail(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  // Two big mouths with a blade between them, and a splitter under it all.
  c.panel(
    "front",
    [
      [0.55, 0.74, 0.08],
      [2.1, 0.8, 0.12],
      [2.18, 1.2, 0.15],
      [0.95, 1.1, 0.15],
    ],
    BLACK,
    { isBoth: true, lift: 0.02 }
  );
  c.panel(
    "front",
    [
      [-0.5, 0.72, 0.05],
      [0.5, 0.72, 0.05],
      [0.75, 1.06, 0.05],
      [-0.75, 1.06, 0.05],
    ],
    COAL,
    { lift: 0.02 }
  );
  c.panel(
    "front",
    [
      [0.75, 0.9, 0.02],
      [2.12, 1, 0.02],
      [2.12, 1.06, 0.02],
      [0.78, 0.96, 0.02],
    ],
    TRIM,
    { isBoth: true, lift: 0.08 }
  );
  c.s.add(blade(0.8, 2.5, 0.12, 0, 0.55), TRIM, [6.6, 0.55, 0]);
  // Long lamps swept back over the wings, with a bright line in each.
  c.panel(
    "top",
    [
      [5.75, 1.25, 0.1],
      [5.55, 2.22, 0.15],
      [4.55, 2.62, 0.1],
      [4.9, 2.0, 0.2],
    ],
    BLACK,
    { isBoth: true, lift: 0.02, da: 0.25, db: 0.25 }
  );
  c.panel(
    "top",
    [
      [5.62, 1.45, 0.04],
      [5.47, 2.1, 0.05],
      [4.85, 2.4, 0.04],
      [5.33, 2.02, 0.05],
      [5.48, 1.45, 0.04],
    ],
    0xffffff,
    { isBoth: true, lift: 0.05, da: 0.2, db: 0.25, to: c.head }
  );
  // The lid, and the two dips that let the air out.
  c.line("top", [
    [5.35, -1.15],
    [5.45, 0],
    [5.35, 1.15],
  ]);
  for (const z of [1, -1])
    c.line("top", [
      [5.35, 1.15 * z],
      [4.4, 1.62 * z],
      [3.1, 1.75 * z],
    ]);
  c.panel(
    "top",
    [
      [4.5, 0.55, 0.1],
      [4.25, 1.5, 0.15],
      [3.75, 1.55, 0.12],
      [4.15, 0.62, 0.1],
    ],
    BLACK,
    { isBoth: true, lift: 0.02, da: 0.3 }
  );
  numberPlate(c.s, [6.86, 1.12, 0], 1, -0.2, 0.95);
}

function flanks(c: Coach): void {
  const door: Corner[] = [
    [2.35, 0.95, 0.25],
    [2.5, 1.9, 0.3],
    [2.15, 2.4],
    [-0.95, 2.52],
    [-1.25, 1.6, 0.4],
    [-0.85, 0.95, 0.25],
  ];
  c.shut("side", door);
  // The big intake behind the door, deep and dark, a blade through it.
  c.panel(
    "side",
    [
      [-0.95, 1.12, 0.12],
      [-2.2, 1.35, 0.2],
      [-2.05, 2.45, 0.2],
      [-1.28, 2.32, 0.2],
    ],
    BLACK,
    { da: 0.25 }
  );
  c.panel(
    "side",
    [
      [-1.05, 1.5, 0.02],
      [-2.16, 1.7, 0.02],
      [-2.14, 1.8, 0.02],
      [-1.1, 1.62, 0.02],
    ],
    TRIM,
    { lift: 0.1 }
  );
  c.panel(
    "side",
    [
      [2.5, 0.62, 0.03],
      [-2.2, 0.68, 0.03],
      [-2.2, 0.86, 0.03],
      [2.5, 0.78, 0.03],
    ],
    TRIM,
    { lift: 0.1, deep: 0.2, da: 1.2 }
  );
  // A slim handle that sits in the metal.
  c.panel(
    "side",
    [
      [-0.35, 2.12, 0.05],
      [-0.95, 2.16, 0.05],
      [-0.95, 2.26, 0.05],
      [-0.35, 2.22, 0.05],
    ],
    BLACK
  );
  mirror(c.s, [2.05, 2.86, 2.62], MAIN);
}

function tail(c: Coach): void {
  // The engine, under slats you can see through.
  for (let i = 0; i < 4; i += 1) {
    const x = -3.0 - i * 0.42;
    const y = 3.62 - i * 0.12;
    c.s.add(chip(0.3, 0.06, 2.5 - i * 0.22), BLACK, [x, y, 0], 1, [0, 0, 0.1]);
  }
  // One bar of light right across, on a black back.
  c.panel(
    "rear",
    [
      [-2.5, 1.95, 0.15],
      [2.5, 1.95, 0.15],
      [2.5, 2.5, 0.2],
      [-2.5, 2.5, 0.2],
    ],
    BLACK,
    { lift: 0.02 }
  );
  const lamp: Corner[] = [
    [0.8, 2.2, 0.03],
    [2.35, 2.1, 0.05],
    [2.35, 2.36, 0.05],
    [0.8, 2.32, 0.03],
  ];
  c.panel("rear", lamp, LIGHT.tail, { isBoth: true, lift: 0.05, to: c.tail });
  c.panel("rear", lamp, LIGHT.brake, { isBoth: true, lift: 0.08, to: c.brake });
  c.panel(
    "rear",
    [
      [-0.8, 2.25],
      [0.8, 2.25],
      [0.8, 2.29],
      [-0.8, 2.29],
    ],
    LIGHT.tail,
    { lift: 0.05, to: c.tail }
  );
  // Slats and the diffuser's fins under it.
  c.panel(
    "rear",
    [
      [-2.2, 1.22, 0.1],
      [2.2, 1.22, 0.1],
      [2.35, 1.74, 0.2],
      [-2.35, 1.74, 0.2],
    ],
    COAL,
    { lift: 0.02 }
  );
  for (const z of [-1.5, -0.9, 0.9, 1.5])
    c.s.add(chip(1.0, 0.5, 0.07), TRIM, [-5.7, 0.98, z], 1, [0, 0, -0.2]);
  c.s.add(chip(1.1, 0.1, 4.3), BLACK, [-5.6, 0.95, 0], 1, [0, 0, -0.2]);
  for (const z of [-0.42, 0.42])
    tip(c.s, [-6.12, 1.4, z], 0.23, undefined, 0.5);
  numberPlate(c.s, [-6.46, 1.86, 0], -1, 0.05);
  // A low wing growing out of the back.
  c.s.add(
    blade(0.95, 2.85, 0.14, -0.22, 0.05),
    MAIN,
    [-5.85, 3.42, 0],
    1,
    [0, 0, -0.12]
  );
  c.both((z) =>
    c.s.add(
      chip(0.6, 0.55, 0.1),
      BLACK,
      [-5.5, 3.02, z * 1.6],
      1,
      [0, 0, -0.25]
    )
  );
  c.line("top", [
    [-5.45, -2.5],
    [-5.5, 0],
    [-5.45, 2.5],
  ]);
}

function inside(c: Coach): void {
  tub(c.s, -1.9, 2.6, 2.2, 0.72, 2.5);
  dash(c.s, 2.25, 2.25, 2.1, SEAT, 0.6);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(c.s, [SEAT[0] - 0.25, 1.0, z], 0x9a2f22, 0.92, 0x2a2d31);
  // The engine itself.
  c.s.add(rbox(1.8, 0.5, 1.5, 0.12), COAL, [-3.2, 3.0, 0]);
  c.both((z) =>
    c.s.add(rbox(1.6, 0.18, 0.4, 0.08), 0xb8321f, [-3.2, 3.3, z * 0.42])
  );
}

export const SUPERCAR: CarSpec = {
  id: "supercar",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.46, r: 1.08, w: 0.95, isFront: true },
    { x: F, z: -2.46, r: 1.08, w: 0.95, isFront: true },
    { x: R, z: 2.5, r: 1.14, w: 1.15, isFront: false },
    { x: R, z: -2.5, r: 1.14, w: 1.15, isFront: false },
  ],
  seat: { at: SEAT, size: 0.6 },
  roof: [-0.3, 3.95, 0],
  back: [-4.9, 3.1, 0],
  nose: [6.7, 1.05, 0],
  lamps: [],
  pipes: [
    [-6.4, 1.3, 0.42],
    [-6.4, 1.3, -0.42],
  ],
};
