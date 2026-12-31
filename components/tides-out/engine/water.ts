import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  ShaderMaterial,
  Vector3,
  Vector4,
  type IUniform,
  type Texture,
} from "three";
import type { SeaLook } from "./look";

/** The sea: flat with a whirlpool in it, and stood on end as a wave. */

export interface WaterShared {
  noise: Texture;
  /** Heights of the bottom, and where that picture lies. */
  map: Texture;
  frame: [number, number, number, number];
  sun: Vector3;
}

const HEAD = /* glsl */ `
uniform sampler2D uNoise;
uniform sampler2D uMap;
uniform vec4 uFrame;
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uHaze;
uniform vec3 uZenith;
uniform vec3 uSunC;
uniform vec3 uSun;
uniform float uFog;
uniform float uDay;
varying vec3 vP;

float bottom(vec2 p) {
  vec2 u = (p - uFrame.xy) / uFrame.zw;
  if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return -60.0;
  return texture2D(uMap, u).r;
}
vec3 light(vec3 body, vec3 n, float foam, float far) {
  vec3 v = normalize(cameraPosition - vP);
  n = normalize(n + v * max(0.0, 0.04 - dot(n, v)));
  float f = 0.03 + 0.97 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
  vec3 r = reflect(-v, n);
  r.y = abs(r.y);
  vec3 sky = mix(uHaze, uZenith, 0.3 + 0.7 * smoothstep(0.0, 0.6, r.y));
  float s = max(dot(r, uSun), 0.0);
  // A path of glitter: one small face of the water at a time.
  float bit = texture2D(uNoise, vP.xz * 0.19 + vec2(uTime * 0.05, -uTime * 0.035)).b * texture2D(uNoise, vP.xz * 0.083 - vec2(uTime * 0.04, uTime * 0.022)).b;
  sky += uSunC * (pow(s, 26.0) * 0.4 + pow(s, 60.0) * smoothstep(0.3, 0.46, bit) * 7.0);
  // Light comes through the thin tops.
  body *= 0.55 + 0.6 * clamp(dot(n, uSun), 0.0, 1.0);
  vec3 c = mix(body, sky, f * 0.85);
  c = mix(c, vec3(0.98, 0.97, 0.93) * (0.5 + 0.5 * uDay), foam);
  float g = uFog * far;
  return mix(c, uHaze, 1.0 - exp(-g * g));
}`;

const TAIL = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;

const SEA_VERT = /* glsl */ `
uniform float uLevel;
uniform float uWhirl;
uniform float uTime;
varying vec3 vP;
varying float vDip;
void main() {
  vec3 p = position;
  float r = length(p.xz);
  vDip = uWhirl * exp(-r / 34.0);
  p.y = uLevel + 0.35 * sin(uTime * 0.9 + p.x * 0.012) - vDip * (uLevel + 16.0);
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const SEA_FRAG = /* glsl */ `${HEAD}
uniform float uWhirl;
varying float vDip;
void main() {
  vec2 p = vP.xz;
  float r = length(p);
  float far = distance(cameraPosition, vP);
  // Round and round it goes, faster near the middle.
  float turn = uWhirl * uTime * 26.0 / (r + 16.0);
  float c = cos(turn), s = sin(turn);
  vec2 q = mat2(c, -s, s, c) * p;
  q = mix(p, q, smoothstep(0.0, 0.15, uWhirl) * smoothstep(420.0, 120.0, r));
  vec2 a = texture2D(uNoise, q * 0.011 + vec2(uTime * 0.012, uTime * 0.005)).rg - 0.5;
  vec2 b = texture2D(uNoise, q * 0.037 - vec2(uTime * 0.016, uTime * -0.011)).gr - 0.5;
  vec2 e = texture2D(uNoise, q * 0.13 + vec2(uTime * 0.03, uTime * 0.021)).rg - 0.5;
  float calm = 1.0 / (1.0 + far * far * 0.00003 + far * 0.003);
  float close = 1.0 - smoothstep(40.0, 260.0, far);
  vec2 lean = (a * 1.0 + b * 0.8 + e * 0.55 * close) * calm;
  vec3 n = normalize(vec3(lean.x, 1.0, lean.y));
  // The funnel leans in.
  vec2 out2 = r > 0.1 ? p / r : vec2(0.0);
  n = normalize(n + vec3(-out2.x, 0.0, -out2.y) * vDip * 2.4);

  float deep = max(0.0, vP.y - bottom(p));
  vec3 body = mix(uShallow, uDeep, 1.0 - exp(-deep * 0.07));
  // Light through the backs of the little waves.
  body += uShallow * smoothstep(0.0, 0.5, a.x + b.y) * 0.35 * calm;
  float grain = texture2D(uNoise, q * 0.045 + vec2(uTime * 0.01, 0.0)).r;
  float lace = texture2D(uNoise, q * 0.03 + vec2(0.0, uTime * 0.008)).a;
  // A white edge that comes in and goes out, and a line or two behind it.
  float edge = 1.0 - smoothstep(0.35, 1.5 + 1.8 * grain, deep);
  float rings = smoothstep(0.72, 0.95, sin(deep * 1.35 - uTime * 1.25 + grain * 5.0) * 0.5 + 0.5) * (1.0 - smoothstep(1.0, 7.0, deep)) * smoothstep(0.35, 0.6, grain);
  float foam = clamp(edge + rings * 0.7, 0.0, 1.0);
  foam = max(foam, smoothstep(0.75, 1.0, lace) * smoothstep(0.52, 0.66, grain) * 0.35 * calm);
  if (uWhirl > 0.01) {
    float arm = atan(p.y, p.x) / 6.2832;
    float tw = arm * 3.0 + log(r + 4.0) * 1.5 + uTime * 0.55;
    float band = abs(fract(tw) - 0.5) * 2.0;
    float w = smoothstep(0.5, 0.95, band + (grain - 0.5) * 0.9) * smoothstep(190.0, 40.0, r) * uWhirl;
    foam = max(foam, w * (0.35 + 0.65 * smoothstep(90.0, 20.0, r)));
  }
  float clear = 1.0 - exp(-deep * 0.24);
  float up = clamp(dot(normalize(cameraPosition - vP), n), 0.0, 1.0);
  float alpha = max(max(clear, foam), 0.75 * pow(1.0 - up, 4.0));
  gl_FragColor = vec4(light(body, n, foam, far), alpha);
  ${TAIL}
}`;

const uniformsOf = (
  look: SeaLook,
  w: WaterShared
): Record<string, IUniform> => ({
  uNoise: { value: w.noise },
  uMap: { value: w.map },
  uFrame: { value: new Vector4(...w.frame) },
  uTime: { value: 0 },
  uShallow: { value: new Color(look.shallow) },
  uDeep: { value: new Color(look.deep) },
  uHaze: { value: new Color(look.horizon) },
  uZenith: { value: new Color(look.zenith) },
  uSunC: { value: new Color(look.sun) },
  uSun: { value: w.sun },
  uFog: { value: look.haze },
  uDay: { value: 1 - 0.55 * look.night },
});

export interface Sea {
  mesh: Mesh;
  /** `whirl` 0 to 1: the plug is out. */
  set(t: number, level: number, whirl: number): void;
  dispose(): void;
}

export function makeSeaWater(look: SeaLook, shared: WaterShared): Sea {
  const AROUND = 128;
  const RINGS = 56;
  const p = new Float32Array((AROUND + 1) * (RINGS + 1) * 3);
  const index: number[] = [];
  for (let j = 0; j <= RINGS; j += 1) {
    const r = 2600 * (0.004 * (j / RINGS) * 12 + (j / RINGS) ** 5);
    for (let i = 0; i <= AROUND; i += 1) {
      const a = (i / AROUND) * Math.PI * 2;
      const k = (j * (AROUND + 1) + i) * 3;
      p[k] = Math.cos(a) * r;
      p[k + 2] = Math.sin(a) * r;
      if (i === AROUND || j === RINGS) continue;
      const n = j * (AROUND + 1) + i;
      index.push(n, n + 1, n + AROUND + 1, n + 1, n + AROUND + 2);
      index.push(n + AROUND + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.setIndex(index);
  const m = new ShaderMaterial({
    uniforms: {
      ...uniformsOf(look, shared),
      uLevel: { value: 0 },
      uWhirl: { value: 0 },
    },
    vertexShader: SEA_VERT,
    fragmentShader: SEA_FRAG,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return {
    mesh,
    set(t, level, whirl) {
      m.uniforms.uTime.value = t;
      m.uniforms.uLevel.value = level;
      m.uniforms.uWhirl.value = whirl;
      mesh.visible = level > -30;
    },
    dispose() {
      g.dispose();
      m.dispose();
    },
  };
}

/** How tall the wave stands. */
export const WAVE_H = 34;
/** How high its back is behind the lip, over the ground: as WAVE_VERT has it. */
export function waveTop(t: number, aside: number): number {
  const w = (aside / 105) * 9;
  return (
    WAVE_H *
    1.03 *
    (1 + 0.1 * Math.sin(w * 1.6 + t * 1.7) + 0.05 * Math.sin(w * 3.7 + t * 3))
  );
}

const WAVE_VERT = /* glsl */ `
uniform float uFront;
uniform vec2 uMid;
uniform float uFloor;
uniform float uTime;
attribute vec2 way;
varying vec3 vP;
varying vec2 vUv2;
varying vec3 vN;
void main() {
  vec3 p = position;
  float w = way.x * 9.0;
  // No two bits of it break together.
  float lag = 5.0 * sin(w * 1.3 + uTime * 1.3) + 2.5 * sin(w * 2.9 - uTime * 2.1);
  float tall = 1.0 + 0.1 * sin(w * 1.6 + uTime * 1.7) + 0.05 * sin(w * 3.7 + uTime * 3.0);
  p.y = p.y * tall + uFloor;
  p.x += uFront + lag * smoothstep(0.0, 0.4, way.y) - 7.0 * way.x * way.x * way.y;
  p.z += uMid.x + p.x * 0.0 + (p.x - uFront) * uMid.y;
  vP = p;
  vUv2 = way;
  vN = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const WAVE_FRAG = /* glsl */ `${HEAD}
varying vec2 vUv2;
varying vec3 vN;
void main() {
  float far = distance(cameraPosition, vP);
  float v = vUv2.y;
  // Its foot runs out in tongues.
  if (v < 0.17 * texture2D(uNoise, vec2(vP.z * 0.03, uTime * 0.12)).r * 1.7) discard;
  // Up the face it goes, and over.
  vec2 q = vec2(vP.z * 0.02, v * 0.9 - uTime * 0.55);
  vec4 a = texture2D(uNoise, q);
  vec4 b = texture2D(uNoise, q * 2.7 + 0.31);
  vec3 n = normalize(vN + vec3(a.r - 0.5, a.g - 0.5, b.r - 0.5) * 0.9);
  float top = smoothstep(0.55, 1.0, v) * (1.0 - smoothstep(1.0, 1.02, v));
  vec3 body = mix(uDeep, uShallow, 0.25 + 0.75 * top);
  body += uSunC * top * 0.16 * uDay;
  float streak = smoothstep(0.5, 0.72, texture2D(uNoise, vec2(vP.z * 0.055, v * 0.35 - uTime * 0.4)).r) * 0.6;
  float lip = smoothstep(0.8, 0.97, v + (a.r - 0.5) * 0.3);
  float foot = 1.0 - smoothstep(0.03, 0.2, v + (b.g - 0.5) * 0.2);
  float back = step(1.001, v);
  float foam = clamp(max(max(lip, foot), streak * (1.0 - back)), 0.0, 1.0);
  foam = mix(foam, smoothstep(0.55, 0.75, b.r) * exp(-(v - 1.0) * 3.0), back);
  foam *= 0.75 + 0.25 * b.b;
  gl_FragColor = vec4(light(body, n, foam, far), 1.0);
  ${TAIL}
}`;

export interface Wave {
  mesh: Mesh;
  set(t: number, x: number, mid: number, lean: number, floor: number): void;
  dispose(): void;
}

/** The whole sea coming up the canyon along +x. */
export function makeWave(look: SeaLook, shared: WaterShared): Wave {
  // Its side view, foot to lip, then the sea behind.
  const side: [number, number][] = [
    [15, -4],
    [9, 0.06],
    [4, 0.16],
    [1, 0.32],
    [0, 0.5],
    [1.4, 0.68],
    [4.5, 0.84],
    [9, 0.94],
    [12.5, 0.95],
    [14, 0.89],
    [12, 0.98],
    [5, 1.03],
    [-8, 0.99],
    [-40, 0.9],
    [-120, 0.86],
    [-900, 0.84],
  ];
  const LIP = 9;
  const WIDE = 90;
  const HALF = 105;
  const n = side.length;
  const p = new Float32Array((WIDE + 1) * n * 3);
  const way = new Float32Array((WIDE + 1) * n * 2);
  const index: number[] = [];
  side.forEach(([x, y], j) => {
    for (let i = 0; i <= WIDE; i += 1) {
      const u = (i / WIDE) * 2 - 1;
      const k = j * (WIDE + 1) + i;
      p.set([x, y < 0 ? y : y * WAVE_H, u * HALF], k * 3);
      way.set([u, j <= LIP ? j / LIP : 1 + (j - LIP) / (n - LIP)], k * 2);
      if (i === WIDE || j === n - 1) continue;
      index.push(k, k + WIDE + 1, k + 1, k + 1, k + WIDE + 1, k + WIDE + 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.setAttribute("way", new BufferAttribute(way, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new ShaderMaterial({
    uniforms: {
      ...uniformsOf(look, shared),
      uFront: { value: 0 },
      uMid: { value: [0, 0] },
      uFloor: { value: 0 },
    },
    vertexShader: WAVE_VERT,
    fragmentShader: WAVE_FRAG,
    side: DoubleSide,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  return {
    mesh,
    set(t, x, mid, lean, floor) {
      m.uniforms.uFloor.value = floor;
      m.uniforms.uTime.value = t;
      m.uniforms.uFront.value = x;
      m.uniforms.uMid.value = [mid, lean];
    },
    dispose() {
      g.dispose();
      m.dispose();
    },
  };
}
