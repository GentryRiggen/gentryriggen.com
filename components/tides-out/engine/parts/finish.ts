import { BufferAttribute, BufferGeometry, Color } from "three";
import { PAINT } from "../cars/kinds";
import { Sculpt, smooth, type At, type Finish } from "../models/kit";

export { PAINT };

const COATS = [
  PAINT.main,
  PAINT.trim,
  PAINT.glass,
  PAINT.rim,
  PAINT.carbon,
  PAINT.chrome,
].map((x) => new Color(x));

/** Which paint a colour is, however it was shaded: 0, 1, 2, or -1. Shading
 *  only multiplies, so what was none of a colour still is. */
function coatOf(r: number, g: number, b: number): number {
  if (b === 0 || (r > 0 && g > 0)) return -1;
  if (r > 0) return 0;
  return g > 0 ? 1 : 2;
}

export interface PartFinish extends Finish {
  /** It goes round, so it may not be lighter on top. */
  isTurning?: boolean;
  /** Made for the shop: rim, carbon and chrome are paints here too. */
  isShop?: boolean;
}
/** The same, for the shop's three: they have no blue in them. */
function shopCoatOf(r: number, g: number, b: number): number {
  if (b > 0 || r + g === 0) return -1;
  if (r === 0) return 3;
  return g === 0 ? 4 : 5;
}

/** High enough that nothing is darkened by the ground. */
const LIFT = 40;

/** Builds, shades and grains a part, and leaves PAINT exactly as it is. (Give
 *  nothing else a colour with no red or no green in it.) */
export function part(
  build: (s: Sculpt) => void,
  { isTurning = false, isShop = false, ...finish }: PartFinish = {}
): BufferGeometry {
  const s = new Sculpt();
  s.within([0, LIFT, 0], [0, 0, 0], () => build(s));
  const g = s.done(finish);
  const c = g.getAttribute("color");
  const n = g.getAttribute("normal");
  for (let i = 0; i < c.count; i += 1) {
    const [r, gr, b] = [c.getX(i), c.getY(i), c.getZ(i)];
    const shop = isShop ? shopCoatOf(r, gr, b) : -1;
    const coat = shop < 0 ? coatOf(r, gr, b) : shop;
    if (coat >= 0) c.setXYZ(i, COATS[coat].r, COATS[coat].g, COATS[coat].b);
    else if (isTurning) {
      // Takes the kit's light from above off again.
      const k = 0.96 / (0.86 + 0.2 * smooth(-0.2, 0.9, n.getY(i)));
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    }
  }
  return g.translate(0, -LIFT, 0);
}

/** What glows: its own colours, unlit. */
export function glowing(build: (s: Sculpt) => void): BufferGeometry {
  const s = new Sculpt();
  build(s);
  return s.bare();
}

/** Triangles from corners and faces of three or four, seen anticlockwise. */
export function solid(
  corners: readonly At[],
  faces: readonly (readonly number[])[]
): BufferGeometry {
  const g = new BufferGeometry();
  const p: number[] = [];
  for (const f of faces)
    for (let i = 1; i < f.length - 1; i += 1)
      p.push(...corners[f[0]], ...corners[f[i]], ...corners[f[i + 1]]);
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}

/** A flat outline (x, y, anticlockwise) made `deep` thick along z about 0,
 *  its front and back edges rounded off by `edge`. */
export function slab(
  outline: readonly (readonly [number, number])[],
  deep: number,
  edge = 0
): BufferGeometry {
  const n = outline.length;
  const inset = outline.map(([x, y], i) => {
    const [ax, ay] = outline[(i + n - 1) % n];
    const [bx, by] = outline[(i + 1) % n];
    const l1 = Math.hypot(x - ax, y - ay) || 1;
    const l2 = Math.hypot(bx - x, by - y) || 1;
    // The two sides' normals, inwards.
    const [px, py] = [-(y - ay) / l1, (x - ax) / l1];
    const [qx, qy] = [-(by - y) / l2, (bx - x) / l2];
    const k = edge / Math.max(0.35, 1 + px * qx + py * qy);
    return [x + (px + qx) * k, y + (py + qy) * k] as const;
  });
  const h = deep / 2;
  const at: At[] = [];
  for (const [x, y] of inset) at.push([x, y, h]);
  for (const [x, y] of outline) at.push([x, y, h - edge]);
  for (const [x, y] of outline) at.push([x, y, edge - h]);
  for (const [x, y] of inset) at.push([x, y, -h]);
  const faces: number[][] = [];
  for (let r = 0; r < 3; r += 1) {
    if (!edge && r !== 1) continue;
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      faces.push([r * n + i, (r + 1) * n + i, (r + 1) * n + j, r * n + j]);
    }
  }
  // Fans from the middle, so an outline may be hollow-cheeked.
  const mid = [0, 0];
  for (const [x, y] of inset) {
    mid[0] += x / n;
    mid[1] += y / n;
  }
  at.push([mid[0], mid[1], h], [mid[0], mid[1], -h]);
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    faces.push([4 * n, i, j], [4 * n + 1, 3 * n + j, 3 * n + i]);
  }
  return solid(at, faces);
}
