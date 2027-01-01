import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
} from "three";
import { FIELD, TAIL, type Shared } from "./glsl";

/** Soft things: the shadows under animals and of fish, and chimney smoke. */

const BLOT_VERT = /* glsl */ `${FIELD}
/** x, z, how long, which way. */
attribute vec4 place;
/** How dark, how wide for its length, 1 for a fish, its stride. */
attribute vec4 look;
varying vec2 vU;
varying vec2 vK;
void main() {
  vU = position.xz * 2.0;
  vK = vec2(look.x, look.z);
  vec2 q = position.xz * vec2(look.y, 1.0) * place.z;
  // A fish swims with its whole body, most with its tail.
  q.x += look.z * sin(look.w + position.z * 4.5) * (0.5 - position.z) * 0.22 * place.z;
  float c = cos(place.w), s = sin(place.w);
  q = vec2(q.x * c + q.y * s, -q.x * s + q.y * c) + place.xy;
  vec4 h = groundAt(q);
  float on = h.x + h.z + 0.07;
  // Fish keep a little under the top of the water, over the bed.
  float swim = max(h.x + 0.12, h.x + h.y * 0.55);
  gl_Position = projectionMatrix * viewMatrix * vec4(q.x, mix(on, swim, look.z), q.y, 1.0);
}`;
const BLOT_FRAG = /* glsl */ `
varying vec2 vU;
varying vec2 vK;
void main() {
  float round1 = smoothstep(1.0, 0.25, length(vU));
  // A long body, a waist, a tail that opens.
  float z = vU.y;
  float body = 0.75 * sqrt(max(0.0, 1.0 - pow((z - 0.25) / 0.75, 2.0)));
  float tail = z < -0.45 ? 0.1 + 0.95 * (-0.45 - z) : 0.0;
  float fish = smoothstep(0.12, -0.08, abs(vU.x) - max(body, tail)) * step(abs(z), 0.98);
  float a = mix(round1, fish, vK.y) * vK.x;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vec3(0.012, 0.016, 0.02), a);
  ${TAIL}
}`;

export interface Blot {
  x: number;
  z: number;
  long: number;
  yaw: number;
  dark: number;
  wide: number;
  isFish: boolean;
  stride: number;
}

export class Blots {
  readonly mesh: Mesh;
  private readonly g = new InstancedBufferGeometry();
  private readonly m: ShaderMaterial;
  private readonly place: InstancedBufferAttribute;
  private readonly look: InstancedBufferAttribute;

  constructor(
    u: Shared,
    private readonly most: number
  ) {
    const flat = new PlaneGeometry(1, 1, 1, 5).rotateX(-Math.PI / 2);
    this.g.setAttribute("position", flat.getAttribute("position"));
    this.g.setIndex(flat.index);
    const list = () => {
      const a = new InstancedBufferAttribute(new Float32Array(most * 4), 4);
      a.setUsage(DynamicDrawUsage);
      return a;
    };
    this.place = list();
    this.look = list();
    this.g.setAttribute("place", this.place);
    this.g.setAttribute("look", this.look);
    this.g.instanceCount = 0;
    this.m = new ShaderMaterial({
      uniforms: { ...u },
      vertexShader: BLOT_VERT,
      fragmentShader: BLOT_FRAG,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    this.mesh = new Mesh(this.g, this.m);
    this.mesh.frustumCulled = false;
    // Before the water, which then lies over them.
    this.mesh.renderOrder = -1;
  }

  show(list: readonly Blot[]): void {
    const n = Math.min(list.length, this.most);
    for (let i = 0; i < n; i += 1) {
      const b = list[i];
      this.place.setXYZW(i, b.x, b.z, b.long, b.yaw);
      this.look.setXYZW(i, b.dark, b.wide, b.isFish ? 1 : 0, b.stride);
    }
    this.place.needsUpdate = true;
    this.look.needsUpdate = true;
    this.g.instanceCount = n;
    this.mesh.visible = n > 0;
  }

  dispose(): void {
    this.g.dispose();
    this.m.dispose();
  }
}

const PUFFS = 11;
const LIVES = 5.5;
const SMOKE_VERT = /* glsl */ `
uniform float uTime;
uniform float uLively;
uniform vec2 uPx;
/** Which of the chimney's puffs, and its luck. */
attribute vec2 turn;
attribute float on;
varying float vA;
varying float vAge;
varying vec2 vTurn;
void main() {
  float age = fract(uTime / ${LIVES.toFixed(1)} + turn.x);
  vec3 p = position;
  p.y += 5.2 * age - 1.1 * age * age;
  float sway = sin(uTime * 0.7 + turn.y * 6.0 + age * 5.0) * 0.35 * uLively;
  p.x += age * age * 2.6 + sway * age;
  p.z += age * age * 1.1 + sway * age * 0.6;
  vec4 m = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * m;
  float size = (0.45 + 1.75 * sqrt(age)) * projectionMatrix[1][1] * uPx.y * 0.5 / max(4.0, -m.z);
  gl_PointSize = on > 0.01 ? min(size, 220.0) : 0.0;
  if (on < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vA = on * smoothstep(0.0, 0.08, age) * pow(1.0 - age, 1.4) * 0.5;
  vAge = age;
  float a = turn.y * 6.283 + age;
  vTurn = vec2(cos(a), sin(a));
}`;
const SMOKE_FRAG = /* glsl */ `
uniform sampler2D tNoise;
uniform vec3 uSunC;
uniform vec3 uSkyA;
varying float vA;
varying float vAge;
varying vec2 vTurn;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q) * 2.0;
  vec2 r = vec2(q.x * vTurn.x - q.y * vTurn.y, q.x * vTurn.y + q.y * vTurn.x);
  float n = texture2D(tNoise, r * 0.16 + vTurn * 0.5).r;
  float a = vA * smoothstep(1.0, 0.15, d + (n - 0.5) * 0.9);
  if (a < 0.004) discard;
  vec3 c = vec3(0.5, 0.49, 0.48) * (uSunC * (0.42 - 0.35 * q.y) + uSkyA * 0.75);
  gl_FragColor = vec4(c, a);
  ${TAIL}
}`;

/** Smoke from up to `most` chimneys, all of it moved by the shader. */
export class Smoke {
  readonly points: Points;
  private readonly g = new BufferGeometry();
  private readonly m: ShaderMaterial;
  private readonly at: BufferAttribute;
  private readonly on: BufferAttribute;

  constructor(
    u: Shared,
    private readonly most: number
  ) {
    const n = most * PUFFS;
    const turn = new Float32Array(n * 2);
    for (let i = 0; i < n; i += 1) {
      const chimney = Math.floor(i / PUFFS);
      turn[i * 2] = (i % PUFFS) / PUFFS + chimney * 0.237;
      turn[i * 2 + 1] = Math.random();
    }
    this.at = new BufferAttribute(new Float32Array(n * 3), 3);
    this.on = new BufferAttribute(new Float32Array(n), 1);
    this.at.setUsage(DynamicDrawUsage);
    this.on.setUsage(DynamicDrawUsage);
    this.g.setAttribute("position", this.at);
    this.g.setAttribute("on", this.on);
    this.g.setAttribute("turn", new BufferAttribute(turn, 2));
    this.m = new ShaderMaterial({
      uniforms: { ...u },
      vertexShader: SMOKE_VERT,
      fragmentShader: SMOKE_FRAG,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(this.g, this.m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
  }

  show(list: readonly { x: number; y: number; z: number; on: number }[]): void {
    const n = Math.min(this.most, list.length);
    for (let i = 0; i < n * PUFFS; i += 1) {
      const c = list[Math.floor(i / PUFFS)];
      this.at.setXYZ(i, c.x, c.y, c.z);
      this.on.setX(i, c.on);
    }
    this.at.needsUpdate = true;
    this.on.needsUpdate = true;
    this.g.setDrawRange(0, n * PUFFS);
    this.points.visible = n > 0;
  }

  dispose(): void {
    this.g.dispose();
    this.m.dispose();
  }
}
