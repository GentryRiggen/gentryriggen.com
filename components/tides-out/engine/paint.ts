import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  MeshStandardMaterial,
} from "three";
import type { FinishId, PatternId } from "@/lib/tides-out/cars";
import { FINISH_IDS, PATTERN_IDS } from "@/lib/tides-out/cars";
import { PAINT } from "./cars/kinds";

/**
 * Paint: a car is one shape, and which bits of it are bodywork, trim and
 * glass goes along as a number, so any colours, pattern and finish go on
 * without making it again.
 */
export interface Piece {
  g: BufferGeometry;
  at?: Matrix4;
}
const MARKS = [PAINT.main, PAINT.trim, PAINT.glass].map((c) => new Color(c));

/** Many shapes as one, with `paint`: 0 its own colour, 1 body, 2 trim, 3 glass. */
export function join(pieces: readonly Piece[]): BufferGeometry {
  let n = 0;
  let m = 0;
  for (const { g } of pieces) {
    n += g.attributes.position.count;
    m += g.index?.count ?? g.attributes.position.count;
  }
  const p = new Float32Array(n * 3);
  const q = new Float32Array(n * 3);
  const c = new Float32Array(n * 3);
  const w = new Float32Array(n);
  const index = new Uint32Array(m);
  let v = 0;
  let k = 0;
  for (const { g, at } of pieces) {
    const { position, normal, color } = g.attributes;
    const e = at?.elements;
    for (let i = 0; i < position.count; i += 1) {
      const j = (v + i) * 3;
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const [a, b, d] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
      if (e) {
        p[j] = e[0] * x + e[4] * y + e[8] * z + e[12];
        p[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        p[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        // Turned and scaled evenly, or nearly: good enough for a normal.
        const nx = e[0] * a + e[4] * b + e[8] * d;
        const ny = e[1] * a + e[5] * b + e[9] * d;
        const nz = e[2] * a + e[6] * b + e[10] * d;
        const l = Math.hypot(nx, ny, nz) || 1;
        q[j] = nx / l;
        q[j + 1] = ny / l;
        q[j + 2] = nz / l;
      } else {
        p[j] = x;
        p[j + 1] = y;
        p[j + 2] = z;
        q[j] = a;
        q[j + 1] = b;
        q[j + 2] = d;
      }
      const [r, gr, bl] = [color.getX(i), color.getY(i), color.getZ(i)];
      c[j] = r;
      c[j + 1] = gr;
      c[j + 2] = bl;
      for (let s = 0; s < 3; s += 1) {
        const o = MARKS[s];
        if (
          Math.abs(r - o.r) + Math.abs(gr - o.g) + Math.abs(bl - o.b) <
          0.02
        ) {
          w[v + i] = s + 1;
          break;
        }
      }
    }
    if (g.index)
      for (let i = 0; i < g.index.count; i += 1)
        index[k + i] = g.index.getX(i) + v;
    else for (let i = 0; i < position.count; i += 1) index[k + i] = v + i;
    k += g.index?.count ?? position.count;
    v += position.count;
  }
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(p, 3));
  out.setAttribute("normal", new BufferAttribute(q, 3));
  out.setAttribute("color", new BufferAttribute(c, 3));
  out.setAttribute("paint", new BufferAttribute(w, 1));
  out.setIndex(
    new BufferAttribute(n < 65536 ? new Uint16Array(index) : index, 1)
  );
  out.computeBoundingSphere();
  return out;
}

const HEAD = /* glsl */ `
varying float vPaint;
varying vec3 vPart;
varying vec3 vPartN;
uniform vec3 uA;
uniform vec3 uB;
uniform int uFinish;
uniform int uPattern;
uniform float uShineT;
uniform float uDeep;
vec3 gLit;
float gRough;
float gMetal;

float cell(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float cell2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cell2(i), cell2(i + vec2(1.0, 0.0)), f.x), mix(cell2(i + vec2(0.0, 1.0)), cell2(i + vec2(1.0)), f.x), f.y);
}
vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
float star(vec2 q, float r) {
  float a = atan(q.x, q.y);
  float k = 6.2831853 / 5.0;
  float d = abs(mod(a + k * 0.5, k) - k * 0.5) / (k * 0.5);
  return step(length(q), r * mix(1.0, 0.42, d));
}
/** Where the second colour goes: p is along, up, across; n which way it faces. */
float markings(vec3 p, vec3 n) {
  vec3 a = abs(n);
  // Laid on from the side, from on top or from the front.
  vec2 q = a.y > a.z && a.y > a.x ? p.xz : a.z > a.x ? p.xy : p.zy + vec2(3.0, 0.0);
  if (uPattern == 1) {
    float z = abs(p.z);
    return a.y > 0.35 || a.x > 0.6 ? step(z, 0.62) * (1.0 - step(abs(z - 0.38), 0.07)) : step(abs(q.y - 2.35), 0.16) + step(abs(q.y - 1.95), 0.07);
  }
  if (uPattern == 2) {
    // Licks of it, back from the nose.
    float w = a.y > a.z ? p.z * 1.15 + 5.0 : p.y * 1.5;
    float lick = abs(fract(w * 0.62) - 0.5) * 2.0;
    float reach = 1.2 - 3.9 * pow(1.0 - lick, 1.4) * (0.7 + 0.6 * cell2(vec2(floor(w * 0.62), 3.0))) + 0.35 * sin(p.x * 2.4 + w * 2.0);
    return smoothstep(-0.05, 0.05, p.x - reach);
  }
  if (uPattern == 3) {
    vec2 g = q * 0.72 + vec2(0.5 * step(1.0, mod(floor(q.y * 0.72), 2.0)), 0.0);
    return step(length(fract(g) - 0.5), 0.33);
  }
  if (uPattern == 4) return step(1.0, mod(floor(q.x * 1.15) + floor(q.y * 1.15), 2.0));
  if (uPattern == 5) {
    float s = p.x * 2.5 + 1.8 * (cloud(vec2(p.x * 0.7, p.y * 1.1 + p.z * 0.8)) - 0.5) * 3.0 + p.y * 0.5;
    return step(0.12, sin(s));
  }
  if (uPattern == 6) {
    vec2 g = q * 0.62 + vec2(0.5 * step(1.0, mod(floor(q.y * 0.62), 2.0)), 0.0);
    return star(fract(g) - 0.5, 0.44);
  }
  if (uPattern == 7) {
    // A bolt down each side, and over the top.
    vec2 g = vec2(q.x * 0.34 + 0.5, (q.y - 0.4) * 0.42);
    vec2 f = vec2(fract(g.x) - 0.5, g.y);
    float zig = f.y > 0.5 ? 0.22 - (f.y - 0.5) * 0.7 : 0.12 - (f.y - 0.5) * 0.7 - 0.1;
    float wide = f.y > 0.5 ? 0.13 : 0.02 + 0.22 * max(0.0, f.y);
    return step(abs(f.x - zig + 0.1), wide);
  }
  if (uPattern == 8) return step(0.52, cloud(q * 0.75 + 3.0) * 0.7 + cloud(q * 1.9) * 0.3);
  if (uPattern == 9) {
    // Poured over the top, running down.
    float along = a.x > 0.6 ? p.z : p.x;
    float run = cell2(vec2(floor(along * 1.5), 1.0));
    float r = abs(fract(along * 1.5) - 0.5) * 2.0;
    float low = mix(3.0, 3.0 - 1.9 * run, sqrt(max(0.0, 1.0 - r * r)));
    return max(step(low, p.y), step(0.82, n.y) * step(1.9, p.y));
  }
  return 0.0;
}
`;

export interface Coat {
  a: number;
  b: number;
  finish: FinishId;
  pattern: PatternId;
}

export class Paint {
  readonly material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.45,
    metalness: 0.05,
    envMapIntensity: 1.25,
  });
  private readonly u = {
    uA: { value: new Color() },
    uB: { value: new Color() },
    uFinish: { value: 0 },
    uPattern: { value: 0 },
    uShineT: { value: 0 },
    uDeep: { value: 0 },
  };

  constructor() {
    this.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float paint;\nvarying float vPaint;\nvarying vec3 vPart;\nvarying vec3 vPartN;"
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvPaint = paint;\nvPart = position;\nvPartN = normal;"
        );
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\n${HEAD}`)
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
gLit = vec3(0.0);
gRough = roughness;
gMetal = metalness;
if (vPaint > 2.5) {
  diffuseColor.rgb = vec3(0.012, 0.022, 0.03);
  gRough = 0.05;
  gMetal = 0.2;
} else if (vPaint > 0.5) {
  bool isBody = vPaint < 1.5;
  vec3 c = isBody ? mix(uA, uB, clamp(markings(vPart, normalize(vPartN)), 0.0, 1.0)) : uB;
  gRough = mix(0.24, 0.13, uDeep);
  if (uFinish == 1) gRough = 0.86;
  else if (uFinish == 2) {
    // Tinted mirror.
    gRough = 0.07;
    gMetal = 1.0;
    c = mix(c, vec3(1.0), 0.18) * 1.05;
  } else if (uFinish == 3) {
    vec3 g = floor(vPart * 9.0);
    float one = cell(g);
    float wink = pow(max(0.0, sin(one * 90.0 + dot(normalize(vViewPosition), vec3(37.0, 53.0, 29.0)) + uShineT * 2.0)), 14.0);
    float dotty = smoothstep(0.5, 0.2, length(fract(vPart * 9.0) - 0.5));
    gLit = mix(vec3(1.0), c, 0.3) * wink * dotty * step(0.45, one) * 1.6;
    c = mix(c, c * 1.35 + 0.04, step(0.5, one) * dotty * 0.6);
    gRough = 0.35;
    gMetal = 0.35;
  } else if (uFinish == 4) {
    gLit = c * (0.62 + 0.12 * sin(uShineT * 3.0));
    gRough = 0.5;
  } else if (uFinish == 5) {
    vec3 r = hue(fract(vPart.x * 0.07 + vPart.y * 0.06 - uShineT * 0.16));
    c = isBody ? mix(r * r * 0.92 + 0.03, uB, clamp(markings(vPart, normalize(vPartN)), 0.0, 1.0)) : uB;
    gRough = 0.2;
  }
  diffuseColor.rgb = c;
}`
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor = gRough;"
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "#include <metalnessmap_fragment>\nmetalnessFactor = gMetal;"
        )
        .replace(
          "#include <emissivemap_fragment>",
          /* glsl */ `#include <emissivemap_fragment>
#ifdef USE_ENVMAP
if (uDeep > 0.5 && vPaint > 0.5 && vPaint < 2.5 && uFinish != 1 && uFinish != 2) {
  // Lacquer over the paint: the sky in it, and the dark ground below that.
  vec3 toEye = normalize(vViewPosition);
  vec3 back = inverseTransformDirection(reflect(-toEye, normal), viewMatrix);
  float edge = pow(1.0 - clamp(dot(toEye, normal), 0.0, 1.0), 4.0);
  float sky = smoothstep(-0.1, 0.12, back.y);
  gLit += getIBLRadiance(toEye, normal, 0.06) * (0.045 + 0.6 * edge) * mix(0.05, 1.0, sky);
}
#endif
totalEmissiveRadiance += gLit;`
        );
    };
  }

  set(c: Coat): void {
    this.u.uA.value.set(c.a);
    this.u.uB.value.set(c.b);
    this.u.uFinish.value = FINISH_IDS.indexOf(c.finish);
    this.u.uPattern.value = PATTERN_IDS.indexOf(c.pattern);
  }
  /** Showroom paint: a deeper shine with the sky in it. */
  set isDeep(is: boolean) {
    this.u.uDeep.value = is ? 1 : 0;
  }
  tick(t: number): void {
    this.u.uShineT.value = t;
  }
  dispose(): void {
    this.material.dispose();
  }
}
