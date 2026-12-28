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
 * Smoke, spray, splinters, cannonballs and muzzle flashes for the Queen
 * Anne's Revenge: one `Points` draw over a ring of particles. Each particle
 * is written once, when it starts; the shader moves it, so a frame costs
 * one uniform. On the wall clock (a broadside is no part of a run).
 */

export const KIND = {
  /** White powder smoke: out fast, then swelling and drifting downwind. */
  smoke: 0,
  /** A muzzle's flash: a tenth of a second, no bigger than a gun crew. */
  flash: 1,
  /** Sea water thrown up, falling back. */
  spray: 2,
  /** Splinters and staves. */
  wood: 3,
  /** A cannonball. */
  ball: 4,
  /** Sand and sea churned up where she strikes. */
  sand: 5,
  /** Sea water as drops, stretched as they fall (the kraken's). */
  drops: 6,
  /** And the fine white mist it leaves in the air. */
  mist: 7,
  /** A distress rocket's white star, burning as it falls. */
  star: 8,
} as const;
export type PuffKind = (typeof KIND)[keyof typeof KIND];

const VERTEX = /* glsl */ `
  attribute vec3 aVel;
  attribute vec4 aLife;
  uniform float uT;
  uniform vec3 uWind;
  uniform float uScale;
  varying float vAlpha;
  varying float vKind;
  varying float vAge;
  varying float vSeed;
  void main() {
    float age = uT - aLife.x;
    float life = max(aLife.y, 0.01);
    float kind = aLife.z;
    float seed = aLife.w;
    float live = step(0.0, age) * step(age, life);
    float a = clamp(age, 0.0, life);
    float u = a / max(life, 0.001);
    vec3 p = position;
    float size = 0.3;
    float alpha = 1.0;
    if (kind < 0.5) {
      // Smoke: the gun's push dies away, the wind takes over.
      p += aVel * (1.0 - exp(-a * 2.6)) / 2.6;
      float w = a - (1.0 - exp(-a * 0.9)) / 0.9;
      p += uWind * w + vec3(0.0, 0.32 * w, 0.0);
      p.y = max(p.y, 0.3);
      size = 1.1 + 5.6 * (1.0 - exp(-a * 0.75)) * (0.7 + 0.6 * seed) + a * 0.28;
      alpha = 0.72 * smoothstep(0.0, 0.05, a) * pow(max(1.0 - u, 0.0), 1.4);
    } else if (kind < 1.5) {
      p += aVel * a;
      size = 2.1 + 1.7 * seed;
      alpha = 1.0 - u;
    } else if (kind > 7.5) {
      p += aVel * (1.0 - exp(-a * 1.7)) / 1.7 - vec3(0.0, 2.6 * a * a, 0.0);
      size = (0.3 + 0.42 * seed) * (1.0 - 0.45 * u);
      alpha = (0.72 + 0.28 * sin(a * 13.0 + seed * 60.0))
        * (1.0 - smoothstep(0.5, 1.0, u));
    } else {
      p += aVel * a - vec3(0.0, 4.905 * a * a, 0.0);
      if (kind < 2.5) {
        size = 0.5 + 1.5 * u + 0.5 * seed;
        alpha = 0.75 * (1.0 - u);
      } else if (kind < 3.5) {
        size = 0.22 + 0.3 * seed;
        alpha = 1.0 - smoothstep(0.8, 1.0, u);
        p.y = max(p.y, 0.05);
      } else if (kind < 4.5) {
        size = 0.44;
      } else if (kind < 5.5) {
        size = 0.9 + 3.2 * u + 0.8 * seed;
        alpha = 0.6 * (1.0 - u);
      } else if (kind < 6.5) {
        size = 0.3 + 0.5 * seed * seed;
        alpha = 0.8 * (1.0 - smoothstep(0.6, 1.0, u));
        p.y = max(p.y, 0.02);
      } else {
        p.y += 3.6 * a * a;
        size = 1.6 + 3.4 * u + 1.6 * seed;
        alpha = 0.34 * smoothstep(0.0, 0.12, u) * (1.0 - u);
      }
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = live * clamp(size * uScale / max(-mv.z, 1.0), 0.0, 360.0);
    vAlpha = live * alpha;
    vKind = kind;
    vAge = u;
    vSeed = seed;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uLight;
  uniform vec3 uShade;
  varying float vAlpha;
  varying float vKind;
  varying float vAge;
  varying float vSeed;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = dot(p, p) * 4.0;
    if (r > 1.0) discard;
    vec3 c;
    float a = vAlpha;
    if (vKind < 0.5) {
      // Lit from above, a little ragged at the edge.
      float w = 0.5 + 0.5 * sin(p.x * 13.0 + vSeed * 40.0)
        * sin(p.y * 11.0 + vSeed * 23.0);
      float lit = clamp(0.5 - p.y * 0.9 + 0.2 * w, 0.0, 1.0);
      c = mix(uShade, uLight, lit) * (0.86 + 0.14 * vSeed);
      a *= (1.0 - r) * (0.75 + 0.25 * w);
    } else if (vKind < 1.5) {
      c = mix(vec3(2.6, 0.9, 0.22), vec3(3.0, 2.3, 1.2), 1.0 - r);
      a *= (1.0 - r);
    } else if (vKind < 2.5) {
      c = uLight * 0.95;
      a *= (1.0 - r);
    } else if (vKind < 3.5) {
      c = mix(vec3(0.16, 0.075, 0.03), vec3(0.42, 0.24, 0.11), vSeed) * uLight;
      if (abs(p.x * cos(vSeed * 6.0) + p.y * sin(vSeed * 6.0)) > 0.17) discard;
    } else if (vKind < 4.5) {
      c = vec3(0.012);
    } else if (vKind > 7.5) {
      c = mix(vec3(1.5, 1.45, 1.3), vec3(3.6, 3.6, 3.5), 1.0 - r);
      a *= (1.0 - r) * (1.0 - r);
    } else if (vKind > 6.5) {
      // Mist: soft right out to its edge.
      c = uLight;
      a *= (1.0 - r) * (1.0 - r) * 0.8;
    } else if (vKind > 5.5) {
      // A few drops to a sprite.
      vec2 q = vec2(p.x, p.y * 0.62);
      float d = (1.0 - smoothstep(0.05, 0.13, length(q - 0.2 * vec2(sin(vSeed * 60.0), cos(vSeed * 47.0)))));
      d = max(d, (1.0 - smoothstep(0.04, 0.1, length(q + 0.24 * vec2(cos(vSeed * 33.0), sin(vSeed * 71.0))))));
      d = max(d, (1.0 - smoothstep(0.03, 0.08, length(q - 0.28 * vec2(cos(vSeed * 91.0), -sin(vSeed * 21.0))))));
      c = uLight * 1.1;
      a *= d;
    } else {
      c = mix(vec3(0.5, 0.4, 0.26), vec3(0.8, 0.78, 0.7), vSeed) * uLight;
      a *= (1.0 - r);
    }
    gl_FragColor = vec4(c, a);
  }
`;

/** Her GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const PUFFS_GLSL = { vertex: VERTEX, fragment: FRAGMENT } as const;

export class Puffs {
  readonly points: Points;
  readonly material: ShaderMaterial;
  private readonly geometry = new BufferGeometry();
  private readonly pos: BufferAttribute;
  private readonly vel: BufferAttribute;
  private readonly life: BufferAttribute;
  private next = 0;
  /** Nothing is alive after this. */
  private until = -Infinity;

  constructor(readonly count: number) {
    const attr = (n: number) =>
      new BufferAttribute(new Float32Array(count * n), n).setUsage(
        DynamicDrawUsage
      );
    this.pos = attr(3);
    this.vel = attr(3);
    this.life = attr(4);
    for (let i = 0; i < count; i += 1) this.life.setXYZW(i, -1e6, 0.01, 0, 0);
    this.geometry.setAttribute("position", this.pos);
    this.geometry.setAttribute("aVel", this.vel);
    this.geometry.setAttribute("aLife", this.life);
    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uT: { value: 0 },
        uWind: { value: new Vector3() },
        uScale: { value: 600 },
        uLight: { value: new Color(1, 1, 1) },
        uShade: { value: new Color(0.5, 0.5, 0.55) },
      },
    });
    this.points = new Points(this.geometry, this.material);
    this.points.name = "revenge-puffs";
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  add(
    kind: PuffKind,
    born: number,
    life: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    seed = Math.random()
  ): void {
    const i = this.next;
    this.next = (i + 1) % this.count;
    this.pos.setXYZ(i, x, y, z);
    this.vel.setXYZ(i, vx, vy, vz);
    this.life.setXYZW(i, born, life, kind, seed);
    this.until = Math.max(this.until, born + life);
    this.pos.needsUpdate = true;
    this.vel.needsUpdate = true;
    this.life.needsUpdate = true;
  }

  /** Each frame: the clock, and the screen's pixels a metre at 1 m. */
  frame(now: number, scale: number): void {
    this.material.uniforms.uT.value = now;
    this.material.uniforms.uScale.value = scale;
    this.points.visible = now < this.until;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
