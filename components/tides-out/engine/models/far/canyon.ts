import { Color, type BufferGeometry } from "three";
import {
  BUTTES,
  CANYON_FOOTPRINTS,
  HOODOOS,
  MESA,
  type CANYON_MARKS,
} from "@/lib/tides-out/far/canyon";
import {
  arch,
  ball,
  beam,
  bend,
  blob,
  block,
  crease,
  dice,
  drum,
  fbm,
  GOLD,
  hoop,
  IRON,
  limb,
  noise,
  patchy,
  pave,
  ridge,
  rise,
  rock,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Model,
  type Slope,
  type Tint,
} from "../kit";

const MIX = new Color();
const DUST = 0xb8683c;
const BEDS = [
  0xb4502f, 0xc66a3c, 0xa24630, 0xd18450, 0xb85a36, 0xdca06a, 0xad4a30,
  0xcb7343, 0xbd6039,
].map((x) => new Color(x));
/** Beds of old sand turned to stone, wavy, one over another, with dark
 *  streaks down the walls and dust on what is flat. `thick`: of a bed. */
const strata =
  (thick = 2.6, seed = 0): Tint =>
  (c, x, y, z, _nx, ny) => {
    const h =
      (y + 1.6 * fbm(x * 0.06 + seed, 2, z * 0.06) + 0.05 * x) / thick + 90;
    const i = Math.floor(h);
    const pick = (n: number) =>
      BEDS[Math.floor(noise(n * 7.31, seed + 0.5, 3.5) * 8.99)];
    c.copy(pick(i)).lerp(pick(i + 1), smooth(0.78, 1, h - i));
    const streak = noise(x * 0.7, y * 0.05, z * 0.7);
    c.lerp(
      MIX.set(0x4a2018),
      0.5 * smooth(0.62, 0.85, streak) * smooth(0.5, 0.1, Math.abs(ny))
    );
    c.lerp(MIX.set(0xd98a55), 0.55 * smooth(0.75, 0.95, ny));
  };
const STONE = strata();
const TIMBER = patchy(0x7a5434, 0x97704a, 2, 0.3);
const DARK_TIMBER = patchy(0x573a26, 0x6f4c30, 2, 0.3);
const LAMP = 0xffc766;

/** Ledges: how far a wall steps out at a height, hard beds and soft ones. */
const ledge = (y: number, seed: number, thick = 2.6) => {
  const h = y / thick + 0.3;
  const i = Math.floor(h);
  const at = (n: number) => noise(n * 5.7, seed, 1.5) - 0.5;
  return at(i) + (at(i + 1) - at(i)) * smooth(0.55, 1, h - i);
};

/** Red dust up the middle of a ramp, to say where to drive. */
function road(s: Sculpt, r: Slope, half: number): void {
  s.within([r.x, r.base ?? 0, r.z], [0, -r.yaw, 0], () =>
    s.add(
      sheet(
        (u, v) => [
          (u - 0.5) * r.long,
          r.high * rise(Math.max(0, Math.min(1, u))) +
            0.12 -
            (Math.abs(v - 0.5) > 0.42 ? 0.32 : 0),
          (0.5 - v) * 2 * (half + 0.8 * Math.sin(u * 15)),
        ],
        16,
        6,
        { thick: 0, angle: 1 }
      ),
      patchy(0xdc9560, 0xc97d4a, 4, 0.3)
    )
  );
}

/** A sea cactus: ribbed, arms up, a flower on it. About `tall` high. */
function cactusOn(
  s: Sculpt,
  at: At,
  tall: number,
  seed: number,
  isFine = false
): void {
  const roll = dice(seed + 40);
  const sides = isFine ? 14 : 8;
  const skin: Tint = (c, x, y, z) => {
    c.set(0x2f7d5b).lerp(
      MIX.set(0x7fc08a),
      0.6 * noise(x * 3 + seed, y * 0.4, z * 3)
    );
  };
  const arm = (points: readonly At[], r: number, seg: number) => {
    const g = limb(
      points,
      (u) =>
        r *
        Math.min(1, 0.72 + u * 3) *
        Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.8) / 0.2) ** 2)),
      seg,
      sides,
      false,
      isFine ? 0.3 : 1.1
    );
    s.add(g, skin);
  };
  s.within(at, [0, seed * 1.3, 0], () => {
    const t = tall;
    arm(
      [
        [0, -0.2, 0],
        [0.03 * t, 0.5 * t, 0],
        [0, t, 0.02 * t],
      ],
      0.14 * t,
      isFine ? 12 : 7
    );
    const tips: At[] = [[0, t, 0.02 * t]];
    for (const [z, y, h] of [
      [1, 0.36, 0.8],
      [-1, 0.5, 0.88],
    ]) {
      if (!isFine && roll() < 0.25) continue;
      const up = h * t * (0.9 + 0.2 * roll());
      arm(
        [
          [0, y * t, 0],
          [0, (y - 0.02) * t, z * 0.22 * t],
          [0, (y + 0.1) * t, z * 0.34 * t],
          [0.02 * t, up, z * 0.35 * t],
        ],
        0.085 * t,
        isFine ? 12 : 7
      );
      tips.push([0.02 * t, up, z * 0.35 * t]);
    }
    for (const p of tips)
      for (let i = 0; i < (isFine ? 6 : 3); i += 1) {
        const a = i * ((Math.PI * 2) / (isFine ? 6 : 3));
        s.add(
          ball(5, 3),
          i % 2 ? 0xff7fa0 : 0xffb0a0,
          [p[0] + 0.05 * t * Math.cos(a), p[1], p[2] + 0.05 * t * Math.sin(a)],
          [0.055 * t, 0.045 * t, 0.055 * t]
        );
      }
    if (!isFine) return;
    // Prickles, soft ones.
    for (let i = 0; i < 24; i += 1) {
      const a = i * 2.4;
      const y = 0.14 + 0.7 * (i / 24);
      s.add(
        ball(4, 2),
        0xf6e7b8,
        [0.15 * t * Math.cos(a), y * t, 0.15 * t * Math.sin(a)],
        0.018 * t
      );
    }
  });
}

/** Stones lying about: x, z, how big. */
const stones = (
  s: Sculpt,
  list: readonly (readonly [number, number, number])[],
  detail = 3
) =>
  list.forEach(([x, z, r], i) =>
    s.add(
      rock(i + 60, detail, 12),
      strata(1.4, i),
      [x, r * 0.32, z],
      [r, r * 0.85, r * 0.9],
      [0, i * 1.7, 0]
    )
  );

// -------------------------------------------------------------- the arch

function rockarch(): Model {
  const s = new Sculpt();
  const [up] = CANYON_FOOTPRINTS.rockarch.ramps;
  s.add(
    bend(
      arch({
        half: 24.4,
        high: 38,
        outHalf: 37,
        outHigh: 52,
        deep: 10,
        round: 0.74,
        outRound: 0.68,
        nu: 32,
        nv: 58,
        angle: 0.36,
        isRoughOnTop: true,
        lump: (x, y, z) =>
          4.4 * fbm(x * 0.13 + 9, y * 0.09, z * 0.13) +
          1.7 * noise(3, y * 0.3 + 0.03 * z, 8) -
          1.5,
      }),
      (v) => {
        // Thinner over the middle, heavier on one leg, and never straight.
        const k = smooth(20, 46, v.y);
        v.x *= 1 - 0.34 * k + 0.18 * smooth(18, 0, v.y);
        v.x += 3.4 * Math.sin(v.z * 0.07) * k;
        v.y += 0.09 * v.z * k;
        if (v.z < -24) v.z -= 3.5 * smooth(26, 4, v.y) * smooth(24, 34, -v.z);
      }
    ),
    strata(3.4, 2)
  );
  // A knob balanced on top of it, since before there were fish.
  s.add(rock(5, 4, 12), strata(2, 5), [1.5, 53.5, 14], [5.4, 4.4, 6]);
  s.add(rock(9, 4, 12), strata(2, 7), [1.8, 57.8, 14.4], [3.4, 2.2, 3.6]);
  // Shoulders at its feet.
  for (const [x, z, r, h, i] of [
    [13, 35, 6.5, 15, 1],
    [-13, 37, 7, 19, 2],
    [12, -36, 7, 17, 3],
    [-13, -34.5, 6, 12, 4],
    [2, 45, 6.5, 11, 5],
    [-1, -46, 6.5, 13, 6],
  ])
    s.add(
      rock(i + 20, 4, 13),
      strata(2.4, i),
      [x, h * 0.36, z],
      [r, h * 0.7, r * 0.95],
      [0, i, 0]
    );
  // The ramp, aimed through the hole.
  s.within([up.x, 0, up.z], [0, -up.yaw, 0], () =>
    s.add(ridge(up, { seed: 7, flare: 0.3, rough: 1.6, nu: 24, nv: 16 }), STONE)
  );
  road(s, up, 4.6);
  stones(s, [
    [-6, 21.5, 2.2],
    [-22, 23, 2.8],
    [20, 28, 2.6],
    [22, -30, 3],
    [-24, -30, 2.6],
    [-36, 21.6, 1.8],
    [28, 33, 1.7],
  ]);
  for (const [x, z, h, i] of [
    [23, 38, 7, 1],
    [-24, 32, 6, 2],
    [25, -25.5, 6.4, 3],
    [-20, -40, 7.6, 4],
  ])
    cactusOn(s, [x, 0, z], h, i);
  s.sand(DUST, [
    [2, 33, 18, 12, 2.2],
    [2, -35, 18, 12, 2],
    [-43, 12, 3, 9, 0.35],
  ]);
  return { body: s.done({ cell: 1.1, shade: [0.3, 0.2, 0.22], grain: 0.26 }) };
}

// -------------------------------------------------------------- the mesa

interface Crag {
  /** Half its length and width at the top, and its height. */
  a: number;
  b: number;
  h: number;
  seed: number;
  /** How square: 2 an oval, more a box. */
  square?: number;
  /** How far the scree runs out at its foot. */
  spread?: number;
  /** Lumps on its top. */
  crown?: number;
  nu?: number;
  nv?: number;
}
/** A steep rock with a flat top: scree, cliffs in steps, and a hard cap. */
function crag({
  a,
  b,
  h,
  seed,
  square = 2.4,
  spread = 6,
  crown = 0,
  nu = 40,
  nv = 14,
}: Crag): BufferGeometry {
  const TOP = 0.8;
  return crease(
    sheet(
      (u, v) => {
        const t = u * Math.PI * 2;
        const [c, si] = [Math.cos(t), Math.sin(t)];
        const p = 2 / square;
        const k = Math.max(0, Math.min(1, v / TOP));
        const y = -1 + (h + 1) * k;
        // The last rows are its top.
        const inner = v <= TOP ? 1 : Math.max(0, 1 - (v - TOP) / (1 - TOP));
        const scree = spread * (1 - smooth(0, 0.42, k)) ** 1.6;
        const wall =
          (k > 0.93 ? 0 : 1) *
          (-1.2 +
            2.4 * ledge(y, seed, h / 7) +
            2.6 * (fbm(c * 2.2 + seed, y * 0.08, si * 2.2) - 0.5) +
            1.6 * Math.abs(Math.sin(t * 9 + seed + y * 0.05)) * k);
        const out = v <= TOP ? scree + wall : 0;
        const at = (r: number, f: number) =>
          Math.sign(f) * Math.abs(f) ** p * r;
        const crest =
          crown * inner * noise(c * inner * 3 + seed, 3, si * inner * 3);
        return [
          at(a, c) * inner + c * out,
          y + (k >= 1 ? crest : 0),
          -(at(b, si) * inner + si * out),
        ];
      },
      nu,
      nv,
      { thick: 0, isLoop: true, angle: 0.4 }
    ),
    0.42
  );
}

function mesa(): Model {
  const s = new Sculpt();
  const [up] = CANYON_FOOTPRINTS.mesa.ramps;
  s.add(
    crag({ ...MESA, seed: 3, square: 5, spread: 7, nu: 60, nv: 16 }),
    strata(2.3, 3),
    [MESA.x, 0, MESA.z]
  );
  // What is left of one that was higher.
  BUTTES.forEach((t, i) => {
    s.add(
      crag({
        a: t.r + 0.5,
        b: t.r - 0.5,
        h: t.h * 0.9,
        seed: 8 + i * 3,
        spread: 7 - i * 2,
        crown: 3,
        nu: i ? 26 : 34,
        nv: i ? 14 : 18,
      }),
      strata(3, 8 + i),
      [t.x, 0, t.z],
      1,
      [0, i, 0]
    );
    s.add(
      rock(i + 33, 4, 13),
      strata(2, i + 2),
      [t.x + 1, t.h * 0.93, t.z],
      [t.r * 0.72, t.h * 0.09 + 1, t.r * 0.68]
    );
  });
  s.within([up.x, 0, up.z], [0, -up.yaw, 0], () =>
    s.add(ridge(up, { seed: 2, flare: 0.34, rough: 2, nu: 26, nv: 18 }), STONE)
  );
  road(s, up, 5);
  // A track worn over the top, to the far edge.
  for (const [x, z, long, wide, yaw] of [[5.4, 0, 37, 9, 0]])
    s.add(
      sheet(
        (u, v) => [
          (u - 0.5) * long,
          MESA.h +
            0.12 -
            (Math.abs(v - 0.5) > 0.4 || Math.abs(u - 0.5) > 0.48 ? 0.3 : 0),
          (0.5 - v) * (wide + 1.4 * Math.sin(u * 9 + z)),
        ],
        12,
        6,
        { thick: 0, angle: 1 }
      ),
      patchy(0xdc9560, 0xc97d4a, 4, 0.3),
      [x, 0, z],
      1,
      [0, yaw, 0]
    );
  // Little cairns by the way up: somebody has been here before.
  for (const [x, z] of [
    [-13, 11],
    [-13, -11],
    [23, 15],
    [23, -15],
  ])
    for (let i = 0; i < 4; i += 1)
      s.add(
        rock(i + 70 + x, 2, 9),
        strata(1, i),
        [x + 0.15 * (i % 2), MESA.h + 0.4 + i * 0.86, z],
        [1.35 - i * 0.26, 0.56, 1.25 - i * 0.24],
        [0, i * 2, 0]
      );
  stones(s, [
    [-33, 14, 3],
    [-24, -17, 3.6],
    [-6, 30, 3],
    [18, 30, 2.4],
    [35, 12, 3.2],
    [36, -14, 2.4],
    [27, -31, 3.4],
    [-28, -31, 2.6],
  ]);
  for (const [x, z, h, i] of [
    [-20, 21, 7, 1],
    [30, 26, 8, 2],
    [-32, -21, 6.4, 3],
    [37, -4, 5, 5],
  ])
    cactusOn(s, [x, 0, z], h, i);
  s.sand(DUST, [
    [-52, 0, 3, 9, 0.4],
    [6, 26, 22, 6, 1.6],
    [32, 0, 6, 20, 1.6],
  ]);
  return { body: s.done({ cell: 1.1, shade: [0.3, 0.2, 0.22], grain: 0.26 }) };
}

// ------------------------------------------------------------ the pillars

function hoodoos(): Model {
  const s = new Sculpt();
  HOODOOS.forEach((t, n) => {
    const roll = dice(n + 5);
    const lean = 0.05 * (roll() - 0.5);
    const seed = n * 3 + 1;
    // Its neck is under the cap: soft stone, worn thin.
    const line = (k: number) =>
      1.12 -
      0.3 * k +
      0.4 * smooth(0.14, 0, k) -
      0.3 * smooth(0.6, 0.86, k) +
      0.32 * ledge(k * t.h, seed, t.h / 9);
    s.within([t.x, 0, t.z], [lean, n, lean * 0.7], () => {
      const H = t.h * 0.86;
      s.add(
        sheet(
          (u, v) => {
            const a = u * Math.PI * 2;
            const y = -1 + (H + 1) * v;
            const r =
              t.r *
              line(v) *
              (0.86 +
                0.34 *
                  fbm(Math.cos(a) * 1.3 + seed, y * 0.12, Math.sin(a) * 1.3));
            const [dx, dz] = [
              0.9 * Math.sin(y * 0.12 + n),
              0.9 * Math.cos(y * 0.1 + n * 2),
            ];
            return [
              Math.cos(a) * r + dx * smooth(0, 0.3, v),
              y,
              -Math.sin(a) * r + dz * smooth(0, 0.3, v),
            ];
          },
          13,
          Math.round(12 + t.h * 0.22),
          { thick: 0, isLoop: true, angle: 0.42 }
        ),
        strata(t.h / 9, seed)
      );
      const cap = t.r * (1.05 + 0.35 * roll());
      const at: At = [
        0.9 * Math.sin(H * 0.12 + n),
        H,
        0.9 * Math.cos(H * 0.1 + n * 2),
      ];
      s.add(
        rock(n + 40, 4, 11),
        (c, x, y, z, nx, ny, nz) => {
          strata(2, seed + 4)(c, x, y, z, nx, ny, nz);
          c.lerp(MIX.set(0x6e3424), 0.45);
        },
        [at[0], at[1] + cap * 0.3, at[2]],
        [cap * 1.12, cap * 0.62, cap],
        [0.08 * (roll() - 0.5), n, 0.12 * (roll() - 0.5)]
      );
      if (n % 3 === 0)
        s.add(
          rock(n + 50, 3, 10),
          strata(1.4, seed + 6),
          [at[0] + 0.5, at[1] + cap * 1.05, at[2]],
          [cap * 0.62, cap * 0.4, cap * 0.6]
        );
    });
  });
  stones(
    s,
    [
      [-20, 16, 1.7],
      [6, 13, 1.6],
      [-8, -20, 2],
      [20, -20, 1.8],
      [8, -36, 2],
      [-24, 32, 1.9],
      [24, 33, 1.6],
      [33, 16, 1.7],
    ],
    2
  );
  for (const [x, z, h, i] of [
    [-22, -28, 6.4, 1],
    [16, 23, 6, 2],
    [17, -30, 7, 3],
    [-6, 27, 5.4, 6],
  ])
    cactusOn(s, [x, 0, z], h, i);
  s.sand(
    DUST,
    HOODOOS.slice(0, 4).map((t) => [t.x, t.z, t.r * 1.9, t.r * 1.7, 1.2])
  );
  return { body: s.done({ cell: 1, shade: [0.3, 0.2, 0.22], grain: 0.26 }) };
}

// -------------------------------------------------------------- the mine

/** A lump of gold in the rock. */
const nugget = (s: Sculpt, at: At, r: number, i: number) =>
  s.add(
    rock(i + 90, 0, 6, 0.05),
    i % 3 ? 0xf5a81a : 0xffc93f,
    at,
    [r, r * 0.8, r * 0.9],
    [i, i * 2, 0]
  );

/** Two posts and a beam over the way, at x. */
function frame(
  s: Sculpt,
  x: number,
  half: number,
  high: number,
  thick: number
): void {
  for (const z of [-1, 1]) {
    s.strut(
      [x, -1, z * (half + thick * 0.4)],
      [x, high, z * half],
      thick,
      thick,
      TIMBER,
      {
        worn: 0.22,
      }
    );
    s.strut(
      [x, high - 3.4, z * half],
      [x, high, z * (half - 3.2)],
      thick * 0.62,
      thick * 0.62,
      DARK_TIMBER
    );
  }
  s.add(
    beam(thick * 1.1, thick * 1.15, half * 2 + 4.4, { worn: 0.2 }),
    TIMBER,
    [x, high + thick * 0.5, 0]
  );
}

/** A mine cart on its wheels, along x, about 6 long, heaped with gold. */
function cart(s: Sculpt, glow: Sculpt): void {
  s.add(
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const k = 0.72 + 0.28 * v;
        const p = 0.5;
        const [c, si] = [Math.cos(a), Math.sin(a)];
        return [
          Math.sign(c) * Math.abs(c) ** p * 3.1 * k,
          1.4 + 2.9 * v,
          -Math.sign(si) * Math.abs(si) ** p * 2 * k,
        ];
      },
      20,
      2,
      { thick: 0.24, isLoop: true, angle: 0.5 }
    ),
    IRON
  );
  s.add(block(4.6, 0.5, 2.8), DARK_TIMBER, [0, 1.3, 0]);
  for (const x of [-1.6, 1.6])
    for (const z of [-1.45, 1.45]) {
      s.add(drum(0.95, 0.95, 0.4, 12), 0x4b4f52, [x, 0.95, z], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(drum(0.3, 0.3, 0.6, 8), 0x8a5a34, [x, 0.95, z], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    }
  s.add(ball(10, 6), 0x6b4a2a, [0, 3.7, 0], [2.7, 1, 1.7]);
  const roll = dice(4);
  for (let i = 0; i < 17; i += 1) {
    const [a, r] = [i * 2.4, 0.42 * Math.sqrt(i)];
    nugget(
      s,
      [
        Math.cos(a) * r * 1.35,
        4.7 - 0.13 * i * 0.6 + 0.2 * roll(),
        Math.sin(a) * r * 0.9,
      ],
      0.62 + 0.3 * roll(),
      i
    );
  }
  for (const [x, y, z] of [
    [0.4, 5.7, 0.3],
    [-1.2, 5.1, -0.5],
    [1.5, 5, 0.5],
  ])
    twinkle(glow, [x, y, z], 0.55);
}
/** A glint: a little star of light. */
function twinkle(glow: Sculpt, at: At, r: number): void {
  for (const turn of [
    [0, 0, 0],
    [0, 0, Math.PI / 2],
    [Math.PI / 2, 0, 0],
  ] as const)
    glow.add(ball(4, 2), 0xfff0a8, at, [r * 0.14, r, r * 0.14], [...turn]);
}
/** A lamp on a hook. */
function lantern(s: Sculpt, glow: Sculpt, [x, y, z]: At): void {
  s.add(hoop(0.34, 0.07, 8, 4), IRON, [x, y + 0.95, z]);
  s.add(drum(0.62, 0.2, 0.4, 8), IRON, [x, y + 0.6, z]);
  glow.add(drum(0.4, 0.46, 0.9, 8), LAMP, [x, y, z]);
  s.add(drum(0.56, 0.56, 0.2, 8), IRON, [x, y - 0.52, z]);
}

function goldmine(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(17);
  const [tip] = CANYON_FOOTPRINTS.goldmine.ramps;
  const PEAKS: readonly (readonly [number, number, number, number])[] = [
    [-8, -10, 9, 13],
    [10, 14, 6, 9],
    [-14, 12, 4, 8],
  ];
  s.add(
    bend(
      arch({
        half: 11.6,
        high: 14.6,
        outHalf: 26,
        outHigh: 25,
        deep: 21,
        round: 0.5,
        outRound: 0.7,
        nu: 34,
        nv: 38,
        angle: 0.36,
        isRoughOnTop: true,
        lump: (x, y, z) =>
          4.6 * fbm(x * 0.12 + 5, y * 0.12, z * 0.12) +
          2.2 * (ledge(y, 6) + 0.3) -
          1.6,
      }),
      (v) => {
        const k = smooth(16, 23, v.y);
        for (const [x, z, h, r] of PEAKS)
          v.y +=
            k * h * Math.max(0, 1 - Math.hypot(v.x - x, v.z - z) / r) ** 0.8;
      }
    ),
    strata(2.7, 9)
  );
  // Timber at both mouths and all the way through.
  for (const x of [-24.4, -13, 0, 13, 24.4])
    frame(
      s,
      x,
      10.2,
      Math.abs(x) > 20 ? 14 : 12.4,
      Math.abs(x) > 20 ? 1.7 : 1.1
    );
  for (const x of [-24.4, 24.4]) {
    // Planks nailed across the top, and a sign: a pick and a shovel.
    const out = Math.sign(x);
    s.add(
      block(0.5, 3.6, 13, 0.2),
      DARK_TIMBER,
      [x + out * 0.9, 17.4, 0],
      1,
      [0.03, 0, 0]
    );
    s.within([x + out * 1.35, 17.4, 0], [0, (out * Math.PI) / 2, 0], () => {
      for (const a of [-1, 1])
        s.within([0, 0, 0.1 + 0.06 * a], [0, 0, a * 0.8], () => {
          s.add(block(6, 0.42, 0.2), TIMBER);
          if (a > 0)
            s.add(
              limb(
                [
                  [2.2, 1.7, 0],
                  [2.9, 0, 0],
                  [2.2, -1.7, 0],
                ],
                (u) =>
                  0.32 * Math.sin(Math.PI * Math.min(0.95, 0.06 + u * 0.88)) +
                  0.05,
                10,
                5
              ),
              0x9aa4a8
            );
          else s.add(ball(8, 5), 0x9aa4a8, [3, 0, 0], [1.1, 0.8, 0.16]);
        });
      s.add(ball(9, 6), GOLD, [0, -0.1, 0.3], [0.6, 0.5, 0.3]);
    });
    for (const z of [-1, 1]) lantern(s, glow, [x + out * 1.3, 11.4, z * 9.6]);
  }
  for (const x of [-6.5, 6.5]) lantern(s, glow, [x, 12.9, 0]);
  // Rails, in at one end and out of the other.
  for (const z of [-2.2, 2.2])
    s.add(
      beam(94, 0.3, 0.34, {
        seg: 16,
        curve: (u) => [
          0.22 - 0.5 * smooth(0.45, 0.5, Math.abs(u - 0.5)),
          z + 0.12 * Math.sin(u * 40),
        ],
      }),
      0x7a6a60
    );
  for (let i = 0; i < 26; i += 1)
    s.add(
      block(1.1, 0.26, 7 + roll(), 0.2),
      DARK_TIMBER,
      [-43.5 + i * 3.5, 0.02, 0.5 * (roll() - 0.5)],
      1,
      [0, 0.1 * (roll() - 0.5), 0]
    );
  // Gold in the walls, where a wheel cannot reach it.
  for (let i = 0; i < 26; i += 1) {
    const side = i % 2 ? 1 : -1;
    const x = -19 + Math.floor(i / 2) * 3.15 + roll();
    if (Math.abs(x) % 13 < 1.4 || Math.abs(x) % 13 > 11.6) continue;
    const y = 2 + 8 * roll();
    nugget(s, [x, y, side * (11.5 + 0.1 * y * 0)], 0.6 + 0.5 * roll(), i);
    if (i % 3 === 0) twinkle(glow, [x, y + 0.2, side * 10.6], 0.8);
  }
  for (const [x, y, z, r] of [
    [22.4, 8, 16.4, 1.3],
    [23, 5, 18.6, 1],
    [22.4, 12.5, -16, 1.2],
    [23.4, 4, -17.4, 1.5],
    [-23, 8, 17, 1.2],
    [-23, 6, -18, 1.4],
  ]) {
    nugget(s, [x, y, z], r, Math.round(x + z + 40));
    twinkle(glow, [x * 1.07, y + 0.5, z], 1.1);
  }

  // The headframe over the shaft, its wheel stopped long ago.
  s.within([-7, 27, -8], [0, 0.5, 0], () => {
    const TOP = 19;
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        s.strut(
          [x * 5, -3, z * 4.6],
          [x * 1.8, TOP, z * 2.2],
          0.95,
          0.95,
          TIMBER
        );
    for (const y of [3, 9.6, 15.4]) {
      const k = 1 - (y + 3) / (TOP + 3);
      const [hx, hz] = [1.8 + 3.2 * k, 2.2 + 2.4 * k];
      for (const z of [-hz, hz])
        s.strut([-hx, y, z], [hx, y, z], 0.6, 0.6, DARK_TIMBER);
      for (const x of [-hx, hx])
        s.strut([x, y, -hz], [x, y, hz], 0.6, 0.6, DARK_TIMBER);
      if (y < 15) {
        s.strut(
          [-hx, y, hz],
          [hx * 0.7, y + 6, hz * 0.8],
          0.45,
          0.45,
          DARK_TIMBER
        );
        s.strut(
          [hx, y, -hz],
          [-hx * 0.7, y + 6, -hz * 0.8],
          0.45,
          0.45,
          DARK_TIMBER
        );
      }
    }
    s.strut([-13, -2, 0], [-1.4, TOP - 1, 0], 0.95, 0.95, TIMBER);
    s.add(hoop(3.4, 0.4, 22, 6), IRON, [0, TOP + 1.6, 0]);
    for (let i = 0; i < 6; i += 1)
      s.add(
        block(3.3, 0.3, 0.24),
        IRON,
        [
          1.65 * Math.cos((i * Math.PI) / 3),
          TOP + 1.6 + 1.65 * Math.sin((i * Math.PI) / 3),
          0,
        ],
        1,
        [0, 0, (i * Math.PI) / 3]
      );
    s.add(drum(0.5, 0.5, 4.6, 8), IRON, [0, TOP + 1.6, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.strut([3.3, TOP + 1.6, 0], [3.3, -2, 0], 0.16, 0.16, 0x4a3a2c);
    s.strut([-3, TOP + 3, 0], [-12.4, 0, 0], 0.16, 0.16, 0x4a3a2c);
  });

  // A cart on a siding, and what fell off it.
  s.within([31, 0, 15.5], [0, 0.35, 0], () =>
    glow.within([31, 0, 15.5], [0, 0.35, 0], () => {
      cart(s, glow);
      for (const z of [-1.45, 1.45])
        s.add(block(11, 0.22, 0.24), 0x7a6a60, [0, 0.04, z]);
      for (const x of [-4, -1.4, 1.2, 3.8])
        s.add(block(0.9, 0.2, 4.6), DARK_TIMBER, [x, -0.05, 0]);
    })
  );
  for (const [x, z, r] of [
    [35.6, 13.4, 0.5],
    [34.4, 19.2, 0.62],
    [27.6, 19.6, 0.46],
  ])
    nugget(s, [x, r * 0.5, z], r, Math.round(x));

  // The old tip: planks up on trestles, and off the end.
  pave(s, tip, 17, (i, _k, long) =>
    s.add(
      block(long * 0.93, 0.5, tip.wide + 0.8 * noise(i * 1.9, 2, 1), 0.2),
      i % 5 === 3 ? DARK_TIMBER : TIMBER,
      [0, -0.25, 0.4 * (noise(i * 2.3, 5, 1) - 0.5)]
    )
  );
  s.within([tip.x, 0, tip.z], [0, -tip.yaw, 0], () => {
    // Under the planks, so nobody looks down through the cracks.
    s.add(
      beam(tip.long, 0.3, tip.wide - 1, {
        seg: 10,
        curve: (u) => [tip.high * rise(u) - 0.5, 0],
      }),
      0x3a271a
    );
    for (const z of [-6, 6])
      s.add(
        beam(tip.long, 1, 0.8, {
          seg: 8,
          curve: (u) => [tip.high * rise(u) - 0.95, z],
        }),
        DARK_TIMBER
      );
    for (const u of [0.34, 0.5, 0.66, 0.82, 0.97]) {
      const y = tip.high * rise(u) - 0.8;
      const x = (u - 0.5) * tip.long;
      for (const z of [-1, 1])
        s.strut(
          [x, -0.6, z * (6.2 + y * 0.12)],
          [x, y, z * 6],
          0.95,
          0.95,
          TIMBER
        );
      s.strut([x, y - 0.3, -6.8], [x, y - 0.3, 6.8], 0.8, 0.8, TIMBER);
      if (y > 3) {
        s.strut([x, 0.3, -6.6], [x, y - 0.8, 6], 0.5, 0.5, DARK_TIMBER);
        s.strut([x, 0.3, 6.6], [x, y - 0.8, -6], 0.5, 0.5, DARK_TIMBER);
      }
    }
    // A flag at the end of it, to jump past.
    for (const z of [-7.6, 7.6]) {
      const y = tip.high;
      s.strut([18.4, y - 3, z], [18.4, y + 4.6, z], 0.5, 0.5, TIMBER);
      lantern(s, glow, [18.4, y + 5.2, z]);
    }
  });
  // Spoil under it, and round about.
  s.add(
    blob(3, 3, 0.36),
    patchy(0xa85a34, 0x8a4428, 1.6, 0.3),
    [7.6, -0.6, 36],
    [6.4, 6.4, 6.6]
  );
  stones(
    s,
    [
      [27.6, -21, 3],
      [-28, 21, 3.2],
      [-29, -19, 2.6],
      [22, 27, 2.4],
      [-24, 46, 2],
    ],
    2
  );
  for (const [x, z, h, i] of [
    [34, -25, 7.4, 1],
    [-36, 24, 6.6, 2],
    [20, -34, 6, 4],
  ])
    cactusOn(s, [x, 0, z], h, i);
  s.sand(DUST, [
    [0, 27, 22, 4, 1.2],
    [0, -28, 22, 6, 1.8],
    [-28, 36, 2.6, 9, 0.35],
  ]);
  return {
    body: s.done({ cell: 1.05, shade: [0.34, 0.24, 0.24], grain: 0.26 }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------------- the props

function redrock(): Model {
  const s = new Sculpt();
  s.add(
    rock(4, 5, 13),
    strata(0.42, 2),
    [0, 0.62, 0],
    [1.5, 1.25, 1.3],
    [0.1, 0, 0.12]
  );
  s.add(rock(8, 4, 11), strata(0.36, 5), [1.05, 0.25, 0.9], [0.7, 0.55, 0.62]);
  s.add(rock(13, 3, 10), strata(0.3, 7), [-1.1, 0.16, 0.95], [0.42, 0.34, 0.4]);
  s.sand(DUST, [[0, 0.1, 2, 1.8, 0.2]]);
  return {
    body: s.done({ cell: 0.24, shade: [0.3, 0.2, 0.22], grain: 0.3 }),
  };
}

function cactus(): Model {
  const s = new Sculpt();
  cactusOn(s, [0, 0, 0], 4, 2, true);
  s.add(rock(21, 2, 9), strata(0.3, 1), [0.8, 0.1, 0.5], [0.4, 0.3, 0.36]);
  s.sand(DUST, [[0, 0, 1.3, 1.2, 0.24]]);
  return { body: s.done({ cell: 0.24, grain: 0.25 }) };
}

/** What stands there. */
export const CANYON_MODELS: Readonly<
  Record<(typeof CANYON_MARKS)[number], () => Model>
> = { rockarch, mesa, hoodoos, goldmine };
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const CANYON_PROPS: Readonly<Record<"redrock" | "cactus", () => Model>> =
  { redrock, cactus };
