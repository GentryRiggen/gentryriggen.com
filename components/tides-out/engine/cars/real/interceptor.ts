import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { chip, MAIN, rbox, STEEL, TRIM } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import { dash, mirror, numberPlate, seat, tip, tub } from "./fittings";

/** A fast, tall patrol car: pale doors on dark metal, a push bar, a chequered
 *  band, and blue and red along the roof. */

const [F, R] = [3.75, -3.5];
const SEAT: At = [0.35, 1.7, -1.12];

function build(): CarModel {
  const c = new Coach({
    nose: 5.95,
    tail: -5.85,
    axles: [F, R],
    arch: [1.36, 1.27],
    half: [
      [5.95, 2.5],
      [5.4, 2.8],
      [4, 2.92],
      [0, 2.86],
      [-3.6, 2.96],
      [-5.3, 2.84],
      [-5.85, 2.62],
    ],
    sill: [
      [5.95, 1.05],
      [0, 0.95],
      [-5.85, 1.25],
    ],
    belt: [
      [5.95, 2.75],
      [4.6, 3.1],
      [2.2, 3.28],
      [-2, 3.38],
      [-5.85, 3.5],
    ],
    deck: [
      [5.95, 2.82],
      [4.6, 3.24],
      [2.2, 3.52],
      [-5.85, 3.56],
    ],
    side: [
      [0, 0.12],
      [0.12, 0.02],
      [0.3, 0.1],
      [0.68, 0],
      [0.74, 0.06],
      [1, 0.22],
    ],
    crown: 3.6,
    prow: [
      [1.1, 0.14],
      [1.6, 0.2],
      [2.2, 0.1],
      [2.8, -0.06],
    ],
    stern: [
      [1.2, 0.1],
      [1.9, 0.14],
      [2.4, 0.02],
      [3.5, -0.1],
    ],
    bow: [0.42, 0.24],
    flare: [0.08, 0.03, 1],
    hump: (x, t) =>
      x > 2.6 && x < 5.4 && t > 0.4 && t < 0.7
        ? 0.07 * Math.min(1, (5.4 - x) * 0.8, (x - 2.6) * 2)
        : 0,
    across: [0.97, 0.86, 0.52],
  });
  c.cabin({
    rail: [
      [2.55, 3.36],
      [1.1, 4.5],
      [0.35, 4.84],
      [-3.3, 4.86],
      [-4.2, 4.62],
      [-5.5, 3.5],
    ],
    top: [2, 3],
    base: [
      [2.55, 2.56],
      [-3, 2.6],
      [-5.5, 2.4],
    ],
    lean: 0.27,
    bend: 0.05,
    crown: 0.12,
    bow: [0.5, 0.24],
    windows: [
      [
        [1.95, 3.5, 0.1],
        [0.4, 4.68, 0.2],
        [-0.72, 4.7, 0.06],
        [-0.72, 3.52, 0.06],
      ],
      [
        [-0.95, 3.53, 0.06],
        [-0.95, 4.7, 0.06],
        [-2.55, 4.68, 0.12],
        [-2.85, 3.58, 0.1],
      ],
      [
        [-3.08, 3.6, 0.1],
        [-2.8, 4.66, 0.12],
        [-3.75, 4.55, 0.2],
        [-4.55, 3.72, 0.12],
      ],
    ],
    front: [
      [-0.93, 0.08, 0.1],
      [0.93, 0.08, 0.1],
      [0.92, 0.95, 0.1],
      [-0.92, 0.95, 0.1],
    ],
    rear: [
      [-0.84, 0.14, 0.12],
      [0.84, 0.14, 0.12],
      [0.82, 0.84, 0.12],
      [-0.82, 0.84, 0.12],
    ],
  });
  c.shell().house();
  nose(c);
  flanks(c);
  lights(c);
  tail(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  c.panel(
    "front",
    [
      [-1.35, 1.75, 0.15],
      [1.35, 1.75, 0.15],
      [1.6, 2.5, 0.15],
      [-1.6, 2.5, 0.15],
    ],
    BLACK,
    { lift: 0.03 }
  );
  for (let i = 0; i < 3; i += 1)
    c.panel("front", oblong(0, 1.92 + i * 0.2, 2.6, 0.06, 0), COAL, {
      lift: 0.08,
      da: 0.9,
    });
  // Lamps swept back round the corners, with a blue and a red one by them.
  c.panel(
    "front",
    [
      [1.72, 2.12, 0.08],
      [2.42, 2.2, 0.08],
      [2.42, 2.56, 0.08],
      [1.8, 2.5, 0.08],
    ],
    BLACK,
    { isBoth: true, lift: 0.03 }
  );
  c.panel(
    "front",
    [
      [1.82, 2.24, 0.04],
      [2.32, 2.3, 0.04],
      [2.32, 2.48, 0.04],
      [1.86, 2.42, 0.04],
    ],
    0xffffff,
    { isBoth: true, lift: 0.07, to: c.head }
  );
  c.panel("front", oblong(1.95, 1.45, 0.6, 0.24, 0.06), 0xfff6dc, {
    isBoth: true,
    lift: 0.05,
    to: c.head,
  });
  c.panel("front", oblong(0, 1.32, 3.0, 0.34, 0.08), BLACK, { lift: 0.03 });
  // The push bar.
  c.both((z) => {
    s.add(chip(0.22, 1.7, 0.2), BLACK, [6.72, 1.95, z * 0.95]);
    s.bar([6.7, 2.72, z * 0.95], [6.45, 2.5, z * 2.1], 0.08, BLACK, 6);
    s.bar([6.45, 2.5, z * 2.1], [6.45, 1.4, z * 2.1], 0.08, BLACK, 6);
    s.bar([6.45, 1.4, z * 2.1], [6.7, 1.25, z * 0.95], 0.08, BLACK, 6);
    s.bar([6.3, 1.4, z * 0.95], [6.7, 1.4, z * 0.95], 0.08, BLACK, 5);
  });
  for (const y of [1.35, 1.95, 2.6])
    s.bar([6.72, y, -0.95], [6.72, y, 0.95], 0.09, BLACK, 7);
  c.tail.add(chip(0.06, 0.16, 0.5), 0x2f7bff, [6.84, 2.32, -0.42]);
  c.tail.add(chip(0.06, 0.16, 0.5), 0xff3a22, [6.84, 2.32, 0.42]);
  numberPlate(s, [6.84, 1.65, 0], 1, 0, 1);
  for (const z of [1, -1])
    c.line("top", [
      [5.6, 1.9 * z],
      [4.6, 2.12 * z],
      [2.7, 2.2 * z],
    ]);
  c.line("top", [
    [5.6, -1.9],
    [5.68, 0],
    [5.6, 1.9],
  ]);
}

function flanks(c: Coach): void {
  const { s } = c;
  // Pale doors, both of them, a side.
  c.panel(
    "side",
    [
      [2.2, 1.3, 0.1],
      [2.2, 3.18],
      [-2.7, 3.3],
      [-2.7, 2.7, 0.3],
      [-2.05, 1.9, 0.4],
      [-1.95, 1.3, 0.15],
    ],
    TRIM,
    { lift: 0.07, deep: 0.1, da: 0.4, db: 0.6 }
  );
  c.shut("side", [
    [2.22, 1.26, 0.12],
    [2.22, 3.24],
    [-0.84, 3.32],
    [-0.84, 1.26, 0.12],
  ]);
  c.line(
    "side",
    [
      [-0.84, 1.28],
      [-1.95, 1.28],
      [-2.08, 1.95],
      [-2.72, 2.75],
      [-2.72, 3.32],
    ],
    { lift: 0.09 }
  );
  c.line(
    "side",
    [
      [-0.84, 1.3],
      [-0.84, 3.3],
    ],
    { lift: 0.09 }
  );
  // A chequered band low on the doors.
  for (let i = 0; i < 8; i += 1)
    c.panel(
      "side",
      oblong(1.88 - i * 0.48, i % 2 ? 1.96 : 2.16, 0.48, 0.2, 0),
      i % 2 ? 0x2456a8 : 0x15181b,
      { lift: 0.1, deep: 0 }
    );
  c.line(
    "side",
    [
      [2.12, 2.3],
      [-2.3, 2.3],
    ],
    { wide: 0.05, paint: 0x2456a8, lift: 0.1 }
  );
  for (const x of [-0.35, -2.2])
    c.panel("side", oblong(x, 2.92, 0.5, 0.13, 0.04), BLACK, { lift: 0.12 });
  c.lips(BLACK, 0.14, { lift: 0.05, deep: 0.12, da: 0.9, db: 0.9 });
  c.panel(
    "side",
    [
      [2.25, 1.0, 0.02],
      [-2.05, 1.0, 0.02],
      [-2.05, 1.2, 0.02],
      [2.25, 1.2, 0.02],
    ],
    BLACK,
    { lift: 0.08, deep: 0.16, da: 1.4 }
  );
  mirror(s, [1.85, 3.72, 2.62], BLACK, 1);
  // A searchlight by the driver's door.
  s.bar([1.75, 3.5, -2.5], [1.8, 3.95, -2.72], 0.05, BLACK, 5);
  s.add(chip(0.36, 0.36, 0.36), 0xc4cdd3, [1.84, 4.08, -2.74]);
  c.head.add(chip(0.04, 0.26, 0.26), 0xffffff, [2.03, 4.08, -2.74]);
}

/** The bar on the roof: the flashing balls sit inside its ends. */
function lights(c: Coach): void {
  const { s } = c;
  s.add(chip(0.86, 0.14, 3.7), BLACK, [-0.6, 5.08, 0]);
  s.add(chip(0.66, 0.3, 0.86), COAL, [-0.6, 5.28, 0]);
  c.both((z) => {
    const paint = z < 0 ? 0x2f7bff : 0xff3a22;
    c.tail.add(rbox(0.5, 0.2, 1.3, 0.08), paint, [-0.6, 5.24, z * 1.12]);
  });
  // Aerials.
  s.bar([-3.6, 4.95, 0.6], [-4.0, 6.0, 0.6], 0.025, BLACK, 4);
  s.bar([-3.4, 4.95, -0.7], [-3.55, 5.5, -0.7], 0.025, BLACK, 4);
}

function tail(c: Coach): void {
  const { s } = c;
  c.shut("rear", oblong(0, 2.6, 3.9, 1.5, 0.15));
  c.panel(
    "rear",
    [
      [1.35, 2.72, 0.06],
      [2.44, 2.62, 0.08],
      [2.44, 3.1, 0.08],
      [1.35, 3.02, 0.06],
    ],
    LIGHT.tail,
    { isBoth: true, lift: 0.05, to: c.tail }
  );
  c.panel(
    "rear",
    [
      [1.35, 2.8, 0.06],
      [2.44, 2.76, 0.06],
      [2.44, 3.04, 0.06],
      [1.35, 2.98, 0.06],
    ],
    LIGHT.brake,
    { isBoth: true, lift: 0.08, to: c.brake }
  );
  c.panel("rear", oblong(0, 2.88, 2.7, 0.1, 0), COAL, { lift: 0.05, da: 1 });
  numberPlate(s, [-6.26, 2.4, 0], -1);
  c.panel("rear", oblong(0, 1.52, 4.7, 0.5, 0.12), BLACK, {
    lift: 0.08,
    deep: 0.2,
  });
  s.add(chip(0.4, 0.1, 2.4), STEEL, [-6.05, 1.2, 0]);
  for (const z of [-1.7, 1.7]) tip(s, [-6.1, 1.18, z], 0.2);
  // A lip over the back window.
  s.add(chip(0.7, 0.12, 3.7), MAIN, [-4.25, 4.76, 0], 1, [0, 0, -0.12]);
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -4.9, 2.3, 2.42, 1.2, 3.3);
  dash(s, 1.95, 3.12, 2.3, SEAT, 0.72);
  for (const z of [SEAT[2], -SEAT[2]])
    seat(s, [SEAT[0] - 0.3, 1.8, z], COAL, 1, 0x3c444a);
  // A cage behind them, and a bench for whoever got caught.
  for (const y of [2.6, 3.1, 3.6, 4.1])
    s.bar([-1.05, y, -2.0], [-1.05, y, 2.0], 0.035, BLACK, 4);
  s.add(chip(1.0, 0.5, 4.0), 0x3a4248, [-1.9, 1.95, 0]);
  s.add(chip(0.35, 1.5, 4.0), 0x3a4248, [-2.45, 2.8, 0], 1, [0, 0, 0.15]);
}

export const INTERCEPTOR: CarSpec = {
  id: "interceptor",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.5, r: 1.24, w: 0.94, isFront: true },
    { x: F, z: -2.5, r: 1.24, w: 0.94, isFront: true },
    { x: R, z: 2.52, r: 1.24, w: 0.94, isFront: false },
    { x: R, z: -2.52, r: 1.24, w: 0.94, isFront: false },
  ],
  seat: { at: SEAT, size: 0.74 },
  roof: [-2.3, 4.98, 0],
  back: [-4.6, 4.6, 0],
  nose: [6.85, 1.7, 0],
  lamps: [],
  pipes: [
    [-6.4, 1.18, 1.7],
    [-6.4, 1.18, -1.7],
  ],
  beacons: [
    { at: [-0.6, 5.3, -1.6], color: 0x2f7bff, r: 0.17 },
    { at: [-0.6, 5.3, 1.6], color: 0xff3a22, r: 0.17 },
    { at: [-0.6, 5.3, -0.72], color: 0x2f7bff, r: 0.17 },
    { at: [-0.6, 5.3, 0.72], color: 0xff3a22, r: 0.17 },
  ],
};
