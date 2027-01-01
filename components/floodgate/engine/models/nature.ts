import {
  BufferAttribute,
  BufferGeometry,
  Color,
  IcosahedronGeometry,
  Vector3,
} from "three";
import {
  along,
  ball,
  bend,
  crease,
  dice,
  fbm,
  limb,
  mossy,
  noise,
  rock,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import { finish, pieces, sheet } from "./kit";

/** What grows, and stones. Drawn by the hundred: under 700 triangles each. */

const PI = Math.PI;

/** Loose triangles with their own paint and normals (soft, as leaves are). */
class Leaves {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly t: number[] = [];

  /** `up`: the way it is lit from, so that a crown shades as one. */
  tri(a: Vector3, b: Vector3, c: Vector3, up: Vector3, tones: At): this {
    [a, b, c].forEach((v, i) => {
      this.p.push(v.x, v.y, v.z);
      this.n.push(up.x, up.y, up.z);
      this.t.push(tones[i]);
    });
    return this;
  }

  done(): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, list: number[], n: number) =>
      g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
    set("position", this.p, 3);
    set("normal", this.n, 3);
    set("tone", this.t, 1);
    return g;
  }
}

interface Crown {
  at: At;
  r: At;
}
/** A leafy crown: lumps, with tufts of leaves standing out all over them. */
function foliage(
  s: Sculpt,
  crowns: readonly Crown[],
  tufts: number,
  size: number,
  paint: Tint,
  seed: number
): void {
  const roll = dice(seed);
  for (const [i, { at, r }] of crowns.entries())
    s.add(
      crease(
        bend(new IcosahedronGeometry(1, 1), (v) =>
          v.multiplyScalar(
            0.8 + 0.34 * noise(v.x * 2 + i * 5, v.y * 2, v.z * 2)
          )
        ),
        1.5
      ),
      paint,
      at,
      r
    );
  const leaves = new Leaves();
  const [A, B, C, N, P, S, T] = Array.from({ length: 7 }, () => new Vector3());
  const all = crowns.reduce((sum, c) => sum + c.r[0] * c.r[1], 0);
  for (const { at, r } of crowns) {
    const n = Math.round((tufts * r[0] * r[1]) / all);
    for (let i = 0; i < n; i += 1) {
      const y = 1 - (1.72 * (i + 0.5)) / n;
      const a = i * 2.39996 + seed;
      const q = Math.sqrt(Math.max(0, 1 - y * y));
      N.set(Math.cos(a) * q, y, Math.sin(a) * q);
      P.set(
        at[0] + N.x * r[0] * 0.9,
        at[1] + N.y * r[1] * 0.9,
        at[2] + N.z * r[2] * 0.9
      );
      // Not where another lump already is.
      const isIn = crowns.some(
        (c) =>
          c.at !== at &&
          Math.hypot(
            (P.x - c.at[0]) / c.r[0],
            (P.y - c.at[1]) / c.r[1],
            (P.z - c.at[2]) / c.r[2]
          ) < 0.8
      );
      if (isIn) continue;
      S.set(-N.z, 0.2, N.x).normalize();
      T.crossVectors(N, S).normalize();
      const big = size * (0.75 + 0.6 * roll());
      const spin = roll() * 6;
      const k = 0.92 + 0.42 * roll();
      const tip = N.clone()
        .addScaledVector(T, -0.35)
        .setLength(big * 0.75)
        .add(P);
      const foot = [0, 1, 2].map((e) => {
        const b = spin + (e * PI * 2) / 3;
        return new Vector3()
          .copy(P)
          .addScaledVector(S, Math.cos(b) * big)
          .addScaledVector(T, Math.sin(b) * big)
          .addScaledVector(N, -big * 0.12);
      });
      for (let e = 0; e < 3; e += 1) {
        const [f, g] = [foot[e], foot[(e + 1) % 3]];
        A.copy(g).sub(f);
        B.copy(tip).sub(f);
        C.crossVectors(A, B).normalize();
        leaves.tri(f, g, tip, C.add(N).add(N).normalize().clone(), [
          k * 0.8,
          k * 0.8,
          k * 1.22,
        ]);
      }
    }
  }
  s.add(leaves.done(), paint);
}

const BARK: Tint = (c, x, y, z) =>
  c
    .set(0x6f5238)
    .lerp(new Color(0x9a7a52), noise(x * 9, y * 1.6, z * 9))
    .multiplyScalar(0.72 + 0.36 * smooth(0, 1, y));

/** Two greens in drifts, warmer where the sun gets at it. */
const leafy =
  (a: number, b: number, sun: number, top: number): Tint =>
  (c, x, y, z, _nx, ny) => {
    c.set(a).lerp(new Color(b), fbm(x * 0.8 + 3, y * 0.8, z * 0.8));
    c.lerp(
      new Color(sun),
      0.5 * smooth(0.1, 1, ny) * smooth(top * 0.4, top, y)
    );
  };

export function oak(): BufferGeometry {
  const s = new Sculpt();
  s.add(
    bend(
      limb(
        [
          [0, -0.4, 0],
          [0.02, 0.5, 0.02],
          [-0.08, 1.3, 0.05],
          [0.06, 2.4, 0],
        ],
        (u) => 0.27 + 0.32 * (1 - smooth(0, 0.42, u)) - 0.08 * u,
        6,
        8
      ),
      (v) => {
        // Roots.
        const a = Math.atan2(v.z, v.x);
        const k = 1 + 0.35 * Math.cos(a * 4 + 1) * (1 - smooth(0, 0.75, v.y));
        v.x *= k;
        v.z *= k;
      }
    ),
    BARK
  );
  for (const [x, y, z] of [
    [-1.05, 2.7, 0.35],
    [1.1, 2.6, -0.2],
  ])
    s.add(
      limb(
        [
          [0, 1.3, 0],
          [x * 0.5, 1.9, z * 0.5],
          [x, y, z],
        ],
        [0.17, 0.09],
        3,
        5
      ),
      BARK
    );
  foliage(
    s,
    [
      { at: [0.05, 3.7, 0], r: [1.45, 1.25, 1.4] },
      { at: [-1.2, 2.85, 0.35], r: [0.98, 0.8, 0.95] },
      { at: [1.2, 2.95, -0.1], r: [1.0, 0.85, 1.0] },
      { at: [0.1, 2.75, 1.05], r: [0.9, 0.7, 0.8] },
    ],
    118,
    0.33,
    leafy(0x47702a, 0x6b8c30, 0xc2b04a, 4.8),
    4
  );
  return finish(s, { cell: 0.34, shade: [0.3, 0.36, 0.26] });
}

/** One tier of a fir: branches that droop, their ends lighter. */
function tier(
  s: Sculpt,
  y: number,
  r: number,
  h: number,
  n: number,
  seed: number
) {
  const roll = dice(seed);
  const g = new Leaves();
  const turn = roll() * 6;
  const top = new Vector3(0, y + h, 0);
  const under = new Vector3(0, y + h * 0.25, 0);
  const rim = Array.from({ length: n * 2 }, (_, i) => {
    const a = turn + (i / (n * 2)) * PI * 2;
    const isTip = i % 2 === 0;
    const out = r * (isTip ? 0.9 + 0.26 * roll() : 0.56);
    return new Vector3(
      Math.cos(a) * out,
      y + (isTip ? -0.1 * h * roll() : 0.3 * h),
      Math.sin(a) * out
    );
  });
  for (let i = 0; i < n * 2; i += 1) {
    const [a, b] = [rim[i], rim[(i + 1) % (n * 2)]];
    const isTip = i % 2 === 0;
    const out = new Vector3().crossVectors(
      new Vector3().subVectors(top, a),
      new Vector3().subVectors(b, a)
    );
    if (out.y < 0) out.negate();
    out
      .normalize()
      .add(new Vector3(0, 0.25, 0))
      .normalize();
    const k = 0.9 + 0.25 * roll();
    const [ta, tb] = isTip ? [1.45 * k, 0.75] : [0.75, 1.45 * k];
    g.tri(b, a, top, out, [tb, ta, 0.72]);
    g.tri(a, b, under, new Vector3(0, -1, 0), [0.5, 0.5, 0.3]);
  }
  s.add(g.done(), pieces(0x2d5a3e, 0x3c6b3c, 0x4b7038), [0, 0, 0]);
}

export function pine(): BufferGeometry {
  const s = new Sculpt();
  s.add(
    limb(
      [
        [0, -0.4, 0],
        [0.02, 1, 0],
        [0, 3, 0],
      ],
      (u) => 0.26 - 0.12 * u + 0.12 * (1 - smooth(0, 0.3, u)),
      4,
      7
    ),
    BARK
  );
  const n = 9;
  for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1);
    tier(
      s,
      1.05 + 4.1 * u ** 0.92,
      1.55 * (1 - u) ** 0.85 + 0.2,
      1.15 - 0.35 * u,
      11 - Math.floor(u * 5),
      i + 2
    );
  }
  return finish(s, { cell: 0.3, shade: [0.32, 0.4, 0.36] });
}

export function palm(): BufferGeometry {
  const s = new Sculpt();
  const trunk = (u: number): At => [
    0.42 * u * u,
    u * 4.4 - 0.3,
    0.1 * Math.sin(u * 3),
  ];
  s.add(
    limb(
      [0, 0.25, 0.5, 0.75, 1].map(trunk),
      (u) =>
        (0.17 + 0.17 * (1 - smooth(0, 0.22, u))) *
        (1 + 0.13 * (Math.round(u * 14) % 2)),
      14,
      6,
      false,
      0.5
    ),
    (c, x, y, z) =>
      c
        .set(0x9a7c56)
        .lerp(new Color(0x6d5238), noise(x * 5, y * 7, z * 5))
        .multiplyScalar(0.8 + 0.3 * smooth(0, 1, y))
  );
  const crown = new Vector3(...trunk(1));
  const g = new Leaves();
  const roll = dice(5);
  const fronds = 10;
  const seg = 7;
  for (let i = 0; i < fronds; i += 1) {
    const a = (i / fronds) * PI * 2 + 0.3 * roll();
    const long = 1.7 + 0.3 * roll();
    const lift = i % 2 ? 0.95 : 0.35;
    const out = new Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new Vector3(-out.z, 0, out.x);
    const spine = (u: number) =>
      crown
        .clone()
        .addScaledVector(out, long * (u - 0.12 * u * u))
        .add(
          new Vector3(
            0,
            lift * u * 1.5 - 1.95 * u * u * (0.75 + 0.3 * (i % 2)),
            0
          )
        );
    const edge = (j: number, k: number) => {
      const u = j / seg;
      const half = 0.36 * Math.sin(PI * Math.min(0.96, 0.16 + 0.8 * u)) ** 0.8;
      return spine(Math.min(1, u + 0.1))
        .addScaledVector(side, k * half)
        .add(new Vector3(0, -half * 0.55, 0));
    };
    const bright = 0.85 + 0.35 * roll();
    for (let j = 0; j < seg; j += 1) {
      const [p, q] = [spine(j / seg), spine((j + 1) / seg)];
      for (const k of [-1, 1]) {
        // One leaflet: from the spine out to a point, seen from both sides.
        const tip = edge(j + 0.4, k);
        const n = new Vector3(0, 1, 0)
          .addScaledVector(side, k * 0.55)
          .addScaledVector(out, 0.2)
          .normalize();
        const [x, y] = k > 0 ? [q, p] : [p, q];
        g.tri(x, y, tip, n, [bright * 0.8, bright * 0.8, bright * 1.35]);
        g.tri(
          y,
          x,
          tip,
          n
            .clone()
            .multiplyScalar(-0.4)
            .add(new Vector3(0, 0.3, 0))
            .normalize(),
          [0.5, 0.5, 0.75]
        );
      }
    }
  }
  s.add(g.done(), pieces(0x4f7f2f, 0x6f9836, 0xa99a45));
  for (let i = 0; i < 4; i += 1)
    s.add(
      ball(6, 4),
      0x6a4526,
      [
        crown.x + Math.cos(i * 1.7) * 0.22,
        crown.y - 0.2,
        crown.z + Math.sin(i * 1.7) * 0.22,
      ],
      0.17
    );
  return finish(s, { cell: 0.34, shade: [0.36, 0.42, 0.28] });
}

/** A ribbed limb of cactus along points in one upright plane, round-ended. */
function ribbed(
  s: Sculpt,
  points: readonly At[],
  r: number,
  ribs: number,
  rows: number
): void {
  const path = along(points, 25);
  s.add(
    sheet(
      (u, v) => {
        const i = Math.min(23, Math.floor(v * 24));
        const k = v * 24 - i;
        const [p, q] = [path[i], path[i + 1]];
        const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
        const long = Math.hypot(dx, dy) || 1;
        const a = u * PI * 2;
        const end = 0.8;
        const cap =
          v > end
            ? Math.sqrt(Math.max(0, 1 - ((v - end) / (1 - end)) ** 2))
            : 0.86 + 0.14 * smooth(0, 0.5, v);
        const out = r * cap * (1 + 0.17 * Math.cos(a * ribs));
        const [c, d] = [Math.cos(a) * out, Math.sin(a) * out];
        return [
          p[0] + dx * k + (dy / long) * c,
          p[1] + dy * k - (dx / long) * c,
          p[2] + (q[2] - p[2]) * k - d,
        ];
      },
      ribs * 2,
      rows,
      { thick: 0, isLoop: true, angle: 0.25 }
    ),
    (c, x, y, z) => {
      c.set(0x3f7040).lerp(new Color(0x6d9148), noise(x * 2, y * 0.9, z * 2));
      c.lerp(new Color(0xa58a55), 0.6 * (1 - smooth(-0.1, 0.5, y)));
    }
  );
}

export function cactus(): BufferGeometry {
  const s = new Sculpt();
  ribbed(
    s,
    [
      [0, -0.3, 0],
      [0.02, 1.2, 0],
      [0, 3.3, 0],
    ],
    0.4,
    9,
    9
  );
  ribbed(
    s,
    [
      [0.2, 1.25, 0],
      [0.72, 1.3, 0.04],
      [0.86, 1.65, 0.05],
      [0.86, 2.55, 0.05],
    ],
    0.24,
    6,
    8
  );
  ribbed(
    s,
    [
      [-0.2, 0.95, 0],
      [-0.66, 1.0, -0.05],
      [-0.78, 1.3, -0.06],
      [-0.78, 1.95, -0.06],
    ],
    0.21,
    6,
    7
  );
  for (const [x, y, z] of [
    [0.02, 3.3, 0],
    [0.17, 3.24, 0.12],
    [0.86, 2.55, 0.05],
    [-0.78, 1.95, -0.06],
  ])
    s.add(ball(5, 3), 0xe8577a, [x, y, z], [0.1, 0.09, 0.1]);
  return finish(s, { cell: 0.22, shade: [0.3, 0.38, 0.32] });
}

export function bush(): BufferGeometry {
  const s = new Sculpt();
  foliage(
    s,
    [
      { at: [0.05, 0.52, 0], r: [0.72, 0.6, 0.7] },
      { at: [-0.55, 0.32, 0.2], r: [0.46, 0.42, 0.46] },
      { at: [0.58, 0.32, 0.15], r: [0.46, 0.4, 0.46] },
    ],
    84,
    0.2,
    leafy(0x4b6f2c, 0x7a9038, 0xc9b851, 1.1),
    7
  );
  const roll = dice(2);
  for (let i = 0; i < 8; i += 1) {
    const a = i * 2.4;
    s.add(
      ball(4, 3),
      [0xe0563c, 0xf0c04a][i % 2],
      [
        Math.cos(a) * (0.35 + 0.3 * roll()),
        0.85 - 0.05 * i,
        0.1 + Math.sin(a) * (0.35 + 0.3 * roll()),
      ],
      0.07
    );
  }
  return finish(s, { cell: 0.2, shade: [0.32, 0.38, 0.26] });
}

export function boulder(): BufferGeometry {
  const s = new Sculpt();
  const stone = mossy(
    (c, x, y, z) =>
      c
        .set(0xb0a99d)
        .lerp(new Color(0x877f79), fbm(x * 1.4, y * 3.2 + x, z * 1.4))
        .lerp(new Color(0xb58e62), 0.35 * (1 - smooth(-0.4, 0.4, y))),
    0x71803a,
    0.42,
    0.9
  );
  s.add(rock(3, 3, 13), stone, [-0.1, 0.72, 0], [1.5, 1.15, 1.25]);
  s.add(rock(8, 2, 9), stone, [1.05, 0.25, 0.75], [0.5, 0.42, 0.46]);
  s.add(rock(5, 1, 7), stone, [-1.05, 0.16, 0.85], [0.34, 0.28, 0.3]);
  return finish(s, { cell: 0.3, grain: 0.4 });
}
