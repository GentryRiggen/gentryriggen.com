import {
  ball,
  BRASS,
  crease,
  drum,
  fade,
  hoop,
  lathe,
  limb,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  archOf,
  bezel,
  CarSculpt,
  chip,
  CHROME,
  CREAM,
  cut,
  DARK,
  GLASS,
  guard,
  helm,
  loft,
  MAIN,
  plate,
  rbox,
  STEEL,
  tailLamp,
  TRIM,
  type Corner,
} from "./kit";

/** A 1950s ice cream van. There is no room inside for the driver. */

const W = 2.85;
const ROOF = 6.25;
const SEAT: At = [-0.75, ROOF + 0.3, 1.25];
const PINK = 0xe85a86;
const WAFER = 0xd9983f;
const VANILLA = 0xfff1cf;

/** An edge that has melted: runs of different lengths along x. */
function drips(from: number, to: number, runs: readonly number[]): Corner[] {
  const n = runs.length;
  const step = (to - from) / n;
  const out: Corner[] = [
    [to, 0.3],
    [from, 0.3],
  ];
  runs.forEach((d, i) => {
    const x = from + i * step;
    out.push(
      [x + step * 0.06, -0.12, 0.14],
      [x + step * 0.12, -d, 0.22],
      [x + step * 0.66, -d, 0.22],
      [x + step * 0.72, -0.12, 0.14]
    );
  });
  return out;
}

function build(): CarModel {
  const s = new CarSculpt();
  van(s);
  shop(s);
  cone(s);
  return { body: s.car() };
}

function van(s: CarSculpt): void {
  s.add(
    cut(
      [
        [-4.7, 1, 0.35],
        ...archOf(-2.85, 1.35, 1.68, 192, -12, 8),
        ...archOf(2.95, 1.35, 1.68, 192, -12, 8),
        [5, 1, 0.3],
        [5.2, 2.9, 0.9],
        [4.55, 3.7, 0.4],
        [3.8, ROOF, 0.9],
        [-4.7, ROOF, 0.8],
      ],
      W * 2,
      0.42,
      [],
      4
    ),
    MAIN
  );
  // A round snout.
  s.add(
    loft(
      [
        { x: 5.62, y0: 1.75, y1: 2.75, w: 0.8, q: 0.75 },
        { x: 5.5, y0: 1.5, y1: 3.05, w: 1.35, q: 0.7 },
        { x: 5.15, y0: 1.2, y1: 3.4, w: 1.85, q: 0.65 },
        { x: 4.6, y0: 1.2, y1: 3.7, w: 2, q: 0.65 },
      ],
      22
    ),
    MAIN
  );
  s.within([5.62, 2.2, 0], [0, 0, 0], () => {
    s.add(plate(1.9, 0.95, 0.42, 0.14), CHROME, [-0.02, 0, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(plate(1.6, 0.68, 0.3, 0.06), 0x101316, [0.07, 0, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    for (let i = -2; i <= 2; i += 1)
      s.add(chip(0.08, 0.66, 0.1), CHROME, [0.12, 0, i * 0.28]);
  });
  // Windscreen in two halves, on the slope of the front.
  s.within([4.2, 4.93, 0], [0, 0, 0.285], () => {
    for (const z of [-1.16, 1.16]) {
      s.add(plate(2.24, 1.72, 0.35, 0.14), CHROME, [0, 0, z], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      s.add(plate(2.02, 1.5, 0.27, 0.12), GLASS, [0.05, 0, z], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
    }
  });
  // Bumpers.
  for (const [x, w] of [
    [5.35, 2.5],
    [-4.85, 2.6],
  ])
    s.add(
      limb(
        [
          [x - Math.sign(x) * 0.7, 1.15, -w - 0.25],
          [x - Math.sign(x) * 0.12, 1.15, -w + 0.3],
          [x + Math.sign(x) * 0.12, 1.15, 0],
          [x - Math.sign(x) * 0.12, 1.15, w - 0.3],
          [x - Math.sign(x) * 0.7, 1.15, w + 0.25],
        ],
        0.24,
        10,
        7
      ),
      CHROME
    );
  s.both((z) => {
    bezel(s, [5.32, 2.45, z * 1.95], 0.44, 0.7);
    s.add(drum(0.19, 0.19, 0.2, 10), 0xf0951c, [5.12, 1.7, z * 2.2], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    for (const x of [-2.85, 2.95])
      s.add(guard(1.7, 0.75, 4, 176, 0.18, 0.12, 8), TRIM, [
        x,
        1.35,
        z * (W + 0.1),
      ]);
    // The lower half: a wave of trim from front to back.
    s.add(
      cut(
        [
          [-4.45, 2.95],
          [-4.45, 3.3, 0.1],
          [-1, 3.25, 1],
          [2.1, 3.25, 1],
          [3.4, 3.75, 1],
          [4.4, 3.5, 0.2],
          [4.8, 3.05, 0.2],
          [3.6, 3.35, 1],
          [2.2, 2.95, 1],
          [-1, 2.95, 1],
        ],
        0.1,
        0,
        [],
        2
      ),
      TRIM,
      [0, 0, z * (W + 0.03)]
    );
    // Cab door and its window.
    s.add(plate(1.35, 1.45, 0.3, 0.14), CHROME, [2.85, 4.75, z * W]);
    s.add(plate(1.14, 1.24, 0.22, 0.1), GLASS, [2.85, 4.75, z * (W + 0.03)]);
    s.add(chip(0.05, 3.3, 0.05), DARK, [1.95, 3.8, z * (W + 0.01)]);
    s.add(rbox(0.45, 0.13, 0.12, 0.05), CHROME, [2.25, 3.75, z * (W + 0.1)]);
    s.bar([4.1, 4.2, z * 2.8], [4.35, 4.7, z * 3.3], 0.06, CHROME, 6);
    s.add(drum(0.34, 0.34, 0.1, 14), CHROME, [4.35, 4.85, z * 3.4], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    // Icing, melting off the roof.
    s.add(
      cut(drips(-4.35, 3.55, [0.5, 0.95, 0.4, 0.7, 1, 0.45]), 0.16, 0, [], 2),
      TRIM,
      [0, ROOF - 0.75, z * (W + 0.02)]
    );
    tailLamp(s, [-4.7, 2.2, z * 2.25], 0.26);
    // Back doors.
    s.add(plate(1.5, 1.35, 0.3, 0.14), CHROME, [-4.7, 4.35, z * 1.05], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(plate(1.28, 1.13, 0.22, 0.1), GLASS, [-4.73, 4.35, z * 1.05], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(chip(0.12, 0.6, 0.12), CHROME, [-4.78, 2.9, z * 0.28]);
  });
  s.add(chip(0.05, 4.2, 0.06), DARK, [-4.71, 3.5, 0]);
  s.add(
    cut(drips(-2.35, 2.35, [0.6, 0.95, 0.35, 0.7]), 0.16, 0, [], 2),
    TRIM,
    [-4.72, ROOF - 0.78, 0],
    1,
    [0, Math.PI / 2, 0]
  );
  s.add(plate(1.3, 0.5, 0.1, 0.1), CREAM, [-4.75, 1.85, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.bar([-3.5, 0.95, 1.4], [-5.1, 0.95, 1.4], 0.18, CHROME, 9);
  // On the roof: a rail, a cushion, and a wheel that goes down to the cab.
  s.add(
    limb(
      [
        [-4, ROOF + 0.5, -2.2],
        [1, ROOF + 0.5, -2.25],
        [1.4, ROOF + 0.5, -1.8],
        [1.4, ROOF + 0.5, 1.8],
        [1, ROOF + 0.5, 2.55],
        [-4, ROOF + 0.5, 2.55],
        [-4.3, ROOF + 0.5, 2.1],
        [-4.3, ROOF + 0.5, -1.8],
      ],
      0.08,
      22,
      4,
      true
    ),
    CHROME
  );
  for (const x of [-3.9, -1.5, 0.9])
    for (const z of [-2.24, 2.55])
      s.bar([x, ROOF - 0.2, z], [x, ROOF + 0.5, z], 0.07, CHROME, 5);
  s.add(rbox(1.9, 0.42, 1.9, 0.18), 0xb4303a, [SEAT[0], ROOF + 0.12, SEAT[2]]);
  helm(s, SEAT, 0.95);
  s.bar(
    [SEAT[0] + 2.35, ROOF - 0.2, SEAT[2]],
    [SEAT[0] + 2.35, SEAT[1] + 1.8, SEAT[2]],
    0.1,
    STEEL,
    7
  );
}

/** The hatch on one side, and on the other what there is to eat. */
function shop(s: CarSculpt): void {
  const z = W;
  s.add(plate(3.3, 1.75, 0.2, 0.16), CREAM, [-0.7, 4.35, z]);
  s.add(plate(2.98, 1.42, 0.12, 0.12), 0x2b1d1a, [-0.7, 4.37, z + 0.05]);
  // Inside: a shelf of tubs.
  [0x8a5a34, PINK, 0xf4e3a6, 0x86c98c, 0x5aa9d6].forEach((c, i) =>
    s.add(drum(0.2, 0.23, 0.34, 8), c, [-1.8 + i * 0.55, 3.95, z + 0.22])
  );
  s.add(rbox(3.5, 0.18, 0.95, 0.08), CHROME, [-0.7, 3.55, z + 0.42]);
  for (const x of [-2.1, 0.7])
    s.bar([x, 3.5, z + 0.7], [x, 2.95, z + 0.05], 0.06, CHROME, 6);
  // Three cones in a stand.
  [VANILLA, PINK, 0x7a4a2c].forEach((c, i) => {
    const x = 0.05 + i * 0.36;
    s.add(drum(0.03, 0.15, 0.42, 8), WAFER, [x, 3.86, z + 0.66]);
    s.add(ball(8, 6), c, [x, 4.13, z + 0.66], 0.18);
  });
  // The awning: stripes, each with a round end.
  const N = 8;
  for (let i = 0; i < N; i += 1) {
    const x = -2.5 + ((i + 0.5) / N) * 3.6;
    const paint = i % 2 ? 0xfaf3e2 : 0xd0342c;
    const wide = 3.6 / N;
    s.within([x, 5.35, z], [0.52, 0, 0], () => {
      s.add(chip(wide, 0.12, 1.5), paint, [0, 0, 0.75]);
    });
    s.add(drum(wide / 2, wide / 2, 0.12, 12), paint, [x, 4.52, z + 1.28], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  }
  for (const x of [-2.4, 1])
    s.bar([x, 4.62, z + 1.2], [x, 3.95, z + 0.05], 0.05, CHROME, 6);
  // The other side: three lollies as tall as you are.
  s.add(plate(3.7, 1.8, 0.3, 0.12), CREAM, [-0.75, 4.3, -z]);
  const y = -z - 0.1;
  const stick = (x: number) =>
    s.add(chip(0.16, 0.6, 0.1), 0xd8b070, [x, 3.72, y]);
  stick(-2);
  s.add(plate(0.74, 1.1, 0.34, 0.24, 0.08), 0xd8301c, [-2, 4.52, y]);
  s.add(chip(0.78, 0.26, 0.28), 0xfff6e0, [-2, 4.5, y]);
  stick(-0.75);
  s.add(plate(0.8, 0.5, 0.05, 0.22, 0.08), 0x3f9c4c, [-0.75, 4.16, y]);
  s.add(
    cut(
      [
        [-0.4, 0, 0.05],
        [0.4, 0, 0.05],
        [0.12, 0.72, 0.12],
        [-0.12, 0.72, 0.12],
      ],
      0.22,
      0.07
    ),
    0xe2452f,
    [-0.75, 4.4, y]
  );
  stick(0.5);
  s.add(drum(0.52, 0.52, 0.24, 18), 0x4a2a1a, [0.5, 4.5, y], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.add(hoop(0.3, 0.07, 14, 5), VANILLA, [0.5, 4.5, y - 0.13]);
  s.add(ball(8, 6), PINK, [0.5, 4.5, y - 0.12], 0.13);
}

/** Nearly as big as the van, and in a hurry to melt. */
function cone(s: CarSculpt): void {
  s.within([2.75, ROOF - 0.1, -0.35], [0.03, 0, -0.1], () => {
    s.add(
      lathe(
        [
          [0.95, 0],
          [0.95, 0.22],
          [0.72, 0.5],
          [0.6, 0.5],
        ],
        16,
        0.5
      ),
      CHROME
    );
    const at = (t: number) => 0.38 + 1.05 * t;
    s.add(
      lathe(
        [
          [0.3, 0.1],
          [at(1), 3],
          [at(1) + 0.16, 3.05],
          [at(1) + 0.2, 3.4],
          [at(1), 3.45],
        ],
        16,
        0.5
      ),
      fade(0, 0xb8742a, 3.2, 0xe3a653)
    );
    // Waffle, winding both ways.
    for (const way of [1, -1])
      for (let i = 0; i < 6; i += 1) {
        const pts = Array.from({ length: 5 }, (_, k): At => {
          const t = k / 4;
          const a = (i / 6) * Math.PI * 2 + way * t * 1.7;
          const r = at(t) * 0.995 + 0.01;
          return [Math.cos(a) * r, 0.1 + 2.95 * t, Math.sin(a) * r];
        });
        s.add(limb(pts, 0.055, 5, 3), 0xa9642a);
      }
    // Soft ice, three times round and a curl on top.
    s.add(
      crease(
        limb(
          Array.from({ length: 30 }, (_, i): At => {
            const u = i / 29;
            const a = u * Math.PI * 2 * 3.3;
            const r = 0.95 * (1 - u) ** 0.85;
            return [Math.cos(a) * r, 3.65 + 2.1 * u, Math.sin(a) * r];
          }),
          (u) => 0.68 * (1 - u) ** 0.8 + 0.06,
          34,
          8
        ),
        1.3
      ),
      fade(3.2, 0xf0cf9c, 4.6, VANILLA)
    );
    s.add(ball(10, 6), VANILLA, [0, 3.9, 0], [1.1, 0.8, 1.1]);
    // Sauce running down.
    const runs: [a: number, long: number][] = [
      [0.2, 1.3],
      [1, 0.8],
      [2.5, 1.9],
      [3.5, 1],
      [4.1, 2.3],
      [5.2, 1.2],
    ];
    for (const [a, long] of runs) {
      const p = (r: number, y: number): At => [
        Math.cos(a) * r,
        y,
        Math.sin(a) * r,
      ];
      const low = 3.2 - long;
      const skin = (y: number) => at(y / 2.95) + 0.05;
      s.add(
        limb(
          [
            p(0.7, 4.2),
            p(1.35, 4.02),
            p(1.68, 3.62),
            p(1.67, 3.2),
            p(1.5, 2.95),
            p(skin((low + 2.9) / 2), (low + 2.9) / 2),
            p(skin(low), low),
          ],
          (u) => 0.24 + 0.05 * Math.sin(u * 9),
          7,
          5
        ),
        PINK
      );
      s.add(ball(6, 5), PINK, p(skin(low), low), [0.25, 0.3, 0.25]);
    }
    // A flake, and a cherry.
    s.within([-0.55, 5, 0.75], [0.5, 0, 0.4], () => {
      for (const [x, q] of [
        [0, 0],
        [0.17, 0.1],
        [0.06, 0.17],
      ])
        s.add(chip(0.24, 2, 0.24), 0x5a3018, [x, 0.3, q], 1, [0, x * 4, 0]);
    });
    s.add(ball(10, 7), 0xc4182a, [0, 5.95, 0], 0.36);
    s.add(
      limb(
        [
          [0, 6.25, 0],
          [0.1, 6.6, 0],
          [0.35, 6.85, 0.05],
        ],
        0.045,
        5,
        4
      ),
      0x4f7a2c
    );
  });
  // The chimes' loudspeaker.
  s.within([3.2, ROOF + 0.45, 1.75], [0, 0, -Math.PI / 2], () => {
    s.add(
      lathe(
        [
          [0.12, -0.6],
          [0.16, 0],
          [0.32, 0.35],
          [0.62, 0.62],
          [0.58, 0.64],
          [0.2, 0.2],
          [0, 0.15],
        ],
        14,
        0.8
      ),
      BRASS
    );
  });
  s.bar([2.9, ROOF - 0.1, 1.75], [2.9, ROOF + 0.4, 1.75], 0.08, DARK, 6);
}

export const ICECREAM: CarSpec = {
  id: "icecream",
  build,
  wheels: [
    { x: 2.95, z: 2.7, r: 1.35, w: 1.1, isFront: true },
    { x: 2.95, z: -2.7, r: 1.35, w: 1.1, isFront: true },
    { x: -2.85, z: 2.7, r: 1.35, w: 1.1, isFront: false },
    { x: -2.85, z: -2.7, r: 1.35, w: 1.1, isFront: false },
  ],
  seat: { at: SEAT, size: 0.95 },
  roof: [-2.5, ROOF, -0.95],
  back: [-4.1, ROOF, 0],
  nose: [5.7, 1.5, 0],
  lamps: [
    { at: [5.32, 2.45, 1.95], r: 0.4 },
    { at: [5.32, 2.45, -1.95], r: 0.4 },
  ],
  pipes: [[-5.15, 0.95, 1.4]],
};
