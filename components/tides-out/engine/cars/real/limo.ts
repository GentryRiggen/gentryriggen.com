import type { At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, rbox, TRIM } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import {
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

/** Low, long and polished: five windows a side, a bright line from end to
 *  end, and a boomerang on the boot to catch the telly with. */

const [F, R] = [4.2, -4.0];
const SEAT: At = [0.35, 1.12, -1.12];
/** Where one window stops and the next starts. */
const PANES: readonly (readonly [number, number])[] = [
  [0.28, -0.88],
  [-1.06, -2.12],
  [-2.3, -3.46],
];

function build(): CarModel {
  const c = new Coach({
    nose: 5.95,
    tail: -6.0,
    axles: [F, R],
    arch: [1.1, 1.0],
    half: [
      [5.95, 2.84],
      [5.4, 2.98],
      [3, 3.05],
      [-3, 3.05],
      [-5.4, 2.96],
      [-6.0, 2.8],
    ],
    sill: [
      [5.95, 0.86],
      [5, 0.7],
      [-4.8, 0.7],
      [-6.0, 0.92],
    ],
    belt: [
      [5.95, 2.3],
      [4, 2.42],
      [-4, 2.5],
      [-6.0, 2.42],
    ],
    deck: [
      [5.95, 2.4],
      [4.5, 2.62],
      [2.4, 2.72],
      [-4.6, 2.72],
      [-6.0, 2.54],
    ],
    side: [
      [0, 0.18],
      [0.12, 0.04],
      [0.6, 0],
      [0.72, 0.05],
      [0.92, 0.06],
      [1, 0.16],
    ],
    crown: 4,
    prow: [
      [0.9, -0.12],
      [1.5, 0],
      [2.4, 0.04],
    ],
    stern: [
      [0.9, -0.16],
      [1.6, 0],
      [2.5, 0.08],
    ],
    bow: [0.26, 0.14],
    flare: [0.05, 0.05, 0.5],
    across: [0.97, 0.86, 0.45],
  });
  c.cabin({
    rail: [
      [2.72, 2.56],
      [1.78, 3.3],
      [1.05, 3.62],
      [-3.75, 3.68],
      [-4.25, 3.5],
      [-5.0, 2.62],
    ],
    top: [2, 3],
    base: [
      [2.72, 2.64],
      [0, 2.76],
      [-3.5, 2.74],
      [-5.0, 2.56],
    ],
    lean: 0.32,
    bend: 0.1,
    crown: 0.12,
    bow: [0.5, 0.22],
    windows: [
      [
        [2.14, 2.66, 0.1],
        [1.12, 3.44, 0.2],
        [0.48, 3.48],
        [0.48, 2.66],
      ],
      ...PANES.map(
        ([a, b]) =>
          [
            [a, 2.66],
            [a, 3.48],
            [b, 3.49],
            [b, 2.66],
          ] as const
      ),
      [
        [-3.66, 2.72],
        [-3.66, 3.44],
        [-3.92, 3.38, 0.12],
        [-4.32, 2.76, 0.1],
      ],
    ],
    front: [
      [-0.92, 0.1, 0.1],
      [0.92, 0.1, 0.1],
      [0.9, 0.94, 0.12],
      [-0.9, 0.94, 0.12],
    ],
    rear: [
      [-0.74, 0.16, 0.12],
      [0.74, 0.16, 0.12],
      [0.7, 0.82, 0.12],
      [-0.7, 0.82, 0.12],
    ],
  });
  c.shell().house();
  nose(c);
  flanks(c);
  tail(c);
  aerial(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  // One bright frame from corner to corner: lamps in pairs at its ends, and
  // a grille of thin slats between them.
  c.panel("front", oblong(0, 1.96, 5.34, 0.74, 0.1), CHROME, {
    lift: 0.05,
    da: 0.7,
    db: 1,
  });
  c.panel("front", oblong(0, 1.96, 5.18, 0.58, 0.08), BLACK, {
    lift: 0.065,
    deep: 0,
    da: 0.7,
    db: 1,
  });
  for (let i = 0; i < 4; i += 1)
    c.panel("front", oblong(0, 1.75 + i * 0.14, 2.1, 0.05, 0), CHROME, {
      lift: 0.11,
      da: 0.6,
    });
  for (const z of [-1.08, 0, 1.08])
    c.panel("front", oblong(z, 1.96, 0.08, 0.6, 0), CHROME, { lift: 0.13 });
  c.both((z) => {
    for (const at of [1.5, 2.22]) {
      const x = c.front.on(at, 1.96)[0] + 0.1;
      s.within([x, 1.96, z * at], [0, 0, -Math.PI / 2], () => {
        s.add(ring(0.25, 0.12, 11), CHROME);
      });
      c.head.add(lens(0.21, 0.1, 11), 0xfff6dc, [x + 0.04, 1.96, z * at]);
    }
    c.tail.add(chip(0.06, 0.13, 0.7), LIGHT.amber, [
      c.front.on(1.9, 1.46)[0] + 0.03,
      1.46,
      z * 1.9,
    ]);
  });
  s.add(
    tube(
      [
        [5.35, 1.12, -3.08],
        [6.0, 1.12, -2.92],
        [6.24, 1.12, -2],
        [6.36, 1.12, 0],
        [6.24, 1.12, 2],
        [6.0, 1.12, 2.92],
        [5.35, 1.12, 3.08],
      ],
      0.17,
      14,
      6
    ),
    CHROME
  );
  numberPlate(s, [6.5, 1.08, 0], 1, 0, 1.1);
  c.line("top", [
    [2.95, -2.5],
    [5.7, -2.4],
    [5.76, 0],
    [5.7, 2.4],
    [2.95, 2.5],
  ]);
  c.line(
    "top",
    [
      [5.8, 0],
      [3.1, 0],
    ],
    { wide: 0.09, paint: 0xc9d3da, lift: 0.03 }
  );
}

function flanks(c: Coach): void {
  const doors: [number, number][] = [
    [2.22, 0.38],
    [0.38, -0.98],
    [-2.2, -3.56],
  ];
  for (const [a, b] of doors) {
    const isLast = b < -3;
    c.line("side", [
      [a, 2.46],
      [a, 0.86],
      [isLast ? -2.8 : b, 0.86],
      ...(isLast ? [[-2.98, 1.6] as const, [-3.4, 2.1] as const] : []),
      [b, 2.46],
    ]);
    c.panel("side", oblong(b + 0.36, 2.2, 0.42, 0.1, 0.03), CHROME, {
      lift: 0.09,
    });
  }
  // The second paint along her sill, a bright line over it and one at her
  // waist, as long as she is.
  c.panel(
    "side",
    [
      [3.02, 0.76],
      [3.02, 1.12],
      [-2.82, 1.12],
      [-2.82, 0.76],
    ],
    TRIM,
    { lift: 0.03, deep: 0.05, da: 1.6 }
  );
  c.line(
    "side",
    [
      [3.02, 1.16],
      [-2.82, 1.16],
    ],
    { wide: 0.08, paint: 0xc9d3da, lift: 0.05 }
  );
  c.line(
    "side",
    [
      [2.5, 2.38],
      [-4.7, 2.42],
    ],
    { wide: 0.07, paint: 0xc9d3da, lift: 0.03 }
  );
  c.line(
    "side",
    [
      [3.36, 1.9],
      [-3.1, 1.94],
    ],
    { wide: 0.1, paint: 0xc9d3da, lift: 0.03 }
  );
  mirror(c.s, [2.18, 2.78, 2.68], CHROME, 0.82);
}

function tail(c: Coach): void {
  const { s } = c;
  // Lamps the whole way across, split by the plate.
  c.panel("rear", oblong(1.62, 1.98, 2.0, 0.52, 0.08), CHROME, {
    isBoth: true,
    lift: 0.04,
  });
  const lamp = oblong(1.62, 1.98, 1.86, 0.38, 0.05);
  c.panel("rear", lamp, LIGHT.tail, { isBoth: true, lift: 0.07, to: c.tail });
  c.panel("rear", lamp, LIGHT.brake, { isBoth: true, lift: 0.1, to: c.brake });
  for (const z of [1.0, 1.62, 2.24])
    c.panel("rear", oblong(z, 1.98, 0.06, 0.4, 0), CHROME, {
      isBoth: true,
      lift: 0.12,
      deep: 0,
    });
  numberPlate(s, [-6.24, 1.96, 0], -1, 0, 1.0);
  s.add(
    tube(
      [
        [-5.35, 1.18, -3.06],
        [-5.98, 1.18, -2.9],
        [-6.2, 1.18, -2],
        [-6.28, 1.18, 0],
        [-6.2, 1.18, 2],
        [-5.98, 1.18, 2.9],
        [-5.35, 1.18, 3.06],
      ],
      0.17,
      14,
      6
    ),
    CHROME
  );
  for (const z of [-1.8, 1.8]) tip(s, [-6.12, 0.82, z], 0.15);
  c.line("top", [
    [-5.12, -2.45],
    [-5.84, -2.4],
    [-5.84, 2.4],
    [-5.12, 2.45],
  ]);
}

/** Two swept arms on a little mast. */
function aerial(c: Coach): void {
  const { s } = c;
  const [x, y] = [-5.42, 2.66];
  s.add(chip(0.5, 0.1, 0.34), CHROME, [x, y + 0.03, 0]);
  s.bar([x, y, 0], [x - 0.05, y + 0.62, 0], 0.07, CHROME, 7);
  s.add(rbox(0.62, 0.17, 0.42, 0.08), BLACK, [x + 0.05, y + 0.68, 0]);
  s.both((z) => {
    s.add(
      tube(
        [
          [x + 0.2, y + 0.7, z * 0.1],
          [x + 0.12, y + 0.74, z * 0.6],
          [x - 0.2, y + 0.82, z * 1.15],
          [x - 0.62, y + 0.92, z * 1.62],
        ],
        0.075,
        6,
        6
      ),
      CHROME
    );
    s.add(chip(0.16, 0.16, 0.16), BLACK, [x - 0.64, y + 0.92, z * 1.64]);
  });
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -4.6, 2.5, 2.55, 0.82, 2.5);
  dash(s, 2.2, 2.4, 2.35, SEAT, 0.62);
  seat(s, [SEAT[0] - 0.3, 1.05, SEAT[2]], 0xb9a184, 0.88, 0x7d6a52);
  s.add(chip(0.4, 1.7, 1.2), 0xb9a184, [-0.6, 1.8, -SEAT[2]], 1, [0, 0, 0.2]);
  // Sofas in the back, face to face, and a lamp between them.
  const HIDE = 0xb9a184;
  s.add(chip(0.12, 2.1, 4.6), COAL, [-1.0, 1.7, 0]);
  s.add(chip(1.1, 0.5, 4.5), HIDE, [-3.55, 1.25, 0]);
  s.add(chip(0.4, 1.6, 4.4), HIDE, [-4.15, 1.95, 0], 1, [0, 0, 0.18]);
  s.add(chip(1.7, 0.6, 0.8), HIDE, [-2.05, 1.25, -2.05]);
  s.add(chip(1.7, 1.1, 0.7), 0x5a3420, [-2.05, 1.4, 2.1]);
}

export const LIMO: CarSpec = {
  id: "limo",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.5, r: 0.99, w: 0.84, isFront: true },
    { x: F, z: -2.5, r: 0.99, w: 0.84, isFront: true },
    { x: R, z: 2.5, r: 0.99, w: 0.9, isFront: false },
    { x: R, z: -2.5, r: 0.99, w: 0.9, isFront: false },
  ],
  seat: { at: SEAT, size: 0.62 },
  roof: [-1.4, 3.8, 0],
  back: [-5.3, 2.7, 0],
  nose: [6.5, 1.3, 0],
  lamps: [],
  pipes: [
    [-6.25, 0.82, 1.8],
    [-6.25, 0.82, -1.8],
  ],
};
