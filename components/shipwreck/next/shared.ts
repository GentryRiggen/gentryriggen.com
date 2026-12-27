import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  RGBAFormat,
  RepeatWrapping,
  Vector3,
  Vector4,
} from "three";

/**
 * What every shader of the new night shares: one light model. The ship is
 * the only lamp on a moonless sea, so the sea, the foam, the steam, the
 * people, the ice and the haze all ask the same function how much of her
 * light reaches them (`envLight`). A rocket's burst adds to it.
 */

/** A small seeded generator, so every run looks the same. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export function smooth(a: number, b: number, v: number): number {
  const u = clamp01((v - a) / (b - a));
  return u * u * (3 - 2 * u);
}

/** The deck edge's rise over its lowest point (as the hull's sheer). */
export function sheerAt(x: number): number {
  const u = x >= -10 ? (x + 10) / 139.54 : (-10 - x) / 119.54;
  return (x >= -10 ? 3.4 : 1.2) * u * u;
}

/** Tiling fractal noise: r, g, b three independent fields, a fine grain. */
function noiseTexture(size = 256): DataTexture {
  const data = new Uint8Array(size * size * 4);
  const rand = seeded(7);
  for (let c = 0; c < 4; c += 1) {
    const sum = new Float32Array(size * size);
    let amp = 1;
    let total = 0;
    for (let cells = c === 3 ? 32 : 4; cells <= 128; cells *= 2) {
      const grid = Float32Array.from({ length: cells * cells }, rand);
      for (let y = 0; y < size; y += 1)
        for (let x = 0; x < size; x += 1) {
          const fx = (x / size) * cells;
          const fy = (y / size) * cells;
          const x0 = Math.floor(fx);
          const y0 = Math.floor(fy);
          let u = fx - x0;
          let v = fy - y0;
          u = u * u * (3 - 2 * u);
          v = v * v * (3 - 2 * v);
          const at = (i: number, j: number) =>
            grid[(j % cells) * cells + (i % cells)];
          sum[y * size + x] +=
            amp *
            mix(
              mix(at(x0, y0), at(x0 + 1, y0), u),
              mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), u),
              v
            );
        }
      total += amp;
      amp *= 0.55;
    }
    for (let i = 0; i < sum.length; i += 1) {
      const n = clamp01((sum[i] / total - 0.5) * 1.9 + 0.5);
      data[i * 4 + c] = Math.round(n * 255);
    }
  }
  const t = new DataTexture(data, size, size, RGBAFormat);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export interface SharedUniforms {
  uTime: { value: number };
  /** Her electric light, 0..1, with the flicker already in it. */
  uPower: { value: number };
  /** World to ship frame, of the half that carries the light. */
  uShipInv: { value: Matrix4 };
  /** x range of the lit superstructure (it shrinks as she goes under). */
  uLit: { value: Vector4 };
  uFlashPos: { value: Vector3 };
  uFlash: { value: Color };
  /** Glow in the tear: its place, and strength in w. */
  uTear: { value: Vector4 };
  uNight: { value: Color };
  /** First light, 0..1: the film's last shot. */
  uDawn: { value: number };
  /** 1 while the mirror image is drawn: nothing under the sea shows. */
  uMirror: { value: number };
  /** The submersible's lamp (from the camera), only in the deep. */
  uSub: { value: number };
  uNoise: { value: DataTexture };
}

export function createShared(): SharedUniforms {
  return {
    uTime: { value: 0 },
    uPower: { value: 1 },
    uShipInv: { value: new Matrix4() },
    uLit: { value: new Vector4(-80, 72, 0, 0) },
    uFlashPos: { value: new Vector3() },
    uFlash: { value: new Color(0, 0, 0) },
    uTear: { value: new Vector4(0, -9999, 0, 0) },
    uNight: { value: new Color(0.012, 0.02, 0.036) },
    uDawn: { value: 0 },
    uMirror: { value: 0 },
    uSub: { value: 0 },
    uNoise: { value: noiseTexture() },
  };
}

/** Declarations and the light model (needs `cameraPosition`). */
export const LIGHT_GLSL = /* glsl */ `
uniform float uTime;
uniform float uPower;
uniform mat4 uShipInv;
uniform vec4 uLit;
uniform vec3 uFlashPos;
uniform vec3 uFlash;
uniform vec4 uTear;
uniform vec3 uNight;
uniform float uDawn;
uniform float uMirror;
uniform float uSub;
uniform sampler2D uNoise;
const vec3 LAMP = vec3(1.0, 0.62, 0.31);
const vec3 SEA_EXT = vec3(0.105, 0.034, 0.03);

// Her light at a point outside her: the lit houses as one long lamp.
vec3 shipGlow(vec3 w) {
  vec3 p = (uShipInv * vec4(w, 1.0)).xyz;
  vec3 q = vec3(clamp(p.x, uLit.x, uLit.y), clamp(p.y, 14.0, 29.0), clamp(p.z, -13.0, 13.0));
  float d = length(p - q);
  // A long lamp falls off as 1/d near, 1/d^2 far.
  float e = 1.0 / (1.0 + d * 0.11 + d * d * 0.0042);
  return LAMP * uPower * e;
}
vec3 flashLight(vec3 w) {
  vec3 d = uFlashPos - w;
  return uFlash / (1.0 + dot(d, d) * 0.00006);
}
vec3 tearLight(vec3 w) {
  vec3 d = uTear.xyz - w;
  return vec3(1.0, 0.42, 0.13) * uTear.w / (1.0 + dot(d, d) * 0.006);
}
vec3 envLight(vec3 w) {
  return uNight + shipGlow(w) + flashLight(w) + tearLight(w);
}
// How much sea lies between the eye and a point.
float seaPath(vec3 w) {
  vec3 v = cameraPosition - w;
  float dist = length(v);
  float a = min(w.y, 0.0);
  float b = min(cameraPosition.y, 0.0);
  if (a == 0.0 && b == 0.0) return 0.0;
  if (a < 0.0 && b < 0.0) return dist;
  return dist * abs(a - b) / max(abs(v.y), 0.001);
}
vec3 seaColour(vec3 w) {
  vec3 near = vec3(0.0010, 0.0052, 0.0075);
  // Lamplight scattered in the water round her: green, not gold.
  vec3 g = shipGlow(w) * vec3(0.010, 0.060, 0.058) + flashLight(w) * vec3(0.004, 0.012, 0.014);
  return near * smoothstep(-900.0, 0.0, min(w.y, 0.0)) + g;
}
vec3 throughSea(vec3 c, vec3 w) {
  // The mirror's eye is under the sea, but its light never went there.
  if (uMirror > 0.5) return c;
  float path = seaPath(w);
  if (path <= 0.0) return c;
  vec3 k = exp(-SEA_EXT * path * (uSub > 0.0 ? 0.06 : cameraPosition.y < 0.0 ? 0.27 : 1.0));
  vec3 mid = mix(w, cameraPosition, cameraPosition.y < 0.0 ? 0.35 : 0.0);
  return c * k + seaColour(mid) * (1.0 - k.y);
}
`;
