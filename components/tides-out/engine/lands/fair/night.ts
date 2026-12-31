import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  Points,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
} from "three";
import { DARK, SWITCH } from "@/lib/tides-out/lands/fair/place";
import { TURN } from "@/lib/tides-out/math";
import type { SeaLook } from "../../look";
import { dice } from "../../models/kit";
import { withPlace } from "../gear";
import type { Backdrop } from "../types";

/** A warm night after the rain: violet sky, bulbs by the thousand, and all of
 *  them again in the wet. Not one of them is a real light. */
export const SKY: SeaLook = {
  zenith: 0x1a0f3c,
  horizon: 0x3f225f,
  sun: 0xffd2a0,
  sunAt: [2.2, 0.62],
  sunPower: 2.5,
  sky: 0x8f74e0,
  floor: 0x7a4038,
  skyPower: 1.5,
  haze: 0.0009,
  clouds: 0.2,
  night: 0.5,
  sandLow: 0x2a2140,
  sandHigh: 0x4a3a62,
  stone: 0x2a2140,
  stoneTop: 0x4a3a62,
  life: 0x2a2140,
  lifeTop: 0x4a3a62,
  growth: 0,
  wet: 1,
  embers: 0,
  shallow: 0x3a2a6a,
  deep: 0x120a2a,
  exposure: 1.12,
};

/** The one clock and the one plug they are all on. */
export const MAINS = {
  uTime: { value: 0 },
  /** Seconds since somebody pulled it out, or -1. */
  uDark: { value: -1 },
  /** Dots of screen to a unit, one unit away. */
  uDot: { value: 900 },
};

/** Bulbs are off while the plug is out, and come back from the switch. */
const LIVE = /* glsl */ `
uniform float uTime;
uniform float uDark;
float live(vec2 at) {
  if (uDark < 0.0) return 1.0;
  float gone = uDark - ${DARK.out.toFixed(2)};
  float far = distance(at, vec2(${SWITCH.x.toFixed(1)}, ${SWITCH.z.toFixed(1)}));
  float on = step(far, gone * 170.0);
  return on * (1.0 + 1.6 * exp(-max(0.0, gone - far / 170.0) * 3.0));
}`;

const bulbStuff = (isWet: boolean) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: MAINS,
    vertexShader: `attribute vec3 color;
attribute vec2 way;
uniform float uDot;
varying vec3 vC;
${LIVE}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec4 e = viewMatrix * w;
  gl_Position = projectionMatrix * e;
  // Running round, one lot after another; or only breathing.
  float run = way.y >= 0.0 ? smoothstep(-0.2, 0.75, sin(uTime * 5.0 - way.y)) : 0.8 + 0.2 * sin(uTime * 2.0 + way.y * 7.0);
  float far = max(1.0, -e.z);
  float dots = way.x * uDot / far;
  // Too small to see is dimmer, and not gone.
  vC = color * (0.3 + 0.95 * run) * live(w.xz) * min(1.0, dots / 2.4 + 0.18);
  gl_PointSize = max(2.4, dots) * ${isWet ? "5.0" : "3.0"};
}`,
    fragmentShader: `varying vec3 vC;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  ${
    isWet
      ? // Drawn out long by the wet.
        `float a = exp(-q.x * q.x * 150.0 - q.y * q.y * 15.0) * smoothstep(0.5, 0.3, abs(q.y));
  gl_FragColor = vec4(vC * a * 1.5, 1.0);`
      : `float r = length(q);
  float core = smoothstep(0.17, 0.11, r);
  float halo = pow(max(0.0, 1.0 - r * 2.0), 3.0);
  gl_FragColor = vec4(mix(vC, vec3(dot(vC, vec3(0.4))), 0.35) * core * 2.6 + vC * halo * 0.5, 1.0);`
  }
  #include <colorspace_fragment>
}`,
  });

export const HUES = {
  warm: 0xffb45a,
  white: 0xffe6c0,
  pink: 0xff4fa0,
  teal: 0x2ff0dc,
  red: 0xff4030,
  gold: 0xffc02a,
  blue: 0x5a8cff,
  green: 0x58f078,
} as const;

/** A string of bulbs to be: where, what colour, how big, and its turn in the
 *  running round (left out: always on). */
export class Bulbs {
  private readonly p: number[] = [];
  private readonly c: number[] = [];
  private readonly w: number[] = [];
  private readonly hue = new Color();
  add(x: number, y: number, z: number, hex: number, size = 0.5, run = -1) {
    this.hue.set(hex);
    this.p.push(x, y, z);
    this.c.push(this.hue.r, this.hue.g, this.hue.b);
    this.w.push(size, run >= 0 ? run % TURN : -1 - ((x * 3.7 + z) % 1));
    return this;
  }
  /** Round a ring lying flat, or standing up to face x. */
  ring(
    n: number,
    r: number,
    at: readonly [number, number, number],
    hues: readonly number[],
    size = 0.5,
    chase = 0,
    isUp = false
  ) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TURN;
      const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
      this.add(
        at[0] + (isUp ? 0 : c),
        at[1] + (isUp ? c : 0),
        at[2] + s,
        hues[i % hues.length],
        size,
        chase ? (i / chase) * TURN : -1
      );
    }
    return this;
  }
  /** From one place to another, sagging. */
  swag(
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    sag: number,
    hues: readonly number[],
    gap = 2.2,
    size = 0.42,
    chase = 0
  ) {
    const far = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(2, Math.round(far / gap));
    for (let i = 0; i <= n; i += 1) {
      const u = i / n;
      this.add(
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u),
        a[2] + (b[2] - a[2]) * u,
        hues[i % hues.length],
        size,
        chase ? (i / chase) * TURN : -1
      );
    }
    return this;
  }
  get count() {
    return this.w.length / 2;
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, list: number[], n: number) =>
      g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
    set("position", this.p, 3);
    set("color", this.c, 3);
    set("way", this.w, 2);
    g.computeBoundingSphere();
    return g;
  }
}

/** What bulbs are made of, dry and in the wet. */
export class Glass {
  readonly dry = bulbStuff(false);
  readonly wet = bulbStuff(true);
  points(g: BufferGeometry, isWet = false): Points {
    const p = new Points(g, isWet ? this.wet : this.dry);
    p.frustumCulled = false;
    p.renderOrder = isWet ? -2 : 3;
    return p;
  }
  dispose() {
    this.dry.dispose();
    this.wet.dispose();
  }
}

/** The rest of the fair, far off: a line of lights all round the sky. */
function farOff(): Bulbs {
  const b = new Bulbs();
  const roll = dice(41);
  const R = 900;
  const at = (a: number, x: number, y: number, hex: number, run = -1) =>
    b.add(
      Math.cos(a) * R - Math.sin(a) * x,
      y - 6,
      Math.sin(a) * R + Math.cos(a) * x,
      hex,
      2.6 + roll(),
      run
    );
  const { warm, white, pink, teal, gold, red, blue } = HUES;
  // Wheels.
  for (const [a, r, hue, n] of [
    [0.35, 92, pink, 44],
    [2.35, 64, teal, 32],
    [3.9, 108, gold, 52],
    [5.35, 70, blue, 34],
  ] as const) {
    for (let i = 0; i < n; i += 1) {
      const t = (i / n) * TURN;
      at(a, Math.cos(t) * r, r + 14 + Math.sin(t) * r, hue, t * 4);
    }
    for (let i = 0; i < 8; i += 1)
      for (let k = 1; k < 5; k += 1) {
        const t = (i / 8) * TURN;
        at(
          a,
          (Math.cos(t) * r * k) / 5,
          r + 14 + (Math.sin(t) * r * k) / 5,
          white
        );
      }
  }
  // Big tops.
  for (const [a, w, hue] of [
    [1.05, 90, red],
    [2.95, 70, warm],
    [4.65, 100, pink],
  ] as const)
    for (let i = -9; i <= 9; i += 1) {
      const u = Math.abs(i) / 9;
      at(a, (i / 9) * w, 34 + 62 * (1 - u) ** 1.6, i % 2 ? hue : white, i + 20);
      at(a, (i / 9) * w, 30, warm);
    }
  // A roller coaster, going on for miles.
  for (let i = 0; i < 150; i += 1) {
    const u = i / 150;
    at(
      1.35 + u * 0.9,
      0,
      40 + 34 * Math.sin(u * 26) + 20 * Math.sin(u * 9),
      warm,
      i * 0.5
    );
  }
  // And windows and lamps, all along the bottom.
  for (let i = 0; i < 300; i += 1)
    at(
      roll() * TURN,
      0,
      4 + 16 * roll() ** 2,
      [warm, white, gold, pink, teal][i % 5]
    );
  return b;
}

export function backdrop(noise: Texture): Backdrop {
  const root = new Group();
  const stuff = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uTime: MAINS.uTime,
      uDark: MAINS.uDark,
      uNoise: { value: noise },
    },
    vertexShader: `varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime;
uniform float uDark;
uniform sampler2D uNoise;
varying vec3 vP;
float dots(vec3 d, float n, float few) {
  vec3 cell = floor(d * n);
  float r = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float s = smoothstep(0.5, 0.05, length(fract(d * n) - 0.5));
  return step(few, r) * s * (0.6 + 0.4 * sin(uTime * 1.7 + r * 900.0));
}
void main() {
  vec3 d = normalize(vP);
  float h = d.y;
  // With every light out, there are suddenly a great many more stars.
  float lit = uDark < 0.0 ? 1.0 : smoothstep(0.0, 0.8, uDark - ${DARK.out.toFixed(2)});
  vec3 low = mix(vec3(0.05, 0.03, 0.13), vec3(0.25, 0.07, 0.235), lit);
  vec3 mid = mix(vec3(0.02, 0.015, 0.075), vec3(0.07, 0.03, 0.18), lit);
  vec3 top = vec3(0.016, 0.01, 0.055);
  vec3 c = mix(mid, top, smoothstep(0.1, 0.75, h));
  c = mix(low, c, smoothstep(-0.02, 0.3, h));
  c += vec3(0.5, 0.2, 0.09) * exp(-max(h, 0.0) * 17.0) * 0.55 * lit;
  float star = dots(d, 150.0, 0.992) * 0.9 + dots(d, 84.0, 0.996) * 1.4;
  star += (1.0 - lit) * (dots(d, 210.0, 0.975) + dots(d, 120.0, 0.985));
  c += vec3(0.86, 0.88, 1.0) * star * smoothstep(0.08, 0.4, h);
  // The moon, just off full, with the last of the rain going past it.
  vec3 m = normalize(vec3(-0.74, 0.5, -0.46));
  float s = dot(d, m);
  float disc = smoothstep(0.9977, 0.99795, s);
  c = mix(c, vec3(1.35, 1.26, 1.06) * (0.8 + 0.3 * texture2D(uNoise, d.xy * 5.0).r), disc);
  c += vec3(0.5, 0.42, 0.62) * (pow(max(s, 0.0), 420.0) * 0.5 + pow(max(s, 0.0), 40.0) * 0.16);
  // Clouds, lit from beneath by the fair and from behind by the moon.
  vec2 q = d.xz / (max(h, 0.0) + 0.16) * 0.085 + vec2(uTime * 0.0012, 0.0);
  float cl = textureLod(uNoise, q, 0.0).r * 0.62 + textureLod(uNoise, q * 2.7 + 0.3, 0.0).g * 0.26 + textureLod(uNoise, q * 7.0, 0.0).b * 0.12;
  float cover = smoothstep(0.5, 0.72, cl) * smoothstep(0.02, 0.16, h) * smoothstep(0.95, 0.5, h);
  vec3 cloud = mix(vec3(0.06, 0.035, 0.14), vec3(0.4, 0.15, 0.3), lit * smoothstep(0.55, 0.08, h));
  cloud += vec3(0.75, 0.68, 0.8) * pow(max(s, 0.0), 26.0) * (1.0 - smoothstep(0.55, 0.85, cl)) * 0.9;
  c = mix(c, cloud, cover * 0.75);
  // Below the edge of things: dark, for the wet ground to lie on.
  c = mix(c, vec3(0.05, 0.025, 0.09), smoothstep(0.0, -0.05, h));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const dome = new Mesh(new SphereGeometry(2400, 40, 28), stuff);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  const glass = new Glass();
  const g = farOff().geometry();
  const lights = glass.points(g);
  lights.renderOrder = -4;
  root.add(dome, lights);
  return {
    root,
    update(t, eye) {
      MAINS.uTime.value = t;
      root.position.set(eye.x, 0, eye.z);
    },
    dispose() {
      dome.geometry.dispose();
      stuff.dispose();
      g.dispose();
      glass.dispose();
    },
  };
}

/** Tarmac, just rained on. It is half a window: what is under it, upside
 *  down, is what shines in the puddles. */
export function wetGround(noise: Texture): MeshStandardMaterial {
  const m = withPlace(
    new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      transparent: true,
      depthWrite: true,
    }),
    { uNoise: { value: noise } },
    "uniform sampler2D uNoise;",
    /* glsl */ `
  vec2 p = vAt.xz;
  vec4 big = texture2D(uNoise, p * 0.0046 + 0.2);
  vec4 mid = texture2D(uNoise, p * 0.019);
  vec4 fine = texture2D(uNoise, p * 0.12);
  float pool = smoothstep(0.47, 0.57, big.r * 0.6 + mid.g * 0.4);
  // Cobbles, with a bit of a joint between.
  vec2 c = p * 0.42;
  c.x += 0.5 * mod(floor(c.y), 2.0);
  vec2 f = abs(fract(c) - 0.5);
  float stone = 1.0 - smoothstep(0.38, 0.49, max(f.x, f.y));
  float own = fract(sin(dot(floor(c), vec2(127.1, 311.7))) * 43758.5453);
  vec3 dry = mix(vec3(0.075, 0.05, 0.115), vec3(0.2, 0.135, 0.235), 0.35 * own + 0.5 * mid.r + 0.2 * fine.b);
  dry *= 0.62 + 0.38 * stone;
  vec3 wet = vec3(0.03, 0.018, 0.06);
  diffuseColor.rgb = mix(dry, wet, pool);
  float edge = 1.0 - abs(normalize(cameraPosition - vAt).y);
  float see = mix(0.3, 0.68, pool) * (0.4 + 0.6 * edge * edge) * (0.75 + 0.25 * stone);
  diffuseColor.a = 1.0 - see;`
  );
  return m;
}

/** What there is of the ground when it is made: the extras lay more of it. */
export const LAID: { ground: MeshStandardMaterial | null } = { ground: null };

/** Warm light on wet stone: added to it, and gone with the plug. */
export const poolStuff = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: MAINS,
    vertexShader: `varying vec2 vU;
varying vec3 vC;
${LIVE}
void main() {
  vU = uv * 2.0 - 1.0;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vC = instanceColor * min(1.5, live(w.xz));
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `varying vec2 vU;
varying vec3 vC;
void main() {
  float r = length(vU);
  float a = pow(max(0.0, 1.0 - r), 2.0);
  gl_FragColor = vec4(vC * a * 0.62, 1.0);
  #include <colorspace_fragment>
}`,
  });
