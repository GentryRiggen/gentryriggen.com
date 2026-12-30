import { Color } from "three";
import { BOW, bowHalf, FOOTPRINTS } from "@/lib/tides-out/landmarks";
import {
  ball,
  beam,
  bend,
  block,
  chain,
  CHROME,
  dice,
  drum,
  hoop,
  IRON,
  lathe,
  limb,
  metal,
  noise,
  patchy,
  pave,
  rise,
  ROPE,
  rope,
  rusty,
  SAND,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Model,
  type Slope,
  type Tint,
} from "./kit";

const RUST = rusty(0x6a4a3a, 0.9, 3);
const HULL = rusty(0x2f414c, 0.5, 5);
const LEAD = rusty(0x9c3322, 0.35, 5);
const CREAM = rusty(0xe2d6ba, 0.3, 4);
const DECK = patchy(0x8a6a48, 0xa5835a, 2.5, 0.3);
const BRONZE = metal(0xa8702a, 0.3);
/** Her paint by height: red below, dark above. */
const sides: Tint = (c, x, y, z, a, b, d) =>
  (y < 7.4 ? LEAD : HULL)(c, x, y, z, a, b, d);

/** An anchor lying along x, its ring at −x: about 2 long, 1.4 wide. */
export function anchor(s: Sculpt, paint: number | Tint): void {
  s.add(
    beam(1.8, 0.2, 0.2, { seg: 2, taper: (u) => 0.75 + 0.4 * u, worn: 0.25 }),
    paint
  );
  s.add(hoop(0.2, 0.055, 14, 6), paint, [-1.05, 0, 0], 1, [0.2, 0, 0]);
  // The stock goes across the arms.
  s.add(
    limb(
      [
        [-0.74, -0.75, 0],
        [-0.74, 0, 0],
        [-0.74, 0.75, 0],
      ],
      (u) => 0.085 - 0.05 * Math.abs(2 * u - 1),
      6,
      7
    ),
    paint
  );
  for (const k of [-1, 1]) s.add(ball(8, 6), paint, [-0.74, 0.78 * k, 0], 0.09);
  s.add(
    limb(
      [
        [0.42, 0, -0.86],
        [0.78, 0, -0.6],
        [0.98, 0, 0],
        [0.78, 0, 0.6],
        [0.42, 0, 0.86],
      ],
      (u) => 0.14 - 0.07 * Math.abs(2 * u - 1),
      16,
      7
    ),
    paint
  );
  for (const z of [-1, 1])
    s.add(
      sheet(
        (u, v) => {
          const w = 0.27 * Math.sin(Math.PI * Math.min(0.99, 0.18 + 0.82 * v));
          return [
            0.24 + 0.42 * v,
            (0.5 - u) * 2 * w * z,
            z * (0.92 - 0.22 * v * v),
          ];
        },
        4,
        5,
        { thick: 0.09, angle: 0.8 }
      ),
      paint
    );
}

/** Shifts the corners of a hull's plates, so what is torn is ragged: along
 *  her and up, but not at her top, her foot or her end. */
const ragged = (
  x: number,
  y: number,
  seed: number,
  k: number
): [number, number] => [
  2.4 * k * (noise(x * 0.8 + seed, y * 0.8, seed) - 0.5),
  1.7 * k * (noise(x * 0.8, y * 0.8 + seed, seed + 9) - 0.5),
];

/** A round window on a side, facing +z. */
function port(
  s: Sculpt,
  glow: Sculpt | null,
  at: At,
  yaw: number,
  r = 0.75
): void {
  s.add(hoop(r, 0.17, 8, 4), BRONZE, at, 1, [0, yaw, 0]);
  (glow ?? s).add(
    ball(8, 3),
    glow ? 0xffb14a : 0x11181c,
    at,
    [r, r, 0.12],
    [0, yaw, 0]
  );
}

// ------------------------------------------------------------- the bow

const BOW_HIGH = (u: number) => 24.5 + 6.5 * u * u;
/** She leans over a little, and flares out forward. */
function bowAt(u: number, y: number, side: number, out = 0): At {
  const v = y / BOW_HIGH(u);
  const fore = smooth(0.55, 0.97, u);
  const half =
    bowHalf(u) + 3.4 * v * v * fore * Math.sqrt(Math.max(0, 1 - u) + 0.02);
  return [
    BOW.tear + (BOW.stem - BOW.tear) * u + 5.5 * v * v * fore,
    y,
    side * (half + out) + 0.07 * y,
  ];
}
/** The way she faces there. */
const bowYaw = (u: number, y: number, side: number) => {
  const [a, b] = [bowAt(u - 0.01, y, side), bowAt(u + 0.01, y, side)];
  return Math.atan2(-(b[2] - a[2]), b[0] - a[0]) + (side < 0 ? Math.PI : 0);
};

/** Drives through across her, along z at x = −5: 20 clear and 13 high. The
 *  torn end at −x is open too, as wide as she is. */
export function linerbow(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(31);
  /** Closer together towards the stem, where she curves. */
  const ease = (t: number) => 1 - Math.max(0, 1 - t) ** 1.45;
  const xAt = (u: number) => BOW.tear + (BOW.stem - BOW.tear) * u;
  for (const side of [-1, 1]) {
    const along = (u: number) => ease(side > 0 ? u : 1 - u);
    s.add(
      sheet(
        (u, v) => {
          const from = (6.5 * noise(v * 21, side, 2) - 0.8) / 56;
          const t = from + (1 - from) * along(u);
          const y = -1.6 + v * (BOW_HIGH(t) + 1.6);
          const x = t * 56 - 26;
          const k =
            smooth(0, 0.1, v) *
            smooth(1, 0.92, v) *
            Math.max(
              0.3 * smooth(0.94, 0.8, t),
              smooth(14.5, 12.5, Math.abs(x + 5)) * smooth(18, 16, y)
            );
          const [dx, dy] = ragged(x, y, side * 4, k);
          return bowAt(t + dx / 56, y + dy, side, 0.12);
        },
        28,
        12,
        {
          thick: 0.55,
          keep: (u, v) => {
            const t = along(u);
            const [x, y] = [xAt(t), -1.6 + v * (BOW_HIGH(t) + 1.6)];
            const jag = noise(x * 0.9, y * 0.55, side * 3);
            // The way through.
            if (Math.abs(x + 5) < 14.6 + 1.1 * jag && y < 14 + 2.6 * jag)
              return false;
            return !(
              y > 14 &&
              y < 21 &&
              x < 14 &&
              noise(x * 0.33 + side * 9, y * 0.33, 7) > 0.76
            );
          },
        }
      ),
      sides
    );
    // Lines of paint along her.
    for (const [y, wide, paint] of [
      [7.6, 0.8, 0xe8dcc0],
      [21.4, 0.7, 0xd8a13a],
    ] as const)
      for (const [from, to] of y < 14 ? [[0.6, 0.995]] : [[0.13, 0.995]])
        s.add(
          sheet(
            (u, v) => {
              const t = from + (to - from) * (side > 0 ? u : 1 - u);
              return bowAt(t, y + v * wide, side, 0.32);
            },
            22,
            1,
            { thick: 0 }
          ),
          rusty(paint, 0.3, 3)
        );
    // Ribs inside, cut off over the hole.
    for (let i = 0; i < 9; i += 1) {
      const x = -22.5 + i * 5.4;
      const u = (x - BOW.tear) / (BOW.stem - BOW.tear);
      const low = Math.abs(x + 5) < 11.4 ? 14.5 : -1;
      const top = BOW_HIGH(u) - 1;
      const [a, b] = [bowAt(u, low, side, -0.9), bowAt(u, top, side, -0.9)];
      if (Math.abs(a[2]) > 2) s.strut(a, b, 0.9, 0.5, RUST);
    }
    for (let i = 0; i < 11; i += 1) {
      const u = 0.2 + i * 0.068;
      if (side < 0 ? i === 6 : i === 2) continue;
      const y = 17.6 + 1.6 * u;
      port(
        s,
        i === 7 || (side > 0 && i === 4) ? glow : null,
        bowAt(u, y, side, 0.32),
        bowYaw(u, y, side)
      );
    }
  }
  // Her stem.
  s.add(
    limb(
      [-1, 6, 13, 20, 27, 31.4].map((y): At => {
        const p = bowAt(1, y, 1);
        return [p[0] + 0.1, y, 0.07 * y];
      }),
      [0.8, 0.6],
      10,
      7
    ),
    HULL
  );
  // Decks, broken off where she did.
  const floor = (
    y: number,
    from: number,
    to: number,
    seed: number,
    paint: Tint
  ) =>
    s.add(
      sheet(
        (u, v) => {
          const t = from + (to - from) * u;
          const yy = y + (y > 20 ? 6.5 * t * t : 0);
          const w = Math.max(
            0.1,
            Math.abs(bowAt(t, yy, 1, -0.6)[2] - 0.07 * yy)
          );
          return [bowAt(t, yy, 1)[0], yy, (0.5 - v) * 2 * w + 0.07 * yy];
        },
        13,
        5,
        {
          thick: 0.5,
          keep: (u, v) =>
            u > 0.16 * noise(v * 6, seed, 1) + 0.02 &&
            noise(u * 7, v * 5, seed) < 0.82,
        }
      ),
      paint
    );
  floor(15.2, 0.02, 0.9, 3, DECK);
  floor(23, 0.1, 0.985, 8, DECK);
  for (let i = 0; i < 7; i += 1) {
    const x = -21 + i * 6;
    const u = (x - BOW.tear) / (BOW.stem - BOW.tear);
    s.strut(bowAt(u, 14.5, -1, -0.8), bowAt(u, 14.5, 1, -0.8), 0.9, 0.5, RUST);
  }
  // Pipes out of the tear, and a bath that nearly went.
  for (const [y, z, l] of [
    [13.4, -8, 3],
    [13.8, 8.6, 4.2],
    [21.2, -5, 3.4],
  ])
    s.add(
      limb(
        [
          [-16, y, z],
          [-24.4, y, z],
          [-25.4, y - 0.5, z],
          [-25.6, y - l, z + 0.6],
        ],
        0.38,
        9,
        7
      ),
      RUST
    );
  s.within([-23.4, 17.1, 2.6], [0, 0.35, 0.3], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const r = 0.62 + 0.38 * Math.sqrt(Math.max(0, v));
          return [
            Math.cos(a) * 3.1 * r,
            -1 + v * 2.1 + 0.4 * Math.max(0, Math.cos(a)) * v,
            -Math.sin(a) * 1.7 * r,
          ];
        },
        18,
        4,
        { thick: 0.2, isLoop: true, angle: 0.9 }
      ),
      0xf2ede0
    );
    s.add(ball(12, 4), 0xe5dfd0, [0, -0.95, 0], [2, 0.2, 1.1]);
    s.add(
      limb(
        [
          [2.6, -0.4, 0],
          [3.3, 0.8, 0],
          [3, 2.4, 0],
          [2.2, 2.5, 0],
          [2, 2, 0],
        ],
        0.16,
        9,
        6
      ),
      CHROME
    );
    s.add(ball(8, 6), 0xffc62e, [-1, 1, 0.2], [0.75, 0.55, 0.6]);
    s.add(ball(8, 6), 0xffc62e, [-0.6, 1.7, 0.2], 0.42);
    s.add(ball(6, 4), 0xf0701a, [-0.15, 1.65, 0.2], [0.24, 0.1, 0.2]);
  });
  // A sticking plaster. Somebody tried.
  const patch = (
    at: number,
    high: number,
    wide: number,
    tall: number,
    out: number,
    paint: number,
    dots = false
  ) =>
    s.add(
      sheet(
        (u, v) => {
          const [a, b] = [(u - 0.5) * wide, (v - 0.5) * tall];
          const edge = Math.max(0, Math.abs(u - 0.5) * 2 - 0.86) / 0.14;
          const k = Math.sqrt(Math.max(0, 1 - edge * edge * 0.75));
          const [p, q] = [a * 0.94 - b * k * 0.34, a * 0.34 + b * k * 0.94];
          return bowAt(at + p / 56, high + q, 1, out);
        },
        10,
        4,
        { thick: 0.2, angle: 0.9 }
      ),
      dots
        ? (c, x, y, z) =>
            c.set(noise(x * 2.5, y * 2.5, z) > 0.7 ? 0xc79a72 : paint)
        : paint
    );
  patch(0.7, 13, 11.5, 3.8, 0.55, 0xe3b48a, true);
  patch(0.7, 13, 3.6, 3.7, 0.75, 0xf0cfae);
  // Anchors: one home, one let go.
  for (const side of [-1, 1]) {
    const u = 0.9;
    const at = bowAt(u, 21, side, 0.5);
    const yaw = bowYaw(u, 21, side);
    s.add(hoop(1.3, 0.42, 14, 6), IRON, at, 1, [0, yaw, 0]);
    s.add(ball(10, 4), 0x0e1113, at, [1.2, 1.2, 0.2], [0, yaw, 0]);
    if (side > 0)
      s.within([at[0] + 0.5, 17.4, at[2] + 0.5], [0, yaw, 0], () =>
        s.within(
          [0, 0, 0.6],
          [Math.PI / 2, 0, -Math.PI / 2],
          () => anchor(s, IRON),
          3
        )
      );
    else {
      chain(
        s,
        [
          [at[0], at[1], at[2] - 0.6],
          [at[0] + 0.6, 12, at[2] - 1.6],
          [at[0] + 1, 4, at[2] - 2.6],
          [at[0] + 1.4, 0.7, at[2] - 5],
          [30, 0.5, -17],
        ],
        1.9,
        IRON,
        3,
        7
      );
      s.within([31, 1.2, -19.6], [0.35, 1.2, -0.2], () => anchor(s, IRON), 3.2);
    }
  }
  // On the foredeck: rails, a windlass, and a mast going over.
  for (const side of [-1, 1]) {
    const pts: At[] = [];
    for (let i = 0; i <= 9; i += 1) {
      const u = 0.42 + i * 0.062;
      const y = BOW_HIGH(u);
      const p = bowAt(u, y, side, -0.3);
      if (i !== 4) s.strut(p, [p[0], y + 2.4, p[2]], 0.22, 0.22, CREAM);
      pts.push([
        p[0],
        y + (i === 4 ? 1.5 : 2.4),
        p[2] + (i === 4 ? side * 0.9 : 0),
      ]);
    }
    s.add(limb(pts, 0.15, 12, 4), CREAM);
    for (const x of [16, 21])
      s.add(
        lathe(
          [
            [0.9, 0],
            [0.9, 0.2],
            [0.45, 0.4],
            [0.45, 1.3],
            [0.75, 1.5],
            [0, 1.6],
          ],
          9
        ),
        IRON,
        [x, 26.6 + (x - 16) * 0.24, side * 3.4 + 1.9]
      );
  }
  s.within([18, 27, 1.9], [0, 0, 0.14], () => {
    s.add(drum(1.3, 1.3, 5, 12), IRON, [0, 1.4, 0], 1, [Math.PI / 2, 0, 0]);
    for (const z of [-1.8, 0, 1.8])
      s.add(drum(1.9, 1.9, 0.4, 12), LEAD, [0, 1.4, z], 1, [Math.PI / 2, 0, 0]);
  });
  const foot: At = [6, 23, 1.7];
  const head: At = [-6.5, 47, 6.5];
  const upTo = (k: number): At => [
    foot[0] + (head[0] - foot[0]) * k,
    foot[1] + (head[1] - foot[1]) * k,
    foot[2] + (head[2] - foot[2]) * k,
  ];
  s.add(limb([foot, upTo(0.5), head], [0.85, 0.4], 6, 9), rusty(0xd8a13a, 0.4));
  s.within(upTo(0.62), [0.2, 0, 0.48], () => {
    s.add(
      lathe(
        [
          [0.5, -1.4],
          [1.5, 0],
          [1.6, 1.8],
          [1.4, 1.8],
          [1.3, 0.2],
          [0, 0.2],
        ],
        12
      ),
      CREAM
    );
    s.add(hoop(1.6, 0.13, 14, 5), IRON, [0, 2, 0], 1, [Math.PI / 2, 0, 0]);
  });
  s.strut(
    [upTo(0.8)[0], upTo(0.8)[1], upTo(0.8)[2] - 4],
    [upTo(0.8)[0], upTo(0.8)[1], upTo(0.8)[2] + 4],
    0.35,
    0.35,
    RUST
  );
  glow.add(ball(9, 7), 0xffc25a, upTo(1.02), 0.75);
  s.add(rope([head, [12, 37, 4], [32, 32.4, 2.4]], 0.13, 12), ROPE);
  s.add(rope([upTo(0.8), [-9, 33, -4], [-13, 25, -11]], 0.13, 8), ROPE);
  s.add(rope([upTo(0.8), [-14, 33, 11], [-17, 25, 14.6]], 0.13, 8), ROPE);
  // Signal flags on the stay.
  [0xd2402a, 0xf2ead2, 0x2a7f8c, 0xe5ab2c, 0xd2402a].forEach((hex, i) => {
    const k = 0.18 + i * 0.15;
    s.add(
      sheet(
        (u, v) => [
          u * 2.6,
          -v * 2.2 * (1 - 0.35 * u),
          0.35 * Math.sin(u * 5 + i),
        ],
        4,
        2,
        { thick: 0.07, angle: 1.2 }
      ),
      hex,
      [
        -6.5 + 38 * k,
        47 - 15 * k - 3.6 * Math.sin(Math.PI * k) * 0.9 - 0.4,
        6.5 - 4 * k,
      ],
      1,
      [0, 0.2, -0.36]
    );
  });
  // Plates that came off her.
  for (const [x, z, t, k] of [
    [-17, 19.5, 0.4, 1],
    [8, -19, 2, 0.8],
    [-23, -18, 1, 0.9],
  ])
    s.add(
      sheet(
        (u, v) => [
          (u - 0.5) * 6,
          1.6 * u * u + 0.2 * Math.sin(v * 6),
          (0.5 - v) * 4.4,
        ],
        6,
        4,
        { thick: 0.3, keep: (u, v) => noise(u * 5, v * 5, x) > 0.24 }
      ),
      RUST,
      [x, 0.4, z],
      k,
      [0, t, 0.05]
    );
  s.barnacles(28, 3, 7, 0.9);
  s.weed(8, 6, 13, 5, 0, undefined, (p) => p.x < 7 && p.x > -17);
  s.sand(SAND.wrecks, [
    [18, 13, 12, 5, 3],
    [24, -10, 9, 5, 2.6],
    [-20.5, 14.5, 7, 4, 1.8],
    [-21, -14, 7, 4, 2],
    [13, -15, 8, 3.6, 1.8],
    [33, 0, 5, 6, 2],
    [31 + roll(), -19, 4, 3, 0.8],
  ]);
  return { body: s.done({ cell: 1, damp: 1.4 }), glow: glow.bare() };
}

// ----------------------------------------------------------- the stern

const MID = -12;
/** Half her width `x` along, at a height: she tucks in under the counter. */
function sternHalf(x: number, y: number): number {
  const u = (x + 22) / 44;
  const over =
    11.6 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.4) / 0.6) ** 2.6));
  const under = 11.4 * (1 - smooth(0.42, 0.86, u)) + 0.5;
  return Math.max(0.01, under + (over - under) * smooth(7, 14.5, y));
}

function propeller(s: Sculpt, at: At, r: number, spin: number): void {
  s.within(at, [spin, 0, 0], () => {
    s.add(
      lathe(
        [
          [0, -1.4],
          [0.9, -1.2],
          [1.1, 0],
          [0.8, 1.3],
          [0, 2.1],
        ],
        12,
        0.8
      ),
      BRONZE,
      [0, 0, 0],
      r / 5,
      [0, 0, -Math.PI / 2]
    );
    for (let i = 0; i < 4; i += 1)
      s.within([0, 0, 0], [(i * Math.PI) / 2, 0, 0], () =>
        s.add(
          sheet(
            (u, v) => {
              const w =
                1.75 *
                Math.sin(
                  Math.PI * Math.max(0.05, Math.min(0.97, 0.16 + 0.8 * v))
                ) **
                  0.8;
              const a = 0.95 - 0.55 * v;
              const c = (u - 0.5) * 2 * w;
              const curl = i === 1 ? 1.6 * smooth(0.6, 1, v) : 0;
              return [
                c * Math.sin(a) + curl,
                0.7 + v * 4.3 - curl * 0.5,
                c * Math.cos(a),
              ];
            },
            4,
            6,
            { thick: 0.24, angle: 0.9 }
          ),
          BRONZE,
          [0, 0, 0],
          r / 5
        )
      );
  });
}

/** Her deck is the ramp; nothing to drive through. */
export function linerstern(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const TOP = 27;
  const topAt = (x: number) => TOP + 1.6 * smooth(0, 22, x);
  for (const side of [-1, 1]) {
    s.add(
      sheet(
        (u, v) => {
          const t = side > 0 ? u : 1 - u;
          const from = -22.8 + 6.5 * noise(v * 21, side, 5);
          const x0 = from + (22 - from) * (1 - Math.max(0, 1 - t) ** 1.4);
          const y0 = -1.5 + v * (topAt(x0) + 1.5);
          const k =
            0.4 * smooth(0, 0.1, v) * smooth(1, 0.92, v) * smooth(0.9, 0.7, t);
          const [dx, dy] = ragged(x0, y0, side * 4, k);
          const [x, y] = [x0 + dx, y0 + dy];
          return [
            x + 1.6 * smooth(12, 27, y) * smooth(4, 22, x),
            y,
            MID + side * sternHalf(x, y),
          ];
        },
        26,
        13,
        {
          thick: 0.5,
          keep: (u, v) => {
            const t = side > 0 ? u : 1 - u;
            const x = -22 + 44 * (1 - Math.max(0, 1 - t) ** 1.4);
            const y = v * 28;
            return !(
              y > 9 &&
              y < 23 &&
              x < 14 &&
              noise(x * 0.3 + side * 5, y * 0.34, 3) > 0.74
            );
          },
        }
      ),
      sides
    );
    for (const [y, wide, hex] of [
      [7.6, 0.8, 0xe8dcc0],
      [22.8, 0.7, 0xd8a13a],
    ] as const)
      s.add(
        sheet(
          (u, v) => {
            const x = -16 + 37.9 * (side > 0 ? u : 1 - u);
            const yy = y + v * wide;
            return [
              x + 1.6 * smooth(12, 27, yy) * smooth(4, 22, x),
              yy,
              MID + side * (sternHalf(x, yy) + 0.3),
            ];
          },
          20,
          1,
          { thick: 0 }
        ),
        rusty(hex, 0.3, 3)
      );
    for (let i = 0; i < 8; i += 1) {
      if (i === 3) continue;
      const x = -14 + i * 4.1;
      const z = MID + side * (sternHalf(x, 19) + 0.3);
      const slope = (sternHalf(x + 0.3, 19) - sternHalf(x - 0.3, 19)) / 0.6;
      port(
        s,
        side > 0 && (i === 1 || i === 5) ? glow : null,
        [x + 1.2 * smooth(4, 22, x), 19, z],
        side > 0 ? Math.atan(-slope) : Math.PI + Math.atan(slope)
      );
    }
    for (let i = 0; i < 5; i += 1) {
      const x = -19 + i * 5.4;
      s.strut(
        [x, -1, MID + side * (sternHalf(x, 0) - 0.9)],
        [x, 26, MID + side * (sternHalf(x, 26) - 0.9)],
        0.9,
        0.5,
        RUST
      );
    }
    // A shaft, its bracket and its propeller.
    const z = MID + side * 6.4;
    s.add(drum(0.75, 0.75, 9, 9), RUST, [11, 6.4, z], 1, [0, 0, -Math.PI / 2]);
    s.strut([13.6, 6.4, z], [11.6, 13.4, MID + side * 5], 1.4, 0.5, LEAD);
    s.strut([13.6, 6.4, z], [11, 5.4, MID + side * 1], 1.4, 0.5, LEAD);
    propeller(s, [16, 6.4, z], 5.4, side > 0 ? 0.4 : 1.1);
  }
  // The rudder, hard over.
  s.within([17.6, 6.6, MID], [0, 0.42, 0], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const [c, d] = [Math.cos(a), Math.sin(a)];
          const long = 3.7 - 0.9 * Math.max(0, v - 0.7) * 2;
          return [2.6 + c * long, -7 + v * 13.4, -d * 0.55 * (1.15 - 0.6 * c)];
        },
        14,
        5,
        { thick: 0, isLoop: true, angle: 0.8 }
      ),
      LEAD
    );
    s.add(block(7, 0.4, 1.1), LEAD, [2.5, 6.4, 0]);
    s.add(drum(0.5, 0.5, 15, 8), RUST, [-1.2, 0.4, 0]);
  });
  // Decks in the open end, stairs that go nowhere, and a warm light.
  for (const [y, to, seed] of [
    [9.4, 6, 1],
    [18, 14, 4],
    [26, 21.6, 6],
  ])
    s.add(
      sheet(
        (u, v) => {
          const x = -21 + (to + 21) * u;
          return [
            x + (y > 20 ? 1.4 * smooth(4, 22, x) : 0),
            y + (topAt(x) - TOP) * (y / 26),
            MID + (0.5 - v) * 2 * Math.max(0.05, sternHalf(x, y) - 0.5),
          ];
        },
        15,
        6,
        {
          thick: 0.5,
          keep: (u, v) =>
            u > 0.2 * noise(v * 6, seed, 2) &&
            (y > 20 || noise(u * 6, v * 5, seed) < 0.8),
        }
      ),
      DECK
    );
  for (let i = 0; i < 7; i += 1)
    s.add(beam(1, 0.3, 4), CREAM, [-18 + i * 1.1, 10.4 + i * 1.15, MID + 4]);
  glow.add(ball(9, 7), 0xffb14a, [-15, 15.4, MID - 3], 0.8);
  s.add(
    limb(
      [
        [-15, 17.4, MID - 3],
        [-15, 16, MID - 3],
      ],
      0.1,
      2,
      4
    ),
    RUST
  );
  s.add(
    limb(
      [
        [-19.6, 8.4, -19],
        [-22.6, 8.4, -19],
        [-23.3, 7.4, -19],
        [-23.2, 4, -18.6],
      ],
      0.42,
      8,
      7
    ),
    RUST
  );
  // Up top: rails, a flagstaff, and the best seat on the sea bed.
  const rail: At[] = [];
  for (let i = 0; i <= 18; i += 1) {
    const a = (i / 18) * 2 - 1;
    const x =
      Math.abs(a) > 0.5
        ? 14 - (Math.abs(a) - 0.5) * 50
        : 14 + 7.6 * Math.sqrt(Math.max(0, Math.cos(a * Math.PI)));
    const z =
      MID +
      Math.sign(a) *
        (Math.abs(a) > 0.5
          ? sternHalf(x, 27) - 0.4
          : (sternHalf(14, 27) - 0.4) * Math.sin(Math.abs(a) * Math.PI) ** 0.8);
    const y = topAt(x);
    rail.push([x + 1.2 * smooth(4, 22, x), y + 2.4, z]);
    if (i !== 5)
      s.strut(
        [x + 1.2 * smooth(4, 22, x), y - 0.4, z],
        [x + 1.2 * smooth(4, 22, x), y + 2.4, z],
        0.22,
        0.22,
        CREAM
      );
  }
  s.add(limb(rail, 0.15, 28, 4), CREAM);
  s.add(
    limb(
      [
        [21, 28, MID],
        [24, 37, MID],
      ],
      [0.35, 0.18],
      2,
      7
    ),
    rusty(0xd8a13a, 0.3)
  );
  s.add(
    sheet(
      (u, v) => [
        -u * 7,
        -v * 4 * (1 - 0.15 * u) - 0.5 * Math.sin(u * 4),
        0.7 * Math.sin(u * 6),
      ],
      9,
      4,
      {
        thick: 0.1,
        angle: 1.2,
        keep: (u, v) => noise(u * 8, v * 4, 2) + u * 0.45 < 1,
      }
    ),
    (c, _x, y) => c.set(y > -1.7 ? 0xc9402a : y > -3 ? 0xf0e4c4 : 0x1f7f8a),
    [23.8, 36.6, MID]
  );
  s.within([6, 26.8, MID + 2], [0, -0.8, 0], () => {
    for (const z of [-0.9, 0.9]) {
      s.strut([-1.6, 0, z], [1.5, 2, z], 0.2, 0.2, 0x9a6a3c);
      s.strut([1.4, 0, z], [-1.3, 2.4, z], 0.2, 0.2, 0x9a6a3c);
    }
    s.add(
      strap(
        [
          [1.5, 2, 0],
          [0.4, 0.9, 0],
          [-0.6, 1.1, 0],
          [-1.4, 2.6, 0],
        ],
        () => 0.85,
        9,
        0.06
      ),
      (c, _x, _y, z) => c.set(Math.floor((z + 5) * 3) % 2 ? 0xf4ead2 : 0x1f8a92)
    );
    s.add(
      limb(
        [
          [-1.8, 0, 2],
          [-2, 4, 1.9],
          [-2.4, 6.6, 1.8],
        ],
        0.12,
        3,
        5
      ),
      0xe6dcc4
    );
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          return [
            Math.cos(a) * 3.4 * v,
            1.5 * (1 - v * v),
            -Math.sin(a) * 3.4 * v,
          ];
        },
        16,
        3,
        { thick: 0.08, isLoop: true, angle: 0.9 }
      ),
      (c, x, _y, z) =>
        c.set(
          Math.floor((Math.atan2(z, x) / Math.PI) * 4 + 8.02) % 2
            ? 0xe2512e
            : 0xf6ecd4
        ),
      [-2.4, 5.8, 1.8],
      1,
      [0.1, 0, 0.2]
    );
  });
  s.within([-8, 26, MID], [0, 0, 0], () => {
    // A funnel-shaped air vent or two.
    for (const [x, z, t] of [
      [0, -4, 0.5],
      [4, 5, 2.4],
    ])
      s.within([x, 0, z], [0, t, 0], () => {
        s.add(
          limb(
            [
              [0, 0, 0],
              [0, 2.4, 0],
              [0.5, 3.6, 0],
              [1.7, 4, 0],
            ],
            (u) => 0.85 + 0.75 * u ** 3,
            10,
            11
          ),
          CREAM
        );
        s.add(ball(12, 4), 0xa8301e, [1.72, 4, 0], [0.12, 1.4, 1.4]);
      });
  });
  // Her afterdeck, slid down beside her: planks, and a game still marked out.
  const ramp = FOOTPRINTS.linerstern.ramps[0];
  pave(s, ramp, 26, (i, k, long) => {
    const short = noise(i * 2.7, 1, 3) * 1.6;
    s.add(
      beam(long * 0.96, 0.5, ramp.wide + 1 - short),
      [0x92714c, 0x7f603e, 0xa4825a, 0x8a6845][(i * 7) % 4],
      [0, -0.28 + 0.1 * (i % 2), (short / 2) * (i % 2 ? 1 : -1)]
    );
    for (const z of [-7.2, 7.2])
      s.add(beam(long * 0.9, 0.12, 0.45), 0xece0c4, [0, 0.03, z]);
    if (i % 5 === 3)
      for (const z of [-1, 1])
        s.add(
          beam(3.6, 0.14, 0.7),
          k > 0.8 ? 0xd2402a : 0xe5ab2c,
          [0, 0.06, z * 1.2],
          1,
          [0, z * 0.75, 0]
        );
  });
  const deckAt = (x: number, z: number, dy: number): At => [
    x,
    ramp.high * rise((x + 20) / 40) + dy,
    z,
  ];
  for (const z of [6.4, 14, 21.6]) {
    const pts: At[] = [];
    for (let i = 0; i <= 8; i += 1) pts.push(deckAt(-19 + i * 4.8, z, -1));
    s.add(limb(pts, 0.55, 12, 4), RUST);
  }
  for (const z of [8, 20]) {
    s.strut([17, -1, z], deckAt(17, z, -1.2), 1.5, 1.5, RUST);
    s.strut([9, -1, z], deckAt(17, z, -3), 0.8, 0.8, RUST);
  }
  s.strut([17, 6, 8], [17, 6, 20], 0.8, 0.8, RUST);
  s.strut([15, 1, 8.4], [17, 11, 19.6], 0.5, 0.5, RUST);
  s.strut(deckAt(4, 5, -1.4), [4, 14, -1.4], 0.8, 0.8, RUST);
  s.strut(deckAt(14, 5, -1.4), [14, 15, -2], 0.8, 0.8, RUST);
  s.barnacles(42, 9, 7, 0.8);
  s.weed(10, 4, 12, 5, 0, undefined, (p) => p.z > 3);
  s.sand(SAND.wrecks, [
    [-15, -24, 10, 4, 2.4],
    [6, -23, 9, 4, 2],
    [-18, -1, 7, 4, 1.6],
    [16, -12, 9, 6, 1.4],
    [17, 20, 3, 3, 1],
    [17, 8, 3, 3, 1],
  ]);
  return { body: s.done({ cell: 1, damp: 1.4 }), glow: glow.bare() };
}

// ------------------------------------------------------ the containers

/** Folded steel: out, along, in, along. */
const fold = (x: number, deep: number) => {
  const k = (((x / 2.2) % 1) + 1) % 1;
  return (
    deep *
    (k < 0.15 ? k / 0.15 : k < 0.5 ? 1 : k < 0.65 ? (0.65 - k) / 0.15 : 0)
  );
};
interface BoxLook {
  /** Which ends are open: −x and +x. */
  open?: [boolean, boolean];
  /** Where a place on its top and sides goes: how far up from the straight. */
  lift?: (x: number) => number;
  seed?: number;
}
/** A shipping container along x, its foot at 0. */
function container(
  s: Sculpt,
  long: number,
  high: number,
  wide: number,
  hex: number,
  { open = [false, false], lift = () => 0, seed = 1 }: BoxLook = {}
): void {
  const paint = rusty(hex, 0.32, 4);
  const dark = rusty(new Color(hex).multiplyScalar(0.62).getHex(), 0.35, 4);
  const n = Math.round(long / 2.2) * 4;
  /** Corners of the folds, not places evenly along. */
  const at = (u: number) => {
    const i = Math.min(n, Math.max(0, u * n));
    const k = Math.floor(i);
    const step = [0, 0.15, 0.5, 0.65];
    const spot = (j: number) => (Math.floor(j / 4) + step[j % 4]) * 2.2;
    return (
      Math.min(long, spot(k) + (spot(k + 1) - spot(k)) * (i - k)) - long / 2
    );
  };
  const isOpen = open[0] || open[1];
  const thick = isOpen ? 0.3 : 0;
  const hole = (u: number, v: number) =>
    noise(u * long * 0.22, v * high * 0.3, seed * 5) < 0.86;
  for (const side of [-1, 1])
    s.add(
      sheet(
        (u, v) => {
          const x = at(side > 0 ? u : 1 - u);
          return [
            x,
            lift(x) + 0.3 + v * (high - 0.6),
            side * (wide / 2 - 0.5 + fold(x + long / 2, 0.42)),
          ];
        },
        n,
        isOpen ? 2 : 1,
        { thick, angle: 0.3, keep: isOpen ? hole : undefined }
      ),
      paint
    );
  s.add(
    sheet(
      (u, v) => {
        const x = at(u);
        return [
          x,
          lift(x) + high - 0.28 + fold(x + long / 2, 0.26),
          (0.5 - v) * (wide - 0.8),
        ];
      },
      n,
      1,
      { thick, angle: 0.3 }
    ),
    paint
  );
  for (const [i, end] of [-1, 1].entries()) {
    const x = (end * long) / 2;
    const y = lift(x);
    for (const z of [-1, 1])
      s.add(block(0.9, high, 0.9), dark, [
        x - end * 0.4,
        y + high / 2,
        z * (wide / 2 - 0.4),
      ]);
    for (const yy of [0.4, high - 0.4])
      s.add(block(0.9, 0.8, wide), dark, [x - end * 0.4, y + yy, 0]);
    if (open[i]) {
      // Doors, thrown back flat along its sides.
      for (const z of [-1, 1])
        s.within(
          [x, y + high / 2, z * (wide / 2 + 0.1)],
          [0, z * (end > 0 ? -1 : 1) * 0.16, 0],
          () =>
            door(s, -end * wide * 0.23, high - 1.4, wide * 0.46, paint, dark)
        );
      continue;
    }
    for (const z of [-1, 1])
      s.within(
        [x + end * 0.05, y + high / 2, z * wide * 0.235],
        [0, Math.PI / 2, 0],
        () => door(s, 0, high - 1.6, wide * 0.45, paint, dark)
      );
  }
  // The long rails.
  if (lift(long / 2) === 0 && lift(0) === 0)
    for (const z of [-1, 1])
      for (const y of [0.35, high - 0.3])
        s.add(block(long, 0.7, 0.7), dark, [0, y, z * (wide / 2 - 0.35)]);
  else
    for (const z of [-1, 1]) {
      const pts: At[] = [];
      for (let i = 0; i <= 8; i += 1) {
        const x = (i / 8 - 0.5) * long;
        pts.push([x, lift(x) + high - 0.42, z * (wide / 2 - 0.3)]);
      }
      s.add(limb(pts, 0.42, 12, 4), dark);
    }
}
/** One leaf of a door in x and y, with its locking bars. */
function door(
  s: Sculpt,
  x: number,
  high: number,
  wide: number,
  paint: Tint,
  dark: Tint
): void {
  s.add(block(wide, high, 0.35, 0.3), paint, [x, 0, 0]);
  for (const k of [-0.24, 0.24]) {
    s.add(beam(high * 0.96, 0.26, 0.26), dark, [x + k * wide, 0, 0.3], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(beam(1.6, 0.3, 0.2), dark, [x + k * wide + 0.5, -high * 0.12, 0.44]);
  }
}

function rubberDuck(s: Sculpt, at: At, size: number, turn: At): void {
  s.within(
    at,
    turn,
    () => {
      s.add(
        bend(ball(10, 7), (v) => {
          const t = Math.max(0, -v.x - 0.3);
          v.set(v.x * 1.25, v.y * 0.8 + t * t * 1.7, v.z);
        }),
        0xf5b820
      );
      s.add(ball(10, 7), 0xffcb38, [0.5, 1.05, 0], 0.66);
      s.add(ball(7, 4), 0xef6a18, [1.18, 0.98, 0], [0.36, 0.13, 0.34]);
      for (const z of [-1, 1])
        s.add(ball(5, 4), 0x14120f, [0.98, 1.28, z * 0.34], 0.12);
    },
    size
  );
}

/** Drives through the red one along x at z = −17: 19 clear and 12 high. */
export function containers(): Model {
  const s = new Sculpt();
  const [slope, deck] = FOOTPRINTS.containers.ramps;
  // The one to drive through: 19 clear and 12 high, along x at z = −17.
  s.within([-2, -0.25, -17], [0, 0, 0], () =>
    container(s, 40, 13.4, 20.6, 0xc9502c, { open: [true, true], seed: 3 })
  );
  // One lies across it, hanging over.
  s.within([-3, 13.4, -18], [0.03, 1.25, 0], () =>
    container(s, 31, 8.6, 9.6, 0x2b7f86)
  );
  // The deck, and the one that leans on it.
  s.within([deck.x, 0, deck.z], [0, Math.PI / 2, 0], () =>
    container(s, deck.wide, deck.base ?? 0, deck.long, 0x35526e)
  );
  const high = 8.6;
  s.within([slope.x, 0, slope.z], [0, 0, 0], () =>
    container(s, slope.long, high, slope.wide, 0xdb9d2c, {
      lift: (x) =>
        slope.high * rise(Math.max(0, Math.min(1, x / slope.long + 0.5))) -
        high,
    })
  );
  // Arrows, so everybody knows.
  pave(s, slope, 12, (i) => {
    if (i % 3 === 1)
      for (const z of [-1, 1])
        s.add(beam(5.4, 0.2, 1), 0xf4ead2, [0, 0.16, z * 1.75], 1, [
          0,
          z * 0.72,
          0,
        ]);
  });
  // The one on its end, not quite upright.
  s.within([-4, -1.5, -35], [0.1, 0.3, 0.1], () =>
    s.within([0, 15, 0], [0, 0, Math.PI / 2], () =>
      s.within([0, -5, 0], [0, 0, 0], () => container(s, 30, 10, 9.6, 0xd8cbb0))
    )
  );
  // The small one that burst: rubber ducks, by the hundred.
  s.within([17, -0.3, -36], [0.06, 0.3, 0], () =>
    container(s, 14, 7.6, 8, 0xa43a52, { open: [true, false], seed: 9 })
  );
  const roll = dice(7);
  for (let i = 0; i < 7; i += 1) {
    const k = i / 6;
    rubberDuck(
      s,
      [
        9.5 - 4.5 * k + 2 * roll(),
        0.9 + (i < 4 ? 1.1 - 0.3 * i : 0),
        -33.4 + 7 * (roll() - 0.5) * (0.5 + k),
      ],
      1.1 + 0.3 * roll(),
      [0.5 * (roll() - 0.5), roll() * 6, 0.5 * (roll() - 0.5)]
    );
  }
  rubberDuck(s, [21, 13.4 + 0.75, 33], 1.05, [0, 2.2, 0]);
  rubberDuck(s, [-32, 0.6, -5], 1.2, [0, -0.4, 0.2]);
  s.add(
    rope(
      [
        [-4, 25, -30.4],
        [-1, 20, -27],
        [2, 22, -22],
      ],
      0.16,
      12
    ),
    ROPE
  );
  s.barnacles(18, 5, 6, 1);
  s.weed(8, 8, 12.6, 4.5, 0, undefined, (p) => p.z > -7 || p.y < 16);
  s.sand(SAND.wrecks, [
    [-4, -36, 9, 6, 2],
    [27, 30, 4, 7, 2],
    [18, 35, 10, 4, 1.8],
    [17, -5, 10, 3, 1.6],
    [-20, 26, 9, 3.4, 1.5],
    [-16, 6, 9, 3, 1.4],
    [22, -36, 6, 6, 1.8],
    [-6, -28.6, 12, 2.6, 1.4],
  ]);
  return { body: s.done({ cell: 1, damp: 1.4 }) };
}

// ----------------------------------------------------------- the crane

const YELLOW = rusty(0xe2a21e, 0.36, 3);
const hazard: Tint = (c, x, y, z) =>
  c.set(Math.floor((x + y + z + 40) / 1.3) % 2 ? 0x24262a : 0xe8b02a);

export function crane(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const r: Slope = FOOTPRINTS.crane.ramps[0];
  const x0 = r.x - r.long / 2;
  const top = (x: number, z: number, down = 0): At => [
    x,
    r.high * rise((x - x0) / r.long) - down,
    z,
  ];
  const HALF = 6;
  // The jib, up which you go: plates on a long steel truss.
  pave(s, r, 29, (i, _k, long) => {
    s.add(
      beam(long * 0.94, 0.34, r.wide - 0.7),
      i % 2 ? rusty(0x7c8488, 0.45) : rusty(0x6c757b, 0.6),
      [0, -0.2, 0]
    );
    s.add(beam(0.3, 0.2, r.wide - 2), 0xa9b0b2, [0, 0.04, 0]);
    for (const z of [-1, 1])
      s.add(block(long * 0.98, 0.7, 0.8), i % 2 ? 0x24262a : 0xe8b02a, [
        0,
        -0.1,
        z * (HALF - 0.1),
      ]);
  });
  const N = 10;
  const spot = (i: number) => x0 + 1 + ((r.long - 1.4) * i) / N;
  for (const z of [-1, 1]) {
    const low: At[] = [];
    for (let i = 0; i <= N; i += 1) low.push(top(spot(i), z * 4.6, 4.6));
    s.add(limb(low, 0.42, 22, 6), YELLOW);
    for (let i = 0; i < N; i += 1) {
      if (top(spot(i + 1), 0, 0)[1] < 0.8) continue;
      s.strut(
        top(spot(i), z * 4.6, 4.6),
        top((spot(i) + spot(i + 1)) / 2, z * 5.6, 0.7),
        0.45,
        0.45,
        YELLOW
      );
      s.strut(
        top((spot(i) + spot(i + 1)) / 2, z * 5.6, 0.7),
        top(spot(i + 1), z * 4.6, 4.6),
        0.45,
        0.45,
        YELLOW
      );
    }
  }
  for (let i = 3; i <= N; i += 1) {
    s.strut(top(spot(i), -4.6, 4.6), top(spot(i), 4.6, 4.6), 0.4, 0.4, YELLOW);
    if (i < N)
      s.strut(
        top(spot(i), i % 2 ? -4.6 : 4.6, 4.6),
        top(spot(i + 1), i % 2 ? 4.6 : -4.6, 4.6),
        0.35,
        0.35,
        YELLOW
      );
  }
  // What it landed on: its own legs.
  for (const z of [-1, 1]) {
    for (const x of [-1, 1]) {
      s.strut(
        [17 + x * 3.4, 0.8, z * 12.4],
        [17 + x * 0.6, 14, z * 8.6],
        1.6,
        1.4,
        YELLOW
      );
      s.add(drum(1.3, 1.3, 0.8, 12), IRON, [17 + x * 3.4, 0.7, z * 12.6], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    }
    s.add(block(9, 1.5, 2), hazard, [17, 1.9, z * 12.4]);
    s.strut([15.2, 6.6, z * 10.8], [18.8, 6.6, z * 10.8], 0.7, 0.7, YELLOW);
    s.strut([17, 13, z * 8.6], [17, 5, -z * 11], 0.7, 0.6, YELLOW);
  }
  s.add(block(2.4, 1.8, 20), YELLOW, [17, 13.2, 0]);
  s.strut([17, 2, -12], [17, 2, 12], 1.2, 1.2, YELLOW);
  // The end of it: pulleys, and the hook, hanging down below you.
  const [tx, ty] = [r.x + r.long / 2, r.high];
  s.add(drum(2, 2, 0.7, 16), IRON, [tx - 0.6, ty - 2.8, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  for (const z of [-0.6, 0.6])
    s.add(
      limb(
        [
          [tx + 1.2, ty - 3, z],
          [tx + 1.2, 11, z * 0.8],
        ],
        0.12,
        2,
        4
      ),
      0x25282b
    );
  s.add(block(1.3, 3, 2.2, 0.25), hazard, [tx + 1.2, 9.6, 0]);
  s.add(
    limb(
      [
        [tx + 1.2, 8.4, 0],
        [tx + 1.2, 6.6, 0],
        [tx + 2.6, 5.6, 0],
        [tx + 2.4, 3.8, 0],
        [tx + 0.8, 3.3, 0],
        [tx - 0.5, 4.3, 0],
        [tx - 0.5, 5.3, 0],
      ],
      (u) => 0.5 - 0.25 * smooth(0.7, 1, u) + 0.2 * Math.sin(Math.PI * u),
      18,
      8
    ),
    IRON
  );
  for (const z of [-1, 1]) {
    s.add(drum(0.25, 0.25, 1, 6), IRON, [tx - 1, ty + 0.4, z * 6.4]);
    glow.add(ball(9, 7), 0xff4a2a, [tx - 1, ty + 1.2, z * 6.4], 0.6);
  }
  // The driver's cab on its broken tower. The kettle is still on.
  s.within([22, 0, -19], [0.05, -0.5, 0.1], () => {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        s.strut([x * 4.2, -1, z * 4], [x * 3.4, 7, z * 3.4], 1, 1, YELLOW);
    for (const z of [-1, 1])
      s.strut([-4, 0.5, z * 3.8], [3.5, 6.5, z * 3.4], 0.5, 0.5, YELLOW);
    for (const x of [-1, 1])
      s.strut([x * 3.8, 0.5, -3.8], [x * 3.5, 6.5, 3.4], 0.5, 0.5, YELLOW);
    s.add(block(11, 0.9, 9.4), hazard, [0, 7.3, 0]);
    s.add(block(6.4, 7.6, 7.8, 0.1), YELLOW, [-1.8, 11.4, 0]);
    s.add(block(3.6, 7, 6, 0.12), rusty(0xe8dcc0, 0.3), [3.1, 11, 0]);
    s.add(
      beam(11.4, 0.6, 9, {
        seg: 4,
        curve: (u) => [0.5 * Math.sin(Math.PI * u), 0],
      }),
      rusty(0xb8402a, 0.4),
      [0, 15.4, 0]
    );
    glow.within([22, 0, -19], [0.05, -0.5, 0.1], () => {
      glow.add(block(0.2, 3, 4.4), 0xffc060, [4.86, 12, 0]);
      for (const z of [-1, 1])
        glow.add(block(2, 2.6, 0.2), 0xffb04c, [3.2, 12.1, z * 3.02]);
    });
    for (const z of [-0.75, 0.75])
      s.add(beam(0.4, 3.2, 0.25), CREAM, [4.95, 12, z]);
    s.add(beam(0.4, 0.25, 4.6), CREAM, [4.95, 12.4, 0]);
    // A drum of wire at the back.
    s.add(
      drum(2.4, 2.4, 5, 14),
      (c, _x, y) => c.set(Math.floor(y * 4 + 50) % 2 ? 0x3a3e42 : 0x5a5f63),
      [-6.4, 10.4, 0],
      1,
      [Math.PI / 2, 0, 0]
    );
    for (const z of [-1, 1])
      s.add(drum(3.2, 3.2, 0.4, 14), hazard, [-6.4, 10.4, z * 2.7], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    s.add(
      limb(
        [
          [-3, 15.4, 2],
          [-3, 18, 2],
          [-3.4, 18.6, 2],
        ],
        0.35,
        5,
        6
      ),
      IRON
    );
  });
  s.add(
    limb(
      [
        [15.6, 12, -20],
        [10, 14, -12],
        [6, 11.4, -5.6],
      ],
      0.16,
      10,
      4
    ),
    0x25282b
  );
  s.add(
    limb(
      [
        [16, 9, -22.4],
        [13, 5, -26],
        [8, 1, -28],
        [2, 0.3, -24],
        [-2, 0.3, -20],
      ],
      0.16,
      14,
      4
    ),
    0x25282b
  );
  // The weight that fell off the back.
  s.within([10, 3.6, -22], [0.2, 0.5, 0.35], () => {
    s.add(block(6.6, 7, 5, 0.1), patchy(0x77726a, 0x8f8a80, 2), [0, 0, 0]);
    s.add(block(6.8, 1.4, 5.2, 0.2), hazard, [0, 1.4, 0]);
    s.add(hoop(0.9, 0.24, 12, 5), IRON, [0, 3.9, 0]);
  });
  s.barnacles(44, 6, 6, 0.75);
  s.weed(10, 3, 5, 4, 0, undefined, (p) => Math.abs(p.z) < 7);
  s.sand(SAND.wrecks, [
    [10, -22, 6.5, 5.6, 2],
    [17, 12.6, 7, 4, 1.4],
    [17, -12, 7, 3.6, 1.3],
    [23, -19, 8, 7, 1.4],
    [-20, 8, 9, 2.6, 1.2],
    [-22, -8, 10, 2.6, 1.1],
  ]);
  return { body: s.done({ cell: 0.95, damp: 1.4 }), glow: glow.bare() };
}
