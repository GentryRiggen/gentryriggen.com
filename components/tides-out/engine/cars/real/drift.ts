import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { chip, MAIN, rbox, STEEL, TRIM } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import {
  blade,
  dash,
  lens,
  mirror,
  numberPlate,
  seat,
  tip,
  tub,
} from "./fittings";

/** A nineties coupe that lives sideways: bolted-on arches, a cooler behind
 *  the bumper, a wing on stilts and one enormous exhaust. */

const [F, R] = [3.65, -3.35];
const SEAT: At = [-0.75, 1.0, -1.06];

function build(): CarModel {
  const c = new Coach({
    nose: 5.95,
    tail: -5.85,
    axles: [F, R],
    arch: [1.26, 1.1],
    rearArch: [1.28, 1.12],
    half: [
      [5.95, 2.4],
      [5.4, 2.68],
      [4.2, 2.78],
      [0, 2.74],
      [-4.8, 2.74],
      [-5.85, 2.52],
    ],
    sill: [
      [5.95, 0.72],
      [0, 0.62],
      [-5.85, 0.95],
    ],
    belt: [
      [5.95, 2.0],
      [4.6, 2.34],
      [1.6, 2.58],
      [-2, 2.68],
      [-4.4, 2.78],
      [-5.85, 2.68],
    ],
    deck: [
      [5.95, 2.06],
      [4.6, 2.42],
      [1.7, 2.74],
      [-3, 2.8],
      [-5.85, 2.76],
    ],
    side: [
      [0, 0.06],
      [0.14, 0],
      [0.5, 0.06],
      [0.7, 0],
      [0.76, 0.05],
      [1, 0.2],
    ],
    crown: 4,
    prow: [
      [0.7, 0.36],
      [1.2, 0.3],
      [1.6, 0.16],
      [2.1, -0.1],
    ],
    stern: [
      [1, -0.1],
      [1.5, 0.14],
      [2, 0.08],
      [2.8, 0],
    ],
    bow: [0.4, 0.2],
    hump: (x, t) =>
      x > 1.9 && x < 5.4 && t < 0.4
        ? 0.1 * Math.min(1, (5.4 - x) * 0.6, (x - 1.9) * 3)
        : 0,
    across: [0.97, 0.86, 0.62, 0.42, 0.3],
  });
  c.cabin({
    rail: [
      [1.9, 2.55],
      [0.5, 3.62],
      [-0.25, 3.96],
      [-2.1, 3.98],
      [-2.6, 3.82],
      [-4.2, 2.8],
    ],
    top: [2, 3],
    base: [
      [1.9, 2.42],
      [-1.5, 2.45],
      [-4.2, 2.2],
    ],
    lean: 0.32,
    bend: 0.08,
    crown: 0.1,
    bow: [0.5, 0.2],
    windows: [
      [
        [1.28, 2.78, 0.1],
        [-0.2, 3.8, 0.2],
        [-1.45, 3.84, 0.06],
        [-1.45, 2.84, 0.06],
      ],
      [
        [-1.64, 2.85, 0.06],
        [-1.64, 3.83, 0.06],
        [-2.3, 3.78, 0.25],
        [-3.12, 3.0, 0.12],
      ],
    ],
    front: [
      [-0.94, 0.08, 0.1],
      [0.94, 0.08, 0.1],
      [0.92, 0.95, 0.1],
      [-0.92, 0.95, 0.1],
    ],
    rear: [
      [-0.84, 0.12, 0.12],
      [0.84, 0.12, 0.12],
      [0.8, 0.88, 0.12],
      [-0.8, 0.88, 0.12],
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
  // A cooler in a wide mouth, and a duct either side of it.
  c.panel("front", oblong(0, 1.16, 3.1, 0.56, 0.12), BLACK, { lift: 0.02 });
  c.panel("front", oblong(0, 1.15, 2.7, 0.4, 0.04), 0xaab4ba, { lift: 0.05 });
  for (let i = 0; i < 4; i += 1)
    c.panel("front", oblong(0, 1.0 + i * 0.1, 2.7, 0.03, 0), COAL, {
      lift: 0.08,
      deep: 0,
      da: 0.9,
    });
  c.panel(
    "front",
    [
      [1.72, 0.92, 0.08],
      [2.2, 0.98, 0.1],
      [2.2, 1.42, 0.1],
      [1.72, 1.4, 0.08],
    ],
    BLACK,
    { isBoth: true, lift: 0.02 }
  );
  // Slim lamps under a dark brow, two bright eyes in each.
  c.panel(
    "front",
    [
      [0.95, 1.66, 0.06],
      [2.26, 1.62, 0.1],
      [2.24, 1.92, 0.08],
      [0.95, 1.9, 0.06],
    ],
    BLACK,
    { isBoth: true, lift: 0.03 }
  );
  c.both((z) => {
    for (const [k, r] of [
      [1.32, 0.115],
      [1.78, 0.115],
    ]) {
      const [x, y] = c.front.on(z * k, 1.78);
      c.head.add(lens(r, 0.05), 0xffffff, [x + 0.05, y, z * k]);
    }
    c.panel("front", oblong(z * 2.1, 1.77, 0.14, 0.2, 0.03), LIGHT.amber, {
      lift: 0.07,
      to: c.tail,
    });
    // Little fins that hold her nose down.
    for (const y of [1.0, 1.3])
      s.add(chip(0.75, 0.05, 0.36), TRIM, [5.62, y, z * 2.62], 1, [
        0,
        z * 0.25,
        0.2,
      ]);
  });
  s.add(blade(0.8, 2.62, 0.12, 0, 0.35), TRIM, [6.32, 0.62, 0]);
  numberPlate(s, [6.42, 1.62, 0], 1, -0.1, 0.95);
  // Pins and a vent in the lid.
  for (const z of [1, -1])
    c.line("top", [
      [5.5, 1.9 * z],
      [4.6, 2.12 * z],
      [2.0, 2.2 * z],
    ]);
  c.line("top", [
    [5.5, -1.9],
    [5.6, 0],
    [5.5, 1.9],
  ]);
  c.panel(
    "top",
    [
      [4.3, 0.45, 0.08],
      [4.15, 1.45, 0.12],
      [3.3, 1.6, 0.12],
      [3.45, 0.5, 0.08],
    ],
    BLACK,
    { isBoth: true, lift: 0.03 }
  );
  c.panel("top", oblong(5.2, 1.3, 0.16, 0.16, 0.07), STEEL, {
    isBoth: true,
    lift: 0.06,
  });
}

function flanks(c: Coach): void {
  const { s } = c;
  c.shut("side", [
    [1.62, 0.92, 0.15],
    [1.62, 2.56],
    [-1.52, 2.64],
    [-1.62, 1.5, 0.3],
    [-1.4, 0.92, 0.15],
  ]);
  // Arches bolted on over the old ones, bolts and all.
  c.arches(TRIM, 0.36, 0.16);
  // A skirt along the sill.
  c.panel(
    "side",
    [
      [2.05, 0.66, 0.02],
      [-1.78, 0.68, 0.02],
      [-1.78, 0.9, 0.02],
      [2.05, 0.88, 0.02],
    ],
    TRIM,
    { lift: 0.2, deep: 0.3, da: 1.2 }
  );
  c.panel("side", oblong(-1.12, 2.3, 0.46, 0.12, 0.04), BLACK, { lift: 0.07 });
  // Her colours: a slash of second paint from the door to the tail.
  c.panel(
    "side",
    [
      [1.1, 1.18],
      [0.7, 1.18],
      [-0.6, 2.2],
      [-0.2, 2.2],
    ],
    TRIM,
    { lift: 0.06, da: 0.12, db: 0.2 }
  );
  c.panel(
    "side",
    [
      [0.45, 1.18],
      [0.28, 1.18],
      [-1.0, 2.2],
      [-0.83, 2.2],
    ],
    TRIM,
    { lift: 0.06, da: 0.12, db: 0.2 }
  );
  mirror(s, [1.35, 2.98, 2.46], TRIM, 0.85);
}

function tail(c: Coach): void {
  const { s } = c;
  c.panel("rear", oblong(0, 2.22, 4.7, 0.6, 0.12), BLACK, { lift: 0.02 });
  // Four round lamps.
  c.both((z) => {
    for (const k of [1.42, 2.02])
      for (const [to, paint, r] of [
        [c.tail, LIGHT.tail, 0.22],
        [c.brake, LIGHT.brake, 0.235],
      ] as const) {
        const [x, y] = c.rear.on(z * k, 2.22);
        to.add(lens(r, 0.08), paint, [x - 0.04, y, z * k], 1, [0, Math.PI, 0]);
      }
  });
  numberPlate(s, [-6.22, 2.2, 0], -1, 0, 1.1);
  c.panel("rear", oblong(0, 1.16, 4.5, 0.36, 0.08), BLACK, { lift: 0.03 });
  for (const z of [-1.2, -0.4, 0.4])
    s.add(chip(0.9, 0.42, 0.07), TRIM, [-5.65, 0.95, z], 1, [0, 0, -0.2]);
  tip(s, [-6.2, 0.98, 1.4], 0.32, STEEL, 0.9);
  c.shut("top", [
    [-4.45, -2.1, 0.15],
    [-4.45, 2.1, 0.15],
    [-5.65, 2.1, 0.15],
    [-5.65, -2.1, 0.15],
  ]);
  // The wing, on stilts.
  s.add(blade(1.0, 2.72, 0.17, 0, 0), MAIN, [-5.55, 4.0, 0], 1, [0, 0, -0.14]);
  c.both((z) => {
    s.add(chip(1.25, 0.72, 0.07), TRIM, [-5.55, 3.98, z * 2.74]);
    s.add(
      chip(0.4, 1.25, 0.09),
      BLACK,
      [-5.4, 3.34, z * 1.35],
      1,
      [0, 0, 0.14]
    );
  });
  // A loop to pull her out of the sand with.
  s.add(rbox(0.36, 0.14, 0.3, 0.06), 0xd9281c, [-6.1, 0.85, -1.7]);
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -2.7, 1.6, 2.25, 0.74, 2.6);
  dash(s, 1.25, 2.4, 2.1, SEAT, 0.64);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(s, [SEAT[0] - 0.28, 1.1, z], 0x1f4fa8, 0.94, 0x15181b);
  // A cage, and a tall lever for going sideways.
  const bar: At[] = [
    [-2.3, 1.0, 1.95],
    [-2.3, 3.72, 1.62],
  ];
  c.both((z) =>
    s.bar(
      [bar[0][0], bar[0][1], z * bar[0][2]],
      [bar[1][0], bar[1][1], z * bar[1][2]],
      0.07,
      0xd8dee2,
      5
    )
  );
  s.bar([-2.3, 3.74, -1.62], [-2.3, 3.74, 1.62], 0.07, 0xd8dee2, 5);
  s.bar([-2.3, 3.6, -1.62], [-2.3, 1.2, 1.9], 0.07, 0xd8dee2, 5);
  s.bar([0.1, 1.4, 0.05], [-0.1, 2.3, 0.05], 0.05, 0xd9281c, 5);
}

export const DRIFT: CarSpec = {
  id: "drift",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.52, r: 1.1, w: 0.96, isFront: true },
    { x: F, z: -2.52, r: 1.1, w: 0.96, isFront: true },
    { x: R, z: 2.52, r: 1.12, w: 1.08, isFront: false },
    { x: R, z: -2.52, r: 1.12, w: 1.08, isFront: false },
  ],
  seat: { at: SEAT, size: 0.62 },
  roof: [-1.1, 4.1, 0],
  back: [-4.6, 2.9, 0],
  nose: [6.5, 1.1, 0],
  lamps: [],
  pipes: [[-6.7, 0.98, 1.4]],
};
