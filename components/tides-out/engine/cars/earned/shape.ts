import {
  CatmullRomCurve3,
  Color,
  IcosahedronGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import {
  ball,
  bend,
  crease,
  dice,
  lathe,
  limb,
  noise,
  smooth,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarSculpt } from "../road/kit";
import { mesh } from "../wild/shape";

/** What the earned cars, and the pieces of them, are put together from. */

export type Paint = number | Tint;
/** The bodywork and its trimmings: the garage's paints on a car, colours of
 *  their own on a piece that is picked up. */
export interface Wear {
  main: Paint;
  trim: Paint;
}

/** Gold you can tell from brass: rich, dark underneath, bright on top. It is
 *  not marked as metal, which the car's paint would turn pale. */
export const gilt = (lo = 0xa8600a, mid = 0xffb51c, hi = 0xfff2a8): Tint => {
  const [a, b, d] = [lo, mid, hi].map((x) => new Color(x));
  return (c, x, y, z, nx, ny, nz) => {
    const k = ny + 0.35 * nx + 0.2 * nz + 0.25 * (noise(x, y, z) - 0.5);
    c.lerpColors(a, b, smooth(-0.8, 0.1, k)).lerp(d, smooth(0.35, 0.95, k));
  };
};
export const GILT = gilt();

/** A smooth curve through [x, v], flat beyond its ends, never overshooting. */
export function through(
  points: readonly (readonly [number, number])[]
): (x: number) => number {
  const n = points.length;
  const step = (i: number) =>
    (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);
  const slope = points.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [a, b] = [step(i - 1), step(i)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (points[i + 1][0] < x) i += 1;
    const h = points[i + 1][0] - points[i][0];
    const u = (x - points[i][0]) / h;
    const [u2, u3] = [u * u, u * u * u];
    return (
      (2 * u3 - 3 * u2 + 1) * points[i][1] +
      (u3 - 2 * u2 + u) * h * slope[i] +
      (3 * u2 - 2 * u3) * points[i + 1][1] +
      (u3 - u2) * h * slope[i + 1]
    );
  };
}

type Flat = readonly [number, number];
/** `n` places evenly round a smooth loop through `points`. */
export const loop = (points: readonly Flat[], n: number): [number, number][] =>
  new CatmullRomCurve3(
    points.map(([x, y]) => new Vector3(x, y, 0)),
    true,
    "centripetal"
  )
    .getSpacedPoints(n)
    .slice(0, n)
    .map((p) => [p.x, p.y]);
/** ... and along an open one. */
export const line = (points: readonly Flat[], n: number): [number, number][] =>
  new CatmullRomCurve3(
    points.map(([x, y]) => new Vector3(x, y, 0)),
    false,
    "centripetal"
  )
    .getSpacedPoints(n - 1)
    .map((p) => [p.x, p.y]);

/** A cone with a curve in it: teeth, claws, horns, spines. Its foot is at 0,
 *  its tip `h` up and `hook` over towards +x. */
export const fang = (r: number, h: number, hook = 0, n = 5): BufferGeometry =>
  crease(
    bend(
      lathe(
        n < 6
          ? [
              [r, 0],
              [r * 0.7, h * 0.55],
              [0, h],
            ]
          : [
              [r, 0],
              [r * 0.86, h * 0.35],
              [r * 0.52, h * 0.72],
              [0, h],
            ],
        n,
        1.2
      ),
      (v) => {
        v.x += hook * (v.y / h) ** 2;
      }
    ),
    1.2
  );

/** A cut stone, its point down -y, its flat face up, 1 in radius. */
export const cutStone = (n = 8): BufferGeometry =>
  crease(
    lathe(
      [
        [0, -0.95],
        [0.62, -0.42],
        [1, 0],
        [0.94, 0.14],
        [0.58, 0.42],
        [0, 0.42],
      ],
      n,
      0.01
    ),
    0.01
  );

/** Each face of it catches its own light, though nothing shines on it. */
export const sparkle = (hex: number): Tint => {
  const p = new Color(hex);
  const [lo, hi] = [
    p.clone().multiplyScalar(0.42),
    p.clone().lerp(new Color(0xffffff), 0.72),
  ];
  return (c, _x, _y, _z, nx, ny, nz) => {
    const k = 0.5 + 0.5 * Math.sin(nx * 5.1 + ny * 3.7 + nz * 7.3 + 1.2);
    c.lerpColors(lo, p, smooth(0, 0.5, k)).lerp(hi, smooth(0.72, 1, k));
  };
};

/** A lump of gold as it came out of the ground: all flats. */
export function lump(seed: number, detail = 1, rough = 0.34): BufferGeometry {
  const roll = dice(seed);
  const moved = new Map<string, number>();
  const g = new IcosahedronGeometry(1, detail);
  return crease(
    bend(g, (v) => {
      const key = [v.x, v.y, v.z].map((x) => Math.round(x * 90)).join();
      let k = moved.get(key);
      if (k === undefined) moved.set(key, (k = 1 - rough * roll()));
      v.multiplyScalar(k);
    }),
    0.01
  );
}

/** Rubs the corners of something about, the same way wherever it is cut, and
 *  leaves it all flats. */
export const hewn = (
  g: BufferGeometry,
  rough: number,
  seed = 1
): BufferGeometry =>
  crease(
    bend(g, (v) => {
      const at = (k: number) =>
        noise(v.x * 1.7 + seed * 9.1 + k * 31, v.y * 1.7 + k * 7, v.z * 1.7) -
        0.5;
      const [a, b, c] = [at(1), at(2), at(3)];
      v.set(v.x + a * rough, v.y + b * rough, v.z + c * rough);
    }),
    0.01
  );

/** A crown standing on 0, 0, 0: a band, points with balls on, stones, and the
 *  cap inside it. */
export function crown(
  s: CarSculpt,
  lit: CarSculpt,
  gold: Paint,
  {
    r = 1,
    points = 7,
    cap = 0x8a1430 as Paint | null,
    n = 28,
    /** How long its points are. */
    tall = 1,
    gems = [0xe0244a, 0x26b8e8, 0x33c26a],
    lean = 0.22,
  } = {}
): void {
  const out = (y: number) => r * (1 + lean * y);
  // Band and points are one sheet of metal, its top edge up and down.
  const ring = points * 4;
  const top = (i: number) =>
    0.5 + [0, 0.32, 0.8, 0.32][((i % 4) + 4) % 4] * tall;
  const tip = 0.5 + 0.87 * tall;
  const rows = 3;
  const at = (i: number, j: number, thick: number): At => {
    const y = (j / rows) * top(i);
    const a = (i / ring) * Math.PI * 2;
    const f = out(y) - thick;
    return [Math.cos(a) * f, y * r, Math.sin(a) * f];
  };
  const v: number[] = [];
  const ix: number[] = [];
  const row = (rows + 1) * 2;
  for (let i = 0; i < ring; i += 1)
    for (const thick of [0, 0.1 * r])
      for (let j = 0; j <= rows; j += 1) v.push(...at(i, j, thick));
  for (let i = 0; i < ring; i += 1) {
    const [a, b] = [i * row, ((i + 1) % ring) * row];
    const m = rows + 1;
    for (let j = 0; j < rows; j += 1) {
      ix.push(a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1);
      ix.push(a + m + j, b + m + j, a + m + j + 1);
      ix.push(b + m + j, b + m + j + 1, a + m + j + 1);
    }
    const [o, q] = [a + rows, b + rows];
    ix.push(o, o + m, q, q, o + m, q + m);
  }
  s.add(mesh(v, ix, 0.7), gold);
  for (const [y, t] of [
    [0.04, 0.09],
    [0.42, 0.055],
  ])
    s.add(
      limb(
        Array.from({ length: 14 }, (_, i): At => {
          const a = (i / 14) * Math.PI * 2;
          const f = out(y) + 0.02 * r;
          return [Math.cos(a) * f, y * r, Math.sin(a) * f];
        }),
        t * r,
        n,
        4,
        true
      ),
      gold
    );
  for (let i = 0; i < points; i += 1) {
    const a = ((i * 4 + 2) / ring) * Math.PI * 2;
    const f = out(tip) - 0.05 * r;
    s.add(
      ball(7, 5),
      gold,
      [Math.cos(a) * f, tip * r, Math.sin(a) * f],
      0.15 * r
    );
    // A stone under each point.
    const d = new Vector3(Math.cos(a), 0, Math.sin(a));
    const g = out(0.23);
    lit.stand(
      cutStone(6),
      sparkle(gems[i % gems.length]),
      [d.x * g, 0.23 * r, d.z * g],
      d,
      0.17 * r
    );
  }
  if (cap === null) return;
  s.add(
    lathe(
      [
        [0.96, 0.05],
        [1.06, 0.4],
        [0.98, 0.72],
        [0.6, 0.98],
        [0, 1.06],
      ],
      16,
      1.2
    ),
    cap,
    [0, 0, 0],
    [r * 0.94, r * 0.92, r * 0.94]
  );
}

/** Sea King's trident, standing on 0, 0, 0, `high` tall, its prongs across z. */
export function trident(
  s: CarSculpt,
  lit: CarSculpt,
  gold: Paint,
  shaft: Paint,
  high: number,
  k = 1
): void {
  const neck = high - 2.1 * k;
  s.add(
    limb(
      [
        [0, 0, 0],
        [0, neck / 2, 0],
        [0, neck, 0],
      ],
      0.13 * k,
      3,
      8
    ),
    shaft
  );
  for (const y of [0.12, neck * 0.36, neck * 0.52, neck - 0.1])
    s.add(
      lathe(
        [
          [0.13, -0.16],
          [0.23, -0.06],
          [0.23, 0.06],
          [0.13, 0.16],
        ].map(([r, h]): [number, number] => [r * k, h * k]),
        8,
        0.6
      ),
      gold,
      [0, y, 0]
    );
  // The head: a cup, a curl each side, three barbed points.
  s.add(
    lathe(
      [
        [0.13, -0.3],
        [0.34, 0.02],
        [0.26, 0.3],
        [0.12, 0.46],
      ].map(([r, h]): [number, number] => [r * k, h * k]),
      10,
      0.8
    ),
    gold,
    [0, neck, 0]
  );
  for (const z of [1, -1]) {
    s.add(
      limb(
        [
          [0, neck + 0.1 * k, 0],
          [0, neck + 0.12 * k, z * 0.5 * k],
          [0, neck + 0.5 * k, z * 0.86 * k],
          [0, neck + 1.25 * k, z * 0.74 * k],
        ],
        (u) => (0.17 - 0.05 * u) * k,
        9,
        7
      ),
      gold
    );
    s.add(
      limb(
        [
          [0, neck + 0.1 * k, z * 0.42 * k],
          [0, neck - 0.3 * k, z * 0.72 * k],
          [0, neck - 0.24 * k, z * 0.98 * k],
          [0, neck + 0.02 * k, z * 0.92 * k],
        ],
        (u) => (0.1 - 0.06 * u) * k,
        7,
        5
      ),
      gold
    );
    point(s, gold, [0, neck + 1.2 * k, z * 0.74 * k], 0.72 * k);
  }
  s.add(
    limb(
      [
        [0, neck, 0],
        [0, neck + 1.4 * k, 0],
      ],
      [0.15 * k, 0.12 * k],
      1,
      7
    ),
    gold
  );
  point(s, gold, [0, neck + 1.3 * k, 0], 0.92 * k);
  for (const x of [1, -1])
    lit.stand(
      cutStone(8),
      sparkle(0x35e0f0),
      [x * 0.22 * k, neck + 0.1 * k, 0],
      new Vector3(x, 0, 0),
      0.27 * k
    );
}

/** An arrowhead, along +y from its foot, flat across z. */
function point(s: CarSculpt, gold: Paint, at: At, h: number): void {
  s.add(
    mesh(
      [
        ...[0, h, 0, 0, 0.12 * h, 0.36 * h, 0, 0.26 * h, 0.1 * h],
        ...[0, 0.26 * h, -0.1 * h, 0, 0.12 * h, -0.36 * h],
        ...[0.13 * h, 0.4 * h, 0, -0.13 * h, 0.4 * h, 0],
        ...[0.12 * h, 0, 0, -0.12 * h, 0, 0],
      ],
      [
        ...[0, 1, 5, 1, 2, 5, 2, 7, 5, 7, 3, 5, 3, 4, 5, 4, 0, 5],
        ...[0, 6, 1, 1, 6, 2, 2, 6, 8, 8, 6, 3, 3, 6, 4, 4, 6, 0],
      ],
      0.2
    ),
    gold,
    at
  );
}

/** What is lit goes where the rest goes. */
export const pair = (
  s: CarSculpt,
  lit: CarSculpt,
  at: At,
  turn: At,
  build: () => void,
  scale: At | number = 1
): void => {
  s.within(at, turn, () => lit.within(at, turn, build, scale), scale);
};
