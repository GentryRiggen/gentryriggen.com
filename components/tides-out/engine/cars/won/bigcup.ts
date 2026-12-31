import { IcosahedronGeometry, Vector3 } from "three";
import {
  ball,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  sheet,
  strap,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarModel, CarSpec, Mover } from "../kinds";
import {
  CarSculpt,
  chip,
  CHROME,
  DARK,
  helm,
  MAIN,
  rbox,
  star,
  studs,
  TRIM,
} from "../road/kit";
import { cutStone, gilt, sparkle, through } from "../earned/shape";

/** What everybody was playing for, laid on its side, with a jet in its mouth.
 *  Nobody has ever taken it home. It is too quick. */

const DEEP = gilt(0x6e3a04, 0xd98a10, 0xffd86a);
const MARBLE = 0x1c1a22;
const HOT = metal(0x6b6f78, 0.3);

const WHEELS = [
  { x: 3.15, z: 2.5, r: 1.2, w: 0.95, isFront: true },
  { x: -2.5, z: 3.0, r: 1.7, w: 1.35, isFront: false },
];

/** The middle line of it, and how fat it is at x: foot, stem, knop, bowl. */
const Y = 3.35;
const FAT = through([
  [-4.6, 2.5],
  [-4.2, 2.26],
  [-3.2, 2.14],
  [-1.6, 2.02],
  [-0.2, 1.72],
  [0.9, 1.1],
  [1.6, 0.5],
  [2.2, 0.4],
]);

/** Where a football's twelve black patches are. */
const PATCHES = (() => {
  const g = new IcosahedronGeometry(1, 0).getAttribute("position");
  const out: Vector3[] = [];
  for (let i = 0; i < g.count; i += 1) {
    const v = new Vector3().fromBufferAttribute(g, i).normalize();
    if (!out.some((o) => o.dot(v) > 0.99)) out.push(v);
  }
  return out;
})();
/** The match ball, its middle at 0, 0, 0. */
function football(s: CarSculpt, r: number): void {
  const [LEATHER, INK, SEAM] = [0xf6f4ee, 0x17181c, 0xb9b6ae];
  s.add(ball(20, 12), LEATHER, [0, 0, 0], r);
  for (const p of PATCHES) {
    s.stand(
      lathe(
        [
          [0.36, 0.925],
          [0.34, 0.965],
          [0.18, 1.0],
          [0, 1.02],
        ],
        5,
        1.2
      ),
      INK,
      [0, 0, 0],
      p,
      r
    );
    // Seams between one patch and the next.
    for (const q of PATCHES) {
      const d = p.dot(q);
      // Each seam once, from patch to patch.
      if (d < 0.3 || d > 0.99 || PATCHES.indexOf(q) < PATCHES.indexOf(p))
        continue;
      const on = (u: number): At => {
        const v = p.clone().lerp(q, u).normalize().multiplyScalar(r);
        return [v.x, v.y, v.z];
      };
      s.strut(on(0.3), on(0.7), 0.035, 0.05, SEAM);
    }
  }
}

/** A leaf of the wreath, lying on the bowl at x, `a` round it. */
const on = (x: number, a: number, off = 0): At => {
  const r = FAT(x) + off;
  return [x, Y + Math.sin(a) * r, Math.cos(a) * r];
};

const SEAT: At = [-0.55, 4.45, 0];

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  const ROUND: At = [0, 0, -Math.PI / 2];
  // Bowl and stem, turned on one lathe; hollow behind.
  const xs = Array.from({ length: 17 }, (_, i) => -4.6 + (6.8 * i) / 16);
  s.add(
    lathe(
      xs.map((x) => [FAT(x), x] as const),
      32,
      0.9
    ),
    MAIN,
    [0, Y, 0],
    1,
    ROUND
  );
  s.add(
    lathe(
      [
        [2.42, -4.6],
        [2.1, -4.1],
        [1.95, -3.1],
        [1.7, -2.3],
        [0, -2.1],
      ]
        .map(([r, x]): [number, number] => [r, x])
        .reverse(),
      30,
      0.9
    ),
    DEEP,
    [0, Y, 0],
    1,
    ROUND
  );
  // Its lip, and two rings round it.
  s.add(hoop(2.48, 0.17, 32, 6), MAIN, [-4.6, Y, 0], 1, [0, Math.PI / 2, 0]);
  for (const x of [-3.5, 0.35])
    s.add(hoop(FAT(x) + 0.02, 0.09, 32, 4), TRIM, [x, Y, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
  // Flutes up the bottom of the bowl.
  for (let i = 0; i < 12; i += 1) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    s.add(
      limb(
        [on(0.45, a, 0), on(0.9, a, 0.03), on(1.35, a, 0.02), on(1.75, a, 0)],
        (u) => 0.17 - 0.1 * u,
        4,
        4
      ),
      MAIN
    );
  }
  // The jet in its mouth.
  s.add(
    lathe(
      [
        [0.75, 0.1],
        [1.35, 0.35],
        [1.5, 1.3],
        [1.32, 2.0],
        [1.2, 1.95],
        [1.3, 1.25],
        [1.1, 0.5],
      ],
      24,
      0.6
    ),
    HOT,
    [-2.4, Y, 0],
    1,
    [0, 0, Math.PI / 2]
  );
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    s.within([-3.75, Y, 0], [a, 0, 0], () =>
      s.add(chip(1.05, 0.08, 0.5), DARK, [0, 1.46, 0], 1, [0, 0, 0.12])
    );
  }
  for (const [r, x, hex] of [
    [1.2, -3.35, 0xff5a10],
    [0.86, -3.45, 0xffc04a],
    [0.5, -3.55, 0xeafcff],
  ])
    lit.add(drum(r, r, 0.05, 24), hex, [x, Y, 0], 1, [0, 0, Math.PI / 2]);

  // Knop, and the foot: a step of gold, then black marble with a plate on.
  const turned = (line: [number, number][], paint: number | Tint, x: number) =>
    s.add(lathe(line, 24, 0.5), paint, [x, Y, 0], 1, ROUND);
  turned(
    [
      [0.4, -0.35],
      [0.78, -0.1],
      [0.78, 0.1],
      [0.4, 0.35],
    ],
    TRIM,
    2.35
  );
  turned(
    [
      [0.4, -0.5],
      [0.55, -0.2],
      [1.05, 0.1],
      [1.45, 0.2],
      [1.5, 0.4],
      [0, 0.4],
    ],
    MAIN,
    3.2
  );
  turned(
    [
      [0, -0.02],
      [1.62, -0.02],
      [1.72, 0.1],
      [1.72, 0.92],
      [1.62, 1.04],
      [0, 1.04],
    ],
    MARBLE,
    3.6
  );
  s.add(hoop(1.72, 0.08, 24, 4), MAIN, [3.72, Y, 0], 1, [0, Math.PI / 2, 0]);
  s.add(hoop(1.72, 0.08, 24, 4), MAIN, [4.54, Y, 0], 1, [0, Math.PI / 2, 0]);
  for (let i = 0; i < 9; i += 1) {
    // Shields of the ones who won it, round the marble.
    const a = -0.35 + (i / 8) * (Math.PI + 0.7);
    s.within([4.13, Y, 0], [Math.PI / 2 - a, 0, 0], () =>
      s.add(chip(0.46, 0.12, 0.5), CHROME, [0, 1.73, 0])
    );
  }
  // The match ball, held on the front of it in a gold claw.
  s.within([5.45, Y - 0.1, 0], [0.4, 0.3, 0.55], () => football(s, 1.12));
  for (let i = 0; i < 4; i += 1) {
    const a = ((i + 0.5) / 4) * Math.PI * 2;
    const at = (x: number, r: number): At => [
      x,
      Y - 0.1 + Math.sin(a) * r,
      Math.cos(a) * r,
    ];
    s.add(
      limb(
        [at(4.6, 0.7), at(4.95, 1.18), at(5.5, 1.24), at(5.95, 1.02)],
        [0.16, 0.08],
        8,
        6
      ),
      MAIN
    );
  }

  s.both((z) => {
    // The handles: up and out like wings, with a curl at each end.
    s.within([0, Y, 0], [z * -0.42, 0, 0], () => {
      s.add(
        limb(
          [
            [0.55, 0, z * 1.25],
            [0.75, 0, z * 2.3],
            [-0.3, 0, z * 3.55],
            [-2.0, 0, z * 4.35],
            [-3.5, 0, z * 4.1],
            [-4.15, 0, z * 3.1],
            [-3.85, 0, z * 2.15],
          ],
          (u) => 0.2 + 0.13 * Math.sin(Math.PI * u),
          22,
          8
        ),
        MAIN
      );
      for (const [x, w, k] of [
        [0.95, 2.55, 1],
        [-4.3, 3.35, -1],
      ])
        s.add(
          limb(
            Array.from({ length: 10 }, (_, i): At => {
              const u = i / 9;
              const a = u * 5.2;
              const r = 0.46 * (1 - 0.72 * u);
              return [
                x + k * (0.32 - Math.cos(a) * r),
                0,
                z * (w - Math.sin(a) * r),
              ];
            }),
            [0.17, 0.09],
            10,
            5
          ),
          MAIN
        );
      s.add(ball(12, 8), TRIM, [-1.95, 0, z * 4.36], [0.5, 0.36, 0.36]);
    });
    // A wreath round the bowl: leaves in pairs up to a stone.
    for (let i = 0; i < 7; i += 1) {
      const a = Math.PI / 2 - z * (0.62 + i * 0.27);
      for (const k of [1, -1]) {
        const [p, q] = [
          on(-2.55, a, 0.06),
          on(-2.55 + k * 0.62, a + z * 0.2, 0.1),
        ];
        s.add(
          limb(
            [
              p,
              [
                (p[0] + q[0]) / 2,
                p[1] + (q[1] - p[1]) * 0.35,
                p[2] + (q[2] - p[2]) * 0.35,
              ],
              q,
            ],
            (u) =>
              0.03 + 0.16 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)),
            4,
            4
          ),
          TRIM
        );
      }
    }
    // What holds the wheels on.
    s.bar([3.15, 1.2, 0], [3.15, 1.2, z * 2.1], 0.17, CHROME, 8);
    s.bar([2.4, Y - 0.55, z * 0.3], [3.15, 1.3, z * 1.6], 0.12, DARK, 7);
    s.bar([3.75, Y - 1.4, z * 0.8], [3.15, 1.3, z * 1.75], 0.12, DARK, 7);
    s.bar([-2.5, 1.7, 0], [-2.5, 1.7, z * 2.4], 0.22, CHROME, 8);
    s.bar([-1.2, Y - 1.5, z * 0.9], [-2.5, 1.7, z * 2.1], 0.14, DARK, 7);
    s.bar([-3.6, Y - 1.6, z * 1.1], [-2.5, 1.7, z * 2.1], 0.14, DARK, 7);
    // Lamps under the foot.
    s.add(
      lathe(
        [
          [0, -0.42],
          [0.32, -0.3],
          [0.42, 0.02],
          [0.34, 0.04],
        ],
        14,
        0.7
      ),
      CHROME,
      [4.75, 1.75, z * 1.05],
      1,
      [0, 0, -Math.PI / 2]
    );
  });
  s.add(rbox(0.3, 0.24, 2.5, 0.1), TRIM, [4.42, 1.72, 0]);
  s.bar([4.1, Y - 1.6, 0], [4.42, 1.72, 0], 0.13, DARK, 6);
  s.add(rbox(6.2, 0.34, 1.5, 0.15), DARK, [0.1, 1.42, 0]);
  s.bar([-2.5, 1.55, 0], [3.2, 1.3, 0], 0.22, CHROME, 8);

  // The hole cut in the top of it to sit in.
  const rim = Array.from({ length: 24 }, (_, i): At => {
    const a = (i / 24) * Math.PI * 2;
    const x = -0.65 + Math.cos(a) * 1.35;
    const w = Math.sin(a) * 1.1;
    const r = FAT(x);
    return [x, Y + Math.sqrt(Math.max(0, r * r - w * w)) + 0.05, w];
  });
  s.add(limb(rim, 0.17, 30, 6, true), DARK);
  s.add(
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const x = -0.65 + Math.cos(a) * 1.35 * v;
        const w = Math.sin(a) * 1.1 * v;
        const r = FAT(x);
        return [x, Y + Math.sqrt(Math.max(0, r * r - w * w)) + 0.04, w];
      },
      24,
      3,
      { thick: 0, isLoop: true }
    ),
    0x7c1626
  );
  s.within([-1.75, 5.55, 0], [0, 0, 0.22], () => {
    s.add(rbox(0.36, 1.05, 1.5, 0.16), 0x9c1d30);
    s.add(rbox(0.3, 0.3, 1.0, 0.12), 0x9c1d30, [0.02, 0.62, 0]);
  });
  helm(s, SEAT, 0.92, DARK, 0.9);
  // A star in front, and a stone in the wreath.
  s.add(star(0.62, 0.2), TRIM, [1.0, Y + 1.32, 0], 1, [0, Math.PI / 2, 0]);
  lit.add(cutStone(8), sparkle(0xff2d55), on(-2.55, Math.PI / 2, 0.02), 0.42);
  studs(s, [-4.3, Y + 2.34, -0.7], [-4.3, Y + 2.34, 0.7], 5, 0.09, TRIM);
  return { body: s.car(), glow: lit.bare() };
}

/** Red and white ribbons tied to the handles, streaming out behind. */
const ribbons: Mover[] = ([1, -1] as const).map((z) => ({
  name: `ribbon${z}`,
  at: [-3.3, 5.05, z * 3.75],
  build: () => {
    const s = new CarSculpt();
    for (const [hex, y, k] of [
      [0xc4182e, 0.1, 1],
      [0xf6f4ee, -0.12, -1],
    ])
      s.add(
        strap(
          [
            [0, y, 0],
            [-1.1, y + k * 0.28, k * 0.1],
            [-2.2, y - k * 0.2, k * -0.12],
            [-3.3, y + k * 0.24, k * 0.1],
          ],
          (u) => 0.26 - 0.06 * u,
          12,
          0.04
        ),
        hex
      );
    s.add(ball(10, 7), 0xc4182e, [0.02, 0, 0], [0.3, 0.32, 0.36]);
    return { body: s.car() };
  },
  move: (o, { t, going }) =>
    o.rotation.set(
      0.25 * Math.sin(t * 7 + z),
      0.16 * Math.sin(t * 9 + z * 2),
      0.75 * (1 - going) + 0.12 * Math.sin(t * 11 + z)
    ),
}));

export const bigcup: CarSpec = {
  id: "bigcup",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: SEAT, size: 0.92 },
  roof: [0.9, 4.8, 0],
  back: [-3.6, 5.5, 0],
  nose: [5.9, 3.0, 0],
  lamps: [1, -1].map((z) => ({ at: [4.78, 1.75, z * 1.05] as At, r: 0.33 })),
  pipes: [[-4.4, 3.35, 0]],
  movers: ribbons,
};
