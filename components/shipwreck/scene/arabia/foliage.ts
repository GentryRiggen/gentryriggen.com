import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  MeshLambertMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
import { hash } from "./noise";

/**
 * Woods painted on the device: a few whole trees and a long strip of
 * forest edge, thousands of dabs of leaf each, for flat cards that turn
 * their light like a round tree (`treeCards`). Far better looking than
 * balls of triangles, and far cheaper. Shared by the Arabia's river and
 * the farm she was found under.
 */

export const TREE_KINDS = 4;
const CELL_W = 256;
const CELL_H = 320;
const STRIP_W = 2048;
const STRIP_H = 256;

type Shade = readonly [number, number, number];
/** Late summer leaves: deep shade, leaf, sunlit. */
const LEAVES: readonly (readonly [Shade, Shade, Shade])[] = [
  [
    [38, 46, 18],
    [92, 106, 42],
    [168, 172, 82],
  ],
  [
    [32, 44, 20],
    [78, 98, 42],
    [146, 160, 76],
  ],
  [
    [46, 46, 16],
    [116, 112, 42],
    [198, 180, 84],
  ],
  [
    [34, 48, 24],
    [84, 108, 52],
    [152, 170, 92],
  ],
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function shade(p: readonly [Shade, Shade, Shade], v: number): string {
  const u = Math.min(1, Math.max(0, v)) * 2;
  const [a, b] = u < 1 ? [p[0], p[1]] : [p[1], p[2]];
  const t = u < 1 ? u : u - 1;
  return `rgb(${mix(a[0], b[0], t) | 0},${mix(a[1], b[1], t) | 0},${mix(a[2], b[2], t) | 0})`;
}

/** One tree, its foot at (cx, foot), `h` px tall, `w` px across. */
function paintTree(
  c: CanvasRenderingContext2D,
  cx: number,
  foot: number,
  w: number,
  h: number,
  seed: number,
  kind: number
) {
  let n = seed * 1000;
  const r = () => hash((n += 1), seed + 0.5);
  const leaves = LEAVES[kind % LEAVES.length];
  // The trunk and its limbs.
  c.strokeStyle = "rgb(84,72,56)";
  c.lineCap = "round";
  c.lineWidth = w * 0.05;
  const lean = (r() - 0.5) * w * 0.1;
  c.beginPath();
  c.moveTo(cx, foot);
  c.quadraticCurveTo(
    cx + lean,
    foot - h * 0.3,
    cx + lean * 0.6,
    foot - h * 0.6
  );
  c.stroke();
  for (let i = 0; i < 7; i += 1) {
    const y = foot - h * (0.26 + 0.3 * r());
    const side = i % 2 ? 1 : -1;
    c.lineWidth = w * (0.014 + 0.014 * r());
    c.beginPath();
    c.moveTo(cx + lean * 0.6, y);
    c.quadraticCurveTo(
      cx + side * w * 0.14,
      y - h * 0.06,
      cx + side * w * (0.2 + 0.16 * r()),
      y - h * (0.12 + 0.14 * r())
    );
    c.stroke();
  }
  // Its crown: clumps, the ones behind first and darkest.
  const clumps = Array.from({ length: 34 }, (_, i) => {
    const u = i / 34;
    const a = r() * Math.PI * 2;
    const q = Math.sqrt(r());
    const y = foot - h * (0.62 + 0.27 * q * Math.sin(a));
    const wide = 1 - 0.55 * Math.max(0, (foot - y) / h - 0.66) * 2.6;
    return {
      x: cx + w * 0.36 * q * Math.cos(a) * wide,
      y,
      size: w * (0.1 + 0.075 * r()) * (y > foot - h * 0.5 ? 0.8 : 1),
      depth: u,
    };
  });
  for (const k of clumps) {
    const high = (foot - k.y) / h;
    for (let i = 0; i < 95; i += 1) {
      const a = r() * Math.PI * 2;
      const q = Math.sqrt(r());
      const dx = Math.cos(a) * q;
      const dy = Math.sin(a) * q * 0.82;
      // Lit from above and to the left; dark in its own shade.
      const lit =
        0.2 +
        0.32 * k.depth +
        0.3 * (-dy * 0.75 - dx * 0.35) +
        0.32 * (high - 0.55) +
        0.24 * (r() - 0.5);
      c.fillStyle = shade(leaves, lit);
      const s = w * (0.009 + 0.012 * r());
      c.beginPath();
      c.ellipse(
        k.x + dx * k.size,
        k.y + dy * k.size,
        s * 1.35,
        s * 0.8,
        r() * 3,
        0,
        Math.PI * 2
      );
      c.fill();
    }
  }
}

function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return { el, c: el.getContext("2d") };
}

function texture(el: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Four trees side by side. */
export function treeAtlas(): CanvasTexture {
  const { el, c } = canvas(CELL_W * TREE_KINDS, CELL_H);
  if (c)
    for (let k = 0; k < TREE_KINDS; k += 1)
      paintTree(
        c,
        CELL_W * (k + 0.5),
        CELL_H - 2,
        CELL_W * 0.98,
        CELL_H * 0.97,
        k + 3,
        k
      );
  return texture(el);
}

/** The edge of a wood, end to end with itself. */
export function woodStrip(): CanvasTexture {
  const { el, c } = canvas(STRIP_W, STRIP_H);
  if (c) {
    // The dark between the trunks.
    const g = c.createLinearGradient(0, STRIP_H * 0.35, 0, STRIP_H);
    g.addColorStop(0, "rgb(44,52,24)");
    g.addColorStop(1, "rgb(30,30,16)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, STRIP_H);
    for (let x = 0; x <= STRIP_W; x += 16)
      c.lineTo(
        x,
        STRIP_H *
          (0.45 +
            0.05 * Math.sin((x / STRIP_W) * Math.PI * 14) +
            0.03 * hash((x / 16) % 128, 5))
      );
    c.lineTo(STRIP_W, STRIP_H);
    c.fill();
    const n = 30;
    for (let layer = 0; layer < 2; layer += 1)
      for (let i = 0; i < n; i += 1) {
        const x = ((i + 0.5 * layer + 0.5 * hash(i, 7 + layer)) / n) * STRIP_W;
        const h = STRIP_H * (0.74 + 0.24 * hash(i, 9 + layer));
        const w = STRIP_W * (0.055 + 0.022 * hash(i, 11 + layer));
        const kind = Math.floor(hash(i, 13 + layer) * 4);
        for (const off of [-STRIP_W, 0, STRIP_W])
          if (x + off > -w && x + off < STRIP_W + w)
            paintTree(c, x + off, STRIP_H, w, h, i + layer * 50 + 20, kind);
      }
    // Bushes along the foot of it.
    for (let i = 0; i < 1500; i += 1) {
      const y = STRIP_H * (0.86 + 0.14 * hash(i, 31));
      c.fillStyle = shade(
        LEAVES[i % 4],
        0.15 + 0.45 * hash(i, 32) + (STRIP_H - y) * 0.006
      );
      c.beginPath();
      c.ellipse(hash(i, 33) * STRIP_W, y, 4, 2.6, hash(i, 34) * 3, 0, 7);
      c.fill();
    }
  }
  const t = texture(el);
  t.wrapS = RepeatWrapping;
  return t;
}

/** Leaves on a card: cut out, lit as if the card were round. */
export function foliage(map: CanvasTexture): MeshLambertMaterial {
  return new MeshLambertMaterial({ map, alphaTest: 0.42 });
}

/** One tree as crossed cards, 1 unit tall; `kind` picks its picture. */
export function treeCards(kind: number, planes = 3): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const w = (CELL_W / CELL_H) * 0.5;
  const u0 = kind / TREE_KINDS;
  const u1 = (kind + 1) / TREE_KINDS;
  for (let p = 0; p < planes; p += 1) {
    const a = (p / planes) * Math.PI;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    // Each card twice, wound both ways, with the same round tree's light.
    for (const flip of [false, true]) {
      const at = pos.length / 3;
      for (const [s, y] of [
        [-1, 0],
        [0, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
      ]) {
        pos.push(dx * w * s, y, dz * w * s);
        const nx = dx * s * 0.8;
        const nz = dz * s * 0.8;
        const ny = 0.35 + 0.5 * y;
        const l = Math.hypot(nx, ny, nz) || 1;
        nor.push(nx / l, ny / l, nz / l);
        uv.push(s < 0 ? u0 : s > 0 ? u1 : (u0 + u1) / 2, y);
      }
      for (const [i, j, k, l] of [
        [0, 1, 4, 3],
        [1, 2, 5, 4],
      ])
        if (flip) idx.push(at + i, at + k, at + j, at + i, at + l, at + k);
        else idx.push(at + i, at + j, at + k, at + i, at + k, at + l);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

/**
 * A standing strip of wood along a line of points (scene x, z and its
 * foot's height), `height` m tall, lit from `toward` (scene x, z).
 */
export function woodWall(
  line: readonly (readonly [number, number, number])[],
  height: number,
  toward: readonly [number, number],
  shift = 0
): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let along = 0;
  const repeat = height * (STRIP_W / STRIP_H);
  const n = Math.hypot(toward[0], toward[1], 0.75);
  line.forEach(([x, z, y], i) => {
    if (i > 0) along += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    for (const up of [0, 1]) {
      pos.push(x, y + up * height, z);
      nor.push(toward[0] / n, 0.75 / n, toward[1] / n);
      uv.push(along / repeat + shift, up);
    }
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}
