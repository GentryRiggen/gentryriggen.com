import { BoxGeometry, Color } from "three";
import {
  ball,
  beam,
  bend,
  BRASS,
  chain,
  CHROME,
  crease,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarSpec } from "../kinds";
import {
  arch,
  axles,
  both,
  DARK,
  facets,
  finish,
  helm,
  loft,
  MAIN,
  pairs,
  RUBBER,
  soft,
  TRIM,
} from "./shape";

/** A claw-foot bath, full, going too fast. */

const WHEELS = pairs([
  [2.6, 3.0, 1.3, 1.2],
  [-2.75, 3.05, 1.5, 1.4],
]);
const SEAT: At = [-1.35, 2.95, 0];
const TAP = metal(0xe2a828, 0.05);
const ENAMEL = 0xf3f1ea;

/** The bath's wall: `a` round it (0 the taps), `v` up from the floor. */
const wall = (a: number, v: number, out = 0): At => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const r = Math.min(1, 0.62 + 0.38 * Math.sin(Math.min(1, v) * 1.45));
  const back = Math.max(0, -c);
  const x = Math.sign(c) * Math.abs(c) ** 0.82 * (3.55 * r + out);
  return [
    x - back * (0.15 + 0.75 * v * v),
    1.75 + 2.5 * v + back * back * 0.62 * v,
    Math.sign(s) * Math.abs(s) ** 0.86 * (2.05 * r + out),
  ];
};
const round = (n: number, v: number, out = 0): At[] =>
  Array.from({ length: n }, (_, i) => wall((i / n) * Math.PI * 2, v, out));

/** A soap bubble: a bit of every colour. */
const BUBBLE: Tint = (c, _x, _y, _z, nx, ny, nz) => {
  const k = 0.5 + 0.5 * Math.sin(nx * 4 + ny * 3 + nz * 5);
  c.set(0xa6e4fa).lerp(PINK, 0.55 * k);
  c.lerp(WHITE, smooth(0.45, 0.9, ny + 0.25 * nx)).multiplyScalar(1.15);
};
const [PINK, WHITE, FOAM_LOW] = [
  new Color(0xf7a6de),
  new Color(0xffffff),
  new Color(0xc4dde8),
];
const FOAM: Tint = (c, _x, _y, _z, _nx, ny) =>
  void c
    .copy(FOAM_LOW)
    .lerp(WHITE, smooth(-0.35, 0.5, ny))
    .multiplyScalar(1.2);

interface Lump {
  at: At;
  r: number;
}
/** How far a heap of round lumps stands out at a place. */
const swell = (lumps: readonly Lump[], [x, y, z]: At): number => {
  let most = 0;
  for (const { at, r } of lumps) {
    const left = r * r - (x - at[0]) ** 2 - (y - at[1]) ** 2 - (z - at[2]) ** 2;
    if (left > most) most = left;
  }
  return Math.sqrt(most);
};

/** Froth, from one end to the other, lower where the driver sits. */
function froth(s: Sculpt): void {
  const roll = dice(41);
  const lumps = Array.from({ length: 60 }, (): Lump => {
    const [ex, , ez] = wall(roll() * Math.PI * 2, 0.86);
    const k = Math.sqrt(roll()) * 0.94;
    const [x, z] = [ex * k, ez * k];
    const dip = smooth(2.3, 0.5, Math.hypot((x + 0.95) * 0.75, z));
    return { at: [x, 0, z], r: (0.45 + 0.5 * roll()) * (1 - 0.5 * dip) };
  });
  const [N, M] = [34, 7];
  s.add(
    loft(
      Array.from({ length: M + 1 }, (_, j) =>
        Array.from({ length: N }, (_, i): At => {
          const k = (1 - j / M) * 0.95 + 0.004;
          const [ex, , ez] = wall((i / N) * Math.PI * 2, 0.9);
          const [x, z] = [ex * k, ez * k];
          return [x, 3.72 + 0.95 * swell(lumps, [x, 0, z]), z];
        })
      ),
      { isLoop: true, angle: 1.0, isFlipped: true }
    ),
    FOAM
  );
}

/** What boiled over: lumps on the rim, and tongues of it down the sides. */
function spill(s: Sculpt): void {
  const roll = dice(23);
  /** Inside the rim, over it, and down the wall. */
  const on = (a: number, w: number): At => {
    const p = w < 0 ? wall(a, 1, 0.1 + w * 2.6) : wall(a, 1 - w * 0.72, 0.1);
    return [p[0], p[1] + 0.16 * smooth(0.3, 0, w), p[2]];
  };
  const lumps: Lump[] = [];
  for (const [a, low] of [
    [0.85, 0.5],
    [1.05, 0.25],
    [1.95, 0.75],
    [2.7, 0.35],
    [2.95, 0.4],
    [3.5, 0.6],
    [3.72, 0.25],
    [4.55, 0.6],
    [5.4, 0.4],
  ])
    for (let w = -0.12; w < low; w += 0.16)
      lumps.push({
        at: on(a + (roll() - 0.5) * 0.12, w),
        r: (0.86 - 0.42 * w) * (0.85 + 0.3 * roll()),
      });
  const [N, M] = [56, 8];
  const near = (x: number, y: number, z: number) =>
    lumps.some(
      ({ at, r }) => Math.hypot(x - at[0], y - at[1], z - at[2]) < r * 1.25
    );
  s.add(
    loft(
      Array.from({ length: M + 1 }, (_, j) =>
        Array.from({ length: N }, (_, i): At => {
          const a = (i / N) * Math.PI * 2;
          const w = -0.26 + (j / M) * 1.3;
          const p = on(a, w);
          const h = swell(lumps, p) - 0.29;
          const up = smooth(0.4, -0.05, w);
          const out = w < 0 ? 0 : smooth(-0.05, 0.3, w);
          return [
            p[0] + Math.cos(a) * h * out,
            p[1] + h * up,
            p[2] + Math.sin(a) * h * out,
          ];
        })
      ),
      { isLoop: true, angle: 1.0, keep: near }
    ),
    FOAM
  );
}

function build() {
  const s = new Sculpt();
  const lit = new Sculpt();
  axles(s, WHEELS, 0.2);
  // The bath: painted outside, white inside, a rolled edge.
  const N = 32;
  s.add(
    loft(
      [
        round(N, 0, -1.9),
        round(N, 0.0, -0.3),
        round(N, 0.05),
        round(N, 0.2),
        round(N, 0.42),
        round(N, 0.7),
        round(N, 1),
      ],
      { isLoop: true, angle: 1.1, isFlipped: true }
    ),
    MAIN
  );
  s.add(
    loft([round(N, 0.98, -0.02), round(N, 0.6, -0.14)], {
      isLoop: true,
      angle: 1.1,
      isFlipped: true,
    }),
    ENAMEL
  );
  s.add(limb(round(30, 1.0, 0.1), 0.23, 34, 6, true), TRIM);
  froth(s);

  spill(s);
  // Bubbles, some of them getting away.
  for (const [x, y, z, r] of [
    [-3.1, 5.3, 1.75, 0.42],
    [-3.3, 5.35, -1.6, 0.54],
    [-3.9, 6.15, -1.9, 0.27],
    [1.0, 4.85, 1.4, 0.36],
    [0.5, 4.95, -1.65, 0.3],
    [2.6, 5.05, 1.2, 0.24],
    [-4.3, 6.75, 1.7, 0.18],
  ])
    s.add(ball(9, 6), BUBBLE, [x, y, z], r);

  // Lion's feet, brass, tucked up between the wheels.
  both(s, () => {
    for (const [x, turn] of [
      [0.82, 0.35],
      [-0.78, -0.2],
    ])
      s.within([x, 1.0, 1.95], [0, turn, 0], () => {
        s.add(
          limb(
            [
              [0, 1.55, -0.35],
              [0, 1.15, 0.12],
              [0, 0.45, 0.02],
              [0, 0.0, 0.22],
            ],
            (u) => 0.44 - 0.62 * u * (1 - u) - 0.14 * u,
            6,
            7
          ),
          TAP
        );
        s.add(ball(7, 4), TAP, [0, -0.12, 0.3], [0.46, 0.3, 0.42]);
        for (const k of [-1, 0, 1]) {
          s.add(
            ball(5, 4),
            TAP,
            [k * 0.28, -0.16, 0.66 - 0.1 * Math.abs(k)],
            [0.17, 0.2, 0.26]
          );
          s.add(
            drum(0.07, 0.0, 0.26, 5),
            DARK,
            [k * 0.3, -0.22, 0.95 - 0.1 * Math.abs(k)],
            1,
            [1.9, 0, 0]
          );
        }
        // A scroll where it joins.
        s.add(hoop(0.3, 0.12, 8, 4), TAP, [0, 1.35, 0.12], [1, 1, 1.2]);
        s.add(ball(6, 4), TAP, [0, 1.35, 0.16], 0.17);
      });
    // Mudguards on brass stays.
    for (const w of WHEELS) {
      if (w.z < 0) continue;
      s.within([w.x, w.r, 0], [0, 0, 0], () =>
        s.add(
          arch(w.r + 0.24, {
            z0: w.z - w.w / 2 - 0.06,
            z1: w.z + w.w / 2 + 0.12,
            from: w.isFront ? 0.25 : 0.45,
            to: w.isFront ? 2.6 : 2.95,
            lip: 0.26,
            thick: 0.12,
            n: 9,
          }),
          TRIM
        )
      );
      for (const a of [0.9, 2.2])
        s.strut(
          [w.x, w.r, w.z - w.w / 2 - 0.12],
          [
            w.x + Math.cos(a) * (w.r + 0.2),
            w.r + Math.sin(a) * (w.r + 0.2),
            w.z - w.w / 2 - 0.02,
          ],
          0.1,
          0.1,
          TAP
        );
    }
    // Headlamps, off some old car.
    s.add(
      crease(
        bend(ball(12, 7), (v) => {
          v.x = Math.min(0.3, v.x * 1.25);
        }),
        0.6
      ),
      TAP,
      [3.75, 3.25, 1.35],
      0.52
    );
    s.strut([3.0, 2.9, 1.2], [3.6, 3.1, 1.35], 0.2, 0.2, TAP);
    s.add(
      soft(0.16, 0.34, 0.9, 0.06, 1),
      0xe0281e,
      [-4.42, 2.15, 3.05],
      1,
      [0, 0, -0.25]
    );
  });
  s.add(beam(6.6, 0.4, 1.7), DARK, [-0.1, 1.5, 0]);

  // The taps: hot, cold, and a spout like a swan at the prow.
  s.within([3.62, 4.35, 0], [0, 0, 0], () => {
    s.add(soft(0.62, 0.34, 2.5, 0.12), TAP, [0.05, 0.12, 0]);
    for (const k of [-1, 1])
      s.within([0.02, 0.28, k * 0.95], [0, k * 0.3, 0], () => {
        s.add(
          lathe(
            [
              [0.34, 0],
              [0.28, 0.16],
              [0.17, 0.3],
              [0.17, 0.62],
              [0.26, 0.7],
              [0.26, 0.86],
              [0, 0.92],
            ],
            12
          ),
          TAP
        );
        for (let i = 0; i < 4; i += 1) {
          const a = (i * Math.PI) / 2;
          s.add(
            drum(0.075, 0.075, 0.42, 4),
            TAP,
            [Math.cos(a) * 0.3, 0.78, Math.sin(a) * 0.3],
            1,
            [Math.PI / 2, 0, Math.PI / 2 - a]
          );
          s.add(
            ball(5, 4),
            TAP,
            [Math.cos(a) * 0.55, 0.78, Math.sin(a) * 0.55],
            0.14
          );
        }
        s.add(
          ball(10, 5),
          k > 0 ? 0xd8262c : 0x2a6fd0,
          [0, 0.92, 0],
          [0.18, 0.09, 0.18]
        );
      });
    s.add(
      limb(
        [
          [0, 0.2, 0],
          [0.02, 1.1, 0],
          [0.45, 1.75, 0],
          [1.05, 1.6, 0],
          [1.28, 1.0, 0],
        ],
        (u) => 0.3 - 0.08 * u,
        12,
        8
      ),
      TAP
    );
    s.add(hoop(0.23, 0.07, 12, 6), TAP, [1.28, 0.98, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.add(drum(0.36, 0.3, 0.22, 12), TAP, [0, 0.38, 0]);
    // It drips.
    s.add(
      bend(ball(9, 8), (v) => {
        if (v.y > 0) {
          v.x *= 1 - v.y * 0.8;
          v.z *= 1 - v.y * 0.8;
          v.y *= 1.7;
        }
      }),
      0x8fd0ec,
      [1.3, 0.42, 0],
      0.17
    );
  });

  // The shower: up from the taps, and over your head.
  s.add(
    limb(
      [
        [3.4, 4.3, -1.35],
        [3.45, 6.4, -1.4],
        [3.05, 7.9, -1.15],
        [1.6, 8.55, -0.55],
        [0.1, 8.5, -0.08],
        [-0.5, 8.15, 0],
      ],
      0.13,
      18,
      6
    ),
    TAP
  );
  for (const y of [4.55, 6.2])
    s.add(drum(0.21, 0.21, 0.2, 10), TAP, [y > 5 ? 3.44 : 3.4, y, -1.38]);
  s.within([-0.58, 7.95, 0], [0, 0, -0.2], () => {
    s.add(
      lathe(
        [
          [0, -0.16],
          [0.86, -0.16],
          [0.92, -0.06],
          [0.8, 0.06],
          [0.3, 0.2],
          [0.2, 0.42],
          [0, 0.46],
        ],
        16
      ),
      TAP
    );
    s.add(drum(0.72, 0.72, 0.05, 14), DARK, [0, -0.17, 0]);
  });
  for (let i = 0; i < 9; i += 1)
    lit.add(drum(0.05, 0.02, 0.42, 4), 0xc4ecfa, [
      -0.62 + 0.6 * Math.cos(i * 2.4) * (0.4 + 0.08 * i),
      7.35 - 0.3 * (i % 3),
      0.62 * Math.sin(i * 2.4) * (0.4 + 0.08 * i),
    ]);

  // A rack across it: soap, a brush, and the steering.
  for (const x of [1.35, 1.72, 2.09])
    s.add(beam(0.3, 0.13, 4.5), 0x9a6a3a, [x, 4.56, 0]);
  s.add(
    soft(0.75, 0.32, 0.5, 0.13),
    0xe77fa0,
    [1.75, 4.8, 1.15],
    1,
    [0, 0.3, 0]
  );
  s.within([1.75, 4.8, -1.15], [0, 0.5, 0], () => {
    s.add(soft(1.3, 0.2, 0.42, 0.08, 1), 0xc78f4e, [0, 0.12, 0]);
    s.add(beam(0.95, 0.2, 0.34), 0xf2e8c8, [-0.12, -0.06, 0]);
  });
  helm(s, SEAT, 0.95, TAP);

  // The plug, dragging on its chain.
  chain(
    s,
    [
      [-4.75, 4.85, 1.0],
      [-5.15, 4.0, 1.05],
      [-5.35, 2.2, 1.1],
      [-5.9, 0.7, 1.15],
      [-6.6, 0.22, 1.1],
    ],
    0.52,
    CHROME,
    3,
    6
  );
  s.within([-6.95, 0.3, 1.1], [0.15, 0, 0.5], () => {
    s.add(
      lathe(
        [
          [0, -0.26],
          [0.34, -0.24],
          [0.42, 0.1],
          [0.52, 0.12],
          [0.52, 0.24],
          [0, 0.28],
        ],
        14
      ),
      RUBBER
    );
    s.add(hoop(0.13, 0.04, 9, 5), CHROME, [0, 0.38, 0]);
  });
  // Its waste pipe is its exhaust.
  for (const z of [-0.75, 0.75]) {
    s.add(
      limb(
        [
          [-2.2, 1.55, z],
          [-3.5, 1.35, z],
          [-4.2, 1.0, z],
          [-4.7, 1.45, z],
          [-5.1, 1.75, z],
        ],
        0.2,
        10,
        7
      ),
      BRASS
    );
    s.add(drum(0.27, 0.27, 0.22, 10), TAP, [-3.45, 1.36, z], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(drum(0.14, 0.14, 0.05, 8), 0x0c0c0e, [-5.11, 1.76, z], 1, [
      0,
      0,
      Math.PI / 2 - 0.6,
    ]);
  }
  // A towel over the side, striped, and a fringe on it.
  s.add(
    facets(
      sheet(
        (u, v) => {
          const x = -1.15 + u * 1.65;
          const over = v * 3 - 0.8;
          const y = 4.54 - Math.max(0, Math.abs(over) - 0.25) * 0.98;
          const z = -2.2 - Math.max(-0.34, Math.min(0.34, over));
          return [x, y, z + 0.06 * Math.sin(u * 9) * Math.max(0, over)];
        },
        6,
        12,
        { thick: 0.07, angle: 0.9 }
      )
    ),
    (c, _x, y) => c.set(Math.floor(y * 2.05) % 2 ? TRIM : 0xf4efe2)
  );
  for (let i = 0; i < 9; i += 1)
    s.add(new BoxGeometry(0.07, 0.2, 0.05), 0xf4efe2, [
      -1.08 + i * 0.188,
      2.5,
      -2.62,
    ]);
  return finish(s, { shade: [0.5, 0.48, 0.52] }, lit);
}

export const bathtub: CarSpec = {
  id: "bathtub",
  build,
  wheels: WHEELS,
  seat: { at: SEAT, size: 0.95 },
  roof: [-0.6, 8.4, 0],
  back: [-4.0, 4.9, 0],
  nose: [3.7, 2.4, 0],
  lamps: [
    { at: [3.82, 3.25, 1.35], r: 0.42 },
    { at: [3.82, 3.25, -1.35], r: 0.42 },
  ],
  pipes: [
    [-5.15, 1.8, 0.75],
    [-5.15, 1.8, -0.75],
  ],
};
