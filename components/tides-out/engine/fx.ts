import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import type { Drive } from "@/lib/tides-out/drive";

/** Dust, spray, bubbles, sparkles and confetti: one draw for all of them. */
const MOST = 1100;

export type Speck =
  "dust" | "drop" | "bubble" | "star" | "paper" | "heart" | "blob";
const SHAPE: Readonly<Record<Speck, number>> = {
  dust: 0,
  drop: 1,
  bubble: 2,
  star: 3,
  paper: 4,
  heart: 5,
  blob: 6,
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
      uniforms: { uPx: { value: 800 } },
      vertexShader: /* glsl */ `
uniform float uPx;
attribute vec4 a;
attribute vec3 tint;
varying vec4 vA;
varying vec3 vC;
void main() {
  vA = a;
  vC = tint;
  vec4 e = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * e;
  gl_PointSize = a.y > 0.0 ? min(500.0, a.x * uPx * projectionMatrix[1][1] / max(1.0, -e.z)) : 0.0;
}`,
      fragmentShader: /* glsl */ `
varying vec4 vA;
varying vec3 vC;
void main() {
  if (vA.y <= 0.0) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float s = sin(vA.w), k = cos(vA.w);
  vec2 w = mat2(k, -s, s, k) * q;
  float r = length(q);
  float alpha;
  vec3 c = vC;
  if (vA.z < 0.5) {
    alpha = (1.0 - smoothstep(0.1, 1.0, r)) * 0.38 * smoothstep(0.0, 0.5, vA.y);
    c *= 1.0 - 0.2 * q.y;
  } else if (vA.z < 1.5) {
    alpha = 1.0 - smoothstep(0.6, 1.0, r);
    c += 0.4 * (1.0 - smoothstep(0.0, 0.5, length(q + 0.3)));
    alpha *= smoothstep(0.0, 0.25, vA.y);
  } else if (vA.z < 2.5) {
    alpha = smoothstep(0.62, 0.82, r) * (1.0 - smoothstep(0.88, 1.0, r)) + 0.8 * (1.0 - smoothstep(0.1, 0.24, length(q + vec2(0.35)))) + 0.12 * step(r, 0.85);
  } else if (vA.z < 3.5) {
    float ray = max(0.0, 1.0 - abs(w.x) * 7.0) * max(0.0, 1.0 - abs(w.y)) + max(0.0, 1.0 - abs(w.y) * 7.0) * max(0.0, 1.0 - abs(w.x));
    alpha = clamp(ray + 0.7 * (1.0 - smoothstep(0.0, 0.35, r)), 0.0, 1.0) * smoothstep(0.0, 0.4, vA.y);
    c *= 1.6;
  } else if (vA.z > 5.5) {
    alpha = (1.0 - smoothstep(0.45, 1.0, r)) * 0.9 * smoothstep(0.0, 0.35, vA.y);
    c *= 1.15;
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
  gl_FragColor = vec4(c, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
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

/** Where the wheels have been. */
const LONG = 420;

export class Tracks {
  readonly mesh: InstancedMesh;
  private at = 0;
  private rolled = 0;

  constructor(color: number) {
    this.mesh = new InstancedMesh(
      new PlaneGeometry(1.25, 1).rotateX(-Math.PI / 2),
      new MeshLambertMaterial({
        color,
        transparent: true,
        map: tread(),
        opacity: 0.34,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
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
  }

  update(
    d: Drive,
    speed: number,
    ground: (x: number, z: number) => number,
    dt: number
  ): void {
    if (d.isAir) {
      this.rolled = 0;
      return;
    }
    this.rolled += speed * dt;
    if (this.rolled < 1.6) return;
    const long = Math.min(5, this.rolled);
    this.rolled = 0;
    const c = Math.cos(d.yaw);
    const s = Math.sin(d.yaw);
    for (const side of [-1, 1]) {
      const x = d.x - c * 2.9 - s * side * 2.4;
      const z = d.z - s * 2.9 + c * side * 2.4;
      const y = ground(x, z);
      // Not up on a ramp.
      if (d.y > y + 1.2) continue;
      P.set(x, y + 0.12, z);
      const go = speed > 1 ? Math.atan2(d.vz, d.vx) : d.yaw;
      F.set(Math.cos(go), 0, Math.sin(go));
      F.y = (ground(x + F.x, z + F.z) - ground(x - F.x, z - F.z)) / 2;
      F.normalize();
      R.set(-F.z, 0, F.x);
      R.y = (ground(x + R.x, z + R.z) - ground(x - R.x, z - R.z)) / 2;
      R.normalize();
      U.crossVectors(R, F).normalize();
      R.crossVectors(F, U).normalize();
      M.makeBasis(R, U, F.negate());
      Q.setFromRotationMatrix(M);
      M.compose(P, Q, S.set(1, 1, long));
      this.at = (this.at + 1) % LONG;
      this.mesh.setMatrixAt(this.at, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    const paint = this.mesh.material as MeshLambertMaterial;
    paint.map?.dispose();
    paint.dispose();
    this.mesh.dispose();
  }
}

/** Chevrons with soft sides, which meet end to end. */
function tread(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const g = c.getContext("2d")!;
  const image = g.createImageData(32, 32);
  for (let y = 0; y < 32; y += 1)
    for (let x = 0; x < 32; x += 1) {
      const side = Math.abs(x - 15.5) / 16;
      const soft = Math.min(1, (1 - side) * 3);
      const bar = (y + side * 14) % 16 < 8 ? 1 : 0.45;
      image.data.set([255, 255, 255, 255 * soft * bar], (y * 32 + x) * 4);
    }
  g.putImageData(image, 0, 0);
  return new CanvasTexture(c);
}

const M = new Matrix4();
const P = new Vector3();
const F = new Vector3();
const R = new Vector3();
const U = new Vector3();
const S = new Vector3();
const Q = new Quaternion();
