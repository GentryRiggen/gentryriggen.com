import { BoxGeometry, Color } from "three";
import {
  ball,
  beam,
  bend,
  CHROME,
  crease,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  noise,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarSpec } from "../kinds";
import {
  arch,
  axles,
  bead,
  both,
  DARK,
  finish,
  GLASS,
  helm,
  MAIN,
  pairs,
  pin,
  plate,
  soft,
  TRIM,
} from "./shape";

/** A Moon car: six wheels on rocker arms, wrapped in gold foil. */

const WHEELS = pairs([
  [3.85, 3.2, 1.2, 1.25],
  [0.1, 3.2, 1.2, 1.25],
  [-3.65, 3.2, 1.2, 1.25],
]);
const SEAT: At = [-1.05, 2.75, 0];
/** Foil by its creases: each flat catches a different bit of sky. */
const FOIL: Tint = (c, _x, _y, _z, nx, ny, nz) => {
  const k = noise(nx * 9 + 3, ny * 9, nz * 9);
  c.set(0xa85f06).lerp(BRIGHT, smooth(0.2, 0.75, k * 0.75 + 0.3 * ny + 0.12));
};
const BRIGHT = new Color(0xffc62e);
const TIN = metal(0x9aa4ab, 0.3);
const WHITE = 0xe9ecec;

/** A box wrapped in crumpled foil: all flats and creases. */
const foil = (long: number, high: number, wide: number, seed: number) => {
  const n = (x: number) => Math.max(1, Math.round(x / 0.5));
  const roll = dice(seed)() * 20;
  return crease(
    bend(new BoxGeometry(long, high, wide, n(long), n(high), n(wide)), (v) => {
      const k = 0.17;
      const [x, y, z] = [v.x * 2.3 + roll, v.y * 2.3, v.z * 2.3];
      v.x += k * (noise(x, y, z) - 0.5);
      v.y += k * (noise(x + 7, y, z) - 0.5);
      v.z += k * (noise(x, y + 7, z) - 0.5);
    }),
    0.12
  );
};

function build() {
  const s = new Sculpt();
  const lit = new Sculpt();

  // Three modules: a sloped nose, a cockpit between sills, a power pack.
  s.add(
    plate(
      [
        [4.35, 2.35],
        [4.3, 2.75],
        [3.5, 3.45],
        [1.35, 3.95],
        [0.75, 3.85],
        [0.75, 2.2],
        [4.2, 2.2],
      ].reverse() as [number, number][],
      3.5,
      0.16,
      { steps: 2 }
    ),
    MAIN
  );
  s.add(soft(1.85, 1.6, 3.5, 0.24), MAIN, [-3.75, 3.0, 0]);
  s.add(soft(4.2, 0.35, 3.2, 0.1, 1), DARK, [-0.9, 2.42, 0]);
  both(s, () => {
    s.add(soft(4.0, 0.95, 0.5, 0.18), MAIN, [-1.05, 2.72, 1.5]);
    s.add(beam(3.4, 0.14, 0.12), TRIM, [-1.05, 2.72, 1.76]);
    // Panels on its sides, screwed down.
    s.add(soft(1.5, 0.75, 0.08, 0.1, 1), WHITE, [2.05, 2.95, 1.76]);
    s.add(foil(1.55, 1.1, 0.16, 9), FOIL, [-3.75, 2.95, 1.76]);
    for (const [x, y] of [
      [1.45, 2.68],
      [2.65, 2.68],
      [1.45, 3.22],
      [2.65, 3.22],
    ])
      s.add(drum(0.07, 0.06, 0.07, 6), TIN, [x, y, 1.82], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
  });
  // The foil: its belly, and a chest across the nose.
  s.add(foil(7.6, 0.95, 3.1, 3), FOIL, [-0.1, 1.9, 0]);
  s.add(foil(0.5, 0.65, 2.7, 5), FOIL, [4.3, 2.5, 0]);
  // A hatch and a stripe on the bonnet, laid on its slope.
  s.within([2.5, 3.72, 0], [0, 0, -0.235], () => {
    s.add(soft(1.25, 0.1, 1.5, 0.04, 1), TRIM, [0.35, 0.02, 0.35]);
    for (const x of [0.05, 0.35, 0.65])
      s.add(beam(0.08, 0.06, 1.1), DARK, [x, 0.08, 0.35]);
  });

  // Rocker arms: one long one for the front wheel, a short one for two.
  both(s, () => {
    const z = 2.12;
    s.add(
      limb(
        [
          [0.9, 2.75, z],
          [2.1, 2.95, z],
          [3.3, 2.55, z],
          [3.85, 1.5, z],
          [3.85, 1.2, z],
        ],
        0.21,
        9,
        7
      ),
      TRIM
    );
    s.add(
      limb(
        [
          [0.9, 2.75, z],
          [-0.4, 2.75, z],
          [-1.75, 2.35, z],
        ],
        0.21,
        4,
        7
      ),
      TRIM
    );
    s.add(
      limb(
        [
          [0.1, 1.2, z],
          [-0.3, 1.8, z],
          [-1.75, 2.3, z],
          [-3.2, 1.8, z],
          [-3.65, 1.2, z],
        ],
        0.19,
        10,
        7
      ),
      TRIM
    );
    pin(s, [0.9, 2.75, 1.95], 0.42, 0.7, TIN);
    pin(s, [-1.75, 2.33, 2.1], 0.33, 0.6, TIN);
    pin(s, [0.9, 2.75, 2.32], 0.18, 0.16, DARK);
    pin(s, [-1.75, 2.33, 2.44], 0.14, 0.1, DARK);
    for (const w of WHEELS.slice(0)) {
      if (w.z < 0) continue;
      // A motor in each wheel, and a mudguard on a stalk.
      pin(s, [w.x, 1.2, 2.3], 0.44, 0.62, TIN);
      s.within([w.x, 1.2, 0], [0, 0, 0], () => {
        s.add(
          arch(1.48, {
            z0: 2.5,
            z1: 3.95,
            from: 0.62,
            to: Math.PI - 0.62,
            lip: 0.24,
            n: 8,
          }),
          MAIN
        );
        s.add(
          bead(1.25, 3.93, {
            from: 0.62,
            to: Math.PI - 0.62,
            n: 8,
            thick: 0.09,
          }),
          TRIM
        );
      });
      s.strut([w.x, 1.2, 2.32], [w.x, 2.6, 2.6], 0.14, 0.2, DARK);
    }
  });
  axles(s, [], 0.1);

  // Two hoops and two rails over the seat.
  both(s, () => {
    for (const [x0, x1] of [
      [0.95, 0.45],
      [-2.95, -2.7],
    ])
      s.add(
        limb(
          [
            [x0, 3.3, 1.5],
            [(x0 + x1) / 2, 5, 1.5],
            [x1, 6.35, 1.35],
            [x1, 6.68, 0.95],
            [x1, 6.72, 0],
          ],
          0.13,
          9,
          6
        ),
        TRIM
      );
    s.add(
      limb(
        [
          [0.45, 6.6, 1.1],
          [-2.7, 6.6, 1.1],
        ],
        0.12,
        1,
        7
      ),
      TRIM
    );
  });
  // A garden chair, as they had.
  for (const [at, turn] of [
    [[-1.15, 2.78, 0], 0],
    [[-2.15, 3.7, 0], 1.35],
  ] as [At, number][])
    s.within(at, [0, 0, turn], () => {
      for (const z of [-0.8, 0.8]) s.add(beam(1.8, 0.1, 0.1), TIN, [0, 0, z]);
      for (let i = 0; i < 5; i += 1)
        s.add(new BoxGeometry(0.28, 0.05, 1.55), i % 2 ? 0xe8e2d0 : 0xd8641c, [
          -0.72 + i * 0.36,
          0.05,
          0,
        ]);
    });
  helm(s, SEAT, 1);
  // The dashboard: two screens and a row of buttons.
  s.within([0.72, 3.98, 0], [0, 0, 0.5], () => {
    s.add(soft(0.35, 0.8, 2.6, 0.1, 1), DARK);
    for (const [z, c] of [
      [-0.75, 0x3fe0c8],
      [0.75, 0xffb13a],
    ]) {
      lit.within([0.72, 3.98, 0], [0, 0, 0.5], () => {
        lit.add(beam(0.06, 0.44, 0.7), c, [-0.18, 0.08, z]);
      });
    }
    for (let i = 0; i < 4; i += 1)
      s.add(
        ball(6, 4),
        [0xe0281e, 0xffc72e, 0x37c26a, WHITE][i],
        [-0.19, 0.12 - 0.2 * (i % 2), -0.2 + 0.13 * i],
        0.07
      );
  });

  // The mast: a neck, and a head that looks at you.
  s.within([2.35, 3.6, -1.05], [0, 0, 0], () => {
    s.add(drum(0.42, 0.34, 0.35, 12), DARK, [0, 0.12, 0]);
    s.add(drum(0.19, 0.16, 3.1, 10), TRIM, [0, 1.6, 0]);
    s.add(drum(0.26, 0.26, 0.3, 10), TIN, [0, 1.6, 0]);
    s.add(drum(0.3, 0.3, 0.4, 12), TIN, [0, 3.1, 0]);
    s.within([0.1, 3.72, 0], [0, 0.12, -0.08], () => {
      s.add(soft(0.95, 0.95, 1.95, 0.2), MAIN);
      s.add(soft(0.12, 0.7, 1.7, 0.1, 1), DARK, [0.46, 0, 0]);
      for (const z of [-0.46, 0.46]) {
        s.add(
          lathe(
            [
              [0.36, 0],
              [0.36, 0.34],
              [0.29, 0.38],
              [0.27, 0.2],
              [0, 0.2],
            ],
            14
          ),
          WHITE,
          [0.44, 0, z],
          1,
          [0, 0, -Math.PI / 2]
        );
        s.add(ball(12, 8), GLASS, [0.6, 0, z], [0.2, 0.27, 0.27]);
        lit.within([2.35, 3.6, -1.05], [0, 0, 0], () =>
          lit.within([0.1, 3.72, 0], [0, 0.12, -0.08], () =>
            lit.add(ball(6, 4), 0xff5a2a, [0.79, 0.02, z], [0.04, 0.09, 0.09])
          )
        );
      }
      // A lid, like an eyebrow.
      s.add(
        soft(0.62, 0.1, 2.1, 0.04, 1),
        TRIM,
        [0.42, 0.52, 0],
        1,
        [0, 0, -0.14]
      );
      s.add(drum(0.03, 0.03, 0.8, 5), DARK, [-0.25, 0.85, -0.7]);
      s.add(ball(6, 4), 0xe0281e, [-0.25, 1.28, -0.7], 0.08);
    });
  });

  // The dish, turned to Earth.
  s.within([2.1, 3.68, 1.4], [0, 0, 0], () => {
    s.add(drum(0.3, 0.24, 0.3, 10), DARK, [0, 0.08, 0]);
    s.add(drum(0.12, 0.12, 0.7, 8), TIN, [0, 0.45, 0]);
    const turn: At = [0.6, 0, -0.62];
    s.within(
      [0.1, 0.9, 0.12],
      turn,
      () => {
        s.add(ball(10, 6), DARK, [0, -0.08, 0], 0.26);
        s.add(
          lathe(
            [
              [0, 0],
              [0.5, 0.07],
              [0.95, 0.24],
              [1.3, 0.52],
              [1.36, 0.52],
              [1.3, 0.44],
            ].reverse() as [number, number][],
            18,
            0.8
          ),
          WHITE
        );
        s.add(
          lathe(
            [
              [0, -0.06],
              [0.5, 0.0],
              [0.95, 0.16],
              [1.32, 0.44],
            ],
            18,
            0.8
          ),
          TRIM
        );
        for (const a of [0, 2.1, 4.2])
          s.strut(
            [Math.cos(a) * 0.95, 0.24, Math.sin(a) * 0.95],
            [0, 1.05, 0],
            0.05,
            0.05,
            DARK
          );
        s.add(drum(0.1, 0.17, 0.26, 8), FOIL, [0, 1.02, 0]);
      },
      0.78
    );
  });

  // Solar wings.
  both(s, () => {
    s.strut([-3.55, 3.6, 1.4], [-3.55, 4.35, 2.3], 0.16, 0.22, TIN);
    s.within([-3.6, 4.55, 2.78], [-0.28, 0, 0.1], () => {
      s.add(soft(2.5, 0.12, 2.5, 0.05, 1), TRIM);
      for (let i = 0; i < 4; i += 1)
        for (let k = 0; k < 4; k += 1)
          s.add(
            new BoxGeometry(0.53, 0.06, 0.53),
            (i + k) % 2 ? 0x173a7c : 0x1f4a94,
            [-0.87 + i * 0.58, 0.08, -0.87 + k * 0.58]
          );
    });
  });
  // The hot battery behind, all fins.
  s.within([-4.85, 3.1, 0], [0, 0, 1.05], () => {
    s.add(drum(0.44, 0.44, 1.7, 12), DARK);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      s.add(
        new BoxGeometry(0.42, 1.5, 0.09),
        WHITE,
        [Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58],
        1,
        [0, -a, 0]
      );
    }
    s.add(drum(0.5, 0.4, 0.16, 12), TIN, [0, 0.86, 0]);
  });
  for (const z of [-1.15, 1.15]) {
    s.add(drum(0.26, 0.17, 0.6, 12), TIN, [-4.85, 2.75, z], 1, [
      0,
      0,
      Math.PI / 2 + Math.PI,
    ]);
    s.add(hoop(0.25, 0.05, 12, 5), DARK, [-5.13, 2.75, z], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(soft(0.12, 0.3, 0.6, 0.05, 1), 0xe0281e, [-4.7, 3.42, z]);
  }
  // Lamps' cups, and a bar to bump rocks with.
  both(s, () => {
    s.add(drum(0.26, 0.36, 0.3, 12), DARK, [4.35, 3.1, 1.3], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    s.strut([4.2, 2.3, 0.9], [4.95, 2.05, 0.9], 0.16, 0.16, DARK);
  });
  s.add(
    limb(
      [
        [4.6, 2.05, 1.9],
        [5, 2.05, 1.4],
        [5.05, 2.05, 0],
        [5, 2.05, -1.4],
        [4.6, 2.05, -1.9],
      ],
      0.15,
      12,
      7
    ),
    CHROME
  );
  return finish(s, {}, lit);
}

export const rover: CarSpec = {
  id: "rover",
  build,
  wheels: WHEELS,
  seat: { at: SEAT, size: 1 },
  roof: [-1.1, 6.75, 0],
  back: [-3.7, 3.85, 0],
  nose: [5.1, 2.1, 0],
  lamps: [
    { at: [4.45, 3.1, 1.3], r: 0.29 },
    { at: [4.45, 3.1, -1.3], r: 0.29 },
  ],
  pipes: [
    [-5.2, 2.75, 1.15],
    [-5.2, 2.75, -1.15],
  ],
};
