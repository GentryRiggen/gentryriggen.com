import {
  BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  Shape,
  Vector3,
} from "three";
import {
  ball,
  CHROME,
  crease,
  hoop,
  lathe,
  limb,
  Sculpt,
  sheet,
  type At,
  type Tint,
} from "../../models/kit";
import { PAINT } from "../kinds";

/** What the wild cars are put together from, on top of the models' kit. */

type Coat = keyof typeof PAINT;
const COATS = Object.values(PAINT);

/** A sculpt with painted parts in it: they come out exactly as they went in,
 *  and still darken what is next to them. */
export class CarSculpt extends Sculpt {
  coat(
    g: BufferGeometry,
    coat: Coat,
    at?: At,
    scale?: At | number,
    turn?: At
  ): this {
    g.deleteAttribute("tone");
    return this.add(g, PAINT[coat], at, scale, turn);
  }

  car(cell = 0.3, grain = 0.12): BufferGeometry {
    const g = this.done({ cell, grain, shade: [0.3, 0.27, 0.3] });
    const raw = this.bare();
    const from = raw.getAttribute("color");
    const to = g.getAttribute("color");
    for (let i = 0; i < from.count; i += 1) {
      const c = [from.getX(i), from.getY(i), from.getZ(i)].map((x) =>
        x > 0.999 ? 255 : x < 0.001 ? 0 : -1
      );
      if (c.includes(-1)) continue;
      const hex = (c[0] << 16) | (c[1] << 8) | c[2];
      if (COATS.some((x) => x === hex))
        to.setXYZ(i, c[0] / 255, c[1] / 255, c[2] / 255);
    }
    raw.dispose();
    return g;
  }
}

/** Both sides: z = 1 is the driver's right. */
export const both = (build: (side: 1 | -1) => void) => {
  build(1);
  build(-1);
};

/** One slice through a body: its middle's height, half its height, half its
 *  width, and how square it is (1 round, 0.5 a cushion, 2 a diamond). */
export type Rib = readonly [
  x: number,
  y: number,
  h: number,
  w: number,
  q?: number,
];

/** A body drawn through ribs, from back to front, and anything laid on it. */
export class Form {
  private readonly slope: number[][];
  constructor(private readonly ribs: readonly Rib[]) {
    // Slopes that never overshoot, so a flat side stays flat.
    const at = (i: number, k: number) => ribs[i][k] ?? 1;
    this.slope = ribs.map((r, i) =>
      [1, 2, 3, 4].map((k) => {
        if (i === 0 || i === ribs.length - 1) {
          const [a, b] = i ? [i - 1, i] : [0, 1];
          return (at(b, k) - at(a, k)) / (ribs[b][0] - ribs[a][0]);
        }
        const [h0, h1] = [r[0] - ribs[i - 1][0], ribs[i + 1][0] - r[0]];
        const d0 = (at(i, k) - at(i - 1, k)) / h0;
        const d1 = (at(i + 1, k) - at(i, k)) / h1;
        if (d0 * d1 <= 0) return 0;
        const [w0, w1] = [2 * h1 + h0, h1 + 2 * h0];
        return (w0 + w1) / (w0 / d0 + w1 / d1);
      })
    );
  }

  /** The slice at x: height, half height, half width, squareness. */
  slice(x: number): number[] {
    const { ribs, slope } = this;
    let i = 0;
    while (i < ribs.length - 2 && x > ribs[i + 1][0]) i += 1;
    const [a, b] = [ribs[i], ribs[i + 1]];
    const h = b[0] - a[0];
    const t = Math.min(1, Math.max(0, (x - a[0]) / h));
    const [t2, t3] = [t * t, t * t * t];
    return [1, 2, 3, 4].map(
      (k) =>
        (2 * t3 - 3 * t2 + 1) * (a[k] ?? 1) +
        (t3 - 2 * t2 + t) * h * slope[i][k - 1] +
        (3 * t2 - 2 * t3) * (b[k] ?? 1) +
        (t3 - t2) * h * slope[i + 1][k - 1]
    );
  }

  /** On the skin at x, `a` round it: 0 is the right side, a quarter turn the
   *  top. `lift` is how far off it. */
  on(x: number, a: number, lift = 0): At {
    const [y, h, w, q] = this.slice(x);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [
      x,
      y + Math.sign(s) * Math.abs(s) ** q * (h + lift),
      Math.sign(c) * Math.abs(c) ** q * (w + lift),
    ];
  }

  /** The top of it at x, z. */
  top(x: number, z: number): number {
    const [y, h, w, q] = this.slice(x);
    return y + h * Math.max(0, 1 - Math.abs(z / w) ** (2 / q)) ** (q / 2);
  }

  /** Which way is out at x, a. */
  out(x: number, a: number): Vector3 {
    const e = 0.02;
    const v = (p: At) => new Vector3(p[0], p[1], p[2]);
    const dx = v(this.on(x + e, a)).sub(v(this.on(x - e, a)));
    const da = v(this.on(x, a + e)).sub(v(this.on(x, a - e)));
    return dx.cross(da).normalize();
  }

  /** The whole skin from x0 to x1, closed at the ends. */
  skin(x0: number, x1: number, rows = 14, n = 24, angle = 0.8, lift = 0) {
    const xs = new Set([x0, x1]);
    for (let i = 1; i < rows; i += 1) xs.add(x0 + ((x1 - x0) * i) / rows);
    // Its own ribs, so blunt ends keep their shape.
    for (const [x] of this.ribs) if (x > x0 && x < x1) xs.add(x);
    const line = Array.from(xs)
      .sort((a, b) => a - b)
      .filter((x, i, all) => i === 0 || x === x1 || x - all[i - 1] > 0.04);
    const p: number[] = [];
    const ix: number[] = [];
    line.forEach((x, j) => {
      for (let i = 0; i < n; i += 1) {
        p.push(...this.on(x, (i / n) * Math.PI * 2, lift));
        if (j === line.length - 1) continue;
        const k = j * n + i;
        const r = j * n + ((i + 1) % n);
        ix.push(k, k + n, r, r, k + n, r + n);
      }
    });
    for (const j of [0, line.length - 1]) {
      const mid = p.length / 3;
      p.push(line[j], this.slice(line[j])[0], 0);
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [j * n + i, j * n + ((i + 1) % n)];
        ix.push(mid, j ? b : a, j ? a : b);
      }
    }
    return mesh(p, ix, angle);
  }

  /** A plate over part of the skin, `lift` off it. */
  band(
    [x0, x1]: readonly [number, number],
    [a0, a1]: readonly [number, number],
    lift = 0.06,
    nu = 6,
    nv = 6,
    thick = 0.12
  ): BufferGeometry {
    return sheet(
      (u, v) => this.on(x0 + (x1 - x0) * u, a0 + (a1 - a0) * v, lift),
      nu,
      nv,
      { thick }
    );
  }

  /** An oval lying on top of it: the dark of an open cockpit. */
  oval(x: number, rx: number, rz: number, lift = 0.05): BufferGeometry {
    return sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const px = x + Math.cos(a) * rx * v;
        const pz = Math.sin(a) * rz * v;
        return [px, this.top(px, pz) + lift, pz];
      },
      22,
      3,
      { thick: 0, isLoop: true }
    );
  }

  /** The line round that oval. */
  rim(x: number, rx: number, rz: number, lift = 0.05, n = 18): At[] {
    return Array.from({ length: n }, (_, i): At => {
      const a = (i / n) * Math.PI * 2;
      const px = x + Math.cos(a) * rx;
      const pz = Math.sin(a) * rz;
      return [px, this.top(px, pz) + lift, pz];
    });
  }
}

export function mesh(p: number[], ix: number[], angle = 0.6): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  return crease(g, angle);
}

/** A flat shape in x, y with rounded edges, its middle at z = 0. */
export function plate(
  points: readonly (readonly [number, number])[],
  thick: number,
  round = 0.08,
  holes: readonly (readonly (readonly [number, number])[])[] = [],
  steps = 2
): BufferGeometry {
  const draw = (line: readonly (readonly [number, number])[], s: Shape) => {
    line.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return s;
  };
  const s = draw(points, new Shape());
  s.holes = holes.map((h) => draw(h, new Shape()));
  const deep = Math.max(0.01, thick - round * 2);
  return crease(
    new ExtrudeGeometry(s, {
      depth: deep,
      bevelThickness: round,
      bevelSize: round,
      bevelOffset: -round,
      bevelSegments: steps,
      curveSegments: 6,
    }).translate(0, 0, -deep / 2),
    0.7
  );
}

/** Points round an oval, for `plate`. */
export const ovalLine = (
  rx: number,
  ry: number,
  n = 24,
  q = 1
): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [
      Math.sign(c) * Math.abs(c) ** q * rx,
      Math.sign(s) * Math.abs(s) ** q * ry,
    ];
  });

/** Turns what is made along +y to point along -x (out of the back). */
export const BACKWARDS: At = [0, 0, Math.PI / 2];
/** ... and along +x. */
export const FORWARDS: At = [0, 0, -Math.PI / 2];

/** A round window looking along `out`: a frame, glass, and its bolts. */
export function porthole(
  s: CarSculpt,
  at: At,
  out: Vector3,
  r: number,
  frame: Tint = CHROME,
  bolts = 6
): void {
  s.stand(
    lathe(
      [
        [r * 1.3, -0.12],
        [r * 1.34, 0.07],
        [r * 1.18, 0.16],
        [r * 0.95, 0.13],
        [r * 0.9, 0.02],
      ],
      14
    ),
    frame,
    at,
    out
  );
  s.stand(
    lathe(
      [
        [r * 0.95, 0.03],
        [r * 0.6, 0.09],
        [0, 0.12],
      ],
      10,
      1.2
    ),
    PAINT.glass,
    at,
    out
  );
  const v = new Vector3();
  const side = new Vector3(1, 0, 0).cross(out).normalize();
  const up = new Vector3().crossVectors(out, side);
  for (let i = 0; i < bolts; i += 1) {
    const a = ((i + 0.5) / bolts) * Math.PI * 2;
    v.set(at[0], at[1], at[2])
      .addScaledVector(side, Math.cos(a) * r * 1.16)
      .addScaledVector(up, Math.sin(a) * r * 1.16)
      .addScaledVector(out, 0.15);
    s.add(ball(4, 2), 0x4a4238, [v.x, v.y, v.z], 0.055 + r * 0.03);
  }
}

/** Little domed heads at places. */
export function rivets(
  s: CarSculpt,
  at: readonly At[],
  paint: number | Tint = 0x9aa4aa,
  r = 0.07
): void {
  for (const p of at) s.add(ball(4, 2), paint, p, r);
}

/** What a headlamp sits in: put the lamp itself at `at`. */
export function bowl(
  s: CarSculpt,
  at: At,
  r: number,
  paint: Tint = CHROME
): void {
  s.add(
    lathe(
      [
        [0, -r * 1.7],
        [r * 0.55, -r * 1.5],
        [r * 1.05, -r * 0.8],
        [r * 1.28, r * 0.05],
        [r * 1.22, r * 0.2],
        [r * 0.95, r * 0.1],
      ],
      16,
      0.8
    ),
    paint,
    at,
    1,
    FORWARDS
  );
}

/** A steering wheel facing the driver at `at`, with its column. */
export function steer(s: CarSculpt, at: At, r = 0.55, lean = 0.45): void {
  s.within(at, [0, 0, -lean], () => {
    s.add(hoop(r, 0.09, 18, 5), 0x2a1a12, [0, 0, 0], 1, [0, Math.PI / 2, 0]);
    s.add(ball(8, 6), CHROME, [0, 0, 0], [0.12, 0.17, 0.17]);
    for (const a of [0, 2.1, 4.2])
      s.add(
        limb(
          [
            [0, 0, 0],
            [0, Math.cos(a) * r, Math.sin(a) * r],
          ],
          0.045,
          1,
          5
        ),
        CHROME
      );
    s.add(
      limb(
        [
          [0, 0, 0],
          [1.1, 0, 0],
        ],
        0.07,
        1,
        6
      ),
      0x33363a
    );
  });
}

/** A mudguard over a wheel whose hub is at `at`: `a0` to `a1` round it, 0
 *  forwards, a quarter turn up. */
export function guard(
  r: number,
  wide: number,
  a0: number,
  a1: number,
  n = 9
): BufferGeometry {
  return sheet(
    (u, v) => {
      const a = a0 + (a1 - a0) * u;
      const k = 2 * v - 1;
      const f = r - 0.22 * k ** 4 - 0.05 * k * k;
      return [Math.cos(a) * f, Math.sin(a) * f, (k * wide) / 2];
    },
    n,
    4,
    { thick: 0.12, angle: 0.9 }
  );
}

/** A curved windscreen round the front of a cockpit: glass and a frame. */
export function screen(
  s: CarSculpt,
  foot: (a: number) => At,
  high: number,
  span: number,
  lean: number,
  frame: Tint | number = CHROME
): void {
  const at = (u: number, v: number): At => {
    const a = (u - 0.5) * 2 * span;
    const [x, y, z] = foot(a);
    const h = high * Math.cos(((u - 0.5) * 2) ** 3 * 1.1);
    return [x - lean * h * v, y + h * v, z * (1 - 0.18 * v)];
  };
  s.coat(
    sheet((u, v) => at(1 - u, v), 14, 2, { thick: 0.07, angle: 0.9 }),
    "glass"
  );
  const edge = Array.from({ length: 13 }, (_, i) => at(i / 12, 1));
  s.add(limb([at(0, 0), ...edge, at(1, 0)], 0.07, 20, 5), frame);
}
