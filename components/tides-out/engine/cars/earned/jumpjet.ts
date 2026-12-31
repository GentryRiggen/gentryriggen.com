import {
  ball,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { fin } from "../odd/shape";
import {
  CarSculpt,
  chip,
  CHROME,
  DARK,
  helm,
  MAIN,
  rbox,
  star,
  TRIM,
} from "../road/kit";
import { Form } from "../wild/shape";
import { pair, type Paint, type Wear } from "./shape";

/** Faster than sound, on four wheels. She has been told she may take off once
 *  she has done her homework. */

const SOOT = 0x23272d;
const PANEL = 0x343b42;
const HOT = metal(0x6b6f78, 0.3);
const BURNT = metal(0x8a6a58, 0.35);
const WHITE = 0xf4f7fa;

const WHEELS = [
  { x: 3.1, z: 2.35, r: 1.15, w: 0.9, isFront: true },
  { x: -2.75, z: 2.95, r: 1.45, w: 1.15, isFront: false },
];

const BODY = new Form([
  [-4.9, 3.15, 0.62, 1.62, 0.55],
  [-3.4, 3.12, 0.86, 1.78, 0.5],
  [-1.4, 3.08, 1.0, 1.72, 0.5],
  [0.6, 3.05, 1.06, 1.42, 0.55],
  [2.0, 3.02, 1.04, 1.12, 0.72],
  [3.6, 2.92, 0.84, 0.86, 0.9],
  [5.0, 2.8, 0.54, 0.56],
  [6.0, 2.7, 0.27, 0.28],
  [6.55, 2.64, 0.05, 0.05],
]);

/** A star of the sea in a ring: whose side she is on. Faces +z. */
export function roundel(
  s: CarSculpt,
  at: At,
  r: number,
  turn: At,
  field: Paint = 0x1c3f86
): void {
  s.within(at, turn, () => {
    s.add(drum(1, 1, 0.06, 18), WHITE, [0, 0, 0], r, [Math.PI / 2, 0, 0]);
    s.add(drum(0.86, 0.86, 0.09, 18), field, [0, 0, 0], r, [Math.PI / 2, 0, 0]);
    s.add(star(0.8, 0.13), 0xffb52a, [0, -0.02 * r, 0.04 * r], r);
  });
}

/** A jet's back end, its middle at 0, 0, 0, blowing out along -x. */
export function burner(
  s: CarSculpt,
  lit: CarSculpt,
  shroud: Paint,
  r = 0.8,
  n = 16
): void {
  s.add(
    lathe(
      [
        [r * 1.05, -0.5],
        [r * 1.08, 0.1],
        [r * 1.0, 0.24],
      ],
      n,
      0.5
    ),
    shroud,
    [0, 0, 0],
    1,
    [0, 0, Math.PI / 2]
  );
  // Petals, blued by the heat, and dark between them.
  s.add(
    lathe(
      [
        [r * 0.96, 0.05],
        [r * 0.9, 0.62],
        [r * 0.76, 1.1],
        [r * 0.68, 1.06],
        [r * 0.72, 0.4],
        [r * 0.6, 0.1],
      ],
      n,
      0.5
    ),
    HOT,
    [0, 0, 0],
    1,
    [0, 0, Math.PI / 2]
  );
  const petals = n / 2 + 2;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    s.within([0, 0, 0], [a, 0, 0], () =>
      s.add(
        chip(0.92, 0.07, r * 0.36),
        BURNT,
        [-0.62, r * 0.9, 0],
        1,
        [0, 0, 0.18]
      )
    );
  }
  s.add(hoop(r * 0.99, 0.06, n, 4), CHROME, [-0.22, 0, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  // The fire: orange at the edge, blue-white in the middle.
  for (const [k, x, hex] of [
    [0.68, -0.72, 0xff6a14],
    [0.5, -0.78, 0xffc04a],
    [0.3, -0.84, 0xeafcff],
  ])
    lit.add(drum(k * r, k * r, 0.05, n), hex, [x, 0, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
}

/** One swept wing, its root along x at 0, 0, 0, reaching out along +z, `half`
 *  long, its flaps and its front edge in the second colour. */
export function wing(s: CarSculpt, { main, trim }: Wear, half = 2.9): void {
  const flat: At = [Math.PI / 2, 0, 0];
  s.add(
    fin(
      [
        [0, 2.1, -2.35, 0.42],
        [half * 0.5, 0.55, -2.2, 0.32],
        [half, -0.95, -2.05, 0.2],
      ],
      6
    ),
    main,
    [0, 0, 0],
    1,
    flat
  );
  // The front edge, and two flaps.
  s.add(
    limb(
      [
        [2.08, 0, 0.02],
        [0.55, 0, half * 0.5],
        [-0.95, 0, half],
      ],
      (u) => 0.15 - 0.05 * u,
      6,
      6
    ),
    trim
  );
  for (const [a, b] of [
    [0.12, 0.5],
    [0.55, 0.92],
  ])
    s.add(
      sheet(
        (u, v) => {
          const z = half * (a + (b - a) * v);
          return [-2.85 + 0.75 * u + 0.12 * (z / half), -0.07 * (1 - u), z];
        },
        2,
        1,
        { thick: 0.12 }
      ),
      trim,
      [0, 0.06, 0]
    );
  // Bands round the end of it.
  for (const [z, w, paint] of [
    [0.8, 0.2, trim],
    [0.885, 0.07, WHITE],
  ] as const)
    for (const up of [1, -1]) {
      const at = z * half;
      const lead = 0.55 - 1.5 * (z - 0.5) * 2;
      s.add(
        chip(lead + 2.1, 0.04, w),
        paint,
        [(lead - 2.12) / 2 - 0.05, up * 0.115, at],
        1,
        [0, 0.0, 0]
      );
    }
}

/** A tail fin standing on 0, 0, 0. */
export function tailfin(s: CarSculpt, { main, trim }: Wear, high = 2.7): void {
  s.add(
    fin(
      [
        [-0.2, 1.25, -1.35, 0.3],
        [high * 0.55, 0.05, -1.55, 0.22],
        [high * 0.86, -0.62, -1.68, 0.17],
      ],
      6
    ),
    main
  );
  s.add(
    fin(
      [
        [high * 0.86, -0.6, -1.69, 0.19],
        [high, -0.95, -1.75, 0.13],
      ],
      6
    ),
    trim
  );
  s.add(
    chip(0.42, high * 0.6, 0.12),
    trim,
    [-1.58, high * 0.36, 0],
    1,
    [0, 0, 0.09]
  );
}

/** A mouth on her cheek for the engine to breathe through, facing +x. */
function intake(s: CarSculpt, z: number): void {
  const outer: At[] = [
    [0, 0.8, -0.2],
    [0, 0.86, 0.62],
    [0, 0.5, 0.92],
    [0, -0.55, 0.92],
    [0, -0.86, 0.6],
    [0, -0.82, -0.2],
  ];
  s.within([1.25, 3.02, z * 1.18], [0, 0, 0], () => {
    const at = (u: number, v: number): At => {
      const k = Math.min(4.999, Math.max(0, v) * 5);
      const i = Math.floor(k);
      const f = k - i;
      const [a, b] = [outer[i], outer[i + 1]];
      const [y, w] = [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      // Raked back from the top, and melting into her flank.
      const x = 0.55 * (y / 0.86) - 3.4 * (1 - u);
      const thin = 0.62 + 0.38 * Math.min(1, u * 1.6);
      return [x, y * (0.86 + 0.14 * u), w * thin];
    };
    s.add(
      z > 0
        ? sheet((u, v) => at(u, v), 4, 10, { thick: 0.1, angle: 0.7 })
        : sheet((u, v) => at(1 - u, v), 4, 10, {
            thick: 0.1,
            angle: 0.7,
          }).scale(1, 1, -1),
      MAIN
    );
    s.add(
      limb(
        Array.from({ length: 11 }, (_, i): At => {
          const p = at(1, i / 10);
          return [p[0], p[1], p[2] * z];
        }),
        0.1,
        14,
        5
      ),
      TRIM
    );
    s.add(
      chip(0.3, 1.5, 0.95),
      0x0c0f12,
      [-0.62, 0, z * 0.36],
      1,
      [0, 0, -0.32]
    );
    // The fan, just seen.
    for (let i = 0; i < 3; i += 1)
      s.add(
        chip(0.06, 1.2, 0.07),
        0x59636c,
        [-0.4, 0, z * (0.12 + i * 0.26)],
        1,
        [0, 0, -0.32]
      );
  });
}

/** A sprung leg: a fat tube, and a bright one that slides in it. */
function leg(s: CarSculpt, from: At, to: At): void {
  const mid = [0, 1, 2].map((k) => (from[k] + to[k]) / 2) as At;
  s.bar(from, mid, 0.2, WHITE, 8);
  s.bar(mid, to, 0.13, CHROME, 7);
}

// ------------------------------------------------------------------ canopy

const SEAT: At = [0.95, 3.0, 0];
/** The bubble: `u` from its back to its front, `v` from one sill to the other
 *  over the top. */
function bubble(u: number, v: number, off = 0): At {
  const x = -0.85 + 4.3 * u;
  const k = (x - 0.95) / (x > 0.95 ? 2.5 : 1.8);
  const f = Math.sqrt(Math.max(0, 1 - Math.abs(k) ** 2.2));
  const a = Math.PI * v;
  const foot = BODY.top(x, 0.8) - 0.12;
  const high = Math.max(0, 5.75 - foot) * f;
  return [
    x,
    foot + Math.max(0, Math.sin(a)) ** 0.8 * (high + off),
    Math.cos(a) * ((0.98 - 0.1 * Math.max(0, k)) * f ** 0.7 + off),
  ];
}

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  s.add(BODY.skin(-4.9, 4.55, 14, 28, 1), MAIN);
  s.add(BODY.skin(4.55, 6.55, 7, 20, 1, 0.015), TRIM);
  s.add(
    limb(
      [
        [6.45, 2.64, 0],
        [7.0, 2.61, 0],
      ],
      [0.06, 0.03],
      1,
      6
    ),
    CHROME
  );
  // Her back: a spine from the canopy to between the tails.
  s.add(
    limb(
      [
        [-0.2, 4.12, 0],
        [-1.6, 4.22, 0],
        [-3.2, 3.98, 0],
        [-4.95, 3.72, 0],
      ],
      (u) => 0.55 - 0.3 * u,
      9,
      10
    ),
    MAIN
  );
  s.add(chip(3.3, 0.1, 0.3), TRIM, [-2.4, 4.6, 0], 1, [0, 0, 0.09]);
  // Stripes round her, and lines where the panels meet.
  for (const [x0, x1, paint] of [
    [3.95, 4.2, TRIM],
    [4.3, 4.4, WHITE],
  ] as const)
    s.add(BODY.band([x0, x1], [-1.2, Math.PI + 1.2], 0.03, 1, 14, 0), paint);
  for (const x of [-4.0, 2.55])
    s.add(
      BODY.band([x, x + 0.05], [-0.6, Math.PI + 0.6], 0.02, 1, 14, 0),
      PANEL
    );

  s.both((z) => {
    s.within([-0.7, 3.28, z * 1.4], [z * -0.05, 0, 0], () =>
      s.within([0, 0, 0], [0, 0, 0], () => wing(s, WEAR, 2.9), [1, 1, z])
    );
    // The bit of wing that runs forward along her cheek.
    s.add(
      sheet(
        (u, v) => {
          const x = 3.5 - 2.5 * v;
          return [
            x,
            3.5 - 0.1 * v,
            z * (0.7 + (0.06 + 1.25 * Math.max(0, v) ** 1.6) * u),
          ];
        },
        2,
        6,
        { thick: z * -0.12, angle: 0.5 }
      ),
      MAIN
    );
    roundel(s, [-1.75, 3.5, z * 2.75], 0.62, [
      -Math.PI / 2 + z * 0.06,
      0,
      -Math.PI / 2,
    ]);
    intake(s, z);
    s.within([-3.35, 3.55, z * 1.25], [z * 0.3, 0, 0], () => {
      tailfin(s, WEAR, 2.75);
      roundel(s, [-0.62, 1.12, z * 0.15], 0.42, [0, z > 0 ? 0 : Math.PI, 0]);
    });
    // Little wings behind.
    s.within([-4.35, 3.05, z * 1.4], [Math.PI / 2, 0, 0], () =>
      s.add(
        fin(
          [
            [0, 0.95, -0.75, 0.24],
            [1.5, -0.55, -1.15, 0.14],
          ],
          5
        ),
        MAIN,
        [0, 0, 0],
        [1, z, 1]
      )
    );
    pair(s, lit, [-4.85, 3.12, z * 0.82], [0, 0, 0], () =>
      burner(s, lit, MAIN, 0.8, 18)
    );
    // What makes her jump: a nozzle each side that points at the ground.
    s.within([-0.3, 2.5, z * 1.62], [z * -0.35, 0, 0], () => {
      s.add(ball(9, 7), DARK, [0, 0.05, 0], [0.5, 0.46, 0.42]);
      s.within([0, 0, 0], [0, 0, -0.5], () => {
        s.add(
          lathe(
            [
              [0.36, 0.1],
              [0.42, -0.4],
              [0.47, -0.75],
              [0.36, -0.72],
              [0.3, -0.4],
              [0, -0.4],
            ],
            12,
            0.6
          ),
          HOT
        );
      });
    });
    lit.within([-0.3, 2.5, z * 1.62], [z * -0.35, 0, -0.5], () =>
      lit.add(drum(0.33, 0.33, 0.05, 11), 0x59e4ff, [0, -0.6, 0])
    );
    // Lights on the ends of her wings, red one side, green the other.
    lit.add(
      ball(7, 5),
      z > 0 ? 0x2cff7a : 0xff3030,
      [-1.6, 3.32, z * 4.33],
      [0.3, 0.11, 0.1]
    );
    // ... and thin blue ones along her sides, to be followed by at night.
    lit.add(chip(1.5, 0.1, 0.05), 0x4fe0ff, [2.55, 3.35, z * 1.08], 1, [
      0,
      z * 0.12,
      0.03,
    ]);
    lit.add(chip(0.1, 1.0, 0.05), 0x4fe0ff, [-3.75, 4.95, z * 1.79], 1, [
      z * 0.3,
      0,
      0.42,
    ]);
    // Her legs.
    s.bar([3.1, 1.15, 0], [3.1, 1.15, z * 1.95], 0.14, CHROME, 7);
    leg(s, [2.7, 2.4, z * 0.5], [3.1, 1.2, z * 1.3]);
    s.bar([-2.75, 1.45, z * 1.0], [-2.75, 1.45, z * 2.45], 0.18, CHROME, 7);
    leg(s, [-2.2, 2.7, z * 1.35], [-2.75, 1.5, z * 1.9]);
    s.bar([-3.5, 2.6, z * 1.2], [-2.75, 1.45, z * 1.5], 0.11, DARK, 6);
    // Doors they fold up behind.
    s.add(chip(1.7, 0.75, 0.08), MAIN, [-2.6, 2.05, z * 1.32], 1, [
      z * 0.35,
      0,
      0,
    ]);
    s.add(chip(1.1, 0.6, 0.07), MAIN, [3.05, 1.85, z * 0.66], 1, [
      z * 0.3,
      0,
      0,
    ]);
    s.add(chip(1.1, 0.12, 0.075), TRIM, [3.05, 1.58, z * 0.75], 1, [
      z * 0.3,
      0,
      0,
    ]);
  });
  // The belly between her front legs, and lamps on the nose leg.
  s.add(chip(0.24, 0.2, 2.1), DARK, [3.32, 1.72, 0]);
  s.both((z) =>
    s.add(
      lathe(
        [
          [0, -0.4],
          [0.3, -0.28],
          [0.36, 0.04],
          [0.29, 0.05],
        ],
        11,
        0.7
      ),
      CHROME,
      [3.55, 1.72, z * 0.62],
      1,
      [0, 0, -Math.PI / 2]
    )
  );

  // Where the captain sits.
  s.add(BODY.oval(1.1, 1.75, 0.82, 0.03), SOOT);
  s.within([-0.25, 3.95, 0], [0, 0, 0.2], () => {
    s.add(rbox(0.32, 1.1, 1.0, 0.12), SOOT);
    s.add(rbox(0.3, 0.36, 0.7, 0.12), 0xd8401c, [0.06, 0.62, 0]);
  });
  s.add(rbox(0.7, 0.5, 1.3, 0.18), SOOT, [2.75, 3.95, 0], 1, [0, 0, -0.35]);
  lit.add(chip(0.05, 0.24, 0.5), 0x3cf0b0, [2.42, 4.06, 0], 1, [0, 0, -0.35]);
  helm(s, SEAT, 0.8, 0x15181c, 0.8);
  // The bubble's frame: sills, a hoop, and a bow in front.
  for (const z of [0, 1])
    s.add(
      limb(
        Array.from({ length: 10 }, (_, i) => bubble(i / 9, z, 0)),
        0.075,
        12,
        5
      ),
      TRIM
    );
  for (const u of [0.72])
    s.add(
      limb(
        Array.from({ length: 11 }, (_, i) => bubble(u, i / 10, 0.02)),
        0.075,
        14,
        5
      ),
      TRIM
    );
  s.add(
    limb(
      Array.from({ length: 8 }, (_, i) => bubble(i / 7, 0.5, 0.0)),
      0.06,
      12,
      5
    ),
    TRIM
  );
  const glass = sheet((u, v) => bubble(u, v), 16, 12, { thick: 0, angle: 1.5 });
  return { body: s.car(), glow: lit.bare(), glass };
}
const WEAR: Wear = { main: MAIN, trim: TRIM };

export const jumpjet: CarSpec = {
  id: "jumpjet",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: SEAT, size: 0.8 },
  roof: [0.6, 5.78, 0],
  back: [-3.2, 4.4, 0],
  nose: [6.2, 2.7, 0],
  lamps: [1, -1].map((z) => ({ at: [3.6, 1.72, z * 0.62] as At, r: 0.28 })),
  pipes: [
    [-5.9, 3.12, 0.82],
    [-5.9, 3.12, -0.82],
  ],
};
