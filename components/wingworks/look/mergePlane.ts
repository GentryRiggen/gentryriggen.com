// The flying plane in a few draw calls: every part's still pieces baked into
// plane space and merged, one geometry per paint. Moving pieces (propellers,
// the blur disc, the balloon) and the jet's animated glow stay on their parts.
import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ResolvedPart } from "@/lib/wingworks/build/layout";
import { partPieces, type Paint, type Piece } from "./partShapes";

/** Does this piece stay put on the plane (and so can be merged)? */
export function isStillPiece(p: Piece): boolean {
  return (
    !p.spins && !p.spinsBack && !p.blur && !p.glow && p.inflates === undefined
  );
}

/** One piece's triangles in plane space, positions and normals only. */
function bake(piece: Piece, r: ResolvedPart): BufferGeometry {
  const source = piece.geometry;
  const flat = source.index ? source.toNonIndexed() : source.clone();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", flat.getAttribute("position").clone());
  geometry.setAttribute("normal", flat.getAttribute("normal").clone());
  if (source.index) flat.dispose();
  const matrix = new Matrix4().compose(
    new Vector3(r.pos.x, r.pos.y, r.pos.z),
    new Quaternion(r.rot.x, r.rot.y, r.rot.z, r.rot.w),
    new Vector3(1, 1, r.mirrored ? -1 : 1)
  );
  geometry.applyMatrix4(matrix);
  if (r.mirrored) {
    // A reflection turns the triangles inside out: swap two corners of each.
    for (const name of ["position", "normal"]) {
      const a = geometry.getAttribute(name);
      const out = new Float32Array(a.array.length);
      out.set(a.array as Float32Array);
      for (let t = 0; t < a.count; t += 3) {
        for (let k = 0; k < 3; k++) {
          out[(t + 1) * 3 + k] = a.array[(t + 2) * 3 + k];
          out[(t + 2) * 3 + k] = a.array[(t + 1) * 3 + k];
        }
      }
      geometry.setAttribute(name, new Float32BufferAttribute(out, 3));
    }
  }
  return geometry;
}

/**
 * Every still piece of every part in `only` (all parts without it), baked
 * into plane space: one geometry per paint, sorted by paint name. The caller
 * owns the geometries and disposes them.
 */
export function mergePlane(
  parts: readonly ResolvedPart[],
  only?: ReadonlySet<string>
): { paint: Paint; geometry: BufferGeometry }[] {
  const byPaint = new Map<Paint, BufferGeometry[]>();
  for (const r of parts) {
    if (only && !only.has(r.placed.uid)) continue;
    for (const piece of partPieces(r.def.id)) {
      if (!isStillPiece(piece)) continue;
      const list = byPaint.get(piece.paint) ?? [];
      list.push(bake(piece, r));
      byPaint.set(piece.paint, list);
    }
  }
  const out: { paint: Paint; geometry: BufferGeometry }[] = [];
  for (const paint of [...byPaint.keys()].sort()) {
    const list = byPaint.get(paint)!;
    const geometry = mergeGeometries(list, false);
    for (const g of list) g.dispose();
    if (geometry) out.push({ paint, geometry });
  }
  return out;
}
