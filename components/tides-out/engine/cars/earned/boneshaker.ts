import type { BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  crease,
  drum,
  hoop,
  lathe,
  limb,
  patchy,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  CarSculpt,
  chip,
  CHROME,
  DARK,
  helm,
  MAIN,
  rbox,
  STEEL,
  studs,
  TRIM,
} from "../road/kit";
import { plate } from "../wild/shape";
import { fang, line, loop, pair, through, type Paint } from "./shape";

/** Sixty-six million years old, and he has never gone faster: a T. rex's
 *  bones, bolted on to a hot rod. */

const TOOTH = 0xfffaf0;
const CLAW = 0x2a211c;
const HOLLOW = 0x2c1a14;
const HIDE = patchy(0x7a2a1c, 0x963822, 0.5);

const WHEELS = [
  { x: 3.35, z: 2.85, r: 1.25, w: 0.95, isFront: true },
  { x: -2.75, z: 3.05, r: 1.9, w: 1.55, isFront: false },
];

// ------------------------------------------------------------------- bones

/** A long bone: thin in the middle, a knuckle at each end. */
export function bone(
  s: CarSculpt,
  from: At,
  to: At,
  r: number,
  paint: Paint,
  bow = 0
): void {
  const mid = [0, 1, 2].map((k) => (from[k] + to[k]) / 2) as At;
  mid[0] += bow;
  s.add(
    limb(
      [from, mid, to],
      (u) => r * (0.62 + 0.75 * Math.abs(2 * u - 1) ** 3),
      5,
      6
    ),
    paint
  );
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const side = long < 0.1 ? [0, 0] : [to[1] - from[1], from[0] - to[0]];
  for (const p of [from, to])
    for (const k of [1, -1])
      s.add(
        ball(5, 4),
        paint,
        [
          p[0] + (side[0] / (long || 1)) * k * r * 0.62,
          p[1] + (side[1] / (long || 1)) * k * r * 0.62,
          p[2],
        ],
        r * 1.12
      );
}

/** One link of a backbone at `at`, leaning `turn`: a drum, a spine up from it
 *  and a wing each side. */
function vertebra(
  s: CarSculpt,
  at: At,
  k: number,
  turn: number,
  paint: Paint,
  high = 1
): void {
  s.within(
    at,
    [0, 0, turn],
    () => {
      s.add(
        lathe(
          [
            [0, -0.33],
            [0.45, -0.3],
            [0.33, 0],
            [0.45, 0.3],
            [0, 0.33],
          ],
          7,
          0.9
        ),
        paint,
        [0, 0, 0],
        1,
        [0, 0, Math.PI / 2]
      );
      s.add(
        plate(
          [
            [0.24, 0.3],
            [0.02, 0.3 + 0.8 * high],
            [-0.16, 0.42 + 0.9 * high],
            [-0.36, 0.34 + 0.84 * high],
            [-0.28, 0.3],
          ],
          0.2,
          0.05,
          [],
          1
        ),
        paint
      );
      for (const z of [1, -1])
        s.add(
          drum(0.17, 0.05, 0.62, 4),
          paint,
          [0, 0.3, z * 0.5],
          [1.2, 1, 0.8],
          [z * 1.2, 0, 0]
        );
    },
    k
  );
}

/** A tail of `n` bones along `path`, thinning, blunt at the end. */
export function tail(
  s: CarSculpt,
  path: readonly At[],
  n: number,
  k0: number,
  k1: number,
  paint: Paint
): void {
  const all = line(
    path.map(([x, y]) => [x, y]),
    n + 1
  );
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [all[i], all[i + 1]];
    const turn = Math.atan2(a[1] - b[1], a[0] - b[0]);
    const k = k0 + ((k1 - k0) * i) / (n - 1);
    vertebra(
      s,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0],
      k,
      turn,
      paint,
      1 - i / n
    );
  }
  s.add(
    limb(
      all.map(([x, y]): At => [x, y, 0]),
      [k0 * 0.26, k1 * 0.24],
      n,
      6
    ),
    HOLLOW
  );
  const [e, d] = [all[n], all[n - 1]];
  s.add(fang(0.34 * k1, 1.1 * k1, 0, 7), paint, [e[0], e[1], 0], 1, [
    0,
    0,
    Math.atan2(e[1] - d[1], e[0] - d[0]) - Math.PI / 2,
  ]);
}

/** Ribs in pairs, hung off a backbone that runs along `spine(x)`. */
export function ribs(
  s: CarSculpt,
  xs: readonly number[],
  spine: (x: number) => number,
  wide: (x: number) => number,
  low: (x: number) => number,
  paint: Paint,
  r = 0.17
): void {
  for (const x of xs) {
    const [y, w, l] = [spine(x), wide(x), low(x)];
    s.both((z) =>
      s.add(
        limb(
          [
            [x, y + 0.05, z * 0.2],
            [x - 0.02, y + 0.12, z * w * 0.62],
            [x + 0.05, y - 0.32 * (y - l), z * w],
            [x + 0.25, y - 0.72 * (y - l), z * w * 0.93],
            [x + 0.62, l, z * w * 0.42],
          ],
          (u) => r * (1.12 - 0.42 * u),
          7,
          5
        ),
        paint
      )
    );
  }
}

// ------------------------------------------------------------------- skull

const TOP: readonly (readonly [number, number])[] = [
  [-0.12, 0.62],
  [-0.18, 1.45],
  [0.12, 1.98],
  [0.85, 2.12],
  [1.5, 2.13],
  [2.05, 1.94],
  [2.7, 1.62],
  [3.5, 1.46],
  [4.08, 1.2],
  [4.34, 0.72],
  [4.2, 0.16],
];
const FOOT: readonly (readonly [number, number])[] = [
  [3.5, 0],
  [2.6, -0.12],
  [1.7, 0.02],
  [1.0, 0.12],
  [0.5, -0.12],
  [0.05, -0.24],
  [-0.08, 0.1],
];
const WIDE = through([
  [-0.2, 1.16],
  [0.7, 1.4],
  [1.5, 1.24],
  [2.3, 0.86],
  [3.2, 0.72],
  [3.9, 0.56],
  [4.2, 0.34],
  [4.36, 0.12],
]);
/** Half as wide as that at the top: a head is not a box. */
const cheek = (x: number, y: number) =>
  WIDE(x) * (1.04 - 0.09 * Math.max(0, y) ** 1.35);
const CHIN = through([
  [0, 1.12],
  [0.8, 1.1],
  [2.4, 0.74],
  [3.4, 0.56],
  [3.75, 0.36],
  [3.95, 0.08],
]);

/** What was in the holes: [middle, half length, half height, lean]. */
const HOLES = [
  [0.52, 1.02, 0.31, 0.6, 0.1],
  [1.5, 1.24, 0.36, 0.52, 0.12],
  [2.48, 0.84, 0.46, 0.4, -0.2],
  [3.66, 0.98, 0.3, 0.2, 0.35],
] as const;

const bent = (
  g: BufferGeometry,
  wide: (x: number, y: number) => number,
  z: number
) =>
  crease(
    bend(g, (v) => {
      v.z = z * (wide(v.x, v.y) + v.z * z);
    }),
    0.75
  );

/** The skull, its jaw's hinge at 0, 0, 0, a bit over 4 long and looking along
 *  +x, its mouth `gape` open. Its eyes are still lit. */
export function skull(
  s: CarSculpt,
  lit: CarSculpt,
  paint: Paint,
  gape = 0.42,
  /** The one lying in the sand has fewer corners. */
  isLight = false
): void {
  const of = (n: number, light: number) => (isLight ? light : n);
  const upper = [...line(TOP, of(16, 11)), ...line(FOOT, of(9, 6))];
  const holes = HOLES.map(([x, y, a, b, lean]) =>
    Array.from({ length: of(9, 7) }, (_, i): [number, number] => {
      const t = (i / of(9, 7)) * Math.PI * 2;
      const [p, q] = [Math.cos(t) * a, Math.sin(t) * b];
      return [x + p + lean * q, y + q - lean * p * 0.5];
    })
  );
  s.both((z) => {
    s.add(bent(plate(upper, 0.24, 0.08, holes, 1), cheek, z), paint);
    // Teeth: bananas, the longest in the middle.
    [0.42, 0.56, 0.72, 0.86, 0.8, 0.66, 0.74, 0.6, 0.44].forEach((h, i) => {
      const x = 1.35 + i * 0.335;
      const y = i > 6 ? 0.14 : 0.06;
      s.add(
        fang(0.15, h, -0.18, of(5, 4)),
        TOOTH,
        [x, y, z * (cheek(x, 0) - 0.02)],
        [1, 1, 0.8],
        [Math.PI, 0, 0]
      );
    });
    // A scowl: a ridge over the eye, a horn in front of it.
    s.add(
      limb(
        [
          [0.85, 1.96, z * 1.06],
          [1.35, 2.02, z * 1.14],
          [1.9, 1.76, z * 1.04],
          [2.3, 1.42, z * 0.86],
        ],
        (u) => 0.12 + 0.13 * Math.sin(Math.PI * u ** 1.3),
        of(7, 6),
        of(6, 5)
      ),
      paint
    );
    s.add(fang(0.2, 0.52, -0.16, 6), paint, [1.98, 1.72, z * 0.94], 1, [
      z * 0.42,
      0,
      0.1,
    ]);
    // The cheek's bar, from under the eye back to the hinge.
    s.add(
      limb(
        [
          [2.1, 0.32, z * 1.0],
          [1.3, 0.36, z * 1.34],
          [0.55, 0.16, z * 1.5],
          [0.02, 0.2, z * 1.26],
        ],
        (u) => 0.12 + 0.07 * Math.sin(Math.PI * u),
        6,
        5
      ),
      paint
    );
    // The eyes burn.
    s.add(
      ball(of(8, 6), of(6, 4)),
      HOLLOW,
      [1.5, 1.2, z * 0.72],
      [0.52, 0.6, 0.22]
    );
    lit.add(
      ball(of(10, 7), of(7, 5)),
      0xff5a04,
      [1.56, 1.22, z * 0.98],
      [0.34, 0.36, 0.2]
    );
    lit.add(
      ball(of(8, 6), of(6, 4)),
      0xffe86a,
      [1.63, 1.24, z * 1.13],
      [0.17, 0.22, 0.09]
    );
  });
  // The roof of it, over from the back of the head to the front teeth.
  const rows = of(15, 9);
  const roof = line(TOP, rows + 1);
  s.add(
    sheet(
      (u, v) => {
        const t = Math.min(0.9999, Math.max(0, u)) * rows;
        const i = Math.floor(t);
        const f = t - i;
        const x = roof[i][0] + (roof[i + 1][0] - roof[i][0]) * f;
        const y = roof[i][1] + (roof[i + 1][1] - roof[i][1]) * f;
        const k = 1 - 2 * v;
        const d = Math.hypot(x - 1.8, y - 0.7);
        const up = 0.15 * (1 - k * k);
        return [
          x + ((x - 1.8) / d) * up,
          y + ((y - 0.7) / d) * up,
          k * (cheek(x, y) + 0.05),
        ];
      },
      rows,
      of(4, 3),
      { thick: 0.18, angle: 0.8 }
    ),
    paint
  );
  // Bumps down the nose.
  for (const [x, y, r] of [
    [2.5, 1.86, 0.14],
    [2.85, 1.74, 0.15],
    [3.2, 1.68, 0.13],
  ])
    s.both((z) => s.add(ball(5, 3), paint, [x, y, z * 0.24], r));
  s.both((z) =>
    s.add(fang(0.13, 0.46, -0.1), TOOTH, [4.22, 0.22, z * 0.16], 1, [
      Math.PI,
      0,
      0.1,
    ])
  );

  // The jaw.
  s.within([0.12, -0.12, 0], [0, 0, -gape], () => {
    const jaw = loop(
      [
        [-0.12, 0.12],
        [0.35, 0.28],
        [0.85, 0.34],
        [1.4, 0.06],
        [2.4, 0.0],
        [3.4, 0.08],
        [3.85, 0.16],
        [3.95, -0.12],
        [3.55, -0.52],
        [2.4, -0.56],
        [1.2, -0.66],
        [0.4, -0.52],
        [-0.15, -0.22],
      ],
      of(20, 12)
    );
    const gap = loop(
      [
        [0.75, -0.14],
        [1.35, -0.2],
        [1.6, -0.3],
        [1.1, -0.38],
        [0.7, -0.3],
      ],
      7
    );
    s.both((z) => {
      s.add(bent(plate(jaw, 0.24, 0.08, [gap], 1), CHIN, z), paint);
      [0.34, 0.44, 0.5, 0.56, 0.5, 0.58, 0.5, 0.42].forEach((h, i) => {
        const x = 1.45 + i * 0.32;
        s.add(
          fang(0.13, h, -0.1, of(5, 4)),
          TOOTH,
          [x, 0.0, z * (CHIN(x) - 0.02)],
          [1, 1, 0.8]
        );
      });
    });
    s.add(
      ball(of(9, 7), of(6, 5)),
      paint,
      [3.74, -0.16, 0],
      [0.24, 0.32, 0.38]
    );
    // The floor of his mouth, and what is down there.
    s.add(
      sheet(
        (u, v) => {
          const x = 0.3 + 3.3 * u;
          return [x, -0.42, (1 - 2 * v) * CHIN(x) * 0.96];
        },
        of(6, 4),
        1,
        { thick: 0.08 }
      ),
      HOLLOW
    );
  });
  s.both((z) =>
    s.add(drum(0.24, 0.24, 0.2, of(10, 6)), CHROME, [0.1, -0.12, z * 1.32], 1, [
      Math.PI / 2,
      0,
      0,
    ])
  );
}

/** Three claws on a paw, reaching along +x and down. */
export function paw(s: CarSculpt, paint: Paint, k = 1, n = 8): void {
  s.add(ball(n, n - 2), paint, [0, 0, 0], [0.34 * k, 0.26 * k, 0.4 * k]);
  for (const z of [-1, 0, 1]) {
    const far = z ? 0.95 : 1.15;
    s.add(
      limb(
        [
          [0, 0, z * 0.18 * k],
          [far * 0.55 * k, 0.2 * k, z * 0.42 * k],
          [far * k, 0.02 * k, z * 0.56 * k],
        ],
        (u) => k * (0.13 + 0.06 * Math.cos(u * Math.PI * 4)),
        n,
        n - 2
      ),
      paint
    );
    s.add(
      fang(0.15 * k, 0.62 * k, 0.2 * k, n - 2),
      CLAW,
      [far * k, 0.04 * k, z * 0.56 * k],
      1,
      [0, 0, -Math.PI / 2 - 0.45]
    );
  }
}

// ------------------------------------------------------------------ engine

/** A V8 with nothing over it, its middle at 0, 0, 0, along x. `reach` bends
 *  its pipes to where the car wants them. */
export function engine(
  s: CarSculpt,
  lit: CarSculpt,
  block: Paint,
  pipe: (i: number, z: 1 | -1) => At[],
  { hasBlower = true } = {}
): void {
  s.add(chip(2.2, 0.95, 0.95), block);
  s.add(chip(1.7, 0.4, 0.75), DARK, [0, -0.6, 0]);
  s.both((z) => {
    s.within([0, 0.5, z * 0.52], [z * 0.72, 0, 0], () => {
      s.add(chip(2.1, 0.62, 0.62), block);
      s.add(rbox(2.0, 0.3, 0.52, 0.12), CHROME, [0, 0.42, 0]);
      s.add(chip(1.7, 0.1, 0.12), DARK, [0, 0.57, 0]);
    });
    for (let i = 0; i < 4; i += 1) {
      const path = pipe(i, z);
      s.add(
        limb(path, (u) => 0.13 + 0.05 * u, 6, 6),
        CHROME
      );
      const [a, b] = path.slice(-2);
      const d = [0, 1, 2].map((k) => b[k] - a[k]);
      const l = Math.hypot(d[0], d[1], d[2]);
      lit.add(
        ball(7, 5),
        0xff8a1e,
        [0, 1, 2].map((k) => b[k] + (d[k] / l) * 0.02) as At,
        0.12
      );
    }
  });
  // Pulleys and a belt in front.
  for (const [y, z, r] of [
    [-0.35, 0, 0.32],
    [0.25, 0.3, 0.2],
    [0.25, -0.3, 0.2],
  ]) {
    s.add(drum(r, r, 0.14, 9), CHROME, [1.2, y, z], 1, [0, 0, Math.PI / 2]);
    s.add(drum(r * 0.4, r * 0.4, 0.2, 5), DARK, [1.22, y, z], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  }
  if (hasBlower) s.within([0, 0.86, 0], [0, 0, 0], () => blower(s, block));
}

/** What stuffs the air into it: ribs of chrome, and a scoop on top. */
function blower(s: CarSculpt, scoop: Paint): void {
  s.add(rbox(1.36, 0.5, 0.86, 0.14), CHROME, [0, 0.25, 0]);
  for (let i = 0; i < 4; i += 1)
    s.add(chip(0.08, 0.56, 0.92), STEEL, [-0.45 + i * 0.3, 0.26, 0]);
  s.add(
    plate(
      [
        [-0.72, 0.5],
        [0.66, 0.5],
        [0.8, 1.16],
        [0.5, 1.2],
        [-0.55, 0.92],
      ],
      1.2,
      0.12,
      [],
      1
    ),
    scoop
  );
  s.both((z) =>
    s.add(drum(0.23, 0.23, 0.1, 10), 0x120d0c, [0.73, 0.86, z * 0.28], 1, [
      0,
      0,
      Math.PI / 2 - 0.2,
    ])
  );
}

// --------------------------------------------------------------------- car

const SPINE = through([
  [-3, 3.1],
  [-1.6, 3.05],
  [-0.5, 3.45],
  [0.9, 4.3],
  [2.1, 4.45],
  [3, 4.6],
]);
const BARREL = through([
  [-0.7, 1.4],
  [0.4, 1.8],
  [1.4, 1.75],
  [2.4, 1.3],
]);

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  pair(
    s,
    lit,
    [1.82, 3.78, 0],
    [0, 0, 0.02],
    () => skull(s, lit, MAIN, 0.4),
    1.16
  );
  // Neck and back.
  for (let i = 0; i < 6; i += 1) {
    const x = 2.35 - i * 0.62;
    const lean = Math.atan2(SPINE(x + 0.2) - SPINE(x - 0.2), 0.4);
    vertebra(s, [x, SPINE(x), 0], 0.94, lean, MAIN, 0.95 - i * 0.12);
  }
  ribs(
    s,
    [1.75, 1.18, 0.6, 0.02, -0.56],
    SPINE,
    BARREL,
    (x) => 1.72 + 0.14 * Math.abs(x - 0.6),
    MAIN
  );
  s.add(
    limb(
      [
        [2.5, 2.05, 0],
        [1.6, 1.62, 0],
        [0, 1.62, 0],
      ],
      (u) => 0.26 - 0.06 * u,
      6,
      7
    ),
    MAIN
  );
  tail(
    s,
    [
      [-2.1, 3.05, 0],
      [-3.4, 2.95, 0],
      [-4.7, 3.2, 0],
      [-5.5, 4.15, 0],
    ],
    6,
    1.32,
    0.56,
    MAIN
  );

  // What makes him go, where his heart was.
  pair(s, lit, [0.75, 2.5, 0], [0, 0, 0.03], () => {
    engine(
      s,
      lit,
      0xd8301a,
      (i, z) => {
        const x = 0.85 - i * 0.5;
        return [
          [x, 0.5, z * 0.8],
          [x + 0.02, 0.35, z * 1.35],
          [x - 0.2, 0.3, z * 1.78],
          [x - 0.62, 0.72, z * 2.02],
          [x - 0.95, 1.25, z * 2.12],
        ];
      },
      { hasBlower: false }
    );
    lit.add(ball(8, 6), 0xff5a10, [0, 1.0, 0], [0.85, 0.34, 0.34]);
  });
  s.within([0.85, 4.35, 0], [0, 0, 0.12], () => blower(s, 0xd8301a));

  // The hips are the seat.
  s.both((z) => {
    s.within([-1.75, 3.1, z * 0.98], [z * 0.24, 0, 0], () =>
      s.add(
        plate(
          loop(
            [
              [1.15, 0.25],
              [0.75, 0.86],
              [-0.1, 1.12],
              [-0.95, 0.92],
              [-1.35, 0.35],
              [-0.8, 0.05],
              [-0.45, -0.55],
              [0.1, -0.6],
              [0.45, -0.02],
            ],
            16
          ),
          0.26,
          0.09,
          [
            loop(
              [
                [0.05, 0.05],
                [0.2, 0.35],
                [-0.2, 0.45],
                [-0.3, 0.1],
              ],
              8
            ),
          ],
          1
        ),
        MAIN
      )
    );
    // One leg each side, holding a wheel.
    bone(s, [-1.75, 3.0, z * 1.25], [-0.45, 2.15, z * 1.85], 0.32, MAIN);
    bone(s, [-0.45, 2.15, z * 1.85], [-2.55, 1.85, z * 1.95], 0.26, MAIN, 0.1);
    s.add(drum(0.44, 0.44, 0.34, 10), CHROME, [-2.75, 1.9, z * 2.1], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    // Tiny arms, each holding a lamp, and very pleased about it.
    bone(s, [2.1, 2.55, z * 1.15], [2.75, 1.95, z * 1.72], 0.2, MAIN);
    bone(s, [2.75, 1.95, z * 1.72], [3.95, 2.3, z * 1.62], 0.16, MAIN);
    s.within([4.0, 2.42, z * 1.62], [0, 0, 0.7], () => paw(s, MAIN, 0.42, 5));
    s.add(
      lathe(
        [
          [0, -0.62],
          [0.22, -0.52],
          [0.46, -0.14],
          [0.5, 0.06],
          [0.38, 0.05],
        ],
        10,
        0.8
      ),
      CHROME,
      [4.62, 2.22, z * 1.62],
      1,
      [0, 0, -Math.PI / 2]
    );
    // The rod under him: rails, a beam, radius rods, and pipes to the back.
    s.bar([-3.5, 1.72, z * 0.72], [2.6, 1.32, z * 0.72], 0.17, TRIM, 6);
    s.bar([2.6, 1.32, z * 0.72], [3.9, 1.5, z * 0.6], 0.17, TRIM, 6);
    s.bar([0.9, 1.32, z * 0.85], [3.3, 1.2, z * 1.9], 0.08, CHROME, 6);
    s.bar([3.35, 1.25, z * 2.35], [3.35, 1.25, 0], 0.17, CHROME, 6);
    s.bar([-2.75, 1.9, z * 2.2], [-2.75, 1.9, 0], 0.24, TRIM, 6);
    s.bar([3.35, 1.3, z * 1.1], [2.95, 2.5, z * 0.75], 0.11, CHROME, 6);
    s.add(
      limb(
        [
          [-0.6, 1.4, z * 0.95],
          [-2.0, 1.25, z * 1.15],
          [-3.6, 1.35, z * 1.1],
          [-4.7, 1.75, z * 1.1],
        ],
        (u) => 0.2 + 0.08 * u,
        6,
        8
      ),
      CHROME
    );
    lit.add(ball(9, 6), 0xff7a12, [-4.72, 1.76, z * 1.1], 0.2);
  });
  s.add(ball(10, 7), TRIM, [-2.75, 1.9, 0], [0.6, 0.62, 0.5]);
  s.add(hoop(0.5, 0.07, 12, 4), CHROME, [-3.1, 1.92, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);

  // A seat between his hips.
  s.add(rbox(1.7, 0.4, 1.4, 0.16), HIDE, [-1.5, 3.32, 0]);
  s.within([-2.35, 3.84, 0], [0, 0, 0.22], () => {
    s.add(rbox(0.36, 1.2, 1.5, 0.16), TRIM);
    for (const z of [-0.48, 0, 0.48])
      s.add(chip(0.2, 1.0, 0.4), HIDE, [0.14, 0, z]);
  });
  studs(s, [-2.66, 4.3, -0.6], [-2.66, 4.3, 0.6], 4, 0.06);
  helm(s, SEAT, 0.92, 0x1c1c20, 1.2);
  s.add(beam(0.4, 0.4, 0.4), DARK, [0.3, 3.9, 0]);
  return { body: s.car(), glow: lit.bare() };
}
const SEAT: At = [-1.45, 3.36, 0];

export const boneshaker: CarSpec = {
  id: "boneshaker",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: SEAT, size: 0.92 },
  roof: [3.4, 6.3, 0],
  back: [-3.0, 3.9, 0],
  nose: [6.8, 4.5, 0],
  lamps: [1, -1].map((z) => ({ at: [4.62, 2.22, z * 1.62] as At, r: 0.38 })),
  pipes: [
    [-4.95, 1.85, 1.1],
    [-4.95, 1.85, -1.1],
  ],
};
