import { BufferAttribute, BufferGeometry, Color } from "three";

/**
 * Soft shapes for felt and clay: a few round forms melted together, and a skin
 * laid over them (naive surface nets).
 */

/** Distance to the surface, less than 0 inside. */
export type Form = (x: number, y: number, z: number) => number;

export const egg =
  (x: number, y: number, z: number, a: number, b = a, c = a): Form =>
  (px, py, pz) => {
    const [u, v, w] = [(px - x) / a, (py - y) / b, (pz - z) / c];
    const k = Math.hypot(u, v, w);
    return (k - 1) * Math.min(a, b, c) * (k > 1 ? 1 : 0.9);
  };

/** A sausage from one point to another, r0 thick at one end and r1 at the other. */
export const limb =
  (
    x0: number,
    y0: number,
    z0: number,
    r0: number,
    x1: number,
    y1: number,
    z1: number,
    r1: number
  ): Form =>
  (px, py, pz) => {
    const [bx, by, bz] = [x1 - x0, y1 - y0, z1 - z0];
    const [ax, ay, az] = [px - x0, py - y0, pz - z0];
    const t = Math.max(
      0,
      Math.min(1, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz))
    );
    return (
      Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - (r0 + (r1 - r0) * t)
    );
  };

/** Melts forms together; k is how far the melt reaches. */
export const melt =
  (k: number, ...forms: readonly Form[]): Form =>
  (x, y, z) => {
    let d = forms[0](x, y, z);
    for (let i = 1; i < forms.length; i += 1) {
      const o = forms[i](x, y, z);
      const h = Math.max(0, k - Math.abs(d - o)) / k;
      d = Math.min(d, o) - h * h * k * 0.25;
    }
    return d;
  };

/** Presses one form into another. */
export const press =
  (k: number, form: Form, ...tools: readonly Form[]): Form =>
  (x, y, z) => {
    let d = form(x, y, z);
    for (const t of tools) {
      const o = -t(x, y, z);
      const h = Math.max(0, k - Math.abs(d - o)) / k;
      d = Math.max(d, o) + h * h * k * 0.25;
    }
    return d;
  };

type Box6 = readonly [number, number, number, number, number, number];

/**
 * A mesh of it. `tint` says what colour each bit is, as a multiple of the
 * piece's own; `cell` is how fine it is.
 */
export function sculpt(
  form: Form,
  [x0, y0, z0, x1, y1, z1]: Box6,
  cell: number,
  tint?: (x: number, y: number, z: number) => string | null
): BufferGeometry {
  const nx = Math.ceil((x1 - x0) / cell) + 1;
  const ny = Math.ceil((y1 - y0) / cell) + 1;
  const nz = Math.ceil((z1 - z0) / cell) + 1;
  const field = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += 1)
    for (let j = 0; j < ny; j += 1)
      for (let i = 0; i < nx; i += 1)
        field[id(i, j, k)] = form(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const at = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  for (let k = 0; k < nz - 1; k += 1)
    for (let j = 0; j < ny - 1; j += 1)
      for (let i = 0; i < nx - 1; i += 1) {
        let n = 0;
        let [sx, sy, sz] = [0, 0, 0];
        for (let c = 0; c < 12; c += 1) {
          const [a, b] = EDGES[c];
          const va = field[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
          const vb = field[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          sx += (a & 1) + t * ((b & 1) - (a & 1));
          sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1));
          sz += (a >> 2) + t * ((b >> 2) - (a >> 2));
          n += 1;
        }
        if (n === 0) continue;
        at[id(i, j, k)] = pos.length / 3;
        pos.push(
          x0 + (i + sx / n) * cell,
          y0 + (j + sy / n) * cell,
          z0 + (k + sz / n) * cell
        );
      }
  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, isIn: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (isIn) index.push(a, b, c, a, c, d);
    else index.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k += 1)
    for (let j = 1; j < ny - 1; j += 1)
      for (let i = 1; i < nx - 1; i += 1) {
        const isIn = field[id(i, j, k)] < 0;
        if (isIn !== field[id(i + 1, j, k)] < 0)
          quad(
            at[id(i, j - 1, k - 1)],
            at[id(i, j, k - 1)],
            at[id(i, j, k)],
            at[id(i, j - 1, k)],
            isIn
          );
        if (isIn !== field[id(i, j + 1, k)] < 0)
          quad(
            at[id(i - 1, j, k - 1)],
            at[id(i - 1, j, k)],
            at[id(i, j, k)],
            at[id(i, j, k - 1)],
            isIn
          );
        if (isIn !== field[id(i, j, k + 1)] < 0)
          quad(
            at[id(i - 1, j - 1, k)],
            at[id(i, j - 1, k)],
            at[id(i, j, k)],
            at[id(i - 1, j, k)],
            isIn
          );
      }
  const nor = new Float32Array(pos.length);
  const h = cell * 0.5;
  for (let v = 0; v < pos.length; v += 3) {
    const [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]];
    const gx = form(x + h, y, z) - form(x - h, y, z);
    const gy = form(x, y + h, z) - form(x, y - h, z);
    const gz = form(x, y, z + h) - form(x, y, z - h);
    const l = Math.hypot(gx, gy, gz) || 1;
    nor[v] = gx / l;
    nor[v + 1] = gy / l;
    nor[v + 2] = gz / l;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  if (tint) {
    const col = new Float32Array(pos.length).fill(1);
    const c = new Color();
    for (let v = 0; v < pos.length; v += 3) {
      const t = tint(pos[v], pos[v + 1], pos[v + 2]);
      if (!t) continue;
      c.set(t);
      col.set([c.r, c.g, c.b], v);
    }
    g.setAttribute("color", new BufferAttribute(col, 3));
  }
  g.setIndex(index);
  return g;
}

/** The corners at each end of a cell's twelve edges, as bits x, y, z. */
const EDGES: readonly (readonly [number, number])[] = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];
