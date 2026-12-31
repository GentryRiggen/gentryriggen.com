import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  MeshPhysicalMaterial,
  Vector3,
  Vector4,
  type Texture,
} from "three";
import type { FinishId, PatternId } from "@/lib/tides-out/cars";
import { FINISH_IDS, PATTERN_IDS } from "@/lib/tides-out/cars";
import { inAir } from "./air";
import { PAINT } from "./cars/kinds";
import { steelOf } from "./models/kit";

/**
 * Paint: a car is one shape, and which bits of it are bodywork, trim and
 * glass goes along as a number, so any colours, pattern and finish go on
 * without making it again.
 */
export interface Piece {
  g: BufferGeometry;
  at?: Matrix4;
}
const MARKS = [
  PAINT.main,
  PAINT.trim,
  PAINT.glass,
  PAINT.rim,
  PAINT.carbon,
  PAINT.chrome,
].map((c) => new Color(c));

/** Many shapes as one, with `paint`: 0 its own colour, 1 body, 2 trim, 3 glass,
 *  4 rims, 5 carbon fibre, 6 chrome. */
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
  const steel = new Float32Array(n);
  const index = new Uint32Array(m);
  let v = 0;
  let k = 0;
  for (const { g, at } of pieces) {
    const { position, normal, color, shine } = g.attributes;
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
      // Flat greys are steel; a Sculpt has said so itself.
      steel[v + i] = shine
        ? shine.getX(i)
        : steelOf(HUE.setRGB(r, gr, bl).getHex());
      for (let s = 0; s < MARKS.length; s += 1) {
        const o = MARKS[s];
        if (
          Math.abs(r - o.r) + Math.abs(gr - o.g) + Math.abs(bl - o.b) <
          0.02
        ) {
          w[v + i] = s + 1;
          steel[v + i] = 0;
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
  out.setAttribute("shine", new BufferAttribute(steel, 1));
  out.setIndex(
    new BufferAttribute(n < 65536 ? new Uint16Array(index) : index, 1)
  );
  out.computeBoundingSphere();
  return out;
}

const HUE = new Color();

const HEAD = /* glsl */ `
varying float vShine;
float gSteel;
float gCoat;
varying float vPaint;
varying vec3 vPart;
varying vec3 vPartN;
uniform vec3 uA;
uniform vec3 uB;
uniform int uFinish;
uniform int uPattern;
uniform float uShineT;
uniform vec3 uC;
uniform vec3 uRim;
uniform vec3 uGlass;
uniform float uGlassMetal;
uniform int uStripe;
/** Sill, waist, where the door's middle is, and where the bonnet's is. */
uniform vec4 uFit;
/** How big the number is on a door (0: none) and the bonnet, and how high. */
uniform vec3 uNum;
uniform sampler2D uNumber;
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
/** Where the third colour goes; below 0, where it goes dark. */
float striped(vec3 p, vec3 n) {
  vec3 a = abs(n);
  bool isSide = a.z > a.y && a.z > a.x;
  float z = abs(p.z);
  float up = (p.y - uFit.x) / max(0.5, uFit.y - uFit.x);
  if (uStripe == 1) return isSide ? 0.0 : step(abs(z - 0.52), 0.36);
  if (uStripe == 2) return isSide ? 0.0 : max(step(abs(p.z + 0.95), 0.42), step(abs(p.z + 0.3), 0.07));
  if (uStripe == 3) return isSide ? max(step(abs(up - 0.42), 0.09), step(abs(up - 0.24), 0.035)) : 0.0;
  if (uStripe == 4) {
    float s = p.x + p.y * 0.7 - uFit.z - 2.2;
    return isSide ? step(0.0, s) * step(s, 2.1) * step(fract(s / 0.7), 0.6) : 0.0;
  }
  if (uStripe == 5) return step(uFit.y, p.y);
  if (uStripe == 6) return step(uFit.y, p.y) * (mod(floor(p.x / 0.62) + floor(p.z / 0.62) + (a.y > 0.6 ? 0.0 : floor(p.y / 0.62)), 2.0) > 0.5 ? 1.0 : -1.0);
  if (uStripe == 7) return step(0.0, p.z);
  return 0.0;
}
/** The number, on both doors and the bonnet, laid on from straight ahead. */
vec4 numbered(vec3 p, vec3 n) {
  vec2 q = vec2(9.0);
  if (abs(n.z) > 0.45) q = vec2((p.x - uFit.z) * sign(n.z), p.y - uNum.z) / uNum.x;
  else if (n.y > 0.72 && abs(p.x - uFit.w) < uNum.y) q = vec2(p.z, p.x - uFit.w) / uNum.y;
  if (abs(q.x) > 1.0 || abs(q.y) > 1.0) return vec4(0.0);
  return texture2D(uNumber, q * 0.5 + 0.5);
}
/** Threads over and under, each patch catching the light its own way. */
float weave(vec3 p, vec3 n) {
  vec3 a = abs(n);
  vec2 q = (a.y > a.z && a.y > a.x ? p.xz : a.z > a.x ? p.xy : p.zy) * 5.0;
  vec2 c = floor(q);
  float over = step(1.0, mod(c.x + c.y, 2.0));
  vec2 f = fract(q) - 0.5;
  float r = over > 0.5 ? f.x : f.y;
  return (0.35 + 0.65 * over) * (1.0 - 2.4 * r * r);
}
`;

export interface Coat {
  a: number;
  b: number;
  finish: FinishId;
  pattern: PatternId;
  c?: number;
  rim?: number;
  stripe?: number;
  glass?: number;
  glassMetal?: number;
}

export class Paint {
  /** Lacquer over paint, as on a real car. */
  readonly material = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  private readonly u = {
    uA: { value: new Color() },
    uB: { value: new Color() },
    uFinish: { value: 0 },
    uPattern: { value: 0 },
    uShineT: { value: 0 },
    uC: { value: new Color() },
    uRim: { value: new Color() },
    uGlass: { value: new Color() },
    uGlassMetal: { value: 0.2 },
    uStripe: { value: 0 },
    uFit: { value: new Vector4(1, 3, 0, 3) },
    uNum: { value: new Vector3() },
    uNumber: { value: null as Texture | null },
    uDeep: { value: 0 },
  };

  constructor() {
    this.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float paint;\nattribute float shine;\nvarying float vShine;\nvarying float vPaint;\nvarying vec3 vPart;\nvarying vec3 vPartN;"
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvShine = shine;\nvPaint = paint;\nvPart = position;\nvPartN = normal;"
        );
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\n${HEAD}`)
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
gLit = vec3(0.0);
gRough = roughness;
gMetal = metalness;
gCoat = 0.0;
gSteel = vPaint < 0.5 ? smoothstep(0.2, 0.4, vShine) : 0.0;
if (vPaint < 0.5) {
  float top = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  // Rubber and black pipe; everything else is moulded, with a bit of a shine.
  gRough = mix(0.72, 0.4, smoothstep(0.02, 0.2, top));
  // Chrome.
  gMetal = gSteel;
  gRough = mix(gRough, 0.11, gSteel);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.93), 0.62), gSteel);
}
vec3 way = normalize(vPartN);
float facing = abs(dot(normalize(vNormal), normalize(vViewPosition)));
if (vPaint > 5.5) {
  diffuseColor.rgb = vec3(0.8, 0.83, 0.87);
  gRough = 0.11;
  gMetal = 1.0;
  gSteel = 1.0;
} else if (vPaint > 4.5) {
  diffuseColor.rgb = vec3(0.012 + 0.05 * weave(vPart, way));
  gRough = 0.4;
  gMetal = 0.2;
  gCoat = 1.0;
} else if (vPaint > 3.5) {
  diffuseColor.rgb = uRim;
  gRough = 0.2;
  gMetal = 0.8;
  gSteel = 0.6;
} else if (vPaint > 2.5) {
  diffuseColor.rgb = uGlass * 0.6;
  gRough = 0.05;
  gMetal = uGlassMetal;
  gCoat = 1.0;
} else if (vPaint > 0.5) {
  bool isBody = vPaint < 1.5;
  vec3 c = isBody ? mix(uA, uB, clamp(markings(vPart, way), 0.0, 1.0)) : uB;
  // A roof or a door in the second paint takes these too.
  bool isAll = uStripe > 2 && uStripe < 7;
  float third = uStripe > 0 && (isBody || isAll) ? striped(vPart, way) : 0.0;
  c = third < 0.0 ? vec3(0.012) : mix(c, uC, third);
  gRough = mix(0.42, 0.3, uDeep);
  gMetal = mix(0.12, 0.2, uDeep);
  gCoat = 1.0;
  if (uFinish == 1) {
    gRough = 0.78;
    gMetal = 0.0;
    gCoat = 0.0;
  }
  else if (uFinish == 2) {
    // Tinted mirror.
    gRough = 0.06;
    gMetal = 1.0;
    gCoat = 0.0;
    gSteel = 1.0;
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
    c = third != 0.0 ? c : isBody ? mix(r * r * 0.92 + 0.03, uB, clamp(markings(vPart, way), 0.0, 1.0)) : uB;
    gRough = 0.2;
  } else if (uFinish == 6) {
    // Metal flake: too fine to see one, enough to sparkle.
    float f = cell(floor(vPart * 34.0));
    c *= 0.82 + 0.5 * f;
    gRough = 0.2 + 0.12 * f;
    gMetal = 0.62;
  } else if (uFinish == 7) {
    // One colour face on, and the other round the edges.
    vec3 other = isBody ? uB : uA;
    float turn = smoothstep(0.86, 0.3, facing);
    c = mix(c, mix(other, vec3(dot(other, vec3(0.33))) * 1.5 + 0.08, 0.15) * 1.25, turn * 0.92);
    gRough = 0.16;
    gMetal = 0.45;
  } else if (uFinish == 8) {
    // Sweets: deep, and brighter where the light goes straight in.
    c = pow(c, vec3(1.35)) * (0.5 + 1.25 * pow(facing, 1.5));
    gRough = 0.08;
    gMetal = 0.55;
  } else if (uFinish == 9) {
    // Satin.
    gRough = 0.46;
    gMetal = 0.42;
    gCoat = 0.12;
  } else if (uFinish == 10) {
    // The weave, with a breath of the colour in it.
    float w = weave(vPart, way);
    if (isBody && third == 0.0) c = mix(vec3(0.02), c, 0.16) * (0.35 + 1.5 * w) + 0.012 * w;
    gRough = 0.2;
    gMetal = 0.3;
  } else if (uFinish == 11) {
    if (isBody && third == 0.0) c = mix(vec3(1.0, 0.56, 0.12), c, 0.1 + 0.55 * clamp(markings(vPart, way), 0.0, 1.0));
    gRough = 0.14;
    gMetal = isBody ? 1.0 : 0.6;
    gSteel = gMetal;
    gCoat = 0.0;
  }
  if (uNum.x > 0.0) {
    vec4 num = numbered(vPart, way);
    c = mix(c, num.rgb, num.a);
    if (num.a > 0.5) {
      gMetal *= 0.2;
      gSteel = 0.0;
    }
    gLit *= 1.0 - num.a;
  }
  // Deep: full light on it is bright, not pale.
  diffuseColor.rgb = pow(c, vec3(1.22)) * 0.92;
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
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gLit;"
        )
        .replace(
          "#include <lights_physical_fragment>",
          "#include <lights_physical_fragment>\nmaterial.clearcoat *= gCoat;"
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
// Chrome shows the sun as a line, not as a lamp.
reflectedLight.directSpecular *= 1.0 - 0.72 * gSteel;`
        )
        .replace(
          "#include <lights_fragment_maps>",
          `#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
radiance *= 1.0 + 0.5 * gSteel;
#ifdef USE_CLEARCOAT
clearcoatRadiance *= 0.75;
#endif
#endif`
        );
      inAir(s);
    };
  }

  set(c: Coat): void {
    this.u.uA.value.set(c.a);
    this.u.uB.value.set(c.b);
    this.u.uFinish.value = FINISH_IDS.indexOf(c.finish);
    this.u.uPattern.value = PATTERN_IDS.indexOf(c.pattern);
    this.u.uC.value.set(c.c ?? 0xffffff);
    this.u.uRim.value.set(c.rim ?? 0xaeb8c0);
    this.u.uGlass.value.set(c.glass ?? 0x1c2830);
    this.u.uGlassMetal.value = c.glassMetal ?? 0.2;
    this.u.uStripe.value = c.stripe ?? 0;
  }
  /** Where on this car a stripe and a number go. */
  fit(sill: number, waist: number, door: number, bonnet: number): void {
    this.u.uFit.value.set(sill, waist, door, bonnet);
  }
  number(
    picture: Texture | null,
    side: number,
    top: number,
    high: number
  ): void {
    this.u.uNumber.value = picture;
    this.u.uNum.value.set(picture ? side : 0, picture ? top : 0, high);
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
