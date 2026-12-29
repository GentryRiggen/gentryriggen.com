import {
  CanvasTexture,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Group,
  type Material,
  type Object3D,
} from "three";

/** What the four places at the end of the pipe (1.100) are made with. */

export type Three = readonly [number, number, number];

/** What a place is told every frame. */
export interface Show {
  t: number;
  dt: number;
  /** 1, or less when less motion is asked for. */
  calm: number;
  /** Seconds since a thing was poked (never: a lot). */
  since(id: string): number;
  /** Seconds into the big moment (before it: less than 0). */
  all: number;
  /** The flush, 0 to 1. */
  flush: number;
  splash(x: number, y: number, z: number, n: number, size?: number): void;
}

export interface Place {
  group: Group;
  /** What can be poked. */
  pokes: Readonly<Record<string, Object3D>>;
  update(show: Show): void;
  sky: number;
  /** How thick the air is, in the sky's colour. */
  haze: number;
  sun: { from: Three; power: number; color: number };
  light: { sky: number; ground: number; power: number };
  /** How big she is drawn, where she comes from, and where she floats. */
  ship: { size: number; from: Three; at: Three; yaw: number };
  /** Lifted off the water by something, and turned. */
  lift?: (show: Show) => { up: number; roll: number };
  eye: Three;
  /** How much higher to look from on an upright phone, to see over a rim. */
  rise?: number;
  look: Three;
  dispose(): void;
}

export interface Tools {
  duckG: BufferGeometry;
  duckM: Material;
}

/** Up and back down again over `long` seconds. */
export const hump = (s: number, long: number) =>
  s >= 0 && s < long ? Math.sin((Math.PI * s) / long) : 0;
/** A wobble that dies away. */
export const wobble = (s: number, fast = 18, die = 2.6) =>
  s >= 0 && s < 4 ? Math.exp(-s * die) * Math.sin(s * fast) : 0;
export const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
export const ease = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** The same numbers every time, so a place keeps its shape. */
export const pseudo = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453;
  return x - Math.floor(x);
};

export class Bin {
  private readonly all: { dispose(): void }[] = [];
  keep<T extends { dispose(): void }>(x: T): T {
    this.all.push(x);
    return x;
  }
  /** A mesh of a painted geometry. */
  mesh(g: BufferGeometry, m: Material, isFlat = false): Mesh {
    const mesh = new Mesh(this.keep(g), m);
    mesh.castShadow = !isFlat;
    mesh.receiveShadow = true;
    return mesh;
  }
  many(g: BufferGeometry, m: Material, n: number): InstancedMesh {
    const mesh = this.keep(new InstancedMesh(g, m, n));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
  paint(roughness: number, metalness = 0): MeshStandardMaterial {
    return this.keep(
      new MeshStandardMaterial({ vertexColors: true, roughness, metalness })
    );
  }
  plain(color: number, roughness = 0.4, metalness = 0): MeshStandardMaterial {
    return this.keep(new MeshStandardMaterial({ color, roughness, metalness }));
  }
  dispose(): void {
    for (const x of this.all) x.dispose();
  }
}

const M = new Matrix4();
const Q = new Quaternion();
const V = new Vector3();
const S = new Vector3();
const UP = new Vector3(0, 1, 0);
/** One of many, turned about the way up (or about `axis`). */
export function put(
  mesh: InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  size: number,
  turn = 0,
  axis: Vector3 = UP,
  tall = 1
): void {
  Q.setFromAxisAngle(axis, turn);
  M.compose(V.set(x, y, z), Q, S.set(size, size * tall, size));
  mesh.setMatrixAt(i, M);
}
export const TIP = new Vector3(0.4, 0.5, 0.76).normalize();

export const END_GLSL = {
  vertex: /* glsl */ `
uniform float uTime;
uniform float uWave;
uniform float uWhirl;
varying vec2 vAt;
varying vec3 vWorld;
void main() {
  vec3 p = position;
  float r = length(p.xz);
  p.y += uWave * (sin(p.x * 0.09 + uTime * 1.7) + sin(p.z * 0.12 - uTime * 1.3)) * 0.5;
  p.y -= uWhirl * 16.0 / max(1.0 + r * r * 0.004, 1.0);
  vAt = p.xz;
  vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`,
  fragment: /* glsl */ `
uniform float uTime;
uniform float uWhirl;
uniform float uEdge;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uSky;
varying vec2 vAt;
varying vec3 vWorld;
float eHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float eNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(eHash(i), eHash(i + vec2(1.0, 0.0)), u.x),
             mix(eHash(i + vec2(0.0, 1.0)), eHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  float r = max(length(vAt), 0.01);
  // Round it goes, faster in the middle.
  float turn = uWhirl * (uTime * 2.4 + 60.0 / max(r + 12.0, 12.0));
  float c = cos(turn);
  float s = sin(turn);
  vec2 p = mat2(c, -s, s, c) * vAt;
  float a = eNoise(p * 0.07 + vec2(uTime * 0.22, -uTime * 0.16));
  float b = eNoise(p * 0.13 - vec2(uTime * 0.18, uTime * 0.25) + 7.0);
  float lines = 1.0 - smoothstep(0.0, 0.09, abs(a - b));
  vec3 eye = normalize(cameraPosition - vWorld);
  float glance = pow(clamp(1.0 - eye.y, 0.0, 1.0), 3.0);
  vec3 color = mix(uDeep, uShallow, clamp(0.25 + 0.75 * a, 0.0, 1.0));
  color += uShallow * lines * 0.42;
  color = mix(color, uSky, 0.55 * glance);
  float glint = smoothstep(0.78, 0.94, eNoise(p * vec2(0.35, 0.16) + vec2(uTime * 0.8, 0.0)));
  color += vec3(1.0) * glint * 0.32;
  float arms = 0.5 + 0.5 * sin(atan(p.y, p.x + 0.0001) * 3.0 + r * 0.16 + 3.0 * a);
  float foam = uWhirl * smoothstep(0.55, 0.95, arms * (0.6 + 0.6 * b));
  float rim = smoothstep(uEdge - 7.0, uEdge, r + 5.0 * (b - 0.5));
  color = mix(color, vec3(0.93, 0.99, 1.0), clamp(max(foam, rim * 0.75), 0.0, 1.0));
  gl_FragColor = vec4(color, 0.94);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  fallVertex: /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fallFragment: /* glsl */ `
uniform float uTime;
uniform float uLong;
varying vec2 vUv;
void main() {
  float run = vUv.x * uLong - uTime * 5.0;
  float a = vUv.y * 6.2831853;
  float s = 0.5 + 0.5 * sin(a * 3.0 + 1.3 * sin(run));
  s = mix(s, 0.5 + 0.5 * sin(a * 7.0 + 2.0 * sin(run * 1.6)), 0.45);
  vec3 color = mix(vec3(0.10, 0.50, 0.66), vec3(0.94, 1.0, 1.0), s * s);
  gl_FragColor = vec4(color, 0.72 + 0.26 * s);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};

/** A pool of water at y = 0, about its middle. */
export class Pool {
  readonly mesh: Mesh;
  private readonly m: ShaderMaterial;
  constructor(
    bin: Bin,
    radius: number,
    edge: number,
    shallow: number,
    deep: number,
    sky: number,
    wave = 0.9
  ) {
    this.m = bin.keep(
      new ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uWave: { value: wave },
          uWhirl: { value: 0 },
          uEdge: { value: edge },
          uShallow: { value: new Color(shallow) },
          uDeep: { value: new Color(deep) },
          uSky: { value: new Color(sky) },
        },
        vertexShader: END_GLSL.vertex,
        fragmentShader: END_GLSL.fragment,
      })
    );
    const rings = 40;
    const g = bin.keep(new PlaneGeometry(1, 1, 72, rings));
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i += 1) {
      const a = (at.getX(i) + 0.5) * Math.PI * 2;
      const r = (at.getY(i) + 0.5) * radius;
      at.setXYZ(i, Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    this.m.side = DoubleSide;
    this.mesh = new Mesh(g, this.m);
    this.mesh.frustumCulled = false;
  }
  update(show: Show): void {
    this.m.uniforms.uTime.value = show.t;
    this.m.uniforms.uWhirl.value = ease(show.flush * 2.5);
  }
}

/** Water falling, for a tube. */
export function fallMaterial(bin: Bin, long: number): ShaderMaterial {
  return bin.keep(
    new ShaderMaterial({
      transparent: true,
      side: DoubleSide,
      uniforms: { uTime: { value: 0 }, uLong: { value: long } },
      vertexShader: END_GLSL.fallVertex,
      fragmentShader: END_GLSL.fallFragment,
    })
  );
}

/** Bathroom tiles, `n` across a picture, with a coloured one here and there. */
export function tiles(
  bin: Bin,
  base: string,
  other: string,
  isOther: (x: number, y: number) => boolean,
  repeat: [number, number]
): MeshStandardMaterial {
  const n = 4;
  const px = 64;
  const c = document.createElement("canvas");
  c.width = c.height = n * px;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#8fa3a8";
    g.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < n; y += 1)
      for (let x = 0; x < n; x += 1) {
        g.fillStyle = isOther(x, y) ? other : base;
        g.fillRect(x * px + 2, y * px + 2, px - 4, px - 4);
        g.fillStyle = "rgba(255,255,255,0.28)";
        g.fillRect(x * px + 7, y * px + 7, px - 30, 5);
      }
  }
  const map = bin.keep(new CanvasTexture(c));
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(...repeat);
  map.anisotropy = 8;
  return bin.keep(
    new MeshStandardMaterial({ map, roughness: 0.25, side: DoubleSide })
  );
}

export const wall = (
  bin: Bin,
  m: Material,
  w: number,
  h: number,
  at: Three,
  turn: Three = [0, 0, 0]
): Mesh => {
  const mesh = bin.mesh(new PlaneGeometry(w, h), m, true);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  return mesh;
};

/** Finer in the middle of a flat piece of ground, where the water's edge is. */
export const finer = (x: number, half: number) =>
  Math.sign(x) * half * (Math.abs(x) / half) ** 1.9;
export const ball = (w = 22, h = 14) => new SphereGeometry(1, w, h);
