import {
  ball,
  beam,
  BRASS,
  drum,
  GOLD,
  hoop,
  limb,
  patchy,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { both, CarSculpt } from "./shape";

/** The Titanic, car size: what you get for mending the big one, or for asking. */

const WHITE = patchy(0xf6f1e4, 0xe9e1cd, 1.5, 0.3);
const RED = patchy(0xa2301f, 0x8a2518, 1.5, 0.4);
const BLACK = 0x1c1d22;
const PLANK = patchy(0xc99a5e, 0xb48646, 0.7, 0.3);
const GLASS = 0x22343e;
const WHEELS = [
  { x: 3, z: 2.75, r: 1.4, w: 1, isFront: true },
  { x: -3.1, z: 2.75, r: 1.5, w: 1.1, isFront: false },
];
const LOW = 1.15;
const HIGH = 3.7;

const wide = (x: number) => {
  const u = x / 5.6;
  const bow = u > 0.3 ? 1 - ((u - 0.3) / 0.7) ** 2.1 : 1;
  const stern = u < -0.55 ? 1 - 0.6 * ((-u - 0.55) / 0.45) ** 2.2 : 1;
  return 1.85 * Math.max(0.02, Math.min(bow, stern));
};
const rise = (x: number) => 0.55 * (x / 5.6) ** 2;
const side = (x: number, v: number, out = 0): At => [
  x + (x > 4 ? 0.5 * (v - 0.4) * ((x - 4) / 1.6) : 0),
  LOW + (HIGH - LOW + rise(x)) * v,
  wide(x) * Math.min(1, 0.35 + (Math.max(0, v) / 0.34) ** 0.7) + out,
];

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  both((z) => {
    // Red under, painted above, and a white band at the top.
    for (const [v0, v1, what] of [
      [0, 0.3, "red"],
      [0.3, 0.86, "main"],
      [0.86, 1, "white"],
    ] as const) {
      const g = sheet(
        (u, v) => {
          const [x, y, w] = side(
            -5.6 + 11.2 * (z > 0 ? u : 1 - u),
            v0 + (v1 - v0) * v,
            what === "main" ? 0.03 : 0.05
          );
          return [x, y, w * z];
        },
        16,
        what === "main" ? 3 : 2,
        { thick: 0.16, angle: 0.8 }
      );
      if (what === "main") s.coat(g, "main");
      else s.add(g, what === "red" ? RED : WHITE);
    }
    s.add(
      limb(
        Array.from({ length: 10 }, (_, i): At => {
          const [x, y, w] = side(-5.5 + i * 1.22, 0.86, 0.1);
          return [x, y, w * z];
        }),
        0.07,
        16,
        5
      ),
      GOLD
    );
    for (let x = -4.4; x < 4.2; x += 0.86) {
      const [px, y, w] = side(x, 0.62, 0.06);
      s.add(hoop(0.21, 0.055, 10, 4), BRASS, [px, y, w * z]);
      lit.add(
        ball(8, 4),
        0xffc65a,
        [px, y, (w - 0.05) * z],
        [0.19, 0.19, 0.12]
      );
    }
    // A boat each side.
    for (const x of [-2.3, -0.2]) {
      s.add(ball(10, 6), WHITE, [x, 5.05, z * 1.35], [0.8, 0.32, 0.36]);
      s.add(beam(1.5, 0.1, 0.62), 0x9a6336, [x, 5.24, z * 1.35]);
    }
  });
  // Her flat back.
  for (const [v0, v1, isPaint] of [
    [0, 0.3, false],
    [0.3, 1, true],
  ] as const) {
    const g = sheet(
      (u, v) => {
        const [x, y, w] = side(-5.58, v0 + (v1 - v0) * v);
        return [x, y, w * (2 * u - 1)];
      },
      4,
      3,
      { thick: 0.12, angle: 0.8 }
    );
    if (isPaint) s.coat(g, "main");
    else s.add(g, RED);
  }
  s.add(
    sheet(
      (v, u) => {
        const x = -5.5 + 11 * u;
        return [x, HIGH - 0.12 + rise(x), (2 * v - 1) * (wide(x) - 0.02)];
      },
      2,
      14,
      { thick: 0.12 }
    ),
    PLANK
  );
  // Cabins, with a window for everybody.
  for (const [x0, x1, y, w] of [
    [-3.7, 1.5, 3.7, 1.42],
    [-3.3, 1.1, 4.32, 1.2],
  ]) {
    s.add(beam(x1 - x0, 0.6, w * 2), WHITE, [(x0 + x1) / 2, y + 0.3, 0]);
    s.add(beam(x1 - x0 + 0.24, 0.09, w * 2 + 0.24), PLANK, [
      (x0 + x1) / 2,
      y + 0.62,
      0,
    ]);
    both((z) => {
      for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.55)
        s.add(beam(0.3, 0.28, 0.08), GLASS, [x, y + 0.33, z * w]);
    });
  }
  // Four funnels, raked back.
  for (let i = 0; i < 4; i += 1)
    s.within([0.75 - i * 1.16, 4.9, 0], [0, 0, 0.12], () => {
      s.coat(drum(0.46, 0.46, 1.6, 18), "trim", [0, 0.8, 0]);
      s.add(drum(0.48, 0.48, 0.55, 18, 1, true), BLACK, [0, 1.85, 0]);
      s.add(drum(0.42, 0.42, 0.1, 18), 0x0c0d10, [0, 1.9, 0]);
      s.add(hoop(0.48, 0.05, 18, 5), BLACK, [0, 2.12, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      for (const y of [0.1, 0.9])
        s.add(hoop(0.475, 0.04, 18, 5), GOLD, [0, y, 0], 1, [
          Math.PI / 2,
          0,
          0,
        ]);
    });
  // Masts, a bell, and a big wheel to hold on to.
  s.add(
    limb(
      [
        [4.1, 3.8, 0],
        [4.0, 7.2, 0],
      ],
      [0.11, 0.06],
      3,
      7
    ),
    0xe9a13a
  );
  s.add(drum(0.28, 0.38, 0.46, 12), WHITE, [4.18, 5.7, 0]);
  s.add(
    limb(
      [
        [-4.5, 3.9, 0],
        [-4.6, 6.6, 0],
      ],
      [0.1, 0.05],
      3,
      7
    ),
    0xe9a13a
  );
  s.add(beam(0.36, 0.7, 1.9), WHITE, [3.15, 4.0, 0]);
  s.add(hoop(0.42, 0.07, 16, 6), 0x9a6336, [2.85, 4.75, 0], 1, [
    0,
    Math.PI / 2,
    -0.3,
  ]);
  // Her propeller goes round in the wind.
  for (let i = 0; i < 3; i += 1)
    s.add(
      ball(8, 5),
      GOLD,
      [-5.75, 1.75 + 0.42 * Math.cos(i * 2.094), 0.42 * Math.sin(i * 2.094)],
      [0.1, 0.46, 0.24],
      [i * 2.094, 0, 0]
    );
  s.add(ball(8, 6), GOLD, [-5.8, 1.75, 0], 0.22);
  // Axles.
  for (const { x, r, z } of WHEELS)
    s.add(beam(0.4, 0.4, z * 2), 0x3b4046, [x, r, 0]);
  return { body: s.car(), glow: lit.bare() };
}

export const titanic: CarSpec = {
  id: "titanic",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [2, 3.75, 0], size: 0.92 },
  roof: [-1, 7.2, 0],
  back: [-4.6, 4.3, 0],
  nose: [5.5, 3.2, 0],
  lamps: [
    { at: [4.75, 3.35, 0.95], r: 0.26 },
    { at: [4.75, 3.35, -0.95], r: 0.26 },
  ],
  pipes: [
    [-5.3, 3, 0.5],
    [-5.3, 3, -0.5],
  ],
};
