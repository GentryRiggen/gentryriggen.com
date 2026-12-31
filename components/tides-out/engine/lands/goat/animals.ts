import { Color, ConeGeometry } from "three";
import { NECK } from "@/lib/tides-out/lands/goat/herd";
import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  drum,
  lathe,
  limb,
  noise,
  type At,
  type Sculpt,
  type Tint,
} from "../../models/kit";
import { fun, soft } from "../../toys/bits";

/** The goats, and him. All in pieces: they chew, run, and hold out flags. */

interface Coat {
  main: number;
  /** Its legs, its nose, and the stripe down its back. */
  dark: number;
  nose: number;
  horn: number;
}
export const COATS: readonly Coat[] = [
  { main: 0xf3eee2, dark: 0xd9cdb8, nose: 0xe9a89a, horn: 0x6d6257 },
  { main: 0xa8622e, dark: 0x4a2a18, nose: 0x3a2420, horn: 0x3b3029 },
  { main: 0x33323a, dark: 0xf0ebe0, nose: 0xf2ece0, horn: 0x8d8069 },
];
export const STONE_COAT: Coat = {
  main: 0x9aa3b0,
  dark: 0x7e8896,
  nose: 0x8c95a3,
  horn: 0x6d7686,
};
const WHITE = new Color(0xf6faff);
/** Snow on whatever looks up. */
export const snowy =
  (hex: number, from = 0.45): Tint =>
  (c, x, y, z, _nx, ny) => {
    c.set(hex);
    if (ny > from + 0.25 * (noise(x * 0.8, y * 0.8, z * 0.8) - 0.5))
      c.copy(WHITE);
  };
const coarse =
  (hex: number, dark = 0.8): Tint =>
  (c, x, y, z) =>
    c
      .set(hex)
      .multiplyScalar(dark + (1 - dark) * 2 * noise(x * 3, y * 0.9, z * 3));

/** A lock of hair, hanging. */
const tuft = (
  s: Sculpt,
  paint: number | Tint,
  at: At,
  long: number,
  r: number,
  lean: At = [0, 0, 0]
) =>
  s.within(at, lean, () =>
    s.add(new ConeGeometry(r, long, 5), paint, [0, -long * 0.42, 0], 1, [
      Math.PI,
      0,
      0,
    ])
  );

const paintOf = (k: Coat, isStone: boolean) => (hex: number) =>
  isStone ? snowy(hex, 0.62) : coarse(hex);
const LEG = { x: 1.42, z: 0.78, y: 2.7 } as const;
export { LEG };

const body = (s: Sculpt, k: Coat, isStone = false) => {
  const on = paintOf(k, isStone);
  s.add(ball(18, 12), on(k.main), [0, 3.45, 0], [2.45, 1.3, 1.28]);
  // Chest and haunches.
  s.add(ball(12, 9), on(k.main), [1.35, 3.6, 0], [1.25, 1.42, 1.22]);
  s.add(ball(12, 9), on(k.main), [-1.5, 3.5, 0], [1.15, 1.3, 1.3]);
  if (!isStone) s.add(ball(10, 6), k.dark, [-0.2, 4.45, 0], [2.1, 0.34, 0.34]);
  // Hair to its knees.
  for (const z of [-1, 1])
    for (let i = 0; i < 7; i += 1)
      tuft(
        s,
        on(i % 2 ? k.main : isStone ? k.main : k.main),
        [-1.95 + i * 0.62, 3.05, z * (1.02 - 0.05 * Math.abs(i - 3))],
        1.35 + 0.25 * ((i * 7) % 3),
        0.44,
        [z * 0.16, 0, 0]
      );
  // Its tail is up. It is always up.
  s.add(
    limb(
      [
        [-2.4, 4.1, 0],
        [-2.95, 4.75, 0],
        [-2.8, 5.35, 0],
      ],
      [0.34, 0.12],
      6,
      6
    ),
    on(k.main)
  );
};
const leg = (s: Sculpt, k: Coat, isStone = false) => {
  const on = paintOf(k, isStone);
  // Hung from the hip.
  s.add(
    limb(
      [
        [0, 0.2, 0],
        [0.1, -0.9, 0],
        [-0.06, -1.55, 0],
        [0, -2.3, 0],
      ],
      (u) => 0.52 - 0.3 * u + 0.1 * Math.exp(-(((u - 0.62) / 0.1) ** 2)),
      9,
      8
    ),
    on(isStone ? k.main : k.dark)
  );
  s.add(
    drum(0.4, 0.31, 0.46, 9),
    isStone ? k.dark : 0x2b2523,
    [0.05, -2.47, 0]
  );
};
/** About its neck, facing +x. */
const head = (s: Sculpt, k: Coat, isStone = false) => {
  const on = paintOf(k, isStone);
  s.add(
    limb(
      [
        [-0.75, -0.85, 0],
        [0.05, 0.25, 0],
        [0.62, 1.35, 0],
      ],
      [1.02, 0.58],
      8,
      9
    ),
    on(k.main)
  );
  s.add(ball(14, 10), on(k.main), [0.85, 1.5, 0], [0.86, 0.78, 0.68]);
  // A long, unimpressed face.
  s.add(
    limb(
      [
        [0.95, 1.5, 0],
        [1.75, 1.16, 0],
        [2.5, 0.84, 0],
      ],
      (u) => 0.66 - 0.2 * u,
      7,
      10
    ),
    on(k.main)
  );
  s.add(ball(10, 8), k.nose, [2.62, 0.86, 0], [0.34, 0.36, 0.44]);
  for (const z of [-1, 1]) {
    s.add(ball(5, 4), 0x1c1615, [2.88, 0.98, z * 0.2], [0.07, 0.1, 0.07]);
    // Ears, straight out.
    s.within([0.42, 1.72, z * 0.55], [z * 0.32, z * -0.25, 0], () => {
      s.add(ball(10, 7), on(k.main), [0, 0, z * 0.72], [0.36, 0.16, 0.85]);
      s.add(ball(8, 5), k.nose, [0.1, 0.07, z * 0.74], [0.22, 0.12, 0.62]);
    });
    // Eyes on the sides of its head, and pupils that lie down.
    s.within([1.2, 1.66, z * 0.6], [0, z * -0.62, 0], () => {
      s.add(ball(12, 9), isStone ? k.dark : 0xf3b526, [0, 0, 0], 0.33);
      s.add(soft(0.44, 0.13, 0.1, 0.04), isStone ? 0x3c4350 : 0x0e0c0c, [
        0,
        0,
        z * 0.3,
      ]);
      // Half shut.
      s.add(ball(12, 8), on(k.main), [0, 0.13, 0], [0.38, 0.3, 0.38]);
    });
    // Horns with rings on, going back.
    s.add(
      limb(
        [
          [0.62, 2.1, z * 0.3],
          [0.35, 3.0, z * 0.42],
          [-0.55, 3.55, z * 0.72],
          [-1.35, 3.2, z * 1.0],
        ],
        (u) => (0.32 - 0.25 * u) * (1 + 0.14 * Math.sin(u * 44)),
        22,
        8
      ),
      k.horn
    );
  }
  // A fringe.
  for (let i = 0; i < 3; i += 1)
    tuft(
      s,
      on(isStone ? k.main : k.main),
      [1.05, 2.32, (i - 1) * 0.3],
      0.8,
      0.24,
      [0, 0, 0.95]
    );
};
/** The bit that goes round and round, with the beard on. */
const jaw = (s: Sculpt, k: Coat, isStone = false) => {
  const on = paintOf(k, isStone);
  s.add(ball(12, 8), on(k.main), [1.75, 0.66, 0], [0.88, 0.27, 0.42]);
  s.add(ball(8, 6), k.nose, [2.45, 0.6, 0], [0.24, 0.18, 0.34]);
  for (let i = 0; i < 3; i += 1)
    tuft(s, on(k.main), [1.62 + i * 0.2, 0.52, 0], 1.55 - i * 0.3, 0.27);
};

const PARTS = { body, leg, head, jaw } as const;
export type GoatPart = keyof typeof PARTS;
export const goatPart = (part: GoatPart, coat: number) =>
  fun((s) => PARTS[part](s, COATS[coat]), { cell: 0.45, grain: 0.05 }, true);

/** Straw, going in. */
export const straw = fun(
  (s) => {
    for (const [z, up] of [
      [0.25, 0.3],
      [-0.1, -0.1],
      [0.05, 0.12],
    ])
      s.strut(
        [2.5, 0.72, z * 0.4],
        [3.5, 0.72 + up, z * 2],
        0.07,
        0.07,
        0xe6bd3e
      );
    s.add(ball(8, 6), 0xffffff, [3.6, 1.0, 0.45], 0.2);
    s.add(ball(6, 5), 0xffc21e, [3.68, 1.06, 0.45], 0.14);
  },
  {},
  true
);

// ------------------------------------------- the stone one, on the summit

const STONE_LOOK = { cell: 0.5, grain: 0.14, shade: [0.4, 0.45, 0.6] as At };
export const stonebody = fun((s) => {
  body(s, STONE_COAT, true);
  for (const x of [-1.5, 1.45])
    for (const z of [-0.86, 0.86])
      s.add(
        ball(14, 10),
        snowy(STONE_COAT.main, 0.62),
        [x, 3.1, z],
        [0.82, 1.15, 0.72]
      );
  for (const x of [-1.5, 1.5])
    for (const z of [-1.17, 1.17])
      s.within(
        [x, LEG.y, z],
        [0, 0, 0],
        () => leg(s, STONE_COAT, true),
        [1.2, 1, 1.2]
      );
}, STONE_LOOK);
export const stonehead = fun(
  (s) => {
    head(s, STONE_COAT, true);
    jaw(s, STONE_COAT, true);
  },
  STONE_LOOK,
  true
);
export { NECK };

// ------------------------------------------------------------------- him

const FUR = 0xf4f8fd;
const DEEP = 0xb9cfe6;
const SKIN = 0x7fb4ea;
const SHAGGY = 0xe3edf7;
const HIP = 7.2;
/** Rings of locks all down something round. */
const pelt = (
  s: Sculpt,
  rings: readonly (readonly [y: number, r: number, n: number, long: number])[],
  flat = 1
) => {
  rings.forEach(([y, r, n, long], j) => {
    for (let i = 0; i < n; i += 1) {
      const a = ((i + (j % 2) / 2) / n) * TURN;
      s.within([0, y, 0], [0, -a, 0], () =>
        tuft(
          s,
          (i + j) % 3 ? FUR : SHAGGY,
          [r * (1 - (1 - flat) * Math.sin(a) ** 2), 0, 0],
          long * (0.85 + 0.3 * ((i * 5) % 3) * 0.5),
          (r * 2.6) / n + 0.25,
          [0, 0, 0.32]
        )
      );
    }
  });
};
/** From his hips up; 24 to the top of his head from his feet. */
export const yetiBody = fun(
  (s) => {
    s.add(
      lathe(
        [
          [0, 5.2],
          [4.6, 5.8],
          [5.9, 8.6],
          [5.7, 12],
          [5.1, 15],
          [4.5, 18],
          [4.1, 20.4],
          [2.9, 22.6],
          [0, 23.4],
        ],
        22,
        1.2
      ),
      (c, _x, y) => c.set(y < 7 ? DEEP : FUR)
    );
    pelt(s, [
      [22.6, 2.9, 11, 2.4],
      [19.6, 4.3, 13, 2.8],
      [16.4, 4.95, 14, 3.1],
      [13.2, 5.55, 15, 3.3],
      [10, 5.9, 16, 3.4],
      [7.2, 5.5, 16, 3],
    ]);
    // His face: blue, and rather worried.
    s.add(ball(16, 11), SKIN, [3.15, 18.6, 0], [1.75, 2.5, 2.9]);
    for (const z of [-1, 1]) {
      s.add(ball(12, 9), 0xffffff, [4.35, 19.85, z * 1.12], [0.72, 0.95, 0.88]);
      s.add(ball(8, 6), 0x141821, [4.98, 19.75, z * 0.98], [0.2, 0.42, 0.36]);
      s.within([4.6, 21.05, z * 1.15], [z * 0.38, 0, 0], () =>
        s.add(soft(0.9, 0.5, 1.9, 0.2), DEEP)
      );
      s.add(ball(8, 6), 0xa9d2f6, [4.35, 18.2, z * 1.9], [0.5, 0.5, 0.6]);
    }
    s.add(ball(10, 7), 0x4f86c9, [5.0, 18.9, 0], [0.5, 0.45, 0.75]);
    // Little horns, a woolly scarf somebody knitted him.
    for (const z of [-1, 1])
      s.add(
        limb(
          [
            [0.2, 21.8, z * 2.4],
            [0.2, 23.6, z * 3.6],
            [0.7, 25, z * 3.7],
          ],
          [0.75, 0.12],
          8,
          7
        ),
        0x6d6257
      );
    s.add(
      limb(
        [
          [4.7, 15.3, 0],
          [0, 16.1, 4.9],
          [-4.7, 16.3, 0],
          [0, 16.1, -4.9],
        ],
        0.95,
        30,
        7,
        true
      ),
      (c, _x, _y, z) =>
        c.set(Math.floor(z * 0.8 + 40) % 2 ? 0xe2402a : 0xffd23a)
    );
    s.within([4.9, 14.6, 2.4], [0, 0, 0.12], () =>
      s.add(soft(0.8, 5, 2, 0.3), 0xe2402a, [0, -2, 0])
    );
  },
  { cell: 0.9, grain: 0.05 },
  true
);
/** His mouth, about its own middle: opened by stretching it. */
export const yetiMouth = fun(
  (s) => {
    s.add(ball(14, 9), 0x3a0f1c, [0, 0, 0], [0.75, 1.25, 1.6]);
    s.add(ball(10, 6), 0xe86a7c, [0.35, -0.62, 0], [0.5, 0.45, 0.95]);
    for (const z of [-0.95, -0.35, 0.35, 0.95])
      s.add(
        new ConeGeometry(0.24, 0.6, 5),
        0xffffff,
        [0.52, 0.78 - Math.abs(z) * 0.12, z],
        1,
        [Math.PI, 0, 0]
      );
  },
  {},
  true
);
/** From his shoulder, hanging; the hand is 9 down. */
export const yetiArm = fun(
  (s) => {
    s.add(
      limb(
        [
          [0, 0.4, 0],
          [0.3, -3.6, 0],
          [0.9, -7.6, 0],
        ],
        [1.9, 1.35],
        8,
        9
      ),
      FUR
    );
    pelt(s, [
      [0.2, 1.5, 7, 3],
      [-2.4, 1.5, 7, 2.8],
      [-4.8, 1.35, 7, 2.6],
    ]);
    s.add(ball(12, 8), SKIN, [1.1, -8.6, 0], [1.35, 1.3, 1.2]);
    for (const z of [-0.8, 0, 0.8])
      s.add(ball(7, 5), SKIN, [1.75, -9.6, z], [0.45, 0.75, 0.38]);
    s.add(ball(7, 5), SKIN, [2.3, -8.4, 0.9], [0.65, 0.4, 0.4]);
  },
  { cell: 0.8, grain: 0.05 },
  true
);
export const yetiLeg = fun(
  (s) => {
    s.add(drum(1.75, 2.2, 5.6, 12), FUR, [0, -2.6, 0]);
    pelt(s, [
      [-0.4, 1.9, 8, 3.2],
      [-3, 1.75, 8, 2.8],
    ]);
    s.add(ball(14, 8), SKIN, [1.1, -6.35, 0], [2.7, 0.95, 1.8]);
    for (const z of [-1.2, -0.4, 0.4, 1.2])
      s.add(ball(7, 5), 0x7fabd6, [3.4, -6.4, z], [0.65, 0.6, 0.42]);
  },
  { cell: 0.8, grain: 0.05 },
  true
);
export const YETI = {
  hip: HIP,
  shoulder: 16.2,
  mouth: [4.55, 17.1, 0],
} as const;
