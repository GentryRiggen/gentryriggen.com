import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshLambertMaterial,
  type IUniform,
} from "three";
import type { Earth } from "@/lib/shipwreck/dig/earth";

/**
 * The earth of the dig, drawn from its heights (`dig/earth.ts`): layers in
 * its sides (dark topsoil, brown loam, pale river sand, then grey river
 * mud, as a flooding river lays them down), grit, pebbles, and dark where
 * it is wet. The same look is on the time-lapse's cut face (`farm.ts`).
 */
export const DIRT_GLSL = {
  vertexPars: /* glsl */ `
    varying vec3 vDirtP;
    varying vec3 vDirtN;
  `,
  vertex: /* glsl */ `
    vDirtP = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vDirtN = normalize(mat3(modelMatrix) * objectNormal);
  `,
  fragmentPars: /* glsl */ `
    uniform float uWaterY;
    uniform float uDeep;
    uniform float uGrain;
    uniform float uGrass;
    varying vec3 vDirtP;
    varying vec3 vDirtN;
    float dirtHash(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float dirtNoise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(dirtHash(i), dirtHash(i + vec3(1.0, 0.0, 0.0)), f.x),
                     mix(dirtHash(i + vec3(0.0, 1.0, 0.0)), dirtHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
                 mix(mix(dirtHash(i + vec3(0.0, 0.0, 1.0)), dirtHash(i + vec3(1.0, 0.0, 1.0)), f.x),
                     mix(dirtHash(i + vec3(0.0, 1.0, 1.0)), dirtHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
    }
    vec3 dirtColour(vec3 p, vec3 n) {
      vec3 q = p * uGrain;
      float grain = dirtNoise(q * 9.0) * 0.6 + dirtNoise(q * 23.0) * 0.4;
      float lump = dirtNoise(q * 1.7);
      // How deep, in the field's own metres, its layers wavy.
      float d = -p.y * uDeep + 1.1 * (dirtNoise(vec3(p.x * 0.09, 1.0, p.z * 0.09)) - 0.5)
        + 0.5 * (dirtNoise(vec3(p.x * 0.5, p.y, p.z * 0.5)) - 0.5);
      vec3 top = vec3(0.075, 0.045, 0.024);
      vec3 loam = vec3(0.235, 0.135, 0.066);
      vec3 sand = vec3(0.47, 0.32, 0.165);
      vec3 clay = vec3(0.27, 0.175, 0.098);
      vec3 mud = vec3(0.125, 0.092, 0.062);
      vec3 c = mix(top, loam, smoothstep(0.5, 1.0, d));
      c = mix(c, sand, smoothstep(3.2, 3.9, d));
      c = mix(c, clay, smoothstep(6.0, 6.9, d));
      c = mix(c, sand * 0.8, smoothstep(8.4, 8.8, d) * (1.0 - smoothstep(9.3, 9.8, d)));
      c = mix(c, mud, smoothstep(10.6, 11.8, d));
      // Thin lines each flood left.
      float line = dirtNoise(vec3(p.x * 0.12, d * 3.2, p.z * 0.12));
      c *= 0.82 + 0.36 * line;
      c *= 0.62 + 0.5 * grain + 0.32 * lump;
      // Pebbles.
      vec3 s = vec3(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6, q.z + 0.4 * q.y) * 5.3;
      float stone = smoothstep(0.79, 0.84, dirtNoise(s + 1.3 * grain + 7.0)) * smoothstep(1.0, 1.6, d);
      c = mix(c, vec3(0.27, 0.235, 0.19) * (0.7 + 0.6 * grain), stone * 0.6);
      // Stubble and grass still on the field's own top.
      float isTop = smoothstep(0.75, 0.95, n.y) * (1.0 - smoothstep(0.12, 0.5, -p.y * uDeep));
      vec3 grass = mix(vec3(0.19, 0.19, 0.05), vec3(0.42, 0.33, 0.12), dirtNoise(q * 5.0));
      // Rows of cut stalks.
      float row = smoothstep(-0.2, 0.9, sin(p.z * 4.13 + 0.5 * dirtNoise(p * 0.7)));
      grass = mix(grass * 0.72, vec3(0.5, 0.4, 0.19), row * (0.25 + 0.5 * dirtNoise(p * vec3(4.0, 1.0, 2.0))));
      c = mix(c, grass * (0.6 + 0.7 * grain), isTop * uGrass);
      float wet = 1.0 - smoothstep(0.0, 1.3 / max(uDeep, 0.01), p.y - uWaterY);
      return c * (1.0 - 0.5 * wet);
    }
  `,
  /** After \`color_fragment\`. */
  color: /* glsl */ `
    diffuseColor.rgb *= dirtColour(vDirtP, vDirtN);
  `,
  /** After \`normal_fragment_begin\`: clods catch the light. */
  normal: /* glsl */ `
    {
      vec3 q = vDirtP * uGrain * 4.0;
      float a = dirtNoise(q);
      vec3 g = vec3(dirtNoise(q + vec3(0.35, 0.0, 0.0)) - a,
                    dirtNoise(q + vec3(0.0, 0.35, 0.0)) - a,
                    dirtNoise(q + vec3(0.0, 0.0, 0.35)) - a);
      normal = normalize(normal - (viewMatrix * vec4(g * 1.5, 0.0)).xyz);
    }
  `,
} as const;

export interface DirtUniforms {
  [name: string]: IUniform;
  uWaterY: IUniform<number>;
  uDeep: IUniform<number>;
  uGrain: IUniform<number>;
  uGrass: IUniform<number>;
}

/** \`deep\`: field metres to one of the mesh's; \`grain\`: how fine. */
export function dirtMaterial(
  deep: number,
  grain: number,
  grass: number
): { material: MeshLambertMaterial; uniforms: DirtUniforms } {
  const uniforms: DirtUniforms = {
    uWaterY: { value: -999 },
    uDeep: { value: deep },
    uGrain: { value: grain },
    uGrass: { value: grass },
  };
  const material = new MeshLambertMaterial({ color: new Color(1, 1, 1) });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${DIRT_GLSL.vertexPars}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${DIRT_GLSL.vertex}`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${DIRT_GLSL.fragmentPars}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${DIRT_GLSL.color}`
      )
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>\n${DIRT_GLSL.normal}`
      );
  };
  material.customProgramCacheKey = () => "arabia-dirt";
  return { material, uniforms };
}

export interface EarthMesh {
  mesh: Mesh;
  uniforms: DirtUniforms;
  /** Follows the heights if they have changed since the last call. */
  update(): void;
  dispose(): void;
}

export function createEarthMesh(
  e: Earth,
  deep: number,
  grain: number,
  grass: number
): EarthMesh {
  const g = new BufferGeometry();
  const pos = new Float32Array(e.nx * e.nz * 3);
  const nor = new Float32Array(e.nx * e.nz * 3);
  const idx: number[] = [];
  const { halfX, halfZ, step } = e.spec;
  for (let j = 0; j < e.nz; j += 1)
    for (let i = 0; i < e.nx; i += 1) {
      const n = j * e.nx + i;
      pos[n * 3] = -halfX + i * step;
      pos[n * 3 + 2] = -halfZ + j * step;
      if (i < e.nx - 1 && j < e.nz - 1)
        idx.push(n, n + e.nx, n + 1, n + 1, n + e.nx, n + e.nx + 1);
    }
  const position = new BufferAttribute(pos, 3);
  const normal = new BufferAttribute(nor, 3);
  g.setAttribute("position", position);
  g.setAttribute("normal", normal);
  g.setIndex(idx);
  const { material, uniforms } = dirtMaterial(deep, grain, grass);
  const mesh = new Mesh(g, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  let rev = -1;
  const update = () => {
    if (rev === e.rev) return;
    rev = e.rev;
    const h = e.heights;
    for (let j = 0; j < e.nz; j += 1)
      for (let i = 0; i < e.nx; i += 1) {
        const n = j * e.nx + i;
        pos[n * 3 + 1] = h[n];
        const l = h[i > 0 ? n - 1 : n];
        const r = h[i < e.nx - 1 ? n + 1 : n];
        const f = h[j > 0 ? n - e.nx : n];
        const b = h[j < e.nz - 1 ? n + e.nx : n];
        const nx = l - r;
        const nz = f - b;
        const ny = 2 * step;
        const k = 1 / Math.hypot(nx, ny, nz);
        nor[n * 3] = nx * k;
        nor[n * 3 + 1] = ny * k;
        nor[n * 3 + 2] = nz * k;
      }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  };
  update();
  return {
    mesh,
    uniforms,
    update,
    dispose: () => {
      g.dispose();
      material.dispose();
    },
  };
}
