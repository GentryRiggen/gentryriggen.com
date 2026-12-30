import { Color, Vector3, type BufferGeometry } from "three";
import { FOOTPRINTS } from "@/lib/tides-out/landmarks";
import {
  arch,
  ball,
  bend,
  BRASS,
  chain,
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
  ridge,
  rise,
  rock,
  SAND,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Model,
  type Tint,
} from "./kit";
import { BASALT, column, LAVA } from "./props";

const MIX = new Color();
/** Black rock, burnt red and dusted with sulphur where it is hot. */
const CINDER: Tint = (c, x, y, z, _nx, ny) => {
  c.set(0x37302f).lerp(
    MIX.set(0x5d4a45),
    smooth(0.35, 0.7, fbm(x / 4, y / 4, z / 4))
  );
  c.lerp(
    MIX.set(0x8a3a1e),
    0.75 * smooth(0.6, 0.78, fbm(x / 3 + 9, y / 5, z / 3))
  );
  c.lerp(
    MIX.set(0xcf9a2a),
    0.6 * smooth(0.66, 0.8, fbm(x / 2.5, y / 2.5 + 7, z / 2.5) + 0.1 * ny)
  );
};

/** Fire showing through a crack, lying on the rock at `at`. */
function crack(
  glow: Sculpt,
  at: At,
  up: Vector3,
  size: number,
  roll: () => number
): void {
  const pts: At[] = [];
  let x = 0;
  for (let i = 0; i <= 4; i += 1) {
    pts.push([x, 0.02, (i / 4 - 0.5) * size]);
    x += (i % 2 ? -1 : 1) * size * (0.1 + 0.16 * roll());
  }
  glow.stand(
    limb(pts, (u) => 0.075 * size ** 0.7 * (1.05 - Math.abs(2 * u - 1)), 5, 4),
    LAVA,
    at,
    up,
    1,
    roll() * 6
  );
}

/** White tubes with red plumes, crowded round the warm water. */
function worms(
  s: Sculpt,
  x: number,
  z: number,
  n: number,
  seed: number,
  size = 1
): void {
  const roll = dice(seed);
  for (let i = 0; i < n; i += 1) {
    const a = i * 2.4;
    const r = 0.55 * Math.sqrt(i) * size;
    const tall = (2 + 2.4 * roll()) * size;
    const top: At = [
      x + Math.cos(a) * (r + 0.6 * size),
      tall,
      z + Math.sin(a) * (r + 0.6 * size),
    ];
    s.add(
      limb(
        [
          [x + Math.cos(a) * r, -0.3, z + Math.sin(a) * r],
          [x + Math.cos(a) * r, tall * 0.55, z + Math.sin(a) * r],
          top,
        ],
        [0.24 * size, 0.3 * size],
        4,
        5
      ),
      0xe6dcc6
    );
    s.add(
      lathe(
        [
          [0.18, 0],
          [0.42, 0.5],
          [0.3, 1.05],
          [0, 1.3],
        ],
        5
      ),
      fade(0, 0x8c0f1a, 1.2, 0xf0442e),
      top,
      size,
      [0.25 * Math.sin(a), 0, -0.25 * Math.cos(a)]
    );
  }
}

// ------------------------------------------------------------- geyser

/** From the foot in to the hole: how far out, how high. Under 1.5 all over,
 *  so it is driven straight up. */
const TERRACES: readonly (readonly [number, number])[] = [
  [9.7, -0.5],
  [9.3, 0.12],
  [8.8, 0.34],
  [7.7, 0.27],
  [7.4, 0.62],
  [6.4, 0.55],
  [6.1, 0.9],
  [5.2, 0.84],
  [4.9, 1.2],
  [3.9, 1.14],
  [3.5, 1.42],
  [3, 1.44],
  [2.6, 1.1],
  [2.4, 0.2],
  [2.3, -1.6],
];

export function geyser(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const nv = TERRACES.length - 1;
  s.add(
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const i = Math.min(nv - 1, Math.max(0, Math.floor(v * nv)));
        const k = v * nv - i;
        const [p, q] = [TERRACES[i], TERRACES[i + 1]];
        const r = p[0] + (q[0] - p[0]) * k;
        const y = p[1] + (q[1] - p[1]) * k;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const f =
          1 +
          (0.34 * (noise(c * 1.7 + 4, d * 1.7, i * 0.25) - 0.5) +
            0.12 * (noise(c * 6, d * 6, i) - 0.5)) *
            smooth(2.4, 5, r);
        return [c * r * f, y, -d * r * f];
      },
      46,
      nv,
      { thick: 0, isLoop: true, angle: 0.5 }
    ),
    (c, x, y, z, _nx, ny) => {
      const r = Math.hypot(x, z);
      const k = noise(x * 0.8, 1, z * 0.8);
      // Rims pale, steps orange, the flats still wet and green.
      c.set(0xc46a22).lerp(MIX.set(0xe8b23a), k);
      c.lerp(
        MIX.set(0xf4e6c2),
        0.85 * smooth(0.8, 0.25, ny) + 0.5 * smooth(1.25, 1.4, y)
      );
      c.lerp(
        MIX.set(0x2f9a8a),
        0.8 *
          smooth(0.93, 0.995, ny) *
          smooth(0.35, 0.6, noise(x * 0.5 + 3, 4, z * 0.5)) *
          smooth(3.6, 4.6, r)
      );
      c.lerp(MIX.set(0x3a1e18), smooth(3, 2.4, r));
    }
  );
  glow.add(
    ball(14, 6),
    (c, x, _y, z) =>
      c
        .set(0xff7a1e)
        .lerp(MIX.set(0xffe08a), smooth(1.9, 0.3, Math.hypot(x, z))),
    [0, 0.15, 0],
    [2.6, 0.4, 2.6]
  );
  // Little spouts, all under a wheel's height.
  for (const [a, r, h] of [
    [0.6, 4.7, 0.5],
    [2.4, 6.3, 0.62],
    [3.9, 5, 0.45],
    [5.2, 7.2, 0.75],
    [1.5, 8.2, 0.8],
  ])
    s.add(
      lathe(
        [
          [0.62, -0.2],
          [0.42, 0.45 * h],
          [0.26, h],
          [0.14, h],
          [0.1, h * 0.6],
          [0, h * 0.55],
        ],
        8
      ),
      patchy(0xd99a34, 0xf2e2b8, 0.5),
      [Math.cos(a) * r, 0.6 * smooth(9, 5, r) + 0.15, Math.sin(a) * r]
    );
  for (let i = 0; i < 9; i += 1)
    s.add(
      rock(i + 60, 2, 9),
      CINDER,
      [Math.cos(i * 0.72) * 10.4, 0.05, Math.sin(i * 0.72) * 10.4],
      [0.7 + 0.3 * (i % 3), 0.5, 0.8]
    );
  return {
    body: s.done({ cell: 0.45, shade: [0.4, 0.25, 0.2] }),
    glow: glow.bare(),
  };
}
// --------------------------------------------------------- the smokers

function chimney(
  s: Sculpt,
  glow: Sculpt,
  [x, z, r, high]: readonly [number, number, number, number],
  seed: number,
  lean: number
): void {
  s.within([x, 0, z], [0, seed, 0], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          // Up the outside, over the lip, and down inside.
          const t = Math.min(1, v / 0.9);
          const inside = Math.max(0, (v - 0.9) / 0.1);
          const y = t * high - inside * 2.4 - 1;
          const [c, d] = [Math.cos(a), Math.sin(a)];
          const flute = 0.13 * Math.sin(a * 7 + 4 * noise(t * 5, seed, 1));
          const ledge =
            0.24 * smooth(0.55, 0.8, noise(t * high * 0.32, seed * 3, 5));
          const f =
            (1 - 0.5 * t ** 0.7 + 0.14 * smooth(0.8, 1, t)) *
            (0.78 +
              0.3 * fbm(c * 1.6 + seed, t * high * 0.22, d * 1.6) +
              flute * 0.7 +
              ledge) *
            (1 - 0.42 * inside);
          return [
            c * r * f + lean * high * t * t,
            y + 0.8 * noise(c * 2, d * 2, seed) * t,
            -d * r * f,
          ];
        },
        26,
        Math.round(high * 0.85) + 4,
        { thick: 0, isLoop: true, angle: 0.6 }
      ),
      (c, px, y, pz, nx, ny, nz) => {
        CINDER(c, px, y, pz, nx, ny, nz);
        c.lerp(
          MIX.set(0xe8d6b0),
          0.7 * smooth(high - 4, high, y + noise(px, y, pz))
        );
      }
    );
    glow.within([x, 0, z], [0, seed, 0], () =>
      glow.add(
        ball(12, 5),
        (c, px, _y, pz) =>
          c
            .set(0xff5a14)
            .lerp(MIX.set(0xffd870), smooth(r * 0.4, 0, Math.hypot(px, pz))),
        [lean * high, high - 2.6, 0],
        [r * 0.44, 0.6, r * 0.44]
      )
    );
  });
}

export function smokerstack(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(5);
  chimney(s, glow, [0, 0, 8, 34], 1, 0.05);
  chimney(s, glow, [9, 6, 4.4, 20], 2.6, 0.06);
  chimney(s, glow, [-7, 9, 3.6, 12.4], 4.2, 0);
  s.scatter(
    34,
    8,
    (p, up) => p.y > 1.2 && up.y < 0.75 && Math.hypot(p.x + 7, p.z - 9) > 2.6,
    (p, up, r) => crack(glow, p, up, 1.6 + 2.4 * r(), r)
  );
  // Side vents, like organ pipes gone soft.
  for (const [a, y, h, r] of [
    [2.2, 9, 7, 1.1],
    [3.1, 15, 6, 0.9],
    [5.4, 12, 6.5, 1],
    [0.6, 19, 5, 0.8],
    [4.4, 6, 5, 1.1],
  ]) {
    const at = (d: number, yy: number): At => [
      Math.cos(a) * d + 0.05 * y,
      yy,
      Math.sin(a) * d,
    ];
    const far = 7.6 - 0.12 * y;
    s.add(
      limb(
        [
          at(far - 3, y - 2.5),
          at(far, y - 0.6),
          at(far + 0.5, y + h * 0.5),
          at(far + 0.2, y + h),
        ],
        (u) => r * (1.15 - 0.45 * u + 0.12 * Math.sin(u * 17)),
        9,
        8
      ),
      CINDER
    );
    const top = at(far + 0.2, y + h);
    s.add(hoop(r * 0.66, r * 0.24, 9, 5), 0xe0cda4, top, 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    glow.add(ball(8, 4), 0xff9a30, top, [r * 0.62, 0.16, r * 0.62]);
  }
  // Breakfast. Nobody has come back for it.
  s.within([-7, 12.9, 9], [0.04, 2.2, -0.05], () => {
    s.add(
      lathe(
        [
          [0, 0],
          [2.7, 0],
          [3.2, 0.85],
          [3, 0.85],
          [2.6, 0.22],
          [0, 0.22],
        ],
        22,
        0.4
      ),
      0x2a2d31
    );
    s.add(
      limb(
        [
          [3, 0.75, 0],
          [4.4, 1.1, 0],
          [6.6, 1.2, 0],
        ],
        [0.28, 0.38],
        5,
        7
      ),
      IRON
    );
    s.add(hoop(0.3, 0.1, 9, 5), IRON, [6.9, 1.2, 0], 1, [Math.PI / 2, 0, 0]);
    s.add(
      bend(ball(18, 5), (v) => {
        const a = Math.atan2(v.z, v.x);
        const k = 1 + 0.22 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5);
        v.set(v.x * 1.75 * k, Math.max(-0.2, v.y) * 0.2, v.z * 1.75 * k);
      }),
      0xfbf6e8,
      [-0.1, 0.32, 0.1]
    );
    s.add(ball(12, 7), 0xffb21c, [0.2, 0.5, -0.1], [0.78, 0.42, 0.78]);
    s.add(
      limb(
        [
          [-1.9, 0.4, -1],
          [-1.4, 0.55, -0.4],
          [-1.9, 0.45, 0.3],
          [-1.5, 0.55, 0.9],
        ],
        0.24,
        8,
        6
      ),
      0xb8452a
    );
  });
  worms(s, 6.5, -6.6, 13, 3, 1.15);
  worms(s, -8.5, -3.5, 9, 6, 0.95);
  worms(s, 2.5, 9.6, 8, 9, 0.85);
  for (let i = 0; i < 11; i += 1) {
    const a = i * 0.57 + 0.2;
    const r = 1.2 + 1.4 * roll();
    s.add(
      rock(i + 80, 2, 10),
      CINDER,
      [
        Math.cos(a) * (9.4 + 1.6 * roll()),
        r * 0.25,
        Math.sin(a) * (9.4 + 1.6 * roll()) + 1.5,
      ],
      [r, r * 0.8, r],
      [0, i, 0]
    );
  }
  s.sand(SAND.smokers, [
    [0, -9, 8, 4, 1.4],
    [12, 9, 5, 4, 1.2],
    [-9, 11, 4, 4, 1],
    [-9, 2, 4, 5, 1.1],
  ]);
  return {
    body: s.done({ cell: 0.85, shade: [0.3, 0.2, 0.2] }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------------- basalt

const STEM =
  (seed: number): Tint =>
  (c, x, y, z, nx, ny, nz) => {
    BASALT(c, x + seed * 3, y * 0.4, z, nx, ny, nz);
    // Joints across it, paler tops, soot at the foot.
    c.multiplyScalar((0.82 + 0.36 * noise(seed, 3, 1)) * (ny > 0.8 ? 1.5 : 1));
    c.lerp(
      MIX.set(0x7d5a48),
      0.35 * smooth(0.55, 0.75, noise(seed * 1.3, y * 0.2, 6))
    );
  };

/** Drives through along x: 20 clear, and 14 under what lies across. */
export function basaltgate(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(19);
  const R = 1.62;
  let seed = 0;
  for (const side of [-1, 1])
    for (let j = 0; j < 4; j += 1)
      for (let i = -4; i <= 4; i += 1) {
        const x = (i + (j % 2) * 0.5) * R * 1.76;
        const z = side * (12 + j * R * 1.53);
        const out = Math.hypot(x / 12, (Math.abs(z) - 13.6) / 8);
        if (out > 1.02) continue;
        seed += 1;
        const isSeat = Math.abs(x) < 4.6 && j < 3;
        const full = side < 0 ? 26 : 22;
        const high = isSeat
          ? 15.2 - (j === 0 ? 0 : 0.4 * j)
          : full *
              (1.04 - 0.62 * out ** 2) *
              (0.8 + 0.3 * noise(i * 1.7, j * 1.9, side * 3)) -
            (j === 0 && Math.abs(x) > 9 ? 8 : 0);
        s.add(
          jointed(high + 1, R, 0.16 * (roll() - 0.5), seed),
          STEM(seed),
          [x, -1, z],
          1,
          [0, Math.PI / 6 + 0.04 * (roll() - 0.5), 0]
        );
      }
  // A bundle of them fell across the top and stayed.
  for (const [y, dx, from, to] of [
    [16.6, -3, -17.5, 14],
    [16.6, 0, -15.5, 18.5],
    [16.6, 3, -18.5, 16],
    [19.1, -1.5, -14, 13.5],
    [19.1, 1.5, -16.5, 15],
    [21.5, 0.1, -9, 10.5],
  ]) {
    seed += 1;
    s.within([dx, y, from], [Math.PI / 2, 0, 0], () =>
      s.add(
        jointed(to - from, R, 0.14 * (roll() - 0.5), seed),
        STEM(seed),
        [0, 0, 0],
        1,
        [0, 0, 0]
      )
    );
  }
  // Somebody hung a lamp in it.
  chain(
    s,
    [
      [0, 15.6, 0],
      [0, 14.4, 0],
    ],
    0.7,
    IRON,
    4,
    7
  );
  s.within([0, 11.7, 0], [0, 0.3, 0], () => {
    s.add(
      lathe(
        [
          [1, 0],
          [1, 0.3],
          [0.7, 0.4],
        ],
        8
      ),
      BRASS
    );
    s.add(
      lathe(
        [
          [0.8, 1.9],
          [1.2, 2],
          [0.3, 2.8],
          [0, 2.8],
        ],
        8
      ),
      BRASS
    );
    for (let i = 0; i < 4; i += 1)
      s.add(drum(0.09, 0.09, 1.7, 5), BRASS, [
        Math.cos(i * 1.57) * 0.8,
        1.15,
        Math.sin(i * 1.57) * 0.8,
      ]);
  });
  glow.add(
    drum(0.56, 0.62, 1.5, 9),
    (c, _x, y) => c.set(0xff8a2a).lerp(MIX.set(0xffe9a8), smooth(-0.7, 0.4, y)),
    [0, 12.85, 0]
  );
  // Broken ones about, and the fire below them.
  for (const [x, z, long, t] of [
    [-15, 13, 6.5, 0.5],
    [16, -13.6, 7.5, 2],
    [13.4, 19, 5, 1.2],
    [-14, -21, 6, -0.4],
  ]) {
    seed += 1;
    s.within([x, R * 0.72, z], [0, t, 0], () =>
      s.add(
        jointed(long, R * 0.95, 0.2, seed),
        STEM(seed),
        [-long / 2, 0, 0],
        1,
        [Math.PI / 6, 0, -Math.PI / 2]
      )
    );
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i += 1) {
      const x = -10.5 + i * 3.5;
      glow.add(
        limb(
          [
            [x - 1.6, 0.08, side * (10.7 - 0.3 * (i % 2))],
            [x, 0.12, side * (10.2 + 0.4 * (i % 3))],
            [x + 1.7, 0.08, side * 10.6],
          ],
          (u) => 0.26 * (1.1 - Math.abs(2 * u - 1)),
          5,
          4
        ),
        LAVA
      );
    }
  worms(s, -12.5, 21, 8, 4, 0.9);
  worms(s, 12, -20.5, 8, 8, 0.9);
  s.sand(SAND.smokers, [
    [-10, -23, 7, 3.4, 1.4],
    [8, 23, 8, 3.4, 1.4],
    [15, 14, 4, 5, 1],
    [-15, -13, 4, 5, 1],
  ]);
  return { body: s.done({ cell: 0.8, grain: 0.4 }), glow: glow.bare() };
}
/** A column in drums, each a little off the last. */
function jointed(
  tall: number,
  r: number,
  tilt: number,
  seed: number
): BufferGeometry {
  if (tall < 6) return column(tall, r, tilt);
  const n = Math.max(2, Math.round(tall / 4.5));
  return crease(
    bend(drum(r, r, tall, 6, n * 2).translate(0, tall / 2, 0), (v) => {
      const row = Math.round((v.y / tall) * n * 2);
      // Rows by twos: the joint is nicked.
      v.y =
        row >= n * 2
          ? tall + v.x * tilt
          : (Math.floor(row / 2) + (row % 2 ? 0.93 : 0)) * (tall / n);
      const k = (row % 2 ? 1 : 0.95) * (0.97 + 0.06 * noise(row, seed, 2));
      v.x *= k;
      v.z *= k;
    }),
    0.3
  );
}

// ------------------------------------------------------- the lava bridge

/** Up and over along x; the way under it is along z, 20 wide, 12 high. */
export function lavabridge(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(23);
  const [up, deck, down] = FOOTPRINTS.lavabridge.ramps;
  const TOP = deck.base!;
  const road = (x: number) =>
    TOP * rise(Math.max(0, Math.min(1, (44 - Math.abs(x)) / 34)));
  s.within([0, 0, 0], [0, Math.PI / 2, 0], () =>
    s.add(
      bend(
        arch({
          half: 10.6,
          high: 12.3,
          outHalf: 19,
          outHigh: TOP,
          deep: 8.2,
          round: 0.62,
          outRound: 0.24,
          nu: 26,
          nv: 26,
          lump: (x, y, z) => 3.4 * fbm(x * 0.22 + 8, y * 0.25, z * 0.22) - 0.7,
        }),
        (v) => {
          v.y = Math.min(v.y, road(v.z) - 0.03);
        }
      ),
      CINDER
    )
  );
  for (const r of [up, down])
    s.within([r.x, 0, r.z], [0, -r.yaw, 0], () => {
      s.add(
        ridge(r, { seed: r.x, flare: 0.34, rough: 2, nu: 24, nv: 16 }),
        CINDER
      );
      // Ash worn smooth where the wheels go.
      s.add(
        sheet(
          (u, v) => [
            (u - 0.5) * r.long,
            r.high * rise(u) + 0.12 - (Math.abs(v - 0.5) > 0.45 ? 0.3 : 0),
            (0.5 - v) * (9.4 + 1.6 * Math.sin(u * 15)),
          ],
          16,
          6,
          { thick: 0, angle: 1 }
        ),
        patchy(0x77645c, 0x94796a, 3)
      );
    });
  s.add(
    sheet(
      (u, v) => [
        (u - 0.5) * 20.4,
        TOP + 0.1 - (Math.abs(v - 0.5) > 0.45 ? 0.3 : 0),
        (0.5 - v) * 9.4,
      ],
      6,
      6,
      { thick: 0 }
    ),
    patchy(0x77645c, 0x94796a, 3)
  );
  // Glowing posts at the edges, so it is found in the murk.
  for (const x of [-34, -24, -14, -5, 5, 14, 24, 34])
    for (const z of [-1, 1]) {
      const y = road(x);
      s.add(
        rock(Math.abs(x) + z + 3, 2, 8),
        CINDER,
        [x, y + 0.1, z * 7.7],
        [0.9, 1.2, 0.8],
        [0, x, 0]
      );
      glow.add(
        rock(Math.abs(x) + 9, 1, 6),
        LAVA,
        [x, y + 1.2, z * 7.7],
        [0.42, 0.5, 0.42]
      );
    }
  // The river: a black crust in plates, drivable, with the fire between.
  glow.add(
    sheet(
      (u, v) => {
        const z = (0.5 - v) * 56;
        const half =
          (8.8 + 1.8 * Math.sin(z * 0.21)) *
          Math.sqrt(Math.max(0.02, 1 - (z / 29) ** 4));
        return [
          (u - 0.5) * 2 * half + 1.4 * Math.sin(z * 0.13),
          0.14 - 0.3 * Math.max(0, Math.abs(u - 0.5) * 2 - 0.8) * 5,
          z,
        ];
      },
      10,
      26,
      { thick: 0 }
    ),
    LAVA
  );
  for (let j = 0; j < 17; j += 1)
    for (let i = 0; i < 5; i += 1) {
      const z = (j - 8) * 3.15 + 0.7 * (roll() - 0.5);
      const x =
        (i - 2 + (j % 2) * 0.5) * 3.7 +
        0.8 * (roll() - 0.5) +
        1.4 * Math.sin(z * 0.13);
      if (Math.abs(x) > 8.8 || Math.abs(z) > 25.5) continue;
      s.add(
        crease(
          bend(drum(1, 0.9, 0.3, 7), (v) => {
            const k = 0.72 + 0.5 * noise(v.x * 2 + i * 3, v.z * 2 + j * 5, 1);
            v.x *= k;
            v.z *= k;
          }),
          0.5
        ),
        patchy(0x2a2325, 0x4a3c3b, 1.4),
        [x, 0.14, z],
        [2, 1, 1.8],
        [0.03, roll() * 6, 0.03]
      );
    }
  // Falls of it down the inside of the arch, well off the way.
  for (const [x, z, y] of [
    [-1, 6.2, 10.5],
    [1, -5.6, 9.6],
    [1, 2.4, 8.4],
    [-1, -2, 7.2],
  ]) {
    const side = x * (10.2 + 0.16 * (12 - y));
    glow.add(
      limb(
        [
          [side * 0.99, y, z],
          [x * 11.3, y * 0.6, z + 0.2],
          [x * 11, 2.2, z - 0.2],
          [x * 10, 0.1, z],
        ],
        (u) => 0.32 + 0.42 * u,
        10,
        6
      ),
      LAVA
    );
  }
  s.scatter(
    30,
    4,
    (p, n) => p.y > 1 && n.y < 0.72 && Math.abs(p.z) > 7.8,
    (p, n, r) => crack(glow, p, n, 1.8 + 2.6 * r(), r)
  );
  for (const [x, z, r] of [
    [-17, 12.5, 3],
    [16, 12.6, 3.4],
    [18, -12.6, 2.8],
    [-15.5, -12.8, 3.6],
    [-32, 9.6, 2],
    [31, -9.6, 2.2],
  ])
    s.add(
      rock(Math.round(x + z + 90), 3, 12),
      CINDER,
      [x, r * 0.25, z],
      [r, r * 0.85, r]
    );
  worms(s, 21, 13.4, 9, 2, 1.1);
  worms(s, -21, -13, 9, 7, 1.1);
  s.sand(SAND.smokers, [
    [-43, 0, 3, 8, 0.35],
    [43, 0, 3, 8, 0.35],
    [-24, 12, 8, 3.4, 1.2],
    [25, -12, 8, 3.4, 1.2],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.32, 0.2, 0.18] }),
    glow: glow.bare(),
  };
}
