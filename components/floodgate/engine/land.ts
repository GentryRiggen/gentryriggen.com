import {
  DataTexture,
  FloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { HALF, N, worldOf } from "@/lib/floodgate/grid";
import { KINDS } from "@/lib/floodgate/things";
import { STUFF, type Field, type Session } from "@/lib/floodgate/types";
import { FIELD, type Shared } from "./glsl";

/**
 * The ground as the shaders read it. Heights go up whole every frame; from
 * them two small pictures are worked out on the GPU: `relief` (where the
 * sun reaches, how hollow a place is, how near lava glows) and `foam`, which
 * drifts with the water: white water, a flood's mud, the threads of the
 * current, and how near the shore is.
 */

const RELIEF = 512;
const FOAM = 1024;
/** The relief is worked out a strip at a time: hills change slowly. */
const STRIPS = 8;
const SPLATS = 4;
const SPRINGS = 3;
/** Water squeezed or dropped by less than this stays smooth. */
const PRESS = 2.2;
const DROP = 0.42;
/** How far round a place that wakes the land goes green at once. */
const REACH = 27;

const VERT = /* glsl */ `
varying vec2 vP;
void main() { vP = position.xy * ${(N / 4).toFixed(1)}; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const RELIEF_FRAG = /* glsl */ `${FIELD}
uniform vec3 uSun;
varying vec2 vP;
float top(vec2 p) { vec4 h = groundAt(p); return h.x + h.z; }
void main() {
  float h0 = top(vP);
  vec2 way = normalize(uSun.xz);
  float rise = uSun.y / max(0.05, length(uSun.xz));
  float lit = 1.0;
  float t = 0.75;
  for (int i = 0; i < 26; i += 1) {
    vec2 q = vP + way * t;
    if (abs(q.x) > HALF || abs(q.y) > HALF) break;
    float over = top(q) - (h0 + 0.12 + t * rise);
    // Softer the further off the thing that shades it.
    lit = min(lit, clamp(0.5 - over / (0.14 + t * 0.09), 0.0, 1.0));
    t = t * 1.165 + 0.1;
  }
  float hollow = 0.0;
  float glow = 0.0;
  for (int i = 0; i < 8; i += 1) {
    float a = float(i) * 0.7854 + 0.3;
    vec2 o = vec2(cos(a), sin(a));
    hollow += clamp((top(vP + o * 0.9) - h0) / 1.1, 0.0, 1.0) * 0.5;
    hollow += clamp((top(vP + o * 2.6) - h0) / 3.0, 0.0, 1.0);
    hollow += clamp((top(vP + o * 6.5) - h0) / 8.0, 0.0, 1.0) * 0.8;
    glow += smoothstep(0.05, 0.5, groundAt(vP + o * 1.3).z) * 0.6;
    glow += smoothstep(0.05, 0.5, groundAt(vP + o * 3.0).z) * 0.4;
    glow += smoothstep(0.05, 0.5, groundAt(vP + o * 6.0).z) * 0.22;
  }
  // The lie of the land: over 0.5 it stands out, under it lies low.
  float open1 = 0.0;
  for (int i = 0; i < 8; i += 1) {
    float a = float(i) * 0.7854;
    vec2 o = vec2(cos(a), sin(a));
    open1 += clamp((h0 - top(vP + o * 2.2)) / 2.4, -1.0, 1.0) * 0.5;
    open1 += clamp((h0 - top(vP + o * 11.0)) / 9.0, -1.0, 1.0) * 0.5;
    open1 += clamp((h0 - top(vP + o * 21.0)) / 16.0, -1.0, 1.0) * 0.4;
  }
  gl_FragColor = vec4(lit * lit * (3.0 - 2.0 * lit), 1.0 - clamp(hollow / 9.0, 0.0, 0.85), clamp(glow / 8.0, 0.0, 1.0), clamp(0.5 + open1 / 13.0, 0.0, 1.0));
}`;

const FOAM_FRAG = /* glsl */ `${FIELD}
uniform sampler2D tBefore;
uniform sampler2D tRip;
uniform sampler2D tNoise;
uniform float uDt;
uniform float uTurn;
uniform vec4 uSplat[${SPLATS}];
uniform vec4 uSpring[${SPRINGS}];
varying vec2 vP;
float wetAt(vec2 o) { return smoothstep(0.05, 0.17, texture2D(tF, onMap(vP + o)).b); }
float rub(float k) { return fract(sin(dot(gl_FragCoord.xy + uTurn * 61.0 + k, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  // How wet it is round here, smooth, so a shore is a line and not a stair.
  float r = 0.42;
  float edge = wetAt(vec2(0.0)) * 0.28;
  edge += (wetAt(vec2(r, 0.0)) + wetAt(vec2(-r, 0.0)) + wetAt(vec2(0.0, r)) + wetAt(vec2(0.0, -r))) * 0.11;
  r = 0.6;
  edge += (wetAt(vec2(r)) + wetAt(vec2(-r)) + wetAt(vec2(r, -r)) + wetAt(vec2(-r, r))) * 0.07;
  if (edge < 0.004) { gl_FragColor = vec4(0.0); return; }
  vec4 here = texture2D(tF, onMap(vP));
  vec2 v = flowAt(vP);
  // What was here has moved on, and what was upstream has come.
  vec4 was = texture2D(tBefore, onMap(vP - v * uDt));
  float grain = texture2D(tRip, vP * 0.17 + v * 0.02 * sin(uTime)).b;
  float white = was.r * exp(-uDt * 0.6);
  white += here.a * uDt * 9.0 * (0.25 + 2.4 * grain * grain) * (1.0 - white);
  for (int i = 0; i < ${SPLATS}; i += 1) {
    vec4 q = uSplat[i];
    if (q.w > 0.0) white += q.w * hump(length(vP - q.xy) / q.z * 1.4) * smoothstep(0.3, 0.65, grain);
  }
  // A flood brings the hills down with it: brown from the gate on.
  // It thins out in deep water.
  float mud = was.g * exp(-uDt * (0.035 + 0.6 * smoothstep(0.55, 0.85, here.b)));
  // Along a bank, where hardly anything moves, it soaks in from beside.
  vec2 beside = vec2(cos(uTurn * 6.283), sin(uTurn * 6.283)) * 0.5;
  float next = texture2D(tBefore, onMap(vP + beside)).g;
  mud += max(0.0, next - mud) * min(1.0, uDt * 9.0) * (1.0 - smoothstep(0.7, 1.0, edge));
  for (int i = 0; i < ${SPRINGS}; i += 1) {
    vec4 q = uSpring[i];
    if (q.z > 0.0) mud += (q.w - mud) * min(1.0, uDt * 6.0) * (1.0 - smoothstep(q.z, q.z * 1.5, length(vP - q.xy)));
  }
  // Specks thrown in and drawn out by the current: long threads that lie
  // along it, bend with it and move at its own speed.
  float beat = floor(uTime * 5.0);
  vec2 throw1 = vec2(fract(beat * 0.7549), fract(beat * 0.5698));
  float speck = smoothstep(0.58, 0.68, texture2D(tNoise, vP * 0.026 + throw1).b);
  float thread = was.b + (speck - was.b) * min(1.0, uDt * 2.6);
  gl_FragColor = vec4(
    clamp(white, 0.0, 1.0) + (rub(0.0) - 0.6) / 255.0,
    clamp(mud, 0.0, 1.0) + (rub(7.0) - 0.5) / 255.0,
    thread + (rub(13.0) - 0.5) / 255.0,
    edge);
}`;

export class Land {
  private readonly heights = new Float32Array(N * N * 4);
  private readonly matter = new Uint8Array(N * N * 4);
  private readonly flow = new Uint8Array(N * N * 4);
  private readonly before = new Float32Array(N * N * 4);
  private readonly tH: DataTexture;
  private readonly tM: DataTexture;
  private readonly tF: DataTexture;
  private readonly tFirst: DataTexture;
  private readonly relief: WebGLRenderTarget;
  private foam: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly reliefM: ShaderMaterial;
  private readonly foamM: ShaderMaterial;
  private readonly quad: Mesh;
  private readonly room = new Scene();
  private readonly eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private strip = 0;
  private isFresh = true;
  private splats = 0;

  constructor(private readonly u: Shared) {
    const cells = (data: Float32Array<ArrayBuffer>) => {
      const t = new DataTexture(data, N, N, RGBAFormat, FloatType);
      t.minFilter = NearestFilter;
      t.magFilter = NearestFilter;
      return t;
    };
    const smooth = (data: Uint8Array<ArrayBuffer>) => {
      const t = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType);
      t.minFilter = LinearFilter;
      t.magFilter = LinearFilter;
      return t;
    };
    this.tH = cells(this.heights);
    this.tFirst = cells(this.before);
    this.tM = smooth(this.matter);
    this.tF = smooth(this.flow);
    const target = (n: number) =>
      new WebGLRenderTarget(n, n, {
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
        generateMipmaps: false,
      });
    this.relief = target(RELIEF);
    this.foam = [target(FOAM), target(FOAM)];
    const make = (fragmentShader: string, own = {}) =>
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader,
        uniforms: { ...u, ...own },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
        toneMapped: false,
      });
    this.reliefM = make(RELIEF_FRAG);
    this.foamM = make(FOAM_FRAG, {
      tBefore: { value: null },
      uDt: { value: 0 },
      uTurn: { value: 0 },
      uSpring: { value: Array.from({ length: SPRINGS }, () => new Vector4()) },
      uSplat: { value: Array.from({ length: SPLATS }, () => new Vector4()) },
    });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.reliefM);
    this.quad.frustumCulled = false;
    this.room.add(this.quad);
    u.tH.value = this.tH;
    u.tFirst.value = this.tFirst;
    u.tM.value = this.tM;
    u.tF.value = this.tF;
    u.tRelief.value = this.relief.texture;
    u.tFoam.value = this.foam[0].texture;
  }

  /** Another valley, or the ground came back after the screen was lost. */
  open(f: Field): void {
    const { before } = this;
    for (let i = 0; i < N * N; i += 1) {
      before[i * 4] = f.first[i];
      before[i * 4 + 1] = f.hard[i];
    }
    this.tFirst.needsUpdate = true;
    this.isFresh = true;
    this.awake.clear();
    this.woken.fill(0);
    this.run = -1;
    this.take(f);
  }

  /** Things that stand in the way of the water: it breaks round them. */
  private readonly inWay = new Uint8Array(N * N);

  /** Where the current will break, and where a flood comes from. */
  watch(s: Session): void {
    this.inWay.fill(0);
    const ring = (x: number, z: number, r: number) => {
      const from = (n: number) => Math.max(1, Math.floor((n + HALF) * 2));
      const [x1, z1] = [Math.min(N - 2, from(x + r + 1)), from(z + r + 1)];
      for (let k = from(z - r - 1); k <= Math.min(N - 2, z1); k += 1)
        for (let i = from(x - r - 1); i <= x1; i += 1) {
          const d = Math.hypot(worldOf(i) - x, worldOf(k) - z) - r;
          if (Math.abs(d) < 0.7) this.inWay[k * N + i] = 1;
        }
    };
    for (const t of s.things) {
      if (t.state !== "fixed") continue;
      const r = KINDS[t.kind].r * t.size;
      if (t.kind !== "bridge") ring(t.x, t.z, r * 0.8);
      else
        // Only its feet are in the water.
        for (const side of [-0.8, 0.8])
          ring(
            t.x + Math.cos(t.yaw) * r * side,
            t.z - Math.sin(t.yaw) * r * side,
            0.5
          );
    }
    this.isFlood = s.gate === 2;
    const list = this.foamM.uniforms.uSpring.value as Vector4[];
    const rivers = s.valley.sources.filter((q) => q.kind === "water");
    list.forEach((v, i) => {
      const q = rivers[i];
      if (q) v.set(q.x, q.z, q.r + 2, s.gate === 2 ? 1 : 0);
      else v.set(0, 0, 0, 0);
    });
  }

  /** Green that comes of a place waking, over what the damp brings. */
  private readonly woken = new Float32Array(N * N);
  /** For each cell, how far the waking has to run to get there. */
  private readonly way = new Float32Array(N * N);
  private readonly awake = new Set<string>();
  /** How far it has run; under 0: nothing is running. */
  private run = -1;
  private reach = 0;

  /** Colour runs out over the land from a place that wakes. */
  wake(s: Session, dt: number): void {
    const done = s.goals.filter((g) => g.isDone);
    if (done.length < this.awake.size) {
      this.awake.clear();
      this.woken.fill(0);
      this.run = -1;
    }
    for (const g of done) {
      if (this.awake.has(g.goal.id)) continue;
      if (this.run >= 0) this.colour(s, 1e9);
      const isAll = this.awake.size + 1 === s.goals.length;
      this.awake.add(g.goal.id);
      this.reach = isAll ? 190 : REACH;
      this.run = 0;
      for (let i = 0; i < N * N; i += 1)
        this.way[i] = Math.hypot(
          worldOf(i % N) - g.goal.x,
          worldOf(Math.floor(i / N)) - g.goal.z
        );
      // Woken on an earlier day: it is green already.
      if (s.t < 0.5) this.colour(s, 1e9);
    }
    if (this.run < 0 || dt <= 0) return;
    this.run += dt * (this.reach > REACH ? 30 : 11);
    this.colour(s, this.run);
  }

  private colour(s: Session, run: number): void {
    const { woken, way, reach } = this;
    const { stuff } = s.field;
    const isAll = reach > REACH;
    for (let i = 0; i < N * N; i += 1) {
      const far = way[i];
      if (far > run || far > reach * 1.3) continue;
      const kind = stuff[i];
      const most =
        kind === STUFF.grass
          ? 0.95
          : kind === STUFF.earth
            ? isAll
              ? 0.62
              : 0.5
            : kind === STUFF.sand
              ? 0.3
              : 0;
      // Thinner towards its edge, or there would be a rim to it.
      const edge = isAll
        ? 1
        : Math.min(1, Math.max(0, (reach * 1.3 - far) / (reach * 0.75)));
      const now = Math.min(1, (run - far) / 9) * edge * most;
      if (now > woken[i]) woken[i] = now;
    }
    if (run > reach * 1.3 + 9) this.run = -1;
  }

  /** What the rules say now, into the pictures. */
  take(f: Field): void {
    const { heights: h, matter: m, flow, inWay, woken } = this;
    const { ground, water, lava, silt, stuff, damp, green, vx, vz } = f;
    for (let i = 0, j = 0; i < N * N; i += 1, j += 4) {
      const w = water[i];
      h[j] = ground[i];
      h[j + 1] = w;
      h[j + 2] = lava[i];
      h[j + 3] = silt[i];
      m[j] = stuff[i];
      m[j + 1] = damp[i] * 255;
      m[j + 2] = Math.max(green[i], woken[i]) * 255;
      if (w <= 0.004) {
        m[j + 3] = 0;
        flow[j] = 128;
        flow[j + 1] = 128;
        flow[j + 2] = 0;
        flow[j + 3] = 0;
        continue;
      }
      // A little silt hardly shows; much of it hides the bed.
      const mud = silt[i] / w - 0.006;
      m[j + 3] = mud > 0 ? Math.min(255, mud * 7000) : 0;
      const x = Math.max(-1, Math.min(1, vx[i] / 18));
      const z = Math.max(-1, Math.min(1, vz[i] / 18));
      flow[j] = 128.5 + 127 * (x < 0 ? -Math.sqrt(-x) : Math.sqrt(x));
      flow[j + 1] = 128.5 + 127 * (z < 0 ? -Math.sqrt(-z) : Math.sqrt(z));
      flow[j + 2] = Math.min(255, Math.sqrt(w / 4) * 255);
      flow[j + 3] = this.whiteAt(f, i, inWay[i]);
    }
    this.tH.needsUpdate = true;
    this.tM.needsUpdate = true;
    this.tF.needsUpdate = true;
  }

  /** How hard the water breaks in a cell, 0 to 255. */
  private whiteAt(f: Field, i: number, isInWay: number): number {
    const { ground, water, vx, vz } = f;
    const x = i % N;
    if (x < 1 || x > N - 2 || i < N || i >= N * (N - 1)) return 0;
    const [u, v] = [vx[i], vz[i]];
    const fast = u * u + v * v;
    if (fast < 1) return 0;
    const s = Math.sqrt(fast);
    const level = ground[i] + water[i];
    // What is ahead: a bank it runs into, or dry ground it runs out over.
    const ax = i + (u > 0 ? 1 : -1);
    const az = i + (v > 0 ? N : -N);
    let much = 0;
    for (const [at, into] of [
      [ax, Math.abs(u)],
      [az, Math.abs(v)],
    ]) {
      if (water[at] > 0.03) continue;
      if (ground[at] < level + 0.1) much += into > 1.2 ? 0.9 : 0;
      else much += Math.max(0, into - 2.5) * 0.1;
    }
    // Where it runs up against slower water, or goes down a step.
    const press = vx[i - 1] - vx[i + 1] + vz[i - N] - vz[i + N];
    much += Math.max(0, press - PRESS) * 0.09;
    const drop =
      (u / s) * (ground[i - 1] + water[i - 1] - ground[i + 1] - water[i + 1]) +
      (v / s) * (ground[i - N] + water[i - N] - ground[i + N] - water[i + N]);
    much += Math.max(0, drop - DROP) * 1.1 * Math.min(1, s / 7);
    much += isInWay ? s * 0.07 : 0;
    return Math.min(255, much * Math.min(1, water[i] * 6) * 255);
  }

  /** How hard the water breaks in this cell, 0 to 1. */
  rough(i: number): number {
    return this.flow[i * 4 + 3] / 255;
  }
  isFlood = false;

  /** White water here, all at once. */
  splat(x: number, z: number, r: number, much: number): void {
    const list = this.foamM.uniforms.uSplat.value as Vector4[];
    list[this.splats % SPLATS].set(x, z, r, much);
    this.splats += 1;
  }

  /** Works out both pictures. `dt` 0: only where the light falls. */
  draw(r: WebGLRenderer, dt: number): void {
    const isAuto = r.autoClear;
    r.autoClear = false;
    this.quad.material = this.reliefM;
    r.setRenderTarget(this.relief);
    if (!this.isFresh) {
      const high = RELIEF / STRIPS;
      this.relief.scissorTest = true;
      this.relief.scissor.set(0, this.strip * high, RELIEF, high);
      r.setRenderTarget(this.relief);
      this.strip = (this.strip + 1) % STRIPS;
    }
    r.render(this.room, this.eye);
    this.relief.scissorTest = false;

    if (this.isFresh) {
      for (const f of this.foam) {
        r.setRenderTarget(f);
        r.clear();
      }
      this.isFresh = false;
    }
    if (dt > 0) {
      const [from, to] = this.foam;
      const { uniforms: u } = this.foamM;
      u.tBefore.value = from.texture;
      u.uDt.value = dt;
      u.uTurn.value = Math.random();
      this.quad.material = this.foamM;
      r.setRenderTarget(to);
      r.render(this.room, this.eye);
      this.foam = [to, from];
      this.u.tFoam.value = to.texture;
      for (const s of u.uSplat.value as Vector4[]) s.w = 0;
    }
    r.setRenderTarget(null);
    r.autoClear = isAuto;
  }

  dispose(): void {
    for (const t of [this.tH, this.tM, this.tF, this.tFirst]) t.dispose();
    for (const t of [this.relief, ...this.foam]) t.dispose();
    this.reliefM.dispose();
    this.foamM.dispose();
    this.quad.geometry.dispose();
  }
}
