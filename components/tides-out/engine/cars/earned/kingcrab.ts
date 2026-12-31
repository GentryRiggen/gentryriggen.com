import { Vector3 } from "three";
import {
  ball,
  bend,
  crease,
  drum,
  lathe,
  limb,
  noise,
  sheet,
  smooth,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  bezel,
  CarSculpt,
  chip,
  CHROME,
  DARK,
  helm,
  MAIN,
  STEEL,
  TRIM,
} from "../road/kit";
import { crown, fang, pair, type Paint, type Wear } from "./shape";

/** His Majesty goes sideways everywhere else. The throne is where he wears
 *  it: you drive him from inside his own crown. */

const CREAM = 0xffe6c4;
const TIP = 0x3a1712;
const VELVET = 0x9c1638;

const WHEELS = [
  { x: 2.55, z: 3.0, r: 1.45, w: 1.0, isFront: true },
  { x: -2.65, z: 3.05, r: 1.55, w: 1.1, isFront: false },
];

// ------------------------------------------------------------------- shell

/** Round his edge: 0 is ahead, a quarter turn his right side. */
const edge = (a: number): [x: number, z: number] => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const q = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;
  return [
    q(c, 0.86) * (c > 0 ? 2.85 : 3.25) - 0.1,
    q(s, 0.86) * (2.72 + 0.32 * smooth(-0.6, 0.7, c)),
  ];
};
/** His back: `a` round it, `v` from the edge up to the middle. */
export function back(a: number, v: number, off = 0): At {
  const t = Math.max(0, Math.min(1, v)) * (Math.PI / 2);
  const [x, z] = edge(a);
  const r = Math.cos(t) ** 0.8;
  // Lumps where his insides are, and a furrow between them.
  const swell =
    0.12 * Math.sin(t * 2) * Math.cos(a * 3) +
    0.1 * Math.sin(t * 2) * (noise(x * r * 1.1, 3, z * r * 1.1) - 0.5);
  return [
    x * r * (1 + off * 0.25),
    3.2 + (1.62 + off + swell) * Math.sin(t) ** 0.9,
    z * r * (1 + off * 0.25),
  ];
}

export function carapace(
  s: CarSculpt,
  { main, trim }: Wear,
  { nu = 32, nv = 7 } = {}
): void {
  s.add(
    sheet((u, v) => back(-u * Math.PI * 2, v), nu, nv, {
      thick: 0,
      isLoop: true,
      angle: 1.2,
    }),
    main
  );
  // Underneath he is pale.
  s.add(
    sheet(
      (u, v) => {
        const [x, z] = edge(u * Math.PI * 2);
        const k = 1 - 0.5 * v * v;
        return [x * k * 0.99, 3.22 - 0.95 * Math.sin((v * Math.PI) / 2), z * k];
      },
      24,
      4,
      { thick: 0, isLoop: true, angle: 1.2 }
    ),
    CREAM
  );
  s.add(chip(3.2, 0.2, 2.9), CREAM, [-0.2, 2.3, 0]);
  // A band of armour all round him, spines through it, studs between.
  s.add(
    limb(
      Array.from({ length: 28 }, (_, i): At => {
        const [x, z] = edge((i / 28) * Math.PI * 2);
        return [x * 1.02, 3.22, z * 1.02];
      }),
      0.17,
      30,
      5,
      true
    ),
    trim
  );
  for (let i = 0; i < 18; i += 1) {
    const a = ((i + 0.5) / 18) * Math.PI * 2;
    const [x, z] = edge(a);
    if (x > 2.2) continue;
    const out = new Vector3(x / 9, 0.12, z / 6).normalize();
    s.stand(fang(0.26, 0.8, 0, 6), main, [x * 0.99, 3.34, z * 0.99], out);
  }
  // Two ridges of plate over his back, riveted down.
  for (const [x, w] of [
    [1.55, 0.98],
    [-1.95, 1],
  ]) {
    const on = (k: number, off: number): At => {
      // Straight across him at x: feel for how high he is there.
      const z = k * 2.45 * w;
      let v = 0;
      let a = Math.atan2(z, x);
      for (let i = 0; i < 26; i += 1) {
        const [ex, ez] = edge(a);
        const far = Math.hypot(x, z) / Math.hypot(ex, ez);
        v = (Math.acos(Math.min(1, far ** (1 / 0.8))) * 2) / Math.PI;
        const p = back(a, v);
        a += (Math.atan2(z, x) - Math.atan2(p[2], p[0])) * 0.8;
      }
      return [x, back(a, v)[1] + off, z];
    };
    s.add(
      sheet(
        (u, v) => {
          const p = on(1 - 2 * Math.min(1, Math.max(0, v)), 0.1);
          return [
            p[0] + (u - 0.5) * 0.62,
            p[1] - 0.12 * (u - 0.5) * Math.sign(x),
            p[2],
          ];
        },
        1,
        12,
        { thick: 0.12, angle: 0.6 }
      ),
      trim
    );
    for (let i = 0; i < 6; i += 1) {
      const p = on(-0.9 + i * 0.36, 0.13);
      s.add(ball(5, 3), main, p, 0.1);
    }
  }
}

// ------------------------------------------------------------------- claws

/** A claw from its wrist at 0, 0, 0 up along +y, about 3.4 high, flat across
 *  z, its thumb at +x and `gape` open. */
export function claw(
  s: CarSculpt,
  { main, trim }: Wear,
  gape = 0.3,
  n = 10
): void {
  s.add(
    lathe(
      [
        [0.3, -0.12],
        [0.52, -0.02],
        [0.52, 0.16],
        [0.36, 0.28],
      ],
      n,
      0.7
    ),
    trim
  );
  // The palm: fat, and fatter outside.
  s.add(
    crease(
      bend(ball(n + 2, n - 2), (v) => {
        const up = 0.5 + 0.5 * v.y;
        const w = 0.72 + 0.42 * up - 0.2 * up * up;
        v.set(
          v.x * w * 1.12 - 0.16 * up,
          0.98 + v.y * 0.98,
          v.z * (0.44 + 0.2 * up)
        );
      }),
      1.4
    ),
    main
  );
  const finger = (path: At[], r: number) => {
    const k = 0.78;
    s.add(
      limb(path, (u) => r * (1 - 0.86 * u ** 1.7), 9, n - 4),
      main,
      [0, 0, 0],
      [1, 1, k]
    );
    const [p, q] = path.slice(-2);
    const d = new Vector3(q[0] - p[0], q[1] - p[1], 0).normalize();
    s.stand(
      fang(r * 0.36, 0.5, 0, 6),
      TIP,
      [q[0] - d.x * 0.26, q[1] - d.y * 0.26, 0],
      d,
      [1, 1, k]
    );
  };
  finger(
    [
      [-0.36, 1.3, 0],
      [-0.72, 2.15, 0],
      [-0.56, 2.95, 0],
      [0.02, 3.5, 0],
    ],
    0.62
  );
  // Teeth down the inside of it.
  for (const [x, y, r] of [
    [-0.18, 2.12, 0.17],
    [-0.16, 2.46, 0.15],
    [-0.08, 2.78, 0.12],
  ])
    s.add(ball(5, 4), CREAM, [x, y, 0], r);
  s.within([0.62, 1.42, 0], [0, 0, -gape], () => {
    s.add(drum(0.34, 0.34, 0.98, n), trim, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
    finger(
      [
        [-0.02, -0.1, 0],
        [0.42, 0.68, 0],
        [0.34, 1.36, 0],
        [-0.12, 1.9, 0],
      ],
      0.46
    );
    for (const [x, y, r] of [
      [-0.02, 0.76, 0.14],
      [0.02, 1.08, 0.12],
    ])
      s.add(ball(5, 4), CREAM, [x, y, 0], r);
  });
  // Bumps on his knuckles.
  for (const [x, y, z, r] of [
    [-0.72, 1.55, 0.3, 0.13],
    [-0.36, 1.72, 0.56, 0.14],
    [0.1, 1.6, 0.6, 0.12],
  ])
    for (const k of [1, -1]) s.add(ball(5, 3), trim, [x, y, z * k], r);
}

/** A leg by its joints, thinner each time, its last one a point. */
export function leg(
  s: CarSculpt,
  { main, trim }: Wear,
  joints: readonly At[],
  r: number,
  n = 7
): void {
  for (let i = 0; i + 1 < joints.length; i += 1) {
    const [a, b] = [joints[i], joints[i + 1]];
    const isTip = i === joints.length - 2;
    const k = r * (1 - i * 0.17);
    const mid = a.map((v, q) => (v + b[q]) / 2) as At;
    mid[1] += 0.12;
    s.add(
      limb(
        [a, mid, b],
        isTip
          ? (u) => k * (1 - 0.88 * u ** 1.4)
          : (u) => k * (0.86 + 0.3 * Math.sin(Math.PI * u) + 0.12 * u),
        4,
        n
      ),
      main
    );
    if (i) s.add(ball(n, n - 3), trim, a, k * 1.18);
  }
}

/** An eye on a stalk, its foot at 0, 0, 0, `high` up. */
export function stalk(s: CarSculpt, main: Paint, high: number, k = 1): void {
  s.add(
    limb(
      [
        [0, 0, 0],
        [0.1, high * 0.5, 0],
        [0.25, high, 0],
      ],
      (u) => k * (0.24 - 0.06 * Math.sin(Math.PI * u)),
      6,
      8
    ),
    main
  );
  s.within([0.3, high + 0.3 * k, 0], [0, 0, 0], () => {
    s.add(ball(12, 8), 0xfffdf4, [0, 0, 0], 0.56 * k);
    s.add(
      ball(8, 6),
      0x12131c,
      [0.36 * k, 0.0, 0],
      [0.24 * k, 0.32 * k, 0.29 * k]
    );
    s.add(ball(5, 4), 0xffffff, [0.57 * k, 0.15 * k, 0.1 * k], 0.08 * k);
    // A lid, so that he looks down on everybody.
    s.add(
      lathe(
        [
          [1.09, 0],
          [1.05, 0.34],
          [0.82, 0.74],
          [0.4, 1.02],
          [0, 1.1],
        ],
        12,
        1.2
      ),
      main,
      [0, 0, 0],
      0.56 * k,
      [0, 0, 0.42]
    );
  });
}

// --------------------------------------------------------------------- car

/** His chops, and a place on the front of them. */
const CHOPS: At = [2.3, 2.72, 0];
const chops = (z: number, up: number): At => [
  CHOPS[0] +
    0.86 * Math.sqrt(Math.max(0, 1 - (z / 1.4) ** 2 - (up / 0.62) ** 2)),
  CHOPS[1] + up,
  z,
];
const WEAR: Wear = { main: MAIN, trim: TRIM };
const SEAT: At = [-0.75, 4.95, 0];

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  carapace(s, WEAR);
  // The crown, and he who sits in it.
  pair(s, lit, [-0.55, 4.55, 0], [0, 0, 0], () =>
    crown(s, lit, TRIM, { r: 1.62, points: 9, cap: null, n: 30, tall: 0.62 })
  );
  s.add(
    lathe(
      [
        [1.5, -0.2],
        [1.56, 0.1],
        [1.36, 0.32],
        [0.7, 0.42],
        [0, 0.38],
      ],
      18,
      1.2
    ),
    VELVET,
    [-0.55, 4.6, 0]
  );
  helm(s, SEAT, 0.92, 0x2a1a14, 0.5);

  s.add(ball(12, 7), MAIN, CHOPS, [0.85, 0.62, 1.4]);
  s.both((z) => {
    s.within([2.05, 4.0, z * 0.72], [z * 0.2, z * -0.12, -0.12], () =>
      stalk(s, MAIN, 1.5, 1.08)
    );
    // Feelers.
    s.add(
      limb(
        [
          [2.7, 3.7, z * 0.42],
          [3.5, 4.5, z * 0.7],
          [4.6, 4.75, z * 1.15],
          [5.5, 4.35, z * 1.5],
        ],
        [0.09, 0.03],
        9,
        4
      ),
      TRIM
    );
    // Arms: a shoulder in armour, an elbow, and the claw held high.
    s.add(ball(12, 8), TRIM, [2.2, 3.42, z * 2.35], [0.78, 0.72, 0.7]);
    leg2(
      s,
      [
        [2.2, 3.35, z * 2.3],
        [3.75, 3.5, z * 3.05],
      ],
      0.5
    );
    s.add(ball(10, 7), TRIM, [3.85, 3.55, z * 3.1], 0.56);
    leg2(
      s,
      [
        [3.85, 3.55, z * 3.1],
        [4.35, 4.75, z * 2.85],
      ],
      0.44
    );
    s.within([4.35, 4.75, z * 2.85], [z * 0.1, 0, -0.2], () =>
      s.within(
        [0, 0, 0],
        [0, Math.PI / 2 + 0.35, 0],
        () => claw(s, WEAR, 0.34),
        [z * 1.02, 1.02, 1.02]
      )
    );
    // Eight legs. Two to a wheel, knees up, a toe on each hub.
    for (const w of WHEELS)
      for (const k of [1, -1]) {
        const x = w.x + k * 0.5;
        leg(
          s,
          WEAR,
          [
            [x * 0.88, 3.0, z * 2.1],
            [w.x + k * 1.02, 3.72, z * 2.95],
            [w.x + k * 1.22, 2.95, z * 3.95],
            [w.x + k * 0.3, w.r + 0.05, z * 4.02],
          ],
          0.34,
          6
        );
      }
    for (const w of WHEELS)
      s.add(drum(0.4, 0.4, 0.22, 10), TRIM, [w.x, w.r, z * 3.85], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    // A smirk, with teeth in it.
    s.add(
      limb(
        [0, 0.4, 0.8, 1.1].map((q, i) =>
          chops(z * q, [0.04, 0.08, 0.24, 0.4][i])
        ),
        (u) => 0.12 - 0.05 * u,
        6,
        5
      ),
      TIP
    );
    for (const [q, h] of [
      [0.2, 0.3],
      [0.55, 0.24],
    ]) {
      const [x, y] = chops(z * q, 0.0);
      s.add(chip(0.12, h, 0.25), 0xfffaf0, [x + 0.02, y - h * 0.32, z * q]);
    }
    bezel(s, [2.92, 3.42, z * 1.2], 0.32);
    // Pipes: he hums along in bubbles.
    s.add(
      limb(
        [
          [-1.6, 2.3, z * 0.9],
          [-2.9, 2.25, z * 1.0],
          [-3.9, 2.7, z * 1.05],
          [-4.6, 3.35, z * 1.05],
        ],
        [0.24, 0.27],
        8,
        8
      ),
      TRIM
    );
    s.add(
      lathe(
        [
          [0.26, -0.1],
          [0.34, 0.16],
          [0.52, 0.36],
          [0.5, 0.44],
          [0.3, 0.26],
          [0, 0.2],
        ],
        12,
        0.8
      ),
      TRIM,
      [-4.6, 3.35, z * 1.05],
      1,
      [0, 0, 0.82]
    );
    lit.add(
      drum(0.36, 0.36, 0.05, 11),
      0x66f2ff,
      [-4.84, 3.6, z * 1.05],
      1,
      [0, 0, 0.82]
    );
    // Under him: two rails and four springs.
    s.add(chip(5.4, 0.34, 0.34), DARK, [-0.3, 2.0, z * 1.0]);
    for (const w of WHEELS) {
      s.bar([w.x, w.r, 0], [w.x, w.r, z * (w.z - 0.4)], 0.2, STEEL, 7);
      s.bar([w.x, w.r, z * 1.9], [w.x * 0.92, 3.0, z * 1.4], 0.15, CHROME, 7);
    }
  });
  return { body: s.car(), glow: lit.bare() };
}
/** An upper arm. */
function leg2(s: CarSculpt, [a, b]: readonly [At, At], r: number): void {
  const mid = a.map((v, q) => (v + b[q]) / 2) as At;
  s.add(
    limb([a, mid, b], (u) => r * (0.8 + 0.35 * Math.sin(Math.PI * u)), 5, 9),
    MAIN
  );
}

export const kingcrab: CarSpec = {
  id: "kingcrab",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: SEAT, size: 0.92 },
  roof: [1.6, 4.7, 0],
  back: [-2.7, 4.2, 0],
  nose: [3.0, 3.1, 0],
  lamps: [1, -1].map((z) => ({ at: [2.97, 3.42, z * 1.2] as At, r: 0.3 })),
  pipes: [
    [-5.0, 3.7, 1.05],
    [-5.0, 3.7, -1.05],
  ],
};
