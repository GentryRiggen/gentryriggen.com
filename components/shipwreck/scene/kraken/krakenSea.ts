import { Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from "three";
import { ARM_COUNT } from "@/lib/shipwreck/kraken/fight";

/**
 * What the kraken does to the sea, on one sheet of water just over it: its
 * huge shadow sliding in under her, the bubbles boiling up, foam where each
 * arm breaks the surface, and the whirl it leaves as it drags her down.
 * It grows with the kraken: everything in it is measured at size 1.
 */
export const KRAKEN_SEA_SIZE_M = 420;

const VERTEX = /* glsl */ `
  uniform float uK;
  varying vec2 vAt;
  varying float vDist;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vAt = vec2(w.x, -w.z) / max(uK, 0.01);
    vec4 mv = viewMatrix * w;
    vDist = -mv.z / max(uK, 0.01);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uT;
  uniform vec4 uArms[${ARM_COUNT}];
  uniform vec4 uShadow;
  uniform float uBoil;
  uniform float uWhirl;
  uniform vec2 uHer;
  varying vec2 vAt;
  varying float vDist;

  float hash(vec2 p) {
    p = mod(p, 256.0);
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y);
  }

  void main() {
    float foam = 0.0;
    float lace = noise(vAt * 1.1 + vec2(uT * 0.25, 3.0)) * 0.6
      + noise(vAt * 2.7 - vec2(3.0, uT * 0.4)) * 0.4;

    // The shadow: a long mantle ahead, arms trailing behind it, soft and
    // wavering, seen through a lot of water.
    vec2 d = vAt - uShadow.xy;
    float c = cos(uShadow.z);
    float s = sin(uShadow.z);
    vec2 q = vec2(d.x * c + d.y * s, -d.x * s + d.y * c);
    q += vec2(noise(vAt * 0.12 + uT * 0.2), noise(vAt * 0.12 + 40.0 - uT * 0.17))
      * 5.0 - 2.5;
    float mantle = length(vec2((q.x - 13.0) / 21.0, q.y / 9.5));
    float dark = 1.0 - smoothstep(0.55, 1.12, mantle);
    for (int i = 0; i < 6; i++) {
      float k = float(i) - 2.5;
      float back = clamp(-(q.x + 2.0) / 46.0, 0.0, 1.0);
      float mid = k * (2.1 + back * 5.4)
        + sin(back * 7.0 - uT * 1.5 + k * 1.7) * (0.6 + 3.4 * back);
      float wide = 2.5 * (1.0 - back) + 0.35;
      float on = step(q.x, 2.0) * step(-48.0, q.x);
      dark = max(dark, on * (1.0 - smoothstep(wide * 0.45, wide * 1.5,
        abs(q.y - mid))) * (1.0 - back * 0.45));
    }
    dark *= uShadow.w;

    // Bubbles boiling up over it.
    float her = length(vAt - uHer);
    float up = noise(vAt * 0.34 + vec2(0.0, uT * 0.12));
    float boil = uBoil * smoothstep(0.55, 0.8, up)
      * (1.0 - smoothstep(9.0, 30.0, her));
    foam = max(foam, boil * smoothstep(0.46, 0.8, lace) * 0.55);

    // A ring of broken water round each arm, and a churned patch.
    for (int i = 0; i < ${ARM_COUNT}; i++) {
      vec4 a = uArms[i];
      if (a.z <= 0.01) continue;
      float r = length(vAt - a.xy);
      float ragged = r + (lace - 0.5) * 2.2;
      float ring = smoothstep(0.6, 1.1, ragged)
        * (1.0 - smoothstep(1.4, 2.4 + 3.2 * a.w, ragged));
      float wake = (1.0 - smoothstep(1.0, 7.0 + 6.0 * a.w, ragged))
        * smoothstep(0.52, 0.78, lace) * (0.35 + 0.65 * a.w);
      foam = max(foam, a.z * max(ring * 0.75, wake));
    }

    // The whirl: arms of foam turning in to where she went.
    if (uWhirl > 0.001) {
      vec2 w = vAt - uHer;
      float r = max(length(w), 0.5);
      float turn = atan(w.y, w.x);
      float spin = turn * 3.0 + log(max(r, 0.5)) * 6.0 + uT * 1.9;
      float band = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(spin)
        + (lace - 0.5) * 0.7);
      float reach = 1.0 - smoothstep(12.0, 46.0, r);
      foam = max(foam, uWhirl * reach * band * smoothstep(0.3, 0.66, lace));
      dark = max(dark, uWhirl * 0.7 * (1.0 - smoothstep(2.0, 24.0, r)));
    }

    foam = clamp(foam, 0.0, 1.0);
    vec3 deep = vec3(0.004, 0.013, 0.016);
    vec3 white = vec3(0.46, 0.50, 0.485);
    vec3 col = mix(deep, white, foam);
    float a = max(dark * 0.86, foam * 0.9);
    a *= exp(-pow(max(vDist, 0.0) * 0.003, 2.0));
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
  }
`;

/** The GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const KRAKEN_SEA_GLSL = { vertex: VERTEX, fragment: FRAGMENT } as const;

export class KrakenSea {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  /** Each arm at the surface: x, y (earth, at size 1), how much of it, how
   *  rough. */
  readonly arms = Array.from({ length: ARM_COUNT }, () => new Vector4());

  constructor(private readonly k: number) {
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uT: { value: 0 },
        uK: { value: k },
        uArms: { value: this.arms },
        /** x, y (earth, at size 1), its heading, how dark. */
        uShadow: { value: new Vector4() },
        uBoil: { value: 0 },
        uWhirl: { value: 0 },
        uHer: { value: new Vector2() },
      },
    });
    const plane = new PlaneGeometry(KRAKEN_SEA_SIZE_M, KRAKEN_SEA_SIZE_M);
    plane.rotateX(-Math.PI / 2);
    this.mesh = new Mesh(plane, material);
    this.mesh.name = "kraken-sea";
    this.mesh.position.y = 0.06;
    this.mesh.scale.set(k, 1, k);
    this.mesh.renderOrder = 1;
    this.mesh.frustumCulled = false;
  }

  /** Arm `i` breaks the surface at x, y (earth, m). */
  place(i: number, x: number, y: number, much: number, rough: number): void {
    this.arms[i].set(x / this.k, y / this.k, much, rough);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
