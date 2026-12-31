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
import { FLOOR, HALF, N, worldOf } from "@/lib/floodgate/grid";
import { heightAt, levelAt, waterAt } from "@/lib/floodgate/sim";
import type { Field, Sea } from "@/lib/floodgate/types";
import type { Shared } from "./glsl";
import type { Land } from "./land";

/** Spray, mist, dust, clods, steam, sparks: one draw for all of them. */

const MOST = 1800;
export type Speck =
  "mist" | "drop" | "clod" | "dust" | "spark" | "petal" | "steam";
const SHAPE: Readonly<Record<Speck, number>> = {
  mist: 0,
  drop: 1,
  clod: 2,
  dust: 3,
  spark: 4,
  petal: 5,
  steam: 6,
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
  if (a.z < 0.5 || a.z > 5.5 || (a.z > 2.5 && a.z < 3.5)) {
    vec4 q = projectionMatrix * vec4(e.xy, e.z + a.x * 0.9, 1.0);
    gl_Position.z = q.z / q.w * gl_Position.w;
  }
  // Which way it flies on the screen, and how long a streak that makes.
  vec3 run = mat3(modelViewMatrix) * vel;
  float fast = length(run.xy);
  vRun = vec3(fast > 0.01 ? run.xy / fast : vec2(0.0, 1.0), clamp(1.0 + fast * 0.22, 1.0, 3.6));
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
  // Mist is white whatever the lamp.
  if (vA.z < 0.5 || vA.z > 5.5) light = mix(light, vec3(dot(light, vec3(0.3, 0.6, 0.1))), 0.75);
  vec3 c = vC * light;
  if (vA.z < 0.5 || vA.z > 5.5 || (vA.z > 2.5 && vA.z < 3.5)) {
    // Billows, worn thin as they go, lit from above.
    float puff = texture2D(tNoise, w * 0.1 + fract(vA.w * 0.11)).r;
    float thin = 1.0 - vA.y;
    float body = 1.0 - smoothstep(0.0, 0.95, r + (puff - 0.42) * (1.7 + thin));
    float much = vA.z < 0.5 ? 0.15 : vA.z > 5.5 ? 0.05 : 0.32;
    alpha = body * much * smoothstep(0.0, 0.75, vA.y) * smoothstep(1.0, 0.88, vA.y) * vNear;
    c *= 0.95 - 0.28 * q.y + 0.6 * (puff - 0.5);
  } else if (vA.z < 1.5) {
    // A drop is a short streak, thin across the way it flies.
    vec2 d = vec2(dot(q, vec2(vRun.x, -vRun.y)), dot(q, vec2(vRun.y, vRun.x)) * vRun.z);
    float l = length(d);
    alpha = (1.0 - smoothstep(0.3, 1.0, l)) * smoothstep(0.0, 0.25, vA.y) * 0.8;
    c += uSunC * 0.3 * (1.0 - smoothstep(0.0, 0.5, l));
  } else if (vA.z < 2.5) {
    // A lump of earth, turning over: flat sides, one lit.
    vec2 b = abs(w);
    float lump = max(max(b.x * 0.92 + b.y * 0.5, b.y), abs(w.x - w.y * 0.6) * 0.95);
    alpha = 1.0 - smoothstep(0.72, 0.84, lump);
    c = vC * (uSkyA * 0.8 + uSunC * (q.y < -0.1 + w.x * 0.5 ? 0.55 : 0.12));
  } else if (vA.z < 4.5) {
    float ray = max(0.0, 1.0 - abs(q.x) * 9.0) * max(0.0, 1.0 - abs(q.y)) + max(0.0, 1.0 - abs(q.y) * 9.0) * max(0.0, 1.0 - abs(q.x));
    alpha = clamp(ray + 0.8 * (1.0 - smoothstep(0.0, 0.32, r)), 0.0, 1.0) * smoothstep(0.0, 0.5, vA.y) * smoothstep(1.0, 0.85, vA.y);
    c = vC * 2.4;
    solid = 0.25;
  } else {
    alpha = (1.0 - smoothstep(0.75, 0.9, length(vec2(w.x, w.y / (0.18 + 0.5 * abs(cos(vA.w * 2.1))))))) * smoothstep(0.0, 0.2, vA.y);
  }
  if (alpha < 0.008) discard;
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
  private readonly ember = new Color(1.6, 0.4, 0.04);
  private readonly blue = new Color(0.45, 0.85, 1);
  private readonly earth = new Color();
  private readonly dusty = new Color();
  private readonly muddy = new Color();
  private readonly leaf = [
    new Color(0.95, 0.9, 0.78),
    new Color(0.98, 0.72, 0.2),
    new Color(0.55, 0.78, 0.25),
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
    this.a.set([q.size, 1, SHAPE[q.kind], Math.random() * 6.3], i * 4);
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

  dig(f: Field, x: number, z: number, isPile: boolean): void {
    const y = levelAt(f, x, z);
    const isWet = waterAt(f, x, z) > 0.25;
    const at = { x, y: y + 0.2, z };
    this.burst(
      isPile ? 3 : 5,
      {
        kind: "clod",
        ...at,
        size: 0.34,
        life: 0.9,
        color: this.earth,
        fall: 22,
      },
      5,
      isPile ? 4 : 9,
      1.6
    );
    if (isWet)
      this.burst(
        5,
        {
          kind: "drop",
          ...at,
          size: 0.26,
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
          size: 2.4,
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

  boom(f: Field, x: number, z: number): void {
    const y = levelAt(f, x, z);
    const isWet = waterAt(f, x, z) > 0.4;
    const at = { x, y: y + 0.4, z };
    this.burst(
      70,
      {
        kind: "clod",
        ...at,
        size: 0.62,
        life: 1.9,
        color: this.earth,
        fall: 24,
      },
      15,
      23,
      2.5
    );
    this.burst(
      16,
      {
        kind: "dust",
        ...at,
        size: 5,
        life: 1.9,
        color: this.dusty,
        grow: 1.1,
        drag: 2.6,
      },
      15,
      7,
      2
    );
    this.burst(
      14,
      {
        kind: "spark",
        ...at,
        size: 0.7,
        life: 0.5,
        color: this.gold,
        fall: 8,
        drag: 1,
      },
      16,
      15,
      1
    );
    if (isWet) this.splash(f, x, z, 2.2);
  }

  burstDam(f: Field, x: number, z: number, size: number): void {
    const y = levelAt(f, x, z);
    const n = 0.35 + size;
    this.burst(
      50 * n,
      {
        kind: "drop",
        x,
        y,
        z,
        size: 0.4,
        life: 1.1,
        color: this.white,
        fall: 20,
      },
      8 + 8 * size,
      9 + 9 * size,
      3
    );
    this.burst(
      9 * n,
      {
        kind: "mist",
        x,
        y,
        z,
        size: 4.5,
        life: 1.8,
        color: this.white,
        grow: 1,
        drag: 1.6,
      },
      8,
      5,
      3
    );
    this.burst(
      16 * n,
      {
        kind: "clod",
        x,
        y,
        z,
        size: 0.5,
        life: 1.3,
        color: this.earth,
        fall: 22,
      },
      9,
      10,
      2.5
    );
  }

  splash(f: Field, x: number, z: number, size: number): void {
    const y = levelAt(f, x, z);
    this.burst(
      24 * size,
      {
        kind: "drop",
        x,
        y,
        z,
        size: 0.3,
        life: 0.9,
        color: this.white,
        fall: 20,
      },
      4 * size,
      9 * Math.sqrt(size),
      0.9 * size
    );
    this.burst(
      3 * size,
      {
        kind: "mist",
        x,
        y: y + 0.3,
        z,
        size: 2.4,
        life: 1,
        color: this.white,
        grow: 0.8,
        drag: 2,
      },
      3,
      3,
      1
    );
  }

  steam(f: Field, x: number, z: number, much = 1): void {
    const y = levelAt(f, x, z);
    this.burst(
      3 * much,
      {
        kind: "steam",
        x,
        y: y + 0.3,
        z,
        size: 4,
        life: 3.4,
        color: this.steamy,
        grow: 1.6,
        drag: 0.7,
        fall: -1,
      },
      2.2,
      4.5,
      3.4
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

  /** What the water and the lava do by themselves: a few places a frame. */
  private wild(f: Field, sea: Sea | null, land: Land): void {
    const { water, vx, vz, ground, lava, silt } = f;
    // A flood throws it about.
    const tries = (land.isFlood ? 420 : 160) * (this.isCalm ? 0.3 : 1);
    for (let n = 0; n < tries; n += 1) {
      const i = Math.floor(Math.random() * N * N);
      const cx = i % N;
      const cz = Math.floor(i / N);
      const x = worldOf(cx);
      const z = worldOf(cz);
      const w = water[i];
      if (w > 0.12) {
        // Only where it breaks: a river that runs smooth throws no spray.
        const s = Math.hypot(vx[i], vz[i]);
        const rough = land.isFlood
          ? Math.max(land.rough(i), (s - 6) / 14)
          : land.rough(i) * 0.5;
        if (rough < 0.15 || Math.random() > rough) continue;
        const y = ground[i] + w;
        const isMud = silt[i] / w > 0.03 || land.isFlood;
        const color = isMud ? this.muddy : this.white;
        this.add({
          kind: "drop",
          x,
          y: y + 0.1,
          z,
          vx: vx[i] * 0.55 + rnd(-1, 1),
          vy: rnd(1.5, 3 + s * 0.3),
          vz: vz[i] * 0.55 + rnd(-1, 1),
          size: rnd(0.12, 0.28),
          life: rnd(0.35, 0.8),
          color,
          fall: 14,
          grow: 0.5,
        });
      } else if (lava[i] > 0.12 && Math.random() < 0.035) {
        this.add({
          kind: "spark",
          x,
          y: ground[i] + lava[i],
          z,
          vx: rnd(-1, 1),
          vy: rnd(2, 6),
          vz: rnd(-1, 1),
          size: rnd(0.2, 0.42),
          life: rnd(0.6, 1.4),
          color: this.ember,
          fall: 3,
        });
      }
    }
    // Where it goes over the edge, mist comes up from below.
    const edges = this.isCalm ? 3 : 8;
    for (let n = 0; n < edges; n += 1) {
      const side = Math.floor(Math.random() * 4);
      const name = (["north", "south", "west", "east"] as const)[side];
      if (sea?.sides.includes(name)) continue;
      const k = Math.floor(Math.random() * N);
      const [cx, cz] =
        side < 2 ? [k, side ? N - 1 : 0] : [side === 3 ? N - 1 : 0, k];
      const i = cz * N + cx;
      if (sea && f.first[i] < sea.level - 0.15) continue;
      // As much mist as there is water going over.
      if (water[i] < 0.1 || Math.random() > water[i] * 1.6) continue;
      const [wx, wz] = [
        side === 2 ? -1 : side === 3 ? 1 : 0,
        side === 0 ? -1 : side === 1 ? 1 : 0,
      ];
      const speed = Math.max(0, vx[i] * wx + vz[i] * wz);
      const push = 1.2 + speed * 0.8;
      // Thin and wide, and it drifts off along the foot of the block.
      this.add({
        kind: "steam",
        x: worldOf(cx) + wx * push + rnd(-3, 3),
        y: FLOOR + rnd(-0.5, 3),
        z: worldOf(cz) + wz * push + rnd(-3, 3),
        vx: wx * rnd(0.5, 2.4) + wz * rnd(-2.6, 2.6),
        vy: rnd(0.2, 1.2),
        vz: wz * rnd(0.5, 2.4) + wx * rnd(-2.6, 2.6),
        size: rnd(6, 12),
        life: rnd(2, 3.6),
        color: this.white,
        grow: 1,
        drag: 0.6,
      });
    }
  }

  update(dt: number, f: Field, sea: Sea | null, land: Land): void {
    if (dt <= 0) return;
    this.wild(f, sea, land);
    const { p, v, a, more } = this;
    for (let i = 0; i < MOST; i += 1) {
      const j = i * 3;
      const k = i * 4;
      if (a[k + 1] <= 0) continue;
      a[k + 1] = Math.max(0, a[k + 1] - more[k] * dt);
      a[k] += more[k + 2] * dt * more[k];
      a[k + 3] += dt * (a[k + 2] === 2 || a[k + 2] === 5 ? 5 : 0.3);
      v[j + 1] -= more[k + 1] * dt;
      const slow = Math.exp(-more[k + 3] * dt);
      v[j] *= slow;
      v[j + 1] *= slow;
      v[j + 2] *= slow;
      p[j] += v[j] * dt;
      p[j + 1] += v[j + 1] * dt;
      p[j + 2] += v[j + 2] * dt;
      // Clods come to rest where they land.
      if (
        a[k + 2] === 2 &&
        v[j + 1] < 0 &&
        Math.abs(p[j]) < HALF &&
        Math.abs(p[j + 2]) < HALF &&
        p[j + 1] < heightAt(f, p[j], p[j + 2]) + 0.05
      ) {
        v[j] = 0;
        v[j + 1] = 0;
        v[j + 2] = 0;
        more[k + 1] = 0;
        a[k + 3] -= dt * 5;
      }
    }
    for (const name of ["position", "a", "tint", "vel"])
      this.g.getAttribute(name).needsUpdate = true;
  }

  dispose(): void {
    this.g.dispose();
    this.m.dispose();
  }
}
