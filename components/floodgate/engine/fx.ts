import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DynamicDrawUsage,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  ShaderMaterial,
} from "three";
import { FLOOR, HALF, indexAt, N, worldOf } from "@/lib/floodgate/grid";
import { levelAt, waterAt } from "@/lib/floodgate/sim";
import type { Field, Session } from "@/lib/floodgate/types";
import type { Shared } from "./glsl";
import type { Land } from "./land";

/** Spray, mist, dust, clods, steam, sparks: one draw for all of them. */

const MOST = 2000;
export type Speck =
  | "mist"
  | "drop"
  | "clod"
  | "dust"
  | "spark"
  | "petal"
  | "steam"
  | "fume"
  | "spume"
  | "ember";
const SHAPE: Readonly<Record<Speck, number>> = {
  mist: 0,
  drop: 1,
  clod: 2,
  dust: 3,
  spark: 4,
  petal: 5,
  steam: 6,
  /** Steam off lava: lit from below. */
  fume: 7,
  /** A handful of thrown water: many small drops in one. */
  spume: 8,
  ember: 9,
};

interface Puff {
  kind: Speck;
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  size: number;
  life: number;
  color: Color;
  fall?: number;
  /** Grows by this much of itself over its life. */
  grow?: number;
  /** How much the air holds it back. */
  drag?: number;
}

const VERT = /* glsl */ `
uniform vec2 uPx;
attribute vec4 a;
attribute vec3 tint;
attribute vec3 vel;
varying vec4 vA;
varying vec3 vC;
varying float vNear;
varying vec3 vRun;
void main() {
  vA = a;
  vC = tint;
  vec4 e = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * e;
  // Mist is as deep as it is wide: a bank just before its middle mustn't
  // slice it.
  bool isAir = a.z < 0.5 || (a.z > 5.5 && a.z < 7.5) || (a.z > 2.5 && a.z < 3.5);
  if (isAir || a.z > 7.5 && a.z < 8.5) {
    vec4 q = projectionMatrix * vec4(e.xy, e.z + a.x * (isAir ? 0.9 : 0.4), 1.0);
    gl_Position.z = q.z / q.w * gl_Position.w;
  }
  // Which way it flies on the screen, and how long a streak that makes.
  vec3 run = mat3(modelViewMatrix) * vel;
  float fast = length(run.xy);
  vRun = vec3(fast > 0.01 ? run.xy / fast : vec2(0.0, 1.0), clamp(1.5 + fast * 0.24, 1.5, 4.4));
  vNear = smoothstep(a.x * 0.6, a.x * 1.4 + 5.0, -e.z);
  gl_PointSize = a.y > 0.0 ? min(500.0, a.x * uPx.y * 0.55 * projectionMatrix[1][1] / max(1.0, -e.z)) : 0.0;
}`;

const FRAG = /* glsl */ `
uniform sampler2D tNoise;
uniform vec3 uSunC;
uniform vec3 uSkyA;
uniform vec3 uSun;
varying vec4 vA;
varying vec3 vC;
varying float vNear;
varying vec3 vRun;
void main() {
  if (vA.y <= 0.0) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float s = sin(vA.w), k = cos(vA.w);
  vec2 w = mat2(k, -s, s, k) * q;
  float r = length(q);
  float alpha = 0.0;
  float solid = 1.0;
  vec3 light = uSkyA * 0.85 + uSunC * 0.3;
  int kind = int(vA.z + 0.5);
  // Its own number, to be unlike the next.
  float own = fract(vA.z + 0.5);
  bool isAir = kind == 0 || kind == 3 || kind == 6 || kind == 7;
  // Mist is white whatever the lamp.
  if (isAir && kind != 3) light = mix(light, vec3(dot(light, vec3(0.3, 0.6, 0.1))), 0.75);
  vec3 c = vC * light;
  if (isAir) {
    // Torn wisps, no two alike: two noises that slide past one another, seen
    // through a window so soft that nobody finds its edge.
    float age = 1.0 - vA.y;
    float seed = own * 7.3;
    vec2 at = w * vec2(0.075, 0.12);
    float n1 = texture2D(tNoise, at + seed + vec2(age * 0.05, vA.w * 0.013)).r;
    float n2 = texture2D(tNoise, at * 2.3 + (n1 - 0.5) * 0.22 - vec2(vA.w * 0.021, age * 0.07)).g;
    float window = max(0.0, 1.0 - r * r);
    window *= window;
    float body = smoothstep(0.4 + 0.18 * age, 0.78, n1 * 0.58 + n2 * 0.42 + 0.2 * window) * window;
    if (kind == 6 || kind == 7) {
      // Steam goes up in threads that curl and tear, not in a cloud.
      vec2 rise = vec2(q.x * 0.115 + (n1 - 0.5) * 0.34, q.y * 0.05 + vA.w * 0.06) + seed;
      float t1 = texture2D(tNoise, rise).g;
      float t2 = texture2D(tNoise, rise * vec2(2.1, 1.7) + 0.37).r;
      float thread = 1.0 - smoothstep(0.0, 0.13, abs(t1 * 0.7 + t2 * 0.3 - 0.5));
      body = body * 0.3 + 1.5 * thread * thread * window * smoothstep(0.34, 0.6, n2 * 0.6 + n1 * 0.4);
    }
    float much = kind == 3 ? 0.62 : kind == 0 ? 0.36 : kind == 7 ? 0.2 : 0.12;
    alpha = body * much * smoothstep(0.0, 0.7, vA.y) * smoothstep(1.0, 0.82, vA.y) * vNear;
    c *= 0.92 - 0.22 * q.y + 0.8 * (n2 - 0.5);
    // The lava under it shines up into it while it is young.
    if (kind == 7) c = c * 0.62 + vec3(1.3, 0.3, 0.04) * pow(vA.y, 2.2) * (0.6 + 0.5 * q.y) * (0.4 + n1);
  } else if (kind == 1) {
    // A drop is a short streak, thin across the way it flies.
    vec2 d = vec2(dot(q, vec2(vRun.x, -vRun.y)), dot(q, vec2(vRun.y, vRun.x)) * vRun.z);
    float l = length(d);
    alpha = (1.0 - smoothstep(0.25, 0.9, l)) * smoothstep(0.0, 0.3, vA.y) * 0.75;
    c += uSunC * 0.22 * (1.0 - smoothstep(0.0, 0.45, l));
  } else if (kind == 8) {
    // Thrown water: a torn rag of it with loose grains, pulled the way it
    // flies. Its shape comes from the noise alone, never from its square.
    vec2 d = vec2(dot(q, vec2(vRun.x, -vRun.y)), dot(q, vec2(vRun.y, vRun.x)) * min(vRun.z, 2.4));
    vec2 seed = vec2(own * 5.3, own * 3.7);
    float g1 = texture2D(tNoise, d * vec2(0.06, 0.1) + seed).b;
    float g2 = texture2D(tNoise, d * vec2(0.035, 0.06) + seed.yx + 0.3).r;
    float window = max(0.0, 1.0 - dot(d, d));
    float age = 1.0 - vA.y;
    float body = smoothstep(0.5, 0.62, g2 * 0.72 + g1 * 0.28 + 0.2 * window - 0.13 - 0.1 * age);
    alpha = body * smoothstep(0.0, 0.5, window) * smoothstep(0.0, 0.4, vA.y) * smoothstep(1.0, 0.9, vA.y) * 0.7;
    c *= 0.75 + 0.6 * g1;
    c += uSunC * 0.08;
  } else if (kind == 2) {
    // A lump of earth, turning over: flat sides, one lit.
    vec2 b = abs(w);
    float lump = max(max(b.x * 0.92 + b.y * 0.5, b.y), abs(w.x - w.y * 0.6) * 0.95);
    alpha = 1.0 - smoothstep(0.72, 0.84, lump);
    c = vC * (uSkyA * 0.8 + uSunC * (q.y < -0.1 + w.x * 0.5 ? 0.55 : 0.12));
  } else if (kind == 4) {
    float ray = max(0.0, 1.0 - abs(q.x) * 9.0) * max(0.0, 1.0 - abs(q.y)) + max(0.0, 1.0 - abs(q.y) * 9.0) * max(0.0, 1.0 - abs(q.x));
    alpha = clamp(ray + 0.8 * (1.0 - smoothstep(0.0, 0.32, r)), 0.0, 1.0) * smoothstep(0.0, 0.5, vA.y) * smoothstep(1.0, 0.85, vA.y);
    c = vC * 2.4;
    solid = 0.25;
  } else if (kind == 9) {
    // A spit of fire: a short hot streak that dulls to red.
    float l = length(vec2(dot(q, vec2(vRun.x, -vRun.y)), dot(q, vec2(vRun.y, vRun.x)) * vRun.z));
    alpha = (1.0 - smoothstep(0.1, 0.9, l)) * smoothstep(0.0, 0.35, vA.y);
    c = mix(vec3(0.9, 0.05, 0.0), vec3(3.4, 1.25, 0.2), vA.y * vA.y * (1.0 - 0.5 * l));
    solid = 0.3;
  } else {
    alpha = (1.0 - smoothstep(0.75, 0.9, length(vec2(w.x, w.y / (0.18 + 0.5 * abs(cos(vA.w * 2.1))))))) * smoothstep(0.0, 0.2, vA.y);
  }
  if (alpha < 0.006) discard;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * solid);
}`;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class Fx {
  readonly points: Points;
  private readonly g = new BufferGeometry();
  private readonly m: ShaderMaterial;
  private readonly p = new Float32Array(MOST * 3);
  private readonly v = new Float32Array(MOST * 3);
  /** Size, how much is left (1 to 0), shape, turn. */
  private readonly a = new Float32Array(MOST * 4);
  private readonly c = new Float32Array(MOST * 3);
  /** Life, fall, growth, drag. */
  private readonly more = new Float32Array(MOST * 4);
  private at = 0;
  isCalm = false;

  private readonly white = new Color(0.94, 0.97, 1);
  private readonly steamy = new Color(0.86, 0.86, 0.88);
  private readonly gold = new Color(1, 0.78, 0.36);
  private readonly smoke = new Color(0.2, 0.18, 0.19);
  private readonly ash = new Color(0.13, 0.12, 0.13);
  private readonly blue = new Color(0.45, 0.85, 1);
  private readonly earth = new Color();
  private readonly dusty = new Color();
  private readonly muddy = new Color();
  private readonly leaf = [
    new Color(0.95, 0.9, 0.78),
    new Color(0.98, 0.72, 0.2),
    new Color(0.55, 0.78, 0.25),
  ];

  private readonly chip = new Color(0.5, 0.33, 0.18);
  private readonly bright = [
    new Color(1, 0.3, 0.2),
    new Color(0.3, 0.75, 1),
    new Color(1, 0.72, 0.15),
    new Color(0.45, 0.9, 0.4),
    new Color(0.95, 0.45, 0.8),
  ];

  constructor(private readonly u: Shared) {
    const attr = (name: string, data: Float32Array, n: number) => {
      const b = new BufferAttribute(data, n);
      b.setUsage(DynamicDrawUsage);
      this.g.setAttribute(name, b);
    };
    attr("position", this.p, 3);
    attr("a", this.a, 4);
    attr("tint", this.c, 3);
    attr("vel", this.v, 3);
    this.m = new ShaderMaterial({
      uniforms: { ...u },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    });
    this.points = new Points(this.g, this.m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
  }

  /** Its earth is the valley's own. */
  dress(): void {
    const { uEarth, uSand } = this.u;
    this.earth.copy(uEarth.value).multiplyScalar(0.62);
    this.dusty.copy(uEarth.value).lerp(uSand.value, 0.6);
    this.muddy.copy(uEarth.value).lerp(uSand.value, 0.4);
    this.a.fill(0);
  }

  add(q: Puff): void {
    const i = this.at;
    this.at = (i + 1) % MOST;
    this.p.set([q.x, q.y, q.z], i * 3);
    this.v.set([q.vx ?? 0, q.vy ?? 0, q.vz ?? 0], i * 3);
    // The kind, and in its fraction a number of its own.
    const kind = SHAPE[q.kind] + Math.random() * 0.8 - 0.4;
    this.a.set([q.size, 1, kind, Math.random() * 6.3], i * 4);
    q.color.toArray(this.c, i * 3);
    this.more.set(
      [1 / q.life, q.fall ?? 0, q.size * (q.grow ?? 0), q.drag ?? 0],
      i * 4
    );
  }

  /** All ways at once. */
  private burst(
    n: number,
    from: Omit<Puff, "vx" | "vy" | "vz">,
    out: number,
    up: number,
    spread = 0
  ): void {
    const many = Math.ceil(n * (this.isCalm ? 0.4 : 1));
    for (let i = 0; i < many; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const k = out * rnd(0.3, 1);
      this.add({
        ...from,
        x: from.x + Math.cos(a) * spread * Math.random(),
        z: from.z + Math.sin(a) * spread * Math.random(),
        size: from.size * rnd(0.55, 1.3),
        life: from.life * rnd(0.7, 1.2),
        vx: Math.cos(a) * k,
        vy: up * rnd(0.35, 1.15),
        vz: Math.sin(a) * k,
      });
    }
  }

  // ---- What happens in the valley

  /** `much`: 1, or less for a finer hand, in this and in `boom`. */
  dig(f: Field, x: number, z: number, isPile: boolean, much = 1): void {
    const y = levelAt(f, x, z);
    const isWet = waterAt(f, x, z) > 0.25;
    const at = { x, y: y + 0.2, z };
    this.burst(
      (isPile ? 3 : 5) * much,
      {
        kind: "clod",
        ...at,
        size: 0.34 * (0.4 + 0.6 * much),
        life: 0.9,
        color: this.earth,
        fall: 22,
      },
      5 * much,
      (isPile ? 4 : 9) * (0.3 + 0.7 * much),
      1.6 * much
    );
    if (isWet)
      this.burst(
        5 * much,
        {
          kind: "drop",
          ...at,
          size: 0.26 * (0.4 + 0.6 * much),
          life: 0.7,
          color: this.white,
          fall: 20,
        },
        4,
        7,
        2
      );
    else
      this.burst(
        1,
        {
          kind: "dust",
          ...at,
          size: 2.4 * much,
          life: 1.1,
          color: this.dusty,
          grow: 0.8,
          drag: 2,
        },
        2,
        2,
        1.5
      );
  }

  boom(f: Field, x: number, z: number, much = 1): void {
    const fast = Math.sqrt(much);
    const y = levelAt(f, x, z);
    const isWet = waterAt(f, x, z) > 0.4;
    const at = { x, y: y + 0.4, z };
    this.burst(
      70 * much,
      {
        kind: "clod",
        ...at,
        size: 0.62 * fast,
        life: 1.9,
        color: this.earth,
        fall: 24,
      },
      15 * fast,
      23 * fast,
      2.5 * much
    );
    this.burst(
      16 * fast,
      {
        kind: "dust",
        ...at,
        size: 5 * much,
        life: 1.9,
        color: this.dusty,
        grow: 1.1,
        drag: 2.6,
      },
      15 * much,
      7 * fast,
      2 * much
    );
    this.burst(
      14 * fast,
      {
        kind: "spark",
        ...at,
        size: 0.7 * fast,
        life: 0.5,
        color: this.gold,
        fall: 8,
        drag: 1,
      },
      16 * fast,
      15 * fast,
      1
    );
    if (isWet) this.splash(f, x, z, 2.2 * much);
  }

  burstDam(f: Field, x: number, z: number, size: number): void {
    const y = levelAt(f, x, z);
    const n = 0.35 + size;
    const at = { x, y: y + 0.2, z };
    this.throwWater(at, 26 * n, 9 + 8 * size, 8 + 8 * size, 3, 1.5);
    this.burst(
      5 * n,
      {
        kind: "mist",
        ...at,
        size: 5,
        life: 1.8,
        color: this.white,
        grow: 1,
        drag: 1.6,
      },
      8,
      4,
      3
    );
    this.burst(
      16 * n,
      {
        kind: "clod",
        ...at,
        size: 0.42,
        life: 1.3,
        color: this.earth,
        fall: 22,
      },
      9,
      10,
      2.5
    );
  }

  /** Water flung up: sheets of it, and loose drops that fly further. */
  private throwWater(
    at: { x: number; y: number; z: number },
    n: number,
    out: number,
    up: number,
    spread: number,
    size: number
  ): void {
    this.burst(
      n * 0.5,
      {
        kind: "spume",
        ...at,
        size,
        life: 0.75,
        color: this.white,
        fall: 20,
        grow: 0.9,
      },
      out * 0.7,
      up,
      spread
    );
    this.burst(
      n,
      { kind: "drop", ...at, size: 0.24, life: 1, color: this.white, fall: 20 },
      out,
      up * 1.15,
      spread
    );
  }

  /** Something falls in: a crown, then a spout out of its middle. */
  splash(f: Field, x: number, z: number, size: number): void {
    const y = levelAt(f, x, z) + 0.1;
    const n = Math.ceil(13 * size * (this.isCalm ? 0.4 : 1));
    const turn = Math.random() * 6.3;
    for (let i = 0; i < n; i += 1) {
      const a = turn + ((i + rnd(-0.3, 0.3)) / n) * Math.PI * 2;
      const out = 3.4 * Math.sqrt(size) * rnd(0.8, 1.2);
      const r = 0.7 * size;
      const from = {
        x: x + Math.cos(a) * r,
        y,
        z: z + Math.sin(a) * r,
        vx: Math.cos(a) * out,
        vz: Math.sin(a) * out,
        color: this.white,
        fall: 20,
      };
      const up = 6 * Math.sqrt(size);
      this.add({
        ...from,
        kind: "spume",
        vy: up * rnd(0.75, 1.05),
        size: rnd(0.8, 1.2) * Math.sqrt(size),
        life: 0.62,
        grow: 0.8,
      });
      this.add({
        ...from,
        kind: "drop",
        vy: up * rnd(0.9, 1.4),
        size: rnd(0.14, 0.28),
        life: 0.95,
      });
    }
    this.throwWater({ x, y, z }, 7 * size, 1, 9.5 * Math.sqrt(size), 0.3, 0.9);
  }

  /** Where lava meets water. */
  steam(f: Field, x: number, z: number, much = 1): void {
    const y = levelAt(f, x, z);
    this.burst(
      3 * much,
      {
        kind: "fume",
        x,
        y: y + 0.3,
        z,
        size: 3.4,
        life: 3.8,
        color: this.steamy,
        grow: 2.4,
        drag: 0.6,
        fall: -1.4,
      },
      1.6,
      4.6,
      3
    );
    // It spits.
    this.burst(
      2 * much,
      {
        kind: "drop",
        x,
        y,
        z,
        size: 0.18,
        life: 0.7,
        color: this.white,
        fall: 18,
      },
      2.5,
      7,
      1.5
    );
  }

  /** Something good: gold for a find, blue for water that has come. */
  cheer(x: number, y: number, z: number, isFind: boolean): void {
    this.burst(
      isFind ? 18 : 14,
      {
        kind: "spark",
        x,
        y: y + 0.6,
        z,
        size: 0.7,
        life: 1.5,
        color: isFind ? this.gold : this.blue,
        fall: 3,
        drag: 1.4,
      },
      6,
      9,
      2
    );
  }

  /** Something goes up: dust all round its foot, and a few chips. */
  rise(f: Field, x: number, z: number, r: number): void {
    const y = levelAt(f, x, z) + 0.3;
    const n = Math.ceil(7 * (this.isCalm ? 0.5 : 1));
    const turn = rnd(0, 6.3);
    for (let i = 0; i < n; i += 1) {
      const a = turn + (i / n) * Math.PI * 2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      this.add({
        kind: "dust",
        x: x + s * r * 0.8,
        y,
        z: z + c * r * 0.8,
        vx: s * 3.4,
        vy: rnd(0.8, 2),
        vz: c * 3.4,
        size: 1.5 + r * 0.7,
        life: rnd(0.9, 1.4),
        color: this.dusty,
        grow: 0.9,
        drag: 2.4,
      });
    }
    this.burst(
      5,
      {
        kind: "clod",
        x,
        y,
        z,
        size: 0.24,
        life: 0.9,
        color: this.chip,
        fall: 20,
      },
      3 + r,
      8,
      r
    );
  }

  /** One rocket's worth of fireworks, up there, and what falls out of it. */
  firework(x: number, y: number, z: number): void {
    const color = this.bright[Math.floor(Math.random() * this.bright.length)];
    const n = this.isCalm ? 10 : 30;
    const turn = rnd(0, 6.3);
    for (let i = 0; i < n; i += 1) {
      // Evenly over a ball.
      const up = 1 - (2 * (i + 0.5)) / n;
      const flat = Math.sqrt(1 - up * up);
      const a = turn + i * 2.4;
      const out = rnd(9, 11);
      this.add({
        kind: "spark",
        x,
        y,
        z,
        vx: Math.cos(a) * flat * out,
        vy: up * out + 1,
        vz: Math.sin(a) * flat * out,
        size: rnd(0.9, 1.3),
        life: rnd(1.2, 1.7),
        color: i % 4 ? color : this.gold,
        fall: 5,
        drag: 1.9,
      });
    }
    for (let i = 0; i < n * 0.6; i += 1)
      this.add({
        kind: "petal",
        x: x + rnd(-7, 7),
        y: y + rnd(-3, 2),
        z: z + rnd(-7, 7),
        vx: rnd(-1.5, 1.5),
        vy: rnd(0, 2),
        vz: rnd(-1.5, 1.5),
        size: rnd(0.24, 0.4),
        life: rnd(2.4, 3.6),
        color: this.bright[i % this.bright.length],
        fall: 3.2,
        drag: 0.9,
      });
  }

  /** The valley wakes: petals go up along the edge of the wave. */
  wake(f: Field, x: number, z: number, r: number): void {
    // A few, not a snowstorm.
    const n = Math.random() < (this.isCalm ? 0.1 : 0.4) ? 1 : 0;
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      if (Math.abs(px) > HALF - 1 || Math.abs(pz) > HALF - 1) continue;
      this.add({
        kind: "petal",
        x: px,
        y: levelAt(f, px, pz) + 0.4,
        z: pz,
        vx: rnd(-2, 2) + Math.cos(a) * 2,
        vy: rnd(4, 9),
        vz: rnd(-2, 2) + Math.sin(a) * 2,
        size: rnd(0.18, 0.34),
        life: rnd(1.4, 2.2),
        color: this.leaf[Math.floor(Math.random() * 3)],
        fall: 6,
        drag: 0.9,
      });
    }
  }

  /** A fountain plays, all the time it is awake. */
  fountain(x: number, y: number, z: number): void {
    for (let i = 0; i < 2; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const k = rnd(0.7, 2);
      this.add({
        kind: "drop",
        x,
        y,
        z,
        vx: Math.cos(a) * k,
        vy: rnd(8.5, 11),
        vz: Math.sin(a) * k,
        size: rnd(0.2, 0.36),
        life: 1.15,
        color: this.white,
        fall: 17,
      });
    }
  }

  /** Cells where a wave breaks, looked for an eighth of the map at a time. */
  private readonly lips: number[][] = Array.from({ length: 8 }, () => []);
  private turn = 0;
  private findLips(f: Field): void {
    this.turn = (this.turn + 1) % 8;
    const list = this.lips[this.turn];
    list.length = 0;
    const { water, ground, vx, vz } = f;
    for (let z = 3 + this.turn; z < N - 3; z += 8)
      for (let x = 3; x < N - 3; x += 1) {
        const i = z * N + x;
        if (water[i] < 0.35) continue;
        const u = vx[i];
        const v = vz[i];
        const fast = u * u + v * v;
        if (fast < 16) continue;
        // Two cells on, the way it runs, the water stands much lower.
        const s = Math.sqrt(fast);
        const to = i + Math.round((u / s) * 2) + Math.round((v / s) * 2) * N;
        const drop = ground[i] + water[i] - ground[to] - water[to];
        const step = Math.max(0, ground[i] - ground[to]);
        if (drop - step * 0.6 > 0.5) list.push(i);
      }
  }

  /** What is thrown from the lip of a wave, and over a step. */
  private spray(f: Field): void {
    this.findLips(f);
    const { water, ground, vx, vz } = f;
    let all = 0;
    for (const list of this.lips) all += list.length;
    if (!all) return;
    const n = Math.min(9, Math.ceil(all / 12)) * (this.isCalm ? 0.3 : 1);
    for (let k = 0; k < n; k += 1) {
      const list = this.lips[Math.floor(Math.random() * 8)];
      if (!list.length) continue;
      const i = list[Math.floor(Math.random() * list.length)];
      const s = Math.hypot(vx[i], vz[i]);
      const isSpume = Math.random() < 0.45;
      this.add({
        kind: isSpume ? "spume" : "drop",
        x: worldOf(i % N) + rnd(-0.3, 0.3),
        y: ground[i] + water[i] + 0.15,
        z: worldOf(Math.floor(i / N)) + rnd(-0.3, 0.3),
        vx: vx[i] * rnd(0.7, 1.15) + rnd(-1.4, 1.4),
        vy: rnd(1.5, 2.5 + s * 0.35),
        vz: vz[i] * rnd(0.7, 1.15) + rnd(-1.4, 1.4),
        size: isSpume ? rnd(0.5, 1.1) : rnd(0.12, 0.24),
        life: isSpume ? rnd(0.35, 0.6) : rnd(0.5, 0.9),
        color: this.waterOf(f, i),
        fall: 17,
        grow: isSpume ? 0.7 : 0,
      });
    }
  }

  private readonly mix = new Color();
  /** Drops are the colour of what they come from, but paler. */
  private waterOf(f: Field, i: number): Color {
    const mud = f.water[i] > 0 ? f.silt[i] / f.water[i] : 0;
    return this.mix
      .copy(this.white)
      .lerp(this.muddy, Math.min(0.62, mud * 12 + (this.isFlood ? 0.45 : 0)));
  }
  private isFlood = false;

  /** What the water and the lava do by themselves: a few places a frame. */
  private wild(s: Session, land: Land): void {
    const f = s.field;
    const { water, vx, vz, ground, lava } = f;
    this.isFlood = land.isFlood;
    this.spray(f);
    // A flood throws it about.
    const tries = (land.isFlood ? 420 : 160) * (this.isCalm ? 0.3 : 1);
    for (let n = 0; n < tries; n += 1) {
      const i = Math.floor(Math.random() * N * N);
      const x = worldOf(i % N);
      const z = worldOf(Math.floor(i / N));
      const w = water[i];
      if (w > 0.12) {
        // Only where it breaks: a river that runs smooth throws no spray.
        const speed = Math.hypot(vx[i], vz[i]);
        const rough = land.rough(i) * (land.isFlood ? 1 : 0.5);
        if (rough < 0.15 || Math.random() > rough) continue;
        const isSpume = Math.random() < 0.4;
        this.add({
          kind: isSpume ? "spume" : "drop",
          x,
          y: ground[i] + w + 0.1,
          z,
          vx: vx[i] * 0.55 + rnd(-1, 1),
          vy: rnd(1.2, 2.4 + speed * 0.25),
          vz: vz[i] * 0.55 + rnd(-1, 1),
          size: isSpume ? rnd(0.5, 1) : rnd(0.1, 0.22),
          life: rnd(0.35, 0.7),
          color: this.waterOf(f, i),
          fall: 15,
          grow: 0.5,
        });
      } else if (lava[i] > 0.12 && Math.random() < 0.05) {
        this.ember(x, ground[i] + lava[i], z, 1);
      }
    }
    for (const q of s.valley.sources)
      if (q.kind === "lava") this.vent(f, q.x, q.z, q.r);
    this.underFalls(s);
  }

  private ember(x: number, y: number, z: number, up: number): void {
    this.add({
      kind: "ember",
      x,
      y,
      z,
      vx: rnd(-1, 1),
      vy: rnd(2, 6) * up,
      vz: rnd(-1, 1),
      size: rnd(0.14, 0.32),
      life: rnd(0.6, 1.3) * up,
      color: this.gold,
      fall: 3,
      drag: 0.4,
    });
  }

  /** The mountain breathes: a thin leaning smoke, embers and flakes of ash. */
  private vent(f: Field, x: number, z: number, r: number): void {
    const y = levelAt(f, x, z);
    const near = () => rnd(-r, r) * 1.1;
    const calm = this.isCalm ? 0.4 : 1;
    if (Math.random() < 0.16 * calm)
      this.add({
        kind: "fume",
        x: x + near(),
        y: y + 0.6,
        z: z + near(),
        vx: rnd(0.4, 1.4),
        vy: rnd(3, 4.6),
        vz: rnd(-0.6, 0.6),
        size: rnd(4, 6),
        life: rnd(4, 6),
        color: this.smoke,
        grow: 2,
        drag: 0.12,
      });
    if (Math.random() < 0.35 * calm) this.ember(x + near(), y, z + near(), 2);
    if (Math.random() < 0.22 * calm)
      this.add({
        kind: "petal",
        x: x + near() * 1.4,
        y: y + rnd(4, 14),
        z: z + near() * 1.4,
        vx: rnd(0.5, 3),
        vy: rnd(-0.6, 1.4),
        vz: rnd(-1.4, 1.4),
        size: rnd(0.1, 0.2),
        life: rnd(3, 5),
        color: this.ash,
        fall: 0.35,
        drag: 0.2,
      });
  }

  /** Where it goes over the edge, mist drifts up from below. */
  private underFalls(s: Session): void {
    const f = s.field;
    const { sea } = s.valley;
    const { water, vx, vz } = f;
    const edges = this.isCalm ? 5 : 14;
    for (let n = 0; n < edges; n += 1) {
      const side = Math.floor(Math.random() * 4);
      const name = (["north", "south", "west", "east"] as const)[side];
      if (sea?.sides.includes(name)) continue;
      const k = Math.floor(Math.random() * N);
      const [cx, cz] =
        side < 2 ? [k, side ? N - 1 : 0] : [side === 3 ? N - 1 : 0, k];
      const i = cz * N + cx;
      if (sea && f.first[i] < sea.level - 0.15) continue;
      // As much of it as there is water going over.
      if (water[i] < 0.1 || Math.random() > water[i] * 1.6) continue;
      const [wx, wz] = [
        side === 2 ? -1 : side === 3 ? 1 : 0,
        side === 0 ? -1 : side === 1 ? 1 : 0,
      ];
      const speed = Math.max(0, vx[i] * wx + vz[i] * wz);
      const push = 1 + speed * 0.7;
      const x = worldOf(cx);
      const z = worldOf(cz);
      if (Math.random() < 0.5) {
        this.add({
          kind: "steam",
          x: x + wx * push + rnd(-4, 4),
          y: FLOOR + rnd(-0.5, 2),
          z: z + wz * push + rnd(-4, 4),
          vx: wx * rnd(0.5, 2) + wz * rnd(-3, 3),
          vy: rnd(0.4, 1.6),
          vz: wz * rnd(0.5, 2) + wx * rnd(-3, 3),
          size: rnd(5, 9),
          life: rnd(2, 3.8),
          color: this.white,
          grow: 1.3,
          drag: 0.5,
        });
        continue;
      }
      // Drops that leave the sheet on the way down.
      const t = rnd(0.2, 0.9);
      this.add({
        kind: Math.random() < 0.4 ? "spume" : "drop",
        x: x + wx * push * t + rnd(-0.4, 0.4),
        y: f.ground[i] + water[i] - 7.5 * t * t,
        z: z + wz * push * t + rnd(-0.4, 0.4),
        vx: wx * push + rnd(-0.8, 0.8),
        vy: -15 * t,
        vz: wz * push + rnd(-0.8, 0.8),
        size: rnd(0.18, 0.7),
        life: rnd(0.5, 0.9),
        color: this.waterOf(f, i),
        fall: 15,
      });
    }
  }

  update(dt: number, s: Session, land: Land): void {
    if (dt <= 0) return;
    const f = s.field;
    this.wild(s, land);
    const { p, v, a, more } = this;
    for (let i = 0; i < MOST; i += 1) {
      const j = i * 3;
      const k = i * 4;
      if (a[k + 1] <= 0) continue;
      const kind = Math.round(a[k + 2]);
      a[k + 1] = Math.max(0, a[k + 1] - more[k] * dt);
      a[k] += more[k + 2] * dt * more[k];
      a[k + 3] += dt * (kind === 2 || kind === 5 ? 5 : 0.3);
      v[j + 1] -= more[k + 1] * dt;
      const slow = Math.exp(-more[k + 3] * dt);
      v[j] *= slow;
      v[j + 1] *= slow;
      v[j + 2] *= slow;
      // Steam and smoke turn about themselves as they go up.
      if (kind >= 6 && kind <= 7 && !this.isCalm) {
        const w = p[j + 1] * 0.35 + a[k + 2] * 9;
        v[j] += Math.sin(w) * 1.5 * dt;
        v[j + 2] += Math.cos(w * 0.8) * 1.5 * dt;
      }
      p[j] += v[j] * dt;
      p[j + 1] += v[j + 1] * dt;
      p[j + 2] += v[j + 2] * dt;
      if (v[j + 1] >= 0 || (kind !== 1 && kind !== 2 && kind !== 8)) continue;
      const x = p[j];
      const z = p[j + 2];
      if (Math.abs(x) >= HALF || Math.abs(z) >= HALF) continue;
      const at = indexAt(x, z);
      if (p[j + 1] > f.ground[at] + 0.05 + (kind === 2 ? 0 : f.water[at]))
        continue;
      // Spray lands and is gone. Clods come to rest.
      if (kind !== 2) {
        a[k + 1] = 0;
        continue;
      }
      v[j] = 0;
      v[j + 1] = 0;
      v[j + 2] = 0;
      more[k + 1] = 0;
      a[k + 3] -= dt * 5;
    }
    for (const name of ["position", "a", "tint", "vel"])
      this.g.getAttribute(name).needsUpdate = true;
  }

  dispose(): void {
    this.g.dispose();
    this.m.dispose();
  }
}
