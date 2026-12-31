import { Vector3 } from "three";
import {
  ball,
  drum,
  hoop,
  lathe,
  limb,
  patchy,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  CarSculpt,
  chip,
  CHROME,
  coil,
  DARK,
  guard,
  helm,
  loft,
  MAIN,
  STEEL,
  TRIM,
} from "../road/kit";
import { mesh, plate } from "../wild/shape";
import { cutStone, GILT, hewn, lump, sparkle, type Paint } from "./shape";

/** Dug up in one piece, and somebody put wheels on it. */

const TIMBER = patchy(0x7a4a24, 0x9c6636, 0.7, 0.3);
const IRON = 0x3b4148;
const CHEESE = 0xfff08a;
const HOLE = 0xd8a83a;
export const GEMS = [0xf0244e, 0x18c46c, 0x2a7dff, 0xb04cff, 0xff8a1a];

const WHEELS = [
  { x: 3.45, z: 3.3, r: 2.1, w: 1.65, isFront: true },
  { x: -3.45, z: 3.3, r: 2.1, w: 1.65, isFront: false },
];

/** A stone in four gold claws, its face along +y. */
export function setStone(
  s: CarSculpt,
  lit: CarSculpt,
  gold: Paint,
  hex: number,
  r: number,
  n = 8
): void {
  s.add(
    lathe(
      [
        [0, -1.15],
        [0.6, -1.0],
        [1.12, -0.3],
        [1.24, 0.06],
        [1.08, 0.12],
        [1.0, -0.2],
      ],
      n,
      0.01
    ),
    gold,
    [0, 0, 0],
    r
  );
  for (let i = 0; i < 4; i += 1) {
    const a = ((i + 0.5) / 4) * Math.PI * 2;
    s.add(
      ball(5, 4),
      gold,
      [Math.cos(a) * r * 1.02, r * 0.16, Math.sin(a) * r * 1.02],
      r * 0.19
    );
  }
  lit.add(cutStone(n), sparkle(hex), [0, 0.02, 0], r);
}

/** A miner's pick, its handle along +y from 0, 0, 0, its head across x. */
export function pick(s: CarSculpt, head: Paint, long: number, k = 1): void {
  s.add(
    limb(
      [
        [0, 0, 0],
        [0, long * 0.5, 0],
        [0, long, 0],
      ],
      (u) => k * (0.12 + 0.03 * Math.abs(2 * u - 1)),
      4,
      6
    ),
    TIMBER
  );
  s.add(ball(6, 4), TIMBER, [0, 0, 0], 0.19 * k);
  const y = long - 0.22 * k;
  s.add(
    limb(
      [
        [-1.35 * k, y - 0.42 * k, 0],
        [-0.62 * k, y - 0.02 * k, 0],
        [0, y + 0.1 * k, 0],
        [0.62 * k, y - 0.02 * k, 0],
        [1.35 * k, y - 0.42 * k, 0],
      ],
      (u) => k * (0.02 + 0.2 * (1 - Math.abs(2 * u - 1) ** 1.6)),
      10,
      4,
      false,
      0.01
    ),
    head
  );
  s.add(chip(0.44 * k, 0.5 * k, 0.4 * k), head, [0, y, 0]);
}

/** An ore cart's body, open at the top: its floor at y = 0, `high` tall, and
 *  how far out it is at the floor and at the brim. */
export function tubOf(
  s: CarSculpt,
  iron: Paint,
  gold: Paint,
  { x0 = 1.55, x1 = 2.0, z0 = 1.35, z1 = 2.05, high = 2.1 } = {}
): void {
  const t = 0.14;
  const at = (k: number, sx: number, sz: number, inner: number): At => [
    sx * (x0 + (x1 - x0) * k - inner),
    high * k,
    sz * (z0 + (z1 - z0) * k - inner),
  ];
  const p: number[] = [];
  const corners = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ];
  for (const inner of [0, t])
    for (const k of [0, 1])
      for (const [a, b] of corners) p.push(...at(k, a, b, inner));
  const ix: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    ix.push(i, j, i + 4, j, j + 4, i + 4);
    ix.push(i + 8, i + 12, j + 8, j + 8, i + 12, j + 12);
    ix.push(i + 4, j + 4, i + 12, j + 4, j + 12, i + 12);
  }
  ix.push(0, 2, 1, 0, 3, 2, 8, 9, 10, 8, 10, 11);
  s.add(mesh(p, ix, 0.3), iron);
  // Straps up the corners and the sides, a fat gold brim, rivets.
  const strap = (a: At, b: At, r: number) => s.bar(a, b, r, gold, 4);
  corners.forEach(([a, b], i) => {
    strap(at(0, a, b, 0), at(1, a, b, 0), 0.15);
    const [c, d] = corners[(i + 1) % 4];
    s.bar(at(1, a, b, 0.02), at(1, c, d, 0.02), 0.19, gold, 6);
    s.bar(at(0.04, a, b, 0), at(0.04, c, d, 0), 0.13, gold, 5);
    for (const f of i % 2 ? [0.34, 0.66] : [0.5]) {
      const on = (k: number): At => {
        const [m, n] = [at(k, a, b, -0.02), at(k, c, d, -0.02)];
        return [0, 1, 2].map((q) => m[q] + (n[q] - m[q]) * f) as At;
      };
      strap(on(0.05), on(0.98), 0.12);
      for (const k of [0.3, 0.68]) {
        const q = on(k);
        s.add(
          ball(5, 3),
          gold,
          [q[0] * (i % 2 ? 1 : 1.05), q[1], q[2] * (i % 2 ? 1.05 : 1)],
          0.15
        );
      }
    }
  });
}

/** A heap of it, on an oval `a` by `b`, `high` in the middle. */
export function heapOf(
  s: CarSculpt,
  lit: CarSculpt,
  gold: Paint,
  { a = 1.7, b = 1.75, high = 1.0, n = 17, r = 0.66, seed = 3, detail = 1 } = {}
): void {
  for (let i = 0; i < n; i += 1) {
    const f = Math.sqrt((i + 0.4) / n);
    const t = i * 2.39996;
    const [x, z] = [Math.cos(t) * f, Math.sin(t) * f];
    const k = r * (0.78 + 0.45 * ((i * 0.618) % 1));
    s.add(
      lump(seed + i, i % 3 ? detail : 1),
      gold,
      [x * a * 0.86, high * (1 - f * f * 0.95) - 0.1, z * b * 0.86],
      [k * 1.1, k * 0.86, k],
      [i, i * 2.1, 0]
    );
  }
  [
    [0.35, 0.55, 0.62],
    [-0.5, 0.35, -0.6],
    [0.62, 0.42, -0.35],
    [-0.62, 0.5, 0.42],
    [-0.05, 0.98, -0.1],
  ].forEach(([x, y, z], i) =>
    lit.stand(
      cutStone(6),
      sparkle(GEMS[i]),
      [x * a, y * high + 0.38, z * b],
      new Vector3(x, 1.1, z).normalize(),
      0.36
    )
  );
}

/** Some of it's cheese. */
function cheese(s: CarSculpt): void {
  s.add(
    plate(
      [
        [-0.75, -0.42],
        [0.85, -0.42],
        [-0.75, 0.5],
      ],
      0.72,
      0.06,
      [],
      1
    ),
    CHEESE
  );
  for (const [x, y, r] of [
    [-0.45, 0.02, 0.15],
    [-0.12, -0.2, 0.12],
    [0.3, -0.24, 0.09],
  ])
    s.both((z) =>
      s.add(drum(r, r, 0.03, 8), HOLE, [x, y, z * 0.365], 1, [
        Math.PI / 2,
        0,
        0,
      ])
    );
  for (const x of [-0.35, 0.25])
    s.add(
      drum(0.13, 0.13, 0.03, 8),
      HOLE,
      [x, 0.05 - (x - 0.05) * 0.57 + 0.0, 0.1],
      1,
      [0, 0, -0.52]
    );
}

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  const lamps = new CarSculpt();
  const gold = (g: Parameters<typeof hewn>[0], rough = 0.3, seed = 1) =>
    s.add(hewn(g, rough, seed), MAIN);

  // The nugget itself: a bonnet nobody has planed flat.
  gold(
    loft(
      [
        { x: 5.75, y0: 3.7, y1: 4.85, w: 1.35, q: 0.5 },
        { x: 5.35, y0: 3.35, y1: 5.3, w: 1.85, q: 0.42 },
        { x: 4.4, y0: 3.25, y1: 5.62, w: 2.12, q: 0.4 },
        { x: 3.4, y0: 3.25, y1: 5.8, w: 2.2, q: 0.4 },
        { x: 2.4, y0: 3.25, y1: 5.92, w: 2.26, q: 0.4 },
        { x: 1.4, y0: 3.25, y1: 5.85, w: 2.28, q: 0.4 },
      ],
      15
    ),
    0.62
  );
  // The tub he sits in, its doors and what is behind him.
  gold(
    loft(
      [
        { x: 1.5, y0: 3.2, y1: 3.9, w: 2.2, q: 0.3 },
        { x: 0, y0: 3.15, y1: 3.9, w: 2.24, q: 0.3 },
        { x: -1.7, y0: 3.2, y1: 3.9, w: 2.15, q: 0.3 },
      ],
      10
    ),
    0.25
  );
  s.both((z) => {
    gold(
      loft(
        [
          { x: 1.6, y0: 3.4, y1: 5.8, w: 0.2, q: 0.5 },
          { x: 0.8, y0: 3.3, y1: 5.45, w: 0.24, q: 0.5 },
          { x: -0.6, y0: 3.3, y1: 5.35, w: 0.24, q: 0.5 },
          { x: -1.75, y0: 3.4, y1: 5.75, w: 0.2, q: 0.5 },
        ],
        8
      ).translate(0, 0, z * 2.08),
      0.24
    );
    // Posts, as thick as your arm.
    for (const [a, b, r] of [
      [[1.55, 5.6, z * 1.9], [0.85, 7.75, z * 1.6], 0.2],
      [[-1.7, 5.5, z * 1.9], [-1.45, 7.75, z * 1.6], 0.22],
      [[0.95, 7.75, z * 1.6], [-1.5, 7.75, z * 1.6], 0.17],
    ] as [At, At, number][])
      gold(limb([a, b], r, 3, 5), 0.16);
  });
  gold(
    limb(
      [
        [-1.7, 5.4, -2],
        [-1.7, 5.4, 2],
      ],
      0.3,
      4,
      6
    ),
    0.2
  );
  gold(
    limb(
      [
        [-1.46, 7.78, -1.7],
        [-1.46, 7.78, 1.7],
      ],
      0.22,
      4,
      5
    ),
    0.16
  );
  // A roof as far as his eyebrows, and the best of the stones along it.
  gold(
    loft(
      [
        { x: 1.25, y0: 7.68, y1: 7.95, w: 1.75, q: 0.4 },
        { x: 0.6, y0: 7.72, y1: 8.06, w: 1.85, q: 0.4 },
        { x: -0.2, y0: 7.7, y1: 7.98, w: 1.75, q: 0.4 },
      ],
      12
    ),
    0.2
  );
  GEMS.forEach((hex, i) =>
    [s, lit].forEach((x) =>
      x === s
        ? s.within(
            [1.0, 8.2, (i - 2) * 0.76],
            [0, 0, -Math.PI / 2 + 0.12],
            () =>
              lit.within(
                [1.0, 8.2, (i - 2) * 0.76],
                [0, 0, -Math.PI / 2 + 0.12],
                () => setStone(s, lit, MAIN, hex, 0.31, 6)
              )
          )
        : x
    )
  );

  // A dark mouth, two picks across it, and diamonds for lamps.
  s.add(chip(0.5, 1.35, 2.5), 0x15100c, [5.5, 4.35, 0]);
  for (let i = 0; i < 6; i += 1)
    s.add(chip(0.12, 1.25, 0.1), IRON, [5.76, 4.35, -1 + i * 0.4]);
  for (const z of [1, -1])
    s.within([6.02 + z * 0.1, 3.35, z * 1.12], [0, Math.PI / 2, 0], () =>
      s.within([0, 0, 0], [0, 0, z * -0.86], () => pick(s, MAIN, 3.05, 0.72))
    );
  s.both((z) => {
    s.within([5.62, 4.95, z * 1.72], [0, z * -0.12, -Math.PI / 2], () =>
      lamps.within([5.62, 4.95, z * 1.72], [0, z * -0.12, -Math.PI / 2], () =>
        setStone(s, lamps, MAIN, 0xbfeaff, 0.56, 8)
      )
    );
  });

  // The cart behind, and all he could carry.
  s.within([-3.85, 3.5, 0], [0, 0, 0], () =>
    lit.within([-3.85, 3.5, 0], [0, 0, 0], () => {
      tubOf(s, TRIM, MAIN);
      s.within([0, 1.75, 0], [0, 0, 0], () =>
        lit.within([0, 1.75, 0], [0, 0, 0], () => heapOf(s, lit, GILT))
      );
    })
  );
  s.within([-4.75, 6.15, 0.75], [0.12, 0.35, 0.3], () => cheese(s), 1.25);
  s.within([-4.6, 5.5, -1.2], [-0.35, 0.5, 0.3], () =>
    pick(s, STEEL, 3.0, 0.9)
  );

  s.both((z) => {
    // Mudguards, beaten out of the same stuff.
    for (const w of WHEELS)
      gold(
        guard(2.42, 1.6, 22, 158, 0.2, 0.1, 8).translate(
          w.x,
          w.r + 0.15,
          z * 3.2
        ),
        0.2
      );
    for (const w of WHEELS)
      s.bar(
        [w.x, w.r + 2.35, z * 2.6],
        [w.x * 0.98, 4.4, z * 1.9],
        0.14,
        IRON,
        6
      );
    // Two chimneys.
    s.add(
      limb(
        [
          [-1.95, 3.3, z * 2.42],
          [-1.95, 5.4, z * 2.42],
          [-1.95, 7.5, z * 2.42],
        ],
        0.21,
        3,
        9
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.22, -0.3],
          [0.42, 0.2],
          [0.46, 0.5],
          [0.36, 0.5],
          [0.26, 0.1],
          [0, 0.05],
        ],
        9,
        0.4
      ),
      MAIN,
      [-1.95, 7.6, z * 2.42]
    );
    for (const y of [4.6, 6.4])
      s.add(hoop(0.25, 0.07, 9, 4), MAIN, [-1.95, y, z * 2.42], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    lit.add(drum(0.3, 0.3, 0.05, 9), 0xff7a1a, [-1.95, 7.82, z * 2.42]);
    // The step is a bit of the railway.
    for (const y of [0, 0.5])
      s.add(chip(2.5, 0.16, 0.2), STEEL, [0, 2.62, z * (2.35 + y)]);
    for (const x of [-0.85, 0, 0.85])
      s.add(chip(0.36, 0.16, 1.0), TIMBER, [x, 2.48, z * 2.58]);
    for (const x of [-0.6, 0.6])
      s.bar([x, 2.6, z * 2.3], [x, 3.4, z * 1.9], 0.1, IRON, 5);
    // Springs, axles, props.
    for (const w of WHEELS) {
      s.add(coil(0.34, 1.35, 0.09, 4), TRIM, [w.x, 2.25, z * 1.55]);
      s.bar([w.x, 2.2, z * 1.55], [w.x, 3.7, z * 1.55], 0.13, CHROME, 7);
      s.bar([w.x, w.r, 0], [w.x, w.r, z * 2.55], 0.27, IRON, 8);
      s.add(drum(0.62, 0.62, 0.24, 10), MAIN, [w.x, w.r, z * 2.42], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.bar([w.x, w.r, z * 1.5], [0, 3.1, z * 1.2], 0.12, MAIN, 6);
    }
    s.add(chip(9.6, 0.42, 0.36), TIMBER, [-0.2, 3.12, z * 1.15]);
    s.add(
      limb(
        [
          [-1.5, 2.75, z * 0.7],
          [-3.8, 2.7, z * 0.8],
          [-6.1, 2.95, z * 0.95],
        ],
        [0.2, 0.26],
        4,
        8
      ),
      CHROME
    );
    lit.add(ball(7, 5), 0xff7a1a, [-6.1, 2.95, z * 0.95], 0.2);
    // A lantern at each back corner, to be found in the dark by.
    s.within([-6.05, 5.0, z * 1.55], [0, 0, 0], () => {
      s.add(chip(0.42, 0.1, 0.42), MAIN, [0, -0.36, 0]);
      s.add(drum(0.26, 0.06, 0.24, 6), MAIN, [0, 0.42, 0]);
      s.add(hoop(0.16, 0.04, 8, 4), IRON, [0, 0.62, 0]);
    });
    lit.add(drum(0.2, 0.17, 0.62, 8), 0xffa030, [-6.05, 5.0, z * 1.55]);
    s.bar([-6.05, 5.65, z * 1.55], [-5.6, 5.65, z * 1.55], 0.07, IRON, 5);
  });
  for (const w of WHEELS) {
    s.add(lump(41, 1, 0.2), MAIN, [w.x, w.r, 0], [0.8, 0.78, 0.7]);
  }
  // A pit prop for a bumper.
  s.add(drum(0.36, 0.36, 4.7, 9), TIMBER, [6.0, 3.05, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  for (const z of [-2.1, -0.9, 0.9, 2.1])
    s.add(drum(0.41, 0.41, 0.24, 9), IRON, [6.0, 3.05, z], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  s.both((z) =>
    s.bar([6.0, 3.05, z * 1.15], [4.6, 3.12, z * 1.15], 0.2, IRON, 6)
  );

  // Where he sits.
  s.add(chip(1.5, 0.4, 1.9), 0x7a2430, [-0.7, 4.08, 0]);
  s.add(chip(0.36, 1.5, 1.9), 0x7a2430, [-1.4, 4.9, 0], 1, [0, 0, 0.12]);
  s.add(chip(0.5, 0.7, 3.7), DARK, [1.35, 5.3, 0]);
  helm(s, SEAT, 0.95, 0x1c1c20, 1);
  return { body: s.car(), glow: lit.bare(), lamps: lamps.bare() };
}
const SEAT: At = [-0.65, 4.25, 0];

export const nugget: CarSpec = {
  id: "nugget",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: SEAT, size: 0.95 },
  roof: [0.35, 8.02, 0],
  back: [-5.0, 6.0, 0],
  nose: [6.3, 3.6, 0],
  lamps: [],
  pipes: [
    [-6.3, 2.97, 0.95],
    [-6.3, 2.97, -0.95],
  ],
};
