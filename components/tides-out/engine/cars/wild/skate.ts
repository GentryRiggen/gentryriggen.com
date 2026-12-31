import { Vector3 } from "three";
import {
  ball,
  CHROME,
  drum,
  hoop,
  lathe,
  limb,
  patchy,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { cut, star } from "../road/kit";
import { BACKWARDS, both, bowl, CarSculpt, steer } from "./shape";

/** Size ninety-four. The other one has never been found. */

/** The boot, cut into flat slices: each one's height, how far back and how
 *  far forward it goes, and half its width. */
const CUTS: readonly (readonly [
  y: number,
  back: number,
  front: number,
  half: number,
])[] = [
  [2.3, -4.05, 4.55, 1.62],
  [2.75, -4.2, 4.85, 1.76],
  [3.2, -4.22, 4.72, 1.76],
  [3.6, -4.18, 4.3, 1.7],
  [3.95, -4.1, 3.5, 1.62],
  [4.25, -4.02, 2.55, 1.54],
  [4.6, -3.92, 1.55, 1.47],
  [5, -3.84, 0.75, 1.43],
  [5.5, -3.8, 0.2, 1.42],
  [6.05, -3.84, -0.08, 1.46],
  [6.5, -4, -0.12, 1.54],
];
const FOOT = CUTS[0][0];
const CUFF = CUTS[CUTS.length - 1][0];
const WHEELS = [
  { x: 2.75, z: 2.65, r: 1.22, w: 1.35, isFront: true },
  { x: -2.75, z: 2.65, r: 1.22, w: 1.35, isFront: false },
];

/** The slice at y: smooth from one to the next. */
function slice(y: number): [back: number, front: number, half: number] {
  let i = 0;
  while (i < CUTS.length - 2 && y > CUTS[i + 1][0]) i += 1;
  const at = (j: number, k: number) =>
    CUTS[Math.min(CUTS.length - 1, Math.max(0, j))][k];
  const t = Math.min(
    1,
    Math.max(0, (y - at(i, 0)) / (at(i + 1, 0) - at(i, 0)))
  );
  return [1, 2, 3].map((k) => {
    const [p, a, b, q] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)];
    return (
      a +
      0.5 *
        t *
        (b - p + t * (2 * p - 5 * a + 4 * b - q + t * (3 * (a - b) + q - p)))
    );
  }) as [number, number, number];
}
/** On the leather at height y, `a` round it: 0 the toe, a quarter turn the
 *  right side. */
function skin(y: number, a: number, lift = 0): At {
  const [back, front, half] = slice(y);
  // The widest place is over the ball of the foot, then nearly the middle.
  const mid = back + (front - back) * 0.46;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const q = 0.82;
  const long = (c > 0 ? front - mid : mid - back) + lift;
  // A waist where the arch is.
  const x = mid + Math.sign(c) * Math.abs(c) ** q * long;
  const arch =
    1 -
    0.13 *
      Math.exp(-(((x + 0.6) / 1.5) ** 2)) *
      Math.min(1, Math.max(0, (4.6 - y) / 1.2));
  return [x, y, Math.sign(s) * Math.abs(s) ** q * (half * arch + lift)];
}
/** Which way the leather faces there. */
function facing(y: number, a: number): Vector3 {
  const v = (p: At) => new Vector3(...p);
  const e = 0.03;
  const up = v(skin(y + e, a)).sub(v(skin(y - e, a)));
  const on = v(skin(y, a + e)).sub(v(skin(y, a - e)));
  return up.cross(on).normalize();
}
/** A piece laid on the boot, between angles that may change with height. */
const patch = (
  [y0, y1]: readonly [number, number],
  from: (y: number) => number,
  to: (y: number) => number,
  lift: number,
  nu: number,
  nv: number,
  thick = 0.1
) =>
  sheet(
    (u, v) => {
      const y = y0 + (y1 - y0) * v;
      const a = to(y) + (from(y) - to(y)) * u;
      return skin(y, a, lift);
    },
    nu,
    nv,
    { thick, angle: 0.9 }
  );
/** Where the front of the boot's opening is, at height y, to one side. */
const slit = (y: number) => 0.34 + 0.24 * ((y - 3.9) / 2.6);

function build(): CarModel {
  const s = new CarSculpt();

  // The leather: all of it, up to the cuff.
  s.coat(
    sheet((u, v) => skin(FOOT + (CUFF - FOOT) * v, -u * Math.PI * 2), 34, 15, {
      thick: 0,
      isLoop: true,
      angle: 1.1,
    }),
    "main"
  );
  // The toe cap and the heel, in the second colour, stitched on.
  s.coat(
    patch(
      [FOOT, 3.88],
      () => -1.05,
      () => 1.05,
      0.07,
      14,
      6
    ),
    "trim"
  );
  s.coat(
    patch(
      [FOOT, 4.35],
      (y) => Math.PI - 0.95 + 0.3 * ((y - FOOT) / 2) ** 2,
      (y) => Math.PI + 0.95 - 0.3 * ((y - FOOT) / 2) ** 2,
      0.07,
      10,
      5
    ),
    "trim"
  );
  // Stripes down each side: two fast ones.
  both((z) => {
    for (const [x0, x1] of [
      [-0.62, -1.75],
      [0.28, -0.85],
    ]) {
      const wide = 0.5;
      const line = (t: number, k: number): At => {
        const y = 2.42 + 1.95 * t;
        const x = x0 + (x1 - x0) * t + (k - 0.5) * wide;
        // Round it until the leather is there.
        const [back, front] = slice(y);
        const mid = back + (front - back) * 0.46;
        const c = (x - mid) / (x > mid ? front - mid : mid - back);
        const a = Math.acos(Math.sign(c) * Math.abs(c) ** (1 / 0.82));
        return skin(y, z * a, 0.05);
      };
      s.coat(
        sheet((u, v) => line(v, z > 0 ? u : 1 - u), 2, 7, {
          thick: 0.09,
          angle: 0.9,
        }),
        "trim"
      );
    }
    // The flaps the laces pull together, with chrome eyelets down them.
    s.coat(
      z > 0
        ? patch(
            [3.9, CUFF],
            (y) => slit(y),
            (y) => slit(y) + 0.62 - 0.05 * y,
            0.06,
            3,
            9
          )
        : patch(
            [3.9, CUFF],
            (y) => -slit(y) - 0.62 + 0.05 * y,
            (y) => -slit(y),
            0.06,
            3,
            9
          ),
      "main"
    );
  });
  // The slit between them, and the tongue standing up out of it.
  s.add(
    patch(
      [3.98, CUFF - 0.02],
      (y) => -slit(y),
      (y) => slit(y),
      0.03,
      6,
      8,
      0.02
    ),
    0x5b2a3a
  );
  s.coat(
    sheet(
      (u, v) => {
        const k = 1 - 2 * u;
        const y = 5.7 + v * 1.75;
        const x = -0.02 + 0.5 * Math.max(0, v) ** 1.6 - 0.24 * k * k;
        const w = 0.72 + 0.22 * v - 0.34 * Math.max(0, v - 0.75) ** 1.2 * 2;
        return [x, y - 0.16 * k * k * v, -k * w];
      },
      8,
      7,
      { thick: 0.24, angle: 0.9 }
    ),
    "trim"
  );
  // A star on it.
  const TONGUE: At = [0.42, 6.95, 0];
  s.within(TONGUE, [0, Math.PI / 2, 0], () =>
    s.within([0, 0, 0], [0.4, 0, 0], () => {
      const p: At[] = Array.from({ length: 10 }, (_, i): At => {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        const r = i % 2 ? 0.14 : 0.34;
        return [Math.cos(a) * r, Math.sin(a) * r, 0];
      });
      s.add(
        cut(
          p.map(([x, y]) => [x, y] as const),
          0.12,
          0
        ),
        0xffd21c
      );
    })
  );

  // Laces: a bar and a cross at every pair of holes, then a bow.
  const HOLES = [4.12, 4.45, 4.85, 5.3, 5.78, 6.25];
  const hole = (y: number, z: number, lift = 0.1) =>
    skin(y, z * (slit(y) + 0.13), lift);
  const LACE = 0xfbf6ea;
  for (const [i, y] of HOLES.entries())
    both((z) => {
      s.stand(
        hoop(0.12, 0.05, 9, 4).rotateX(Math.PI / 2),
        CHROME,
        hole(y, z, 0.09),
        facing(y, z * (slit(y) + 0.13))
      );
      if (i === HOLES.length - 1) return;
      const a = hole(y, z, 0.14);
      const b = hole(HOLES[i + 1], -z, 0.14);
      const m = skin((y + HOLES[i + 1]) / 2, 0, z > 0 ? 0.24 : 0.16);
      s.add(limb([a, m, b], 0.085, 6, 5), LACE);
    });
  s.add(
    limb(
      [
        hole(HOLES[0], 1, 0.12),
        skin(HOLES[0], 0, 0.2),
        hole(HOLES[0], -1, 0.12),
      ],
      0.085,
      6,
      5
    ),
    LACE
  );
  const KNOT = skin(6.32, 0, 0.32);
  s.add(ball(8, 6), LACE, KNOT, [0.17, 0.16, 0.22]);
  both((z) => {
    const p = (x: number, y: number, w: number): At => [
      KNOT[0] + x,
      KNOT[1] + y,
      z * w,
    ];
    s.add(limb([hole(6.25, z, 0.1), p(-0.05, 0, 0.14)], 0.085, 2, 5), LACE);
    // A loop, and an end with a tip on it, both flying.
    s.add(
      limb(
        [
          p(0, 0, 0.08),
          p(0.12, 0.34, 0.75),
          p(0.05, 0.12, 1.35),
          p(0.18, -0.22, 0.95),
          p(0.05, -0.05, 0.1),
        ],
        0.085,
        14,
        5
      ),
      LACE
    );
    s.add(
      limb(
        [
          p(0, 0, 0.08),
          p(0.34, -0.45, 0.4),
          p(0.62, -0.62, 0.72),
          p(1.05, -1.12, 0.86),
        ],
        0.075,
        8,
        5
      ),
      LACE
    );
    s.add(
      limb([p(1.02, -1.08, 0.85), p(1.2, -1.34, 0.9)], 0.095, 1, 6),
      0xffd21c
    );
  });

  // The cuff: padded, with a loop at the back to pull it on by.
  const lip = (y: number, lift: number, n = 20) =>
    Array.from({ length: n }, (_, i) => skin(y, (i / n) * Math.PI * 2, lift));
  s.coat(limb(lip(CUFF, -0.02), 0.2, 28, 7, true), "trim");
  s.coat(limb(lip(CUFF - 0.36, 0), 0.1, 28, 5, true), "trim");
  s.add(
    sheet(
      (u, v) => {
        const a = -u * Math.PI * 2;
        const p = skin(CUFF, a);
        const [back, front] = slice(CUFF);
        const m = (back + front) / 2;
        return [m + (p[0] - m) * v, CUFF - 0.35 + 0.3 * v ** 6, p[2] * v];
      },
      20,
      3,
      { thick: 0, isLoop: true }
    ),
    patchy(0xf3ead8, 0xe2d4ba, 0.4)
  );
  s.coat(
    limb(
      [
        skin(CUFF - 0.75, Math.PI, 0.02),
        skin(CUFF - 0.5, Math.PI, 0.32),
        skin(CUFF, Math.PI, 0.55),
        [-4.35, CUFF + 0.42, 0],
        [-4.05, CUFF + 0.1, 0],
      ],
      0.13,
      10,
      6
    ),
    "main"
  );

  // The sole: cream welt, dark plate, chrome trucks.
  const tread = (grow: number): [number, number][] =>
    Array.from({ length: 30 }, (_, i) => {
      const p = skin(FOOT + 0.1, (i / 30) * Math.PI * 2, grow);
      return [p[0], p[2]];
    });
  const slab = (grow: number, thick: number) =>
    cut(
      tread(grow).map(([x, y]) => [x, y] as const),
      thick,
      0.06
    );
  const FLAT: At = [Math.PI / 2, 0, 0];
  s.add(slab(0.16, 0.3), 0xf6ecd4, [0, FOOT - 0.02, 0], 1, FLAT);
  s.add(slab(0.02, 0.2), 0x33383e, [0, FOOT - 0.26, 0], 1, FLAT);
  // Stitches round the welt.
  for (let i = 0; i < 40; i += 1) {
    const a = ((i + 0.5) / 40) * Math.PI * 2;
    const p = skin(FOOT + 0.1, a, 0.17);
    const q = skin(FOOT + 0.1, a + 0.05, 0.17);
    s.add(
      ball(4, 2),
      0xc89a4a,
      [p[0], FOOT + 0.02, p[2]],
      [0.11, 0.03, 0.05],
      [0, -Math.atan2(q[2] - p[2], q[0] - p[0]), 0]
    );
  }
  for (const w of WHEELS) {
    const lean = w.isFront ? 1 : -1;
    s.within([w.x, 0, 0], [0, 0, 0], () => {
      s.add(
        cut(
          [
            [-0.85, 2.02],
            [0.85, 2.02],
            [0.4, 1.05, 0.15],
            [-0.4, 1.05, 0.15],
          ],
          1.1,
          0.08
        ),
        CHROME
      );
      s.add(
        limb(
          [
            [0, w.r, -2],
            [0, w.r, 2],
          ],
          0.24,
          1,
          10
        ),
        CHROME
      );
      s.add(
        limb(
          [
            [0, w.r, -3.5],
            [0, w.r, 3.5],
          ],
          0.13,
          1,
          8
        ),
        CHROME
      );
      // The rubbers it leans on.
      s.within([-0.85 * lean, 1.45, 0], [0, 0, 0.6 * lean], () => {
        s.coat(drum(0.36, 0.32, 0.26, 12), "trim", [0, 0.2, 0]);
        s.add(drum(0.4, 0.4, 0.08, 12), CHROME, [0, 0.02, 0]);
        s.coat(drum(0.32, 0.36, 0.26, 12), "trim", [0, -0.16, 0]);
        s.add(drum(0.16, 0.16, 0.9, 6), CHROME, [0, -0.02, 0]);
      });
    });
  }
  // The toe stop, big enough to stop a bus.
  s.within([4.62, 1.72, 0], [0, 0, 0.62], () => {
    s.add(drum(0.2, 0.2, 0.8, 8), CHROME, [0, 0.35, 0]);
    s.coat(
      lathe(
        [
          [0, -0.52],
          [0.62, -0.5],
          [0.74, -0.38],
          [0.66, 0.1],
          [0.4, 0.2],
          [0, 0.2],
        ],
        18
      ),
      "trim"
    );
  });

  // A badge on each ankle.
  both((z) => {
    const a = z * 1.72;
    s.stand(
      lathe(
        [
          [0.62, -0.2],
          [0.62, 0.05],
          [0.52, 0.09],
          [0.5, 0.05],
          [0, 0.05],
        ],
        20
      ),
      0xfbf6ea,
      skin(5.15, a),
      facing(5.15, a)
    );
    s.within(skin(5.15, a, 0.05), [z > 0 ? 0 : Math.PI, 0, 0], () =>
      s.add(star(0.44, 0.08), 0xffd21c, [0, 0, 0], 1, [
        0,
        0,
        z > 0 ? 0 : Math.PI,
      ])
    );
  });
  both((z) => {
    bowl(s, [4.62, 2.62, z * 1.38], 0.36);
    s.strut([3.9, 2.35, z * 1.3], [4.35, 2.58, z * 1.36], 0.2, 0.2, CHROME);
    // Pipes, tucked in under the heel.
    s.add(
      limb(
        [
          [0.8, 1.7, z * 0.8],
          [-1.4, 1.6, z * 0.95],
          [-3.9, 1.75, z * 0.85],
          [-4.65, 2, z * 0.85],
        ],
        0.23,
        7,
        7
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.23, -0.1],
          [0.36, 0.26],
          [0.33, 0.34],
          [0, 0.02],
        ],
        12
      ),
      CHROME,
      [-4.64, 2, z * 0.85],
      1,
      [0, 0, BACKWARDS[2] - 0.3]
    );
    // Tail lamps let into the heel.
    s.within(skin(3.05, Math.PI + z * 0.42, 0.1), [0, z * 0.35, 0], () => {
      s.add(drum(0.27, 0.3, 0.16, 12), CHROME, [0, 0, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
      s.add(ball(8, 5), 0xb81c16, [-0.08, 0, 0], [0.12, 0.23, 0.23]);
    });
  });
  steer(s, [-0.62, 7.25, 0], 0.5, 0.42);
  return { body: s.car() };
}

export const skate: CarSpec = {
  id: "skate",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-2.05, 6.05, 0], size: 0.95 },
  roof: [3, 4.1, 0],
  back: [-3.95, 6.65, 0],
  nose: [4.95, 3, 0],
  lamps: [1, -1].map((z) => ({ at: [4.62, 2.62, z * 1.38] as At, r: 0.36 })),
  pipes: [
    [-4.95, 2.1, 0.85],
    [-4.95, 2.1, -0.85],
  ],
};
