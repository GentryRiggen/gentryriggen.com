import {
  ball,
  CHROME,
  drum,
  hoop,
  IRON,
  lathe,
  limb,
  metal,
  patchy,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { BACKWARDS, both, bowl, CarSculpt, steer } from "./shape";

/** A flying saucer, flown at last by somebody sensible. */

const R = 4.4;
const DISH = metal(0x59636c, 0.55);
const PANELS = 12;
/** The top: how high it is `r` from the middle. */
const top = (r: number) => 2.95 + 1.25 * (1 - (r / R) ** 2) ** 0.8;
const ring = (n: number, r: number, turn = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  // The dish inside, dark where the panels leave gaps.
  s.add(
    lathe(
      [
        [0, 1.78],
        [1.1, 1.72],
        [1.35, 1.62],
        [1.7, 1.68],
        [2.5, 2.02],
        [3.7, 2.55],
        [4.2, 2.75],
        [4.2, 3],
        ...[3.9, 3.2, 2.4, 1.7].map((r): [number, number] => [r, top(r) - 0.1]),
      ],
      40,
      0.5
    ),
    DISH
  );
  // Painted panels, each with a gap round it.
  for (let i = 0; i < PANELS; i += 1) {
    const a0 = (i / PANELS) * Math.PI * 2;
    const da = (Math.PI * 2) / PANELS;
    s.coat(
      sheet(
        (u, v) => {
          const r = 1.95 + (3.98 - 1.95) * v;
          const gap = 0.045 / r;
          const a = a0 + gap + (da - gap * 2) * u;
          return [Math.cos(a) * r, top(r) + 0.04, Math.sin(a) * r];
        },
        3,
        4,
        { thick: 0.14, angle: 0.7 }
      ),
      "main"
    );
  }
  // The rim: a fat bumper all the way round, lamps let into it.
  s.coat(
    lathe(
      [
        [3.55, 2.5],
        [3.95, 2.52],
        [4.3, 2.5],
        [4.46, 2.64],
        [4.5, 2.85],
        [4.42, 3.05],
        [4.22, 3.18],
        [3.98, 3.2],
      ],
      44,
      0.9
    ),
    "trim"
  );
  ring(16, 4.47, 0.5).forEach(([x, z], i) => {
    const a = Math.atan2(z, x);
    s.add(hoop(0.2, 0.05, 10, 4), CHROME, [x, 2.82, z], 1, [
      0,
      Math.PI / 2 - a,
      0,
    ]);
    lit.add(
      ball(7, 4),
      [0xffd23c, 0x6ff0e0, 0xff7ab0, 0xa8ff6a][i % 4],
      [x, 2.82, z],
      0.17
    );
  });
  // Screws on the panels.
  for (const [x, z] of [
    ...ring(PANELS, 3.72, 0.16),
    ...ring(PANELS, 3.72, 0.84),
    ...ring(PANELS, 2.18, 0.26),
    ...ring(PANELS, 2.18, 0.74),
  ])
    s.add(
      ball(4, 2),
      0x9aa4aa,
      [x, top(Math.hypot(x, z)) + 0.05, z],
      [0.075, 0.05, 0.075]
    );

  // Underneath: a glowing ring, and what it hums out of.
  lit.add(
    hoop(2.15, 0.2, 32, 5),
    0x7dfff0,
    [0, 1.84, 0],
    [1, 1, 0.7],
    [Math.PI / 2, 0, 0]
  );
  lit.add(
    lathe(
      [
        [0, 1.55],
        [0.6, 1.58],
        [0.85, 1.7],
      ],
      20,
      1
    ),
    (c, x, _y, z) => c.set(Math.hypot(x, z) < 0.3 ? 0xffffff : 0x7dfff0)
  );
  s.add(hoop(0.95, 0.14, 24, 6), CHROME, [0, 1.68, 0], 1, [Math.PI / 2, 0, 0]);
  for (const r of [1.88, 2.44])
    s.add(hoop(r, 0.07, 36, 4), CHROME, [0, 1.76 + (r - 1.88) * 0.4, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  for (const [x, z] of ring(3, 3.1, 0.5)) {
    s.add(
      lathe(
        [
          [0, 1.72],
          [0.36, 1.78],
          [0.5, 2],
          [0.5, 2.4],
        ],
        14,
        0.9
      ),
      IRON,
      [x, 0, z]
    );
    lit.add(ball(8, 5), 0xffd23c, [x, 1.78, z], [0.2, 0.1, 0.2]);
  }

  // The cockpit: a collar, a bucket seat, half a dome.
  s.coat(
    lathe(
      [
        [2.12, 3.9],
        [2.05, 4.22],
        [1.78, 4.52],
        [1.6, 4.48],
        [1.55, 4.1],
      ],
      32
    ),
    "trim"
  );
  s.add(drum(1.62, 1.62, 0.08, 28), 0x15181c, [0, 4.14, 0]);
  s.add(hoop(1.7, 0.11, 32, 6), CHROME, [0, 4.5, 0], 1, [Math.PI / 2, 0, 0]);
  const glass = (u: number, v: number): At => {
    // From one ear round the front to the other; cut away behind.
    const a = (0.5 - u) * 2 * 1.95;
    const up = v * 1.2;
    const r = 1.66 * Math.cos(up * 0.93);
    return [Math.cos(a) * r, 4.52 + 1.75 * Math.sin(up), Math.sin(a) * r];
  };
  s.coat(
    sheet(
      (u, v) =>
        glass(u, v * (0.42 + 0.58 * Math.max(0, Math.sin(Math.PI * u)) ** 0.8)),
      18,
      5,
      { thick: 0.07, angle: 0.9 }
    ),
    "glass"
  );
  const edge = Array.from({ length: 17 }, (_, i): At => {
    const u = i / 16;
    return glass(u, 0.42 + 0.58 * Math.max(0, Math.sin(Math.PI * u)) ** 0.8);
  });
  s.add(limb([glass(0, 0), ...edge, glass(1, 0)], 0.085, 34, 6), CHROME);
  steer(s, [0.95, 5.15, 0], 0.45);

  // Aerials, one bent.
  for (const [z, x, y] of [
    [1, -2.35, 7.3],
    [-1, -2.1, 6.9],
  ]) {
    s.add(drum(0.24, 0.13, 0.35, 10), CHROME, [-1.7, 4.06, z * 1.75]);
    s.add(
      limb(
        [
          [-1.7, 4.1, z * 1.75],
          [-1.8, 5.4, z * 2],
          [x, y, z * 2.55],
        ],
        [0.075, 0.04],
        8,
        5
      ),
      CHROME
    );
    for (const k of [0.35, 0.5, 0.65])
      s.add(
        hoop(0.3 - k * 0.22, 0.04, 10, 4),
        CHROME,
        [-1.7 + (k - 0.35) * -0.6, 4.1 + (y - 4.1) * k, z * (1.78 + k * 0.45)],
        1,
        [Math.PI / 2, 0, 0]
      );
    lit.add(ball(10, 8), 0xff5a8a, [x, y, z * 2.55], 0.24);
  }
  both((z) => {
    // Two motors let into the back.
    s.within([-3.45, 4.02, z * 1.35], [0, 0, 0], () => {
      s.coat(
        lathe(
          [
            [0, -1.6],
            [0.34, -1.3],
            [0.6, -0.6],
            [0.66, 0.1],
            [0.62, 0.5],
          ],
          16,
          0.9
        ),
        "main",
        [0, 0, 0],
        1,
        BACKWARDS
      );
      s.add(
        lathe(
          [
            [0.6, 0.4],
            [0.7, 0.55],
            [0.8, 1.05],
            [0.76, 1.14],
            [0.62, 1.06],
            [0.4, 0.7],
            [0, 0.6],
          ],
          18
        ),
        metal(0x6a5a50, 0.2),
        [0, 0, 0],
        1,
        BACKWARDS
      );
    });
    lit.add(
      drum(0.42, 0.42, 0.04, 12),
      0x7dfff0,
      [-4.22, 4.02, z * 1.35],
      1,
      BACKWARDS
    );
    bowl(s, [3.72, 3.5, z * 1.3], 0.36);
  });
  // A headrest, so nobody loses theirs.
  s.add(
    limb(
      [
        [-1.45, 4.2, 0.5],
        [-1.75, 5.15, 0.5],
        [-1.75, 5.15, -0.5],
        [-1.45, 4.2, -0.5],
      ],
      0.08,
      14,
      5
    ),
    CHROME
  );
  s.add(
    ball(14, 8),
    patchy(0x6b3418, 0x7d4020, 0.5),
    [-1.62, 5.1, 0],
    [0.2, 0.36, 0.72]
  );
  return { body: s.car(), glow: lit.bare() };
}

export const saucer: CarSpec = {
  id: "saucer",
  build,
  wheels: [],
  seat: { at: [-0.25, 4.15, 0], size: 0.95 },
  roof: [2.9, 3.8, 0],
  back: [-2.7, 3.95, 0],
  nose: [4.5, 2.85, 0],
  lamps: [1, -1].map((z) => ({ at: [3.72, 3.5, z * 1.3] as At, r: 0.36 })),
  pipes: [
    [-4.55, 4.02, 1.35],
    [-4.55, 4.02, -1.35],
  ],
};
