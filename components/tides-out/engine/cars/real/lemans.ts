import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { chip, cut, MAIN, rbox, STEEL, TRIM, type Corner } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import { blade, dash, seat, tip, tub } from "./fittings";
import { curve, type Knots } from "./skin";

/** A day and a night at full speed: four tall wings with a valley between
 *  them, a bubble to sit in, a sail down its back and lamps like a cat's. */

const [F, R] = [3.95, -3.65];
const SEAT: At = [-0.15, 0.72, -0.62];

const BELT: Knots = [
  [5.6, 1.16],
  [5.1, 1.72],
  [4.5, 2.2],
  [3.8, 2.38],
  [3.0, 2.24],
  [2.1, 1.84],
  [0.4, 1.68],
  [-1.4, 1.98],
  [-2.8, 2.46],
  [-3.8, 2.54],
  [-5, 2.38],
  [-5.95, 2.16],
];
const DECK: Knots = [
  [5.6, 1.14],
  [4.4, 1.42],
  [3, 1.7],
  [1.6, 1.96],
  [-1, 2.1],
  [-3.4, 2.02],
  [-5.95, 1.86],
];

function build(): CarModel {
  const [belt, deck] = [curve(BELT), curve(DECK)];
  const c = new Coach({
    nose: 5.6,
    tail: -5.95,
    axles: [F, R],
    arch: [1.22, 1.04],
    rearArch: [1.3, 1.12],
    half: [
      [5.6, 2.62],
      [4.9, 3.02],
      [3.9, 3.16],
      [2.3, 3.02],
      [0.6, 2.86],
      [-1.6, 3.06],
      [-3.6, 3.2],
      [-5.95, 3.04],
    ],
    sill: [
      [5.6, 0.62],
      [0, 0.56],
      [-4.95, 0.72],
      [-5.95, 1.15],
    ],
    belt: BELT,
    deck: DECK,
    side: [
      [0, 0.06],
      [0.14, 0],
      [0.7, 0.03],
      [1, 0.24],
    ],
    crown: 2.4,
    prow: [
      [0.6, 0.3],
      [0.9, 0.2],
      [1.3, -0.05],
    ],
    stern: [
      [1.1, -0.5],
      [1.6, -0.05],
      [2.2, 0.08],
    ],
    bow: [0.5, 0.05],
    // Flat over each wheel, then steeply down into the valley.
    hump: (x, t) => {
      const u = Math.min(1, Math.max(0, (t - 0.42) / 0.16));
      const pod = Math.max(0, belt(x) - deck(x));
      return pod * u * u * (3 - 2 * u) * (1 - t ** 2.4);
    },
    across: [0.97, 0.86, 0.6, 0.5, 0.42, 0.2],
    ribs: [2.2, 1.5, 0.8, -0.2, -1, -1.6, -2],
  });
  c.cabin({
    rail: [
      [2.6, 1.82],
      [1.55, 2.68],
      [0.62, 3.12],
      [-0.35, 3.22],
      [-1.3, 3.08],
      [-2.3, 2.66],
      [-3.2, 2.2],
    ],
    top: [2, 4],
    base: [
      [2.6, 1.42],
      [1.2, 1.72],
      [-0.4, 1.76],
      [-1.8, 1.5],
      [-3.2, 0.95],
    ],
    lean: 0.24,
    bend: 0.16,
    crown: 0.2,
    bow: [0.55, 0.05],
    windows: [
      [
        [1.72, 2.12, 0.14],
        [0.86, 2.88, 0.3],
        [-0.3, 2.96, 0.2],
        [-0.72, 2.9, 0.12],
        [-0.72, 2.1, 0.12],
      ],
      [
        [-0.92, 2.14, 0.1],
        [-0.92, 2.84, 0.1],
        [-1.36, 2.7, 0.2],
        [-1.9, 2.24, 0.12],
      ],
    ],
    front: [
      [-0.93, 0.08, 0.14],
      [0.93, 0.08, 0.14],
      [0.92, 0.96, 0.16],
      [-0.92, 0.96, 0.16],
    ],
    pillars: BLACK,
  });
  c.shell().house();
  nose(c);
  flanks(c);
  fin(c);
  tail(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  // A blade along the bottom, and a dark slot each side of the keel over it.
  s.add(blade(1.1, 2.86, 0.12, 0, 0.75), BLACK, [5.98, 0.5, 0]);
  s.add(blade(0.6, 2.7, 0.09, 0.02, 0.7), TRIM, [6.05, 0.62, 0]);
  c.panel(
    "front",
    [
      [0.4, 0.78, 0.06],
      [2.05, 0.8, 0.12],
      [1.95, 1.02, 0.1],
      [0.5, 1.04, 0.08],
    ],
    BLACK,
    { isBoth: true, lift: 0.02, deep: 0 }
  );
  // The lamps: a dark glass eye up each wing, four white bars in it.
  const eye: Corner[] = [
    [5.5, 1.78, 0.1],
    [5.38, 2.5, 0.14],
    [4.5, 2.7, 0.2],
    [4.72, 2.02, 0.16],
  ];
  const step = { isBoth: true, deep: 0, da: 0.25, db: 0.3 };
  c.panel("top", eye, BLACK, { ...step, lift: 0.025 });
  for (let i = 0; i < 4; i += 1) {
    const x = 5.28 - i * 0.2;
    const z = 1.98 + i * 0.05;
    c.panel(
      "top",
      [
        [x + 0.06, z],
        [x, z + 0.42],
        [x - 0.12, z + 0.44],
        [x - 0.06, z + 0.02],
      ],
      i === 3 ? 0xffd34a : 0xffffff,
      { ...step, lift: 0.05, to: c.head }
    );
  }
  // Second paint: a broad arrow up the nose to the glass.
  c.panel(
    "top",
    [
      [5.5, -0.16],
      [5.5, 0.16],
      [2.95, 0.7],
      [2.95, -0.7],
    ],
    TRIM,
    { lift: 0.025, deep: 0, da: 0.35, db: 0.25 }
  );
  // Slats over each front wheel to let the air out.
  for (let i = 0; i < 4; i += 1)
    c.panel("top", oblong(3.5 + i * 0.26, 2.32, 0.13, 0.78, 0), BLACK, {
      isBoth: true,
      lift: 0.02,
      deep: 0,
    });
  c.both((z) => {
    // Little planes at her corners that press the nose down.
    for (const [x, y, w] of [
      [5.44, 0.98, 0.36],
      [5.3, 1.2, 0.3],
    ])
      s.add(chip(0.42, 0.05, w), TRIM, [x, y, z * (c.wide(x, y) + 0.02)], 1, [
        0,
        z * 0.2,
        0.26,
      ]);
  });
}

function flanks(c: Coach): void {
  const { s } = c;
  // Behind the front wheel the side opens to feed the radiators.
  c.panel(
    "side",
    [
      [2.5, 0.95, 0.12],
      [2.3, 1.62, 0.16],
      [1.3, 1.5, 0.2],
      [0.9, 1.05, 0.14],
    ],
    BLACK,
    { lift: 0.02, deep: 0, da: 0.3 }
  );
  c.shut("side", [
    [0.75, 0.86, 0.2],
    [0.95, 1.7],
    [-0.9, 1.88],
    [-1.05, 0.86, 0.2],
  ]);
  // A slash of second paint, up and over the back wheel.
  c.panel(
    "side",
    [
      [1.0, 0.7],
      [0.6, 0.98],
      [-1.12, 1.14, 0.4],
      [-1.62, 2.02],
      [-2.02, 2.14],
      [-1.6, 0.92, 0.4],
      [-1.0, 0.7],
    ],
    TRIM,
    { lift: 0.03, deep: 0, da: 0.25, db: 0.3 }
  );
  c.both((z) => {
    s.add(chip(5.0, 0.1, 0.55), BLACK, [0.15, 0.52, z * 2.95]);
    // Mirrors on stalks, over the front wings.
    s.bar([2.35, 1.9, z * 2.3], [2.2, 2.55, z * 2.42], 0.05, BLACK, 5);
    s.add(rbox(0.46, 0.26, 0.5, 0.1), MAIN, [2.15, 2.66, z * 2.45]);
    s.add(chip(0.03, 0.18, 0.4), 0x9fb4c0, [1.91, 2.66, z * 2.45]);
  });
}

/** The sail. */
function fin(c: Coach): void {
  const { s } = c;
  // A scoop over her head that runs into it.
  s.add(rbox(1.3, 0.4, 0.86, 0.17), MAIN, [-0.75, 3.52, 0], 1, [0, 0, -0.06]);
  s.add(chip(0.06, 0.24, 0.62), BLACK, [-0.1, 3.55, 0]);
  const sail: Corner[] = [
    [-0.9, 3.35],
    [-0.95, 3.68, 0.1],
    [-5.3, 3.94, 0.2],
    [-6.1, 3.82, 0.12],
    [-5.86, 2.0],
    [-3.6, 2.06],
    [-2.6, 2.5],
  ];
  s.add(cut(sail, 0.14, 0.04, [], 2), MAIN);
  s.add(
    cut(
      [
        [-3.3, 3.82],
        [-4.0, 3.86],
        [-5.0, 2.2],
        [-4.3, 2.2],
      ],
      0.17,
      0
    ),
    TRIM
  );
  for (let i = 0; i < 4; i += 1)
    c.both((z) =>
      s.add(
        chip(0.14, 0.07, 0.62 - i * 0.06),
        COAL,
        [-2.1 - i * 0.32, 2.94 - i * 0.17, z * 0.46],
        1,
        [0, 0, 0.5]
      )
    );
}

function tail(c: Coach): void {
  const { s } = c;
  c.panel(
    "rear",
    [
      [-2.62, 1.36, 0.1],
      [2.62, 1.36, 0.1],
      [2.62, 1.92, 0.12],
      [-2.62, 1.92, 0.12],
    ],
    BLACK,
    { lift: 0.02, deep: 0 }
  );
  // Two upright lamps a side, at the very corners.
  for (const z of [2.36, 2.0]) {
    const lamp: Corner[] = [
      [z - 0.1, 1.4],
      [z + 0.1, 1.4],
      [z + 0.1, 1.88],
      [z - 0.1, 1.88],
    ];
    c.panel("rear", lamp, LIGHT.tail, { isBoth: true, lift: 0.06, to: c.tail });
    c.panel("rear", lamp, LIGHT.brake, {
      isBoth: true,
      lift: 0.09,
      to: c.brake,
    });
  }
  for (const z of [-0.75, 0.75]) tip(s, [-6.1, 1.62, z], 0.17, STEEL, 0.4);
  // The rain light.
  s.add(chip(0.1, 0.34, 0.34), BLACK, [-6.02, 1.6, 0]);
  c.tail.add(chip(0.06, 0.24, 0.24), LIGHT.tail, [-6.07, 1.6, 0]);
  c.brake.add(chip(0.08, 0.26, 0.26), LIGHT.brake, [-6.08, 1.6, 0]);
  // Under it the floor sweeps up between tall fins.
  s.add(chip(1.7, 0.1, 5.4), BLACK, [-5.4, 0.86, 0], 1, [0, 0, -0.36]);
  for (const z of [-2.5, -1.5, -0.55, 0.55, 1.5, 2.5])
    s.add(chip(1.35, 0.6, 0.07), COAL, [-5.6, 0.86, z], 1, [0, 0, -0.3]);
  // The wing, hung from two swan necks, its ends boxed in.
  const wing: At = [-5.75, 3.18, 0];
  s.add(blade(1.05, 2.98, 0.16, 0, 0), TRIM, wing, 1, [0, 0, -0.12]);
  s.add(blade(0.42, 2.98, 0.1, 0, 0), TRIM, [-6.25, 3.42, 0], 1, [0, 0, -0.5]);
  c.both((z) => {
    s.add(
      cut(
        [
          [-5.1, 2.1],
          [-4.85, 2.1],
          [-5.2, 3.2, 0.2],
          [-5.5, 3.5, 0.1],
          [-5.9, 3.42],
          [-5.9, 3.26],
          [-5.5, 3.3, 0.1],
        ],
        0.09,
        0,
        [],
        2
      ),
      BLACK,
      [0, 0, z * 1.25]
    );
    s.add(
      cut(
        [
          [-5.05, 2.9, 0.15],
          [-5.1, 3.4, 0.15],
          [-6.4, 3.72, 0.1],
          [-6.42, 2.7, 0.15],
          [-5.6, 2.6, 0.2],
        ],
        0.08,
        0,
        [],
        2
      ),
      MAIN,
      [0, 0, z * 2.99]
    );
  });
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -1.7, 2.2, 1.55, 0.64, 1.9);
  dash(s, 1.75, 1.72, 1.35, SEAT, 0.56);
  seat(s, [SEAT[0] - 0.25, 0.8, SEAT[2]], 0x2a2d31, 0.8);
  // A cage, in the second paint.
  c.both((z) =>
    s.bar([-1.0, 0.9, z * 1.4], [-0.7, 2.9, z * 1.1], 0.07, TRIM, 6)
  );
  s.bar([-0.7, 2.9, -1.1], [-0.7, 2.9, 1.1], 0.07, TRIM, 6);
}

export const LEMANS: CarSpec = {
  id: "lemans",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.56, r: 1.06, w: 0.98, isFront: true },
    { x: F, z: -2.56, r: 1.06, w: 0.98, isFront: true },
    { x: R, z: 2.54, r: 1.12, w: 1.16, isFront: false },
    { x: R, z: -2.54, r: 1.12, w: 1.16, isFront: false },
  ],
  seat: { at: SEAT, size: 0.56 },
  roof: [0.35, 3.34, 0],
  back: [-4.6, 3.9, 0],
  nose: [6.2, 0.95, 0],
  lamps: [],
  pipes: [
    [-6.3, 1.62, 0.75],
    [-6.3, 1.62, -0.75],
  ],
};
