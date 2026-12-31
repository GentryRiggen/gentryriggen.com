import {
  BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  Shape,
  type Vector3,
} from "three";
import {
  beam,
  bend,
  CHROME,
  crease,
  drum,
  hoop,
  lathe,
  limb,
  Sculpt,
  sheet,
  type At,
  type Finish,
  type Tint,
} from "../../models/kit";
import { PAINT, type CarModel } from "../kinds";

/** What the odd cars are made with, on top of the kit: smooth bodies, wheel
 *  arches, cockpits, and a finish that leaves the player's paint alone. */

export const DARK = 0x1c2024;
export const RUBBER = 0x24272b;
export const { main: MAIN, trim: TRIM, glass: GLASS } = PAINT;

/** Shades everything but the paint, which keeps its three exact colours. */
export function finish(s: Sculpt, look: Finish = {}, glow?: Sculpt): CarModel {
  const raw = s.bare();
  const from = raw.getAttribute("color");
  const body = s.done({
    cell: 0.24,
    grain: 0.1,
    shade: [0.34, 0.3, 0.32],
    ...look,
  });
  const to = body.getAttribute("color");
  for (let i = 0; i < from.count; i += 1) {
    const [r, g, b] = [from.getX(i), from.getY(i), from.getZ(i)];
    // Worn corners make a paint lighter or darker: it is still that paint.
    if (g === 0 && r > 0 && r === b) to.setXYZ(i, 1, 0, 1);
    else if (r === 0 && g > 0 && g === b) to.setXYZ(i, 0, 1, 1);
    else if (r === 0 && g === 0 && b > 0) to.setXYZ(i, 0, 0, 1);
  }
  raw.dispose();
  return { body, glow: glow?.bare() };
}

/** Both sides of a car: `build` makes the one at +z. */
export const both = (s: Sculpt, build: (side: 1 | -1) => void): void => {
  for (const k of [1, -1] as const)
    s.within([0, 0, 0], [0, 0, 0], () => build(k), [1, 1, k]);
};

// ------------------------------------------------------------------- hulls

/** One rib of a hull, at `x`: its widest line is `y` up and `w` out; it goes
 *  `up` above that and `down` below. `q`, `p`: how square it is above and
 *  below (1 round, 0.3 a box). */
export interface Rib {
  x: number;
  y: number;
  up: number;
  down: number;
  w: number;
  q?: number;
  p?: number;
}
type Full = Required<Rib>;
const KEYS = ["y", "up", "down", "w", "q", "p"] as const;

/** A smooth body along x through its ribs, front to back or back to front. */
export class Hull {
  private readonly ribs: Full[];
  readonly from: number;
  readonly to: number;

  constructor(ribs: readonly Rib[]) {
    this.ribs = ribs
      .map((r) => ({ q: 1, p: 1, ...r }))
      .sort((a, b) => a.x - b.x);
    this.from = this.ribs[0].x;
    this.to = this.ribs[this.ribs.length - 1].x;
  }

  /** The rib at `x`: never outside the two it is between. */
  rib(x: number): Full {
    const { ribs } = this;
    const n = ribs.length;
    if (x <= this.from) return ribs[0];
    if (x >= this.to) return ribs[n - 1];
    let i = 0;
    while (ribs[i + 1].x < x) i += 1;
    const [a, b] = [ribs[i], ribs[i + 1]];
    const h = b.x - a.x;
    const u = (x - a.x) / h;
    const out = { ...a, x };
    for (const k of KEYS) {
      const step = (j: number) =>
        j < 0 || j >= n - 1
          ? null
          : (ribs[j + 1][k] - ribs[j][k]) / (ribs[j + 1].x - ribs[j].x);
      const d = step(i)!;
      const slope = (e: number | null) =>
        e === null ? d : e * d <= 0 ? 0 : (2 * e * d) / (e + d);
      const [m0, m1] = [slope(step(i - 1)), slope(step(i + 1))];
      const [u2, u3] = [u * u, u * u * u];
      out[k] =
        (2 * u3 - 3 * u2 + 1) * a[k] +
        (u3 - 2 * u2 + u) * h * m0 +
        (3 * u2 - 2 * u3) * b[k] +
        (u3 - u2) * h * m1;
    }
    return out;
  }

  /** On its skin, `a` round it: 0 is +z, a quarter turn is the top. */
  point(x: number, a: number): At {
    const r = this.rib(x);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const q = s > 0 ? r.q : r.p;
    return [
      x,
      r.y + Math.sign(s) * Math.abs(s) ** q * (s > 0 ? r.up : r.down),
      Math.sign(c) * Math.abs(c) ** q * r.w,
    ];
  }

  /** How high its back is there. */
  top(x: number, z: number): number {
    const r = this.rib(x);
    const k = Math.min(1, Math.abs(z) / r.w);
    return r.y + r.up * (1 - k ** (2 / r.q)) ** (r.q / 2);
  }

  /** How far out its side is at that height. */
  side(x: number, y: number): number {
    const r = this.rib(x);
    const isUp = y > r.y;
    const q = isUp ? r.q : r.p;
    const k = Math.min(1, Math.abs(y - r.y) / (isUp ? r.up : r.down));
    return r.w * (1 - k ** (2 / q)) ** (q / 2);
  }

  /** How far round it is, up to a quarter turn, where it is `y` high. */
  angle(x: number, y: number): number {
    const r = this.rib(x);
    const isUp = y > r.y;
    const k = Math.min(1, Math.abs(y - r.y) / (isUp ? r.up : r.down));
    return (isUp ? 1 : -1) * Math.asin(k ** (1 / (isUp ? r.q : r.p)));
  }

  /** The skin. `keep`: which squares are there (their middle). `line`: an
   *  edge between two colours runs along this height; ask for it with
   *  `split`. */
  skin({
    along = 24,
    round = 24,
    keep,
    line,
    angle = 0.9,
    xs,
  }: {
    along?: number;
    round?: number;
    keep?: (x: number, y: number, z: number) => boolean;
    line?: (x: number) => number;
    angle?: number;
    /** Where its ribs go, if not evenly. */
    xs?: readonly number[];
  } = {}): BufferGeometry {
    const at =
      xs ??
      Array.from(
        { length: along + 1 },
        (_, i) => this.from + ((this.to - this.from) * i) / along
      );
    const rows: At[][] = at.map((x) => {
      const a0 = line ? this.angle(x, line(x)) : 0;
      // Up over the top, then back underneath.
      const n = line ? Math.round(round * 0.6) : round / 2;
      return Array.from({ length: round }, (_, i) => {
        const a =
          i < n
            ? a0 + ((Math.PI - 2 * a0) * i) / n
            : Math.PI - a0 + ((Math.PI + 2 * a0) * (i - n)) / (round - n);
        return this.point(x, a);
      });
    });
    const out = loft(rows, { isLoop: true, angle, keep, hasEnds: true });
    return line ? facets(out) : out;
  }
}

/** Each triangle in one colour, the one its middle asks for: a clean edge
 *  wherever a row of corners runs along it. */
export function facets(g: BufferGeometry): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  const { array } = out.getAttribute("position");
  const mid = new Float32Array(array.length);
  for (let i = 0; i < array.length; i += 9)
    for (let k = 0; k < 9; k += 1)
      mid[i + k] =
        (array[i + (k % 3)] + array[i + (k % 3) + 3] + array[i + (k % 3) + 6]) /
        3;
  out.setAttribute("mid", new BufferAttribute(mid, 3));
  return out;
}

/** Two colours either side of a `line` a hull was skinned with. */
export const split =
  (line: (x: number) => number, above: Tint | number, below: Tint | number) =>
  (...args: Parameters<Tint>): void => {
    const paint = args[2] > line(args[1]) ? above : below;
    if (typeof paint === "number") args[0].set(paint);
    else paint(...args);
  };

/** A skin through rows of points, right side out if it is closed. */
export function loft(
  rows: readonly (readonly At[])[],
  {
    isLoop = false,
    hasEnds = false,
    angle = 0.9,
    keep,
    isFlipped = false,
  }: {
    isLoop?: boolean;
    hasEnds?: boolean;
    angle?: number;
    keep?: (x: number, y: number, z: number) => boolean;
    isFlipped?: boolean;
  } = {}
): BufferGeometry {
  const n = rows[0].length;
  const p = rows.flatMap((r) => r.flatMap((q) => [...q]));
  const ix: number[] = [];
  let size = 0;
  const tri = (a: number, b: number, c: number) => {
    ix.push(a, b, c);
    const [A, B, C] = [a, b, c].map((i) => p.slice(i * 3, i * 3 + 3));
    size +=
      A[0] * (B[1] * C[2] - B[2] * C[1]) +
      A[1] * (B[2] * C[0] - B[0] * C[2]) +
      A[2] * (B[0] * C[1] - B[1] * C[0]);
  };
  for (let j = 0; j < rows.length - 1; j += 1)
    for (let i = 0; i < (isLoop ? n : n - 1); i += 1) {
      const [a, b] = [j * n + i, j * n + ((i + 1) % n)];
      if (keep) {
        const m = [0, 1, 2].map(
          (k) =>
            (p[a * 3 + k] +
              p[b * 3 + k] +
              p[(a + n) * 3 + k] +
              p[(b + n) * 3 + k]) /
            4
        );
        if (!keep(m[0], m[1], m[2])) continue;
      }
      tri(a, b, b + n);
      tri(a, b + n, a + n);
    }
  if (hasEnds)
    for (const j of [0, rows.length - 1]) {
      const mid = p.length / 3;
      const m = [0, 0, 0];
      for (const q of rows[j]) q.forEach((x, k) => (m[k] += x / n));
      p.push(...m);
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [j * n + i, j * n + ((i + 1) % n)];
        if (j) tri(mid, a, b);
        else tri(mid, b, a);
      }
    }
  if (hasEnds ? size < 0 : isFlipped)
    for (let i = 0; i < ix.length; i += 3)
      [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  return crease(g, angle);
}

// ------------------------------------------------------------------ plates

/** A plate cut to a line of [x, y], `thick` through z, its edges rounded. */
export function plate(
  line: readonly (readonly [number, number])[],
  thick: number,
  bevel = 0.06,
  { isSmooth = false, steps = 1, curve = 4, angle = 0.5 } = {}
): BufferGeometry {
  const shape = new Shape();
  const pts = line.map(([x, y]) => ({ x, y }));
  if (isSmooth) {
    // Round through the middles of its sides.
    const mid = (i: number) => {
      const [a, b] = [pts[i % pts.length], pts[(i + 1) % pts.length]];
      return [(a.x + b.x) / 2, (a.y + b.y) / 2] as const;
    };
    shape.moveTo(...mid(0));
    for (let i = 1; i <= pts.length; i += 1) {
      const c = pts[i % pts.length];
      shape.quadraticCurveTo(c.x, c.y, ...mid(i));
    }
  } else {
    shape.moveTo(pts[0].x, pts[0].y);
    for (const q of pts.slice(1)) shape.lineTo(q.x, q.y);
    shape.closePath();
  }
  const deep = Math.max(0.01, thick - 2 * bevel);
  return crease(
    new ExtrudeGeometry(shape, {
      depth: deep,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: steps,
      curveSegments: curve,
    }).translate(0, 0, -deep / 2),
    angle
  );
}

/** A box with soft edges. */
export const soft = (
  long: number,
  high: number,
  wide: number,
  r = 0.15,
  steps = 2
): BufferGeometry => {
  const [x, y] = [long / 2, high / 2];
  const line: [number, number][] = [];
  for (const [sx, sy, a0] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (let i = 0; i <= steps; i += 1) {
      const a = (a0 + i / steps) * (Math.PI / 2);
      line.push([
        sx * (x - r) + Math.cos(a) * r,
        sy * (y - r) + Math.sin(a) * r,
      ]);
    }
  return plate(line, wide, r * 0.7, { steps, angle: 0.75 });
};

/** Leans the top of something over, and pulls it in. */
export const lean = (
  g: BufferGeometry,
  move: (v: Vector3) => void
): BufferGeometry => crease(bend(g, move), 0.6);

// ------------------------------------------------------------------- parts

export interface Arch {
  /** From this far out to that, on the +z side. */
  z0: number;
  z1: number;
  /** From here round to there: 0 is ahead, a half turn is behind. */
  from?: number;
  to?: number;
  thick?: number;
  /** How far its outer edge turns down. */
  lip?: number;
  n?: number;
  /** Straight bits, 0 round to 1 square. */
  square?: number;
}
/** A mudguard over a wheel whose middle is at 0, 0, on the +z side. */
export function arch(
  r: number,
  {
    z0,
    z1,
    from = 0.1,
    to = Math.PI - 0.1,
    thick = 0.14,
    lip = 0.3,
    n = 14,
    square = 0,
  }: Arch
): BufferGeometry {
  const w = z1 - z0;
  const line: [number, number][] = [
    [r, z0],
    [r, z0 + w * 0.55],
    [r - lip * 0.08, z1 - lip * 0.45],
    [r - lip * 0.36, z1 - lip * 0.1],
    [r - lip, z1],
  ];
  const last = line.length - 1;
  return sheet(
    (u, v) => {
      const k = Math.max(0, Math.min(1, u)) * last;
      const i = Math.min(last - 1, Math.floor(k));
      const f = k - i;
      const out = line[i][0] + (line[i + 1][0] - line[i][0]) * f;
      const a = from + (to - from) * v;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const q = 1 - 0.45 * square;
      return [
        Math.sign(c) * Math.abs(c) ** q * out,
        Math.sign(s) * Math.abs(s) ** q * out,
        line[i][1] + (line[i + 1][1] - line[i][1]) * f,
      ];
    },
    last,
    n,
    { thick, angle: 0.8 }
  );
}

/** The edge of an arch, picked out: a bead round its lip. */
export const bead = (
  r: number,
  z: number,
  { from = 0.1, to = Math.PI - 0.1, thick = 0.1, n = 14, square = 0 } = {}
): BufferGeometry => {
  const q = 1 - 0.45 * square;
  const line = Array.from({ length: n + 1 }, (_, i): At => {
    const a = from + ((to - from) * i) / n;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [
      Math.sign(c) * Math.abs(c) ** q * r,
      Math.sign(s) * Math.abs(s) ** q * r,
      z,
    ];
  });
  return limb(line, thick, n, 5);
};

/** A well to sit in, open at the top (y = 0), `deep` down. */
export function well(
  rx: number,
  rz: number,
  deep: number,
  n = 20,
  q = 0.8
): BufferGeometry {
  const g = lathe(
    [
      [1, 0.02],
      [0.97, -0.3],
      [0.9, -0.78],
      [0.74, -1],
      [0, -1],
    ],
    n,
    0.8
  );
  return bend(g, (v) => {
    const r = Math.hypot(v.x, v.z) || 1;
    const [c, s] = [v.x / r, v.z / r];
    v.set(
      Math.sign(c) * Math.abs(c) ** q * r * rx,
      v.y * deep,
      Math.sign(s) * Math.abs(s) ** q * r * rz
    );
  });
}

/** Round a hole in something: a padded edge that follows its top. */
export function brim(
  x: number,
  rx: number,
  rz: number,
  high: (x: number, z: number) => number,
  thick: number,
  { n = 28, sides = 7, q = 0.8 } = {}
): BufferGeometry {
  const line = Array.from({ length: n }, (_, i): At => {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const px = x + Math.sign(c) * Math.abs(c) ** q * rx;
    const pz = Math.sign(s) * Math.abs(s) ** q * rz;
    return [px, high(px, pz), pz];
  });
  return limb(line, thick, n, sides, true);
}
/** Is x, z inside that hole? */
export const inWell = (
  x: number,
  z: number,
  at: number,
  rx: number,
  rz: number,
  q = 0.8
): boolean =>
  Math.abs((x - at) / rx) ** (2 / q) + Math.abs(z / rz) ** (2 / q) < 1;

/** A steering wheel on its column, for a driver of `size` at `seat`. */
export function helm(
  s: Sculpt,
  seat: At,
  size: number,
  rim: number | Tint = DARK
) {
  s.within(
    [seat[0] + 1.72 * size, seat[1] + 1.45 * size, seat[2]],
    [0, 0, 0.42],
    () => {
      s.add(hoop(0.52, 0.09, 16, 6), rim, [0, 0, 0], size, [0, Math.PI / 2, 0]);
      for (const a of [0, 2.1, 4.2])
        s.add(
          beam(0.48, 0.07, 0.12),
          CHROME,
          [0, Math.sin(a) * 0.24 * size, Math.cos(a) * 0.24 * size],
          size,
          [0, Math.PI / 2, a]
        );
      s.add(drum(0.08, 0.12, 1.3, 7), DARK, [0.62 * size, 0, 0], size, [
        0,
        0,
        Math.PI / 2,
      ]);
    }
  );
}

/** A hydraulic ram from one place to another. */
export function ram(s: Sculpt, from: At, to: At, r = 0.13, out = 0.45): void {
  const at = (u: number): At => [
    from[0] + (to[0] - from[0]) * u,
    from[1] + (to[1] - from[1]) * u,
    from[2] + (to[2] - from[2]) * u,
  ];
  s.add(limb([from, at(1 - out)], r, 1, 7), 0x33383d);
  s.add(limb([at(0.96 - out), at(1.02 - out)], r * 1.25, 1, 7), 0x8d979d);
  s.add(limb([at(1 - out), to], r * 0.55, 1, 6), CHROME);
}

/** A pin through a joint, across the car. */
export const pin = (
  s: Sculpt,
  [x, y, z]: At,
  r: number,
  wide: number,
  paint: number | Tint = 0x5a6269
) => s.add(drum(r, r, wide, 10), paint, [x, y, z], 1, [Math.PI / 2, 0, 0]);

/** Axles, and the hubs' other halves, so no wheel hangs in the air. */
export function axles(
  s: Sculpt,
  wheels: readonly { x: number; z: number; r: number; w: number }[],
  thick = 0.17
): void {
  for (const w of wheels) {
    if (w.z < 0) continue;
    s.add(drum(thick, thick, w.z * 2, 8), 0x33383d, [w.x, w.r, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    for (const k of [-1, 1])
      s.add(
        drum(w.r * 0.42, w.r * 0.42, 0.2, 12),
        0x4a5157,
        [w.x, w.r, k * (w.z - w.w * 0.5 - 0.06)],
        1,
        [Math.PI / 2, 0, 0]
      );
  }
}

/** Four of them, or more: a pair for each `[x, r, w]`, `z` out. */
export const pairs = (
  list: readonly (readonly [x: number, z: number, r: number, w: number])[]
) =>
  list.flatMap(([x, z, r, w], i) =>
    [1, -1].map((k) => ({ x, z: z * k, r, w, isFront: i === 0 }))
  );

/** A fin or a wing, standing along +y: `spans` from its root to its tip,
 *  each from its front edge to its back one, and how thick. */
export function fin(
  spans: readonly (readonly [
    y: number,
    lead: number,
    trail: number,
    thick: number,
  ])[],
  n = 5,
  angle = 1.1
): BufferGeometry {
  return loft(
    spans.map(([y, lead, trail, thick]) =>
      Array.from({ length: n * 2 }, (_, i): At => {
        // Round the edge: down one side from the front, back up the other.
        const u = i <= n ? i / n : 2 - i / n;
        const fat = 1.9 * Math.sqrt(u) * (1 - u) + 0.06 * (1 - u);
        return [
          lead + (trail - lead) * u,
          y,
          (i <= n ? 1 : -1) * thick * 0.5 * Math.min(1, fat * 1.35),
        ];
      })
    ),
    { isLoop: true, hasEnds: true, angle }
  );
}
