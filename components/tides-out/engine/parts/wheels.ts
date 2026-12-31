import { Color, Vector3, type BufferGeometry } from "three";
import {
  asMetal,
  ball,
  beam,
  bend,
  crease,
  crisp,
  dice,
  drum,
  fbm,
  lathe,
  noise,
  sheet,
  smooth,
  type At,
  type Sculpt,
  type Tint,
} from "../models/kit";
import { glowing, PAINT, part, slab, solid } from "./finish";
import type { BuildWheel, PartModel } from "./kinds";
import {
  alloyWheel,
  dishWheel,
  meshWheel,
  trailWheel,
  wireWheel,
} from "./realWheels";

/**
 * Wheels: the axle along z, radius 1, z from -0.5 to 0.5, the same from both
 * sides. They go round, so nothing on them is lit from above: shade by how
 * far out or how deep in a place is, never by which way is up.
 */

const RUBBER = 0x24272a;
const CREAM = 0xf3e6c8;
const TAU = Math.PI * 2;
const finish = {
  isTurning: true,
  cell: 0.07,
  grain: 0.08,
  shade: [0.4, 0.36, 0.38] as At,
};

/** Shaded, and turned true: nothing sticks out past the tyre. */
function trued(build: (s: Sculpt) => void): BufferGeometry {
  const g = part(build, finish);
  return bend(g, (v) => {
    const far = Math.hypot(v.x, v.y);
    if (far > 1) v.set(v.x / far, v.y / far, v.z);
    v.z = Math.max(-0.515, Math.min(0.515, v.z));
  });
}

type Line = readonly (readonly [r: number, z: number])[];
/** Turned round the axle: [radius, z], the left side first. */
const turned = (line: Line, n: number, angle = 0.55) =>
  lathe(line, n, angle).rotateX(Math.PI / 2);

/** Builds what is on the +z side on both sides. */
function faces(s: Sculpt, build: (side: 1 | -1) => void): void {
  build(1);
  s.within([0, 0, 0], [0, Math.PI, 0], () => build(-1));
}
/** `n` of something round the axle. */
function round(
  s: Sculpt,
  n: number,
  build: (i: number, a: number) => void,
  from = 0
): void {
  for (let i = 0; i < n; i += 1) {
    const a = from + (i / n) * TAU;
    s.within([0, 0, 0], [0, 0, a], () => build(i, a));
  }
}
/** Chrome that goes round: its flats are bright one way round and dark the
 *  other. */
const wheelChrome = (side: number, hex = 0xb4c6d4): Tint =>
  asMetal((c, x, y, _z, nx, ny, nz) => {
    const far = Math.hypot(x, y) || 1;
    const spin = (-y * nx * side + x * ny) / far;
    const k = 0.42 * nz * side + 1.15 * spin;
    c.set(hex).multiplyScalar(0.7 + 0.4 * smooth(0, 0.75, k));
    c.lerp(WHITE, 0.4 * smooth(0.62, 0.95, k));
  });
const WHITE = new Color(0xffffff);
const nut = (r = 0.075, h = 0.12) =>
  drum(r, r * 0.86, h, 6).rotateX(Math.PI / 2);

const TYRE: Line = [
  [0.6, -0.36],
  [0.67, -0.47],
  [0.78, -0.5],
  [0.9, -0.44],
  [0.98, -0.29],
  [1, -0.1],
  [1, 0.1],
  [0.98, 0.29],
  [0.9, 0.44],
  [0.78, 0.5],
  [0.67, 0.47],
  [0.6, 0.36],
];

/** The first buggy's own: fat, smooth, a cream hub and five nuts. */
function beach(): PartModel {
  return {
    body: trued((s) => {
      s.add(turned(TYRE, 40, 0.9), RUBBER);
      faces(s, (side) => {
        s.add(
          turned(
            [
              [0.54, 0.38],
              [0.5, 0.4],
              [0.27, 0.42],
            ],
            32
          ),
          (c, x, y) =>
            c
              .set(CREAM)
              .multiplyScalar(0.8 + 0.24 * smooth(0.2, 0.62, Math.hypot(x, y)))
        );
        // A chrome ring round it and a chrome cap in the middle.
        s.add(
          turned(
            [
              [0.67, 0.4],
              [0.66, 0.47],
              [0.62, 0.5],
              [0.57, 0.48],
              [0.54, 0.38],
            ],
            40,
            0.9
          ),
          wheelChrome(side)
        );
        s.add(
          turned(
            [
              [0.27, 0.4],
              [0.25, 0.45],
              [0.17, 0.49],
              [0.08, 0.505],
              [0, 0.51],
            ],
            28,
            0.9
          ),
          wheelChrome(side)
        );
        round(s, 5, () => s.add(nut(0.085, 0.13), PAINT.trim, [0.4, 0, 0.42]));
      });
    }),
  };
}

/** A block of tread: a line of [radius, z], as wide as from `a0` to `a1`
 *  round the wheel, narrower at the top. */
function lug(line: Line, half: number, skew: number): BufferGeometry {
  const at: At[] = [];
  const top = Math.max(...line.map(([r]) => r));
  for (const side of [-1, 1])
    for (const [r, z] of line) {
      const taper = 1 - 0.7 * Math.max(0, r - top + 0.12);
      const a = side * (half / r) * taper + skew * z;
      at.push([Math.cos(a) * r, Math.sin(a) * r, z]);
    }
  const n = line.length;
  const sides: number[][] = [];
  for (let i = 0; i < n - 1; i += 1) sides.push([i, i + n, i + 1 + n, i + 1]);
  sides.push(line.map((_, i) => i));
  sides.push(line.map((_, i) => 2 * n - 1 - i));
  return solid(at, sides);
}

/** Tread you could climb a house with. */
function monster(): PartModel {
  const wall = (r: number, z: number): Line => [
    [r, -z],
    [0.72, -0.44],
    [0.84, -0.36],
    [0.84, 0.36],
    [0.72, 0.44],
    [r, z],
  ];
  return {
    body: trued((s) => {
      s.add(turned(wall(0.52, 0.34), 22, 0.8), 0x17191b);
      const lugs = 11;
      faces(s, () =>
        round(s, lugs, (i) => {
          const isLong = i % 2 === 0;
          s.add(
            lug(
              [
                [0.8, isLong ? -0.1 : 0.06],
                [1, isLong ? -0.07 : 0.09],
                [1, 0.4],
                [0.93, 0.5],
                [0.7, 0.5],
                [0.66, 0.4],
              ],
              0.125,
              0.34
            ),
            (c, x, y) => c.set(Math.hypot(x, y) > 0.96 ? 0x3c4044 : 0x24272a)
          );
        })
      );
      faces(s, (side) => {
        s.add(
          turned(
            [
              [0.6, 0.36],
              [0.57, 0.46],
              [0.5, 0.46],
              [0.42, 0.2],
              [0.2, 0.2],
              [0.2, 0.42],
              [0.13, 0.48],
              [0, 0.48],
            ],
            14
          ),
          (c, x, y) => c.set(Math.hypot(x, y) > 0.45 ? PAINT.trim : 0x8d979e)
        );
        round(s, 6, () =>
          s.add(
            beam(0.34, 0.11, 0.1),
            wheelChrome(side),
            [0.33, 0, 0.27],
            1,
            [0, 0.42, 0]
          )
        );
      });
    }),
  };
}

/** For sand: nothing but scoops. */
function paddle(): PartModel {
  return {
    body: trued((s) => {
      s.add(
        turned(
          [
            [0.5, -0.36],
            [0.6, -0.45],
            [0.78, -0.38],
            [0.82, 0],
            [0.78, 0.38],
            [0.6, 0.45],
            [0.5, 0.36],
          ],
          18,
          0.9
        ),
        0x1d2022
      );
      // Each one is a cupped hand across the whole tyre.
      round(s, 10, () =>
        s.add(
          sheet(
            (u, v) => {
              const z = (u - 0.5) * (0.98 - 0.1 * (1 - v));
              const cup = 0.17 * (1 - (2 * u - 1) ** 2);
              const r = 0.74 + v * 0.26;
              const a = (cup - 0.07) * -1 + 0.1 * v * v;
              return [Math.cos(a) * r, Math.sin(a) * r, z];
            },
            4,
            2,
            { thick: 0.08, angle: 0.5 }
          ),
          (c, x, y) => c.set(Math.hypot(x, y) > 0.93 ? 0x4a4e50 : 0x26292b)
        )
      );
      faces(s, () => {
        s.add(
          turned(
            [
              [0.56, 0.38],
              [0.54, 0.47],
              [0.47, 0.47],
              [0.4, 0.3],
              [0.17, 0.36],
              [0.15, 0.46],
              [0, 0.47],
            ],
            16
          ),
          (c, x, y) => {
            const far = Math.hypot(x, y);
            if (far > 0.44) c.set(PAINT.trim);
            else c.set(0xf0b429).multiplyScalar(0.72 + far);
          }
        );
        // Lightening holes.
        round(s, 6, () =>
          s.add(
            turned(
              [
                [0.07, 0],
                [0, 0],
              ],
              7
            ),
            0x15171a,
            [0.29, 0, 0.345],
            1,
            [0, 0.25, 0]
          )
        );
      });
    }),
  };
}

/** A star with a ridge along each point, `z` high in the middle. */
function star(
  points: number,
  out: number,
  waist: number,
  high: number,
  low: number,
  foot: number,
  sink = 0.03
): BufferGeometry {
  const at: At[] = [[0, 0, high]];
  const list: number[][] = [];
  const n = points * 2;
  for (const isFoot of [false, true])
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      const r = i % 2 ? waist : out;
      const z = isFoot ? foot : i % 2 ? low - sink : low;
      at.push([Math.cos(a) * r, Math.sin(a) * r, z]);
    }
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    list.push([0, 1 + i, 1 + j]);
    list.push([1 + i, 1 + n + i, 1 + n + j, 1 + j]);
  }
  return solid(at, list);
}

/** Show wheels: a chrome star, and hardly any tyre. */
function spinner(): PartModel {
  return {
    body: trued((s) => {
      s.add(
        turned(
          [
            [0.8, -0.44],
            [0.86, -0.5],
            [0.95, -0.47],
            [1, -0.36],
            [1, 0.36],
            [0.95, 0.47],
            [0.86, 0.5],
            [0.8, 0.44],
          ],
          32,
          0.7
        ),
        0x17191b
      );
      faces(s, (side) => {
        s.add(
          turned(
            [
              [0.86, 0.42],
              [0.85, 0.5],
              [0.77, 0.5],
              [0.74, 0.42],
            ],
            32,
            0.9
          ),
          PAINT.trim
        );
        // The barrel, dark at the bottom.
        s.add(
          turned(
            [
              [0.76, 0.44],
              [0.7, 0.05],
              [0, 0.02],
            ],
            20
          ),
          (c, x, y) =>
            c
              .set(0x59636b)
              .multiplyScalar(
                0.25 + 1.2 * smooth(0.05, 0.45, Math.hypot(x, y) - 0.35)
              )
        );
        s.add(
          star(5, 0.74, 0.26, 0.24, 0.2, 0.04),
          wheelChrome(side, 0x5d6870),
          [0, 0, 0],
          1,
          [0, 0, TAU / 10]
        );
        s.add(star(5, 0.77, 0.27, 0.475, 0.4, 0.14, 0.09), wheelChrome(side));
        s.add(
          turned(
            [
              [0.19, 0.4],
              [0.17, 0.48],
              [0.1, 0.5],
              [0, 0.5],
            ],
            12
          ),
          PAINT.trim
        );
      });
    }),
  };
}

const SPRINKLES = [0xffffff, 0xffd23c, 0x34b6e4, 0x7ed348, 0xff7a1c];
/** Iced both sides. */
function donut(): PartModel {
  /** Round the ring: 0 the hole, a quarter its side, a half the tread. */
  const ring = (u: number, t: number, more = 0): At => {
    const a = -Math.cos(t);
    const b = Math.sin(t);
    const fat = (x: number) => Math.sign(x) * Math.abs(x) ** 0.72;
    const r = 0.625 + (0.375 + more) * fat(a);
    return [
      Math.cos(u * TAU) * r,
      Math.sin(u * TAU) * r,
      (0.44 + more) * fat(b),
    ];
  };
  return {
    body: trued((s) => {
      s.add(
        sheet((u, v) => ring(u, -v * TAU), 24, 10, {
          thick: 0,
          isLoop: true,
          angle: 1.2,
        }),
        (c, _x, _y, z) =>
          // Pale round the middle, where it floated.
          c.set(0xb4662a).lerp(DOUGH, 1 - smooth(0.04, 0.2, Math.abs(z)))
      );
      faces(s, (side) => {
        const edge = (u: number) =>
          0.36 +
          0.1 * Math.sin(u * TAU * 6 + side) +
          0.05 * Math.sin(u * TAU * 3);
        s.add(
          sheet(
            (u, v) => {
              const k = 1 - v;
              const t = Math.PI * (0.2 + k * (0.22 + edge(((u % 1) + 1) % 1)));
              const lift = 0.08 * Math.min(1, Math.min(v, 1 - v) * 4) - 0.02;
              return ring(u, t, lift);
            },
            28,
            4,
            { thick: 0, isLoop: true, angle: 1.2 }
          ),
          0xf25f9a
        );
        const roll = dice(side + 5);
        for (let i = 0; i < 11; i += 1) {
          const u = (i + 0.5 * roll()) / 11;
          const t = Math.PI * (0.34 + 0.26 * ((i * 0.618) % 1));
          const p = ring(u, t, 0.06);
          s.add(
            ball(4, 3),
            SPRINKLES[i % 5],
            p,
            [0.085, 0.034, 0.03],
            [0, 0, roll() * 3]
          );
        }
        s.add(
          turned(
            [
              [0.3, 0.12],
              [0.26, 0.2],
              [0.1, 0.24],
              [0, 0.25],
            ],
            12
          ),
          0x5a3018
        );
      });
    }),
  };
}
const DOUGH = new Color(0xf0c47c);

/** A slice of watermelon. */
function melon(): PartModel {
  return {
    body: trued((s) => {
      // Every other ring is turned a little, so its stripes zigzag.
      s.add(
        crisp(
          bend(
            turned(
              [
                [0.9, -0.46],
                [1, -0.32],
                [1, -0.11],
                [1, 0.11],
                [1, 0.32],
                [0.9, 0.46],
              ],
              36,
              0.9
            ),
            (v) => {
              const row =
                v.z < -0.4 ||
                (v.z > -0.2 && v.z < 0) ||
                (v.z > 0.2 && v.z < 0.4);
              const a = Math.atan2(v.y, v.x) + (row ? 0.05 : -0.05);
              const far = Math.hypot(v.x, v.y);
              v.set(Math.cos(a) * far, Math.sin(a) * far, v.z);
            }
          )
        ),
        (c, x, y) => {
          const k = Math.floor((Math.atan2(y, x) / TAU + 1) * 36 + 0.01);
          c.set(k % 4 < 2 ? 0x1c5a26 : 0x7cba3c);
        }
      );
      faces(s, () => {
        s.add(
          turned(
            [
              [0.93, 0.44],
              [0.86, 0.49],
              [0.8, 0.49],
              [0.73, 0.47],
              [0.3, 0.45],
              [0, 0.47],
            ],
            26,
            0.9
          ),
          (c, x, y) => {
            const far = Math.hypot(x, y);
            if (far > 0.9) c.set(0x4f9434);
            else if (far > 0.83) c.set(0xe4f0b8);
            else c.set(0xe8283a).lerp(PALE, 0.55 * smooth(0.72, 0.86, far));
          }
        );
        round(s, 9, (i) =>
          s.add(
            bend(ball(5, 4), (v) => {
              v.y *= 0.62 - 0.3 * v.x;
            }),
            0x1c1210,
            [i % 2 ? 0.6 : 0.42, 0, 0.465],
            [0.085, 0.085, 0.035]
          )
        );
      });
    }),
  };
}
const PALE = new Color(0xff9a8c);

/** Two big cookies with ice cream between. */
function cookie(): PartModel {
  const DARK = new Color(0xa8662c);
  return {
    body: trued((s) => {
      s.add(
        turned(
          [
            [0.86, -0.2],
            [0.93, -0.1],
            [0.94, 0],
            [0.93, 0.1],
            [0.86, 0.2],
          ],
          18,
          1.2
        ),
        0xfff0d0
      );
      faces(s, (side) => {
        const top = (r: number, a: number) =>
          0.37 +
          0.075 * smooth(1, 0.55, r) +
          0.07 *
            (fbm(Math.cos(a) * r * 3.4 + side * 4, Math.sin(a) * r * 3.4, 1) -
              0.5);
        const line = [
          [0.84, 0.12],
          [0.96, 0.13],
          [1, 0.21],
          [0.99, 0.3],
          [0.9, 0],
          [0.66, 0],
          [0.36, 0],
          [0, 0],
        ];
        s.add(
          crease(
            sheet(
              (u, v) => {
                const f = Math.min(6.999, Math.max(0, v * 7));
                const i = Math.floor(f);
                const k = f - i;
                const a = u * TAU;
                const r = Math.max(
                  0.001,
                  line[i][0] * (1 - k) + line[i + 1][0] * k
                );
                const z = (j: number) => line[j][1] || top(line[j][0], a);
                return [
                  Math.cos(a) * r,
                  Math.sin(a) * r,
                  z(i) * (1 - k) + z(i + 1) * k,
                ];
              },
              20,
              7,
              { thick: 0, isLoop: true }
            ),
            0.9
          ),
          (c, x, y, z) => {
            const far = Math.hypot(x, y);
            c.set(0xdb9a4c).lerp(
              DARK,
              Math.max(
                smooth(0.84, 1, far),
                0.8 * smooth(0.5, 0.7, noise(x * 5, y * 5, z * 5 + side))
              )
            );
          }
        );
        const roll = dice(side + 9);
        for (let i = 0; i < 8; i += 1) {
          const a = i * 2.39996 + side;
          const r = 0.78 * Math.sqrt((i + 0.35) / 8);
          s.add(
            slab(CHIP, 0.1, 0.035),
            0x3a1c0e,
            [Math.cos(a) * r, Math.sin(a) * r, top(r, a) + 0.01],
            0.75 + 0.45 * roll(),
            [roll() * 0.4 - 0.2, roll() * 0.4 - 0.2, roll() * 6]
          );
        }
      });
    }),
  };
}
const CHIP = [
  [0.12, 0.01],
  [0.05, 0.11],
  [-0.08, 0.09],
  [-0.11, -0.05],
  [0.03, -0.11],
] as const;

/** The moon is made of cheese, and there is a light on inside. */
function moon(): PartModel {
  /** Its skin from one side (-1) over the tread (0) to the other. */
  const skin = (q: number): [r: number, z: number] => {
    const a = (q * Math.PI) / 2;
    return [
      0.955 * Math.max(0, Math.cos(a)) ** 0.62,
      0.47 * Math.sign(a) * Math.abs(Math.sin(a)) ** 0.85,
    ];
  };
  const craters: { at: At; up: Vector3; r: number }[] = [];
  const crater = (q: number, a: number, size: number) => {
    const [r, z] = skin(q);
    const [r0, z0] = skin(q - 0.05);
    const [r1, z1] = skin(q + 0.05);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const up = new Vector3((z1 - z0) * c, (z1 - z0) * s, r0 - r1).normalize();
    craters.push({ at: [c * r, s * r, z], up, r: size });
  };
  const roll = dice(4);
  for (let i = 0; i < 8; i += 1)
    crater(
      (i % 2 ? 1 : -1) * (0.08 + 0.16 * roll()),
      (i / 8) * TAU + 0.2 * roll(),
      0.13 + 0.07 * roll()
    );
  for (const side of [1, -1])
    for (const [q, a, size] of [
      [0.86, 0.6, 0.21],
      [0.6, 2.5, 0.16],
      [0.62, 4.3, 0.21],
      [0.6, 5.7, 0.12],
      [0.62, 1.5, 0.1],
    ])
      crater(q * side, a * side, size);
  return {
    // The rims of the craters are what it rolls on.
    body: trued((s) => {
      s.add(
        turned(
          [-1, -0.8, -0.6, -0.35, 0, 0.35, 0.6, 0.8, 1].map((q) => skin(q)),
          19,
          1.4
        ),
        (c, x, y, z) =>
          c
            .set(0xf2cf62)
            .lerp(CHEESE, smooth(0.4, 0.62, noise(x * 3 + 2, y * 3, z * 3)))
      );
      for (const { at, up, r } of craters)
        s.stand(
          lathe(
            [
              [1.34 * r, -0.05 - 0.45 * r],
              [1.08 * r, 0.03],
              [0.9 * r, 0.03],
              [0.7 * r, 0.004],
              [0, 0.004],
            ],
            9,
            0.7
          ),
          (c, x, _y, z) =>
            c.set(Math.hypot(x, z) < 0.75 * r ? 0xb8791c : 0xffe48e),
          at,
          up
        );
    }),
    glow: glowing((s) => {
      for (const { at, up, r } of craters)
        s.stand(
          lathe(
            [
              [0.66 * r, 0.014],
              [0, 0.014],
            ],
            9
          ),
          0xffb52e,
          at,
          up
        );
    }),
  };
}
const CHEESE = new Color(0xd9a63a);

/** A daisy: every petal is a bit of the tyre. */
function flower(): PartModel {
  const N = 10;
  return {
    body: trued((s) => {
      round(s, N, () => {
        const petal: [number, number][] = [
          [0.24, -0.06],
          [0.6, -0.19],
          [0.8, -0.235],
          [0.93, -0.19],
          [1, -0.07],
          [1, 0.07],
          [0.93, 0.19],
          [0.8, 0.235],
          [0.6, 0.19],
          [0.24, 0.06],
        ];
        s.add(crease(slab(petal, 0.94, 0.1), 0.9), (c, x, _y, z) =>
          c
            .set(0xfdfaf0)
            .lerp(
              PETAL,
              0.6 * smooth(0.62, 0.25, x) + 0.1 * smooth(0.4, 0, Math.abs(z))
            )
        );
      });
      // What is between them.
      s.add(
        turned(
          [
            [0.7, -0.3],
            [0.7, 0.3],
          ],
          20
        ),
        0x3c8a3a
      );
      faces(s, () => {
        s.add(
          turned(
            [
              [0.36, 0.38],
              [0.35, 0.44],
              [0.27, 0.49],
              [0, 0.5],
            ],
            18,
            1
          ),
          (c, x, y) =>
            c.set(0xf08c10).lerp(YOLK, smooth(0.34, 0.12, Math.hypot(x, y)))
        );
      });
    }),
  };
}
const PETAL = new Color(0xe8b8a0);
const YOLK = new Color(0xffd02a);

/** The best joke in the garage, and as strong as a crate. */
function square(): PartModel {
  const H = 0.85;
  const wood =
    (hex: number, seed: number): Tint =>
    (c, x, y, z) =>
      c
        .set(hex)
        .multiplyScalar(
          0.78 +
            0.4 * noise(x * 2.4 + seed, y * 17 + seed, z * 17) +
            0.05 * ((seed * 7) % 3)
        );
  const corner = (h: number, r: number, n = 4) => {
    const p: [number, number][] = [];
    for (let q = 0; q < 4; q += 1)
      for (let i = 0; i <= n; i += 1) {
        const a = (q + i / n) * (Math.PI / 2);
        const [cx, cy] = [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ][q];
        p.push([
          cx * (h - r) + Math.cos(a) * r,
          cy * (h - r) + Math.sin(a) * r,
        ]);
      }
    return p;
  };
  return {
    body: part((s) => {
      // Three planks bent right round, with gaps between them.
      s.add(slab(corner(H - 0.05, 0.27, 3), 0.8), 0x4a2c14);
      for (const [z, w, seed] of [
        [-0.315, 0.27, 1],
        [0, 0.3, 2],
        [0.315, 0.27, 3],
      ])
        s.add(
          crease(slab(corner(H, 0.3), w, 0.03), 0.5),
          (c, x, y) =>
            c
              .set(0xc48a48)
              .multiplyScalar(
                0.8 + 0.4 * noise(seed * 5, Math.atan2(y, x) * 4, seed)
              ),
          [0, 0, z]
        );
      faces(s, (side) => {
        // A frame, a cross brace, and iron on it.
        round(s, 4, (i) =>
          s.add(
            beam(1.18, 0.2, 0.09),
            wood(0xd9a05a, i + side * 3 + 5),
            [0, 0.7, 0.455]
          )
        );
        for (const a of [1, -1])
          s.add(
            beam(1.62, 0.2, 0.07),
            wood(0xb87c3c, a + 9),
            [0, 0, a > 0 ? 0.45 : 0.435],
            1,
            [0, 0, (a * Math.PI) / 4]
          );
        round(s, 4, () => {
          s.add(nut(0.05, 0.05), 0x3a3f44, [0.4, 0.7, 0.49]);
          s.add(nut(0.05, 0.05), 0x3a3f44, [-0.4, 0.7, 0.49]);
        });
        s.add(
          drum(0.25, 0.22, 0.1, 8).rotateX(Math.PI / 2),
          0x4a5056,
          [0, 0, 0.44]
        );
        s.add(nut(0.11, 0.1), PAINT.trim, [0, 0, 0.46]);
      });
    }, finish),
  };
}

export const buildWheel: BuildWheel = {
  beach,
  monster,
  paddle,
  spinner,
  donut,
  melon,
  cookie,
  moon,
  flower,
  square,
  alloy: alloyWheel,
  mesh: meshWheel,
  dish: dishWheel,
  trail: trailWheel,
  wire: wireWheel,
};
