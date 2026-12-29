import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DataTexture,
  DataUtils,
  DoubleSide,
  Group,
  HalfFloatType,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Quaternion,
  RedFormat,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import {
  dipAt,
  FLOOR_Y,
  HOLE_R,
  WHIRL_R,
  type UnplugRun,
} from "@/lib/shipwreck/unplug/run";
import { dice, type SeabedVisit } from "@/lib/shipwreck/unplug/finds";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Painter } from "../bath/paint";

/**
 * The sea and what is under it: a bowl of sand with a plug hole in the
 * middle and mountains round it, water that spins down to it, and the sky.
 * `heightAt` and `groundAt` are the same sums the shaders draw.
 */

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = smooth(0, 1, x - i);
  const v = smooth(0, 1, z - j);
  return lerp(
    lerp(hash(i, j), hash(i + 1, j), u),
    lerp(hash(i, j + 1), hash(i + 1, j + 1), u),
    v
  );
}
const fbm = (x: number, z: number) =>
  0.5 * noise(x, z) +
  0.27 * noise(x * 2.1 + 5, z * 2.1) +
  0.15 * noise(x * 4.3, z * 4.3 + 9) +
  0.08 * noise(x * 8.9 + 2, z * 8.9);

/** The sea bed's height. */
export function groundAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < HOLE_R - 0.4) return FLOOR_Y - 70;
  const plain = 1.6 * (noise(x / 21, z / 21) - 0.5) * smooth(20, 45, r);
  const dunes = 15 * (fbm(x / 74, z / 74) - 0.45) * smooth(120, 230, r);
  const peaks = fbm(x / 210 + 3, z / 210 + 7);
  const crag = 1 - Math.abs(2 * fbm(x / 95 + 11, z / 95) - 1);
  const walls =
    smooth(185, 560, r) * (62 + 95 * (peaks - 0.28) + 34 * (crag - 0.6));
  return (
    FLOOR_Y +
    9 * smooth(22, 175, r) +
    plain +
    dunes +
    walls +
    smooth(900, 1700, r) * -60
  );
}

const HAZE = new Color(0x9cc6e2);
const DEEP = new Color(0x0c4a5e);
export const SUN = new Vector3(0.52, 0.62, 0.42).normalize();

const NOISE_GLSL = /* glsl */ `
float uHash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
float uNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(uHash(i), uHash(i + vec2(1.0, 0.0)), u.x),
             mix(uHash(i + vec2(0.0, 1.0)), uHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float uFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * uNoise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}`;

/** The sea bed as a texture, so the water knows how deep it is. */
const MAP_HALF = 700;
const MAP_N = 256;
function groundMap(): DataTexture {
  const data = new Uint16Array(MAP_N * MAP_N);
  for (let j = 0; j < MAP_N; j += 1)
    for (let i = 0; i < MAP_N; i += 1)
      data[j * MAP_N + i] = DataUtils.toHalfFloat(
        groundAt(
          ((i + 0.5) / MAP_N - 0.5) * 2 * MAP_HALF,
          ((j + 0.5) / MAP_N - 0.5) * 2 * MAP_HALF
        )
      );
  const t = new DataTexture(data, MAP_N, MAP_N, RedFormat, HalfFloatType);
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Rings round the middle, `around` points each. */
function rings(
  radii: readonly number[],
  around: number,
  height: (x: number, z: number) => number
): BufferGeometry {
  const p: number[] = [0, height(0, 0), 0];
  const index: number[] = [];
  const at = (i: number, k: number) => 1 + i * around + (k % around);
  radii.forEach((r, i) => {
    for (let k = 0; k < around; k += 1) {
      const a = (k / around) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      p.push(x, height(x, z), z);
      if (i === 0) index.push(0, at(0, k + 1), at(0, k));
      else
        index.push(
          at(i - 1, k),
          at(i, k + 1),
          at(i, k),
          at(i - 1, k),
          at(i - 1, k + 1),
          at(i, k + 1)
        );
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(index);
  return g;
}
function spread(from: number, to: number, grow: number, step: number) {
  const out: number[] = [];
  let r = from;
  let s = step;
  while (r < to) {
    out.push(r);
    r += s;
    s *= grow;
  }
  out.push(to);
  return out;
}

export const UNPLUG_WATER_GLSL = {
  vertex: /* glsl */ `
uniform float uTime;
uniform float uLevel;
uniform float uWhirl;
varying vec3 vP;
varying float vDip;
float dip(float r) {
  float deep = max(0.0, uLevel - (${FLOOR_Y.toFixed(1)}) + 12.0) * uWhirl;
  float u = r / ${WHIRL_R.toFixed(1)};
  return deep / max(1.0 + u * u * 1.4 + u * 0.8, 1.0);
}
float chop(vec2 p) {
  return 0.8 * sin(p.x * 0.055 + uTime * 0.9) + 0.55 * sin(p.y * 0.08 - uTime * 1.1)
    + 0.35 * sin((p.x + p.y) * 0.13 + uTime * 1.6);
}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float r = length(w.xz);
  vDip = dip(r);
  w.y = uLevel - vDip + chop(w.xz) * exp(-r / 900.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragment: /* glsl */ `
uniform float uTime;
uniform float uLevel;
uniform float uWhirl;
uniform sampler2D uGround;
uniform vec3 uSun;
uniform vec3 uHaze;
varying vec3 vP;
varying float vDip;
${NOISE_GLSL}
void main() {
  vec2 p = vP.xz;
  float r = max(length(p), 0.01);
  vec3 toEye = cameraPosition - vP;
  float dist = max(length(toEye), 0.01);
  vec3 v = toEye / max(dist, 0.01);
  // The mesh's own slope, and little ripples on it.
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
  if (n.y < 0.0) n = -n;
  float near = exp(-dist / 420.0);
  vec2 q = p * 0.16;
  float e1 = uFbm(q + uTime * vec2(0.35, 0.2));
  float ex = uFbm(q + vec2(0.35, 0.0) + uTime * vec2(0.35, 0.2));
  float ez = uFbm(q + vec2(0.0, 0.35) + uTime * vec2(0.35, 0.2));
  n = normalize(n + vec3(e1 - ex, 0.0, e1 - ez) * (0.35 + 1.1 * near));
  float ground = texture2D(uGround, p / ${(MAP_HALF * 2).toFixed(1)} + 0.5).r;
  float inMap = 1.0 - smoothstep(${(MAP_HALF * 0.8).toFixed(1)}, ${(MAP_HALF * 0.98).toFixed(1)}, max(abs(p.x), abs(p.y)));
  float depth = mix(90.0, max(vP.y - ground, 0.0), inMap);

  if (v.y < 0.0 && cameraPosition.y < uLevel - 2.0) {
    // From below: a bright, wobbling ceiling.
    float up = clamp(-v.y, 0.0, 1.0);
    vec3 c = mix(vec3(0.03, 0.24, 0.32), vec3(0.62, 0.92, 0.95), pow(max(up, 0.0), 2.2) * (0.55 + 0.75 * e1));
    c = mix(c, vec3(0.03, 0.2, 0.27), 1.0 - exp(-dist * 0.0055));
    gl_FragColor = vec4(c, 0.96);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  float facing = clamp(dot(n, v), 0.0, 1.0);
  float fres = 0.03 + 0.97 * pow(max(1.0 - facing, 0.0), 4.5);
  vec3 body = mix(vec3(0.05, 0.42, 0.44), vec3(0.004, 0.085, 0.17), smoothstep(1.0, 58.0, depth));
  // Light coming through the whirlpool's wall.
  body = mix(body, vec3(0.05, 0.42, 0.45), clamp(vDip / 90.0, 0.0, 1.0) * 0.6);
  vec3 ref = reflect(-v, n);
  vec3 sky = mix(uHaze, vec3(0.30, 0.55, 0.82), smoothstep(0.0, 0.6, ref.y));
  vec3 c = mix(body, sky, clamp(fres, 0.0, 1.0) * 0.6);
  float glint = pow(max(dot(ref, uSun), 0.0), 220.0);
  c += vec3(1.0, 0.93, 0.78) * glint * 2.2;

  // Foam: the shore, and arms of it winding into the hole.
  float lace = uFbm(p * 0.22 + vec2(uTime * 0.12, 0.0));
  float shore = (1.0 - smoothstep(0.0, 2.4, depth)) * smoothstep(0.28, 0.5, lace + 0.12);
  float a = atan(p.y, p.x);
  float l = log(max(r, 1.0));
  float spin = uTime * (1.1 + 0.4 * uWhirl);
  float cs = cos(-spin * 0.45);
  float sn = sin(-spin * 0.45);
  vec2 turned = mat2(cs, -sn, sn, cs) * p;
  float rag = uFbm(turned * 0.13);
  float arms = 0.5 + 0.5 * sin(3.0 * (a + 2.6 * l) - spin * 2.2 + rag * 5.0);
  float fine = 0.5 + 0.5 * sin(8.0 * (a + 3.4 * l) - spin * 5.0 + rag * 9.0);
  float ring = uWhirl * exp(-r / 95.0);
  float foam = ring * (smoothstep(0.62, 0.98, arms) * 0.75 + smoothstep(0.7, 1.0, fine) * 0.55) * smoothstep(0.25, 0.6, rag + 0.1);
  foam += uWhirl * (1.0 - smoothstep(6.0, 24.0, r)) * (0.35 + 0.65 * fine);
  foam = clamp(max(foam, shore * 0.9), 0.0, 1.0);
  c = mix(c, vec3(0.94, 0.985, 0.98), foam);

  float path = depth / max(abs(v.y), 0.22);
  float alpha = clamp(0.34 + path / 46.0 + fres * 0.6, 0.0, 0.985);
  alpha = max(max(alpha, foam), clamp(vDip / 60.0, 0.0, 0.93));
  float far = 1.0 - exp(-dist * 0.00085);
  c = mix(c, uHaze, far);
  alpha = max(alpha, far);
  gl_FragColor = vec4(c, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  sky: /* glsl */ `
uniform float uTime;
uniform vec3 uHaze;
uniform vec3 uSun;
uniform float uUnder;
varying vec3 vP;
${NOISE_GLSL}
void main() {
  vec3 d = normalize(vP);
  float h = max(d.y, 0.0);
  vec3 c = mix(uHaze, vec3(0.20, 0.47, 0.82), smoothstep(0.0, 0.38, h));
  c = mix(c, vec3(0.05, 0.22, 0.55), smoothstep(0.3, 1.0, h));
  float s = max(dot(d, uSun), 0.0);
  c += vec3(1.0, 0.88, 0.62) * (pow(max(s, 0.0), 24.0) * 0.22 + pow(max(s, 0.0), 900.0) * 3.0);
  vec2 q = d.xz / max(d.y + 0.14, 0.1) * 1.3 + vec2(uTime * 0.008, 0.0);
  float cl = uFbm(q) * 0.65 + uFbm(q * 2.7 + 4.0) * 0.35;
  float cover = smoothstep(0.47, 0.70, cl) * smoothstep(0.015, 0.14, d.y);
  vec3 cloud = mix(vec3(0.74, 0.81, 0.88), vec3(1.0, 0.99, 0.97), 1.0 - smoothstep(0.45, 0.75, cl - 0.06 * d.y));
  c = mix(c, cloud, cover * 0.88);
  c = mix(c, vec3(0.03, 0.2, 0.27), uUnder);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  /** Goes into the sea bed's own (standard) material. */
  bed: /* glsl */ `
  {
    vec2 bp = vBed.xz;
    float br = length(bp);
    float grain = uNoise(bp * 2.6) * 0.6 + uNoise(bp * 7.0) * 0.4;
    float big = uFbm(bp * 0.028);
    float steep = 1.0 - clamp(vBedUp, 0.0, 1.0);
    float ripple = sin((bp.x + 0.35 * bp.y) * 1.25 + 5.0 * uFbm(bp * 0.07)) * 0.5 + 0.5;
    vec3 sand = mix(vec3(0.19, 0.135, 0.08), vec3(0.37, 0.275, 0.165), big);
    sand *= 0.80 + 0.22 * grain + 0.13 * ripple * (1.0 - smoothstep(60.0, 260.0, distance(cameraPosition, vBed)));
    vec3 stone = mix(vec3(0.075, 0.07, 0.07), vec3(0.21, 0.18, 0.155), uFbm(bp * 0.11 + vBed.y * 0.06));
    stone *= 0.75 + 0.5 * uNoise(vec2(vBed.y * 0.55, big * 8.0));
    vec3 bed = mix(sand, stone, smoothstep(0.10, 0.30, steep + (big - 0.5) * 0.12));
    // Weed and coral growing over it, more of it higher up.
    float grow = smoothstep(0.52, 0.72, uFbm(bp * 0.05 + 21.0)) * smoothstep(60.0, 150.0, br);
    vec3 life = mix(vec3(0.12, 0.24, 0.12), vec3(0.42, 0.14, 0.16), smoothstep(0.4, 0.65, uFbm(bp * 0.021 + 3.0)));
    bed = mix(bed, life, grow * 0.62 * (0.5 + 0.5 * grain));
    // Above the old waterline it is an island, green on top.
    bed = mix(bed, vec3(0.16, 0.27, 0.09) * (0.8 + 0.4 * grain), smoothstep(5.0, 12.0, vBed.y + 4.0 * grain));
    bed *= mix(0.12, 1.0, smoothstep(${(HOLE_R - 1).toFixed(1)}, ${(HOLE_R + 9).toFixed(1)}, br));
    float under = uLevel - vBed.y;
    if (under > 0.0) {
      vec2 cp = bp * 0.13;
      float ca = uNoise(cp + uTime * 0.35) + uNoise(cp * 1.7 - uTime * 0.28);
      float light = pow(max(1.0 - abs(ca - 1.0) * 1.7, 0.0), 5.0);
      bed *= mix(vec3(1.0), vec3(0.30, 0.72, 0.80), clamp(under / 45.0, 0.25, 1.0));
      bed += vec3(0.20, 0.34, 0.32) * light * exp(-under * 0.012);
    } else {
      float lace = uFbm(bp * 0.3);
      bed = mix(bed, vec3(0.9, 0.95, 0.94), (1.0 - smoothstep(0.0, 1.6, -under)) * smoothstep(0.35, 0.6, lace) * 0.8);
    }
    diffuseColor.rgb = bed;
    vWet = (1.0 - smoothstep(0.0, 5.0, vBed.y)) * smoothstep(0.36, 0.62, uFbm(bp * 0.045 + 13.0)) * (1.0 - smoothstep(0.05, 0.16, steep));
  }`,
};

export interface UnplugWorld {
  group: Group;
  time: number;
  haze: Color;
  deep: Color;
  /** The sea's top at a place. */
  heightAt(x: number, z: number): number;
  update(run: UnplugRun, dt: number, isUnder: boolean, t: number): void;
  /** This visit's rocks, coral and weed, kept clear of what is hidden. */
  lay(visit: SeabedVisit): void;
  /** The sea bed as it is drawn (its triangles, not the sums), to drive on. */
  roadAt(x: number, z: number): number;
  /** This visit's rocks: where, and how big. */
  rocks: { x: number; z: number; r: number }[];
  dispose(): void;
}

const KELP_GLSL = /* glsl */ `
  #include <begin_vertex>
  {
    vec4 root = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float tall = position.y;
    float wet = clamp((uLevel - root.y) / 14.0, 0.0, 1.0);
    // With no water to hold it up it flops down flat.
    transformed.y = tall * mix(0.10, 1.0, wet);
    transformed.x += tall * (1.0 - wet) * 0.75 + wet * 0.09 * tall * sin(uTime * 1.3 + root.x + tall * 0.7);
    transformed.z += wet * 0.07 * tall * cos(uTime * 1.1 + root.z + tall * 0.6);
  }`;

function kelpGeometry(): BufferGeometry {
  const p = new Painter();
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const tall = 7 + 5 * hash(i, 3);
    const g = new ConeGeometry(0.75, tall, 4, 7).translate(0, tall / 2, 0);
    const at = g.getAttribute("position");
    for (let k = 0; k < at.count; k += 1) {
      const y = at.getY(k);
      at.setX(k, at.getX(k) + 0.6 * Math.sin(y * 0.9 + i));
      at.setZ(k, at.getZ(k) * 0.25);
    }
    g.computeVertexNormals();
    p.add(
      g,
      [0x4f6b1f, 0x6d7a24, 0x3d5a24, 0x7a6a22][i % 4],
      [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3],
      [1, 1, 1],
      [0, a, 0]
    );
  }
  return p.geometry();
}

function coralGeometry(kind: number): BufferGeometry {
  const p = new Painter();
  if (kind === 0) {
    // Branches.
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4;
      const tall = 2.4 + 2.6 * hash(i, 1);
      p.add(
        new ConeGeometry(0.42, tall, 6).translate(0, tall / 2, 0),
        0xffffff,
        [0, 0, 0],
        [1, 1, 1],
        [Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65]
      );
    }
  } else if (kind === 1) {
    // A brain.
    const g = new SphereGeometry(2.2, 18, 12);
    const at = g.getAttribute("position");
    for (let k = 0; k < at.count; k += 1) {
      const f =
        1 +
        0.05 *
          Math.sin(at.getX(k) * 4 + 2 * Math.sin(at.getZ(k) * 2.4)) *
          Math.cos(at.getY(k) * 3);
      at.setXYZ(k, at.getX(k) * f, at.getY(k) * f * 0.8, at.getZ(k) * f);
    }
    g.computeVertexNormals();
    p.add(g, 0xffffff, [0, 0.7, 0]);
  } else {
    // A starfish.
    for (let i = 0; i < 5; i += 1)
      p.add(
        new ConeGeometry(0.75, 2.6, 6).translate(0, 1.3, 0),
        0xffffff,
        [0, 0.25, 0],
        [1, 1, 0.4],
        [Math.PI / 2, 0, (i / 5) * Math.PI * 2]
      );
  }
  return p.geometry();
}

function rockGeometry(): BufferGeometry {
  // Joined up, so it is smooth and not all facets.
  const raw = new IcosahedronGeometry(1, 3);
  raw.deleteAttribute("normal");
  raw.deleteAttribute("uv");
  const g = mergeVertices(raw, 1e-3);
  raw.dispose();
  const at = g.getAttribute("position");
  for (let k = 0; k < at.count; k += 1) {
    const [x, y, z] = [at.getX(k), at.getY(k), at.getZ(k)];
    const f = 0.72 + 0.5 * fbm(x * 1.6 + 4 + y, z * 1.6 + y * 1.3 + 8);
    at.setXYZ(k, x * f, y * f * 0.75, z * f);
  }
  g.computeVertexNormals();
  return g;
}

const CORALS = [0xb8502e, 0x97304c, 0xb37d2a, 0x6b4079, 0xb89a86, 0x33716a];

export function createWorld(): UnplugWorld {
  const group = new Group();
  const uTime = { value: 0 };
  const uLevel = { value: 0 };
  const uWhirl = { value: 0 };
  const uUnder = { value: 0 };
  const uSun = { value: SUN };
  const uHaze = { value: HAZE };
  const bin: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => {
    bin.push(x);
    return x;
  };

  const sky = new Mesh(
    keep(new SphereGeometry(3600, 32, 20)),
    keep(
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms: { uTime, uHaze, uSun, uUnder },
        vertexShader: `varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: UNPLUG_WATER_GLSL.sky,
      })
    )
  );
  sky.renderOrder = -2;
  sky.frustumCulled = false;

  const radii = [
    4,
    10,
    HOLE_R - 0.5,
    ...spread(HOLE_R, 230, 1.022, 1.6),
    ...spread(236, 1800, 1.055, 7),
  ];
  const AROUND = 200;
  const bedG = keep(rings(radii, AROUND, groundAt));
  const bedAt = bedG.getAttribute("position");
  bedG.computeVertexNormals();
  const bedM = keep(new MeshStandardMaterial({ roughness: 0.95 }));
  bedM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime, uLevel });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vBed;\nvarying float vBedUp;"
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvBed = position;\nvBedUp = normal.y;"
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
uniform float uLevel;
varying vec3 vBed;
varying float vBedUp;
${NOISE_GLSL}`
      )
      .replace(
        "#include <color_fragment>",
        `float vWet = 0.0;\n${UNPLUG_WATER_GLSL.bed}`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, vWet);\ndiffuseColor.rgb *= mix(1.0, 0.45, vWet);"
      );
  };
  const bed = new Mesh(bedG, bedM);
  bed.receiveShadow = true;

  const map = keep(groundMap());
  const water = new Mesh(
    keep(
      rings(
        [
          ...spread(1.5, 60, 1.05, 1.2),
          ...spread(64, 420, 1.02, 4.2),
          ...spread(440, 3500, 1.3, 30),
        ],
        132,
        () => 0
      )
    ),
    keep(
      new ShaderMaterial({
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime,
          uLevel,
          uWhirl,
          uSun,
          uHaze,
          uGround: { value: map },
        },
        vertexShader: UNPLUG_WATER_GLSL.vertex,
        fragmentShader: UNPLUG_WATER_GLSL.fragment,
      })
    )
  );
  water.renderOrder = 3;
  water.frustumCulled = false;

  // The plug hole's rim: a real bath's, only much bigger.
  const chrome = keep(
    new MeshStandardMaterial({
      color: 0xd9dfe4,
      metalness: 0.95,
      roughness: 0.22,
    })
  );
  const rim = new Mesh(
    keep(new TorusGeometry(HOLE_R + 1.6, 1.9, 14, 72)),
    chrome
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = FLOOR_Y + 0.7;
  rim.scale.z = 0.7;
  rim.receiveShadow = true;
  group.add(sky, bed, water, rim);

  const kelpM = keep(
    new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  );
  kelpM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime, uLevel });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uTime;\nuniform float uLevel;"
      )
      .replace("#include <begin_vertex>", KELP_GLSL);
  };
  const plain = keep(new MeshStandardMaterial({ roughness: 0.85 }));
  const COUNT = { kelp: 90, rock: 120, coral: 60 };
  const kelp = new InstancedMesh(keep(kelpGeometry()), kelpM, COUNT.kelp);
  const rocks = new InstancedMesh(keep(rockGeometry()), plain, COUNT.rock);
  const corals = [0, 1, 2].map(
    (k) => new InstancedMesh(keep(coralGeometry(k)), plain, COUNT.coral)
  );
  for (const m of [kelp, rocks, ...corals]) {
    m.frustumCulled = false;
    m.castShadow = m !== kelp;
    m.receiveShadow = true;
    keep(m);
    group.add(m);
  }

  const world: UnplugWorld = {
    group,
    rocks: [],
    roadAt(x, z) {
      const r = Math.hypot(x, z);
      if (r < HOLE_R || r > 1700) return groundAt(x, z);
      let i = 1;
      let j = radii.length - 1;
      while (j - i > 1) {
        const mid = (i + j) >> 1;
        if (radii[mid] <= r) i = mid;
        else j = mid;
      }
      const u = (r - radii[i]) / (radii[i + 1] - radii[i]);
      const turn = ((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * AROUND;
      const k = Math.floor(turn);
      const w = turn - k;
      const y = (ring: number, a: number) =>
        bedAt.getY(1 + ring * AROUND + (a % AROUND));
      return lerp(
        lerp(y(i, k), y(i, k + 1), w),
        lerp(y(i + 1, k), y(i + 1, k + 1), w),
        u
      );
    },
    time: 0,
    haze: HAZE,
    deep: DEEP,
    heightAt(x, z) {
      const r = Math.hypot(x, z);
      const t = uTime.value;
      return (
        uLevel.value -
        dipAt(uLevel.value, uWhirl.value, r) +
        (0.8 * Math.sin(x * 0.055 + t * 0.9) +
          0.55 * Math.sin(z * 0.08 - t * 1.1) +
          0.35 * Math.sin((x + z) * 0.13 + t * 1.6)) *
          Math.exp(-r / 900)
      );
    },
    update(run, _dt, isUnder, t) {
      uTime.value = t;
      uLevel.value = run.level;
      uWhirl.value = run.whirl;
      uUnder.value = isUnder ? 1 : 0;
      water.visible = run.level > FLOOR_Y - 14;
    },
    lay(visit) {
      const roll = dice(visit.things[0].angle / 7 + 0.03);
      const clear = [...visit.things, ...visit.escapes].map((s) => [
        Math.cos(s.angle) * s.r,
        Math.sin(s.angle) * s.r,
        s.r > 80 ? 24 : 10,
      ]);
      const spot = (from: number, to: number): [number, number] => {
        for (let i = 0; i < 40; i += 1) {
          const a = roll() * Math.PI * 2;
          const r = from + (to - from) * Math.sqrt(roll());
          const x = Math.cos(a) * r;
          const z = Math.sin(a) * r;
          // Never in front of something, either.
          const isFree = clear.every(([cx, cz, d]) => {
            const cr = Math.hypot(cx, cz);
            const along = (x * cx + z * cz) / cr;
            const off = Math.abs(x * cz - z * cx) / cr;
            return (
              Math.hypot(x - cx, z - cz) > d + 4 &&
              !(along > 0 && along < cr && off < d * 0.75)
            );
          });
          if (isFree) return [x, z];
        }
        const a = roll() * Math.PI * 2;
        return [Math.cos(a) * to * 1.2, Math.sin(a) * to * 1.2];
      };
      const m = new Matrix4();
      const q = new Quaternion();
      const put = (
        mesh: InstancedMesh,
        i: number,
        [x, z]: [number, number],
        size: number,
        sink: number
      ) => {
        q.setFromAxisAngle(UP, roll() * 6.3);
        m.compose(
          new Vector3(x, groundAt(x, z) - sink, z),
          q,
          new Vector3(size, size * (0.8 + 0.4 * roll()), size)
        );
        mesh.setMatrixAt(i, m);
      };
      const c = new Color();
      world.rocks = [];
      for (let i = 0; i < COUNT.rock; i += 1) {
        // Little ones near the hole: the octopus looks just like them.
        const isNear = i < 26;
        const size = isNear ? 3.4 + 1.6 * roll() : 5 + 17 * roll() ** 3;
        const at = isNear ? spot(42, 92) : spot(120, 520);
        put(rocks, i, at, size, size * 0.2);
        world.rocks.push({ x: at[0], z: at[1], r: size * 0.85 });
        rocks.setColorAt(
          i,
          c.setHex(ROCK).offsetHSL(0, 0, (roll() - 0.5) * 0.1)
        );
      }
      for (let i = 0; i < COUNT.kelp; i += 1)
        put(
          kelp,
          i,
          i < 22 ? spot(48, 110) : spot(110, 420),
          0.7 + 0.9 * roll(),
          0.3
        );
      corals.forEach((mesh, k) => {
        for (let i = 0; i < COUNT.coral; i += 1) {
          put(
            mesh,
            i,
            i < 14 ? spot(36, 100) : spot(100, 360),
            0.7 + 1.5 * roll(),
            0.2
          );
          mesh.setColorAt(
            i,
            c
              .setHex(CORALS[Math.floor(roll() * CORALS.length)])
              .offsetHSL(0, -0.05, (k - 1) * 0.02)
          );
        }
      });
      for (const mesh of [rocks, kelp, ...corals]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const x of bin) x.dispose();
    },
  };
  return world;
}

const UP = new Vector3(0, 1, 0);
export const ROCK = 0x5a534d;
export { rockGeometry };
