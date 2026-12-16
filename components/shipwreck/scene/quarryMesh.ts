import { BufferAttribute, BufferGeometry } from "three";
import { MOTORBOAT } from "@/lib/shipwreck/leaky/people";
import type { QualityTier } from "@/lib/shipwreck/playback";
import {
  BUOYS,
  CRANE,
  hash,
  LAKE_MIDDLE,
  landRise,
  LEDGE_ROCKS,
  quarryTrees,
  QUARRY_DEPTH_M,
  QUARRY_SHORE,
  SHED,
  shoreNear,
  TREE_COUNTS,
  type Buoy,
  type Tree,
} from "./quarryLayout";

/**
 * The quarry's geometry (layout in `quarryLayout.ts`): everything that
 * stands still in one mesh, the crane's turning upper works, and the
 * motorboat. Faces own their vertices, with flat normals (granite, steel)
 * or a blob's round ones (leaves); `aMat` picks the surface's grain in the
 * shader (`quarryMaterial.ts`).
 */

export type RGB = readonly [number, number, number];
export type P3 = readonly [number, number, number];

/** `aMat`: what a face is made of. */
export const MAT = {
  plain: 0,
  granite: 1,
  ground: 2,
  /** Round leafy blobs. */
  leaves: 3,
  /** The treetops behind: the same leaves, never cut through. */
  canopy: 3.3,
  shade: 4,
} as const;

// Colours (linear).
const GRANITE: RGB = [0.56, 0.52, 0.45];
const GRANITE_TOP: RGB = [0.62, 0.57, 0.48];
const CLIFF: RGB = [0.3, 0.285, 0.26];
const WET: RGB = [0.1, 0.11, 0.095];
const UNDER: RGB = [0.3, 0.36, 0.3];
const SAND: RGB = [0.47, 0.4, 0.29];
const WOOD_FLOOR: RGB = [0.05, 0.06, 0.025];
const TRUNK: RGB = [0.12, 0.085, 0.06];
const YELLOW: RGB = [0.82, 0.4, 0.015];
const YELLOW_LIGHT: RGB = [0.9, 0.5, 0.03];
const STEEL: RGB = [0.2, 0.21, 0.22];
const DARK: RGB = [0.02, 0.02, 0.022];
const GLASS: RGB = [0.03, 0.05, 0.06];
const WHITE: RGB = [0.78, 0.79, 0.78];
const RED: RGB = [0.6, 0.04, 0.03];
const ROOF: RGB = [0.36, 0.39, 0.42];
const SHED_WALL: RGB = [0.2, 0.16, 0.12];
const SHADE: RGB = [0.07, 0.065, 0.04];

export class MeshLists {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly mat: number[] = [];

  private push(p: P3, n: P3, c: RGB, m: number): void {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.col.push(c[0], c[1], c[2]);
    this.mat.push(m);
  }

  /** A flat triangle (its normal from its winding). */
  tri(a: P3, b: P3, c: P3, ca: RGB, cb: RGB, cc: RGB, m: number): void {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    nx /= l;
    ny /= l;
    nz /= l;
    const n: P3 = [nx, ny, nz];
    this.push(a, n, ca, m);
    this.push(b, n, cb, m);
    this.push(c, n, cc, m);
  }

  quad(a: P3, b: P3, c: P3, d: P3, col: RGB, m: number = MAT.plain): void {
    this.tri(a, b, c, col, col, col, m);
    this.tri(a, c, d, col, col, col, m);
  }

  /** A triangle of a round thing: its corners' own normals, wound out. */
  round(a: P3, b: P3, c: P3, mid: P3, col: RGB, dark: RGB, m: number): void {
    const normal = (p: P3): P3 => {
      const x = p[0] - mid[0];
      const y = p[1] - mid[1];
      const z = p[2] - mid[2];
      const l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    };
    const na = normal(a);
    const nb = normal(b);
    const nc = normal(c);
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    const out =
      (uy * vz - uz * vy) * na[0] +
      (uz * vx - ux * vz) * na[1] +
      (ux * vy - uy * vx) * na[2];
    const tone = (n: P3): RGB => mix(dark, col, 0.5 + 0.5 * n[1]);
    this.push(a, na, tone(na), m);
    if (out >= 0) {
      this.push(b, nb, tone(nb), m);
      this.push(c, nc, tone(nc), m);
    } else {
      this.push(c, nc, tone(nc), m);
      this.push(b, nb, tone(nb), m);
    }
  }

  geometry(): BufferGeometry {
    const geo = new BufferGeometry();
    const attr = (list: number[], size: number) =>
      new BufferAttribute(new Float32Array(list), size);
    geo.setAttribute("position", attr(this.pos, 3));
    geo.setAttribute("normal", attr(this.nor, 3));
    geo.setAttribute("color", attr(this.col, 3));
    geo.setAttribute("aMat", attr(this.mat, 1));
    return geo;
  }
}

function mix(a: RGB, b: RGB, u: number): RGB {
  return [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u,
    a[2] + (b[2] - a[2]) * u,
  ];
}

export function shade(c: RGB, k: number): RGB {
  return [c[0] * k, c[1] * k, c[2] * k];
}

/** A local frame (along, up, across) turned `yaw` about y. */
export type Local = (a: number, y: number, s: number) => P3;
export function frame(x: number, y: number, z: number, yaw: number): Local {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return (a, up, w) => [x + a * c - w * s, y + up, z + a * s + w * c];
}

/** A box in a local frame; `taper` narrows its top (share). */
export function box(
  l: MeshLists,
  P: Local,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  s0: number,
  s1: number,
  c: RGB,
  m: number = MAT.plain,
  taper = 0
): void {
  const ma = ((a1 - a0) / 2) * taper;
  const ms = ((s1 - s0) / 2) * taper;
  const b = [P(a0, y0, s0), P(a1, y0, s0), P(a1, y0, s1), P(a0, y0, s1)];
  const t = [
    P(a0 + ma, y1, s0 + ms),
    P(a1 - ma, y1, s0 + ms),
    P(a1 - ma, y1, s1 - ms),
    P(a0 + ma, y1, s1 - ms),
  ];
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    l.quad(b[j], b[i], t[i], t[j], c, m);
  }
  l.quad(t[3], t[2], t[1], t[0], c, m);
  l.quad(b[0], b[1], b[2], b[3], c, m);
}

/** A square beam from `a` to `b` (a jib's section, an outrigger). */
export function beam(l: MeshLists, a: P3, b: P3, half: number, c: RGB): void {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]) || 1;
  const u = d.map((v) => v / len);
  // Across: level; and the third, up from the beam.
  const h = Math.hypot(u[0], u[2]) || 1;
  const s: P3 = [-u[2] / h, 0, u[0] / h];
  const t: P3 = [
    u[1] * s[2] - u[2] * s[1],
    u[2] * s[0] - u[0] * s[2],
    u[0] * s[1] - u[1] * s[0],
  ];
  const at = (p: P3, i: number): P3 => {
    const x = i === 0 || i === 3 ? -half : half;
    const y = i < 2 ? -half : half;
    return [
      p[0] + s[0] * x + t[0] * y,
      p[1] + s[1] * x + t[1] * y,
      p[2] + s[2] * x + t[2] * y,
    ];
  };
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    l.quad(at(a, i), at(a, j), at(b, j), at(b, i), c);
  }
  l.quad(at(b, 0), at(b, 1), at(b, 2), at(b, 3), c);
  l.quad(at(a, 3), at(a, 2), at(a, 1), at(a, 0), c);
}

/** A wheel: an eight-sided drum across the local frame. */
export function wheel(
  l: MeshLists,
  P: Local,
  a: number,
  s0: number,
  s1: number,
  r: number
) {
  const N = 9;
  const at = (i: number, s: number): P3 => {
    const t = (i / N) * Math.PI * 2;
    return P(a + Math.cos(t) * r, r + Math.sin(t) * r, s);
  };
  for (let i = 0; i < N; i += 1) {
    l.quad(at(i, s0), at(i + 1, s0), at(i + 1, s1), at(i, s1), DARK);
    for (const s of [s0, s1])
      l.tri(P(a, r, s), at(i, s), at(i + 1, s), STEEL, DARK, DARK, MAT.plain);
  }
}

// --- The land.

/** How far inland each row lies, as a share of the way to the woods. */
const ROWS = [0.05, 0.14, 0.32, 0.62, 1] as const;
const CANOPY = 14;

function pushLand(l: MeshLists): void {
  const cols = QUARRY_SHORE.map((p, i) => {
    const out: P3[] = [];
    const at = (d: number, y: number) =>
      out.push([p.x + p.nx * d, y, p.z + p.nz * d]);
    const j = (k: number) => hash(i * 7 + k, 21) - 0.5;
    at(-2.6 + j(1), -QUARRY_DEPTH_M - 1);
    at(-1.9 + 1.2 * j(2), -5.2 + 2 * j(3));
    at(-0.55 + 0.5 * j(4), -0.55);
    at(-0.15 + 0.25 * j(5), 0.3);
    at(0.1 + 0.5 * j(6), p.top * 0.62);
    at(0.55 + 0.3 * j(7), p.top);
    for (const share of ROWS) {
      const d = 0.6 + (p.woods - 0.6) * share;
      const bump = p.ledge * (share < 0.9 ? 0.25 : 0.1) * j(8 + share * 50);
      at(d, p.top + landRise(d) + bump);
    }
    const g = p.top + landRise(p.woods);
    // Treetops: each column its own height, so the skyline is ragged.
    const lump = 1 + 0.38 * j(90) + 0.12 * Math.sin(p.s * 0.09);
    const back = 1 + 0.22 * j(91) - 0.1 * Math.sin(p.s * 0.13);
    at(p.woods + 1.5, g + 2.4);
    at(p.woods + 3.5, g + CANOPY * 0.72 * lump);
    at(p.woods + 8, g + CANOPY * lump);
    at(p.woods + 10, g + CANOPY * 0.8);
    at(p.woods + 14, g + CANOPY * 1.02 * back);
    // Far land, out from the lake's middle (rows never cross there).
    const rx = p.x - LAKE_MIDDLE[0];
    const rz = p.z - LAKE_MIDDLE[1];
    const r = Math.hypot(rx, rz) || 1;
    for (const d of [90, 260, 900, 3000])
      out.push([
        p.x + (rx / r) * d,
        p.top + CANOPY * 0.8 + landRise(d) + 2 * Math.sin(p.s * 0.02 + d),
        p.z + (rz / r) * d,
      ]);
    return out;
  });
  const n = cols.length;
  const rows = cols[0].length;
  for (let i = 0; i < n; i += 1) {
    const a = cols[i];
    const b = cols[(i + 1) % n];
    const p = QUARRY_SHORE[i];
    const q = QUARRY_SHORE[(i + 1) % n];
    const ledge = (p.ledge + q.ledge) / 2;
    const tone = 0.82 + 0.36 * hash(Math.floor(p.s / 5), 31);
    const rock = shade(mix(CLIFF, GRANITE, ledge), tone);
    for (let r = 0; r < rows - 1; r += 1) {
      let c: RGB = rock;
      let m: number = MAT.granite;
      if (r <= 1) c = UNDER;
      else if (r === 2) c = WET;
      else if (r === 4) c = shade(rock, 1.08);
      else if (r === 5) c = mix(shade(rock, 1.1), GRANITE_TOP, ledge);
      else if (r >= 6 && r <= 9) {
        m = MAT.ground;
        c = ledge > 0.4 ? SAND : WOOD_FLOOR;
      } else if (r >= 10) {
        m = MAT.canopy;
        c =
          r === 10
            ? [0.012, 0.018, 0.008]
            : r === 11
              ? [0.07, 0.12, 0.028]
              : [0.12, 0.2, 0.04];
      }
      l.tri(a[r], b[r], b[r + 1], c, c, c, m);
      l.tri(a[r], b[r + 1], a[r + 1], c, c, c, m);
    }
  }
  // The lake's bed, a little under the floor the dive sees.
  const y = -QUARRY_DEPTH_M - 0.4;
  const mid: P3 = [LAKE_MIDDLE[0], y, LAKE_MIDDLE[1]];
  for (let i = 0; i < n; i += 1) {
    const p = QUARRY_SHORE[i];
    const q = QUARRY_SHORE[(i + 1) % n];
    l.tri(mid, [p.x, y, p.z], [q.x, y, q.z], UNDER, UNDER, UNDER, MAT.granite);
  }
}

/** A loose granite block, or one of the ledge's own at the water's edge. */
function pushBlock(
  l: MeshLists,
  x: number,
  y: number,
  z: number,
  size: number,
  k: number
): void {
  const P = frame(x, y, z, hash(k, 41) * Math.PI);
  const w = size * (0.8 + 0.7 * hash(k, 42));
  const d = size * (0.5 + 0.6 * hash(k, 43));
  const h = size * (0.3 + 0.35 * hash(k, 44));
  const c = shade(GRANITE_TOP, 0.85 + 0.3 * hash(k, 45));
  // A split slab: each corner its own way out and its own height.
  const at = (i: number, top: boolean): P3 => {
    const j = (n: number) => hash(k * 3 + i, n + (top ? 10 : 0)) - 0.5;
    const s = top ? 0.86 : 1.06;
    return P(
      (i === 0 || i === 3 ? -w : w) * (s + 0.45 * j(46)),
      top ? h * (1 + 0.9 * j(47)) : -0.6,
      (i < 2 ? -d : d) * (s + 0.45 * j(48))
    );
  };
  const low = [0, 1, 2, 3].map((i) => at(i, false));
  const top = [0, 1, 2, 3].map((i) => at(i, true));
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    l.quad(low[j], low[i], top[i], top[j], c, MAT.granite);
  }
  l.quad(top[3], top[2], top[1], top[0], c, MAT.granite);
}

/** The big pale blocks along the ledge's edge. */
function pushLedgeBlocks(l: MeshLists): void {
  QUARRY_SHORE.forEach((p, i) => {
    if (p.ledge < 0.7 || hash(i, 51) > 0.62) return;
    const d = 0.1 + 1.5 * hash(i, 52);
    const low = hash(i, 53) > 0.72;
    pushBlock(
      l,
      p.x + p.nx * (low ? -0.5 : d),
      low ? 0.1 : p.top - 0.15,
      p.z + p.nz * (low ? -0.5 : d),
      low ? 0.9 : 0.6 + 0.8 * hash(i, 54),
      i
    );
  });
  LEDGE_ROCKS.forEach(([x, z, size], k) => {
    const { point, inland } = shoreNear(x, z);
    pushBlock(l, x, point.top + landRise(inland), z, size, k + 900);
  });
}

// --- Trees.

/** A leafy blob: `seg` round and `ring` up, lumpy. */
function pushBlob(
  l: MeshLists,
  mid: P3,
  r: number,
  h: number,
  seg: number,
  ring: number,
  c: RGB,
  k: number
): void {
  const at = (i: number, j: number): P3 => {
    const lat = -0.95 + (j / ring) * (Math.PI / 2 + 0.95);
    const lon = ((i % seg) / seg) * Math.PI * 2 + k;
    const lump =
      j === ring
        ? 0.85 + 0.3 * hash(k, 62)
        : 0.72 + 0.5 * hash((i % seg) + j * 17 + k * 91, 61);
    const cr = Math.cos(lat) * r * lump;
    return [
      mid[0] + Math.cos(lon) * cr,
      mid[1] + Math.sin(lat) * h * lump,
      mid[2] + Math.sin(lon) * cr,
    ];
  };
  const dark = shade(c, 0.45);
  for (let j = 0; j < ring; j += 1)
    for (let i = 0; i < seg; i += 1) {
      const a = at(i, j);
      const b = at(i + 1, j);
      const d = at(i, j + 1);
      l.round(a, b, d, mid, c, dark, MAT.leaves);
      if (j < ring - 1)
        l.round(b, at(i + 1, j + 1), d, mid, c, dark, MAT.leaves);
    }
}

function leafGreen(t: Tree): RGB {
  if (t.kind === "pine")
    return mix([0.07, 0.12, 0.04], [0.12, 0.18, 0.055], t.tone);
  // Fresh spring leaves: from deep to yellow green.
  return mix([0.1, 0.19, 0.03], [0.3, 0.4, 0.06], t.tone * t.tone);
}

function pushTree(l: MeshLists, t: Tree, k: number, near: boolean): void {
  const c = leafGreen(t);
  const trunk = (top: number, w: number) => {
    const P = frame(t.x, t.y, t.z, k);
    box(l, P, -w, w, -0.5, top, -w, w, TRUNK, MAT.plain, 0.3);
  };
  if (t.kind === "bush") {
    pushBlob(l, [t.x, t.y + t.h * 0.3, t.z], t.r, t.h * 0.7, 8, 3, c, k);
    return;
  }
  if (t.kind === "pine") {
    trunk(t.h * 0.8, 0.16);
    pushBlob(l, [t.x, t.y + t.h * 0.78, t.z], t.r, t.h * 0.2, 7, 3, c, k);
    if (near)
      pushBlob(
        l,
        [t.x + 0.5, t.y + t.h * 0.55, t.z],
        t.r * 1.15,
        t.h * 0.16,
        7,
        3,
        shade(c, 0.85),
        k + 3
      );
    return;
  }
  if (!near) {
    pushBlob(l, [t.x, t.y + t.h * 0.6, t.z], t.r, t.h * 0.42, 7, 3, c, k);
    return;
  }
  // One of the ledge's own: a trunk under a heap of leafy blobs.
  trunk(t.h * 0.55, 0.14 + t.h * 0.012);
  const N = 5;
  for (let i = 0; i < N; i += 1) {
    const a = (i / (N - 1)) * Math.PI * 2 + k;
    const top = i === N - 1;
    const out = top ? 0 : t.r * 0.55;
    pushBlob(
      l,
      [
        t.x + Math.cos(a) * out,
        t.y + t.h * (top ? 0.74 : 0.42 + 0.14 * hash(i, k)),
        t.z + Math.sin(a) * out,
      ],
      t.r * (top ? 0.72 : 0.68),
      t.h * (top ? 0.27 : 0.25),
      8,
      4,
      shade(c, top ? 1.1 : 0.85 + 0.25 * hash(k, i)),
      k * 5 + i
    );
  }
}

/** The shade something throws on the ledge, away from the sun. */
function pushShade(
  l: MeshLists,
  x: number,
  z: number,
  r: number,
  long: number
): void {
  const N = 10;
  // Away from the sun (her starboard quarter): to port and ahead.
  const dx = 0.5 * long;
  const dz = -0.87 * long;
  const at = (i: number): P3 => {
    const a = (i / N) * Math.PI * 2;
    const px =
      x + dx + Math.cos(a) * r * 1.1 + Math.abs(Math.cos(a)) * dx * 0.4;
    const pz = z + dz * 0.8 + Math.sin(a) * r * 1.15;
    return [px, ground(px, pz) + 0.14, pz];
  };
  const m: P3 = [x + dx, ground(x + dx, z + dz) + 0.14, z + dz];
  for (let i = 0; i < N; i += 1)
    l.tri(m, at(i + 1), at(i), SHADE, SHADE, SHADE, MAT.shade);
}

function ground(x: number, z: number): number {
  const { point, inland } = shoreNear(x, z);
  return point.top + landRise(Math.max(0, inland));
}

// --- The crane's carrier and the shed.

function pushCarrier(l: MeshLists): void {
  const P = frame(CRANE.x, ground(CRANE.x, CRANE.z), CRANE.z, CRANE.yaw);
  box(l, P, -6.6, 6.2, 1.0, 1.75, -1.35, 1.35, STEEL);
  box(l, P, -6.6, 4.1, 1.75, 2.05, -1.4, 1.4, YELLOW);
  // The driving cab at the front, low.
  box(l, P, 4.2, 6.5, 1.0, 2.9, -1.35, 1.35, YELLOW, MAT.plain, 0.06);
  box(l, P, 4.9, 6.55, 1.95, 2.7, -1.22, 1.22, GLASS);
  for (const a of [-5.4, -3.7, 1.2, 2.9, 5.2])
    for (const s of [-1, 1]) wheel(l, P, a, s * 0.95, s * 1.42, 0.66);
  // Outriggers, out on their pads, striped red and white.
  for (const a of [-6.1, 3.7])
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i += 1) {
        const s0 = s * (1.4 + i * 0.44);
        const s1 = s * (1.4 + (i + 1) * 0.44);
        box(
          l,
          P,
          a - 0.2,
          a + 0.2,
          0.85,
          1.25,
          Math.min(s0, s1),
          Math.max(s0, s1),
          i % 2 === 0 ? RED : WHITE
        );
      }
      const e = s * 3.45;
      box(l, P, a - 0.12, a + 0.12, 0.1, 1.2, e - 0.12, e + 0.12, STEEL);
      box(l, P, a - 0.45, a + 0.45, 0, 0.14, e - 0.45, e + 0.45, DARK);
    }
}

function pushShed(l: MeshLists): void {
  const P = frame(SHED.x, ground(SHED.x, SHED.z) - 0.2, SHED.z, SHED.yaw);
  const a = SHED.l / 2;
  const w = SHED.w / 2;
  box(l, P, -a, a, 0, SHED.eaves, -w, w * 0.2, SHED_WALL);
  for (const [x, s] of [
    [-a + 0.2, w - 0.2],
    [0, w - 0.2],
    [a - 0.2, w - 0.2],
  ])
    box(l, P, x - 0.1, x + 0.1, 0, SHED.eaves, s - 0.1, s + 0.1, TRUNK);
  // Its grey metal roof, over all of it.
  const o = 0.5;
  const e = SHED.eaves - 0.1;
  const r0 = P(-a - o, SHED.ridge, 0);
  const r1 = P(a + o, SHED.ridge, 0);
  l.quad(P(-a - o, e, -w - o), r0, r1, P(a + o, e, -w - o), ROOF);
  l.quad(P(a + o, e, w + o), r1, r0, P(-a - o, e, w + o), shade(ROOF, 1.12));
  for (const s of [-1, 1])
    l.tri(
      P(s * a, e, -w),
      P(s * a, SHED.ridge, 0),
      P(s * a, e, w),
      SHED_WALL,
      SHED_WALL,
      SHED_WALL,
      MAT.plain
    );
}

// --- The buoys.

/** Each digit as a pen draws it, in a box 1 wide and 2 tall. */
const C = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number
): [number, number][] =>
  Array.from({ length: 11 }, (_, i): [number, number] => {
    const a = ((from + ((to - from) * i) / 10) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
const DIGITS: Record<number, [number, number][][]> = {
  1: [
    [
      [0.2, 1.55],
      [0.55, 1.95],
      [0.55, 0.05],
    ],
  ],
  2: [[...C(0.5, 1.45, 0.45, 0.5, 170, -35), [0.05, 0.05], [0.98, 0.05]]],
  3: [C(0.45, 1.48, 0.42, 0.46, 150, -80), C(0.45, 0.54, 0.48, 0.5, 85, -150)],
  4: [
    [
      [0.7, 0.05],
      [0.7, 1.95],
      [0.0, 0.6],
      [1.0, 0.6],
    ],
  ],
  5: [
    [
      [0.9, 1.95],
      [0.2, 1.95],
      [0.12, 1.1],
      ...C(0.45, 0.62, 0.48, 0.57, 115, -145),
    ],
  ],
  6: [
    [[0.8, 1.95], ...C(0.5, 0.6, 0.46, 0.56, 150, 180)],
    C(0.5, 0.6, 0.46, 0.56, 0, 360),
  ],
  7: [
    [
      [0.02, 1.95],
      [0.98, 1.95],
      [0.4, 0.05],
    ],
  ],
  8: [C(0.5, 1.48, 0.4, 0.46, 0, 360), C(0.5, 0.53, 0.47, 0.5, 0, 360)],
  9: [
    C(0.5, 1.4, 0.46, 0.56, 0, 360),
    [...C(0.5, 1.4, 0.46, 0.56, 0, -30), [0.25, 0.05]],
  ],
};

/** A stroke in short steps, so a long line bends round the ball. */
const inSteps = (stroke: [number, number][]): [number, number][] =>
  stroke.flatMap(([x, y], i): [number, number][] => {
    const next = stroke[i + 1];
    if (!next) return [[x, y]];
    const n = Math.ceil(Math.hypot(next[0] - x, next[1] - y) / 0.25);
    return Array.from({ length: n }, (_, k): [number, number] => [
      x + ((next[0] - x) * k) / n,
      y + ((next[1] - y) * k) / n,
    ]);
  });

/** A numbered ball; `numberAt` is how high round it the number is (rad),
 *  `facing` the way its first number looks (rad, from x towards z). */
export function pushBuoy(
  l: MeshLists,
  b: Buoy,
  numberAt: number = 0.3,
  facing: number = Math.PI / 3
): void {
  const near = b.digit === 9;
  const S = near ? 18 : 9;
  const R = near ? 10 : 5;
  const mid: P3 = [b.x, b.r * 0.6, b.z];
  const at = (lon: number, lat: number, r: number): P3 => [
    mid[0] + Math.cos(lat) * Math.cos(lon) * r,
    mid[1] + Math.sin(lat) * r,
    mid[2] + Math.cos(lat) * Math.sin(lon) * r,
  ];
  const p = (i: number, j: number) =>
    at((i / S) * Math.PI * 2, -Math.PI / 2 + (j / R) * Math.PI, b.r);
  const grey = shade(WHITE, 0.6);
  for (let j = 0; j < R; j += 1)
    for (let i = 0; i < S; i += 1) {
      if (j < R - 1)
        l.round(p(i, j + 1), p(i + 1, j + 1), p(i, j), mid, WHITE, grey, 0);
      if (j > 0)
        l.round(p(i + 1, j + 1), p(i + 1, j), p(i, j), mid, WHITE, grey, 0);
      else l.round(p(i, j), p(i + 1, j + 1), p(i, j + 1), mid, WHITE, grey, 0);
    }
  // Its number, black, three times round: a camera may be anywhere, and
  // with more of them two show at once and number 9 reads 99.
  const size = 0.9;
  const half = 0.1;
  const turns = near ? 3 : 2;
  for (let turn = 0; turn < turns; turn += 1) {
    const face = facing + (turn * Math.PI * 2) / turns;
    const on = ([x, y]: readonly [number, number]): P3 =>
      at(face - (x - 0.5) * size, numberAt + (y - 1) * size * 0.6, b.r * 1.02);
    for (const stroke of (DIGITS[b.digit] ?? []).map(inSteps))
      for (let i = 0; i < stroke.length - 1; i += 1) {
        const [x0, y0] = stroke[i];
        const [x1, y1] = stroke[i + 1];
        const len = Math.hypot(x1 - x0, y1 - y0) || 1;
        const ux = ((x1 - x0) / len) * half;
        const uy = ((y1 - y0) / len) * half;
        l.quad(
          on([x0 - ux - uy, y0 - uy + ux]),
          on([x0 - ux + uy, y0 - uy - ux]),
          on([x1 + ux + uy, y1 + uy - ux]),
          on([x1 + ux - uy, y1 + uy + ux]),
          DARK
        );
      }
  }
}

/** Everything of the quarry that stands still. */
export function buildQuarryGeometry(tier: QualityTier): BufferGeometry {
  const l = new MeshLists();
  pushLand(l);
  pushLedgeBlocks(l);
  const trees = quarryTrees(TREE_COUNTS[tier]);
  const own = trees.length - TREE_COUNTS[tier];
  trees.forEach((t, k) => pushTree(l, t, k, k < own));
  for (const t of trees.slice(0, own))
    pushShade(l, t.x, t.z, t.r, t.h * (t.kind === "bush" ? 0.2 : 0.45));
  pushShade(l, CRANE.x, CRANE.z, 5.2, 1.6);
  pushShade(l, SHED.x, SHED.z, 5, 1.6);
  pushCarrier(l);
  pushShed(l);
  for (const b of BUOYS) pushBuoy(l, b);
  return l.geometry();
}

/** The crane's upper works about its turntable (the origin, y the ground),
 *  its jib reaching along +x. */
export function buildCraneGeometry(
  reach: number,
  tipRise: number
): BufferGeometry {
  const l = new MeshLists();
  const P = frame(0, 0, 0, 0);
  box(l, P, -1.3, 1.3, 2.05, 2.5, -1.2, 1.2, STEEL);
  box(l, P, -4.2, 1.7, 2.5, 3.5, -1.25, 1.1, YELLOW);
  box(l, P, -5.2, -3.6, 2.4, 4.0, -1.5, 1.5, STEEL);
  // The driver's cab beside the jib.
  box(l, P, 0.2, 2.1, 2.5, 4.3, 1.0, 1.95, YELLOW_LIGHT);
  box(l, P, 0.5, 2.16, 3.1, 4.15, 1.06, 2.0, GLASS);
  // The jib in three sections, each a little thinner, and the ram.
  const foot: P3 = [-2.4, 3.7, 0];
  const tip: P3 = [reach, tipRise, 0];
  const on = (u: number): P3 => [
    foot[0] + (tip[0] - foot[0]) * u,
    foot[1] + (tip[1] - foot[1]) * u,
    0,
  ];
  beam(l, on(0), on(0.36), 0.62, YELLOW);
  beam(l, on(0.34), on(0.68), 0.5, YELLOW_LIGHT);
  beam(l, on(0.66), on(1), 0.39, YELLOW);
  beam(l, on(0.995), on(1.015), 0.5, STEEL);
  beam(l, [1.0, 2.7, 0], on(0.24), 0.22, STEEL);
  return l.geometry();
}

/** The motorboat: bow along +x, its floor at `MOTORBOAT.floorZ`. */
export function buildMotorboatGeometry(): BufferGeometry {
  const l = new MeshLists();
  const L = MOTORBOAT.lengthM / 2;
  const B = MOTORBOAT.beamM / 2;
  const side = (k: number): [number, number][] => [
    [-L, -B * 0.86 * k],
    [-L * 0.3, -B * k],
    [L * 0.35, -B * 0.9 * k],
    [L * 0.75, -B * 0.5 * k],
    [L, 0],
    [L * 0.75, B * 0.5 * k],
    [L * 0.35, B * 0.9 * k],
    [-L * 0.3, B * k],
    [-L, B * 0.86 * k],
  ];
  const sheer = (a: number) => 0.62 + 0.2 * Math.max(0, a / L) ** 2;
  const low = side(0.72);
  const top = side(1);
  const inn = side(0.84);
  const n = top.length;
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const A = (s: [number, number][], k: number, y: number): P3 => [
      s[k][0] * (s === low ? 0.9 : s === inn ? 0.95 : 1),
      y,
      s[k][1],
    ];
    const ti = A(top, i, sheer(top[i][0]));
    const tj = A(top, j, sheer(top[j][0]));
    const wi = A(top, i, sheer(top[i][0]) - 0.16);
    const wj = A(top, j, sheer(top[j][0]) - 0.16);
    const ii = A(inn, i, sheer(top[i][0]));
    const ij = A(inn, j, sheer(top[j][0]));
    const fi = A(inn, i, MOTORBOAT.floorZ);
    const fj = A(inn, j, MOTORBOAT.floorZ);
    l.quad(A(low, i, -0.3), A(low, j, -0.3), wj, wi, WHITE);
    l.quad(wi, wj, tj, ti, [0.06, 0.12, 0.2]);
    l.quad(ti, tj, ij, ii, WHITE);
    l.quad(ii, ij, fj, fi, shade(WHITE, 0.75));
    l.tri(
      [0, MOTORBOAT.floorZ, 0],
      fi,
      fj,
      [0.3, 0.31, 0.32],
      [0.3, 0.31, 0.32],
      [0.3, 0.31, 0.32],
      MAT.plain
    );
  }
  const P = frame(0, 0, 0, 0);
  // Its outboard motor.
  box(l, P, -L - 0.5, -L + 0.02, 0.5, 1.15, -0.2, 0.2, DARK, MAT.plain, 0.15);
  box(l, P, -L - 0.32, -L - 0.12, -0.5, 0.5, -0.07, 0.07, DARK);
  // A bench across for the driver.
  box(l, P, -2.45, -2.0, 0.22, 0.6, -0.8, 0.8, shade(WHITE, 0.85));
  return l.geometry();
}
