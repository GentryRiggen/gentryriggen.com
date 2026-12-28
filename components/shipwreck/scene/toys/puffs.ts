import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";

/**
 * What a tapped toy lets out: a dragon's harmless smoke, an octopus's
 * squirt, the splash under a hop. One draw of soft round points, moved on
 * the CPU by the wall clock (only while there are any).
 */
const MAX = 220;

const VERTEX = /* glsl */ `
  attribute vec4 aLook;
  attribute float aSize;
  uniform float uScale;
  varying vec4 vLook;
  void main() {
    vLook = aLook;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(160.0, uScale * aSize / max(1.0, -mv.z));
  }
`;
const FRAGMENT = /* glsl */ `
  varying vec4 vLook;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float a = (1.0 - smoothstep(0.2, 1.0, dot(d, d) * 4.0)) * vLook.a;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vLook.rgb, a);
  }
`;

interface Puff {
  born: number;
  life: number;
  from: Vector3;
  speed: Vector3;
  /** 1: falls as water does; below 0: rises as smoke does. */
  weight: number;
  size: number;
  grow: number;
  colour: Color;
  alpha: number;
}

export class Puffs {
  readonly points: Points;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private live: Puff[] = [];

  constructor() {
    for (const [name, k] of [
      ["position", 3],
      ["aLook", 4],
      ["aSize", 1],
    ] as const) {
      const a = new BufferAttribute(new Float32Array(MAX * k), k);
      a.setUsage(DynamicDrawUsage);
      this.geometry.setAttribute(name, a);
    }
    this.geometry.setDrawRange(0, 0);
    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { uScale: { value: 600 } },
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
    this.points.name = "toy-puffs";
    this.points.visible = false;
  }

  add(
    p: Omit<Puff, "from" | "speed" | "colour"> & {
      from: Vector3;
      speed: readonly [number, number, number];
      colour: number;
    }
  ): void {
    if (this.live.length >= MAX) this.live.shift();
    this.live.push({
      ...p,
      from: p.from.clone(),
      speed: new Vector3(...p.speed),
      colour: new Color(p.colour),
    });
  }

  update(now: number, scale: number): void {
    this.live = this.live.filter((p) => now < p.born + p.life);
    this.points.visible = this.live.length > 0;
    if (!this.live.length) return;
    this.material.uniforms.uScale.value = scale;
    const pos = this.geometry.getAttribute("position") as BufferAttribute;
    const look = this.geometry.getAttribute("aLook") as BufferAttribute;
    const size = this.geometry.getAttribute("aSize") as BufferAttribute;
    this.live.forEach((p, i) => {
      const u = Math.max(0, now - p.born);
      const k = u / p.life;
      // Smoke slows in the air; water does not.
      const run = p.weight > 0 ? u : (1 - Math.exp(-1.6 * u)) / 1.6;
      pos.setXYZ(
        i,
        p.from.x + p.speed.x * run,
        p.from.y + p.speed.y * run - p.weight * 4.9 * u * u,
        p.from.z + p.speed.z * run
      );
      const a = now < p.born ? 0 : Math.min(1, k * 9) * (1 - k) * p.alpha;
      look.setXYZW(i, p.colour.r, p.colour.g, p.colour.b, a);
      size.setX(i, p.size * (1 + p.grow * k));
    });
    pos.needsUpdate = true;
    look.needsUpdate = true;
    size.needsUpdate = true;
    this.geometry.setDrawRange(0, this.live.length);
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
