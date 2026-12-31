import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  Vector3,
} from "three";
import { TOYS } from "@/lib/tides-out/toys";
import type { ToyId } from "@/lib/tides-out/cars";
import { bend, crease, Sculpt, type At, type Finish } from "../models/kit";
import type { ToyModel } from "./kinds";

/** Shapes the toys and the stunt things share: cheap, thick and round-edged. */

/** Shaded well off the ground: what is knocked over shows its underside. */
const LIFT = 50;

/** A toy built standing on y = 0, then moved and sized to fill its box. */
export function toy(
  id: ToyId,
  build: (s: Sculpt) => void,
  look: Finish = {}
): () => ToyModel {
  return () => {
    const s = new Sculpt();
    s.within([0, LIFT, 0], [0, 0, 0], () => build(s));
    const body = s.done({
      cell: 0.34,
      grain: 0.1,
      shade: [0.42, 0.36, 0.4],
      ...look,
    });
    const { long, high, wide } = TOYS[id];
    body.computeBoundingBox();
    const { min, max } = body.boundingBox!;
    body
      .translate(
        -(min.x + max.x) / 2,
        -(min.y + max.y) / 2,
        -(min.z + max.z) / 2
      )
      .scale(
        long / (max.x - min.x),
        high / (max.y - min.y),
        wide / (max.z - min.z)
      );
    body.computeBoundingBox();
    body.computeBoundingSphere();
    return { body };
  };
}

/** Bent out of shape, with the light falling on it as it is now. */
export const mould = (g: BufferGeometry, move: (v: Vector3) => void) =>
  crease(bend(g, move), 1.25);

/** A fat, soft-edged box: flat faces, and edges that catch the light. */
export function soft(
  long: number,
  high: number,
  wide: number,
  r: number,
  move?: (v: Vector3) => void
): BufferGeometry {
  const half = [long / 2, high / 2, wide / 2];
  const p: number[] = [];
  /** The corner at signs `s`, on the face across axis `k`. */
  const at = (s: readonly number[], k: number) =>
    [0, 1, 2].map((a) => s[a] * (half[a] - (a === k ? 0 : r)));
  const tri = (a: number[], b: number[], c: number[]) => {
    const u = b.map((x, i) => x - a[i]);
    const v = c.map((x, i) => x - a[i]);
    const n = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const out = n.reduce((sum, x, i) => sum + x * (a[i] + b[i] + c[i]), 0);
    if (out > 0) p.push(...a, ...b, ...c);
    else p.push(...a, ...c, ...b);
  };
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    tri(a, b, c);
    tri(a, c, d);
  };
  const sign = (k: number, x: number, i: number, y: number, z: number) => {
    const s = [0, 0, 0];
    s[k] = x;
    s[i] = y;
    s[3 - k - i] = z;
    return s;
  };
  for (let k = 0; k < 3; k += 1) {
    const i = (k + 1) % 3;
    for (const x of [-1, 1]) {
      quad(
        at(sign(k, x, i, -1, -1), k),
        at(sign(k, x, i, 1, -1), k),
        at(sign(k, x, i, 1, 1), k),
        at(sign(k, x, i, -1, 1), k)
      );
      // The edge between this face and the next one round.
      for (const y of [-1, 1])
        quad(
          at(sign(k, x, i, y, -1), k),
          at(sign(k, x, i, y, 1), k),
          at(sign(k, x, i, y, 1), i),
          at(sign(k, x, i, y, -1), i)
        );
    }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1])
        tri(at([x, y, z], 0), at([x, y, z], 1), at([x, y, z], 2));
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  return crease(move ? bend(g, move) : g, 1.05);
}

type Spot = readonly [right: number, up: number];
/** A flat shape `depth` thick, seen the right way round from +x. */
export function slab(
  outline: Shape | readonly Spot[],
  depth: number,
  bevel = 0.1,
  curve = 4
): BufferGeometry {
  const shape =
    outline instanceof Shape
      ? outline
      : outline.reduce(
          (s, [x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)),
          new Shape()
        );
  return crease(
    new ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
      curveSegments: curve,
    })
      .translate(0, 0, bevel - depth / 2)
      .rotateY(Math.PI / 2),
    0.95
  );
}

/** A box with round corners, `w` by `h`, its middle at 0, 0. */
export function rounded(w: number, h: number, r: number): Shape {
  const [x, y] = [w / 2, h / 2];
  const s = new Shape();
  s.moveTo(r - x, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, r - y);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(r - x, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, r - y);
  s.quadraticCurveTo(-x, -y, r - x, -y);
  return s;
}

/** A five-pointed star, one point up. */
export const starShape = (r: number, inner = 0.45): Spot[] =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    const d = i % 2 ? r * inner : r;
    return [Math.sin(a) * d, Math.cos(a) * d];
  });

/** A round button on y = 0, `h` high. */
export function button(r: number, h: number, n = 10): BufferGeometry {
  const p: number[] = [0, h, 0];
  const ix: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    p.push(c * r * 0.86, h, s * r * 0.86, c * r, 0, s * r);
    const [q, o] = [1 + i * 2, 1 + ((i + 1) % n) * 2];
    ix.push(0, o, q, q, o, o + 1, q, o + 1, q + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  return crease(g, 0.5);
}

/** A patch of colour lying on a rounded thing: `on` says where its skin is
 *  for a direction, `k` times as far out, `dir` where the patch is, `r` how
 *  big (radians). It stands a little proud and dives under at its edge. */
export function patch(
  on: (x: number, y: number, z: number, k: number) => At,
  dir: At,
  r: number,
  wobble: (a: number) => number = () => 1,
  n = 12,
  proud = 0.05
): BufferGeometry {
  const d = Math.hypot(...dir);
  const [x, y, z] = dir.map((k) => k / d);
  // Two ways across it.
  const flat = Math.hypot(x, z) || 1;
  const [ux, uz] = [-z / flat, x / flat];
  const v = [y * uz, z * ux - x * uz, -y * ux];
  const p: number[] = [...on(x, y, z, 1 + proud)];
  const ix: number[] = [];
  for (let i = 0; i < n; i += 1)
    for (const k of [0.75, 1]) {
      const a = (i / n) * Math.PI * 2;
      const t = r * k * wobble(a);
      const [c, s] = [Math.cos(a) * Math.sin(t), Math.sin(a) * Math.sin(t)];
      const m = Math.cos(t);
      p.push(
        ...on(
          x * m + ux * c + v[0] * s,
          y * m + v[1] * s,
          z * m + uz * c + v[2] * s,
          k < 1 ? 1 + proud : 1 - proud * 0.6
        )
      );
    }
  for (let i = 0; i < n; i += 1) {
    const [q, o] = [1 + i * 2, 1 + ((i + 1) % n) * 2];
    ix.push(0, o, q, q, o, o + 1, q, o + 1, q + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  // Whichever way it was wound, it looks outwards.
  g.computeVertexNormals();
  const no = g.getAttribute("normal");
  if (no.getX(0) * x + no.getY(0) * y + no.getZ(0) * z < 0) {
    for (let i = 0; i < ix.length; i += 3)
      [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    g.setIndex(ix);
    g.computeVertexNormals();
  }
  return g;
}

/** A stunt thing: what is lit by the sun, and what glows by itself. */
export function fun(
  build: (s: Sculpt, glow: Sculpt) => void,
  look: Finish = {},
  /** It hangs in the air: no ground to darken what is under y = 0. */
  isHung = false
): () => ToyModel {
  return () => {
    const s = new Sculpt();
    const glow = new Sculpt();
    const up = isHung ? LIFT : 0;
    s.within([0, up, 0], [0, 0, 0], () => build(s, glow));
    const body = s.done({
      cell: 0.6,
      grain: 0.08,
      shade: [0.4, 0.34, 0.38],
      ...look,
    });
    body.translate(0, -up, 0);
    body.computeBoundingSphere();
    return glow.triangles ? { body, glow: glow.bare() } : { body };
  };
}

/** A thin cord from one place to another, three-sided: nets and strings. */
export function cord(
  s: Sculpt,
  from: At,
  to: At,
  r: number,
  paint: number
): void {
  const d = to.map((x, i) => x - from[i]);
  const long = Math.hypot(...d);
  const up = new Vector3(d[0], d[1], d[2]).divideScalar(long);
  s.stand(
    new CylinderGeometry(r, r, long, 3, 1, true),
    paint,
    [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
    up
  );
}

/** `outline` seen from +z, `wide` across z. */
export const wedge = (
  outline: Shape | readonly Spot[],
  wide: number,
  bevel = 0.1
) => slab(outline, wide, bevel).rotateY(-Math.PI / 2);

/** A star wrapped round a drum of radius `r` standing along y, at angle 0. */
export const starOn = (r: number, size: number, thick = 0.3) =>
  mould(slab(starShape(size), thick, 0), (v) => {
    const a = -v.z / r;
    const out = r + v.x + thick * 0.3;
    v.set(Math.cos(a) * out, v.y, -Math.sin(a) * out);
  });
