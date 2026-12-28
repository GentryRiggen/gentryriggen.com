import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshLambertMaterial,
} from "three";
import { HIP, KNEE_Y, SHOULDER } from "./figureMesh";

/**
 * The people in the lifeboats: the $1 Yacht's faceless toy figure
 * (`figureMesh.ts`: its height, joints and poses) with a coat, a lifejacket
 * and, for a rower, an oar, light enough for a liner's twenty boats. Feet at
 * the origin, facing +x, right hand to +z. Two shapes, one for far off and
 * one with rounder parts for close by, both drawn instanced.
 */

export type RGB = readonly [number, number, number];
export type P3 = readonly [number, number, number];

export const TINT = {
  own: 0,
  coat: 1,
  skin: 2,
  hair: 3,
  vest: 4,
  legs: 5,
  strap: 6,
} as const;
/** As the figure's: arms 1, 2; legs 3, 4; shins 5, 6; the oar 7. */
export const LIMB = {
  none: 0,
  armL: 1,
  armR: 2,
  legL: 3,
  legR: 4,
  oar: 7,
} as const;
const WHITE: RGB = [1, 1, 1];
const WOOD: RGB = [0.42, 0.24, 0.1];

export interface Lists {
  pos: number[];
  nor: number[];
  col: number[];
  tint: number[];
  limb: number[];
}

/** One ring of a lathe: its middle, half-sizes in x and z. */
export interface Ring {
  at: P3;
  rx: number;
  rz: number;
}

/**
 * Rings joined into a smooth skin (all nearly upright shapes: each ring lies
 * across y), the first and last closed when `cap`.
 */
export function skin(
  l: Lists,
  rings: readonly Ring[],
  n: number,
  c: RGB,
  tint: number,
  limb: number,
  cap: { start?: boolean; end?: boolean } = {}
): void {
  const push = (p: P3, q: P3) => {
    const k = Math.hypot(q[0], q[1], q[2]) || 1;
    l.pos.push(p[0], p[1], p[2]);
    l.nor.push(q[0] / k, q[1] / k, q[2] / k);
    l.col.push(c[0], c[1], c[2]);
    l.tint.push(tint);
    l.limb.push(limb);
  };
  const dir = rings[rings.length - 1].at[1] >= rings[0].at[1] ? 1 : -1;
  const point = (r: Ring, i: number): P3 => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    return [
      r.at[0] + Math.cos(a) * r.rx,
      r.at[1],
      r.at[2] + Math.sin(a) * r.rz,
    ];
  };
  /** The outward normal at ring j: across, tipped by how fast it widens. */
  const normal = (j: number, i: number): P3 => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const p = rings[Math.max(0, j - 1)];
    const q = rings[Math.min(rings.length - 1, j + 1)];
    const dy = Math.abs(q.at[1] - p.at[1]) || 1e-3;
    const tip = -((q.rx + q.rz - p.rx - p.rz) / 2 / dy) * dir;
    return [Math.cos(a), Math.max(-3, Math.min(3, tip)), Math.sin(a)];
  };
  for (let j = 0; j + 1 < rings.length; j += 1)
    for (let i = 0; i < n; i += 1) {
      const a = point(rings[j], i);
      const b = point(rings[j + 1], i);
      const d = point(rings[j + 1], i + 1);
      const e = point(rings[j], i + 1);
      push(a, normal(j, i));
      push(b, normal(j + 1, i));
      push(d, normal(j + 1, i + 1));
      push(a, normal(j, i));
      push(d, normal(j + 1, i + 1));
      push(e, normal(j, i + 1));
    }
  const close = (r: Ring, up: number) => {
    for (let i = 0; i < n; i += 1) {
      push(
        [r.at[0], r.at[1] + up * Math.min(r.rx, r.rz) * 0.35, r.at[2]],
        [0, up, 0]
      );
      push(point(r, i + 1), [0, up, 0]);
      push(point(r, i), [0, up, 0]);
    }
  };
  if (cap.start) close(rings[0], -dir);
  if (cap.end) close(rings[rings.length - 1], dir);
}

/** A ball from `from` (−1 bottom) to 1 (top), as rings. */
export function ball(mid: P3, r: P3, from: number, rows: number): Ring[] {
  const out: Ring[] = [];
  const a0 = Math.asin(Math.max(-0.98, from));
  for (let j = 0; j <= rows; j += 1) {
    const a = a0 + (Math.PI / 2 - 0.06 - a0) * (j / rows);
    out.push({
      at: [mid[0], mid[1] + Math.sin(a) * r[1], mid[2]],
      rx: Math.max(0.004, Math.cos(a) * r[0]),
      rz: Math.max(0.004, Math.cos(a) * r[2]),
    });
  }
  return out;
}

export type CrewDetail = "near" | "far";

/** Oars: how far out of the rower's middle the gunwale is, and the oar's
 *  length outboard of it (m). */
const OAR = { gunwale: 1.12, y: 1.24, inboard: 0.95, outboard: 3.0 } as const;

export function buildCrewGeometry(detail: CrewDetail): InstancedBufferGeometry {
  const near = detail === "near";
  const l: Lists = { pos: [], nor: [], col: [], tint: [], limb: [] };
  const body = near ? 10 : 6;
  const limb = near ? 6 : 4;
  // The coat, below the lifejacket to the hips.
  skin(
    l,
    [
      { at: [0, 0.72, 0], rx: 0.165, rz: 0.2 },
      { at: [0, 1.0, 0], rx: 0.14, rz: 0.18 },
    ],
    body,
    WHITE,
    TINT.coat,
    LIMB.none,
    { start: near }
  );
  // The lifejacket: a fat padded vest.
  skin(
    l,
    near
      ? [
          { at: [0, 0.95, 0], rx: 0.15, rz: 0.19 },
          { at: [0.01, 0.98, 0], rx: 0.2, rz: 0.235 },
          { at: [0.015, 1.18, 0], rx: 0.215, rz: 0.245 },
          { at: [0.01, 1.38, 0], rx: 0.19, rz: 0.22 },
          { at: [0, 1.46, 0], rx: 0.12, rz: 0.15 },
        ]
      : [
          { at: [0, 0.95, 0], rx: 0.19, rz: 0.225 },
          { at: [0.01, 1.3, 0], rx: 0.21, rz: 0.24 },
          { at: [0, 1.46, 0], rx: 0.12, rz: 0.15 },
        ],
    body,
    WHITE,
    TINT.vest,
    LIMB.none,
    { end: true }
  );
  if (near) {
    // The straps round it.
    for (const y of [1.08, 1.27])
      skin(
        l,
        [
          { at: [0.014, y - 0.018, 0], rx: 0.218, rz: 0.249 },
          { at: [0.014, y + 0.018, 0], rx: 0.218, rz: 0.249 },
        ],
        body,
        WHITE,
        TINT.strap,
        LIMB.none
      );
    skin(
      l,
      [
        { at: [0, 1.44, 0], rx: 0.055, rz: 0.055 },
        { at: [0.01, 1.56, 0], rx: 0.05, rz: 0.05 },
      ],
      6,
      WHITE,
      TINT.skin,
      LIMB.none
    );
  }
  // The head (no face), and a cap or hair set back on it.
  skin(
    l,
    ball([0.02, 1.64, 0], [0.12, 0.138, 0.11], -0.96, near ? 6 : 3),
    near ? 11 : 6,
    WHITE,
    TINT.skin,
    LIMB.none
  );
  skin(
    l,
    ball([-0.02, 1.672, 0], [0.13, 0.135, 0.124], -0.2, near ? 4 : 2),
    near ? 11 : 6,
    WHITE,
    TINT.hair,
    LIMB.none
  );
  for (const s of [-1, 1]) {
    const arm = s < 0 ? LIMB.armL : LIMB.armR;
    const leg = s < 0 ? LIMB.legL : LIMB.legR;
    const z = s * (SHOULDER[2] + 0.015);
    skin(
      l,
      [
        { at: [0, 1.42, z], rx: 0.07, rz: 0.066 },
        { at: [0, 0.92, z * 1.1], rx: 0.055, rz: 0.052 },
      ],
      limb,
      WHITE,
      TINT.coat,
      arm,
      { start: near }
    );
    skin(
      l,
      [
        { at: [0, 0.92, z * 1.1], rx: 0.045, rz: 0.042 },
        { at: [0, 0.81, z * 1.12], rx: 0.05, rz: 0.042 },
      ],
      limb,
      WHITE,
      TINT.skin,
      arm,
      { end: true }
    );
    const h = s * HIP[2];
    skin(
      l,
      [
        { at: [0, 0.9, h], rx: 0.095, rz: 0.09 },
        { at: [0, 0.44, h], rx: 0.076, rz: 0.072 },
      ],
      limb,
      WHITE,
      TINT.legs,
      leg,
      { end: near }
    );
    skin(
      l,
      [
        { at: [0, 0.48, h], rx: 0.074, rz: 0.07 },
        { at: [0, 0.07, h], rx: 0.055, rz: 0.054 },
      ],
      limb,
      WHITE,
      TINT.legs,
      leg + 2
    );
    skin(
      l,
      [
        { at: [0.03, 0.09, h], rx: 0.09, rz: 0.055 },
        { at: [0.05, 0.0, h], rx: 0.13, rz: 0.06 },
      ],
      limb,
      [0.03, 0.025, 0.02],
      TINT.own,
      leg + 2,
      { end: near, start: near }
    );
  }
  oar(l, near ? 6 : 3);
  return crewGeometry(l);
}

export function crewGeometry(l: Lists): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(l.nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  g.setAttribute("aTint", new BufferAttribute(new Float32Array(l.tint), 1));
  g.setAttribute("aLimb", new BufferAttribute(new Float32Array(l.limb), 1));
  return g;
}

/**
 * An oar in its own axes: z out over the side from the rowlock (0), x along
 * the boat, y up. The shader hangs it on the rower's side and swings it.
 */
export function oar(l: Lists, n: number): void {
  const push = (p: P3, q: P3) => {
    l.pos.push(p[0], p[1], p[2]);
    l.nor.push(q[0], q[1], q[2]);
    l.col.push(WOOD[0], WOOD[1], WOOD[2]);
    l.tint.push(TINT.own);
    l.limb.push(LIMB.oar);
  };
  const r = 0.034;
  const a = -OAR.inboard;
  const b = OAR.outboard * 0.72;
  for (let i = 0; i < n; i += 1) {
    const t0 = (i / n) * Math.PI * 2;
    const t1 = ((i + 1) / n) * Math.PI * 2;
    const p = (t: number, z: number): P3 => [
      Math.cos(t) * r,
      Math.sin(t) * r,
      z,
    ];
    const q0: P3 = [Math.cos(t0), Math.sin(t0), 0];
    const q1: P3 = [Math.cos(t1), Math.sin(t1), 0];
    push(p(t0, a), q0);
    push(p(t0, b), q0);
    push(p(t1, b), q1);
    push(p(t0, a), q0);
    push(p(t1, b), q1);
    push(p(t1, a), q1);
  }
  // The blade, upright (it bites the water).
  const w = 0.1;
  const c = OAR.outboard;
  const q: P3 = [1, 0, 0];
  push([0, -w * 0.4, b - 0.1], q);
  push([0, -w, c], q);
  push([0, w, c], q);
  push([0, -w * 0.4, b - 0.1], q);
  push([0, w, c], q);
  push([0, w * 0.4, b - 0.1], q);
}

/**
 * Per person: `iAt` (feet, and a scale: 0 not there), `iBody` (facing as cos
 * and sin, lean forward (rad), its own phase), `iPose` (arms forward (rad),
 * sitting 0..1, waving 0..1, stride 0..1), `iGear` (rowing 0..1, the side
 * the oar is on, lifejacket 0 cork 1 orange, −1 none, a lamp's light 0..1), `iLamp`
 * (that lamp from their feet), `iCoat` and `iTone` (skin 0 fair to 1 dark;
 * hair the same, over 1 a woolly hat) and `iSpin` (head over heels about the
 * hips, over to the right, both rad, and arms and legs out wide 0..1: the
 * people coming off her into the water).
 */
export const CREW_ATTRIBUTES = {
  iAt: 4,
  iBody: 4,
  iPose: 4,
  iGear: 4,
  iLamp: 3,
  iCoat: 3,
  iTone: 2,
  iSpin: 3,
} as const;
export type CrewAttribute = keyof typeof CREW_ATTRIBUTES;

const f = (n: number) => n.toFixed(3);

const GLSL_PARS = /* glsl */ `
attribute float aTint;
attribute float aLimb;
attribute vec4 iAt;
attribute vec4 iBody;
attribute vec4 iPose;
attribute vec4 iGear;
attribute vec3 iLamp;
attribute vec3 iCoat;
attribute vec2 iTone;
attribute vec3 iSpin;
uniform float uTime;
uniform float uRow;
varying vec3 vLamp;
vec3 crewTurn(vec3 p, vec2 joint, float a) {
  float c = cos(a);
  float s = sin(a);
  vec2 d = p.xy - joint;
  return vec3(joint + vec2(d.x * c - d.y * s, d.x * s + d.y * c), p.z);
}
vec3 crewWide(vec3 p, vec2 joint, float a) {
  vec2 d = p.zy - joint;
  return vec3(p.x, joint.y + d.x * sin(a) + d.y * cos(a), joint.x + d.x * cos(a) - d.y * sin(a));
}
// The stroke: 1 reaching aft to the catch, -1 leaning back at its end.
float crewStroke() { return cos(uRow * 6.2832 + iBody.w); }
vec3 crewPose(vec3 p, float at) {
  float row = iGear.x;
  float sit = iPose.y;
  if (aLimb > 6.5) {
    // The oar: on the gunwale at their side, swung by the hands.
    float side = iGear.y;
    float st = crewStroke();
    float lift = sin(uRow * 6.2832 + iBody.w);
    float sweep = -0.34 * st * side;
    float dip = -0.29 + 0.1 * max(0.0, -lift);
    vec3 q = vec3(p.x, p.y * cos(dip) + p.z * sin(dip), p.z * cos(dip) - p.y * sin(dip));
    q.z *= side;
    q = vec3(q.x * cos(sweep) + q.z * sin(sweep), q.y, q.z * cos(sweep) - q.x * sin(sweep));
    // Shipped oars are not drawn.
    q = (q + vec3(0.42, ${f(OAR.y)}, ${f(OAR.gunwale)} * side) * at) * step(0.02, row);
    return vec3(q.x * iBody.x + q.z * iBody.y, q.y, -q.x * iBody.y + q.z * iBody.x);
  }
  float swing = sin(uTime * 7.0 + iBody.w) * iPose.w;
  float side = mod(aLimb, 2.0) > 0.5 ? 1.0 : -1.0;
  vec2 hip = vec2(0.0, ${f(HIP[1])}) * at;
  if (aLimb > 0.5 && aLimb < 2.5) {
    vec2 shoulder = vec2(0.0, ${f(SHOULDER[1])}) * at;
    float a = iPose.x + swing * side * 0.6;
    a = mix(a, 1.42 - 0.12 * crewStroke(), row);
    if (row > 0.5) p.z -= sign(p.z) * 0.10 * at * smoothstep(1.4, 0.85, position.y);
    if (aLimb > 1.5 && iPose.z > 0.0) {
      a = mix(a, 2.8, iPose.z);
      float w = sin(uTime * 6.0 + iBody.w) * 0.42 * iPose.z - 0.2 * iPose.z;
      p = crewTurn(p, shoulder, a);
      vec2 d = p.zy - vec2(${f(SHOULDER[2])} * at, shoulder.y);
      p.zy = vec2(${f(SHOULDER[2])} * at, shoulder.y)
        + vec2(d.x * cos(w) - d.y * sin(w), d.x * sin(w) + d.y * cos(w));
    } else p = crewTurn(p, shoulder, a);
    if (iSpin.z > 0.0) p = crewWide(p, vec2(-side * ${f(SHOULDER[2])} * at, shoulder.y), -side * iSpin.z * 1.7 * cos(a));
  } else if (aLimb > 2.5) {
    if (aLimb > 4.5) p = crewTurn(p, vec2(0.0, ${f(KNEE_Y)}) * at, -1.45 * sit);
    p = crewTurn(p, hip, 1.5 * sit - swing * side * 0.55);
    if (iSpin.z > 0.0) p = crewWide(p, vec2(-side * ${f(HIP[2])} * at, hip.y), -side * iSpin.z * 0.55);
  }
  // Leaning at the hips (a rower's back and forth), the legs still.
  if (aLimb < 2.5) p = crewTurn(p, hip, -iBody.z - row * (0.02 + 0.36 * crewStroke()));
  if (iSpin.x != 0.0) p = crewTurn(p, hip, -iSpin.x);
  if (iSpin.y != 0.0) p = crewWide(p, vec2(0.0, hip.y), iSpin.y);
  return vec3(p.x * iBody.x + p.z * iBody.y, p.y, -p.x * iBody.y + p.z * iBody.x);
}
`;

const GLSL_NORMAL = /* glsl */ `
vec3 objectNormal = crewPose(normal, 0.0);
`;

const GLSL_POSITION = /* glsl */ `
vec3 crewLocal = crewPose(position, 1.0);
vec3 transformed = crewLocal * iAt.w + iAt.xyz;
{
  vec3 toLamp = iLamp - crewLocal;
  float d2 = dot(toLamp, toLamp);
  float facing = 0.35 + 0.65 * max(0.0, dot(normalize(objectNormal + vec3(1e-4)), toLamp / sqrt(d2 + 1e-4)));
  vLamp = vec3(1.0, 0.6, 0.27) * (iGear.w * facing * 2.4 / (1.0 + 0.55 * d2));
}
`;

const GLSL_COLOR = /* glsl */ `
if (aTint > 5.5) vColor.rgb = iGear.z < -0.5 ? iCoat * 0.8 : vec3(0.16, 0.13, 0.1);
else if (aTint > 4.5) vColor.rgb = iCoat * 0.45 + vec3(0.012);
else if (aTint > 3.5) vColor.rgb = iGear.z < -0.5 ? iCoat : mix(vec3(0.72, 0.67, 0.54), vec3(0.95, 0.19, 0.012), iGear.z);
else if (aTint > 2.5) vColor.rgb = iTone.y > 1.0
  ? mix(mix(vec3(dot(iCoat, vec3(0.33))), iCoat.zxy, 0.4) * 0.8 + vec3(0.015), vec3(0.03, 0.028, 0.03), step(1.5, iTone.y))
  : mix(vec3(0.34, 0.19, 0.07), vec3(0.018, 0.012, 0.01), iTone.y);
else if (aTint > 1.5) vColor.rgb = mix(vec3(0.72, 0.44, 0.3), vec3(0.16, 0.075, 0.04), iTone.x);
else if (aTint > 0.5) vColor.rgb = iCoat;
`;

export interface CrewUniforms {
  /** Seconds, for walking and waving. */
  uTime: { value: number };
  /** Strokes rowed. */
  uRow: { value: number };
}

/** Another way to dress them (the pirates, `pirateMesh.ts`): the figure's
 *  shape, its colours in the shader, and what each person wears. */
export interface Wardrobe {
  key: string;
  build: (detail: CrewDetail) => InstancedBufferGeometry;
  /** More in the vertex shader: its own attributes, more after the pose, and its
   *  colours. */
  pars: string;
  position: string;
  color: string;
  fragmentPars: string;
  fragment: string;
  /** Sizes of the attributes of its own. */
  attributes: Readonly<Record<string, number>>;
  dress: (
    i: number,
    p: CrewPerson,
    set: Readonly<Record<string, InstancedBufferAttribute>>
  ) => void;
}

export function createCrewMaterial(
  u: CrewUniforms,
  wear?: Wardrobe
): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>${GLSL_PARS}${wear?.pars ?? ""}`
      )
      .replace("#include <beginnormal_vertex>", GLSL_NORMAL)
      .replace(
        "#include <begin_vertex>",
        `${GLSL_POSITION}${wear?.position ?? ""}`
      )
      .replace(
        "#include <color_vertex>",
        `#include <color_vertex>${wear?.color ?? GLSL_COLOR}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vLamp;${wear?.fragmentPars ?? ""}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>${wear?.fragment ?? ""}`
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vLamp * diffuseColor.rgb;"
      );
  };
  mat.customProgramCacheKey = () => wear?.key ?? "shipwreck-crew";
  return mat;
}

/** One person, as the scene fills them in. */
export interface CrewPerson {
  x: number;
  y: number;
  z: number;
  scale: number;
  yaw: number;
  lean: number;
  phase: number;
  arms: number;
  sit: number;
  wave: number;
  stride: number;
  /** Head over heels forward, and over to the right (rad), at the hips. */
  pitch: number;
  bank: number;
  /** Arms and legs out wide, 0..1. */
  spread: number;
  row: number;
  oar: number;
  /** Their lifejacket: 0 cork, 1 orange, −1 none (just a coat). */
  orange: number;
  /** Modern, bright clothes. */
  bright: boolean;
  lamp: number;
  lampX: number;
  lampY: number;
  lampZ: number;
  /** Which person this is: their coat, skin and hair. */
  who: number;
  /** Blackbeard himself (only a pirate's wardrobe knows him). */
  captain: boolean;
}

export function createCrewPerson(): CrewPerson {
  return {
    x: 0,
    y: 0,
    z: 0,
    scale: 1,
    yaw: 0,
    lean: 0,
    phase: 0,
    arms: 0,
    sit: 0,
    wave: 0,
    stride: 0,
    pitch: 0,
    bank: 0,
    spread: 0,
    row: 0,
    oar: 0,
    orange: 0,
    bright: false,
    lamp: 0,
    lampX: 0,
    lampY: 1,
    lampZ: 0,
    who: 0,
    captain: false,
  };
}

/** Coats (linear): mostly dark wool, with a few brighter ones. */
const COATS: readonly RGB[] = [
  [0.035, 0.045, 0.085],
  [0.06, 0.045, 0.035],
  [0.05, 0.055, 0.06],
  [0.17, 0.025, 0.03],
  [0.11, 0.085, 0.055],
  [0.03, 0.075, 0.06],
  [0.22, 0.17, 0.1],
  [0.05, 0.09, 0.2],
  [0.16, 0.12, 0.13],
];
/** Modern jackets, brighter. */
const JACKETS: readonly RGB[] = [
  [0.03, 0.09, 0.32],
  [0.04, 0.04, 0.05],
  [0.42, 0.04, 0.05],
  [0.5, 0.5, 0.48],
  [0.04, 0.24, 0.15],
  [0.55, 0.36, 0.05],
  [0.22, 0.06, 0.26],
  [0.1, 0.22, 0.3],
];

export function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** A draw of up to `capacity` people. */
export class CrewDraw {
  readonly mesh: Mesh;
  count = 0;
  private readonly geometry: InstancedBufferGeometry;
  private readonly data: Record<CrewAttribute, InstancedBufferAttribute> &
    Record<string, InstancedBufferAttribute>;

  constructor(
    detail: CrewDetail,
    readonly capacity: number,
    material: MeshLambertMaterial,
    name: string,
    private readonly wear?: Wardrobe
  ) {
    this.geometry = wear ? wear.build(detail) : buildCrewGeometry(detail);
    const data = {} as CrewDraw["data"];
    const sizes: Record<string, number> = {
      ...CREW_ATTRIBUTES,
      ...wear?.attributes,
    };
    for (const [key, size] of Object.entries(sizes)) {
      const a = new InstancedBufferAttribute(
        new Float32Array(capacity * size),
        size
      );
      a.setUsage(DynamicDrawUsage);
      this.geometry.setAttribute(key, a);
      data[key] = a;
    }
    this.data = data;
    this.geometry.instanceCount = 0;
    this.mesh = new Mesh(this.geometry, material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
  }

  begin(): void {
    this.count = 0;
  }

  /** Adds a person; false when it is full. */
  add(p: CrewPerson): boolean {
    const i = this.count;
    if (i >= this.capacity) return false;
    const d = this.data;
    d.iAt.setXYZW(i, p.x, p.y, p.z, p.scale);
    d.iBody.setXYZW(i, Math.cos(p.yaw), Math.sin(p.yaw), p.lean, p.phase);
    d.iPose.setXYZW(i, p.arms, p.sit, p.wave, p.stride);
    d.iGear.setXYZW(i, p.row, p.oar, p.orange, p.lamp);
    d.iLamp.setXYZ(i, p.lampX, p.lampY, p.lampZ);
    const coats = p.bright ? JACKETS : COATS;
    const c = coats[Math.floor(hash(p.who, 4) * coats.length)];
    const shade = (p.bright ? 0.8 : 1.35) + 0.6 * hash(p.who, 9);
    d.iCoat.setXYZ(i, c[0] * shade, c[1] * shade, c[2] * shade);
    const hat = hash(p.who, 7);
    d.iTone.setXY(
      i,
      hash(p.who, 101) * hash(p.who, 102),
      hat > 0.72 ? 1.2 : hat > 0.45 ? 2 : hash(p.who, 103)
    );
    d.iSpin.setXYZ(i, p.pitch, p.bank, p.spread);
    this.wear?.dress(i, p, d);
    this.count = i + 1;
    return true;
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    for (const a of Object.values(this.data)) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
  }

  get triangles(): number {
    return (this.geometry.getAttribute("position").count / 3) * this.count;
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
