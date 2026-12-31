import { lathe, sheet, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, CREAM, MAIN, rbox, TRIM } from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import { dash, lens, mirror, numberPlate, ring, tub, tube } from "./fittings";

/** A loaf on wheels with a tent in its roof: two paints with a bright line
 *  between, curtains in every window and the spare on its nose. */

const [F, R] = [3.15, -3.15];
const SEAT: At = [1.75, 2.15, -1.2];
/** The living room's windows. */
const PANES: readonly (readonly [number, number])[] = [
  [1.5, -0.74],
  [-1.12, -3.36],
];

function build(): CarModel {
  const c = new Coach({
    nose: 4.95,
    tail: -5.15,
    axles: [F, R],
    arch: [1.2, 1.12],
    half: [
      [4.95, 2.62],
      [4.4, 2.94],
      [3, 3.08],
      [-3.8, 3.08],
      [-4.7, 2.94],
      [-5.15, 2.7],
    ],
    sill: [
      [4.95, 1.02],
      [4, 0.88],
      [-4.2, 0.88],
      [-5.15, 1.08],
    ],
    belt: [
      [4.95, 3.3],
      [-5.15, 3.3],
    ],
    deck: [
      [4.95, 3.42],
      [-5.15, 3.42],
    ],
    side: [
      [0, 0.24],
      [0.12, 0.06],
      [0.45, 0],
      [0.92, 0.03],
      [1, 0.12],
    ],
    crown: 3,
    prow: [
      [1, -0.14],
      [1.7, 0.05],
      [2.6, 0.02],
      [3.4, -0.12],
    ],
    stern: [
      [1, -0.14],
      [1.8, 0.02],
      [3.4, -0.04],
    ],
    bow: [0.5, 0.26],
    across: [0.97, 0.88, 0.45],
  });
  c.cabin({
    rail: [
      [4.76, 3.34],
      [4.2, 4.9],
      [3.62, 5.62],
      [-4.1, 5.78],
      [-4.85, 5.3],
      [-5.12, 3.34],
    ],
    top: [2, 3],
    base: [
      [4.76, 2.72],
      [4.1, 2.92],
      [2.6, 3.0],
      [-4.0, 3.0],
      [-5.12, 2.72],
    ],
    lean: 0.08,
    bend: 0.05,
    crown: 0.26,
    bow: [0.5, 0.26],
    windows: [
      [
        [4.06, 3.62, 0.14],
        [3.62, 4.98, 0.24],
        [2.0, 5.04, 0.16],
        [2.0, 3.62, 0.14],
      ],
      ...PANES.map(
        ([a, b]) =>
          [
            [a, 3.62, 0.14],
            [a, 5.04, 0.14],
            [b, 5.04, 0.14],
            [b, 3.62, 0.14],
          ] as const
      ),
    ],
    front: [
      [-0.9, 0.16, 0.12],
      [0.9, 0.16, 0.12],
      [0.86, 0.78, 0.14],
      [-0.86, 0.78, 0.14],
    ],
    rear: [
      [-0.7, 0.26, 0.06],
      [0.7, 0.26, 0.06],
      [0.66, 0.7, 0.06],
      [-0.66, 0.7, 0.06],
    ],
    pillars: TRIM,
    roof: TRIM,
    lining: 0x9c7f58,
  });
  c.shell().house();
  nose(c);
  flanks(c);
  tail(c);
  tent(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  c.both((z) => {
    s.within([5.2, 2.36, z * 1.98], [0, 0, -Math.PI / 2], () => {
      s.add(ring(0.46, 0.2, 15), CHROME);
    });
    c.head.add(lens(0.38, 0.16), 0xfff6dc, [5.27, 2.36, z * 1.98]);
    c.tail.add(lens(0.14, 0.1, 9), LIGHT.amber, [5.12, 2.98, z * 2.02]);
    // Bumper horns.
    s.add(chip(0.24, 0.56, 0.22), CHROME, [5.72, 1.36, z * 1.3]);
  });
  // The spare: a tyre, a painted cover, a chrome middle, a strap.
  s.within([5.72, 2.28, 0], [0, 0, -Math.PI / 2], () => {
    s.add(
      lathe(
        [
          [0, -0.3],
          [0.8, -0.3],
          [0.98, -0.18],
          [1.0, 0.1],
          [0.88, 0.24],
          [0.76, 0.24],
        ],
        22,
        0.7
      ),
      0x202326
    );
    s.add(
      lathe(
        [
          [0.78, 0.22],
          [0.72, 0.32],
          [0.4, 0.38],
          [0, 0.4],
        ],
        22,
        0.7
      ),
      TRIM
    );
    s.add(
      lathe(
        [
          [0.3, 0.38],
          [0.24, 0.48],
          [0, 0.52],
        ],
        12,
        0.6
      ),
      CHROME
    );
  });
  s.add(
    tube(
      [
        [4.3, 1.25, -3.08],
        [5.0, 1.25, -2.88],
        [5.42, 1.25, -2],
        [5.62, 1.25, 0],
        [5.42, 1.25, 2],
        [5.0, 1.25, 2.88],
        [4.3, 1.25, 3.08],
      ],
      0.18,
      12,
      6
    ),
    CHROME
  );
  // The post down the middle of the windscreen, and two wipers.
  const post = [0.16, 0.36, 0.57, 0.78].map((u) => c.over.on(0, u * 2.6));
  for (let i = 0; i + 1 < post.length; i += 1)
    s.bar(post[i], post[i + 1], 0.06, TRIM, 5);
  for (const z of [-0.5, 0.62]) {
    const [a, b] = [c.over.on(z - 0.1, 0.42), c.over.on(z + 0.12, 1.15)];
    s.bar([a[0] + 0.06, a[1], a[2]], [b[0] + 0.06, b[1], b[2]], 0.03, BLACK, 4);
  }
}

function flanks(c: Coach): void {
  const { s } = c;
  // The bright line where the paints meet, all the way round.
  const wrap = { wide: 0.13, paint: 0xc9d3da, lift: 0.035 };
  c.line(
    "side",
    [
      [4.95, 3.24],
      [-5.15, 3.24],
    ],
    wrap
  );
  c.line(
    "front",
    [
      [-2.6, 3.24],
      [2.6, 3.24],
    ],
    wrap
  );
  c.line(
    "rear",
    [
      [-2.6, 3.24],
      [2.6, 3.24],
    ],
    wrap
  );
  c.line("side", [
    [4.3, 3.2],
    [4.36, 2.3],
  ]);
  c.line("side", [
    [1.9, 3.2],
    [1.9, 1.0],
  ]);
  c.panel("side", oblong(2.24, 2.78, 0.44, 0.11, 0.03), CHROME, { lift: 0.1 });
  // Two doors on the pavement side, to step out onto the sand by.
  c.shut("right", [
    [1.6, 1.05, 0.12],
    [1.6, 3.16],
    [-1.76, 3.16],
    [-1.76, 1.05, 0.12],
  ]);
  c.line("right", [
    [-0.08, 3.16],
    [-0.08, 1.05],
  ]);
  c.panel("right", oblong(-0.42, 2.72, 0.4, 0.11, 0.03), CHROME, { lift: 0.1 });
  // Where the engine breathes.
  for (let i = 0; i < 5; i += 1)
    c.panel("side", oblong(-4.05 - i * 0.14, 2.82, 0.07, 0.42, 0), BLACK, {
      lift: 0.02,
      deep: 0,
    });
  c.panel(
    "side",
    [
      [1.86, 0.94],
      [1.86, 1.1],
      [-1.86, 1.1],
      [-1.86, 0.94],
    ],
    CHROME,
    { lift: 0.05, da: 1.9 }
  );
  mirror(s, [4.1, 3.8, 2.96], CHROME, 0.95);
}

function tail(c: Coach): void {
  const { s } = c;
  c.shut("rear", [
    [-1.7, 1.35, 0.2],
    [1.7, 1.35, 0.2],
    [1.7, 2.45, 0.2],
    [-1.7, 2.45, 0.2],
  ]);
  s.add(chip(0.12, 0.14, 0.5), CHROME, [-5.46, 1.5, 0]);
  numberPlate(s, [-5.48, 2.05, 0], -1, 0, 1.1);
  for (let i = 0; i < 3; i += 1)
    c.panel("rear", oblong(0, 2.66 + i * 0.14, 1.9, 0.07, 0), BLACK, {
      lift: 0.02,
      deep: 0,
    });
  c.both((z) => {
    s.within([-5.14, 2.3, z * 2.22], [0, 0, Math.PI / 2], () => {
      s.add(ring(0.27, 0.12, 10), CHROME);
    });
    const back = (g = lens(0.21, 0.12, 12)) => g.rotateY(Math.PI);
    c.tail.add(back(), LIGHT.tail, [-5.18, 2.3, z * 2.22]);
    c.brake.add(back(lens(0.23, 0.14, 12)), LIGHT.brake, [
      -5.18,
      2.3,
      z * 2.22,
    ]);
    s.add(chip(0.24, 0.56, 0.22), CHROME, [-5.7, 1.36, z * 1.3]);
  });
  s.add(
    tube(
      [
        [-4.5, 1.28, -3.06],
        [-5.15, 1.28, -2.88],
        [-5.52, 1.28, -2],
        [-5.62, 1.28, 0],
        [-5.52, 1.28, 2],
        [-5.15, 1.28, 2.88],
        [-4.5, 1.28, 3.06],
      ],
      0.18,
      12,
      6
    ),
    CHROME
  );
}

/** The roof, up on canvas. */
function tent(c: Coach): void {
  const { s } = c;
  const [x0, x1] = [-3.5, 2.1];
  const [mid, half] = [(x0 + x1) / 2, 1.95];
  const [low, high] = [5.7, 6.95];
  s.add(chip(x1 - x0 + 0.5, 0.24, half * 2 + 0.44), CHROME, [mid, 5.98, 0]);
  // Striped cloth, gathered in the middle by its folds.
  const N = 14;
  const wall = (at: (u: number, v: number) => At, n: number) => {
    for (const odd of [0, 1])
      s.add(
        sheet(at, n, 2, {
          thick: 0,
          keep: (u) => Math.floor(u * n) % 2 === odd,
        }),
        odd ? CREAM : MAIN
      );
  };
  const fold = (v: number) => 0.16 * Math.sin(v * Math.PI);
  const up = (v: number) => low + (high - low) * v;
  wall((u, v) => [x0 + (x1 - x0) * u, up(v), half - fold(v)], N);
  wall((u, v) => [x1 - (x1 - x0) * u, up(v), fold(v) - half], N);
  wall((u, v) => [x1 - fold(v), up(v), half * (1 - 2 * u)], 9);
  wall((u, v) => [x0 + fold(v), up(v), half * (2 * u - 1)], 9);
  // A net window each side, with a dark evening behind it.
  c.both((z) => {
    s.add(chip(1.9, 0.62, 0.05), CREAM, [mid, 6.4, z * (half - 0.1)]);
    s.add(chip(1.7, 0.46, 0.05), COAL, [mid, 6.4, z * (half - 0.08)]);
  });
  s.add(rbox(x1 - x0 + 0.6, 0.34, half * 2 + 0.5, 0.16), TRIM, [mid, 7.08, 0]);
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, -4.7, 4.4, 2.75, 1.1, 3.35);
  dash(s, 4.0, 3.2, 2.5, SEAT, 0.84);
  for (const z of [SEAT[2], -SEAT[2]]) {
    s.add(chip(1.3, 0.45, 1.5), 0xd9a441, [1.5, 2.0, z]);
    s.add(chip(0.4, 1.7, 1.4), 0xd9a441, [0.75, 2.9, z], 1, [0, 0, 0.12]);
  }
  // A bed and a cupboard.
  s.add(chip(2.4, 0.9, 5.2), 0xd9a441, [-3.6, 2.5, 0]);
  s.add(chip(2.2, 2.3, 1.0), 0xa87a45, [-1.1, 2.4, -2.15]);
  // Curtains, tied back at both ends of every window.
  c.both((z) => {
    for (const [a, b] of PANES)
      for (const [x, way] of [
        [a, -1],
        [b, 1],
      ])
        s.add(
          sheet(
            (u, v) => [
              x + way * (z * way > 0 ? u : 1 - u) * (0.46 + 0.3 * v ** 2),
              3.5 + v * 1.6,
              z * (2.76 - 0.18 * v + 0.06 * Math.cos(u * 15)),
            ],
            5,
            2,
            { thick: 0, angle: 0.3 }
          ),
          0xf0ead6
        );
  });
}

export const CAMPER: CarSpec = {
  id: "camper",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.56, r: 1.1, w: 0.86, isFront: true },
    { x: F, z: -2.56, r: 1.1, w: 0.86, isFront: true },
    { x: R, z: 2.56, r: 1.1, w: 0.86, isFront: false },
    { x: R, z: -2.56, r: 1.1, w: 0.86, isFront: false },
  ],
  seat: { at: SEAT, size: 0.84 },
  roof: [-0.7, 7.25, 0],
  back: [-4.4, 5.98, 0],
  nose: [6.15, 1.5, 0],
  lamps: [],
  pipes: [[-5.75, 0.95, -1.9]],
};
