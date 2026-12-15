import {
  Vector3,
  type BufferGeometry,
  type Group,
  type Material,
  type Mesh,
} from "three";
import type { V3 } from "./cameraMath";

/**
 * The title's camera: the story's opening shot stands far back (the
 * iceberg, the sister ship, the island), but on the start screen she is the
 * hero in a small stage, so here she is fitted to it: the shot's own way of
 * looking, as close as lets all of her above the water fill the frame.
 */

/** How much of the frame she may fill, across and up. */
const FILL_X = 0.84;
const FILL_Y = 0.7;
/** Where her middle goes, of the half height: a little under the middle,
 *  clear of her name. */
const MIDDLE_Y = -0.18;
/** Never lower over the sea than this (m), nor flatter than this. */
const MIN_HEIGHT_M = 4;
const STEPS = 60;

/** Slices of her length the outline keeps the outermost points of. */
const SLICES = 24;
/** At most this many points looked at per mesh. */
const PER_MESH = 1500;

/** Her outline in her own axes, by model group (worked out once). */
const outlines = new WeakMap<Group, readonly Vector3[]>();

/** The outermost points of what is drawn of her: per slice of her length
 *  the highest, the lowest and the widest to each side. */
function outlineOf(root: Group): readonly Vector3[] {
  const known = outlines.get(root);
  if (known) return known;
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const all: Vector3[] = [];
  let x0 = Infinity;
  let x1 = -Infinity;
  root.traverse((o) => {
    const mesh = o as Mesh & { isInstancedMesh?: boolean };
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    const skin = mesh.material as Material | Material[];
    // Solid parts only: not her smoke, glass or glows.
    if (Array.isArray(skin) ? skin[0]?.transparent : skin.transparent) return;
    const pos = (mesh.geometry as BufferGeometry).attributes.position;
    if (!pos) return;
    const m = mesh.matrixWorld.clone().premultiply(inverse);
    const step = Math.max(1, Math.floor(pos.count / PER_MESH));
    for (let i = 0; i < pos.count; i += step) {
      const p = new Vector3().fromBufferAttribute(pos, i).applyMatrix4(m);
      if (!Number.isFinite(p.x + p.y + p.z)) continue;
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      all.push(p);
    }
  });
  const best: (Vector3 | undefined)[] = [];
  // Her very ends, high and low: her stem is nearest the camera.
  const tip = (x1 - x0) * 0.004;
  const ends = all.filter((p) => p.x <= x0 + tip || p.x >= x1 - tip);
  for (const p of all) {
    const at =
      4 *
      Math.min(
        SLICES - 1,
        Math.floor(((p.x - x0) / Math.max(x1 - x0, 1e-6)) * SLICES)
      );
    const take = (k: number, better: (q: Vector3) => boolean) => {
      const q = best[at + k];
      if (!q || better(q)) best[at + k] = p;
    };
    take(0, (q) => p.y > q.y);
    take(1, (q) => p.y < q.y);
    take(2, (q) => p.z > q.z);
    take(3, (q) => p.z < q.z);
  }
  const out = best.filter((p): p is Vector3 => p !== undefined);
  for (const aft of [true, false]) {
    const end = ends.filter((p) => p.x <= x0 + tip === aft);
    if (end.length === 0) continue;
    out.push(end.reduce((a, b) => (b.y > a.y ? b : a)));
    out.push(end.reduce((a, b) => (b.y < a.y ? b : a)));
  }
  outlines.set(root, out);
  return out;
}

/** Her outline where she is now (world axes), cut off at the sea. */
export function shipOutline(root: Group): V3[] {
  const p = new Vector3();
  return outlineOf(root).map((q) => {
    p.copy(q).applyMatrix4(root.matrixWorld);
    return [p.x, Math.max(0, p.y), p.z];
  });
}

/**
 * The view from the same side as `from`, fitted to `points` (three.js
 * axes, above the sea) on a screen this shape, into `out`. False: nothing
 * to fit.
 */
export function titleFit(
  from: { pos: readonly number[]; target: readonly number[] },
  points: readonly V3[],
  aspect: number,
  fovDeg: number,
  out: { pos: V3; target: V3 }
): boolean {
  if (points.length === 0 || !(aspect > 0)) return false;
  let dx = from.pos[0] - from.target[0];
  let dy = Math.max(0, from.pos[1] - from.target[1]);
  let dz = from.pos[2] - from.target[2];
  let l = Math.hypot(dx, dy, dz);
  if (!(l > 0)) return false;
  dx /= l;
  dy /= l;
  dz /= l;
  const tanY = Math.tan((fovDeg * Math.PI) / 360);
  const tanX = tanY * aspect;
  // From her middle, far enough to see all of her; then in small steps.
  const t: V3 = [0, 0, 0];
  for (const p of points)
    for (let i = 0; i < 3; i += 1) t[i] += p[i] / points.length;
  let dist = l;
  for (const p of points)
    dist = Math.max(
      dist,
      3 * Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2])
    );
  // Right is level (forward × up), up is right × forward.
  l = Math.hypot(dx, dz) || 1;
  const rx = dz / l;
  const rz = -dx / l;
  const ux = -rz * -dy;
  const uy = rz * -dx - rx * -dz;
  const uz = rx * -dy;
  for (let n = 0; n < STEPS; n += 1) {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const p of points) {
      const ax = p[0] - t[0];
      const ay = p[1] - t[1];
      const az = p[2] - t[2];
      const depth = Math.max(1, dist - (ax * dx + ay * dy + az * dz));
      const x = (ax * rx + az * rz) / depth / tanX;
      const y = (ax * ux + ay * uy + az * uz) / depth / tanY;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const sx = ((x0 + x1) / 2) * dist * tanX * 0.35;
    const sy = ((y0 + y1) / 2 - MIDDLE_Y) * dist * tanY * 0.35;
    t[0] += rx * sx + ux * sy;
    t[1] += uy * sy;
    t[2] += rz * sx + uz * sy;
    const over = Math.max((x1 - x0) / 2 / FILL_X, (y1 - y0) / 2 / FILL_Y);
    dist *= 1 + (Math.min(3, over) - 1) * 0.35;
  }
  out.target[0] = t[0];
  out.target[1] = t[1];
  out.target[2] = t[2];
  out.pos[0] = t[0] + dx * dist;
  out.pos[1] = Math.max(MIN_HEIGHT_M, t[1] + dy * dist);
  out.pos[2] = t[2] + dz * dist;
  return Number.isFinite(dist);
}
