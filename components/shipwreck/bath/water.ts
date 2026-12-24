import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  ShaderMaterial,
  Vector3,
  Vector4,
} from "three";
import { outlineAt } from "@/lib/shipwreck/bath/tub";
import type { WaterUniforms } from "./look";

/**
 * The bath's water: little ripples, rings where something touches it, one
 * big wave and the slosh after it. The same sums in the shader (drawn) and
 * in `heightAt` (what floats on it).
 */
const RINGS = 6;
/** How fast a ring spreads (cm/s). */
const RING_CMS = 24;

export class BathWater {
  time = 0;
  /** The big wave: where its crest is (z, cm), its height and its width. */
  readonly wave = new Vector3(-200, 0, 6.5);
  /** The slosh from side to side (cm at the wall). */
  slosh = 0;
  private sloshAmp = 0;
  private sloshT = 0;
  /** x, z, start time, height. */
  readonly rings = Array.from(
    { length: RINGS },
    () => new Vector4(0, 0, -100, 0)
  );
  private next = 0;

  ring(x: number, z: number, height: number): void {
    this.rings[this.next].set(x, z, this.time, height);
    this.next = (this.next + 1) % RINGS;
  }

  startSlosh(height: number): void {
    this.sloshAmp = height;
    this.sloshT = 0;
  }

  step(dt: number): void {
    this.time += dt;
    this.sloshT += dt;
    this.slosh =
      this.sloshAmp *
      Math.exp(-this.sloshT * 0.38) *
      Math.cos(this.sloshT * 3.1);
  }

  /** The water's height over its level at (x, z), cm. */
  heightAt(x: number, z: number): number {
    const t = this.time;
    let h =
      0.2 * Math.sin(x * 0.21 + t * 1.3) +
      0.15 * Math.sin(z * 0.33 - t * 1.1) +
      0.1 * Math.sin((x + z) * 0.4 + t * 1.9);
    h += (this.slosh * z) / 34;
    const w = (z - this.wave.x) / this.wave.z;
    h += this.wave.y * Math.exp(-w * w);
    for (const r of this.rings) {
      const age = t - r.z;
      if (age < 0 || age > 5) continue;
      const d = Math.hypot(x - r.x, z - r.y) - age * RING_CMS;
      h +=
        r.w *
        Math.exp(-age * 1.1) *
        Math.exp(-(d * d) / 30) *
        Math.cos(d * 0.8);
    }
    return h;
  }
}

const HEIGHT_GLSL = /* glsl */ `
uniform float uTime;
uniform vec3 uWave;
uniform float uSlosh;
uniform vec4 uRings[${RINGS}];
float bathHeight(vec2 p) {
  float h = 0.2 * sin(p.x * 0.21 + uTime * 1.3)
    + 0.15 * sin(p.y * 0.33 - uTime * 1.1)
    + 0.1 * sin((p.x + p.y) * 0.4 + uTime * 1.9);
  h += uSlosh * p.y / 34.0;
  float w = (p.y - uWave.x) / uWave.z;
  h += uWave.y * exp(-w * w);
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 r = uRings[i];
    float age = uTime - r.z;
    if (age < 0.0 || age > 5.0) continue;
    float d = distance(p, r.xy) - age * ${RING_CMS.toFixed(1)};
    h += r.w * exp(-age * 1.1) * exp(-d * d / 30.0) * cos(d * 0.8);
  }
  return h;
}`;

export function createWaterMaterial(
  water: BathWater,
  shared: WaterUniforms
): ShaderMaterial & { uniforms: { uSlosh: { value: number } } } {
  return new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDay: shared.uDay,
      uWave: { value: water.wave },
      uSlosh: { value: 0 },
      uRings: { value: water.rings },
      uSun: { value: new Vector3(0.35, 0.8, 0.48).normalize() },
    },
    vertexShader: /* glsl */ `
${HEIGHT_GLSL}
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  w.y += bathHeight(w.xz);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: /* glsl */ `
${HEIGHT_GLSL}
uniform float uDay;
uniform vec3 uSun;
varying vec3 vWorld;
void main() {
  vec2 p = vWorld.xz;
  // Fine ripples on top, drawn only.
  vec2 f = 0.055 * vec2(
    cos(p.x * 1.1 + p.y * 0.7 + uTime * 2.3) + cos(p.x * 1.9 - p.y * 1.3 - uTime * 2.9),
    cos(p.y * 1.2 - p.x * 0.6 - uTime * 2.1) + cos(p.y * 2.1 + p.x * 1.1 + uTime * 2.7));
  float e = 0.4;
  float h = bathHeight(p);
  vec3 n = normalize(vec3(
    h - bathHeight(p + vec2(e, 0.0)) - f.x * e, e,
    h - bathHeight(p + vec2(0.0, e)) - f.y * e));
  vec3 v = normalize(cameraPosition - vWorld);
  float light = 0.12 + 0.88 * uDay;
  bool isUnder = v.y < 0.0;
  if (isUnder) n = -n;
  float facing = clamp(dot(n, v), 0.0, 1.0);
  float fresnel = 0.03 + 0.97 * pow(1.0 - facing, 4.0);
  vec3 r = reflect(-v, n);
  vec3 col;
  float a;
  if (isUnder) {
    // From below: a bright wobbling ceiling.
    col = mix(vec3(0.1, 0.5, 0.56), vec3(0.75, 0.97, 0.97), pow(facing, 0.7)) * light;
    a = mix(0.85, 0.35, facing);
  } else {
    vec3 room = mix(vec3(0.72, 0.9, 0.93), vec3(1.0, 0.99, 0.95), smoothstep(0.0, 0.9, r.y));
    float window = smoothstep(0.965, 0.985, dot(r, uSun));
    col = mix(vec3(0.12, 0.62, 0.68), room, clamp(fresnel * 1.2, 0.0, 1.0)) * light;
    col += window * 1.1 * uDay;
    // The big wave's crest and the steep faces go milky.
    float steep = smoothstep(0.25, 0.75, 1.0 - n.y);
    col = mix(col, vec3(0.93, 1.0, 1.0) * light, steep * 0.75);
    float crest = smoothstep(1.5, 8.0, h);
    col = mix(col, vec3(0.8, 0.98, 1.0) * light, crest * 0.5);
    a = clamp(0.2 + fresnel * 0.75 + window * 0.6 + steep * 0.6 + crest * 0.45, 0.0, 0.94);
  }
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  }) as ShaderMaterial & { uniforms: { uSlosh: { value: number } } };
}

/** A sheet filling the tub's outline (half sizes 1), rings round its middle. */
export function createWaterGeometry(rings = 44, around = 112): BufferGeometry {
  const position: number[] = [0, 0, 0];
  const index: number[] = [];
  for (let i = 1; i <= rings; i += 1)
    for (let k = 0; k < around; k += 1) {
      const [x, z] = outlineAt((k / around) * Math.PI * 2, 1, 1);
      position.push((x * i) / rings, 0, (z * i) / rings);
    }
  const at = (i: number, k: number) =>
    i === 0 ? 0 : 1 + (i - 1) * around + (k % around);
  for (let i = 1; i <= rings; i += 1)
    for (let k = 0; k < around; k += 1) {
      if (i > 1) index.push(at(i - 1, k), at(i - 1, k + 1), at(i, k));
      index.push(at(i - 1, k + 1), at(i, k + 1), at(i, k));
    }
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(position), 3)
  );
  g.setIndex(index);
  return g;
}
