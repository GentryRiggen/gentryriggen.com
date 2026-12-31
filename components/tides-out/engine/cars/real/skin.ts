import { BufferAttribute, BufferGeometry, Vector2, Vector3 } from "three";
import type { At } from "../../models/kit";
import { outline, type Corner } from "../road/kit";

/**
 * Sheet metal: flat drawings laid on a curved surface. A `Face` says where a
 * place on the drawing is in the round; `fill` cuts a panel (with windows in
 * it) and `seam` a thin line, both lying exactly on the body.
 */
export interface Face {
  on: (a: number, b: number) => At;
  /** Roughly which way it looks. */
  out: At;
  /** Where it has creases, across `b`: what lies on it bends there too. */
  ridges?: (a: number) => readonly number[];
}
export type Knots = readonly (readonly [at: number, value: number])[];

/** A smooth line through its knots that never swings past them. */
export function curve(knots: Knots): (x: number) => number {
  const n = knots.length;
  if (n === 1) return () => knots[0][1];
  const up = knots[0][0] < knots[n - 1][0] ? knots : [...knots].reverse();
  const xs = up.map(([x]) => x);
  const ys = up.map(([, y]) => y);
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = xs.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i += 1;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const [t2, t3] = [t * t, t * t * t];
    return (
      ys[i] * (2 * t3 - 3 * t2 + 1) +
      m[i] * h * (t3 - 2 * t2 + t) +
      ys[i + 1] * (3 * t2 - 2 * t3) +
      m[i + 1] * h * (t3 - t2)
    );
  };
}

const [A, B, C, N, D, S] = Array.from({ length: 6 }, () => new Vector3());
const E = 0.01;
/** Which way a place on a face looks. */
function normalAt({ on, out }: Face, a: number, b: number): Vector3 {
  A.set(...on(a + E, b)).sub(B.set(...on(a - E, b)));
  B.set(...on(a, b + E)).sub(C.set(...on(a, b - E)));
  N.crossVectors(A, B);
  if (N.lengthSq() < 1e-14) N.set(...out);
  N.normalize();
  return N.dot(C.set(...out)) < 0 ? N.negate() : N;
}

class Grid {
  readonly p: number[] = [];
  readonly n: number[] = [];
  readonly ix: number[] = [];
  put(p: Vector3 | At, n: Vector3): number {
    const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z];
    this.p.push(x, y, z);
    this.n.push(n.x, n.y, n.z);
    return this.p.length / 3 - 1;
  }
  /** Turned to face the way its first corner looks. */
  tri(i: number, j: number, k: number): void {
    const { p, n } = this;
    A.fromArray(p, i * 3);
    B.fromArray(p, j * 3).sub(A);
    C.fromArray(p, k * 3).sub(A);
    B.cross(C);
    if (B.lengthSq() < 1e-14) return;
    C.fromArray(n, i * 3);
    if (B.dot(C) >= 0) this.ix.push(i, j, k);
    else this.ix.push(i, k, j);
  }
  done(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(this.p), 3)
    );
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.n), 3));
    g.setIndex(this.ix);
    return g;
  }
}

export interface Fill {
  holes?: readonly (readonly Corner[])[];
  /** How far off the surface it lies, and how thick its edges are. */
  lift?: number;
  deep?: number;
  /** The longest step across and up before it is bent again. */
  da?: number;
  db?: number;
  /** Seen from inside. */
  isBack?: boolean;
}

/** Corners too small to see round are left sharp. */
export const rounded = (corners: readonly Corner[], steps = 2): Vector2[] =>
  outline(
    corners.map(([a, b, r = 0]): Corner => [a, b, r > 0.065 ? r : 0]),
    false,
    steps
  ).getPoints(1);

/** A panel cut to `corners`, laid on `face`. */
export function fill(
  face: Face,
  corners: readonly Corner[],
  { holes = [], lift = 0, deep = 0, da = 0.6, db = 0.6, isBack }: Fill = {}
): BufferGeometry {
  const g = new Grid();
  const steps = isBack ? 1 : 2;
  const loops = [corners, ...holes].map((h) => rounded(h, steps));
  const side = isBack ? -1 : 1;
  const place = (a: number, b: number): number => {
    const n = normalAt(face, a, b);
    D.set(...face.on(a, b)).addScaledVector(n, lift);
    return g.put(D, n.multiplyScalar(side));
  };
  const cuts = [...new Set(loops.flat().map((v) => +v.x.toFixed(4)))].sort(
    (x, y) => x - y
  );
  const stops: number[] = [];
  cuts.forEach((a, i) => {
    stops.push(a);
    const next = cuts[i + 1];
    if (next === undefined) return;
    const k = Math.ceil((next - a) / da);
    for (let j = 1; j < k; j += 1) stops.push(a + ((next - a) * j) / k);
  });
  /** Where to bend it on the way up at `a`: the same whoever asks. */
  const levels = (a: number, lo: number, hi: number): number[] => {
    if (hi - lo < 1e-4) return [lo];
    const kept = [lo, hi];
    for (const b of face.ridges?.(a) ?? [])
      if (b > lo && b < hi && kept.every((o) => Math.abs(o - b) > 0.03))
        kept.push(b);
    kept.sort((x, y) => x - y);
    return kept.flatMap((b, i) => {
      const next = kept[i + 1];
      if (next === undefined) return [b];
      const n = Math.max(1, Math.ceil((next - b) / db - 1e-6));
      return Array.from({ length: n }, (_, k) => b + ((next - b) * k) / n);
    });
  };
  for (let i = 0; i < stops.length - 1; i += 1) {
    const [a0, a1] = [stops[i], stops[i + 1]];
    if (a1 - a0 < 1e-3) continue;
    const mid = (a0 + a1) / 2;
    const rows: { m: number; b0: number; b1: number }[] = [];
    for (const loop of loops)
      loop.forEach((p, k) => {
        const q = loop[(k + 1) % loop.length];
        if (p.x < mid === q.x < mid) return;
        const y = (a: number) => p.y + ((q.y - p.y) * (a - p.x)) / (q.x - p.x);
        rows.push({ m: y(mid), b0: y(a0), b1: y(a1) });
      });
    rows.sort((x, y) => x.m - y.m);
    for (let k = 0; k + 1 < rows.length; k += 2) {
      const [lo, hi] = [rows[k], rows[k + 1]];
      // Each side has the rungs its neighbour has there: no cracks.
      const [L, R] = [
        levels(a0, lo.b0, hi.b0).map((b) => [b, place(a0, b)]),
        levels(a1, lo.b1, hi.b1).map((b) => [b, place(a1, b)]),
      ];
      const part = (side: number[][], n: number) =>
        n < side.length
          ? (side[n][0] - side[0][0]) /
            (side[side.length - 1][0] - side[0][0] || 1)
          : Infinity;
      let [l, r] = [0, 0];
      while (l + 1 < L.length || r + 1 < R.length)
        if (part(L, l + 1) < part(R, r + 1)) {
          g.tri(L[l][1], R[r][1], L[l + 1][1]);
          l += 1;
        } else {
          g.tri(L[l][1], R[r][1], R[r + 1][1]);
          r += 1;
        }
    }
  }
  if (deep > 0)
    loops.forEach((loop, which) => {
      let area = 0;
      loop.forEach((p, k) => {
        const q = loop[(k + 1) % loop.length];
        area += p.x * q.y - q.x * p.y;
      });
      // Away from the panel: out of its rim, into its holes.
      const turn = area > 0 === (which === 0) ? 1 : -1;
      loop.forEach((p, k) => {
        const q = loop[(k + 1) % loop.length];
        const long = p.distanceTo(q);
        // Bent where the panel is.
        const cutAt =
          Math.abs(q.x - p.x) < 1e-3
            ? levels(p.x, Math.min(p.y, q.y), Math.max(p.y, q.y)).map(
                (b) => (b - p.y) / (q.y - p.y || 1)
              )
            : [0, 1, ...stops.map((a) => (a - p.x) / (q.x - p.x))];
        const us = cutAt
          .filter((u) => u > -1e-6 && u < 1 + 1e-6)
          .sort((x, y) => x - y)
          .filter((u, i, all) => i === 0 || u - all[i - 1] > 1e-4);
        for (let j = 0; j + 1 < us.length; j += 1) {
          const ends = [us[j], us[j + 1]].map((u) => {
            const [a, b] = [p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u];
            const n = normalAt(face, a, b).clone();
            return { at: new Vector3(...face.on(a, b)), n, a, b };
          });
          // Which way is off the edge, seen in the round.
          const e = ends[0];
          const off = [
            ((q.y - p.y) / long) * turn * 0.02,
            (-(q.x - p.x) / long) * turn * 0.02,
          ];
          const w = new Vector3(...face.on(e.a + off[0], e.b + off[1]))
            .sub(e.at)
            .normalize();
          const id = ends.flatMap(({ at, n }) => [
            g.put(S.copy(at).addScaledVector(n, lift), w),
            g.put(S.copy(at).addScaledVector(n, lift - deep), w),
          ]);
          g.tri(id[0], id[1], id[3]);
          g.tri(id[0], id[3], id[2]);
        }
      });
    });
  return g.done();
}

/** A line `wide` across, drawn on `face`. */
export function seam(
  face: Face,
  points: readonly (readonly [number, number])[],
  wide = 0.05,
  lift = 0.014,
  step = 0.45,
  isLoop = false
): BufferGeometry {
  const line: [number, number][] = [];
  const all = isLoop ? [...points, points[0]] : points;
  all.forEach((p, i) => {
    const q = all[i + 1];
    line.push([p[0], p[1]]);
    if (!q) return;
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step);
    const up = q[1] - p[1];
    const bends = (face.ridges?.((p[0] + q[0]) / 2) ?? [])
      .map((b) => (b - p[1]) / up)
      .filter((u) => u > 0.02 && u < 0.98);
    if (Math.abs(up) > 0.2 && bends.length > 0) {
      bends.sort((x, y) => x - y);
      for (const u of bends)
        line.push([p[0] + (q[0] - p[0]) * u, p[1] + up * u]);
      return;
    }
    for (let k = 1; k < n; k += 1)
      line.push([
        p[0] + ((q[0] - p[0]) * k) / n,
        p[1] + ((q[1] - p[1]) * k) / n,
      ]);
  });
  const at = line.map(([a, b]) => new Vector3(...face.on(a, b)));
  const g = new Grid();
  let was: number[] | null = null;
  line.forEach(([a, b], i) => {
    const n = normalAt(face, a, b).clone();
    const before = at[Math.max(0, i - 1)];
    const after = at[Math.min(at.length - 1, i + 1)];
    D.subVectors(after, before)
      .cross(n)
      .setLength(wide / 2);
    const mid = at[i].clone().addScaledVector(n, lift);
    const now = [g.put(S.copy(mid).add(D), n), g.put(S.copy(mid).sub(D), n)];
    if (was) {
      g.tri(was[0], was[1], now[1]);
      g.tri(was[0], now[1], now[0]);
    }
    was = now;
  });
  return g.done();
}
