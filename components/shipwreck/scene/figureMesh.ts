import {
  BufferAttribute,
  DoubleSide,
  InstancedBufferGeometry,
  MeshLambertMaterial,
} from "three";

/**
 * One tiny person for `DollarPeople` (a plain toy figure with no face, so
 * nobody in particular): feet at the origin, 1.75 m tall, facing +x, right
 * hand to +z. `aTint` says what colours a part (its own colour, the
 * T-shirt, skin or hair) and `aLimb` which joint swings it in the shader.
 */

type RGB = readonly [number, number, number];
type P3 = readonly [number, number, number];

const TINT = { own: 0, shirt: 1, skin: 2, hair: 3 } as const;
/** Left arm, right arm, left leg, right leg; a shin is its leg + 2. */
const LIMB = { none: 0, armL: 1, armR: 2, legL: 3, legR: 4 } as const;

export const SHOULDER: P3 = [0, 1.41, 0.215];
export const HIP: P3 = [0, 0.87, 0.095];
export const KNEE_Y = 0.46;

const SHORTS: RGB = [0.045, 0.06, 0.11];
const SHOE: RGB = [0.5, 0.5, 0.5];
const NONE: RGB = [1, 1, 1];

interface Lists {
  pos: number[];
  nor: number[];
  col: number[];
  tint: number[];
  limb: number[];
}

/** A tapered tube from `a` to `b`, closed with round-ish ends. */
function tube(
  l: Lists,
  a: P3,
  b: P3,
  ra: readonly [number, number],
  rb: readonly [number, number],
  c: RGB,
  tint: number,
  limb: number
): void {
  const N = 7;
  // All the tubes here are nearly upright: across is x and z.
  const at = (i: number, p: P3, r: readonly [number, number]): P3 => {
    const t = (i / N) * Math.PI * 2;
    return [p[0] + Math.cos(t) * r[0], p[1], p[2] + Math.sin(t) * r[1]];
  };
  const push = (p: P3, n: P3) => {
    const k = Math.hypot(n[0], n[1], n[2]) || 1;
    l.pos.push(p[0], p[1], p[2]);
    l.nor.push(n[0] / k, n[1] / k, n[2] / k);
    l.col.push(c[0], c[1], c[2]);
    l.tint.push(tint);
    l.limb.push(limb);
  };
  const up = b[1] >= a[1] ? 1 : -1;
  for (let i = 0; i < N; i += 1) {
    const t0 = (i / N) * Math.PI * 2;
    const t1 = ((i + 1) / N) * Math.PI * 2;
    const n0: P3 = [Math.cos(t0), 0, Math.sin(t0)];
    const n1: P3 = [Math.cos(t1), 0, Math.sin(t1)];
    push(at(i, a, ra), n0);
    push(at(i, b, rb), n0);
    push(at(i + 1, b, rb), n1);
    push(at(i, a, ra), n0);
    push(at(i + 1, b, rb), n1);
    push(at(i + 1, a, ra), n1);
    const capB: P3 = [b[0], b[1] + up * Math.min(rb[0], rb[1]) * 0.6, b[2]];
    push(capB, [0, up, 0]);
    push(at(i + 1, b, rb), [n1[0], up, n1[2]]);
    push(at(i, b, rb), [n0[0], up, n0[2]]);
  }
}

/** Part of a ball: `from`..1 of the way up it. */
function ball(
  l: Lists,
  mid: P3,
  r: readonly [number, number, number],
  from: number,
  c: RGB,
  tint: number
): void {
  const S = 9;
  const R = 5;
  const at = (i: number, j: number): P3 => {
    const lat = Math.asin(-1 + 2 * (from + (1 - from) * (j / R)));
    const lon = (i / S) * Math.PI * 2;
    return [
      Math.cos(lat) * Math.cos(lon),
      Math.sin(lat),
      Math.cos(lat) * Math.sin(lon),
    ];
  };
  const push = (n: P3) => {
    l.pos.push(
      mid[0] + n[0] * r[0],
      mid[1] + n[1] * r[1],
      mid[2] + n[2] * r[2]
    );
    l.nor.push(n[0], n[1], n[2]);
    l.col.push(c[0], c[1], c[2]);
    l.tint.push(tint);
    l.limb.push(LIMB.none);
  };
  for (let j = 0; j < R; j += 1)
    for (let i = 0; i < S; i += 1) {
      push(at(i, j));
      push(at(i, j + 1));
      push(at(i + 1, j + 1));
      push(at(i, j));
      push(at(i + 1, j + 1));
      push(at(i + 1, j));
    }
}

export function buildFigureGeometry(): InstancedBufferGeometry {
  const l: Lists = { pos: [], nor: [], col: [], tint: [], limb: [] };
  tube(
    l,
    [0, 0.82, 0],
    [0, 1.45, 0],
    [0.125, 0.16],
    [0.13, 0.205],
    NONE,
    TINT.shirt,
    LIMB.none
  );
  tube(
    l,
    [0, 0.78, 0],
    [0, 0.98, 0],
    [0.135, 0.175],
    [0.13, 0.168],
    SHORTS,
    TINT.own,
    LIMB.none
  );
  tube(
    l,
    [0, 1.46, 0],
    [0.01, 1.56, 0],
    [0.055, 0.055],
    [0.05, 0.05],
    NONE,
    TINT.skin,
    LIMB.none
  );
  ball(l, [0.02, 1.64, 0], [0.118, 0.135, 0.108], 0, NONE, TINT.skin);
  // Hair, set back so there is a plain front to the head (and no face).
  ball(l, [-0.022, 1.668, 0], [0.126, 0.132, 0.122], 0.36, NONE, TINT.hair);
  for (const s of [-1, 1]) {
    const arm = s < 0 ? LIMB.armL : LIMB.armR;
    const leg = s < 0 ? LIMB.legL : LIMB.legR;
    const z = s * SHOULDER[2];
    tube(
      l,
      [0, 1.43, z],
      [0, 1.2, z * 1.07],
      [0.068, 0.062],
      [0.066, 0.064],
      NONE,
      TINT.shirt,
      arm
    );
    tube(
      l,
      [0, 1.22, z * 1.07],
      [0, 0.82, z * 1.18],
      [0.047, 0.045],
      [0.04, 0.04],
      NONE,
      TINT.skin,
      arm
    );
    const h = s * HIP[2];
    tube(
      l,
      [0, 0.9, h],
      [0, 0.44, h],
      [0.092, 0.088],
      [0.075, 0.072],
      SHORTS,
      TINT.own,
      leg
    );
    tube(
      l,
      [0, 0.46, h],
      [0, 0.06, h],
      [0.056, 0.054],
      [0.046, 0.046],
      NONE,
      TINT.skin,
      leg + 2
    );
    tube(
      l,
      [0.04, 0.07, h],
      [0.04, 0.0, h],
      [0.12, 0.055],
      [0.13, 0.06],
      SHOE,
      TINT.own,
      leg + 2
    );
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(l.nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  g.setAttribute("aTint", new BufferAttribute(new Float32Array(l.tint), 1));
  g.setAttribute("aLimb", new BufferAttribute(new Float32Array(l.limb), 1));
  return g;
}

/**
 * The figure's joints and colours in the vertex shader. Per person: `iPose`
 * (arms up 0..1, knees up 0..1, waving 0..1, stride 0..1), `iBody` (yaw as
 * cos and sin, lean forward 0..1, its own phase), `iAt` (feet, three axes),
 * `iShirt` and `iTone` (skin, hair: 0 fair to 1 dark).
 */
export const FIGURE_GLSL = {
  pars: /* glsl */ `
attribute float aTint;
attribute float aLimb;
attribute vec4 iPose;
attribute vec4 iBody;
attribute vec3 iAt;
attribute vec3 iShirt;
attribute vec2 iTone;
uniform float uTime;
// Turned in the plane of its stride (x forward, y up) about a joint.
vec3 figTurn(vec3 p, vec2 joint, float a) {
  float c = cos(a);
  float s = sin(a);
  vec2 d = p.xy - joint;
  return vec3(joint + vec2(d.x * c - d.y * s, d.x * s + d.y * c), p.z);
}
vec3 figPose(vec3 p, float at) {
  float swing = sin(uTime * 7.0 + iBody.w) * iPose.w;
  float side = mod(aLimb, 2.0) > 0.5 ? 1.0 : -1.0;
  if (aLimb > 0.5 && aLimb < 2.5) {
    vec2 shoulder = vec2(0.0, ${SHOULDER[1].toFixed(3)}) * at;
    // Swimming: a crawl, one arm after the other.
    float crawl = iBody.z * (1.5 + 1.25 * sin(uTime * 4.2 + iBody.w + side * 1.57));
    float a = iPose.x * 2.75 + swing * side * 0.6 * (1.0 - iBody.z) + crawl;
    if (aLimb > 1.5 && iPose.z > 0.0) {
      // The right arm up, waving from side to side.
      a = mix(a, 2.8, iPose.z);
      float w = sin(uTime * 6.0 + iBody.w) * 0.42 * iPose.z - 0.2 * iPose.z;
      p = figTurn(p, shoulder, a);
      vec2 d = p.zy - vec2(${SHOULDER[2].toFixed(3)} * at, shoulder.y);
      p.zy = vec2(${SHOULDER[2].toFixed(3)} * at, shoulder.y)
        + vec2(d.x * cos(w) - d.y * sin(w), d.x * sin(w) + d.y * cos(w));
    } else {
      p = figTurn(p, shoulder, a);
    }
  } else if (aLimb > 2.5) {
    if (aLimb > 4.5) p = figTurn(p, vec2(0.0, ${KNEE_Y.toFixed(3)}) * at, -2.0 * iPose.y);
    float kick = iBody.z * 0.3 * sin(uTime * 9.0 + iBody.w + side * 1.57);
    p = figTurn(p, vec2(0.0, ${HIP[1].toFixed(3)}) * at,
      1.9 * iPose.y - swing * side * 0.55 * (1.0 - iBody.z) + kick);
  }
  // Curled up in a cannonball, then laid forward to swim, then turned.
  p = figTurn(p, vec2(0.0, ${HIP[1].toFixed(3)}) * at, -0.35 * iPose.y);
  p = figTurn(p, vec2(0.0), -1.32 * iBody.z);
  return vec3(p.x * iBody.x + p.z * iBody.y, p.y, -p.x * iBody.y + p.z * iBody.x);
}
`,
  normal: /* glsl */ `
vec3 objectNormal = figPose(normal, 0.0);
`,
  position: /* glsl */ `
vec3 transformed = figPose(position, 1.0) + iAt;
`,
  color: /* glsl */ `
if (aTint > 2.5) vColor.rgb = mix(vec3(0.34, 0.19, 0.07), vec3(0.018, 0.012, 0.01), iTone.y);
else if (aTint > 1.5) vColor.rgb = mix(vec3(0.72, 0.44, 0.3), vec3(0.16, 0.075, 0.04), iTone.x);
else if (aTint > 0.5) vColor.rgb = iShirt;
`,
} as const;

export function createFigureMaterial(uTime: {
  value: number;
}): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>${FIGURE_GLSL.pars}`)
      .replace("#include <beginnormal_vertex>", FIGURE_GLSL.normal)
      .replace("#include <begin_vertex>", FIGURE_GLSL.position)
      .replace(
        "#include <color_vertex>",
        `#include <color_vertex>${FIGURE_GLSL.color}`
      );
  };
  mat.customProgramCacheKey = () => "shipwreck-figures";
  return mat;
}
