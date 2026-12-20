import { qRotate, v3, type Vec3 } from "@/lib/wingworks/math";
import { partBox, type ResolvedPart } from "@/lib/wingworks/build/layout";

export interface Bounds {
  min: Vec3;
  max: Vec3;
}

/** Every corner of every part's catalog box, plane-local. */
export function partCorners(parts: readonly ResolvedPart[]): Vec3[] {
  const out: Vec3[] = [];
  for (const r of parts) {
    const b = partBox(r);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const c = qRotate(
            b.rot,
            v3(sx * b.half.x, sy * b.half.y, sz * b.half.z)
          );
          out.push(v3(b.centre.x + c.x, b.centre.y + c.y, b.centre.z + c.z));
        }
      }
    }
  }
  return out;
}

/** Plane-local box around every part's catalog box. */
export function planeBounds(parts: readonly ResolvedPart[]): Bounds {
  const min = v3(Infinity, Infinity, Infinity);
  const max = v3(-Infinity, -Infinity, -Infinity);
  for (const { x, y, z } of partCorners(parts)) {
    min.x = Math.min(min.x, x);
    min.y = Math.min(min.y, y);
    min.z = Math.min(min.z, z);
    max.x = Math.max(max.x, x);
    max.y = Math.max(max.y, y);
    max.z = Math.max(max.z, z);
  }
  if (!Number.isFinite(min.x)) return { min: v3(-1, -1, -1), max: v3(1, 1, 1) };
  return { min, max };
}

export function centreOf(b: Bounds): Vec3 {
  return v3(
    (b.min.x + b.max.x) / 2,
    (b.min.y + b.max.y) / 2,
    (b.min.z + b.max.z) / 2
  );
}

/** Half the longest diagonal: how big the plane is for framing. */
export function radiusOf(b: Bounds): number {
  const dx = b.max.x - b.min.x;
  const dy = b.max.y - b.min.y;
  const dz = b.max.z - b.min.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) / 2;
}
