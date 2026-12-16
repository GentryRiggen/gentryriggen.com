// Sculpting: soft, organic shapes (people, cloth, gloves) described as
// distance fields and turned into meshes. A `Shape` is a function that,
// given a small ball of space, returns the distance function inside it, with
// everything too far away to matter left out: that is what makes it quick.
import * as THREE from "three";

/** @typedef {(x: number, y: number, z: number) => number} Dist */
/** @typedef {(x: number, y: number, z: number, r: number) => Dist} Shape */

const { abs, hypot, max, min, sqrt } = Math;

/** Two shapes melted together over a width of `k`. */
export const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);
export const step = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A bump of height 1 at `at`, `w` wide. */
export const bump = (x, at, w) => Math.exp(-(((x - at) / w) ** 2));

/** A ball. `k`: how softly it joins what came before it. */
export const ball = (c, r, k = 0.1) => ({
  k,
  d: (x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r,
});

/** An egg, its long axis turned by `rot` (Euler angles). */
export const egg = (c, r, k = 0.1, rot) => {
  const m = rot
    ? new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(...rot))
        .transpose().elements
    : null;
  const [a, b, e] = r;
  const slack = max(a, b, e) / min(a, b, e);
  return {
    k,
    slack,
    d(x, y, z) {
      let X = x - c[0];
      let Y = y - c[1];
      let Z = z - c[2];
      if (m) {
        const [u, v, w] = [X, Y, Z];
        X = m[0] * u + m[4] * v + m[8] * w;
        Y = m[1] * u + m[5] * v + m[9] * w;
        Z = m[2] * u + m[6] * v + m[10] * w;
      }
      const p = hypot(X / a, Y / b, Z / e);
      const q = hypot(X / (a * a), Y / (b * b), Z / (e * e));
      return q < 1e-6 ? -min(a, b, e) : (p * (p - 1)) / q;
    },
  };
};

/** A limb: from `a`, `ra` thick, to `b`, `rb` thick. */
export const limb = (a, b, ra, rb, k = 0.1) => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = dx * dx + dy * dy + dz * dz;
  return {
    k,
    d(x, y, z) {
      const [X, Y, Z] = [x - a[0], y - a[1], z - a[2]];
      const t = min(1, max(0, (X * dx + Y * dy + Z * dz) / l2));
      return hypot(X - dx * t, Y - dy * t, Z - dz * t) - ra - (rb - ra) * t;
    },
  };
};

/** A box with rounded edges, turned by `rot`. */
export const block = (c, half, round = 0.03, k = 0.04, rot) => {
  const m = rot
    ? new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(...rot))
        .transpose().elements
    : null;
  return {
    k,
    d(x, y, z) {
      let X = x - c[0];
      let Y = y - c[1];
      let Z = z - c[2];
      if (m) {
        const [u, v, w] = [X, Y, Z];
        X = m[0] * u + m[4] * v + m[8] * w;
        Y = m[1] * u + m[5] * v + m[9] * w;
        Z = m[2] * u + m[6] * v + m[10] * w;
      }
      X = abs(X) - half[0] + round;
      Y = abs(Y) - half[1] + round;
      Z = abs(Z) - half[2] + round;
      return (
        hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - round
      );
    },
  };
};

/** Carved out of what came before it. */
export const cut = (part) => ({ ...part, isCut: true });

/** Parts melted together in order. @returns {Shape} */
export const blob = (parts) => (cx, cy, cz, r) => {
  let near = Infinity;
  const far = parts.map((p) => {
    const d = p.d(cx, cy, cz);
    if (!p.isCut) near = min(near, d);
    return d;
  });
  const kept = parts.filter((p, i) => {
    const s = p.slack ?? 1;
    return p.isCut
      ? far[i] < (r + p.k) * s
      : far[i] < near + 2 * r * s + p.k * 1.5;
  });
  const n = kept.length;
  return (x, y, z) => {
    let d = 9;
    for (let i = 0; i < n; i++) {
      const p = kept[i];
      const e = p.d(x, y, z);
      d = p.isCut ? smax(d, -e, p.k) : d === 9 ? e : smin(d, e, p.k);
    }
    return d;
  };
};

const SIDE = 6;

/**
 * The surface of `shape` inside `from`..`to`, as a mesh with one point a
 * `cell`. Points carry `aE`: near 0 on a ridge, where a dry brush catches.
 * `slack`: how much further than it says the surface may be.
 */
export function carve(shape, { from, to, cell, slack = 0.12, ridge = 1 }) {
  const n = [0, 1, 2].map((i) => Math.ceil((to[i] - from[i]) / cell / SIDE));
  const [nx, ny, nz] = n.map((v) => v * SIDE + 1);
  const grid = new Float32Array(nx * ny * nz).fill(NaN);
  const at = (i, j, k) => i + nx * (j + ny * k);
  const half = (SIDE * cell) / 2;
  const r = half * sqrt(3) + cell;
  const blocks = [];
  for (let c = 0; c < n[2]; c++)
    for (let b = 0; b < n[1]; b++)
      for (let a = 0; a < n[0]; a++) {
        const x = from[0] + (a * 2 + 1) * half;
        const y = from[1] + (b * 2 + 1) * half;
        const z = from[2] + (c * 2 + 1) * half;
        const d = shape(x, y, z, r);
        if (abs(d(x, y, z)) > r * 1.25 + slack) continue;
        blocks.push([a, b, c, d]);
        for (let k = c * SIDE; k <= (c + 1) * SIDE; k++)
          for (let j = b * SIDE; j <= (b + 1) * SIDE; j++)
            for (let i = a * SIDE; i <= (a + 1) * SIDE; i++) {
              const q = at(i, j, k);
              if (grid[q] !== grid[q])
                grid[q] = d(
                  from[0] + i * cell,
                  from[1] + j * cell,
                  from[2] + k * cell
                );
            }
      }

  const pos = [];
  const nor = [];
  const edge = [];
  const ids = new Map();
  const index = [];
  const v = new Float64Array(8);
  const h = cell * 0.75;
  for (const [a, b, c, d] of blocks)
    for (let k = c * SIDE; k < (c + 1) * SIDE; k++)
      for (let j = b * SIDE; j < (b + 1) * SIDE; j++)
        for (let i = a * SIDE; i < (a + 1) * SIDE; i++) {
          let inside = 0;
          for (let q = 0; q < 8; q++) {
            v[q] = grid[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
            if (v[q] < 0) inside++;
          }
          if (!inside || inside === 8) continue;
          let [x, y, z, m] = [0, 0, 0, 0];
          for (let q = 0; q < 8; q++)
            for (let e = 1; e < 8; e <<= 1) {
              if (q & e) continue;
              const o = q | e;
              if (v[q] < 0 === v[o] < 0) continue;
              const t = v[q] / (v[q] - v[o]);
              x += (q & 1) + (e === 1 ? t : 0);
              y += ((q >> 1) & 1) + (e === 2 ? t : 0);
              z += (q >> 2) + (e === 4 ? t : 0);
              m++;
            }
          let X = from[0] + (i + x / m) * cell;
          let Y = from[1] + (j + y / m) * cell;
          let Z = from[2] + (k + z / m) * cell;
          const [gx, gy, gz] = [
            d(X + h, Y, Z) - d(X - h, Y, Z),
            d(X, Y + h, Z) - d(X, Y - h, Z),
            d(X, Y, Z + h) - d(X, Y, Z - h),
          ];
          const g = hypot(gx, gy, gz) || 1;
          const off = min(cell, max(-cell, d(X, Y, Z)));
          X -= (gx / g) * off;
          Y -= (gy / g) * off;
          Z -= (gz / g) * off;
          // How far it bulges: the sum of the curves through the point.
          const H = cell * 1.3;
          const bend =
            (d(X + H, Y, Z) +
              d(X - H, Y, Z) +
              d(X, Y + H, Z) +
              d(X, Y - H, Z) +
              d(X, Y, Z + H) +
              d(X, Y, Z - H) -
              6 * d(X, Y, Z)) /
            (H * H);
          ids.set(at(i, j, k), pos.length / 3);
          pos.push(X, Y, Z);
          nor.push(gx / g, gy / g, gz / g);
          const e = 0.09 * (1 - step(9 * ridge, 30 * ridge, bend));
          edge.push(e, e, e);
        }
  // One quad round every edge the surface crosses.
  for (const key of ids.keys()) {
    const i = key % nx;
    const j = Math.floor(key / nx) % ny;
    const k = Math.floor(key / nx / ny);
    const here = grid[key] < 0;
    const quad = (there, p, q, o, isFlipped) => {
      if (here === there < 0) return;
      const [A, B, C, D] = [key, p, o, q].map((id) => ids.get(id));
      if (B === undefined || C === undefined || D === undefined) return;
      if (here === isFlipped) index.push(A, B, C, A, C, D);
      else index.push(A, C, B, A, D, C);
    };
    if (j && k)
      quad(
        grid[key + 1],
        at(i, j - 1, k),
        at(i, j, k - 1),
        at(i, j - 1, k - 1),
        true
      );
    if (i && k)
      quad(
        grid[key + nx],
        at(i - 1, j, k),
        at(i, j, k - 1),
        at(i - 1, j, k - 1),
        false
      );
    if (i && j)
      quad(
        grid[key + nx * ny],
        at(i - 1, j, k),
        at(i, j - 1, k),
        at(i - 1, j - 1, k),
        true
      );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("aE", new THREE.Float32BufferAttribute(edge, 3));
  geo.setIndex(index);
  return geo;
}
