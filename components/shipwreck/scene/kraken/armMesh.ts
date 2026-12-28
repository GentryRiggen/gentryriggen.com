import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  FloatType,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  NearestFilter,
  RGBAFormat,
} from "three";
import { alongArm, armRadius, DEEP, KNOTS } from "@/lib/shipwreck/kraken/arms";
import { ARM_COUNT } from "@/lib/shipwreck/kraken/fight";

/**
 * The kraken's eight arms in one draw: one arm's skin and suckers, bent in
 * the vertex shader along the curve each arm has this frame
 * (`lib/shipwreck/kraken/arms.ts`), read from a small float texture: a row
 * of points (x, y, z, radius) and a row of inward ways for each arm.
 *
 * The geometry is in the arm's own measure: `position` is (out along its
 * back, across it, along it) in radii, at the share of its length in
 * `aAt.x`; `aAt.y` says what it is (0 skin, 1 a sucker's cup, and between
 * them its rim).
 */
const ROUND = 10;
/** Suckers: two rows, from here to here (points along it), this far apart
 *  (radii), this wide, and this many sides. */
const FIRST = DEEP + 6;
const LAST = KNOTS - 5;
const APART = 1.5;
const SIDES = 9;

/** About how long an arm is (m): only to space the suckers by. */
const LENGTH_M = 58;

function armGeometry(): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const at: number[] = [];
  const index: number[] = [];
  const put = (
    p: readonly number[],
    n: readonly number[],
    row: number,
    what: number
  ): number => {
    pos.push(p[0], p[1], p[2]);
    nor.push(n[0], n[1], n[2]);
    at.push(row, what);
    return at.length / 2 - 1;
  };
  for (let i = 0; i < KNOTS; i += 1)
    for (let k = 0; k <= ROUND; k += 1) {
      const a = (k / ROUND) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // Flatter underneath, where the suckers are.
      const flat = c < 0 ? 1 - 0.16 * c * c : 1;
      const v = put([c * flat, s, 0], [c, s, 0], i, 0);
      if (i > 0 && k > 0) {
        const w = v - ROUND - 1;
        index.push(w - 1, w, v, w - 1, v, v - 1);
      }
    }
  // The suckers: a raised rim round a dark cup.
  let row = FIRST;
  let side = 1;
  while (row < LAST) {
    const u = alongArm(row);
    const r = armRadius(u);
    // Bigger in the middle of the arm, tiny at the tip.
    const size = 0.47 + 0.05 * Math.sin(row * 1.7);
    const lean = side * 0.5;
    const cy = Math.sin(lean) * 0.93;
    const cx = -Math.cos(lean) * 0.86;
    const nx = -Math.cos(lean);
    const ny = Math.sin(lean);
    // Its own frame: out of the skin, across, and along the arm.
    const ring = (rad: number, lift: number, tilt: number, what: number) => {
      const first = at.length / 2;
      for (let k = 0; k < SIDES; k += 1) {
        const a = (k / SIDES) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        put(
          [
            cx + nx * lift - ny * c * rad,
            cy + ny * lift + nx * c * rad,
            s * rad,
          ],
          [
            nx * tilt - ny * c * (1 - Math.abs(tilt)),
            ny * tilt + nx * c * (1 - Math.abs(tilt)),
            s * (1 - Math.abs(tilt)),
          ],
          row,
          what
        );
      }
      return first;
    };
    const join = (a: number, b: number) => {
      for (let k = 0; k < SIDES; k += 1) {
        const n = (k + 1) % SIDES;
        index.push(a + k, b + k, b + n, a + k, b + n, a + n);
      }
    };
    const foot = ring(size, -0.06, 0.2, 0.3);
    const rim = ring(size * 0.92, 0.2, 0.7, 0.5);
    const lip = ring(size * 0.62, 0.17, 0.9, 0.72);
    const cup = ring(size * 0.34, 0, 0.95, 1);
    join(foot, rim);
    join(rim, lip);
    join(lip, cup);
    for (let k = 1; k < SIDES - 1; k += 1)
      index.push(cup, cup + k, cup + k + 1);
    // On to the next one, the other row.
    side = -side;
    let gap = (APART * r) / 2 / LENGTH_M;
    while (gap > 0 && row < LAST) {
      const f = Math.floor(row);
      const len = alongArm(f + 1) - alongArm(f);
      const left = (f + 1 - row) * len;
      if (left > gap) {
        row += gap / len;
        gap = 0;
      } else {
        gap -= left;
        row = f + 1;
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("aAt", new BufferAttribute(new Float32Array(at), 2));
  g.setIndex(index);
  return g;
}

const PARS = /* glsl */ `
  uniform highp sampler2D uCurve;
  attribute vec2 aAt;
  attribute vec2 aArm;
  varying vec4 vSkin;
  varying float vWet;
  vec4 armPoint(float row, float line) {
    float i = clamp(row, 0.0, ${(KNOTS - 1).toFixed(1)});
    float f = floor(i);
    ivec2 a = ivec2(int(f), int(line));
    ivec2 b = ivec2(int(min(f + 1.0, ${(KNOTS - 1).toFixed(1)})), int(line));
    return mix(texelFetch(uCurve, a, 0), texelFetch(uCurve, b, 0), i - f);
  }
`;

const BEND = /* glsl */ `
  float kLine = aArm.x * 2.0;
  vec4 kAt = armPoint(aAt.x, kLine);
  vec3 kOn = armPoint(aAt.x + 0.6, kLine).xyz;
  vec3 kOff = armPoint(aAt.x - 0.6, kLine).xyz;
  vec3 kT = normalize(kOn - kOff + vec3(1e-5, 0.0, 0.0));
  vec3 kIn = armPoint(aAt.x, kLine + 1.0).xyz;
  vec3 kN = -(kIn - kT * dot(kIn, kT));
  kN = length(kN) < 1e-3 ? vec3(0.0, 1.0, 0.0) : normalize(kN);
  vec3 kB = cross(kT, kN);
  // Its muscles: slow rings along it, and a lumpy back.
  float kRing = sin(aAt.x * 2.7 + aArm.y * 20.0) * 0.022
    + sin(aAt.x * 6.1 + position.y * 2.0) * 0.012;
  float kR = kAt.w * (1.0 + kRing);
  vec3 kP = kAt.xyz
    + (kN * position.x + kB * position.y + kT * position.z) * kR;
`;

const FRAGMENT_PARS = /* glsl */ `
  varying vec4 vSkin;
  varying float vWet;
  float kHash(vec2 p) {
    p = mod(p, 256.0);
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float kNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(kHash(i), kHash(i + vec2(1.0, 0.0)), u.x),
      mix(kHash(i + vec2(0.0, 1.0)), kHash(i + vec2(1.0, 1.0)), u.x),
      u.y);
  }
`;

/** Dark, blotched and wet on its back, paler underneath. */
const SKIN = /* glsl */ `
  float kBack = vSkin.y;
  vec2 kQ = vec2(vSkin.x * 0.62 + vSkin.w * 40.0, vSkin.z * 2.2);
  float kBlot = kNoise(kQ * 1.3) * 0.6 + kNoise(kQ * 3.7) * 0.4;
  float kFine = kNoise(vec2(vSkin.x * 5.0, vSkin.z * 13.0));
  vec3 kDark = mix(vec3(0.020, 0.010, 0.012), vec3(0.135, 0.038, 0.030),
    smoothstep(0.32, 0.72, kBlot));
  kDark *= 0.72 + 0.5 * kFine;
  vec3 kPale = mix(vec3(0.27, 0.155, 0.125), vec3(0.42, 0.27, 0.215), kFine);
  vec3 kSkin = mix(kDark, kPale, (1.0 - smoothstep(-0.62, 0.12, kBack)));
  float kCup = vWet;
  vec3 kRim = mix(vec3(0.40, 0.24, 0.20), vec3(0.56, 0.38, 0.31), kFine);
  kSkin = mix(kSkin, kRim, smoothstep(0.15, 0.4, kCup));
  kSkin = mix(kSkin, vec3(0.10, 0.032, 0.034), smoothstep(0.66, 0.95, kCup));
  diffuseColor.rgb = kSkin;
`;

/** The GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const KRAKEN_ARM_GLSL = {
  vertex: `${PARS}\nvoid main() {\n${BEND}\n}`,
  fragment: `${FRAGMENT_PARS}\nvoid main() {\nvec4 diffuseColor = vec4(1.0);\n${SKIN}\ngl_FragColor = diffuseColor;\n}`,
} as const;

export class KrakenArms {
  readonly mesh: InstancedMesh;
  private readonly data = new Float32Array(KNOTS * ARM_COUNT * 2 * 4);
  private readonly texture = new DataTexture(
    this.data,
    KNOTS,
    ARM_COUNT * 2,
    RGBAFormat,
    FloatType
  );

  constructor() {
    this.texture.minFilter = NearestFilter;
    this.texture.magFilter = NearestFilter;
    this.texture.generateMipmaps = false;
    const geometry = armGeometry();
    const arm = new Float32Array(ARM_COUNT * 2);
    for (let i = 0; i < ARM_COUNT; i += 1) {
      arm[i * 2] = i;
      arm[i * 2 + 1] = (i * 0.618) % 1;
    }
    geometry.setAttribute("aArm", new InstancedBufferAttribute(arm, 2));
    const material = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.34,
      metalness: 0,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uCurve = { value: this.texture };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>${PARS}`)
        .replace(
          "#include <beginnormal_vertex>",
          `${BEND}
          vec3 objectNormal = normalize(
            kN * normal.x + kB * normal.y + kT * normal.z
              + kT * 0.16 * cos(aAt.x * 2.7 + aArm.y * 20.0));`
        )
        .replace(
          "#include <begin_vertex>",
          `vec3 transformed = kP;
          vSkin = vec4(aAt.x + position.z, normal.x,
            atan(position.y, position.x), aArm.y);
          vWet = aAt.y;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>${FRAGMENT_PARS}`)
        .replace("#include <color_fragment>", SKIN)
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor = roughness * (0.62 + 0.75 * kBlot);"
        );
    };
    material.customProgramCacheKey = () => "shipwreck-kraken-arm";
    this.mesh = new InstancedMesh(geometry, material, ARM_COUNT);
    const still = new Matrix4();
    for (let i = 0; i < ARM_COUNT; i += 1) this.mesh.setMatrixAt(i, still);
    this.mesh.name = "kraken-arms";
    this.mesh.frustumCulled = false;
  }

  /** One point of an arm, three.js world axes. */
  set(
    arm: number,
    i: number,
    x: number,
    y: number,
    z: number,
    radius: number,
    inX: number,
    inY: number,
    inZ: number
  ): void {
    const a = (arm * 2 * KNOTS + i) * 4;
    this.data[a] = x;
    this.data[a + 1] = y;
    this.data[a + 2] = z;
    this.data[a + 3] = radius;
    const b = a + KNOTS * 4;
    this.data[b] = inX;
    this.data[b + 1] = inY;
    this.data[b + 2] = inZ;
  }

  /** Every arm is set: send them. */
  send(): void {
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshStandardMaterial).dispose();
    this.mesh.dispose();
    this.texture.dispose();
  }
}
