import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Texture,
} from "three";
import type { Deck } from "@/lib/tides-out/lands";
import { PEAK_AT, POND } from "@/lib/tides-out/lands/goat/place";
import { fbm, noise as wob, TURN } from "@/lib/tides-out/math";
import type { SeaLook } from "../../look";
import { slab, solid, withPlace } from "../gear";
import type { Backdrop } from "../types";

/** Half past eight on a very clear morning, above the clouds. */
export const SKY: SeaLook = {
  zenith: 0x1c63c4,
  horizon: 0xcfe6fb,
  sun: 0xffe6bf,
  sunAt: [2.25, 0.36],
  sunPower: 3.9,
  sky: 0x9cc2f4,
  floor: 0xa9c6ea,
  skyPower: 0.85,
  haze: 0,
  clouds: 0,
  night: 0,
  sandLow: 0xdbe8f6,
  sandHigh: 0xf8fbff,
  stone: 0x5f6b7e,
  stoneTop: 0xf4f8fd,
  life: 0x1f5a41,
  lifeTop: 0xf4f8fd,
  growth: 0,
  wet: 0,
  embers: 0,
  shallow: 0x3fd8c8,
  deep: 0x06506e,
  exposure: 0.9,
};
const [ROUND, UP] = SKY.sunAt;
const LOW = Math.sqrt(1 - UP * UP);
const SUN = new Vector3(Math.cos(ROUND) * LOW, UP, Math.sin(ROUND) * LOW);
/** The top of the cloud. */
const CLOUD = -34;

/** The other mountains, all the way round: sharp, with the light on one side
 *  of each. Its colours are how lit it is, and how far off. */
function ranges(): BufferGeometry {
  const p: number[] = [];
  const c: number[] = [];
  const [A, B, N] = [new Vector3(), new Vector3(), new Vector3()];
  const tri = (a: Vector3, b: Vector3, q: Vector3, far: number) => {
    A.subVectors(b, a);
    B.subVectors(q, a);
    N.crossVectors(A, B).normalize();
    // Towards us, always.
    if (N.x * a.x + N.z * a.z > 0) N.negate();
    const lit = Math.max(0, N.dot(SUN));
    for (const v of [a, b, q]) {
      p.push(v.x, v.y, v.z);
      c.push(lit, far, 0);
    }
  };
  for (const [r, n, high, far] of [
    [1500, 24, 400, 0.42],
    [1050, 15, 300, 0.16],
  ] as const) {
    for (let i = 0; i < n; i += 1) {
      const a = ((i + 0.5 * wob(i * 3.7, r)) / n) * TURN;
      const h = high * (0.45 + 0.9 * wob(i * 1.9 + 7, r / 100));
      const w = (TURN * r) / n;
      const at = (side: number, y: number, out: number) => {
        const t = a + side / r;
        return new Vector3(Math.cos(t) * (r + out), y, Math.sin(t) * (r + out));
      };
      const top = at(w * 0.16 * (wob(i, 3) - 0.5), h, 0);
      // Round the foot and round the shoulders, with a bit of a zigzag.
      const N1 = 9;
      const ring = (k: number, y: number) =>
        Array.from({ length: N1 }, (_, j) => {
          const u = j / (N1 - 1);
          const z = 0.72 + 0.55 * wob(i * 5 + j * 1.7, k * 9 + r);
          return at(
            (u - 0.5) * w * 1.9 * k,
            y * (0.8 + 0.4 * wob(j * 2.3 + i, k * 4)),
            -Math.sin(u * Math.PI) * w * 0.75 * k * z
          );
        });
      const high1 = ring(0.34, h * 0.58);
      const mid1 = ring(0.66, h * 0.24);
      const foot = ring(1, -90);
      for (let j = 0; j + 1 < N1; j += 1) {
        tri(top, high1[j], high1[j + 1], far);
        for (const [x, y] of [
          [high1, mid1],
          [mid1, foot],
        ]) {
          tri(x[j], y[j], y[j + 1], far);
          tri(x[j], y[j + 1], x[j + 1], far);
        }
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  return g;
}

export function backdrop(noise: Texture): Backdrop {
  const root = new Group();
  const uniforms = {
    uTime: { value: 0 },
    uNoise: { value: noise },
    uSun: { value: SUN },
    uTop: { value: new Color(SKY.zenith) },
    uLow: { value: new Color(SKY.horizon) },
    uEye: { value: new Vector3() },
  };
  const sky = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uSun;
uniform vec3 uTop;
uniform vec3 uLow;
varying vec3 vP;
void main() {
  vec3 d = normalize(vP);
  float h = max(0.0, d.y);
  vec3 c = mix(uLow, uTop, 1.0 - pow(1.0 - h, 2.6));
  float s = max(0.0, dot(d, normalize(uSun)));
  c += vec3(1.0, 0.82, 0.52) * (pow(s, 7.0) * 0.2 + pow(s, 60.0) * 0.4);
  c = mix(c, vec3(1.7, 1.6, 1.35), smoothstep(0.9983, 0.999, s));
  // One or two wisps, combed by the wind.
  vec2 q = d.xz / (0.22 + h) * vec2(0.055, 0.16) + vec2(uTime * 0.0008, 0.0);
  float w = texture2D(uNoise, q).r * 0.6 + texture2D(uNoise, q * vec2(2.7, 3.9) + 0.3).g * 0.4;
  c = mix(c, vec3(1.0), smoothstep(0.57, 0.8, w) * smoothstep(0.08, 0.3, h) * 0.55);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const dome = new Mesh(new SphereGeometry(2400, 32, 20), sky);
  dome.renderOrder = -6;
  dome.frustumCulled = false;

  const paint = new ShaderMaterial({
    vertexColors: true,
    side: 2,
    uniforms: { uNoise: { value: noise } },
    vertexShader: `varying vec3 vC;
varying vec3 vP;
void main() { vC = color; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uNoise;
varying vec3 vC;
varying vec3 vP;
void main() {
  float lit = vC.x;
  vec2 q = vec2(atan(vP.z, vP.x) * 7.0, vP.y * 0.0042);
  float a = texture2D(uNoise, q).r * 0.6 + texture2D(uNoise, q * vec2(3.0, 1.6) + 0.3).g * 0.4;
  float b = texture2D(uNoise, q * vec2(4.0, 6.0) + 0.7).b;
  // Snow high up and in the gullies; bare where it is steep and sunny.
  float snow = smoothstep(0.4, 0.58, a * 0.8 + b * 0.2 + (vP.y - 95.0) * 0.0016);
  snow = max(snow, smoothstep(240.0, 130.0, vP.y));
  vec3 rock = mix(vec3(0.10, 0.145, 0.25), vec3(0.42, 0.41, 0.44), lit) * (0.75 + 0.5 * b);
  vec3 white = mix(vec3(0.42, 0.58, 0.86), vec3(1.0, 0.98, 0.94), smoothstep(0.05, 0.75, lit));
  vec3 c = mix(rock, white, snow);
  c = mix(c, vec3(0.62, 0.79, 0.96), vC.y);
  // Their feet are in the cloud.
  c = mix(vec3(0.9, 0.95, 1.0), c, smoothstep(-40.0, 120.0, vP.y));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const far = new Mesh(ranges(), paint);
  far.renderOrder = -5;
  far.frustumCulled = false;

  // The sea of cloud: heaped up, lit from one side, and going somewhere.
  const cloud = new ShaderMaterial({
    uniforms,
    vertexShader: `uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uEye;
varying vec3 vW;
varying float vH;
float heaps(vec2 p) {
  vec2 q = p * 0.0011 + vec2(uTime * 0.0006, 0.0);
  return textureLod(uNoise, q, 0.0).r * 0.62 + textureLod(uNoise, q * 3.1 + 0.4, 0.0).g * 0.38;
}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float r = length(position.xz);
  vH = heaps(w.xz);
  w.y += (smoothstep(0.32, 0.72, vH) - 0.5) * 44.0 * smoothstep(1500.0, 500.0, r);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uSun;
uniform vec3 uLow;
varying vec3 vW;
varying float vH;
float heaps(vec2 p) {
  vec2 q = p * 0.0011 + vec2(uTime * 0.0006, 0.0);
  float a = texture2D(uNoise, q).r * 0.62 + texture2D(uNoise, q * 3.1 + 0.4).g * 0.38;
  return a + 0.1 * (texture2D(uNoise, q * 7.0 + 0.2).b - 0.5) * (1.0 - smoothstep(250.0, 900.0, length(p - cameraPosition.xz)));
}
void main() {
  vec2 p = vW.xz;
  float e = 16.0;
  float h = heaps(p);
  float dx = heaps(p + vec2(e, 0.0)) - h;
  float dz = heaps(p + vec2(0.0, e)) - h;
  vec3 n = normalize(vec3(-dx * 9.0, 1.0, -dz * 9.0));
  float lit = clamp(dot(n, normalize(uSun)) * 1.5, 0.0, 1.0);
  float deep = smoothstep(0.62, 0.36, h);
  vec3 c = mix(vec3(0.62, 0.76, 0.95), vec3(1.0, 0.975, 0.93), lit);
  c = mix(c, vec3(0.5, 0.67, 0.92), deep * 0.55);
  float far = length(vW.xz - cameraPosition.xz);
  c = mix(c, vec3(0.9, 0.95, 1.0), smoothstep(400.0, 1500.0, far) * 0.75);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const plane = new PlaneGeometry(4400, 4400, 110, 110).rotateX(-Math.PI / 2);
  // Most of the corners near by, where they show.
  const at = plane.getAttribute("position");
  for (let i = 0; i < at.count; i += 1) {
    const [x, z] = [at.getX(i) / 2200, at.getZ(i) / 2200];
    at.setX(i, Math.sign(x) * Math.abs(x) ** 1.8 * 2200);
    at.setZ(i, Math.sign(z) * Math.abs(z) ** 1.8 * 2200);
  }
  const sea = new Mesh(plane, cloud);
  sea.position.y = CLOUD;
  sea.renderOrder = -4;
  sea.frustumCulled = false;
  root.add(dome, far, sea);
  return {
    root,
    update(t, eye) {
      uniforms.uTime.value = t;
      // Always well below: some of the runs go down a long way.
      root.position.set(eye.x, Math.min(0, eye.y - 83), eye.z);
    },
    dispose() {
      for (const m of [dome, far, sea]) m.geometry.dispose();
      for (const m of [sky, paint, cloud]) m.dispose();
    },
  };
}

/** Whether the ground being made is the land's own, with its road on. */
export const PLACE = { uPlace: { value: 0 } };

/** Snow: blue where it is hollow, combed flat where the road goes, and rock
 *  where nothing would lie. */
export function snow(noise: Texture): MeshStandardMaterial {
  // Each ground has one of its own.
  PLACE.uPlace = { value: 0 };
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });
  const f = (x: number) => x.toFixed(3);
  return withPlace(
    m,
    { uNoise: { value: noise }, uPlace: PLACE.uPlace },
    "uniform sampler2D uNoise;\nuniform float uPlace;",
    /* glsl */ `
  vec2 p = vAt.xz;
  vec4 big = texture2D(uNoise, p * 0.0061);
  vec4 mid = texture2D(uNoise, p * vec2(0.021, 0.034) + 0.31);
  vec4 fine = texture2D(uNoise, p * 0.13);
  // Drifts, with the wind's edges on them.
  float drift = big.r * 0.5 + mid.g * 0.5;
  vec3 c = mix(vec3(0.72, 0.81, 0.93), vec3(0.95, 0.95, 0.955), smoothstep(0.3, 0.6, drift));
  c *= 0.95 + 0.09 * fine.b;
  float slope = 1.0 - vUpw.y;
  c = mix(c, vec3(0.62, 0.75, 0.93), smoothstep(0.05, 0.3, slope) * 0.45);
  // Glitter.
  vec2 cell = floor(p * 3.2);
  float r1 = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  float twinkle = step(0.986, r1) * step(length(fract(p * 3.2) - 0.5), 0.2);
  c += twinkle * 0.5;
  // The road up: rolled flat, in stripes the way it goes.
  vec2 v = p - vec2(${f(PEAK_AT.x)}, ${f(PEAK_AT.z)});
  float r = length(v);
  float on = mod(atan(v.y, v.x) - (${f(PEAK_AT.from)}), 6.28318);
  float u = (${f(PEAK_AT.foot)} - ${f(PEAK_AT.pitch)} * on / 6.28318 - r) / ${f(PEAK_AT.pitch)};
  float k = floor(u + 0.5);
  float off = (u - k) * ${f(PEAK_AT.pitch)};
  float isRoad = uPlace * step(-0.5, k) * smoothstep(${f(PEAK_AT.half + 0.4)}, ${f(PEAK_AT.half - 0.6)}, abs(off))
    * smoothstep(${f(PEAK_AT.top + 1)}, ${f(PEAK_AT.top + 5)}, r);
  float comb = 0.5 + 0.5 * sin(off * 5.2);
  vec3 road = mix(vec3(0.64, 0.75, 0.9), vec3(0.9, 0.93, 0.97), smoothstep(0.1, 0.7, comb));
  c = mix(c, road * 0.97, isRoad * 0.9);
  // The pond, polished, with scratches.
  float pd = length(p - vec2(${f(POND.x)}, ${f(POND.z)}));
  float isPond = uPlace * smoothstep(${f(POND.r + 0.6)}, ${f(POND.r - 0.4)}, pd + 1.6 * (mid.r - 0.5));
  float scratch = smoothstep(0.03, 0.0, abs(texture2D(uNoise, p * 0.017).b - 0.5)) + smoothstep(0.02, 0.0, abs(texture2D(uNoise, p.yx * 0.024 + 0.4).r - 0.52));
  vec3 pond = mix(vec3(0.24, 0.55, 0.78), vec3(0.45, 0.76, 0.92), big.g) + 0.22 * scratch;
  c = mix(c, pond, isPond);
  // Rock, in shelves.
  float bare = smoothstep(0.42, 0.52, slope + 0.12 * (big.b - 0.5));
  float shelf = texture2D(uNoise, vec2((p.x + p.y) * 0.006, vAt.y * 0.055)).r;
  float crack = texture2D(uNoise, vec2((p.x - p.y) * 0.03, vAt.y * 0.02 + 0.2)).g;
  vec3 stone = mix(vec3(0.115, 0.145, 0.205), vec3(0.34, 0.385, 0.47), smoothstep(0.3, 0.7, shelf * 0.6 + crack * 0.4));
  // Snow on the ledges of it: long thin lines, not quite level.
  float lay = vAt.y * 0.15 + 0.5 * big.g + 0.35 * mid.r;
  float ledge = smoothstep(0.16, 0.05, abs(fract(lay) - 0.5)) * smoothstep(0.42, 0.56, crack);
  stone = mix(stone, vec3(0.8, 0.87, 0.96), ledge * 0.9);
  c = mix(c, stone, bare);
  diffuseColor.rgb = c;`
  );
}

/** What stands in the air: rock with snow on, going down into the cloud. */
export function deck(k: Deck): BufferGeometry {
  if (k.kind === "none")
    return solid(
      [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
      [[0, 1, 2]]
    );
  if (k.kind !== "cliff") return slab(k, k.long < 24 ? 26 : 74, 5, 0.62);
  // One step of a cliff: flat on top, and its face straight down.
  const [a, b] = [k.long / 2, k.wide / 2];
  const points: [number, number, number][] = [];
  const faces: [number, number, number][] = [];
  const [NZ, NY] = [80, 9];
  const deep = Math.min(k.y, 26) + 3;
  for (let j = 0; j <= NY; j += 1)
    for (let i = 0; i <= NZ; i += 1) {
      const z = -b + (i / NZ) * 2 * b;
      const y = -(j / NY) * deep;
      const out =
        j === 0 ? 0 : 4.4 * (fbm(z / 9 + k.y, y / 7) - 0.36) + 1.2 * (j / NY);
      points.push([-a - Math.max(-0.6, out), y, z]);
    }
  const row = NZ + 1;
  for (let j = 0; j < NY; j += 1)
    for (let i = 0; i < NZ; i += 1) {
      const o = j * row + i;
      faces.push([o, o + row, o + row + 1], [o, o + row + 1, o + 1]);
    }
  const top = points.length;
  points.push([-a, 0, -b], [-a, 0, b], [a, 0, b], [a, 0, -b]);
  points.push([a, -deep, b], [a, -deep, -b], [-a, -deep, -b], [-a, -deep, b]);
  const quad = (x: number, y: number, z: number, w: number) =>
    faces.push([x, y, z], [x, z, w]);
  quad(top, top + 1, top + 2, top + 3);
  quad(top + 3, top + 2, top + 4, top + 5);
  quad(top + 1, top + 7, top + 4, top + 2);
  quad(top, top + 3, top + 5, top + 6);
  return solid(points, faces);
}
