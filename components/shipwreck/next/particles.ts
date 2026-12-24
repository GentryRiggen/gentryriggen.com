import {
  BufferAttribute,
  CustomBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  type Camera,
} from "three";
import { LIGHT_GLSL, seeded, type SharedUniforms } from "./shared";

/**
 * Steam, smoke, spray, bubbles, silt, sparks and rocket stars: one pool,
 * one draw, sorted back to front. A puff is lit by whatever lights the
 * night where it is (her lamps, a rocket), so steam over the funnels glows
 * from below and goes dark with her.
 */

export interface Puff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  size: number;
  /** Growth, m/s. */
  grow: number;
  /** How white it is, or its brightness for a glow. */
  r: number;
  g: number;
  b: number;
  alpha: number;
  /** 0 a lit puff, 1 a glowing spark (adds light). */
  glow: number;
  gravity: number;
  drag: number;
  /** Ends when it falls back into the sea (or, a bubble, reaches it). */
  sea?: "above" | "below";
  /** Stretched along its way, by its speed. */
  streak?: number;
  wind?: number;
}

const STRIDE = 20;

export interface Particles {
  mesh: Mesh;
  add(p: Puff): void;
  step(dt: number): void;
  sort(camera: Camera): void;
  clear(): void;
  dispose(): void;
}

export function createParticles(shared: SharedUniforms, max = 5200): Particles {
  const data = new Float32Array(max * STRIDE);
  const life = new Float32Array(max);
  const age = new Float32Array(max);
  const under = new Int8Array(max);
  let count = 0;
  const rand = seeded(3);
  const g = new InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
      3
    )
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const make = (n: number) => {
    const a = new InstancedBufferAttribute(new Float32Array(max * n), n);
    a.setUsage(DynamicDrawUsage);
    return a;
  };
  const aPos = make(4);
  const aCol = make(4);
  const aMisc = make(4);
  const aVel = make(3);
  g.setAttribute("aPos", aPos);
  g.setAttribute("aCol", aCol);
  g.setAttribute("aMisc", aMisc);
  g.setAttribute("aVel", aVel);
  const material = new ShaderMaterial({
    uniforms: { ...shared },
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    vertexShader: `${LIGHT_GLSL}
attribute vec4 aPos; attribute vec4 aCol; attribute vec4 aMisc; attribute vec3 aVel;
varying vec2 vQ; varying vec4 vC; varying vec3 vMisc; varying float vY; varying float vGlow;
void main() {
  vQ = position.xy;
  vGlow = aMisc.z;
  vMisc = vec3(aMisc.x, aMisc.y, aMisc.w);
  vec3 lit = aMisc.z > 0.5 ? aCol.rgb : aCol.rgb * (envLight(aPos.xyz) + uNight * 1.1) * 0.8;
  lit = throughSea(lit, aPos.xyz);
  vC = vec4(lit, aCol.a);
  vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
  vec2 q = position.xy * aPos.w;
  if (aMisc.w > 0.0) {
    vec3 v = mat3(viewMatrix) * aVel;
    float s = length(v.xy);
    vec2 d = s > 0.01 ? v.xy / s : vec2(0.0, 1.0);
    q = d * position.y * (aPos.w + s * aMisc.w) + vec2(d.y, -d.x) * position.x * aPos.w;
  } else {
    float c = cos(aMisc.x * 6.28); float n = sin(aMisc.x * 6.28);
    q = mat2(c, n, -n, c) * q;
  }
  mv.xy += q;
  vY = aPos.y;
  if (uMirror > 0.5 && aPos.y < 0.0) mv.z = 1.0e6;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform sampler2D uNoise;
varying vec2 vQ; varying vec4 vC; varying vec3 vMisc; varying float vY; varying float vGlow;
void main() {
  float r2 = dot(vQ, vQ);
  if (r2 > 1.0) discard;
  float soft = (1.0 - r2) * (1.0 - r2);
  if (vGlow > 0.5) { gl_FragColor = vec4(vC.rgb * soft * vC.a, 0.0); return; }
  // A puff worn away by noise as it ages.
  vec2 uv = vQ * 0.17 + vec2(vMisc.x * 7.3, vMisc.x * 3.1);
  float n = texture2D(uNoise, uv).r * 0.65 + texture2D(uNoise, uv * 2.7 + vMisc.y * 0.06).g * 0.35;
  float a = clamp((soft * 1.5 - (1.0 - n) * (0.55 + 0.75 * vMisc.y)) * 1.7, 0.0, 1.0) * vC.a;
  vec3 c = vC.rgb * (0.65 + 0.7 * n);
  gl_FragColor = vec4(c * a, a);
}`,
  });
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  let order = new Uint32Array(0);
  const depth = new Float32Array(max);

  return {
    mesh,
    add(p) {
      let i = count;
      if (count >= max) i = Math.floor(rand() * max);
      else count += 1;
      const o = i * STRIDE;
      data.set(
        [
          p.x,
          p.y,
          p.z,
          p.vx,
          p.vy,
          p.vz,
          p.size,
          p.grow,
          p.r,
          p.g,
          p.b,
          p.alpha,
          p.glow,
          p.gravity,
          p.drag,
          rand(),
          p.streak ?? 0,
          p.wind ?? 0,
          0,
          0,
        ],
        o
      );
      life[i] = p.life;
      age[i] = 0;
      under[i] = p.sea === "above" ? 1 : p.sea === "below" ? -1 : 0;
    },
    step(dt) {
      for (let i = 0; i < count; i += 1) {
        const o = i * STRIDE;
        age[i] += dt;
        const y = data[o + 1];
        const gone =
          age[i] >= life[i] ||
          (under[i] === 1 && y < -0.6 && data[o + 4] < 0) ||
          (under[i] === -1 && y > -0.2);
        if (gone) {
          count -= 1;
          if (i < count) {
            data.copyWithin(o, count * STRIDE, (count + 1) * STRIDE);
            life[i] = life[count];
            age[i] = age[count];
            under[i] = under[count];
          }
          i -= 1;
          continue;
        }
        const k = Math.exp(-data[o + 14] * dt);
        const w = data[o + 17];
        data[o + 3] = w + (data[o + 3] - w) * k;
        data[o + 4] = data[o + 4] * k - data[o + 13] * dt;
        data[o + 5] *= k;
        data[o] += data[o + 3] * dt;
        data[o + 1] += data[o + 4] * dt;
        data[o + 2] += data[o + 5] * dt;
        data[o + 6] += data[o + 7] * dt;
      }
    },
    sort(camera) {
      const m = camera.matrixWorldInverse.elements;
      if (order.length !== count) order = new Uint32Array(count);
      for (let i = 0; i < count; i += 1) {
        const o = i * STRIDE;
        order[i] = i;
        depth[i] = m[2] * data[o] + m[6] * data[o + 1] + m[10] * data[o + 2];
      }
      order.sort((a, b) => depth[a] - depth[b]);
      for (let k = 0; k < count; k += 1) {
        const i = order[k];
        const o = i * STRIDE;
        const u = age[i] / life[i];
        const fade = Math.min(1, u * 9) * (1 - u * u);
        aPos.array.set([data[o], data[o + 1], data[o + 2], data[o + 6]], k * 4);
        aCol.array.set(
          [data[o + 8], data[o + 9], data[o + 10], data[o + 11] * fade],
          k * 4
        );
        aMisc.array.set([data[o + 15], u, data[o + 12], data[o + 16]], k * 4);
        aVel.array.set([data[o + 3], data[o + 4], data[o + 5]], k * 3);
      }
      g.instanceCount = count;
      for (const a of [aPos, aCol, aMisc, aVel]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, count * a.itemSize);
        a.needsUpdate = true;
      }
    },
    clear() {
      count = 0;
    },
    dispose() {
      g.dispose();
      material.dispose();
    },
  };
}
