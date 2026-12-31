import {
  BufferAttribute,
  BufferGeometry,
  Color,
  MeshStandardMaterial,
} from "three";
import { noise } from "@/lib/tides-out/math";
import type { Board, KitchenWorld } from "@/lib/tides-out/lands/kitchen/table";
import { withPlace } from "../gear";

/** The table: a checked cloth with folds in it, or a wooden board. */

const CELL = 3;
/** How far the cloth hangs over, and how thick a board is. */
const HANG = { cloth: 30, board: 7, wood: 7 } as const;

/** Every board's top as it lies, and its sides going down. */
export function tableTop(w: KitchenWorld, look: Board["look"][]) {
  const p: number[] = [];
  const n: number[] = [];
  const ix: number[] = [];
  for (const b of w.boards) {
    if (!look.includes(b.look)) continue;
    const nx = Math.ceil((b.x1 - b.x0) / CELL);
    const nz = Math.ceil((b.z1 - b.z0) / CELL);
    const o = p.length / 3;
    const at = (i: number, j: number): [number, number] => [
      b.x0 + ((b.x1 - b.x0) * i) / nx,
      b.z0 + ((b.z1 - b.z0) * j) / nz,
    ];
    for (let j = 0; j <= nz; j += 1)
      for (let i = 0; i <= nx; i += 1) {
        const [x, z] = at(i, j);
        p.push(x, w.cloth(x, z), z);
        const dx = (w.cloth(x - 1, z) - w.cloth(x + 1, z)) / 2;
        const dz = (w.cloth(x, z - 1) - w.cloth(x, z + 1)) / 2;
        const l = Math.hypot(dx, 1, dz);
        n.push(dx / l, 1 / l, dz / l);
      }
    const row = nx + 1;
    for (let j = 0; j < nz; j += 1)
      for (let i = 0; i < nx; i += 1) {
        const k = o + j * row + i;
        ix.push(k, k + row, k + 1, k + 1, k + row, k + row + 1);
      }
    // Round the edge it hangs down, in soft pleats.
    const edge: [number, number, number, number][] = [];
    for (let i = 0; i < nx; i += 1) edge.push([...at(i, 0), 0, -1]);
    for (let j = 0; j < nz; j += 1) edge.push([...at(nx, j), 1, 0]);
    for (let i = nx; i > 0; i -= 1) edge.push([...at(i, nz), 0, 1]);
    for (let j = nz; j > 0; j -= 1) edge.push([...at(0, j), -1, 0]);
    const deep = HANG[b.look];
    const isCloth = b.look === "cloth";
    const q = p.length / 3;
    const ROWS = isCloth ? 4 : 1;
    edge.forEach(([x, z, ox, oz], i) => {
      const y = w.cloth(x, z);
      for (let k = 0; k <= ROWS; k += 1) {
        const u = k / ROWS;
        const wave = isCloth ? Math.sin(i * 0.55) * 1.7 * u : 0;
        const out = isCloth ? 0.6 * u + wave : 0;
        const hem = isCloth ? 3 * noise(i * 0.2, 4) * u : 0;
        p.push(x + ox * out, y - u * deep - hem, z + oz * out);
        const turn = isCloth ? Math.cos(i * 0.55) * 0.6 * u : 0;
        n.push(ox - oz * turn, 0.15, oz + ox * turn);
      }
    });
    const m = edge.length;
    for (let i = 0; i < m; i += 1)
      for (let k = 0; k < ROWS; k += 1) {
        const a = q + i * (ROWS + 1) + k;
        const c = q + ((i + 1) % m) * (ROWS + 1) + k;
        ix.push(a, c, a + 1, c, c + 1, a + 1);
      }
  }
  if (ix.length === 0) return null;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3));
  g.setIndex(ix);
  return g;
}

export const clothMaterial = (a = 0xd6262b, b = 0xfff6e6) =>
  withPlace(
    new MeshStandardMaterial({ roughness: 0.92 }),
    { uA: { value: new Color(a) }, uB: { value: new Color(b) } },
    "uniform vec3 uA;\nuniform vec3 uB;",
    `// Gingham: where two stripes cross it is darkest.
  vec3 q = vAt / 14.0;
  vec2 w = abs(vUpw.y) > 0.4 ? q.xz : vec2(abs(vUpw.x) > abs(vUpw.z) ? q.z : q.x, q.y);
  vec2 f = fwidth(w) + 0.0001;
  vec2 s = abs(fract(w) - 0.5);
  vec2 on = smoothstep(vec2(0.25) - f, vec2(0.25) + f, s);
  // The threads, close to.
  vec2 th = 0.5 + 0.5 * sin(w * 14.0 * 6.2832 * 1.4);
  float near = clamp(1.0 - max(f.x, f.y) * 22.0, 0.0, 1.0);
  float k = (on.x + on.y) * 0.5;
  diffuseColor.rgb = mix(uB, uA, k * 0.92) * (1.0 - 0.1 * near * th.x * th.y);`
  );

/** Planks, with a grain and a gap between them. */
export const woodMaterial = (a = 0xb9783f, b = 0xe0a866) =>
  withPlace(
    new MeshStandardMaterial({ roughness: 0.62 }),
    { uA: { value: new Color(a) }, uB: { value: new Color(b) } },
    `uniform vec3 uA;
uniform vec3 uB;
float hash1(float n) { return fract(sin(n * 91.7) * 4375.5); }`,
    `float z = abs(vUpw.y) > 0.4 ? vAt.z : vAt.y + vAt.z;
  float plank = floor(z / 17.0);
  float e = abs(fract(z / 17.0) - 0.5) * 17.0;
  float x = vAt.x * 0.035 + hash1(plank) * 40.0;
  float bend = sin(x * 1.7 + plank) * 1.4 + sin(x * 0.6) * 2.2;
  float ring = 0.5 + 0.5 * sin((z + bend) * 1.9 + sin(x * 5.0) * 0.5);
  float fine = 0.5 + 0.5 * sin((z + bend * 0.6) * 9.0);
  vec3 c = mix(uA, uB, 0.35 + 0.4 * ring + 0.12 * fine + 0.25 * (hash1(plank + 3.0) - 0.5));
  diffuseColor.rgb = c * mix(0.35, 1.0, smoothstep(8.5, 7.9, e));`
  );

/**
 * Something spilt or spread on the cloth: a disc that follows it a little
 * over, its edge wavy and tucked under.
 */
export function spill(
  y: (x: number, z: number) => number,
  at: { x: number; z: number; r: number },
  paint: (x: number, z: number, y: number, u: number) => Color,
  { thick = 0.5, wobble = 0.12, rings = 18, sides = 72, flat = -1e9 } = {}
): BufferGeometry {
  const p: number[] = [];
  const c: number[] = [];
  const ix: number[] = [];
  for (let j = 0; j <= rings; j += 1)
    for (let i = 0; i < sides; i += 1) {
      const a = (i / sides) * Math.PI * 2;
      const u = j / rings;
      const edge =
        1 +
        wobble *
          (Math.sin(a * 5 + at.x) * 0.5 +
            Math.sin(a * 9 + at.z) * 0.3 +
            Math.sin(a * 3) * 0.4);
      const r = at.r * u * (1 + (edge - 1) * u);
      const x = at.x + Math.cos(a) * r;
      const z = at.z + Math.sin(a) * r;
      const lip = Math.sqrt(Math.max(0, 1 - u ** 6));
      const h = Math.max(flat, y(x, z)) + thick * lip - (j === rings ? 0.6 : 0);
      p.push(x, h, z);
      const k = paint(x, z, h, u);
      c.push(k.r, k.g, k.b);
    }
  for (let j = 0; j < rings; j += 1)
    for (let i = 0; i < sides; i += 1) {
      const a = j * sides + i;
      const b = j * sides + ((i + 1) % sides);
      ix.push(a, b, a + sides, b, b + sides, a + sides);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
