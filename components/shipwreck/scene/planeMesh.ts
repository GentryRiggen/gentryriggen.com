import {
  BufferGeometry,
  Float32BufferAttribute,
  ShapeUtils,
  Vector2,
} from "three";
import {
  planeParts,
  type PlaneKind,
  type PlanePaint,
  type PlanePrism,
  type V3,
} from "../model/planeShapes";

/**
 * A plane from `planeShapes.ts` as one three.js geometry (flat-shaded,
 * three.js axes: nose +x, y up, its left wing toward −z), for the raids'
 * instanced attackers and the dive's planes on the sand. `colors` gives
 * each paint a colour (a `color` attribute); without it, one colour.
 * `lod`: parts up to this detail level (default all).
 */
export function planeMeshGeometry(
  kind: PlaneKind,
  opts: {
    folded?: boolean;
    airborne?: boolean;
    colors?: Partial<Record<PlanePaint, number>>;
    lod?: 0 | 1 | 2;
  } = {}
): BufferGeometry {
  const parts = planeParts(kind, opts);
  const lod = opts.lod ?? 2;
  const pos: number[] = [];
  const nrm: number[] = [];
  const col: number[] = [];
  // Plane frame (x fwd, y left, z up) to three (x, z, −y).
  const T = (p: V3): V3 => [p[0], p[2], -p[1]];
  const rgb = (paint: PlanePaint): V3 => {
    const c = opts.colors?.[paint] ?? 0xffffff;
    return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  };
  const tri = (a: V3, b: V3, c: V3, paint: PlanePaint) => {
    const A = T(a);
    const B = T(b);
    const C = T(c);
    const ux = B[0] - A[0];
    const uy = B[1] - A[1];
    const uz = B[2] - A[2];
    const vx = C[0] - A[0];
    const vy = C[1] - A[1];
    const vz = C[2] - A[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-9)) return;
    nx /= l;
    ny /= l;
    nz /= l;
    const k = rgb(paint);
    for (const p of [A, B, C]) {
      pos.push(p[0], p[1], p[2]);
      nrm.push(nx, ny, nz);
      col.push(k[0], k[1], k[2]);
    }
  };
  /** Two triangles of a quad, wound to face `want` (plane frame). */
  const quad = (q: [V3, V3, V3, V3], want: V3, paint: PlanePaint) => {
    const [a, b, c, d] = q;
    const n = cross(sub(b, a), sub(c, a));
    if (dot(n, want) >= 0) {
      tri(a, b, c, paint);
      tri(a, c, d, paint);
    } else {
      tri(a, c, b, paint);
      tri(a, d, c, paint);
    }
  };
  for (const q of parts.quads)
    if ((q.lod ?? 0) <= lod) quad(q.pts, q.n, q.paint);
  for (const p of parts.prisms) if ((p.lod ?? 0) <= lod) prism(p, quad);

  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new Float32BufferAttribute(nrm, 3));
  if (opts.colors)
    geo.setAttribute("color", new Float32BufferAttribute(col, 3));
  // Its bounds (culling, and a find's size by its sphere).
  geo.computeBoundingSphere();
  return geo;
}

/** A prism's faces as quads and triangles (`buildShip.ts` drawPrism's). */
function prism(
  p: PlanePrism,
  quad: (q: [V3, V3, V3, V3], want: V3, paint: PlanePaint) => void
): void {
  const n = cross(p.u, p.v);
  const at = (a: number, b: number, k: number): V3 => [
    p.o[0] + a * p.u[0] + b * p.v[0] + k * n[0],
    p.o[1] + a * p.u[1] + b * p.v[1] + k * n[1],
    p.o[2] + a * p.u[2] + b * p.v[2] + k * n[2],
  ];
  const h = p.depth / 2;
  const contour = p.pts.map(([a, b]) => new Vector2(a, b));
  const ccw = !ShapeUtils.isClockWise(contour);
  const tris = ShapeUtils.triangulateShape(contour, []);
  for (const k of [h, -h]) {
    const want: V3 = [n[0] * k, n[1] * k, n[2] * k];
    for (const [a, b, c] of tris) {
      const A = at(p.pts[a][0], p.pts[a][1], k);
      const B = at(p.pts[b][0], p.pts[b][1], k);
      const C = at(p.pts[c][0], p.pts[c][1], k);
      // A degenerate quad (its last corner on its first) is a triangle.
      quad([A, B, C, C], want, p.paint);
    }
  }
  const m = p.pts.length;
  for (let i = 0; i < m; i += 1) {
    const [a0, b0] = p.pts[i];
    const [a1, b1] = p.pts[(i + 1) % m];
    const da = a1 - a0;
    const db = b1 - b0;
    const oa = ccw ? db : -db;
    const ob = ccw ? -da : da;
    const out: V3 = [
      oa * p.u[0] + ob * p.v[0],
      oa * p.u[1] + ob * p.v[1],
      oa * p.u[2] + ob * p.v[2],
    ];
    quad(
      [at(a0, b0, -h), at(a1, b1, -h), at(a1, b1, h), at(a0, b0, h)],
      out,
      p.paint
    );
  }
}

function sub(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function dot(a: V3, b: V3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
