import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshPhysicalMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  DUCK_EYE,
  DUCK_HEAD,
  duckBill,
  duckBody,
} from "@/lib/planet-smasher/duck";

type Field = (x: number, y: number, z: number) => number;
type Rgb = readonly [number, number, number];

const YELLOW: Rgb = [1, 0.64, 0.01];
const YELLOW_DEEP: Rgb = [0.85, 0.36, 0.002];
const ORANGE: Rgb = [0.95, 0.16, 0.012];
const ORANGE_DEEP: Rgb = [0.45, 0.05, 0.004];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** A box to look for the shape in, and the size of the cells. */
interface Bounds {
  min: Rgb;
  max: Rgb;
  cell: number;
}

/**
 * The skin of a field as one closed mesh (surface nets): a vertex in every
 * cell the surface crosses, pulled onto the surface, with quads between
 * neighbours. Normals come from the field, so it is smooth all over.
 */
function skin(
  field: Field,
  { min, max, cell }: Bounds,
  colors: readonly [Rgb, Rgb]
): BufferGeometry {
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1;
  const ny = Math.ceil((max[1] - min[1]) / cell) + 1;
  const nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const d = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        d[at(i, j, k)] = field(
          min[0] + i * cell,
          min[1] + j * cell,
          min[2] + k * cell
        );
      }
    }
  }
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const vertex = new Int32Array(d.length).fill(-1);
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          if (d[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) {
            inside++;
          }
        }
        if (inside === 0 || inside === 8) continue;
        let x = min[0] + (i + 0.5) * cell;
        let y = min[1] + (j + 0.5) * cell;
        let z = min[2] + (k + 0.5) * cell;
        let n: [number, number, number] = [0, 1, 0];
        // From the middle of the cell straight down onto the surface.
        for (let step = 0; step < 4; step++) {
          const e = 0.004;
          const gx = field(x + e, y, z) - field(x - e, y, z);
          const gy = field(x, y + e, z) - field(x, y - e, z);
          const gz = field(x, y, z + e) - field(x, y, z - e);
          const len = Math.hypot(gx, gy, gz) || 1;
          n = [gx / len, gy / len, gz / len];
          const off = (field(x, y, z) / Math.max(len / (2 * e), 0.4)) * 0.9;
          x -= n[0] * off;
          y -= n[1] * off;
          z -= n[2] * off;
        }
        // Folds (under the wing, the neck) are a deeper, warmer colour.
        const h = 0.11;
        const open = clamp01(
          field(x + n[0] * h, y + n[1] * h, z + n[2] * h) / h
        );
        vertex[at(i, j, k)] = pos.length / 3;
        pos.push(x, y, z);
        nor.push(...n);
        for (let c = 0; c < 3; c++) {
          col.push(colors[1][c] + (colors[0][c] - colors[1][c]) * open ** 1.5);
        }
      }
    }
  }
  const index: number[] = [];
  const quad = (a: number, b: number, c: number, e: number, flip: boolean) => {
    if (flip) index.push(a, c, b, a, e, c);
    else index.push(a, b, c, a, c, e);
  };
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const isIn = d[at(i, j, k)] < 0;
        const v = (a: number, b: number, c: number) =>
          vertex[at(i - a, j - b, k - c)];
        if (isIn !== d[at(i + 1, j, k)] < 0) {
          quad(v(0, 1, 1), v(0, 0, 1), v(0, 0, 0), v(0, 1, 0), !isIn);
        }
        if (isIn !== d[at(i, j + 1, k)] < 0) {
          quad(v(1, 0, 1), v(1, 0, 0), v(0, 0, 0), v(0, 0, 1), !isIn);
        }
        if (isIn !== d[at(i, j, k + 1)] < 0) {
          quad(v(1, 1, 0), v(0, 1, 0), v(0, 0, 0), v(1, 0, 0), !isIn);
        }
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

/** A small flattened dome lying on the head, facing `out`. */
function dome(at: Vector3, out: Vector3, r: number, color: Rgb) {
  const g = new SphereGeometry(r, 20, 14)
    .scale(1, 1, 0.35)
    .applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), out)
    )
    .translate(at.x, at.y, at.z);
  // Only what the skins have, so they merge into one mesh.
  g.deleteAttribute("uv");
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i++) col[i] = color[i % 3];
  g.setAttribute("color", new BufferAttribute(col, 3));
  return g;
}

/** Painted eyes: glossy black with a white glint, one on each side. */
function eyes(): BufferGeometry[] {
  const out: BufferGeometry[] = [];
  const dx = DUCK_EYE.x - DUCK_HEAD.x;
  const dy = DUCK_EYE.y - DUCK_HEAD.y;
  const dz = Math.sqrt(DUCK_HEAD.r ** 2 - dx * dx - dy * dy);
  for (const side of [-1, 1]) {
    const n = new Vector3(dx, dy, dz * side).normalize();
    const on = (r: number) =>
      new Vector3(DUCK_HEAD.x, DUCK_HEAD.y, 0).addScaledVector(n, r);
    out.push(dome(on(DUCK_HEAD.r), n, 0.088, [0.004, 0.004, 0.006]));
    const glint = on(DUCK_HEAD.r + 0.027);
    glint.x += 0.024;
    glint.y += 0.03;
    out.push(dome(glint, n, 0.021, [1, 1, 1]));
  }
  return out;
}

let geometry: BufferGeometry | null = null;

/** The whole duck in one geometry (built once, kept for the page's life). */
export function duckGeometry(): BufferGeometry {
  if (geometry) return geometry;
  const body = skin(
    duckBody,
    { min: [-1.1, -0.84, -0.76], max: [0.86, 0.93, 0.76], cell: 0.045 },
    [YELLOW, YELLOW_DEEP]
  );
  const bill = skin(
    duckBill,
    { min: [0.36, 0.14, -0.32], max: [1.14, 0.66, 0.32], cell: 0.03 },
    [ORANGE, ORANGE_DEEP]
  );
  geometry = mergeGeometries([body, bill, ...eyes()]) ?? body;
  return geometry;
}

/** A shiny vinyl duck, one mesh. Dispose of its material yourself. */
export function buildDuck(): Mesh<BufferGeometry, MeshPhysicalMaterial> {
  const material = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  // Light glows through thin vinyl a little, each part in its own colour (so
  // the eyes stay black), which keeps the shaded side yellow.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * 0.22;`
    );
  };
  const mesh = new Mesh(duckGeometry(), material);
  mesh.frustumCulled = false;
  return mesh;
}
