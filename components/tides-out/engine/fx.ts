import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import type { Drive } from "@/lib/tides-out/drive";
import { AIR } from "./air";

/** Dust, spray, bubbles, sparkles and confetti: one draw for all of them. */
const MOST = 1100;

export type Speck =
  "dust" | "drop" | "bubble" | "star" | "paper" | "heart" | "blob" | "flame";
const SHAPE: Readonly<Record<Speck, number>> = {
  dust: 0,
  drop: 1,
  bubble: 2,
  star: 3,
  paper: 4,
  heart: 5,
  blob: 6,
  flame: 7,
};

export interface Puff {
  kind: Speck;
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  size: number;
  /** Seconds. */
  life: number;
  color: Color;
  /** Pulled down this hard. */
  fall?: number;
  /** Grows by this much over its life. */
  grow?: number;
}

export class Specks {
  readonly points: Points;
  private readonly g = new BufferGeometry();
  private readonly m: ShaderMaterial;
  private readonly p = new Float32Array(MOST * 3);
  private readonly v = new Float32Array(MOST * 3);
  /** Size, how much is left (1 to 0), shape, spin. */
  private readonly a = new Float32Array(MOST * 4);
  private readonly c = new Float32Array(MOST * 3);
  private readonly more = new Float32Array(MOST * 4);
  private at = 0;

  constructor() {
    const attr = (name: string, data: Float32Array, n: number) => {
      const b = new BufferAttribute(data, n);
      b.setUsage(DynamicDrawUsage);
      this.g.setAttribute(name, b);
    };
    attr("position", this.p, 3);
    attr("a", this.a, 4);
    attr("tint", this.c, 3);
    this.m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: { uPx: { value: 800 }, uGrain: AIR.uGrain },
      vertexShader: /* glsl */ `
uniform float uPx;
attribute vec4 a;
attribute vec3 tint;
varying vec4 vA;
varying vec3 vC;
varying float vNear;
void main() {
  vA = a;
  vC = tint;
  vec4 e = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * e;
  // Not a wall of it in front of the eyes.
  vNear = smoothstep(a.x * 0.6, a.x * 1.4 + 7.0, -e.z);
  gl_PointSize = a.y > 0.0 ? min(500.0, a.x * uPx * projectionMatrix[1][1] / max(1.0, -e.z)) : 0.0;
}`,
      fragmentShader: /* glsl */ `
uniform sampler2D uGrain;
varying vec4 vA;
varying vec3 vC;
varying float vNear;
void main() {
  if (vA.y <= 0.0) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float s = sin(vA.w), k = cos(vA.w);
  vec2 w = mat2(k, -s, s, k) * q;
  float r = length(q);
  float alpha;
  // How much of it covers what is behind, and how much only adds light.
  float solid = 1.0;
  vec3 c = vC;
  if (vA.z < 0.5) {
    // Billows, worn thin as they go, lit from above.
    float puff = texture2D(uGrain, w * 0.09 + fract(vA.w * 0.11)).r;
    float thin = 1.0 - vA.y;
    float body = 1.0 - smoothstep(0.15, 0.95, r + (puff - 0.42) * (1.1 + thin));
    alpha = body * 0.42 * smoothstep(0.0, 0.7, vA.y) * smoothstep(1.0, 0.9, vA.y) * vNear;
    c *= 0.92 - 0.3 * q.y + 0.5 * (puff - 0.5);
  } else if (vA.z < 1.5) {
    alpha = 1.0 - smoothstep(0.6, 1.0, r);
    c += 0.4 * (1.0 - smoothstep(0.0, 0.5, length(q + 0.3)));
    alpha *= smoothstep(0.0, 0.25, vA.y);
  } else if (vA.z < 2.5) {
    alpha = smoothstep(0.62, 0.82, r) * (1.0 - smoothstep(0.88, 1.0, r)) + 0.8 * (1.0 - smoothstep(0.1, 0.24, length(q + vec2(0.35)))) + 0.12 * step(r, 0.85);
  } else if (vA.z < 3.5) {
    float ray = max(0.0, 1.0 - abs(w.x) * 7.0) * max(0.0, 1.0 - abs(w.y)) + max(0.0, 1.0 - abs(w.y) * 7.0) * max(0.0, 1.0 - abs(w.x));
    alpha = clamp(ray + 0.7 * (1.0 - smoothstep(0.0, 0.35, r)), 0.0, 1.0) * smoothstep(0.0, 0.4, vA.y);
    c *= 2.6;
    solid = 0.4;
  } else if (vA.z > 6.5) {
    // Fire: white hot, then yellow, then red, torn at the edges.
    float tear = texture2D(uGrain, w * 0.13 + fract(vA.w * 0.17)).r;
    float heat = clamp(vA.y * 1.25 - r * 0.95 - (tear - 0.45) * 1.5, 0.0, 1.0);
    alpha = smoothstep(0.02, 0.3, heat) * vNear;
    c = mix(vec3(0.7, 0.05, 0.0), vec3(1.0, 0.27, 0.0), smoothstep(0.0, 0.4, heat));
    c = mix(c, vec3(1.35, 0.85, 0.08), smoothstep(0.4, 0.85, heat));
    solid = 0.85;
  } else if (vA.z > 5.5) {
    alpha = (1.0 - smoothstep(0.45, 1.0, r)) * 0.9 * smoothstep(0.0, 0.35, vA.y);
    c *= 1.3;
    alpha *= vNear;
  } else if (vA.z > 4.5) {
    vec2 h = vec2(abs(q.x), -q.y) * 1.15;
    float low = h.y + 0.15 - sqrt(max(0.0, h.x)) * 0.62;
    alpha = (1.0 - smoothstep(0.62, 0.7, length(vec2(h.x, low)))) * smoothstep(0.0, 0.3, vA.y);
    c *= 1.0 - 0.25 * q.y;
  } else {
    // Paper, turning over as it falls.
    alpha = step(abs(w.x), 0.62) * step(abs(w.y), 0.1 + 0.5 * abs(cos(vA.w * 2.3)));
  }
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * solid);
}`,
    });
    this.points = new Points(this.g, this.m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
  }

  add(q: Puff): void {
    const i = this.at;
    this.at = (i + 1) % MOST;
    this.p.set([q.x, q.y, q.z], i * 3);
    this.v.set([q.vx ?? 0, q.vy ?? 0, q.vz ?? 0], i * 3);
    this.a.set([q.size, 1, SHAPE[q.kind], Math.random() * 6.3], i * 4);
    q.color.toArray(this.c, i * 3);
    this.more.set(
      [
        1 / q.life,
        q.fall ?? 0,
        q.size * (q.grow ?? 0),
        q.kind === "paper" ? 4 : 0.6,
      ],
      i * 4
    );
  }

  /** All ways at once. */
  burst(
    n: number,
    from: Omit<Puff, "vx" | "vy" | "vz">,
    out: number,
    up: number
  ): void {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const k = out * (0.35 + 0.65 * Math.random());
      this.add({
        ...from,
        size: from.size * (0.6 + 0.7 * Math.random()),
        life: from.life * (0.7 + 0.5 * Math.random()),
        vx: Math.cos(a) * k,
        vy: up * (0.4 + 0.8 * Math.random()),
        vz: Math.sin(a) * k,
      });
    }
  }

  update(dt: number, px: number): void {
    const { p, v, a, more } = this;
    for (let i = 0; i < MOST; i += 1) {
      const k = i * 4;
      if (a[k + 1] <= 0) continue;
      a[k + 1] -= more[k] * dt;
      a[k] += more[k + 2] * more[k] * dt;
      a[k + 3] += more[k + 3] * dt;
      const j = i * 3;
      v[j + 1] -= more[k + 1] * dt;
      const slow = Math.exp(-1.2 * dt);
      v[j] *= slow;
      v[j + 2] *= slow;
      p[j] += v[j] * dt;
      p[j + 1] += v[j + 1] * dt;
      p[j + 2] += v[j + 2] * dt;
    }
    for (const n of ["position", "a", "tint"])
      this.g.getAttribute(n).needsUpdate = true;
    this.m.uniforms.uPx.value = px;
  }

  clear(): void {
    for (let i = 0; i < MOST; i += 1) this.a[i * 4 + 1] = 0;
  }

  dispose(): void {
    this.g.dispose();
    this.m.dispose();
  }
}

/** Where the wheels have been: a strip for each side, joined end to end. */
const LONG = 460;

export class Tracks {
  readonly mesh: InstancedMesh;
  private readonly made: InstancedBufferAttribute;
  private readonly now = { value: 0 };
  /** The sand pushed up beside them. */
  readonly bank = new Color(0xffffff);
  private at = 0;
  private rolled = 0;
  /** Where each side was last pressed in, or null: off the ground. */
  private readonly last: ([number, number] | null)[] = [null, null];

  constructor(color: number) {
    const g = new PlaneGeometry(1.5, 1).rotateX(-Math.PI / 2);
    // How far she had rolled at its ends, and when.
    this.made = new InstancedBufferAttribute(new Float32Array(LONG * 3), 3);
    this.made.setUsage(DynamicDrawUsage);
    g.setAttribute("made", this.made);
    this.mesh = new InstancedMesh(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
        uniforms: {
          uNow: this.now,
          uColor: { value: new Color(color) },
          uBank: { value: this.bank },
        },
        vertexShader: `attribute vec3 made;
uniform float uNow;
varying vec2 vU;
varying float vK;
void main() {
  vU = vec2(uv.x * 2.0 - 1.0, mix(made.x, made.y, uv.y));
  vec4 e = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vK = (1.0 - smoothstep(0.55, 1.0, (uNow - made.z) / ${LONG}.0)) * (1.0 - smoothstep(90.0, 240.0, -e.z));
  gl_Position = projectionMatrix * e;
}`,
        fragmentShader: `uniform vec3 uColor;
uniform vec3 uBank;
varying vec2 vU;
varying float vK;
void main() {
  float side = abs(vU.x);
  float bar = abs(fract(vU.y * 0.95 + side * 0.55) - 0.5) * 2.0;
  float w = fwidth(vU.y) * 1.9;
  float cut = mix(smoothstep(0.42 - w, 0.58 + w, bar), 0.5, clamp(w * 1.4, 0.0, 1.0));
  // Pressed in, with a soft bank pushed up at each side.
  float bed = 1.0 - smoothstep(0.62, 0.82, side);
  float bank = smoothstep(0.66, 0.84, side) * (1.0 - smoothstep(0.84, 1.0, side));
  float dark = bed * mix(0.2, 0.5, cut) * vK;
  float light = bank * 0.3 * vK;
  gl_FragColor = vec4((uColor * dark + uBank * light), dark + light);
}`,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
      }),
      LONG
    );
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.clear();
  }

  clear(): void {
    M.makeScale(0, 0, 0);
    for (let i = 0; i < LONG; i += 1) this.mesh.setMatrixAt(i, M);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.last[0] = this.last[1] = null;
  }

  update(
    d: Drive,
    speed: number,
    ground: (x: number, z: number) => number,
    dt: number
  ): void {
    if (d.isAir || d.ride) {
      this.last[0] = this.last[1] = null;
      return;
    }
    this.rolled += speed * dt;
    const c = Math.cos(d.yaw);
    const s = Math.sin(d.yaw);
    for (const k of [0, 1]) {
      const side = k ? 2.4 : -2.4;
      const x = d.x - c * 2.9 - s * side;
      const z = d.z - s * 2.9 + c * side;
      const from = this.last[k];
      // Not up on a ramp.
      if (d.y > ground(x, z) + 1.2) {
        this.last[k] = null;
        continue;
      }
      const long = from ? Math.hypot(x - from[0], z - from[1]) : 0;
      if (from && long < 1.5) continue;
      this.last[k] = [x, z];
      if (!from || long > 9) continue;
      P.set((x + from[0]) / 2, 0, (z + from[1]) / 2);
      P.y = ground(P.x, P.z) + 0.1;
      F.set(x - from[0], ground(x, z) - ground(from[0], from[1]), z - from[1]);
      F.normalize();
      R.set(-F.z, 0, F.x).normalize();
      R.y = (ground(P.x + R.x, P.z + R.z) - ground(P.x - R.x, P.z - R.z)) / 2;
      R.normalize();
      U.crossVectors(R, F).normalize();
      R.crossVectors(F, U).normalize();
      M.makeBasis(R, U, F.negate());
      Q.setFromRotationMatrix(M);
      // A little over, so that no seam shows in a bend.
      M.compose(P, Q, S.set(1, 1, long + 0.12));
      this.at = (this.at + 1) % LONG;
      this.now.value += 1;
      this.mesh.setMatrixAt(this.at, M);
      this.made.setXYZ(
        this.at,
        this.rolled - long,
        this.rolled,
        this.now.value
      );
      this.made.needsUpdate = true;
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
    this.mesh.dispose();
  }
}

const M = new Matrix4();
const P = new Vector3();
const F = new Vector3();
const R = new Vector3();
const U = new Vector3();
const S = new Vector3();
const Q = new Quaternion();
