import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshLambertMaterial,
} from "three";
import { CRAFT_SIZE, type CraftKind } from "@/lib/shipwreck/people/splash";

/**
 * The small boats that pick people up: a wooden rowing boat, an orange
 * rescue boat with an engine, and a raft of planks. All in one shape (each
 * boat shows its own kind's triangles) and one instanced draw. Bow at +x,
 * y up from the water, + z to starboard.
 */

type P3 = [number, number, number];
type RGB = readonly [number, number, number];
export const CRAFT_KINDS: readonly CraftKind[] = ["row", "motor", "raft"];

interface Lists {
  pos: number[];
  nor: number[];
  col: number[];
  kind: number[];
}

function tri(l: Lists, k: number, c: RGB, a: P3, b: P3, d: P3): void {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const m = Math.hypot(n[0], n[1], n[2]) || 1;
  for (const p of [a, b, d]) {
    l.pos.push(p[0], p[1], p[2]);
    l.nor.push(n[0] / m, n[1] / m, n[2] / m);
    l.col.push(c[0], c[1], c[2]);
    l.kind.push(k);
  }
}

/** The same quad, split across its other diagonal. */
function flipped(
  l: Lists,
  k: number,
  c: RGB,
  a: P3,
  b: P3,
  d: P3,
  e: P3
): void {
  quad(l, k, c, b, d, e, a);
}

function quad(l: Lists, k: number, c: RGB, a: P3, b: P3, d: P3, e: P3): void {
  tri(l, k, c, a, b, d);
  tri(l, k, c, a, d, e);
}

function box(l: Lists, k: number, c: RGB, m: P3, s: P3): void {
  const [x, y, z] = m;
  const [a, b, d] = [s[0] / 2, s[1] / 2, s[2] / 2];
  const p = (i: number, j: number, q: number): P3 => [
    x + i * a,
    y + j * b,
    z + q * d,
  ];
  quad(l, k, c, p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1));
  quad(l, k, c, p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1));
  quad(l, k, c, p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1));
  quad(l, k, c, p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1));
  quad(l, k, c, p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1));
}

/** Half its width at x, as the seats are placed (`boatSeats`). */
function halfAt(x: number, length: number, beam: number): number {
  const t = Math.min(1, Math.abs((2 * x) / length));
  return (beam / 2) * Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), 0.6);
}

/** An open hull: outside, a gunwale, inside and a floor. */
function hull(
  l: Lists,
  k: number,
  size: { length: number; beam: number; depth: number },
  out: RGB,
  rim: RGB,
  inside: RGB,
  rimM: number
): void {
  const n = 8;
  const top = size.depth - DRAFT_M;
  const row = (i: number, f: number, y: number): P3 => {
    const x = (i / n - 0.5) * size.length;
    const t = (2 * x) / size.length;
    const w = Math.max(0.02, halfAt(x, size.length, size.beam));
    return [x * (0.94 + 0.06 * f), y + (y > 0 ? 0.16 * t * t : 0), w * f];
  };
  for (let i = 0; i < n; i += 1) {
    // Sides that bulge outside and hollow inside, so the wood within never
    // shows through the paint.
    const side = i < n / 2 ? quad : flipped;
    for (const s of [1, -1]) {
      const at = (j: number, f: number, y: number) => row(j, f * s, y);
      side(
        l,
        k,
        out,
        at(i, 0.55, -DRAFT_M),
        at(i + 1, 0.55, -DRAFT_M),
        at(i + 1, 1, top),
        at(i, 1, top)
      );
      quad(
        l,
        k,
        rim,
        at(i, 1.04, top + rimM),
        at(i + 1, 1.04, top + rimM),
        at(i + 1, 0.86, top + rimM),
        at(i, 0.86, top + rimM)
      );
      quad(
        l,
        k,
        rim,
        at(i, 1.04, top - rimM),
        at(i + 1, 1.04, top - rimM),
        at(i + 1, 1.04, top + rimM),
        at(i, 1.04, top + rimM)
      );
      side(
        l,
        k,
        inside,
        at(i, 0.86, top + rimM),
        at(i + 1, 0.86, top + rimM),
        at(i + 1, 0.6, 0.12),
        at(i, 0.6, 0.12)
      );
      quad(
        l,
        k,
        inside,
        at(i, 0.6, 0.12),
        at(i + 1, 0.6, 0.12),
        at(i + 1, 0, 0.1),
        at(i, 0, 0.1)
      );
    }
  }
}

/** How deep a boat sits (m). */
export const DRAFT_M = 0.3;
/** Their seat over the water in each (m). */
export const CRAFT_HIP_M: Record<CraftKind, number> = {
  row: 0.55,
  motor: 0.62,
  raft: 0.34,
};

export function buildCraftGeometry(): InstancedBufferGeometry {
  const l: Lists = { pos: [], nor: [], col: [], kind: [] };
  const wood: RGB = [0.3, 0.16, 0.07];
  const plank: RGB = [0.42, 0.27, 0.14];
  hull(l, 0, CRAFT_SIZE.row, [0.8, 0.79, 0.74], wood, [0.5, 0.36, 0.22], 0.05);
  for (const x of [-1.9, -0.6, 0.7, 2])
    box(
      l,
      0,
      plank,
      [x, 0.36, 0],
      [0.3, 0.06, halfAt(x, CRAFT_SIZE.row.length, CRAFT_SIZE.row.beam) * 1.4]
    );
  // The posts her planks meet at, bow and stern.
  const { length, depth } = CRAFT_SIZE.row;
  for (const end of [-1, 1])
    box(
      l,
      0,
      wood,
      [end * length * 0.488, depth / 2 - DRAFT_M + 0.1, 0],
      [length * 0.042, depth + 0.2, 0.11]
    );
  const orange: RGB = [0.95, 0.17, 0.015];
  hull(l, 1, CRAFT_SIZE.motor, orange, orange, [0.16, 0.17, 0.18], 0.14);
  // The wheel's stand, and the engine at her stern.
  box(l, 1, [0.75, 0.75, 0.72], [-2.1, 0.62, 0], [0.5, 1, 0.8]);
  box(l, 1, [0.03, 0.03, 0.035], [-3.95, 0.55, 0], [0.55, 0.95, 0.6]);
  // Planks lashed over two spars.
  const raft = CRAFT_SIZE.raft;
  for (let i = 0; i < 6; i += 1) {
    const z = (i / 5 - 0.5) * (raft.beam - 0.45);
    const j = ((i * 37) % 7) / 7 - 0.5;
    box(
      l,
      2,
      i % 2 ? plank : wood,
      [j * 0.4, 0.14, z],
      [raft.length + j * 0.5, 0.14, 0.44]
    );
  }
  for (const x of [-1.5, 1.4])
    box(l, 2, [0.2, 0.11, 0.05], [x, 0.03, 0], [0.24, 0.16, raft.beam + 0.3]);
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(l.nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  g.setAttribute("aKind", new BufferAttribute(new Float32Array(l.kind), 1));
  return g;
}

export interface CraftUniforms {
  /** A lantern's light on it (night), 0..1. */
  uLamp: { value: number };
}

export function createCraftMaterial(u: CraftUniforms): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute float aKind;
attribute vec4 iAt;
attribute vec4 iLie;
varying float vNear;
vec3 craftTurn(vec3 p) {
  // Rolling and nodding on the sea, then round to its heading.
  p.xy += vec2(-p.y, p.x) * iLie.z;
  p.zy += vec2(-p.y, p.z) * iLie.w;
  float c = cos(iLie.x);
  float s = sin(iLie.x);
  return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
}`
      )
      .replace(
        "#include <beginnormal_vertex>",
        "vec3 objectNormal = craftTurn(normal);"
      )
      .replace(
        "#include <begin_vertex>",
        `float mine = step(abs(aKind - iLie.y), 0.25);
vNear = 1.0 / (1.0 + 0.25 * dot(position, position));
vec3 transformed = iAt.xyz + craftTurn(position) * iAt.w * mine;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vNear;\nuniform float uLamp;"
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.6, 0.27) * (0.16 + 0.9 * vNear) * uLamp;"
      );
  };
  m.customProgramCacheKey = () => "shipwreck-people-craft";
  return m;
}

export class CraftDraw {
  readonly mesh: Mesh;
  count = 0;
  private readonly geometry = buildCraftGeometry();
  private readonly at: InstancedBufferAttribute;
  private readonly lie: InstancedBufferAttribute;

  constructor(
    readonly capacity: number,
    readonly material: MeshLambertMaterial
  ) {
    const make = () => {
      const a = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
      a.setUsage(DynamicDrawUsage);
      return a;
    };
    this.at = make();
    this.lie = make();
    this.geometry.setAttribute("iAt", this.at);
    this.geometry.setAttribute("iLie", this.lie);
    this.geometry.instanceCount = 0;
    this.mesh = new Mesh(this.geometry, material);
    this.mesh.name = "people-craft";
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  begin(): void {
    this.count = 0;
  }

  add(
    kind: CraftKind,
    x: number,
    y: number,
    z: number,
    scale: number,
    yaw: number,
    nod: number,
    roll: number
  ): void {
    const i = this.count;
    if (i >= this.capacity) return;
    this.at.setXYZW(i, x, y, z, scale);
    this.lie.setXYZW(i, yaw, CRAFT_KINDS.indexOf(kind), nod, roll);
    this.count = i + 1;
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    for (const a of [this.at, this.lie]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * 4);
      a.needsUpdate = true;
    }
  }

  get triangles(): number {
    return (this.geometry.getAttribute("position").count / 3) * this.count;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
