import { type BufferGeometry, Color } from "three";
import {
  ball,
  bend,
  crease,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  sheet,
  smooth,
  type At,
  type Tint,
} from "../../models/kit";
import { PEARL } from "../../models/items";
import type { CarModel, CarSpec } from "../kinds";
import { CarSculpt, MAIN, TRIM } from "../road/kit";
import { Form } from "../wild/shape";
import {
  cutStone,
  fang,
  pair,
  sparkle,
  through,
  trident,
  type Paint,
  type Wear,
} from "./shape";

/** What the Sea King goes to the shops in: half a shell on a gold cart, and
 *  two seahorses who have never once been late. */

const REIN = 0x6d1f3c;
const FROST = metal(0xd9e6ea, 0.2);

const WHEELS = [
  { x: 3.25, z: 2.95, r: 1.2, w: 0.85, isFront: true },
  { x: -2.35, z: 3.2, r: 1.95, w: 1.15, isFront: false },
];

// ---------------------------------------------------------------- seahorse

/** The middle line of one, from the tip of its tail up to behind its ears. */
const SWIM: readonly At[] = [
  [0.44, 0.92, 0],
  [0.72, 1.12, 0],
  [0.62, 1.5, 0],
  [0.14, 1.52, 0],
  [-0.18, 1.02, 0],
  [0.12, 0.42, 0],
  [0.78, 0.26, 0],
  [1.3, 0.72, 0],
  [1.18, 1.5, 0],
  [0.62, 2.3, 0],
  [0.42, 3.2, 0],
  [0.3, 4.1, 0],
  [0.28, 4.85, 0],
  [0.62, 5.5, 0],
];
const PLUMP = through([
  [0, 0.09],
  [0.4, 0.24],
  [0.56, 0.36],
  [0.7, 0.78],
  [0.8, 0.86],
  [0.9, 0.55],
  [1, 0.5],
]);

/** An armoured seahorse, 6 high, its tail curled on the ground at 0, 0, 0. */
export function seahorse(
  s: CarSculpt,
  lit: CarSculpt,
  { main, trim }: Wear,
  { seg = 40, sides = 10 } = {}
): void {
  // Ringed all the way down, as they are.
  s.add(
    limb(
      SWIM,
      (u) => PLUMP(u) * (1 + 0.07 * Math.cos(u * Math.PI * 34)),
      seg,
      sides
    ),
    main
  );
  // The head: cheeks, a trumpet of a nose, a long face.
  pair(s, lit, [0.82, 5.62, 0], [0, 0, -0.2], () => {
    s.add(ball(10, 8), main, [0, 0, 0], [0.72, 0.62, 0.52]);
    s.add(
      lathe(
        [
          [0.44, 0],
          [0.3, 0.4],
          [0.23, 0.95],
          [0.27, 1.3],
          [0.36, 1.5],
          [0.27, 1.56],
          [0.1, 1.5],
          [0, 1.4],
        ],
        10,
        0.9
      ),
      main,
      [0.35, -0.08, 0],
      [1, 1, 0.92],
      [0, 0, -Math.PI / 2 - 0.12]
    );
    // Armour down its nose, and a stone in it.
    s.add(
      sheet(
        (u, v) => {
          const k = 1 - 2 * v;
          const x = -0.42 + 1.55 * u;
          const w = 0.5 * (1 - 0.62 * smooth(0.2, 0.75, u));
          return [
            x,
            0.68 - 0.4 * smooth(0.3, 0.75, u) - 0.36 * k * k * w * 2.2,
            k * w,
          ];
        },
        6,
        4,
        { thick: 0.1, angle: 0.9 }
      ),
      trim
    );
    // A halter, and a ring to tie the reins to.
    s.add(hoop(0.33, 0.065, 11, 4), trim, [0.92, -0.14, 0], 1, [
      0,
      Math.PI / 2,
      -0.12,
    ]);
    lit.add(cutStone(6), sparkle(0x35e0f0), [0.12, 0.72, 0], 0.2);
    for (const z of [1, -1]) {
      s.add(ball(8, 6), 0xfffbe8, [0.3, 0.16, z * 0.42], [0.24, 0.26, 0.17]);
      s.add(ball(6, 4), 0x10141c, [0.36, 0.16, z * 0.52], [0.15, 0.18, 0.1]);
      s.add(ball(4, 3), 0xffffff, [0.42, 0.24, z * 0.6], 0.05);
      // Ears like little fans.
      s.add(fan(0.62, 0.95, 5), trim, [-0.42, 0.06, z * 0.42], 1, [
        z * 0.5,
        z * -0.5,
        0.95,
      ]);
    }
    // Its own small crown of spikes.
    for (const [x, h, z, a] of [
      [-0.02, 0.62, 0, 0.12],
      [-0.32, 0.82, 0, 0.45],
      [-0.56, 0.6, 0, 0.85],
      [-0.24, 0.5, 0.26, 0.3],
      [-0.24, 0.5, -0.26, 0.3],
    ])
      s.add(fang(0.15, h, -0.08, 5), trim, [x, 0.46, z], 1, [z * 1.2, 0, a]);
  });
  // A wing of a fin on its back, spines down its spine.
  s.add(
    fan(1.5, 1.5, 9),
    trim,
    [-0.02, 3.3, 0],
    [1, 1, 1],
    [0, 0, Math.PI / 2 + 0.12]
  );
  for (const [x, y, a] of [
    [-0.02, 5.1, 1.45],
    [-0.22, 4.7, 1.6],
    [0.0, 2.35, 1.9],
    [0.42, 1.75, 2.0],
  ])
    s.add(fang(0.13, 0.46, 0, 5), trim, [x, y, 0], 1, [0, 0, a]);
  // Breastplate: hoops of it over the belly, and a collar.
  for (const [x, y, a, r] of [
    [0.4, 2.82, 0.14, 0.8],
    [0.34, 3.3, 0.12, 0.87],
    [0.3, 3.78, 0.06, 0.78],
  ])
    s.add(
      sheet(
        (u, v) => {
          const t = (u - 0.5) * 2 * 1.9;
          const f = r * (1.03 + 0.16 * Math.sin(Math.PI * (0.12 + 0.7 * v)));
          return [Math.cos(t) * f, (0.5 - v) * -0.5, Math.sin(-t) * f];
        },
        8,
        2,
        { thick: 0.08, angle: 1.2 }
      ),
      trim,
      [x, y, 0],
      1,
      [0, 0, a]
    );
  lit.add(cutStone(8), sparkle(0xff3d6e), [1.18, 3.62, 0], 0.26, [
    0,
    0,
    -Math.PI / 2 + 0.1,
  ]);
}

/** A fin folded into `n` ribs, `long` out along +y, `wide` across x. */
function fan(long: number, wide: number, n: number): BufferGeometry {
  return sheet(
    (u, v) => {
      const a = (u - 0.5) * 1.9;
      const wave = Math.cos(u * n * Math.PI * 2);
      const r = 0.1 + v * (0.9 + 0.1 * wave) * (1 - 0.25 * Math.abs(a) ** 2);
      return [
        Math.sin(a) * r * wide * 0.8,
        Math.cos(a) * r * long,
        0.07 * wave * v,
      ];
    },
    n * 2,
    2,
    { thick: 0.07, angle: 0.5 }
  );
}

// ------------------------------------------------------------------- shell

/** A scallop's half shell stood on its hinge, leaning forward round a driver:
 *  `a` round the fan, `v` from the hinge out. */
const FLUTES = 11;
function scallop(a: number, v: number, r: number, off = 0): At {
  const t = a * 1.95;
  const wave = Math.cos(a * FLUTES * Math.PI);
  const far =
    r * v * (1 + 0.045 * wave * v) * (1 - 0.14 * smooth(0.72, 1, Math.abs(a)));
  const [y, z] = [Math.cos(t) * far, Math.sin(t) * far];
  // A bowl, its back to the wind, its edge rolled out again.
  const bowl = 0.62 * r * (1 - Math.sqrt(Math.max(0, 1 - (0.86 * v) ** 2)));
  return [
    -bowl * 1.25 +
      0.14 * r * v ** 5 +
      (0.075 * wave * Math.min(1, v * 2) + off) * (r / 3),
    y,
    z,
  ];
}
const BLUSH = new Color(0xff9fb0);
/** Growth lines in the pearl. */
const NACRE: Tint = (c, x, y, z, nx, ny, nz) => {
  PEARL(c, x, y, z, nx, ny, nz);
  const far = Math.hypot(y, z);
  c.lerp(BLUSH, 0.45 * smooth(3.4, 0.6, far));
  c.multiplyScalar(1.12 - 0.12 * smooth(0.6, 1, Math.sin(far * 7)));
};
export function shell(
  s: CarSculpt,
  r: number,
  rim: Paint,
  { nu = 44, nv = 5 } = {}
): void {
  s.add(
    sheet((u, v) => scallop(1 - 2 * u, 0.06 + 0.94 * v, r), nu, nv, {
      thick: 0.12,
      angle: 0.9,
    }),
    NACRE
  );
  s.add(
    limb(
      Array.from({ length: 45 }, (_, i) => scallop(1 - i / 22, 1.01, r)),
      0.105 * (r / 3),
      44,
      4
    ),
    rim
  );
}

// ------------------------------------------------------------------ chariot

const HULL = new Form([
  [-3.95, 2.35, 0.1, 1.2, 0.5],
  [-3.5, 2.2, 0.42, 1.75, 0.5],
  [-2, 2.05, 0.62, 2.0, 0.5],
  [0, 1.98, 0.68, 2.05, 0.5],
  [1.2, 2.05, 0.6, 1.75, 0.55],
  [2.0, 2.2, 0.36, 1.1, 0.6],
  [2.4, 2.35, 0.1, 0.4, 0.8],
]);

/** A wave that has been turned to gold as it broke. */
const scroll = (z: number, turns = 1.35): At[] =>
  Array.from({ length: 16 }, (_, i) => {
    const u = i / 15;
    const a = -0.35 + turns * Math.PI * 2 * u;
    const r = 0.62 * (1 - 0.8 * u);
    return [Math.cos(a) * r, Math.sin(a) * r, z * (0.05 + 0.12 * u)];
  });

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  s.add(HULL.skin(-3.95, 2.4, 9, 16, 1), MAIN);
  // The floor he stands on, and a gold rail all round it.
  s.add(HULL.oval(-1.15, 2.2, 1.5, 0.05), 0x8f3a52);
  s.add(limb(HULL.rim(-1.15, 2.24, 1.54, 0.08, 20), 0.1, 20, 4, true), TRIM);
  // Gold along the sides.
  for (const a of [0.02, Math.PI - 0.02])
    s.add(
      limb(
        Array.from({ length: 12 }, (_, i) =>
          HULL.on(-3.75 + i * 0.53, a, 0.05)
        ),
        (u) => 0.1 + 0.09 * Math.sin(Math.PI * u),
        10,
        5
      ),
      TRIM
    );

  // Half a shell, for a windscreen.
  s.within([1.5, 2.1, 0], [0, 0, -0.14], () => {
    shell(s, 3.45, TRIM);
    for (let i = -4; i <= 4; i += 1) {
      const [x, y, z] = scallop((i * 2) / FLUTES, 1.02, 3.45);
      s.add(ball(6, 4), PEARL, [x + 0.02, y, z], 0.24);
    }
  });
  // Its hinge, held in a gold cup with a stone in it.
  s.add(ball(12, 7), TRIM, [1.78, 2.2, 0], [0.42, 0.5, 0.95]);
  lit.add(cutStone(8), sparkle(0xff3d6e), [2.14, 2.28, 0], 0.36, [
    0,
    0,
    -Math.PI / 2,
  ]);

  s.both((z) => {
    // Waves over the back wheels, curling behind.
    s.add(
      crease(
        bend(
          sheet(
            (u, v) => {
              const a = -0.2 + (Math.PI + 0.35) * v;
              const k = 1 - 2 * u;
              const r = 2.32 - 0.16 * k * k + 0.05 * Math.cos(k * 9);
              return [Math.cos(a) * r, Math.sin(a) * r, k * 0.66];
            },
            6,
            10,
            { thick: 0.13, angle: 0.8 }
          ),
          (v) => v
        ),
        0.8
      ),
      NACRE,
      [-2.35, 1.95, z * 3.2]
    );
    for (const k of [1, -1])
      s.add(
        limb(
          Array.from({ length: 11 }, (_, i): At => {
            const a = -0.2 + ((Math.PI + 0.35) * i) / 10;
            return [Math.cos(a) * 2.2, Math.sin(a) * 2.2, k * 0.66];
          }),
          0.1,
          10,
          4
        ),
        TRIM,
        [-2.35, 1.95, z * 3.2]
      );
    s.add(
      limb(scroll(1), (u) => 0.17 - 0.08 * u, 16, 5),
      TRIM,
      [-4.98, 2.25, z * 3.16],
      [-1.1, 1.1, 1]
    );
    // Shells that blow bubbles out behind.
    s.within([-3.75, 2.0, z * 1.05], [0, z * 0.08, 0.06], () => {
      for (let i = 0; i < 4; i += 1) {
        const r = 0.28 + i * 0.1;
        s.add(
          lathe(
            [
              [r * 0.7, 0],
              [r * 1.08, 0.12],
              [r * 1.12, 0.24],
              [r * 0.95, 0.34],
            ],
            9,
            0.9
          ),
          PEARL,
          [-i * 0.3, 0, 0],
          1,
          [0, 0, Math.PI / 2]
        );
      }
      s.add(hoop(0.62, 0.09, 12, 4), TRIM, [-1.32, 0, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      lit.within([-3.75, 2.0, z * 1.05], [0, z * 0.08, 0.06], () =>
        lit.add(drum(0.5, 0.5, 0.05, 12), 0x4ff0ea, [-1.24, 0, 0], 1, [
          0,
          0,
          Math.PI / 2,
        ])
      );
    });
    // Two steeds.
    pair(s, lit, [3.05, 0.85, z * 1.42], [0, z * -0.1, 0], () =>
      seahorse(s, lit, { main: MAIN, trim: TRIM }, { seg: 34, sides: 8 })
    );
    // Reins, from their noses back to his hands.
    s.add(
      limb(
        [
          [4.78, 6.05, z * 1.92],
          [3.4, 5.75, z * 2.05],
          [1.7, 5.5, z * 1.3],
          [0.35, 4.55, z * 0.4],
        ],
        0.06,
        7,
        4
      ),
      REIN
    );
    // What pulls it: gold shafts, sprung on a leaf of weed.
    s.add(
      limb(
        [
          [1.2, 2.0, z * 1.5],
          [2.4, 1.72, z * 2.2],
          [3.6, 2.5, z * 2.28],
          [4.1, 3.2, z * 1.9],
        ],
        (u) => 0.15 - 0.05 * u,
        9,
        6
      ),
      TRIM
    );
    s.bar([-2.35, 1.95, 0], [-2.35, 1.95, z * 2.62], 0.2, TRIM, 6);
    s.bar([3.25, 1.2, 0], [3.25, 1.2, z * 2.52], 0.15, TRIM, 6);
    s.add(
      lathe(
        [
          [0.2, 0],
          [0.62, 0.1],
          [0.5, 0.3],
          [0.24, 0.42],
        ],
        10,
        0.7
      ),
      TRIM,
      [-2.35, 1.95, z * 2.2],
      1,
      [z * (Math.PI / 2), 0, 0]
    );
    // A pearl in a claw each side: the lamps.
    s.add(
      lathe(
        [
          [0, -0.5],
          [0.16, -0.46],
          [0.42, -0.18],
          [0.5, 0.1],
          [0.42, 0.06],
        ],
        11,
        0.8
      ),
      TRIM,
      [1.5, 2.9, z * 2.72],
      1,
      [0, 0, -Math.PI / 2]
    );
  });
  s.bar([1.8, 1.85, 0], [3.5, 1.3, 0], 0.17, TRIM, 6);
  s.add(ball(8, 6), TRIM, [3.5, 1.28, 0], 0.32);

  // His trident, by the tailboard, where he can reach it.
  pair(s, lit, [-3.15, 2.2, 1.45], [0.1, 0.25, 0.1], () =>
    trident(s, lit, TRIM, FROST, 6.1, 1.12)
  );
  return { body: s.car(), glow: lit.bare() };
}
const SEAT: At = [-1.1, 2.7, 0];

export const chariot: CarSpec = {
  id: "chariot",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: SEAT, size: 0.98 },
  roof: [0.4, 5.0, 0],
  back: [-3.7, 2.5, 0],
  nose: [3.9, 1.7, 0],
  lamps: [1, -1].map((z) => ({ at: [1.55, 2.9, z * 2.72] as At, r: 0.42 })),
  pipes: [
    [-5.1, 2.0, 1.1],
    [-5.1, 2.0, -1.1],
  ],
};
