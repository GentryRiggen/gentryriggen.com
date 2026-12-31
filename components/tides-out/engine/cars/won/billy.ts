import { Color } from "three";
import {
  ball,
  chain,
  drum,
  hoop,
  lathe,
  limb,
  noise,
  smooth,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarModel, CarSpec, Mover } from "../kinds";
import {
  bezel,
  CarSculpt,
  CHROME,
  DARK,
  helm,
  MAIN,
  rbox,
  STEEL,
  studs,
  TRIM,
} from "../road/kit";
import { fang } from "../earned/shape";
import { Form } from "../wild/shape";

/** Four on the floor, no gearbox, and he will not be told. */

const HOOF = 0x26211e;
const PINK = 0xd99a92;
const LEATHER = 0x5a3320;
/** Horn: dark in the grooves, paler on every ring. */
const HORN: Tint = (() => {
  const [a, b] = [0x4a3524, 0xcaa878].map((x) => new Color(x));
  return (c, x, y, z, _nx, ny) => {
    c.lerpColors(
      a,
      b,
      smooth(0.2, 0.8, noise(x * 3, y * 3, z * 3)) * 0.7 + 0.25 * ny + 0.15
    );
  };
})();

const BODY = new Form([
  [-3.5, 3.75, 0.55, 0.75, 0.9],
  [-3.0, 3.7, 1.25, 1.5, 0.85],
  [-1.9, 3.6, 1.5, 1.85, 0.8],
  [0, 3.5, 1.42, 1.8, 0.8],
  [1.6, 3.6, 1.55, 1.85, 0.8],
  [2.7, 3.85, 1.35, 1.45, 0.85],
  [3.3, 4.2, 0.8, 0.85, 0.9],
]);

const SEAT: At = [-0.75, 4.75, 0];

/** One lock of his coat, hanging from `at`, out the way `z` points. */
function lock(
  s: CarSculpt,
  at: At,
  long: number,
  z: number,
  lean = 0,
  r = 0.34
): void {
  s.add(
    fang(r, long, -0.12 * long, 5),
    MAIN,
    at,
    [1, 1, 0.55],
    [Math.PI - z * 0.12, 0, lean]
  );
}

// -------------------------------------------------------------------- horns

/** A great ridged curl: back, down, round and forward again. */
function horn(s: CarSculpt, z: 1 | -1): void {
  const n = 30;
  const path = Array.from({ length: 15 }, (_, i): At => {
    const u = i / 14;
    const a = 0.3 + u * 5.2;
    const r = 1.42 * (1 - 0.42 * u);
    return [
      -1.0 + Math.cos(a) * r,
      0.45 + Math.sin(a) * r,
      z * (0.4 + 1.5 * u ** 1.1),
    ];
  });
  s.add(
    limb(
      path,
      (u) =>
        (0.52 - 0.42 * u) * (1 + 0.11 * Math.cos(u * n * Math.PI * 2 * 0.62)),
      54,
      7,
      false,
      0.7
    ),
    HORN
  );
}

/** His head, about his neck at 0, 0, 0; it nods as he runs. */
const head: Mover = {
  name: "head",
  at: [3.0, 4.75, 0],
  build: () => {
    const s = new CarSculpt();
    const lit = new CarSculpt();
    // The neck, shaggy down the front.
    s.add(
      limb(
        [
          [-0.75, -0.75, 0],
          [0.1, 0.1, 0],
          [0.6, 0.65, 0],
          [1.05, 1.0, 0],
        ],
        [1.3, 0.82],
        10,
        14
      ),
      MAIN
    );
    for (let i = 0; i < 7; i += 1) {
      const u = i / 6;
      for (const k of [-1, 0, 1])
        lock(
          s,
          [0.8 + 0.6 * u, -0.25 + 0.75 * u, k * (0.6 - 0.1 * u)],
          1.15 - 0.35 * u,
          k,
          0.28,
          0.32
        );
    }
    s.within([1.3, 1.25, 0], [0, 0, -0.34], () => {
      // A long proud face, and a nose that has been in everything.
      const FACE = new Form([
        [-0.85, 0.05, 0.6, 0.6, 0.9],
        [-0.3, 0.1, 0.82, 0.8, 0.85],
        [0.5, 0.0, 0.72, 0.68, 0.8],
        [1.4, -0.12, 0.52, 0.5, 0.75],
        [2.0, -0.16, 0.5, 0.52, 0.7],
        [2.4, -0.2, 0.3, 0.32, 0.8],
      ]);
      s.add(FACE.skin(-0.85, 2.4, 12, 20, 1.1), MAIN);
      s.add(ball(12, 8), PINK, [2.3, 0.0, 0], [0.24, 0.27, 0.38]);
      // A blaze down it, in the team's colour.
      s.add(FACE.band([-0.1, 1.85], [1.2, 1.94], 0.03, 8, 4, 0.05), TRIM);
      // Chewing something: a flower, still on its stalk.
      s.add(
        limb(
          [
            [1.9, -0.6, 0.25],
            [2.4, -0.55, 0.75],
            [2.85, -0.3, 1.05],
          ],
          0.05,
          6,
          5
        ),
        0x3f8a34
      );
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        s.add(
          ball(6, 4),
          0xfff6e4,
          [2.92, -0.24 + Math.sin(a) * 0.2, 1.1 + Math.cos(a) * 0.2],
          [0.08, 0.13, 0.13]
        );
      }
      s.add(ball(8, 6), 0xffb52e, [2.98, -0.24, 1.1], 0.13);
      s.add(
        limb(
          [
            [2.42, -0.38, -0.3],
            [2.2, -0.45, -0.46],
            [1.5, -0.42, -0.53],
          ],
          0.035,
          6,
          4
        ),
        HOOF
      );
      for (const z of [1, -1] as const) {
        // Eyes: yellow, a slot across them, a lid that has seen it all.
        s.add(ball(10, 7), 0xffc83a, [0.3, 0.3, z * 0.62], [0.28, 0.28, 0.17]);
        s.add(rbox(0.32, 0.11, 0.1, 0.04), 0x14100c, [0.33, 0.28, z * 0.77]);
        s.add(
          ball(12, 8),
          MAIN,
          [0.24, 0.45, z * 0.62],
          [0.4, 0.17, 0.25],
          [0, 0, -0.32]
        );
        s.add(ball(6, 4), HOOF, [2.42, 0.03, z * 0.17], [0.07, 0.06, 0.09]);
        // Ears.
        s.within([-0.45, 0.25, z * 0.7], [z * 0.75, 0, -0.35], () => {
          s.add(ball(12, 8), MAIN, [0, 0, z * 0.55], [0.26, 0.15, 0.68]);
          s.add(ball(10, 6), PINK, [0.06, 0.07, z * 0.55], [0.16, 0.1, 0.5]);
        });
        horn(s, z);
        // His headcollar.
        s.bar([0.95, 0.68, z * 0.1], [0.95, -0.45, z * 0.66], 0.07, LEATHER, 5);
      }
      s.add(
        hoop(0.66, 0.075, 20, 5),
        LEATHER,
        [0.95, -0.02, 0],
        [1, 1.02, 1.06],
        [0, Math.PI / 2, 0]
      );
      // The beard: longer than any of it.
      for (const [x, k, h] of [
        [1.5, 0, 1.75],
        [1.25, 0.24, 1.4],
        [1.25, -0.24, 1.4],
        [1.75, 0.14, 1.2],
        [1.75, -0.14, 1.2],
        [0.95, 0, 1.3],
      ])
        s.add(
          fang(0.3, h, 0.25, 6),
          MAIN,
          [x, -0.42, k],
          [1, 1, 0.8],
          [Math.PI, 0, 0.3]
        );
      // Fringe.
      for (const k of [-0.36, -0.12, 0.12, 0.36])
        s.add(fang(0.2, 0.75, 0.15, 5), MAIN, [-0.1, 0.72, k], 1, [
          k,
          0,
          -1.75,
        ]);
      // Four big lamps on a bar across his brow.
      s.bar([0.75, 1.15, -1.45], [0.75, 1.15, 1.45], 0.09, DARK, 6);
      s.bar([0.5, 0.6, 0.3], [0.75, 1.15, 0.3], 0.07, DARK, 5);
      s.bar([0.5, 0.6, -0.3], [0.75, 1.15, -0.3], 0.07, DARK, 5);
      for (const k of [-1.14, -0.38, 0.38, 1.14]) {
        bezel(s, [1.1, 1.3, k], 0.34, 0.36);
        lit.within([1.3, 1.25, 0], [0, 0, -0.34], () =>
          lit.add(ball(10, 7), 0xfff2c2, [1.11, 1.3, k], [0.14, 0.31, 0.31])
        );
      }
    });
    return { body: s.car(), glow: lit.bare() };
  },
  move: (o, { t, beat, going, isAir }) => {
    const a = beat * Math.PI * 2;
    // Down for a charge once he is going, up and pleased in the air.
    o.rotation.z = isAir
      ? 0.2
      : 0.05 * Math.sin(t * 1.7) * (1 - going) +
        going * (-0.12 + 0.13 * Math.sin(a + 1.2));
  },
};

// --------------------------------------------------------------------- legs

const THIGH = 1.55;
const HIP_Y = 3.15;
/** Where a leg is in its stride: how far it swings, and how bent it is. */
function stride(
  m: { beat: number; going: number; isAir: boolean },
  isFront: boolean,
  z: number
) {
  if (m.isAir)
    // Flying: front ones reaching, back ones kicked out.
    return isFront ? { hip: 0.95, knee: -0.75 } : { hip: -0.85, knee: 0.2 };
  const a = (m.beat + (isFront ? 0 : 0.42) + (z > 0 ? 0.07 : 0)) * Math.PI * 2;
  return {
    hip: Math.sin(a) * 0.78 * m.going,
    knee: -Math.max(0, Math.cos(a)) * 1.15 * m.going,
  };
}
const leg = (x: number, z: 1 | -1): Mover[] => {
  const isFront = x > 0;
  const at: At = [x, HIP_Y, z * 1.28];
  return [
    {
      name: `thigh${x}${z}`,
      at,
      build: () => {
        const s = new CarSculpt();
        s.add(
          limb(
            [
              [isFront ? 0.05 : -0.1, 0.55, 0],
              [isFront ? 0 : 0.12, -0.5, 0],
              [0, -THIGH, 0],
            ],
            (u) =>
              (isFront ? 0.72 : 0.9) -
              (isFront ? 0.36 : 0.54) * smooth(0, 0.95, u),
            8,
            12
          ),
          MAIN
        );
        for (let i = 0; i < 5; i += 1)
          lock(
            s,
            [(i - 2) * 0.26, -0.2 - 0.1 * (i % 2), z * 0.42],
            1.0,
            z,
            0.1,
            0.27
          );
        return { body: s.car() };
      },
      move: (o, m) => o.rotation.set(0, 0, stride(m, isFront, z).hip),
    },
    {
      name: `shin${x}${z}`,
      at,
      build: () => {
        const s = new CarSculpt();
        s.add(
          limb(
            [
              [0, 0.02, 0],
              [0, -0.6, 0],
              [0, -1.12, 0],
            ],
            (u) => 0.36 - 0.12 * Math.sin(Math.PI * Math.min(1, u * 1.2)),
            6,
            10
          ),
          MAIN
        );
        // Knee pads: he has thought about this.
        s.add(ball(10, 7), TRIM, [0.16, 0.02, 0], [0.32, 0.38, 0.42]);
        // A band over the hoof, and the hoof, in two halves.
        s.add(drum(0.34, 0.38, 0.2, 12), TRIM, [0, -1.05, 0]);
        for (const k of [-1, 1])
          s.add(
            lathe(
              [
                [0, 0],
                [0.36, 0],
                [0.27, 0.46],
                [0, 0.5],
              ],
              10,
              0.7
            ),
            HOOF,
            [0.08, -(HIP_Y - THIGH) + 0.02, k * 0.2],
            [1.15, 1, 0.55]
          );
        return { body: s.car() };
      },
      move: (o, m) => {
        const { hip, knee } = stride(m, isFront, z);
        // On the end of the thigh, wherever that has got to.
        o.position.set(Math.sin(hip) * THIGH, -Math.cos(hip) * THIGH, 0);
        o.rotation.set(0, 0, hip + knee);
      },
    },
  ];
};

const tail: Mover = {
  name: "tail",
  at: [-3.35, 4.25, 0],
  build: () => {
    const s = new CarSculpt();
    for (const [z, h] of [
      [0, 1.35],
      [0.18, 1.1],
      [-0.18, 1.1],
    ])
      s.add(fang(0.3, h, 0.3, 6), MAIN, [0, 0, z], 1, [z * 1.4, 0, 0.75]);
    return { body: s.car() };
  },
  move: (o, { t, going }) =>
    o.rotation.set(0.5 * Math.sin(t * (7 + 6 * going)), 0, 0.1),
};

// --------------------------------------------------------------------- body

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  s.add(BODY.skin(-3.5, 3.3, 14, 24, 1.1), MAIN);
  // His coat, in two rows all along him.
  s.both((z) => {
    for (let i = 0; i < 13; i += 1) {
      const x = -3.0 + i * 0.47;
      const w = BODY.slice(x)[2];
      lock(
        s,
        [x, 3.15 + 0.1 * (i % 2), z * w * 0.93],
        1.25 + 0.25 * (i % 3),
        z,
        0.08,
        0.38
      );
      if (i % 2) lock(s, [x + 0.2, 3.95, z * w * 0.99], 1.0, z, 0.08, 0.34);
    }
    // ... and round behind.
    for (let i = 0; i < 4; i += 1)
      lock(
        s,
        [-3.28 + 0.1 * i, 4.15 - 0.3 * (i % 2), z * (0.18 + i * 0.4)],
        1.35,
        z * i,
        -0.12,
        0.36
      );
    // Racing plates, over the coat: a panel each side to put a number on.
    s.add(
      BODY.band(
        [-1.9, 1.35],
        z > 0 ? [-0.25, 0.75] : [Math.PI - 0.75, Math.PI + 0.25],
        0.2,
        8,
        5,
        0.12
      ),
      TRIM
    );
    studs(s, [-1.7, 4.35, z * 1.93], [1.15, 4.3, z * 1.9], 5, 0.07);
    // Pipes from under the saddle, up and back.
    for (const k of [0, 1])
      s.add(
        limb(
          [
            [1.2, 2.55 + k * 0.42, z * 1.95],
            [-1.5, 2.5 + k * 0.42, z * 2.12],
            [-3.0, 2.75 + k * 0.42, z * 2.05],
            [-4.1, 3.15 + k * 0.42, z * 1.95],
          ],
          0.19,
          14,
          8
        ),
        CHROME
      );
    lit.add(drum(0.12, 0.12, 0.03, 8), 0xff7a1c, [-4.13, 3.17, z * 1.95], 1, [
      0,
      0,
      Math.PI / 2 - 0.35,
    ]);
    // Mud flaps, for manners.
    s.add(
      rbox(0.09, 1.15, 0.95, 0.04),
      0xd8262c,
      [-3.75, 1.95, z * 1.25],
      1,
      [0, 0, -0.12]
    );
    s.bar([-3.1, 2.75, z * 1.25], [-3.7, 2.5, z * 1.25], 0.07, DARK, 5);
    // The cage.
    s.add(
      limb(
        [
          [-1.95, 4.75, z * 1.2],
          [-2.05, 6.4, z * 1.22],
          [-1.95, 7.5, z * 1.05],
          [-1.9, 7.75, z * 0.6],
          [-1.9, 7.78, 0],
        ],
        0.12,
        14,
        7
      ),
      TRIM
    );
    s.bar([-1.98, 6.9, z * 1.18], [-3.2, 4.75, z * 0.85], 0.1, TRIM, 6);
    // Stirrups.
    s.bar([-0.5, 4.75, z * 1.8], [-0.35, 3.45, z * 2.3], 0.07, LEATHER, 5);
    s.add(hoop(0.3, 0.07, 14, 5), CHROME, [-0.33, 3.2, z * 2.33]);
  });
  s.bar([-2.02, 6.4, -1.2], [-2.02, 6.4, 1.2], 0.09, TRIM, 6);
  // Saddle: a blanket, a bucket seat with a harness.
  s.add(
    BODY.band([-2.2, 1.0], [0.62, Math.PI - 0.62], 0.12, 8, 10, 0.12),
    0xb3202c
  );
  s.add(
    BODY.band([-2.02, 0.82], [0.8, Math.PI - 0.8], 0.2, 8, 8, 0.1),
    0x23262b
  );
  s.within([-1.72, 5.55, 0], [0, 0, 0.16], () => {
    s.add(rbox(0.36, 1.5, 1.5, 0.17), 0x23262b);
    s.add(rbox(0.16, 1.2, 0.26, 0.05), 0xd8262c, [0.16, 0, 0.36]);
    s.add(rbox(0.16, 1.2, 0.26, 0.05), 0xd8262c, [0.16, 0, -0.36]);
  });
  helm(s, SEAT, 0.92, DARK, 0.8);
  // What a goat takes up a mountain: a rope, a spade, a spare flower pot.
  s.add(hoop(0.62, 0.17, 20, 6), 0xc99a4a, [-2.85, 5.35, 0], 1, [
    0,
    Math.PI / 2 - 0.1,
    0,
  ]);
  s.add(hoop(0.58, 0.15, 20, 6), 0xb98838, [-3.08, 5.33, 0], 1, [
    0.2,
    Math.PI / 2 - 0.1,
    0,
  ]);
  s.bar([-2.7, 4.3, -0.75], [-2.45, 7.2, -0.95], 0.08, 0xb07a3c, 6);
  s.add(
    rbox(0.12, 0.95, 0.72, 0.05),
    STEEL,
    [-2.42, 7.55, -0.98],
    1,
    [0.07, 0, -0.08]
  );
  // His bell.
  chain(
    s,
    Array.from({ length: 9 }, (_, i): At => {
      const a = -0.3 + (i / 8) * (Math.PI + 0.6);
      return [
        2.95 + 0.35 * Math.sin(a),
        4.35 - 1.05 * Math.sin(a),
        Math.cos(a) * 1.3,
      ];
    }),
    0.3,
    CHROME,
    4,
    7
  );
  s.add(
    lathe(
      [
        [0.5, 0],
        [0.42, 0.14],
        [0.34, 0.55],
        [0.16, 0.75],
        [0, 0.78],
      ],
      16,
      0.8
    ),
    0xe8a820,
    [3.5, 2.55, 0]
  );
  s.add(ball(8, 6), DARK, [3.5, 2.52, 0], 0.17);
  return { body: s.car(), glow: lit.bare() };
}

export const billy: CarSpec = {
  id: "billy",
  build,
  wheels: [],
  seat: { at: SEAT, size: 0.92 },
  roof: [-1.9, 7.7, 0],
  back: [-3.0, 4.95, 0],
  nose: [3.2, 3.4, 0],
  lamps: [],
  pipes: [1, -1].map((z): At => [-4.3, 3.4, z * 1.95]),
  movers: [
    head,
    tail,
    ...[2.05, -2.25].flatMap((x) => [...leg(x, 1), ...leg(x, -1)]),
  ],
  // A gallop: nose up as the front ones push, nose down as they land.
  gait: ({ beat, going, isAir }) => {
    const a = beat * Math.PI * 2;
    return isAir
      ? { up: 0.1, pitch: 0, roll: 0 }
      : {
          up: 0.3 * going * (0.5 + 0.5 * Math.sin(a * 2 + 0.6)),
          pitch: 0.085 * going * Math.sin(a + 0.5),
          roll: 0,
        };
  },
};
