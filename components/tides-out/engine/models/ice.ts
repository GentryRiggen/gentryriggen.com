import { Color, type BufferGeometry } from "three";
import { FOOTPRINTS } from "@/lib/tides-out/landmarks";
import {
  arch,
  ball,
  beam,
  bend,
  blob,
  BRASS,
  crease,
  dice,
  drum,
  fade,
  fbm,
  hoop,
  IRON,
  lathe,
  limb,
  noise,
  patchy,
  rise,
  ridge,
  rock,
  rope,
  ROPE,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Model,
  type Slope,
  type Tint,
} from "./kit";
import { ICE, splinter } from "./props";

const MIX = new Color();
const SNOW = patchy(0xd8e8f2, 0xf8fcff, 4, 0.4);
/** Deep ice: bands of old blue in it, clear green low down, snow on top. */
const BERG: Tint = (c, x, y, z, nx, ny, nz) => {
  ICE(c, x * 0.5, y * 0.6, z * 0.5, nx, ny, nz);
  const band = noise(
    1,
    (y + 0.22 * x + 1.5 * noise(x * 0.1, 1, z * 0.1)) * 0.42,
    3
  );
  c.lerp(
    MIX.set(0x1f6fa8),
    0.6 * smooth(0.62, 0.78, band) * smooth(0.7, 0.3, ny)
  );
  c.lerp(MIX.set(0x2fa39a), 0.35 * smooth(7, 0, y) * smooth(0.6, 0.2, ny));
};

/** A penguin, standing, about 2 high, looking along +x. */
function penguin(s: Sculpt, at: At, size: number, yaw: number, lean = 0): void {
  s.within(
    at,
    [0, yaw, lean],
    () => {
      s.add(
        bend(ball(10, 8), (v) => {
          v.set(v.x * 0.6, 0.85 + v.y * 0.85, v.z * (0.64 - 0.08 * v.y));
        }),
        0x232b3c
      );
      s.add(ball(9, 7), 0xf6f3ea, [0.16, 0.8, 0], [0.5, 0.7, 0.48]);
      s.add(ball(9, 7), 0x232b3c, [0.04, 1.82, 0], 0.42);
      s.add(ball(6, 4), 0xf0921c, [0.5, 1.78, 0], [0.26, 0.09, 0.11]);
      s.add(ball(6, 4), 0xf2a92c, [0.12, 1.5, 0], [0.36, 0.12, 0.38]);
      for (const z of [-1, 1]) {
        s.add(ball(5, 4), 0xffffff, [0.36, 1.92, z * 0.19], 0.09);
        s.add(ball(4, 3), 0x101018, [0.42, 1.93, z * 0.2], 0.05);
        s.add(
          ball(6, 5),
          0x1c2332,
          [-0.02, 0.95, z * 0.66],
          [0.2, 0.55, 0.08],
          [z * -0.28, 0, 0]
        );
        s.add(ball(6, 4), 0xf0921c, [0.26, 0.05, z * 0.26], [0.34, 0.08, 0.2]);
      }
    },
    size
  );
}

/** Icicles under an edge, `n` of them from `a` to `b`. */
function icicles(
  s: Sculpt,
  a: At,
  b: At,
  n: number,
  long: number,
  seed: number
): void {
  const roll = dice(seed);
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.2 + 0.6 * roll()) / n;
    const h = long * (0.35 + 0.65 * roll());
    s.add(drum(0.02, 0.11 * h ** 0.6 + 0.05, h, 5), ICE, [
      a[0] + (b[0] - a[0]) * u,
      a[1] + (b[1] - a[1]) * u - h / 2 + 0.15,
      a[2] + (b[2] - a[2]) * u,
    ]);
  }
}
const drifts = (
  s: Sculpt,
  list: readonly [number, number, number, number, number][]
) => s.sand(0xe4f0f7, list);

/** A slope of ice up a ramp, broken off square below: `foot` is where its
 *  underside is at x along it, from its middle. */
export function slab(
  {
    long,
    wide,
    high,
    base = 0,
  }: Pick<Slope, "long" | "wide" | "high" | "base">,
  foot: (x: number) => number,
  seed: number
): BufferGeometry {
  const RING: readonly (readonly [number, number])[] = [
    [-1, 1],
    [-0.55, 1],
    [0, 1],
    [0.55, 1],
    [1, 1],
    [1.07, 0.55],
    [0.98, 0],
    [0.4, 0.02],
    [-0.4, 0.02],
    [-0.98, 0],
    [-1.07, 0.55],
  ];
  const n = RING.length;
  return sheet(
    (u, v) => {
      const i = Math.min(n, Math.max(0, u * n));
      const [p, q] = [RING[Math.floor(i) % n], RING[(Math.floor(i) + 1) % n]];
      const f = i - Math.floor(i);
      const [a, b] = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      // The first and last rows close its ends.
      const w = Math.max(0, Math.min(1, v * 1.12 - 0.06));
      const end = v < 0.03 || v > 0.97 ? 0.02 : 1;
      const x = (w - 0.5) * long;
      const top = base + high * rise(w);
      const low = Math.min(top - 0.6, foot(x));
      const chip =
        1.5 *
          (fbm(x * 0.32 + seed, b * 3, a > 0 ? 2 : 7) - 0.5) *
          (1 - 0.8 * b) +
        0.5 * (noise(x * 0.8, seed, a > 0 ? 1 : 5) - 0.5);
      const mid = (top + low) / 2;
      return [
        x +
          (end === 1
            ? 0.7 * (noise(a * 3, b * 3, seed + w) - 0.5) * (1 - b)
            : 0),
        mid + (low + (top - low) * b - mid) * end,
        (a * wide * 0.5 +
          (Math.abs(a) > 0.9 ? Math.sign(a) * (chip + 0.3) : 0)) *
          end,
      ];
    },
    n,
    18,
    { thick: 0, isLoop: true, angle: 0.35 }
  );
}

// ------------------------------------------------------------ the berg

/** Drives through along x: 20 clear and 12.5 high, blue all the way. */
export function icearch(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const PEAKS: readonly (readonly [number, number, number, number])[] = [
    [-6, -12, 17, 9],
    [9, 13, 11, 8],
    [-13, 15, 7, 6],
    [15, -14, 6, 7],
    [2, 2, 5, 9],
  ];
  s.add(
    bend(
      arch({
        half: 10.6,
        high: 13.2,
        outHalf: 23,
        outHigh: 26,
        deep: 19,
        round: 0.66,
        outRound: 0.62,
        nu: 36,
        nv: 36,
        angle: 0.34,
        isRoughOnTop: true,
        lump: (x, y, z) =>
          6.2 * Math.abs(fbm(x * 0.11 + 3, y * 0.1, z * 0.11) - 0.42) * 2 +
          1.3 * noise(x * 0.4, y * 0.35, z * 0.4) -
          0.6,
      }),
      (v) => {
        if (v.y < 15) return;
        const k = smooth(15, 23, v.y);
        for (const [x, z, h, r] of PEAKS)
          v.y +=
            k * h * Math.max(0, 1 - Math.hypot(v.x - x, v.z - z) / r) ** 1.2;
        v.y -= k * 3;
      }
    ),
    BERG
  );
  // Spurs at its foot, to break the wall.
  for (const [x, z, r, h, i] of [
    [-17, 24, 5, 13, 1],
    [14, 25, 5.6, 16, 2],
    [20, -22, 5, 12, 3],
    [-8, -26, 6, 17, 4],
    [-23, -17, 4, 9, 5],
  ])
    s.add(
      rock(i + 30, 4, 11),
      BERG,
      [x, h * 0.3, z],
      [r, h * 0.72, r * 0.9],
      [0, i, 0.1 * (i - 3)]
    );
  // Light comes down through it, and out of the walls.
  for (let i = 0; i < 12; i += 1) {
    const side = i % 2 ? 1 : -1;
    const x = -15.5 + i * 2.8;
    glow.add(
      crease(drum(0.5, 0.02, 2 + (i % 3) * 0.8, 5), 0.3),
      fade(-1, 0x3fb8e8, 1.4, 0xd8fbff),
      [x, 0.6, side * 11.2],
      1,
      [side * -0.35, i, 0.2 * Math.sin(i)]
    );
  }
  for (const x of [-19.4, 19.4])
    icicles(s, [x, 14.6, -8.5], [x, 14.6, 8.5], 13, 2.6, x + 40);
  // Somebody got here first.
  penguin(s, [23.5, 0, 13.6], 1.5, 0.3);
  penguin(s, [25.4, 0, 16], 1.25, -0.5);
  penguin(s, [22.4, 0, 17], 1, 0.9);
  penguin(s, [-24.5, 0, 12.8], 1.4, Math.PI);
  s.within([27, 0, 11.6], [0, 0.5, -0.12], () => {
    s.add(
      limb(
        [
          [0, -0.4, 0],
          [0, 5.4, 0],
        ],
        0.16,
        2,
        6
      ),
      0x7a5a3a
    );
    s.add(
      sheet(
        (u, v) => [u * 3.4, 5.2 - v * 2 * (1 - 0.3 * u), 0.3 * Math.sin(u * 5)],
        7,
        2,
        { thick: 0.08, angle: 1.2 }
      ),
      0xe2512e
    );
  });
  drifts(s, [
    [-20, -13, 7, 5, 2],
    [21, 14, 8, 6, 1],
    [0, 26, 12, 5, 2.2],
    [6, -26, 11, 5, 2],
    [-21, 15, 6, 5, 1.4],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.24, 0.42, 0.58], grain: 0.16 }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------- the frozen ship

const TIMBER = [0x6d4a30, 0x7f5838, 0x5c3e28];

export function frozenship(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const r = FOOTPRINTS.frozenship.ramps[0];
  // She lies along x in it, bow to +x, heeled over, looking out at you.
  const ship = (build: (to: Sculpt) => void) => {
    for (const to of [s, glow])
      to.within([0, 6, -11.5], [0.16, 0, 0.09], () => build(to));
  };
  const half = (u: number) =>
    5.6 *
    Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.45) / 0.55) ** 2.3)) *
    (0.82 + 0.18 * smooth(0, 0.3, u));
  const top = (u: number) =>
    9.5 + 3.4 * (2 * u - 0.86) ** 2 + (u < 0.24 ? 2.6 : 0);
  ship((to) => {
    if (to === glow) {
      for (const z of [-2.4, 0, 2.4])
        glow.add(ball(4, 2), 0xffb24a, [-17.9, 9.6, z], [0.2, 1.1, 0.85]);
      glow.add(ball(9, 7), 0xffc45a, [-17.4, 16.4, 0], 0.62);
      return;
    }
    for (const side of [-1, 1]) {
      s.add(
        sheet(
          (u, v) => {
            const t = side > 0 ? u : 1 - u;
            const y = v * top(t);
            return [
              -17.5 + 35 * t + 1.6 * v * smooth(0.7, 1, t),
              y,
              side *
                (half(t) * (0.8 + 0.2 * Math.sin(v * 2.4)) +
                  0.22 * ((v * 6) % 1)),
            ];
          },
          22,
          7,
          { thick: 0.35, angle: 0.5 }
        ),
        (c, x, y, z) =>
          c
            .set(TIMBER[Math.abs(Math.floor(y / 1.7)) % 3])
            .multiplyScalar(0.85 + 0.35 * noise(x, y * 3, z))
            .lerp(MIX.set(0xe6f4fb), 0.8 * smooth(6, 1.5, y))
      );
      for (const [y, hex] of [
        [0, 0xd8a13a],
        [-1.9, 0x1f7f8a],
      ] as const) {
        const pts: At[] = [];
        for (let i = 0; i <= 10; i += 1) {
          const t = i / 10;
          pts.push([
            -17.5 + 35 * t + 1.6 * smooth(0.7, 1, t),
            top(t) + y,
            side * (half(t) + 0.35),
          ]);
        }
        s.add(limb(pts, 0.32, 20, 4), hex);
      }
      for (let i = 0; i < 4; i += 1) {
        const t = 0.32 + i * 0.13;
        s.add(beam(1.5, 1.5, 0.3), 0x2a1c14, [
          -17.5 + 35 * t,
          7.2,
          side * (half(t) + 0.2),
        ]);
        s.add(
          drum(0.4, 0.46, 1.4, 8),
          IRON,
          [-17.5 + 35 * t, 7.2, side * (half(t) + 0.8)],
          1,
          [side * 1.57, 0, 0]
        );
      }
    }
    s.add(
      sheet(
        (u, v) => {
          const t = Math.min(0.995, u);
          return [
            -17.5 + 35 * t,
            Math.min(9.2, top(t) - 1),
            (0.5 - v) * 1.9 * half(t),
          ];
        },
        14,
        4,
        { thick: 0.3 }
      ),
      SNOW
    );
    s.add(beam(0.6, 13, 9.4), TIMBER[0], [-17.4, 7, 0]);
    s.add(beam(1, 0.6, 10), 0xd8a13a, [-17.5, 13.6, 0]);
    s.add(beam(1, 0.5, 9.6), 0xd8a13a, [-17.6, 7.9, 0]);
    s.add(drum(0.1, 0.1, 2.4, 5), IRON, [-17.4, 14.6, 0]);
    // Masts, and sails gone stiff as boards.
    for (const [x, high, wide] of [
      [-6, 21, 7],
      [6.5, 24, 8],
    ]) {
      s.add(
        limb(
          [
            [x, 6, 0],
            [x, 9 + high * 0.5, 0],
            [x - 0.6, 8 + high, 0],
          ],
          [0.62, 0.3],
          5,
          8
        ),
        0x8a6440
      );
      for (const [k, w] of [
        [0.94, 0.72],
        [0.52, 1],
      ]) {
        const y = 8 + high * k;
        s.add(
          limb(
            [
              [x + 0.6, y, -wide * w],
              [x + 0.6, y + 0.2, 0],
              [x + 0.6, y, wide * w],
            ],
            (u) => 0.32 - 0.2 * Math.abs(2 * u - 1),
            6,
            6
          ),
          0x7a5634
        );
        const drop = high * 0.35 * (k > 0.8 ? 1 : 0.8);
        s.add(
          sheet(
            (u, v) => [
              x + 0.9 + 2 * Math.sin(v * 2.7) * (1 - 0.6 * (2 * u - 1) ** 2),
              y - 0.2 - v * drop,
              (0.5 - u) * 2 * wide * w * (0.92 + 0.1 * v),
            ],
            9,
            6,
            {
              thick: 0.22,
              angle: 0.7,
              keep: (u, v) => noise(u * 5 + x, v * 4, k * 9) + 0.35 * v < 0.98,
            }
          ),
          (c, px, py, pz) =>
            c
              .set(0xdfe9ec)
              .lerp(
                MIX.set(k > 0.8 ? 0xc9452e : 0xf6f2e4),
                0.75 * smooth(0.3, 0.6, noise(px, py * 0.4, pz * 0.4))
              )
        );
        icicles(
          s,
          [x + 0.6, y - 0.2, -wide * w * 0.95],
          [x + 0.6, y - 0.2, wide * w * 0.95],
          9,
          1.9,
          Math.round(x + k * 20 + 50)
        );
      }
      for (const z of [-1, 1])
        s.add(
          rope(
            [
              [x - 0.4, 7 + high, 0],
              [x - 1, 9 + high * 0.4, z * 3.4],
              [x - 1.2, 10, z * 5.4],
            ],
            0.11,
            8
          ),
          ROPE
        );
    }
    s.add(
      limb(
        [
          [15, 11.4, 0],
          [21, 14.4, 0],
          [25, 16, 0],
        ],
        [0.6, 0.25],
        5,
        7
      ),
      0x8a6440
    );
    s.add(
      rope(
        [
          [24.6, 15.8, 0],
          [15, 23, 0],
          [5.9, 31, 0],
        ],
        0.11,
        8
      ),
      ROPE
    );
    icicles(s, [16, 11.4, 0], [24, 15, 0], 8, 2.2, 3);
    icicles(s, [-15, 11, 5.6], [10, 9.6, 5.9], 18, 2.4, 9);
    // Her figurehead has been given a scarf.
    penguin(s, [18.4, 7.4, 0], 1.9, 0, -0.35);
    s.add(hoop(0.72, 0.3, 14, 6), 0xd2342a, [19.3, 10, 0], 1, [
      Math.PI / 2,
      0.3,
      0,
    ]);
    s.add(
      strap(
        [
          [0, 0, 0],
          [-0.8, 0.2, 0.3],
          [-2, 0, 0.6],
          [-3, 0.5, 0.8],
        ],
        () => 0.35,
        7,
        0.08,
        0.2
      ),
      0xd2342a,
      [19, 10, 0.6]
    );
    // And the lookout is still on duty.
    s.add(
      lathe(
        [
          [0.6, -0.8],
          [1.2, 0],
          [1.3, 1.3],
          [1.1, 1.3],
          [1, 0.2],
          [0, 0.2],
        ],
        10
      ),
      0x7a5634,
      [6, 27.6, 0]
    );
    penguin(s, [6, 28, 0], 1.25, -0.6);
    s.add(
      limb(
        [
          [6.6, 30.4, -0.5],
          [8.2, 30.7, -1.5],
        ],
        [0.12, 0.2],
        2,
        6
      ),
      BRASS
    );
  });
  // The ice that has her.
  s.add(
    rock(17, 9, 15, 0.16),
    BERG,
    [0, 2.4, -11.6],
    [21, 9.6, 9.6],
    [0.04, 0.1, 0]
  );
  s.add(rock(8, 5, 12, 0.2), BERG, [-16, 2, -13], [8, 9, 8]);
  s.add(rock(5, 5, 12, 0.2), BERG, [15, 1, -14], [8, 8, 8]);
  s.within([r.x, 0, r.z], [0, -r.yaw, 0], () => {
    s.add(
      ridge(r, {
        seed: 6,
        flare: 0.22,
        rough: 1.8,
        nu: 24,
        nv: 16,
        angle: 0.34,
      }),
      BERG
    );
    s.add(
      sheet(
        (u, v) => [
          (u - 0.5) * r.long,
          r.high * rise(u) + 0.12 - (Math.abs(v - 0.5) > 0.45 ? 0.35 : 0),
          (0.5 - v) * (12.4 + 1.6 * Math.sin(u * 13)),
        ],
        16,
        6,
        { thick: 0, angle: 1 }
      ),
      SNOW
    );
  });
  for (const [x, z, h, a] of [
    [-24, -6, 7, 1],
    [22, -4, 6, 2],
    [-9, -22, 6, 3],
    [8, -22.5, 7, 4],
    [21.5, 22, 4, 5],
  ])
    s.add(splinter(h, h * 0.24, a), ICE, [x, -0.4, z], 1, [
      0.16 * Math.sin(a * 2),
      a,
      0.2 * Math.cos(a),
    ]);
  penguin(s, [-24, 0, 4], 1.4, 0.6);
  penguin(s, [-26, 0, 6.6], 1.2, -0.3);
  drifts(s, [
    [-20, 0, 6, 4, 1.4],
    [6, 19.6, 10, 3, 1.2],
    [23, -10, 5, 6, 1.6],
    [-6, -22, 12, 4, 1.6],
  ]);
  return {
    body: s.done({ cell: 0.95, shade: [0.24, 0.36, 0.5], grain: 0.18 }),
    glow: glow.bare(),
  };
}

// -------------------------------------------------------- the ice steps

/** A gate's flag at the edge of the run. */
function flag(s: Sculpt, at: At, hex: number, lean = 0): void {
  s.within(at, [lean, 0.4, 0], () => {
    s.add(
      limb(
        [
          [0, -0.6, 0],
          [0, 4.2, 0],
        ],
        0.13,
        2,
        5
      ),
      0xf2ead8
    );
    s.add(
      sheet(
        (u, v) => [
          -u * 2.4,
          4.1 - v * 1.5 * (1 - 0.75 * u) - 0.5 * u,
          0.28 * Math.sin(u * 5),
        ],
        5,
        2,
        { thick: 0.07, angle: 1.2 }
      ),
      hex
    );
  });
}

export function icesteps(): Model {
  const s = new Sculpt();
  const [one, two, three] = FOOTPRINTS.icesteps.ramps;
  const lay = (r: Slope, foot: (x: number) => number, seed: number) =>
    s.within([r.x, 0, r.z], [0, -r.yaw, 0], () => {
      s.add(slab(r, foot, seed), BERG);
      s.add(
        sheet(
          (u, v) => [
            (u - 0.5) * r.long * 0.98,
            (r.base ?? 0) +
              r.high * rise(u) +
              0.14 -
              (Math.abs(v - 0.5) > 0.45 ? 0.4 : 0),
            (0.5 - v) * (r.wide - 2.6 + 1.2 * Math.sin(u * 11 + seed)),
          ],
          14,
          6,
          { thick: 0, angle: 1 }
        ),
        SNOW
      );
      for (const u of [0.12, 0.5, 0.9])
        for (const z of [-1, 1])
          flag(
            s,
            [
              (u - 0.5) * r.long,
              (r.base ?? 0) + r.high * rise(u),
              z * (r.wide / 2 - 0.2),
            ],
            z > 0 ? 0xe2512e : 0x2461b0,
            z * 0.12
          );
    });
  lay(one, () => -1.4, 3);
  // Its far half hangs over, on one stump of ice.
  lay(two, (x) => -1.4 + 11.4 * smooth(-3, 1.5, x) + 0.16 * Math.max(0, x), 8);
  lay(three, () => -1.4, 5);
  s.add(
    bend(rock(12, 5, 11), (v) => {
      const k = 1 - 0.28 * Math.max(0, 1 - Math.abs(v.y - 0.1) * 1.6);
      v.x *= k;
      v.z *= k;
    }),
    BERG,
    [13, 4.4, -8],
    [5, 6.8, 7]
  );
  icicles(s, [7, 9.2, 0.3], [19.6, 11, 0.3], 13, 3, 4);
  icicles(s, [7, 9.2, -16.3], [19.6, 11, -16.3], 13, 3, 7);
  icicles(s, [20.2, 11.4, -15], [20.2, 11.4, -1], 11, 2.6, 5);
  for (const [x, z, k, i] of [
    [-6, 4.6, 3, 1],
    [23, 6.5, 2.2, 2],
    [-20, 5, 2.6, 3],
    [18, 27, 2.6, 4],
    [-13, 29.4, 2.2, 5],
    [-31, -18, 2.2, 6],
    [25, -22.5, 3, 7],
  ])
    s.add(
      rock(i + 50, 3, 9),
      BERG,
      [x, k * 0.35, z],
      [k * 1.2, k, k],
      [0.2, i, 0.2]
    );
  for (const [x, z, h, a] of [
    [-9, -19, 8, 1],
    [20, -23, 7, 2],
    [-4, 27.6, 5, 3],
    [17, 8, 5, 4],
  ]) {
    s.add(splinter(h, h * 0.23, a), ICE, [x, -0.4, z], 1, [
      0.18 * Math.sin(a * 3),
      a,
      0.2 * Math.cos(a),
    ]);
    s.add(
      splinter(h * 0.6, h * 0.17, a + 5),
      ICE,
      [x + 1.3, -0.4, z + 0.8],
      1,
      [0.3, a, -0.3]
    );
  }
  // The judges.
  for (const [x, z, hex, k] of [
    [23, -4, 0x2461b0, 1.5],
    [24, -7.4, 0xe2512e, 1.35],
    [23.4, -10.6, 0xe8b02a, 1.45],
  ] as const) {
    penguin(s, [x + 2, 0, z + 12], k, 2.6);
    s.within([x + 0.6, 3.2 * k * 0.9, z + 12.7], [0, 2.6, 0], () =>
      s.add(beam(0.12, 1.5, 1.5), hex)
    );
    s.add(
      limb(
        [
          [x + 1, 1.2 * k, z + 12.6],
          [x + 0.6, 2.7 * k, z + 12.7],
        ],
        0.09,
        2,
        5
      ),
      0x8a6440
    );
  }
  drifts(s, [
    [-33, -8, 4, 8, 0.4],
    [15.6, 18, 3, 8, 0.4],
    [-12, 1.6, 8, 3, 1.2],
    [4, 10, 9, 3, 1],
    [-8, -17.6, 10, 3, 1.2],
  ]);
  return {
    body: s.done({ cell: 0.9, shade: [0.24, 0.42, 0.58], grain: 0.16 }),
  };
}

// --------------------------------------------------------- the snowman

/** Somebody had a whole sea of snow, and a scrapyard. */
export function snowman(): Model {
  const s = new Sculpt();
  const lump = (seed: number, y: number, r: number, x = 0) =>
    s.add(blob(seed, 9, 0.09, 0.5), SNOW, [x, y, 0], [r, r * 0.94, r]);
  lump(3, 6.8, 9);
  lump(5, 16.9, 6.5, 0.2);
  lump(8, 24.6, 4.7, 0.5);
  // Eyes: two tyres. Nose: a road cone, or a buoy. Smile: mussels.
  for (const z of [-1, 1]) {
    s.within([4.5, 25.9, z * 1.75], [0, -z * 0.42, 0.14], () => {
      s.add(hoop(0.72, 0.36, 16, 7), 0x1c1e22, [0, 0, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      s.add(ball(9, 5), 0x59636b, [-0.05, 0, 0], [0.2, 0.5, 0.5]);
      for (let i = 0; i < 5; i += 1)
        s.add(
          ball(4, 3),
          0xc9d2d6,
          [0.14, 0.3 * Math.cos(i * 1.257), 0.3 * Math.sin(i * 1.257)],
          0.07
        );
    });
    s.add(beam(0.4, 0.42, 1.9), 0x3a2c22, [4.5, 27.75, z * 1.8], 1, [
      z * 0.26,
      -z * 0.4,
      0.1,
    ]);
  }
  s.within([4.9, 24.5, 0], [0, 0.1, -Math.PI / 2 + 0.1], () => {
    s.add(
      crease(
        lathe(
          [
            [1.1, -0.6],
            [1.05, 0],
            [0.86, 1],
            [0.66, 2.05],
            [0.46, 3.1],
            [0.26, 4.1],
            [0, 4.4],
          ],
          14
        ),
        0.6
      ),
      (c, _x, y) => c.set(y > 1.1 && y < 2.1 ? 0xf6f0e2 : 0xf0651a)
    );
    s.add(hoop(1.2, 0.3, 14, 5), 0xf0651a, [0, -0.2, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 6 - 0.5) * 1.35;
    s.add(
      ball(7, 5),
      0x2a3350,
      [
        0.5 + 4.55 * Math.cos(a),
        22.7 + 1.5 * (a / 0.67) ** 2 * 0.55,
        4.5 * Math.sin(a),
      ],
      [0.3, 0.34, 0.52],
      [a, -a, 0]
    );
  }
  // His hat was a funnel once; there is still something in it.
  s.within([0.1, 28.2, 0], [0.1, 0, 0.16], () => {
    s.add(
      lathe(
        [
          [5, 0],
          [5.1, 0.35],
          [3.3, 0.7],
          [3, 1],
          [2.9, 6.6],
          [3.15, 6.7],
          [3.15, 7.1],
          [2.6, 7.1],
          [2.5, 5.6],
          [0, 5.6],
        ],
        26
      ),
      (c, _x, y) =>
        c.set(
          y > 5.2
            ? 0x1f2226
            : y > 3.9
              ? 0xf2ead6
              : y > 0.8
                ? 0xc9402a
                : 0x24272c
        )
    );
    s.add(hoop(3.05, 0.3, 24, 5), 0xd8a13a, [0, 1.3, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.add(
      limb(
        [
          [-2.7, 1.2, 1.6],
          [-3.4, 3, 2],
          [-3.4, 6.4, 2],
        ],
        0.3,
        6,
        6
      ),
      BRASS
    );
  });
  penguin(s, [-0.7, 34.1, 0.3], 1.25, 0.2);
  // A scarf made of all the flags there were.
  const SCARF = [0xe2512e, 0xf4ead2, 0x1f8a92, 0xe8b02a];
  s.add(
    hoop(4.25, 0.95, 32, 8),
    (c, x, y) =>
      c.set(SCARF[Math.floor((Math.atan2(y, x) / Math.PI) * 6 + 24) % 4]),
    [0.3, 21.2, 0],
    [1, 1, 0.8],
    [Math.PI / 2, 0.05, 0]
  );
  s.add(
    strap(
      [
        [0, 0, 0],
        [1.4, -2.4, 0.2],
        [1.7, -5.4, -0.2],
        [2.6, -8.4, 0.2],
      ],
      () => 1.25,
      14,
      0.2,
      0.12
    ),
    (c, _x, y) => c.set(SCARF[Math.floor((y + 40) / 1.35) % 4]),
    [4.4, 21, 2.1],
    1,
    [0, -0.35, 0]
  );
  // Buttons off the wrecks: life rings.
  for (const [y, r] of [
    [18.6, 6.1],
    [15.6, 6.6],
    [9.4, 8.8],
  ]) {
    s.within(
      [r + (y < 12 ? 0 : 0.2), y, 0],
      [0, 0, y > 17 ? 0.28 : y > 12 ? -0.16 : 0.22],
      () =>
        s.add(
          hoop(0.92, 0.36, 20, 7),
          (c, x, z) =>
            c.set(
              Math.floor((Math.atan2(z, x) / Math.PI) * 4 + 8.5) % 2
                ? 0xf6f0e2
                : 0xe2512e
            ),
          [0, 0, 0],
          1,
          [0, Math.PI / 2, 0]
        )
    );
  }
  // Oars for arms: one says hello.
  const oar = (at: At, turn: At) =>
    s.within(at, turn, () => {
      s.add(
        limb(
          [
            [-2, 0, 0],
            [9, 0, 0],
          ],
          0.36,
          2,
          8
        ),
        0x9a6a3c
      );
      s.add(
        sheet(
          (u, v) => {
            const w = 1.15 * Math.sin(Math.PI * Math.min(0.97, 0.2 + 0.75 * v));
            return [8.4 + v * 5, 0.16, (0.5 - u) * 2 * w];
          },
          4,
          6,
          { thick: 0.32, angle: 0.8 }
        ),
        (c, x) => c.set(x > 11.4 ? 0xe2512e : 0xc08a50)
      );
      s.add(hoop(0.42, 0.14, 10, 5), IRON, [6.6, 0, 0], 1, [0, Math.PI / 2, 0]);
    });
  s.within([0, 18, 0], [0, 0, 0], () => {
    oar([0.6, 0.4, 4.2], [0.2, -Math.PI / 2 + 0.25, 0.75]);
    oar([0.6, 0.2, -4.2], [0, Math.PI / 2 - 0.35, -0.42]);
  });
  // The one he was practising on.
  s.within([11.4, 0, 6.6], [0, 0.4, 0], () => {
    for (const [y, r] of [
      [0.9, 1.1],
      [2.3, 0.78],
      [3.35, 0.55],
    ])
      s.add(blob(Math.round(y * 9), 3, 0.08), SNOW, [0, y, 0], r);
    s.add(
      lathe(
        [
          [0.62, 0.8],
          [0.45, 0],
          [0, 0],
        ].reverse() as [number, number][],
        9
      ),
      0xc9402a,
      [0, 3.75, 0]
    );
    s.add(
      drum(0.13, 0.01, 0.6, 6),
      0xf0651a,
      [0.75, 3.35, 0],
      1,
      [0, 0, -1.57]
    );
    for (const z of [-0.2, 0.2])
      s.add(ball(5, 4), 0x16181c, [0.5, 3.55, z], 0.09);
  });
  // What was left over.
  drifts(s, [
    [0, 0, 12.6, 12, 2.2],
    [-7, 8, 6, 5, 1.8],
    [8, -8, 5, 5, 1.4],
  ]);
  for (const [x, z, r] of [
    [-9.6, -7, 1.7],
    [-11.4, 1.6, 1.2],
    [3, -11.4, 1.3],
    [9.4, 9.8, 0.9],
  ])
    s.add(blob(x + 20, 3, 0.12), SNOW, [x, r * 0.7, z], r);
  s.within([-9.4, 0, 6.6], [0.25, 0.5, -0.3], () => {
    s.add(
      limb(
        [
          [0, -0.5, 0],
          [0, 6.2, 0],
        ],
        0.2,
        2,
        6
      ),
      0x9a6a3c
    );
    s.add(
      sheet(
        (u, v) => [(u - 0.5) * 2.4, 6 + v * 3, 0.45 * Math.sin(u * Math.PI)],
        5,
        3,
        { thick: 0.16 }
      ),
      0x7c868c
    );
  });
  return { body: s.done({ cell: 0.8, shade: [0.42, 0.55, 0.7], grain: 0.12 }) };
}
