import { BufferAttribute, BufferGeometry, Points, ShaderMaterial } from "three";
import { hash, type BoxFlight } from "./avalanche";

/**
 * White water where each box hits the sea: a crown of drops thrown up and
 * falling back, all in the vertex shader from the shown time (scrubs both
 * ways). One draw for every splash.
 */

const DROPS = 22;

const VERTEX = /* glsl */ `
  attribute vec3 aSpeed;
  attribute vec2 aInfo;
  uniform float uT;
  uniform float uScale;
  varying float vA;
  void main() {
    float u = uT - aInfo.x;
    float life = 3.4;
    float on = step(0.0, u) * step(u, life);
    vec3 p = position + aSpeed * u + vec3(0.0, -4.9 * u * u, 0.0);
    vA = on * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.45, 1.0, u / life));
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = on * min(120.0, uScale * aInfo.y * (0.7 + 0.6 * u) / max(1.0, -mv.z));
    if (on < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  uniform float uLight;
  varying float vA;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = dot(d, d) * 4.0;
    float a = (1.0 - smoothstep(0.1, 1.0, r)) * vA * 0.34;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.78, 0.84, 0.88) * uLight, a);
  }
`;

export class Spray {
  readonly points: Points;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;

  constructor(max: number) {
    const n = max * DROPS;
    for (const [name, k] of [
      ["position", 3],
      ["aSpeed", 3],
      ["aInfo", 2],
    ] as const)
      this.geometry.setAttribute(
        name,
        new BufferAttribute(new Float32Array(n * k), k)
      );
    this.geometry.setDrawRange(0, 0);
    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uT: { value: 0 },
        uScale: { value: 600 },
        uLight: { value: 0.8 },
      },
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.name = "toy-spray";
    this.points.renderOrder = 3;
    this.points.visible = false;
  }

  set(flights: readonly BoxFlight[]): void {
    const pos = this.geometry.getAttribute("position") as BufferAttribute;
    const speed = this.geometry.getAttribute("aSpeed") as BufferAttribute;
    const info = this.geometry.getAttribute("aInfo") as BufferAttribute;
    let v = 0;
    for (const f of flights)
      for (let i = 0; i < DROPS; i += 1) {
        const h = (k: number) => hash(f.index * 40 + i * 7 + k);
        const a = h(1) * Math.PI * 2;
        const out = 1.5 + 6 * h(2);
        pos.setXYZ(
          v,
          f.land.x + (h(3) - 0.5) * f.size[0] * 0.8,
          f.land.y - 0.5,
          f.land.z + (h(4) - 0.5) * 3
        );
        speed.setXYZ(
          v,
          Math.cos(a) * out,
          6 + 11 * h(5) * (f.isToyBox ? 1.5 : 1),
          Math.sin(a) * out
        );
        info.setXY(v, f.splashT + 0.25 * h(6), 2 + 3.4 * h(7));
        v += 1;
      }
    pos.needsUpdate = true;
    speed.needsUpdate = true;
    info.needsUpdate = true;
    this.geometry.setDrawRange(0, v);
  }

  /** `scale`: how many pixels a metre is at a metre off. */
  update(t: number, scale: number, light: number): void {
    this.material.uniforms.uT.value = t;
    this.material.uniforms.uScale.value = scale;
    this.material.uniforms.uLight.value = light;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
