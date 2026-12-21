// Test helper: the DRAWN bounds of a laid-out part (its pieces' vertices,
// blades and blur discs included), plane space, so a test can see a clip the
// catalog boxes hide.
import { qRotate, v3 } from "../math";
import type { ResolvedPart } from "../build/layout";
import { partPieces } from "@/components/wingworks/look/partShapes";

export interface Drawn {
  min: { x: number; y: number; z: number };
  max: { x: number; y: number; z: number };
}

export function drawnBounds(r: ResolvedPart): Drawn {
  const min = v3(Infinity, Infinity, Infinity);
  const max = v3(-Infinity, -Infinity, -Infinity);
  for (const piece of partPieces(r.def.id)) {
    const a = piece.geometry.getAttribute("position");
    for (let i = 0; i < a.count; i++) {
      const local = v3(
        a.getX(i),
        a.getY(i),
        r.mirrored ? -a.getZ(i) : a.getZ(i)
      );
      const p = qRotate(r.rot, local);
      const x = p.x + r.pos.x;
      const y = p.y + r.pos.y;
      const z = p.z + r.pos.z;
      min.x = Math.min(min.x, x);
      min.y = Math.min(min.y, y);
      min.z = Math.min(min.z, z);
      max.x = Math.max(max.x, x);
      max.y = Math.max(max.y, y);
      max.z = Math.max(max.z, z);
    }
  }
  return { min, max };
}

/** How far two drawn boxes overlap on their shallowest axis (<= 0: apart). */
export function drawnDepth(a: Drawn, b: Drawn): number {
  return Math.min(
    a.max.x - b.min.x,
    b.max.x - a.min.x,
    a.max.y - b.min.y,
    b.max.y - a.min.y,
    a.max.z - b.min.z,
    b.max.z - a.min.z
  );
}
