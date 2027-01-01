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
/** Shallower than this is dry. */
const THIN = 0.004;
/** More things than any valley has standing in it. */
const MOST_STAND = 256;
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

/** A speed, -18 to 18 units a second, in a byte: finest where it is slow. */
function wayOf(v: number): number {
  if (v < 0) return 128.5 - 127 * (v > -18 ? Math.sqrt(v / -18) : 1);
  return 128.5 + 127 * (v < 18 ? Math.sqrt(v / 18) : 1);
}

/** How hard the water breaks in a cell, 0 to 255, where it isn't still. */
function whiteAt(
  ground: Float32Array,
  water: Float32Array,
  vx: Float32Array,
  vz: Float32Array,
  i: number,
  isInWay: number
): number {
  const x = i & (N - 1);
  if (x < 1 || x > N - 2 || i < N || i >= N * (N - 1)) return 0;
  const u = vx[i];
  const v = vz[i];
  const s = Math.sqrt(u * u + v * v);
  const level = ground[i] + water[i];
  let much = 0;
  // What is ahead: a bank it runs into, or dry ground it runs out over.
  let at = i + (u > 0 ? 1 : -1);
  let into = u > 0 ? u : -u;
  if (water[at] <= 0.03) {
    if (ground[at] < level + 0.1) much += into > 1.2 ? 0.9 : 0;
    else if (into > 2.5) much += (into - 2.5) * 0.1;
  }
  at = i + (v > 0 ? N : -N);
  into = v > 0 ? v : -v;
  if (water[at] <= 0.03) {
    if (ground[at] < level + 0.1) much += into > 1.2 ? 0.9 : 0;
    else if (into > 2.5) much += (into - 2.5) * 0.1;
  }
  // Where it runs up against slower water, or goes down a step.
  const press = vx[i - 1] - vx[i + 1] + vz[i - N] - vz[i + N];
  if (press > PRESS) much += (press - PRESS) * 0.09;
  const drop =
    (u / s) * (ground[i - 1] + water[i - 1] - ground[i + 1] - water[i + 1]) +
    (v / s) * (ground[i - N] + water[i - N] - ground[i + N] - water[i + N]);
  if (drop > DROP) much += (drop - DROP) * 1.1 * (s < 7 ? s / 7 : 1);
  if (isInWay) much += s * 0.07;
  const deep = water[i] * 6;
  const white = much * (deep < 1 ? deep : 1) * 255;
  // Whole: a number with a fraction would be an object each time.
  return white < 255 ? Math.floor(white) : 255;
}

export class Land {
  private readonly heights = new Float32Array(N * N * 4);
  /** Four bytes a cell: its sort, how damp, how green, how muddy. */
  readonly matter = new Uint8Array(N * N * 4);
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
    // Everything once, whatever was wet before.
    this.from.fill(0);
    this.to.fill(N - 1);
    this.take(f, true);
  }

  /** Things that stand in the way of the water: it breaks round them. */
  private readonly inWay = new Uint8Array(N * N);

  /** What stood in the way the last time, and where: it seldom changes. */
  private readonly stood = new Float32Array(MOST_STAND * 4);
  private standing = -1;

  /** Where the current will break, and where a flood comes from. */
  watch(s: Session): void {
    if (this.hasMoved(s)) this.findInWay(s);
    this.isFlood = s.gate === 2;
    const list = this.foamM.uniforms.uSpring.value as Vector4[];
    let n = 0;
    for (const q of s.valley.sources) {
      if (q.kind !== "water" || n === SPRINGS) continue;
      list[n].set(q.x, q.z, q.r + 2, this.isFlood ? 1 : 0);
      n += 1;
    }
    for (; n < SPRINGS; n += 1) list[n].set(0, 0, 0, 0);
  }

  /** Has anything that stands fast come, gone or been moved? */
  private hasMoved(s: Session): boolean {
    const { stood } = this;
    let k = 0;
    let has = false;
    for (const t of s.things) {
      if (t.state !== "fixed" || k === stood.length) continue;
      const { x, z, yaw, size } = t;
      if (
        stood[k] !== Math.fround(x) ||
        stood[k + 1] !== Math.fround(z) ||
        stood[k + 2] !== Math.fround(yaw) ||
        stood[k + 3] !== Math.fround(size)
      ) {
        has = true;
        stood[k] = x;
        stood[k + 1] = z;
        stood[k + 2] = yaw;
        stood[k + 3] = size;
      }
      k += 4;
    }
    if (k !== this.standing) has = true;
    this.standing = k;
    return has;
  }

  private findInWay(s: Session): void {
    this.inWay.fill(0);
    for (const t of s.things) {
      if (t.state !== "fixed") continue;
      const r = KINDS[t.kind].r * t.size;
      if (t.kind !== "bridge") this.ringed(t.x, t.z, r * 0.8);
      else
        // Only its feet are in the water.
        for (const side of [-0.8, 0.8])
          this.ringed(
            t.x + Math.cos(t.yaw) * r * side,
            t.z - Math.sin(t.yaw) * r * side,
            0.5
          );
    }
  }

  private ringed(x: number, z: number, r: number): void {
    const from = (n: number) => Math.max(1, Math.floor((n + HALF) * 2));
    const [x1, z1] = [Math.min(N - 2, from(x + r + 1)), from(z + r + 1)];
    for (let k = from(z - r - 1); k <= Math.min(N - 2, z1); k += 1)
      for (let i = from(x - r - 1); i <= x1; i += 1) {
        const d = Math.hypot(worldOf(i) - x, worldOf(k) - z) - r;
        if (Math.abs(d) < 0.7) this.inWay[k * N + i] = 1;
      }
  }

  /** Green that comes of a place waking, over what the damp brings. */
  private readonly woken = new Float32Array(N * N);
  /** For each cell, how far the waking has to run to get there. */
  private readonly way = new Float32Array(N * N);
  private readonly awake = new Set<string>();
  /** How far it has run; under 0: nothing is running. */
  private run = -1;
  private reach = 0;
  get isWaking(): boolean {
    return this.run >= 0;
  }
  /** Its first and last column, and its first and last row. */
  private box: [number, number, number, number] = [0, N - 1, 0, N - 1];

  /** Colour runs out over the land from a place that wakes. */
  wake(s: Session, dt: number): void {
    let done = 0;
    for (const g of s.goals) if (g.isDone) done += 1;
    if (done < this.awake.size) {
      this.awake.clear();
      this.woken.fill(0);
      this.run = -1;
    }
    for (const g of s.goals) {
      if (!g.isDone || this.awake.has(g.goal.id)) continue;
      if (this.run >= 0) this.colour(s, 1e9);
      const isAll = this.awake.size + 1 === s.goals.length;
      this.awake.add(g.goal.id);
      this.reach = isAll ? 190 : REACH;
      this.run = 0;
      const { x, z } = g.goal;
      for (let k = 0, i = 0; k < N; k += 1) {
        const dz = worldOf(k) - z;
        for (let c = 0; c < N; c += 1, i += 1) {
          const dx = worldOf(c) - x;
          this.way[i] = Math.sqrt(dx * dx + dz * dz);
        }
      }
      // Only so much of the land can be reached.
      const cell = (n: number) =>
        Math.min(N - 1, Math.max(0, Math.floor((n + HALF) * 2)));
      const far = this.reach * 1.3 + 1;
      this.box = [cell(x - far), cell(x + far), cell(z - far), cell(z + far)];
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
    const [x0, x1, z0, z1] = this.box;
    const most = Math.min(run, reach * 1.3);
    for (let z = z0; z <= z1; z += 1)
      for (let i = z * N + x0, end = z * N + x1; i <= end; i += 1) {
        const far = way[i];
        if (far > most) continue;
        const kind = stuff[i];
        const green =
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
        const now = Math.min(1, (run - far) / 9) * edge * green;
        if (now > woken[i]) woken[i] = now;
      }
    if (run > reach * 1.3 + 9) this.run = -1;
  }

  /** The first and last wet cell of each row, now and the last time. */
  private readonly from = new Int16Array(N);
  private readonly to = new Int16Array(N);

  /**
   * What the rules say now, into the pictures. This is run for every cell of
   * every frame, so there is nothing in here that makes a list or an object,
   * and three short loops: one long one is twice as slow. The heights go
   * whole; the rest (colours, foam) every other row each time, which nobody
   * sees, unless `isAll`.
   */
  take(f: Field, isAll = false): void {
    this.takeHeights(f.ground, f.water, f.lava, f.silt);
    this.odd = 1 - this.odd;
    for (let z = isAll ? 0 : this.odd; z < N; z += isAll ? 1 : 2) {
      this.takeMatter(z, f.stuff, f.damp, f.green);
      this.takeFlow(z, f.ground, f.water, f.silt, f.vx, f.vz);
    }
    this.tH.needsUpdate = true;
    this.tM.needsUpdate = true;
    this.tF.needsUpdate = true;
  }

  private odd = 0;

  private takeHeights(
    ground: Float32Array,
    water: Float32Array,
    lava: Float32Array,
    silt: Float32Array
  ): void {
    const { heights: h } = this;
    for (let i = 0, j = 0; i < N * N; i += 1, j += 4) {
      h[j] = ground[i];
      h[j + 1] = water[i];
      h[j + 2] = lava[i];
      h[j + 3] = silt[i];
    }
  }

  private takeMatter(
    z: number,
    stuff: Uint8Array,
    damp: Float32Array,
    green: Float32Array
  ): void {
    const { matter: m, woken } = this;
    const end = (z + 1) * N;
    for (let i = z * N, j = i * 4; i < end; i += 1, j += 4) {
      const grown = green[i];
      const woke = woken[i];
      m[j] = stuff[i];
      m[j + 1] = damp[i] * 255;
      m[j + 2] = (grown > woke ? grown : woke) * 255;
    }
  }

  private takeFlow(
    z: number,
    ground: Float32Array,
    water: Float32Array,
    silt: Float32Array,
    vx: Float32Array,
    vz: Float32Array
  ): void {
    const { from, to, inWay, flow, matter } = this;
    const row = z * N;
    let l = 0;
    while (l < N && water[row + l] <= THIN) l += 1;
    let r = N - 1;
    while (r > l && water[row + r] <= THIN) r -= 1;
    // Also where it was wet the last time, to wipe that.
    const start = row + (l < from[z] ? l : from[z]);
    const end = row + (l < N && r > to[z] ? r : to[z]);
    from[z] = l;
    to[z] = l < N ? r : -1;
    for (let i = start, j = start * 4; i <= end; i += 1, j += 4) {
      const w = water[i];
      if (w <= THIN) {
        matter[j + 3] = 0;
        flow[j] = 128;
        flow[j + 1] = 128;
        flow[j + 2] = 0;
        flow[j + 3] = 0;
        continue;
      }
      // A little silt hardly shows; much of it hides the bed.
      const mud = (silt[i] / w - 0.006) * 7000;
      matter[j + 3] = mud > 0 ? (mud < 255 ? mud : 255) : 0;
      const u = vx[i];
      const v = vz[i];
      flow[j] = wayOf(u);
      flow[j + 1] = wayOf(v);
      flow[j + 2] = w < 4 ? Math.sqrt(w / 4) * 255 : 255;
      flow[j + 3] =
        u * u + v * v < 1 ? 0 : whiteAt(ground, water, vx, vz, i, inWay[i]);
    }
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
