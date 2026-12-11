import type { BufferGeometry } from "three";
import type { QualitySettings } from "./buildShip";
import { GeoBuffer, cross, dot, rgb, sub, type RGB } from "./geoBuffer";
import type { FunnelRecipe, ShipPaint, V3, WhaleTail } from "./titanicRecipe";

/**
 * The whale-tail funnel (the Carnival Triumph's, `FunnelRecipe.whaleTail`):
 * our own drawing of the shape, not a company's mark. A streamlined trunk
 * swept aft, two fins across its top in a shallow V (the funnel's colour on
 * top, the top's colour under), a white-edged swoosh in the top's colour up
 * the trunk's after sides into the fins' undersides, and dark outlets in
 * the fins' red tips and the front of the top. Pure geometry in the funnel's
 * own frame (origin at the middle of its foot, ship axes), as
 * `funnelGeometry`.
 */

/** The swoosh's white edge (fixed in every paint). */
const SWOOSH_EDGE = 0xf4f4f0;
const SOOT = 0x0b0b0b;

/** Half-thickness share along a fin's chord: a streamlined section (the
 *  NACA four-digit thickness form: 0 at the leading edge, 1 at 30 % of the
 *  chord, closed at the tail). */
export function finThickness(s: number): number {
  const u = Math.min(1, Math.max(0, s));
  const t =
    10 *
    (0.2969 * Math.sqrt(u) -
      0.126 * u -
      0.3516 * u ** 2 +
      0.2843 * u ** 3 -
      0.1036 * u ** 4);
  return Math.max(0, t);
}

/** The trunk's leading and after edges at height z (funnel frame). */
export function trunkEdges(w: WhaleTail, z: number): [number, number] {
  const zz = Math.max(0, z);
  return [w.footA - w.lean * zz, -w.footA - w.sweep * zz ** 2.6];
}

/** A fin section's middle line and half-thickness at chord share s and
 *  span share e (0 at the middle, 1 at a tip). */
function finAt(w: WhaleTail, s: number, e: number): [number, number, number] {
  const f = w.fin;
  const chord = f.chord * (1 - 0.15 * e);
  const x = f.leX - chord * s;
  const z = f.leZ + f.rise * s ** 1.4 + f.dihedral * e ** 1.3;
  const half = (f.thick / 2) * finThickness(s) * (1 - 0.2 * e);
  return [x, z, half];
}

/** The fins' underside's height at (x, y), or null outside their chord. */
export function finLowerZ(w: WhaleTail, x: number, y: number): number | null {
  const e = Math.min(1, Math.abs(y) / w.fin.span);
  const chord = w.fin.chord * (1 - 0.15 * e);
  const s = (w.fin.leX - x) / chord;
  if (s < 0 || s > 1) return null;
  const [, z, half] = finAt(w, s, e);
  return z - half;
}

/** The highest point of the fins (their tips' tails), funnel frame. */
export function whaleTailTop(w: WhaleTail): number {
  let top = 0;
  for (let i = 0; i <= 40; i += 1) {
    const [, z, half] = finAt(w, i / 40, 1);
    top = Math.max(top, z + half);
    const [, z0, h0] = finAt(w, i / 40, 0);
    top = Math.max(top, z0 + h0);
  }
  return top;
}

/** Two triangles for the quad a-b-c-d, wound to face `out`. */
function face(
  buf: GeoBuffer,
  ids: [number, number, number, number],
  pts: [V3, V3, V3, V3],
  out: V3
): void {
  const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  const [a, b, c, d] = ids;
  if (dot(n, out) >= 0) {
    buf.tri(a, b, c);
    buf.tri(a, c, d);
  } else {
    buf.tri(a, c, b);
    buf.tri(a, d, c);
  }
}

export function whaleTailGeometry(
  f: FunnelRecipe,
  q: QualitySettings,
  paint?: Pick<ShipPaint, "funnel" | "funnelTop">
): BufferGeometry {
  const w = f.whaleTail!;
  const buf = new GeoBuffer({ color: true });
  const red = rgb(paint?.funnel ?? 0xc8102e);
  const navy = rgb(paint?.funnelTop ?? 0x1b2a5c);
  const white = rgb(SWOOSH_EDGE);
  const soot = rgb(SOOT);
  const seg = Math.max(12, Math.round(q.funnelSeg * 0.75));
  const levels = q.funnelSeg >= 28 ? 12 : 7;
  // The trunk's top: where its middle meets the fins' underside (it runs
  // on up inside them, so no gap shows under the swept tail).
  const topZ = w.fin.leZ;
  const halfB = (z: number) =>
    w.footB + (w.topB - w.footB) * Math.min(1, Math.max(0, z / topZ));
  const ringPoint = (z: number, t: number, grow = 0): V3 => {
    const [fwd, aft] = trunkEdges(w, z);
    const xc = (fwd + aft) / 2;
    const a = (fwd - aft) / 2;
    return [xc + (a + grow) * Math.cos(t), (halfB(z) + grow) * Math.sin(t), z];
  };
  // The top ring: each point raised into the fins.
  const topRing = (t: number, grow = 0): V3 => {
    const p = ringPoint(topZ, t, grow);
    const lo = finLowerZ(w, p[0], p[1]);
    return [p[0], p[1], lo === null ? topZ : Math.max(topZ, lo + 0.5)];
  };

  // --- The trunk: red forward, the swoosh aft (the top's colour round its
  // after edge, widening upward, a white edge forward of it). Each colour
  // its own strip with its own vertices, so the edges stay crisp.
  const zs = Array.from(
    { length: levels },
    (_, i) => -0.6 + ((topZ + 0.6) * i) / levels
  );
  const swoosh = (k: number) => 0.3 + 1.35 * (k / levels) ** 1.5;
  const edge = 0.22;
  const ringAt = (k: number, t: number): V3 =>
    k === levels ? topRing(t) : ringPoint(zs[k], t);
  const regions: [(k: number) => number, (k: number) => number, number, RGB][] =
    [
      [
        (k) => -(Math.PI - swoosh(k) - edge),
        (k) => Math.PI - swoosh(k) - edge,
        Math.round(seg * 0.62),
        red,
      ],
      [(k) => Math.PI - swoosh(k) - edge, (k) => Math.PI - swoosh(k), 1, white],
      [
        (k) => Math.PI - swoosh(k),
        (k) => Math.PI + swoosh(k),
        Math.round(seg * 0.32),
        navy,
      ],
      [(k) => Math.PI + swoosh(k), (k) => Math.PI + swoosh(k) + edge, 1, white],
    ];
  for (const [from, to, n, color] of regions) {
    const ids: number[][] = [];
    for (let k = 0; k <= levels; k += 1) {
      const row: number[] = [];
      for (let i = 0; i <= n; i += 1) {
        const t = from(k) + ((to(k) - from(k)) * i) / n;
        row.push(buf.vertex(ringAt(k, t), color));
      }
      ids.push(row);
    }
    for (let k = 0; k < levels; k += 1)
      for (let i = 0; i < n; i += 1) {
        buf.tri(ids[k][i], ids[k][i + 1], ids[k + 1][i + 1]);
        buf.tri(ids[k][i], ids[k + 1][i + 1], ids[k + 1][i]);
      }
  }

  // --- The fins: a loft of streamlined sections across her, tip to tip.
  const spanSteps = q.funnelSeg >= 28 ? 10 : 6;
  const chordSteps = q.funnelSeg >= 28 ? 12 : 7;
  const ss = Array.from(
    { length: chordSteps + 1 },
    (_, i) => (1 - Math.cos((Math.PI * i) / chordSteps)) / 2
  );
  const ys: number[] = [];
  for (let j = -spanSteps; j <= spanSteps; j += 1)
    ys.push((w.fin.span * j) / spanSteps);
  for (const [side, color] of [
    [1, red],
    [-1, navy],
  ] as const) {
    const pts = ys.map((y) =>
      ss.map((s): V3 => {
        const e = Math.abs(y) / w.fin.span;
        const [x, z, half] = finAt(w, s, e);
        return [x, y, z + side * half];
      })
    );
    const grid = pts.map((row) => row.map((p) => buf.vertex(p, color)));
    for (let j = 0; j < ys.length - 1; j += 1)
      for (let i = 0; i < chordSteps; i += 1)
        face(
          buf,
          [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]],
          [pts[j][i], pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]],
          [0, 0, side]
        );
  }
  // The tips: capped in the funnel's colour (the end a player sees from
  // her side), a dark outlet in each.
  for (const sy of [1, -1]) {
    const y = sy * w.fin.span;
    for (const side of [1, -1]) {
      const color = red;
      const pts = ss.map((s): [V3, V3] => {
        const [x, z, half] = finAt(w, s, 1);
        return [
          [x, y, z],
          [x, y, z + side * half],
        ];
      });
      const mid = pts.map(([m]) => buf.vertex(m, color));
      const rim = pts.map(([, r]) => buf.vertex(r, color));
      for (let i = 0; i < ss.length - 1; i += 1)
        face(
          buf,
          [mid[i], mid[i + 1], rim[i + 1], rim[i]],
          [pts[i][0], pts[i + 1][0], pts[i + 1][1], pts[i][1]],
          [0, sy, 0]
        );
    }
    // The outlet: a dark oval on the tip, just proud of it.
    const [ox, oz, oh] = finAt(w, 0.22, 1);
    const rx = w.fin.chord * 0.1;
    const rz = oh * 0.6;
    const c: V3 = [ox, y + sy * 0.04, oz];
    const centre = buf.vertex(c, soot);
    const n = 14;
    const ring = Array.from({ length: n }, (_, i): V3 => {
      const a = (i / n) * Math.PI * 2;
      return [ox + rx * Math.cos(a), y + sy * 0.04, oz + rz * Math.sin(a)];
    });
    const ri = ring.map((p) => buf.vertex(p, soot));
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      const nn = cross(sub(ring[i], c), sub(ring[j], c));
      if (nn[1] * sy >= 0) buf.tri(centre, ri[i], ri[j]);
      else buf.tri(centre, ri[j], ri[i]);
    }
  }
  // The outlet at the front of the top, facing forward and up.
  {
    const [x0, z0, half] = finAt(w, 0.05, 0);
    const r = Math.min(1.3, half * 0.8);
    const c: V3 = [x0 + 0.05, 0, z0 + half * 0.2];
    const centre = buf.vertex(c, soot);
    const n = 14;
    const rim = Array.from({ length: n }, (_, i): V3 => {
      const a = (i / n) * Math.PI * 2;
      return [c[0] + 0.06, r * Math.cos(a), c[2] + r * Math.sin(a)];
    });
    const ri = rim.map((p) => buf.vertex(p, soot));
    for (let i = 0; i < n; i += 1) {
      const a = rim[i];
      const b = rim[(i + 1) % n];
      const nn = cross(sub(a, c), sub(b, c));
      if (nn[0] >= 0) buf.tri(centre, ri[i], ri[(i + 1) % n]);
      else buf.tri(centre, ri[(i + 1) % n], ri[i]);
    }
  }
  return buf.toGeometry();
}
