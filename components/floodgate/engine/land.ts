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
  RGFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { N } from "@/lib/floodgate/grid";
import type { Field } from "@/lib/floodgate/types";
import { FIELD, type Shared } from "./glsl";

/**
 * The ground as the shaders read it. Heights go up whole every frame; from
 * them two small pictures are worked out on the GPU: `relief` (where the
 * sun reaches, how hollow a place is, how near lava glows) and `foam`, which
 * drifts with the water.
 */

const RELIEF = 512;
const FOAM = 512;
/** The relief is worked out a strip at a time: hills change slowly. */
const STRIPS = 8;
const SPLATS = 4;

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
  gl_FragColor = vec4(lit * lit * (3.0 - 2.0 * lit), 1.0 - clamp(hollow / 9.0, 0.0, 0.85), clamp(glow / 8.0, 0.0, 1.0), 1.0);
}`;

const FOAM_FRAG = /* glsl */ `${FIELD}
uniform sampler2D tBefore;
uniform sampler2D tRip;
uniform float uDt;
uniform vec4 uSplat[${SPLATS}];
varying vec2 vP;
void main() {
  vec4 h = groundAt(vP);
  vec2 v = flowAt(vP);
  float s = length(v);
  float f = texture2D(tBefore, onMap(vP - v * uDt)).r;
  float wet = smoothstep(0.02, 0.12, h.y);
  // It clings in the slow places and is torn up by the fast ones.
  f *= exp(-uDt * 0.8);
  float e = 0.75;
  vec4 a = groundAt(vP + vec2(e, 0.0)), b = groundAt(vP - vec2(e, 0.0));
  vec4 c = groundAt(vP + vec2(0.0, e)), d = groundAt(vP - vec2(0.0, e));
  vec2 fall = vec2(b.x + b.y - a.x - a.y, d.x + d.y - c.x - c.y) / (2.0 * e);
  float steep = length(fall);
  float grain = texture2D(tRip, vP * 0.17 + v * 0.02 * sin(uTime)).b;
  float more = smoothstep(6.0, 13.0, s) * 0.5;
  more += smoothstep(0.45, 1.3, steep) * smoothstep(2.0, 6.0, s) * 1.3;
  // The front: water with dry ground ahead of it.
  vec2 ahead = vP + v / max(s, 0.01) * 0.9;
  more += (1.0 - smoothstep(0.02, 0.08, groundAt(ahead).y)) * smoothstep(0.8, 3.0, s) * 2.6;
  // Fast water runs up against slow.
  more += smoothstep(2.0, 6.0, s - length(flowAt(vP + v * 0.22))) * 1.2;
  f += more * uDt * 1.9 * (0.1 + 3.2 * grain * grain) * (1.0 - f);
  for (int i = 0; i < ${SPLATS}; i += 1) {
    vec4 q = uSplat[i];
    if (q.w > 0.0) f += q.w * exp(-pow(length(vP - q.xy) / q.z, 2.0) * 2.0) * smoothstep(0.3, 0.65, grain);
  }
  float rub = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.6;
  gl_FragColor = vec4(clamp(f * wet, 0.0, 1.0) + rub / 255.0, 0.0, 0.0, 1.0);
}`;

export class Land {
  private readonly heights = new Float32Array(N * N * 4);
  private readonly matter = new Uint8Array(N * N * 4);
  private readonly flow = new Uint8Array(N * N * 2);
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
    const smooth = (
      data: Uint8Array<ArrayBuffer>,
      format: typeof RGBAFormat
    ) => {
      const t = new DataTexture(data, N, N, format, UnsignedByteType);
      t.minFilter = LinearFilter;
      t.magFilter = LinearFilter;
      return t;
    };
    this.tH = cells(this.heights);
    this.tFirst = cells(this.before);
    this.tM = smooth(this.matter, RGBAFormat);
    this.tF = smooth(this.flow, RGFormat as unknown as typeof RGBAFormat);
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
    this.take(f);
  }

  /** What the rules say now, into the pictures. */
  take(f: Field): void {
    const { heights: h, matter: m, flow } = this;
    const { ground, water, lava, silt, stuff, damp, green, vx, vz } = f;
    for (let i = 0, j = 0, k = 0; i < N * N; i += 1, j += 4, k += 2) {
      const w = water[i];
      h[j] = ground[i];
      h[j + 1] = w;
      h[j + 2] = lava[i];
      h[j + 3] = silt[i];
      m[j] = stuff[i];
      m[j + 1] = damp[i] * 255;
      m[j + 2] = green[i] * 255;
      m[j + 3] = w > 0.004 ? Math.min(255, (silt[i] / w) * 1500) : 0;
      if (w > 0.004) {
        const x = Math.max(-1, Math.min(1, vx[i] / 18));
        const z = Math.max(-1, Math.min(1, vz[i] / 18));
        flow[k] = 128.5 + 127 * (x < 0 ? -Math.sqrt(-x) : Math.sqrt(x));
        flow[k + 1] = 128.5 + 127 * (z < 0 ? -Math.sqrt(-z) : Math.sqrt(z));
      } else {
        flow[k] = 128;
        flow[k + 1] = 128;
      }
    }
    this.tH.needsUpdate = true;
    this.tM.needsUpdate = true;
    this.tF.needsUpdate = true;
  }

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

  /** Everything again: what was on the GPU is gone. */
  redo(): void {
    this.isFresh = true;
  }

  dispose(): void {
    for (const t of [this.tH, this.tM, this.tF, this.tFirst]) t.dispose();
    for (const t of [this.relief, ...this.foam]) t.dispose();
    this.reliefM.dispose();
    this.foamM.dispose();
    this.quad.geometry.dispose();
  }
}
