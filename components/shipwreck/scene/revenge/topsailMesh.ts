import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { floorAt } from "@/lib/shipwreck/sim/seabed";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";

/**
 * Topsail Inlet (now Beaufort Inlet), built in code: a low island of dunes
 * either side of the way in, dark woods behind them, the mainland a line on
 * the horizon (README, "Blackbeard's evening"). The banks really are low
 * sand islands with dunes and woods behind; their exact shape in 1718 is
 * ours. Lengths grow with the ship in the story (`k`), heights do not.
 * Scene axes: x along her way in, y up, z to starboard.
 */

/** The port island's corner, as the sim's `sandbarFloor` has it (m). */
export const PORT_X = 130;
export const PORT_Y = 170;
/** The starboard island's (the scene's only: 300 m off her way). */
export const STAR_X = 170;
export const STAR_Y = -300;

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  const lerp = (p: number, q: number, t: number) => p + (q - p) * t;
  return lerp(
    lerp(hash(i, j), hash(i + 1, j), a),
    lerp(hash(i, j + 1), hash(i + 1, j + 1), a),
    b
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};

/** How far inland of an island's corner (m, minus: out at sea), rounded. */
function inland(a: number, b: number): number {
  const r = 60;
  const u = Math.max(r - a, 0);
  const v = Math.max(r - b, 0);
  return u > 0 && v > 0 ? r - Math.hypot(u, v) : Math.min(a, b);
}

/** The land's height `d` metres inland (m). */
function duneHeight(x: number, y: number, d: number): number {
  if (d < 0) return Math.max(-3, d * 0.09);
  const beach = 1.7 * smooth(d / 34);
  const ridge = smooth((d - 30) / 26) * (1 - 0.55 * smooth((d - 95) / 90));
  const lumps = 0.45 + 1.1 * noise(x * 0.021 + 7, y * 0.021 + 3);
  return beach + ridge * lumps * 5.2 + 0.5 * noise(x * 0.09, y * 0.09) * ridge;
}

const WET = new Color(0xa98c62);
const SAND = new Color(0xe2cd9f);
const GRASS = new Color(0x9a9a58);
const SCRUB = new Color(0x4f6136);

/** One island's ground: a grid, finest at its shore. */
function island(
  cornerX: number,
  cornerY: number,
  k: number,
  isLow: boolean,
  seed: number
): BufferGeometry {
  const side = Math.sign(cornerY);
  const nx = isLow ? 46 : 84;
  const ny = isLow ? 34 : 60;
  const deep = 1500;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new Color();
  for (let i = 0; i <= nx; i += 1)
    for (let j = 0; j <= ny; j += 1) {
      const a = -22 + (deep + 22) * (i / nx) ** 1.9;
      const b = -22 + (deep + 22) * (j / ny) ** 2.1;
      const wob =
        14 * (noise(a * 0.012 + seed, 3) + noise(b * 0.012, seed) - 1);
      const d = inland(a, b) + wob;
      const h = duneHeight(a + seed * 91, b, d);
      const g = noise(a * 0.05 + seed, b * 0.05);
      c.copy(WET)
        .lerp(SAND, smooth((d - 2) / 9))
        .lerp(GRASS, 0.75 * smooth((d - 38) / 24) * smooth(g * 2.4 - 0.5))
        .lerp(SCRUB, smooth((d - 100) / 70));
      pos.push((cornerX + a) * k, h, -side * (Math.abs(cornerY) + b) * k);
      col.push(c.r, c.g, c.b);
    }
  for (let i = 0; i < nx; i += 1)
    for (let j = 0; j < ny; j += 1) {
      const p = i * (ny + 1) + j;
      const q = p + ny + 1;
      if (side > 0) idx.push(p, q, p + 1, p + 1, q, q + 1);
      else idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** The mainland: a low dark line of trees, 4 km and more off. */
function mainland(k: number): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new Color(0x4a5a42);
  const n = 90;
  for (let i = 0; i <= n; i += 1) {
    const u = i / n;
    const z = (-9000 + 18000 * u) * k;
    const x = (4300 + 700 * Math.sin(u * 5)) * k;
    pos.push(x, -2, z, x, 13 + 9 * noise(i * 0.7, 2) + 4 * hash(i), z);
    for (let j = 0; j < 2; j += 1) col.push(c.r, c.g, c.b);
    if (i < n)
      idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function topsailLand(k: number, isLow: boolean): BufferGeometry[] {
  return [
    island(PORT_X, PORT_Y, k, isLow, 1),
    island(STAR_X, STAR_Y, k, isLow, 5),
    mainland(k),
  ];
}

/** Wind-bent live oaks and cedars behind the dunes: one tree, and where
 *  each stands. */
export function topsailTrees(
  k: number,
  isLow: boolean
): { geometry: BufferGeometry; places: Matrix4[] } {
  const p = new Painter();
  p.add(new CylinderGeometry(0.3, 0.45, 3.4, 5), 0x5a4a38, [0, 1.4, 0]);
  const blob = (r: number, at: [number, number, number], c: number) => {
    const g = new IcosahedronGeometry(r, 1);
    const q = g.getAttribute("position");
    for (let i = 0; i < q.count; i += 1) {
      const s =
        0.82 + 0.36 * noise(q.getX(i) * 1.7 + r, q.getZ(i) * 1.7 + q.getY(i));
      q.setXYZ(i, q.getX(i) * s, q.getY(i) * s * 0.72, q.getZ(i) * s);
    }
    g.computeVertexNormals();
    p.add(g, c, at);
  };
  blob(3.4, [0, 4.3, 0], 0x4d6a34);
  blob(2.5, [2.5, 3.5, 1.2], 0x5b7a3c);
  blob(2.3, [-2.3, 3.4, -1], 0x405a2c);
  const places: Matrix4[] = [];
  const n = isLow ? 110 : 260;
  for (let i = 0; i < n; i += 1) {
    const isPort = i % 5 < 3;
    const [cx, cy] = isPort ? [PORT_X, PORT_Y] : [STAR_X, STAR_Y];
    // In clumps, behind the dunes, along the two shores a player sees.
    const g = Math.floor(i / 7);
    const along = 130 + 950 * hash(g, 3) ** 1.3 + 34 * (hash(i, 5) - 0.5);
    const deep = 130 + 90 * hash(g, 4) + 40 * hash(i, 6);
    const [a, b] = hash(g, 7) < 0.62 ? [deep, along] : [along, deep];
    const x = cx + a;
    const y = cy + Math.sign(cy) * b;
    const s = 0.8 + 0.9 * hash(i, 8);
    places.push(
      new Matrix4().compose(
        new Vector3(
          x * k,
          duneHeight(a + (isPort ? 91 : 455), b, inland(a, b)) - 0.5,
          -y * k
        ),
        new Quaternion().setFromAxisAngle(
          new Vector3(0, 1, 0),
          hash(i, 9) * Math.PI * 2
        ),
        new Vector3(s * (1 + 0.5 * hash(i, 11)), s, s)
      )
    );
  }
  return { geometry: p.geometry(), places };
}

/** The bar itself: the sim's own floor over and round it. */
export function barMound(
  spec: ShipSpec,
  bar: { x: number; y: number; radiusM: number }
): BufferGeometry {
  const rings = 16;
  const round = 48;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new Color();
  for (let i = 0; i <= rings; i += 1)
    for (let j = 0; j < round; j += 1) {
      const r = (i / rings) * bar.radiusM * 1.12;
      const a = (j / round) * Math.PI * 2;
      const x = bar.x + r * Math.cos(a);
      const y = bar.y + r * Math.sin(a);
      // Sand ripples, and tucked under the flat floor at its rim.
      const ripple = 0.05 * Math.sin(x * 2.1 + 0.8 * Math.sin(y * 0.7));
      const z = floorAt(spec, x, y) + (i === rings ? -0.4 : ripple + 0.03);
      pos.push(x, z, -y);
      c.set(0xcdb98c).multiplyScalar(0.86 + 0.2 * noise(x * 0.6, y * 0.6));
      col.push(c.r, c.g, c.b);
      if (i < rings) {
        const p = i * round + j;
        const q = i * round + ((j + 1) % round);
        idx.push(p, p + round, q, q, p + round, q + round);
      }
    }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** The Adventure, Blackbeard's own sloop, safe inside the inlet (her
 *  shape is ours: a Bermuda-style sloop of the time, about 18 m). */
export function adventure(): BufferGeometry {
  const p = new Painter();
  const deck = new Shape();
  deck.moveTo(-9, -2);
  deck.quadraticCurveTo(2, -3.1, 7, -1.6);
  deck.quadraticCurveTo(9, -0.8, 9.6, 0);
  deck.quadraticCurveTo(9, 0.8, 7, 1.6);
  deck.quadraticCurveTo(2, 3.1, -9, 2);
  deck.closePath();
  // Three slices of planking, each a little wider than the one under it.
  const slice = (y0: number, y1: number, s: number, color: number) => {
    const pts = deck.getPoints(8);
    const pos: number[] = [];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const u = s * 0.94;
      pos.push(
        a.x * u,
        y0,
        -a.y * u,
        b.x * u,
        y0,
        -b.y * u,
        b.x * s,
        y1,
        -b.y * s
      );
      pos.push(
        a.x * u,
        y0,
        -a.y * u,
        b.x * s,
        y1,
        -b.y * s,
        a.x * s,
        y1,
        -a.y * s
      );
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    p.add(g, color);
  };
  slice(-0.6, 0.7, 0.93, 0x3a2a1e);
  slice(0.7, 1.5, 0.98, 0x7a5230);
  slice(1.5, 2, 1, 0xb58a4c);
  p.add(
    new ShapeGeometry(deck, 6),
    0xa9865a,
    [0, 1.6, 0],
    [1, 1, 1],
    [-Math.PI / 2, 0, 0]
  );
  p.add(new BoxGeometry(2.6, 0.9, 2.2), 0x6b4a2e, [-5, 2, 0]);
  p.add(
    new CylinderGeometry(0.13, 0.2, 19, 7),
    0x8a6238,
    [1.6, 10.5, 0],
    [1, 1, 1],
    [0, 0, 0.04]
  );
  p.add(
    new CylinderGeometry(0.09, 0.12, 9, 6),
    0x8a6238,
    [12.6, 2.9, 0],
    [1, 1, 1],
    [0, 0, -1.4]
  );
  p.add(
    new CylinderGeometry(0.1, 0.1, 12.5, 6),
    0x8a6238,
    [-4.8, 3.6, 0.4],
    [1, 1, 1],
    [0, 0, 1.5]
  );
  // A gaff mainsail and a jib, bellied a little to leeward.
  const sail = (c: readonly (readonly [number, number])[], belly: number) => {
    const pos: number[] = [];
    const N = 5;
    const at = (u: number, v: number) => {
      const lo = [
        c[0][0] + (c[1][0] - c[0][0]) * u,
        c[0][1] + (c[1][1] - c[0][1]) * u,
      ];
      const hi = [
        c[3][0] + (c[2][0] - c[3][0]) * u,
        c[3][1] + (c[2][1] - c[3][1]) * u,
      ];
      return [
        lo[0] + (hi[0] - lo[0]) * v,
        lo[1] + (hi[1] - lo[1]) * v,
        belly * Math.sin(Math.PI * u) * (0.35 + 0.65 * Math.sin(Math.PI * v)),
      ];
    };
    for (let i = 0; i < N; i += 1)
      for (let j = 0; j < N; j += 1) {
        const q = [
          at(i / N, j / N),
          at((i + 1) / N, j / N),
          at((i + 1) / N, (j + 1) / N),
          at(i / N, (j + 1) / N),
        ];
        for (const t of [0, 1, 2, 0, 2, 3]) pos.push(...q[t]);
        for (const t of [0, 2, 1, 0, 3, 2])
          pos.push(q[t][0], q[t][1], q[t][2] - 0.02);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    p.add(g, 0xe6d8b8);
  };
  sail(
    [
      [1.2, 3.8],
      [-10.4, 4.3],
      [-7.4, 17.4],
      [0.9, 13.6],
    ],
    1.1
  );
  sail(
    [
      [2.4, 3.6],
      [15.8, 3.6],
      [2, 18],
      [1.8, 17.6],
    ],
    0.8
  );
  return p.geometry();
}
