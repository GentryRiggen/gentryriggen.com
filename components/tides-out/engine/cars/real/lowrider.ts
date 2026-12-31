import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, TRIM, type Corner } from "../road/kit";
import { BLACK, Coach, LIGHT, oblong } from "./coach";
import {
  dash,
  lens,
  mirror,
  numberPlate,
  ring,
  tip,
  tub,
  tube,
} from "./fittings";

/** Early sixties and as long as a street: hardly off the ground, flat wide
 *  decks, bright metal everywhere, and velvet inside. */

const [F, R] = [4.15, -3.85];
const SEAT: At = [-0.35, 0.95, -1.15];
const VELVET = 0x7d1838;

function build(): CarModel {
  const c = new Coach({
    nose: 7.0,
    tail: -7.2,
    axles: [F, R],
    arch: [1.02, 0.84],
    half: [
      [7, 2.95],
      [6.6, 3.05],
      [0, 3.1],
      [-6.6, 3.08],
      [-7.2, 2.98],
    ],
    sill: [
      [7, 0.78],
      [5.6, 0.62],
      [0, 0.48],
      [-5, 0.6],
      [-7.2, 0.95],
    ],
    belt: [
      [7, 2.3],
      [2, 2.42],
      [-2.6, 2.44],
      [-4.4, 2.54],
      [-7.2, 2.4],
    ],
    deck: [
      [7, 2.3],
      [2.4, 2.56],
      [-3.8, 2.56],
      [-7.2, 2.28],
    ],
    side: [
      [0, 0.26],
      [0.2, 0.08],
      [0.56, 0.06],
      [0.74, 0],
      [0.8, 0.07],
      [1, 0.14],
    ],
    crown: 6,
    prow: [
      [0.8, -0.2],
      [1.2, 0],
      [2.3, 0.14],
    ],
    stern: [
      [1, -0.25],
      [1.5, 0.02],
      [2.4, 0.18],
    ],
    bow: [0.16, 0.12],
    // Edges that stand up along the back wings.
    hump: (x, t) =>
      x < -4.2 && t > 0.88
        ? 0.13 *
          Math.min(1, (-4.2 - x) * 0.6) *
          Math.min((t - 0.88) / 0.09, (1 - t) / 0.03)
        : 0,
    across: [0.97, 0.88, 0.8, 0.4],
  });
  c.cabin({
    rail: [
      [1.85, 2.46],
      [0.75, 3.36],
      [0.1, 3.62],
      [-2.55, 3.66],
      [-3.1, 3.5],
      [-4.0, 2.52],
    ],
    top: [2, 3],
    base: [
      [1.85, 2.68],
      [-4, 2.62],
    ],
    lean: 0.28,
    bend: 0.06,
    crown: 0.09,
    bow: [0.52, 0.34],
    windows: [
      [
        [1.18, 2.6, 0.1],
        [0.05, 3.48, 0.14],
        [-2.3, 3.5, 0.18],
        [-2.95, 2.62, 0.1],
      ],
    ],
    front: [
      [-0.95, 0.08, 0.1],
      [0.95, 0.08, 0.1],
      [0.93, 0.95, 0.1],
      [-0.93, 0.95, 0.1],
    ],
    rear: [
      [-0.9, 0.12, 0.12],
      [0.9, 0.12, 0.12],
      [0.88, 0.88, 0.12],
      [-0.88, 0.88, 0.12],
    ],
    roof: TRIM,
  });
  c.shell().house();
  nose(c);
  flanks(c);
  tail(c);
  inside(c);
  return c.done();
}

/** A round lamp in a bright ring, looking ahead or back. */
function lamps(c: Coach, zs: readonly number[], y: number, way: 1 | -1): void {
  const face = way > 0 ? c.front : c.rear;
  c.both((side) => {
    for (const k of zs) {
      const [x] = face.on(side * k, y);
      c.s.add(ring(0.27, 0.12, 12), CHROME, [x + way * 0.06, y, side * k], 1, [
        0,
        0,
        (-way * Math.PI) / 2,
      ]);
      const at: At = [x + way * 0.1, y, side * k];
      if (way > 0) c.head.add(lens(0.21, 0.09), 0xfff6dc, at);
      else {
        const turn: At = [0, Math.PI, 0];
        c.tail.add(lens(0.2, 0.08, 12), LIGHT.tail, at, 1, turn);
        c.brake.add(lens(0.21, 0.1), LIGHT.brake, at, 1, turn);
      }
    }
  });
}

function bumper(c: Coach, x: number, way: 1 | -1, y: number): void {
  c.s.add(
    tube(
      [
        [x - way * 1.5, y, -3.12],
        [x - way * 0.4, y, -3.1],
        [x, y, -2.3],
        [x + way * 0.1, y, 0],
        [x, y, 2.3],
        [x - way * 0.4, y, 3.1],
        [x - way * 1.5, y, 3.12],
      ],
      0.2,
      14,
      6
    ),
    CHROME
  );
  c.both((z) =>
    c.s.add(chip(0.26, 0.6, 0.26), CHROME, [x + way * 0.12, y, z * 1.15])
  );
}

function nose(c: Coach): void {
  const { s } = c;
  c.panel("front", oblong(0, 1.8, 5.5, 0.72, 0.14), CHROME, {
    lift: 0.03,
    da: 0.7,
    db: 0.8,
  });
  c.panel("front", oblong(0, 1.8, 3.1, 0.54, 0.06), BLACK, { lift: 0.06 });
  for (let i = 0; i < 4; i += 1)
    c.panel("front", oblong(0, 1.6 + i * 0.135, 3.04, 0.045, 0), CHROME, {
      lift: 0.1,
      da: 1,
    });
  lamps(c, [1.86, 2.42], 1.8, 1);
  bumper(c, 7.28, 1, 1.1);
  numberPlate(s, [7.5, 1.1, 0], 1, 0, 1.05);
  c.shut("top", [
    [6.6, -2.4, 0.1],
    [6.6, 2.4, 0.1],
    [2.3, 2.4, 0.1],
    [2.3, -2.4, 0.1],
  ]);
  // A bright spine and a little arrow of a mascot.
  s.add(chip(3.6, 0.05, 0.08), CHROME, [4.6, 2.56, 0], 1, [0, 0, -0.045]);
  s.add(chip(0.7, 0.16, 0.07), CHROME, [6.4, 2.54, 0], 1, [0, 0, 0.1]);
}

function flanks(c: Coach): void {
  const { s } = c;
  c.shut("side", [
    [1.7, 0.75, 0.1],
    [1.7, 2.42],
    [-1.9, 2.42],
    [-1.9, 0.75, 0.1],
  ]);
  // The long spear: second paint between two bright lines.
  const spear: Corner[] = [
    [6.2, 2.03],
    [-0.5, 1.97],
    [-6.8, 1.92],
    [-6.8, 2.2],
    [-0.5, 2.15],
    [6.2, 2.09],
  ];
  c.panel("side", spear, TRIM, { lift: 0.04, deep: 0.05, da: 1.2, db: 0.6 });
  for (const line of [spear.slice(0, 3), spear.slice(3)])
    c.line(
      "side",
      line.map(([x, y]) => [x, y] as const),
      { wide: 0.07, paint: 0xd4dde2, lift: 0.07 }
    );
  c.line(
    "side",
    [
      [2.9, 0.62],
      [-2.6, 0.62],
    ],
    { wide: 0.14, paint: 0xc9d3da, lift: 0.04 }
  );
  c.lips(CHROME, 0.08, { lift: 0.04, deep: 0.08, da: 0.9, db: 0.9 });
  c.panel("side", oblong(-1.45, 2.27, 0.46, 0.1, 0), CHROME, {
    lift: 0.09,
  });
  mirror(s, [1.35, 2.78, 2.76], CHROME, 0.8);
}

function tail(c: Coach): void {
  const { s } = c;
  c.panel("rear", oblong(0, 1.82, 5.5, 0.66, 0.14), CHROME, {
    lift: 0.03,
    da: 0.7,
    db: 0.8,
  });
  c.panel("rear", oblong(0, 1.82, 1.9, 0.42, 0.06), TRIM, { lift: 0.06 });
  lamps(c, [1.3, 1.88, 2.46], 1.82, -1);
  bumper(c, -7.45, -1, 1.12);
  numberPlate(s, [-7.68, 1.12, 0], -1, 0, 1.05);
  c.shut("top", [
    [-4.7, -2.35, 0.15],
    [-4.7, 2.35, 0.15],
    [-6.85, 2.35, 0.15],
    [-6.85, -2.35, 0.15],
  ]);
  c.both((z) => tip(s, [-7.0, 0.68, z * 2.1], 0.15));
  s.bar([-4.4, 2.6, 2.5], [-5.2, 4.7, 2.5], 0.025, CHROME, 4);
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -3.5, 1.6, 2.5, 0.62, 2.4, VELVET, 0x3a0f1d);
  dash(s, 1.15, 2.22, 2.35, SEAT, 0.62, VELVET);
  // Two sofas, buttoned.
  for (const [x, y] of [
    [SEAT[0] - 0.35, 1.0],
    [-2.5, 1.0],
  ]) {
    s.add(chip(1.2, 0.45, 4.4), VELVET, [x, y - 0.16, 0]);
    s.add(
      chip(0.4, 1.35, 4.4),
      VELVET,
      [x - 0.72, y + 0.55, 0],
      1,
      [0, 0, 0.18]
    );
    for (let i = 0; i < 4; i += 1)
      s.add(chip(0.06, 0.95, 0.05), 0x54102a, [x - 0.52, y + 0.62, -1.5 + i]);
  }
  // Two furry dice.
  for (const z of [-0.14, 0.14])
    s.add(chip(0.24, 0.24, 0.24), 0xf4f1e6, [0.62, 2.86 - z * 0.6, z]);
}

export const LOWRIDER: CarSpec = {
  id: "lowrider",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.62, r: 0.94, w: 0.76, isFront: true },
    { x: F, z: -2.62, r: 0.94, w: 0.76, isFront: true },
    { x: R, z: 2.62, r: 0.94, w: 0.76, isFront: false },
    { x: R, z: -2.62, r: 0.94, w: 0.76, isFront: false },
  ],
  seat: { at: SEAT, size: 0.58 },
  roof: [-1.2, 3.76, 0],
  back: [-6, 2.5, 0],
  nose: [7.55, 1.15, 0],
  lamps: [],
  pipes: [
    [-7.4, 0.68, 2.1],
    [-7.4, 0.68, -2.1],
  ],
};
