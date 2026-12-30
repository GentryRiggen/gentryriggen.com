import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DataUtils,
  Group,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RedFormat,
  Sphere,
  Vector3,
  type Texture,
  type Vector4,
} from "three";
import type { World } from "@/lib/tides-out/world";
import type { SeaLook } from "./look";

/** The bottom of the sea, in squares so that what is behind costs nothing. */

export interface LandUniforms {
  uNoise: { value: Texture };
  uTime: { value: number };
  /** The sea's top. */
  uLevel: { value: number };
  /** A ping going out over the sand: x, z, how far, how strong. */
  uPing: { value: Vector4 };
}

export interface Land {
  group: Group;
  /** Heights as a picture, so the water knows how deep it is. */
  map: DataTexture;
  /** x0, z0, width, length of that picture. */
  frame: [number, number, number, number];
  dispose(): void;
}

const SIDE = 25;

export function makeLand(
  world: World,
  look: SeaLook,
  uniforms: LandUniforms
): Land {
  const { nx, nz, cell, x0, z0, h } = world.land;
  const group = new Group();
  const bin: { dispose(): void }[] = [];
  const material = landMaterial(look, uniforms);
  bin.push(material);

  // Slopes and slippery bits, once for the whole grid.
  const normals = new Float32Array(nx * nz * 3);
  const ice = new Float32Array(nx * nz);
  const n = new Vector3();
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const k = j * nx + i;
      const l = h[j * nx + Math.max(0, i - 1)];
      const r = h[j * nx + Math.min(nx - 1, i + 1)];
      const d = h[Math.max(0, j - 1) * nx + i];
      const u = h[Math.min(nz - 1, j + 1) * nx + i];
      n.set(l - r, 2 * cell, d - u)
        .normalize()
        .toArray(normals, k * 3);
      ice[k] = world.ice(x0 + i * cell, z0 + j * cell);
    }

  for (let b = 0; b < nz - 1; b += SIDE)
    for (let a = 0; a < nx - 1; a += SIDE) {
      const w = Math.min(SIDE, nx - 1 - a) + 1;
      const l = Math.min(SIDE, nz - 1 - b) + 1;
      const p = new Float32Array(w * l * 3);
      const q = new Float32Array(w * l * 3);
      const s = new Float32Array(w * l);
      let low = 1e9;
      let high = -1e9;
      for (let j = 0; j < l; j += 1)
        for (let i = 0; i < w; i += 1) {
          const from = (b + j) * nx + a + i;
          const to = j * w + i;
          p[to * 3] = x0 + (a + i) * cell;
          p[to * 3 + 1] = h[from];
          p[to * 3 + 2] = z0 + (b + j) * cell;
          q.set(normals.subarray(from * 3, from * 3 + 3), to * 3);
          s[to] = ice[from];
          low = Math.min(low, h[from]);
          high = Math.max(high, h[from]);
        }
      const index: number[] = [];
      for (let j = 0; j < l - 1; j += 1)
        for (let i = 0; i < w - 1; i += 1) {
          const k = j * w + i;
          index.push(k, k + w, k + 1, k + 1, k + w, k + w + 1);
        }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(p, 3));
      g.setAttribute("normal", new BufferAttribute(q, 3));
      g.setAttribute("ice", new BufferAttribute(s, 1));
      g.setIndex(index);
      const cx = x0 + (a + (w - 1) / 2) * cell;
      const cz = z0 + (b + (l - 1) / 2) * cell;
      g.boundingSphere = new Sphere(
        new Vector3(cx, (low + high) / 2, cz),
        Math.hypot((w * cell) / 2, (high - low) / 2, (l * cell) / 2)
      );
      const mesh = new Mesh(g, material);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      bin.push(g);
    }

  const half = new Uint16Array(nx * nz);
  for (let k = 0; k < half.length; k += 1)
    half[k] = DataUtils.toHalfFloat(h[k]);
  const map = new DataTexture(half, nx, nz, RedFormat, HalfFloatType);
  map.minFilter = LinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  bin.push(map);
  return {
    group,
    map,
    frame: [x0 - cell / 2, z0 - cell / 2, nx * cell, nz * cell],
    dispose() {
      for (const x of bin) x.dispose();
    },
  };
}

const VARYINGS = /* glsl */ `
varying vec3 vLand;
varying float vUp;
varying float vIce;`;

function landMaterial(
  look: SeaLook,
  uniforms: LandUniforms
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const c = (hex: number) => ({ value: new Color(hex) });
  const own = {
    uSandLow: c(look.sandLow),
    uSandHigh: c(look.sandHigh),
    uStone: c(look.stone),
    uStoneTop: c(look.stoneTop),
    uLife: c(look.life),
    uLifeTop: c(look.lifeTop),
    uGrowth: { value: look.growth },
    uWetness: { value: look.wet },
    uEmbers: { value: look.embers },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, own);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nattribute float ice;${VARYINGS}`
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvLand = position;\nvUp = normal.y;\nvIce = ice;"
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>${VARYINGS}
uniform sampler2D uNoise;
uniform float uTime;
uniform float uLevel;
uniform vec4 uPing;
uniform vec3 uSandLow;
uniform vec3 uSandHigh;
uniform vec3 uStone;
uniform vec3 uStoneTop;
uniform vec3 uLife;
uniform vec3 uLifeTop;
uniform float uGrowth;
uniform float uWetness;
uniform float uEmbers;
vec3 gGlow;
float gWet;
vec3 gBump;`
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `
{
  vec2 p = vLand.xz;
  float away = distance(cameraPosition, vLand);
  float near = 1.0 - smoothstep(40.0, 190.0, away);
  vec4 big = texture2D(uNoise, p * 0.0021);
  vec4 mid = texture2D(uNoise, p * 0.0113 + 0.37);
  vec4 fine = texture2D(uNoise, p * 0.061);
  float steep = 1.0 - clamp(vUp, 0.0, 1.0);

  // Sand, blown into ripples.
  float wind = dot(p, vec2(0.92, 0.39)) * 0.98 + 9.0 * mid.g;
  float ripple = sin(wind) * 0.5 + 0.5;
  float rip = near * (1.0 - smoothstep(0.03, 0.1, steep)) * (0.45 + 0.55 * big.g);
  vec3 col = mix(uSandLow, uSandHigh, smoothstep(0.32, 0.68, big.r * 0.6 + mid.r * 0.4));
  col *= 0.86 + 0.24 * fine.b + 0.1 * (ripple - 0.5) * rip;
  gBump = vec3(0.92, 0.0, 0.39) * cos(wind) * 0.16 * rip + vec3(fine.r - 0.5, 0.0, fine.g - 0.5) * 0.5 * near;

  // Stone where it is steep, in layers.
  float layers = texture2D(uNoise, vec2(vLand.y * 0.035 + mid.r * 0.1, big.g * 0.7)).r;
  vec3 stone = mix(uStone, uStoneTop, smoothstep(0.35, 0.7, layers * 0.7 + fine.r * 0.3));
  float rock = smoothstep(0.1, 0.24, steep + (mid.r - 0.5) * 0.16);
  col = mix(col, stone * (0.8 + 0.4 * fine.b), rock);
  gBump = mix(gBump, vec3(mid.g - 0.5, 0.0, fine.r - 0.5) * 1.3, rock);

  // What grows on it, in patches with ragged edges.
  float tuft = texture2D(uNoise, p * 0.031 + 0.6).r;
  float grow = smoothstep(0.5, 0.62, tuft * 0.55 + mid.g * 0.3 + big.r * 0.2 + (fine.r - 0.5) * 0.35) * uGrowth * (1.0 - 0.4 * rock);
  vec3 life = mix(uLife, uLifeTop, smoothstep(0.52, 0.7, texture2D(uNoise, p * 0.024 + 0.17).g + (fine.g - 0.5) * 0.3) * 0.75);
  col = mix(col, life * (0.55 + 0.8 * fine.b), grow);
  gBump += vec3(fine.g - 0.5, 0.0, fine.b - 0.5) * grow * near * 1.4;

  // Left wet: dark, and it holds the sky.
  float low = 1.0 - smoothstep(4.0, 34.0, vLand.y);
  float pools = smoothstep(0.6 - 0.16 * uWetness - 0.05 * low, 0.72 - 0.12 * uWetness, big.g * 0.55 + mid.r * 0.45 + 0.03 * (ripple - 0.5) * rip);
  gWet = pools * (1.0 - smoothstep(0.012, 0.06, steep)) * uWetness;

  // Ice: clear blue, cracked, swept clean.
  float ice = smoothstep(0.35, 0.65, vIce + (mid.r - 0.5) * 0.5);
  float crack = smoothstep(0.86, 0.97, texture2D(uNoise, p * 0.0085).a) + 0.5 * smoothstep(0.9, 0.98, texture2D(uNoise, p * 0.021 + 0.2).a);
  vec3 sheet = mix(vec3(0.05, 0.27, 0.42), vec3(0.32, 0.66, 0.78), smoothstep(0.3, 0.7, mid.g));
  sheet = mix(sheet, vec3(0.82, 0.93, 0.97), clamp(crack, 0.0, 1.0) * 0.8 + 0.25 * smoothstep(0.55, 0.75, fine.r));
  col = mix(col, sheet, ice);
  gBump *= 1.0 - 0.9 * ice;
  gWet = max(gWet, ice * 0.93);
  col *= 1.0 - 0.6 * gWet * (1.0 - ice);
  gBump *= 1.0 - 0.94 * gWet;

  // Fire down in the cracks.
  float seam = smoothstep(0.8, 0.97, texture2D(uNoise, p * 0.0067 + 0.11).a + 0.1 * (fine.r - 0.5)) * smoothstep(0.5, 0.62, big.r);
  gGlow = uEmbers * seam * mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.62, 0.12), smoothstep(0.9, 1.0, seam)) * (1.5 + 0.5 * sin(uTime * 1.4 + mid.r * 20.0));
  col *= 1.0 - 0.6 * uEmbers * seam;

  if (uPing.w > 0.0) {
    float off = distance(p, uPing.xy) - uPing.z;
    gGlow += vec3(0.25, 1.0, 0.9) * uPing.w * (smoothstep(3.0, 0.0, abs(off)) + 0.35 * smoothstep(-34.0, 0.0, off) * step(off, 0.0));
  }

  // Under the sea, and along its edge.
  float under = uLevel - vLand.y;
  if (under > 0.0) {
    float net = texture2D(uNoise, p * 0.016 + vec2(uTime * 0.021, 0.0)).a * texture2D(uNoise, p * 0.021 - vec2(0.0, uTime * 0.017)).a;
    col *= mix(vec3(0.78, 0.95, 0.94), vec3(0.2, 0.52, 0.62), clamp(under / 34.0, 0.0, 1.0));
    gGlow += vec3(0.55, 0.85, 0.75) * net * 0.5 * exp(-under * 0.04) * (1.0 - uEmbers * 0.5);
    gWet = 0.0;
  } else {
    float soak = 1.0 - smoothstep(0.0, 2.4 + 1.6 * mid.r, -under);
    col *= 1.0 - 0.4 * soak;
    gWet = max(gWet, soak * 0.85);
  }
  diffuseColor.rgb = col;
}`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.16, gWet);"
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
normal = normalize(normal + (viewMatrix * vec4(gBump, 0.0)).xyz);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;"
      );
  };
  return m;
}
