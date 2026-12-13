import {
  Matrix4,
  type Material,
  type Object3D,
  type WebGLProgramParametersWithUniforms,
} from "three";

/**
 * A full-model rammer's crushed bow (spec R8 of the Andrea Doria; README
 * "The Andrea Doria's night"): the Stockholm's real bow, crushed back and
 * crumpled where it went into the Doria's side, as the 1956 photographs
 * show it (a ragged face of folded white plates, torn and streaked dark).
 *
 * Every full-model rammer's but the river pair's (1.53, `Rammer.tsx`): the
 * crush on every material of a built model (her hull, paint, deck, bronze,
 * name, pane and line materials), so her anchors, rails, wires, lit panes and the forecastle's
 * fittings forward of the line go with the plating. Everything forward of
 * `x0 = bowX − crushM·smashed − pile` (her ship frame) is squashed into
 * `pile` metres and crumpled: folded sideways and back, its top torn and
 * sagging, flat-shaded by its own folds (the normal from the screen-space
 * derivatives), scraped and streaked dark. Her stem ends up at
 * `bowX − crushM·smashed`, so her pose keeps it at the struck ship's side.
 * Fittings ahead of her stem (the Endurance's bowsprit, a jackstaff) fold
 * back onto the crushed face as she is smashed. Unsmashed (0) it is the
 * model as built.
 *
 * Every mesh is crushed in her ship frame however it is placed (the
 * boats' and panes' instances, the funnels' and masts' groups): a
 * vertex's world place (`modelMatrix`, its instance's) goes into the
 * frame of her `whole` group (`uCrushInv`), is crushed, and comes back
 * (`uCrushWorld`). Two matrices and a number a frame; no allocation. A
 * material is wrapped once, after whatever its own `onBeforeCompile`
 * does; its program key gains "-crush" (her own program, compiled with
 * her). `ShaderMaterial`s (none in the model) are left as they are.
 */

/** Uniforms of one crushed model (shared by all its materials). */
export interface BowCrushUniforms {
  uCrushSmash: { value: number };
  uCrushBowX: { value: number };
  uCrushM: { value: number };
  uCrushPile: { value: number };
  uCrushInv: { value: Matrix4 };
  uCrushWorld: { value: Matrix4 };
}

/**
 * The pile her crushed bow is squashed into on a full model (m): a third
 * of the crush, 4 to 8 m (ours: deeper than the stand-in's, as the
 * photographs show the folded plates metres deep).
 */
export function fullCrushPileM(crushM: number): number {
  return Math.min(8, Math.max(4, crushM / 3));
}

export function createBowCrush(bowX: number, crushM: number): BowCrushUniforms {
  return {
    uCrushSmash: { value: 0 },
    uCrushBowX: { value: bowX },
    uCrushM: { value: crushM },
    uCrushPile: { value: fullCrushPileM(crushM) },
    uCrushInv: { value: new Matrix4() },
    uCrushWorld: { value: new Matrix4() },
  };
}

/**
 * Sets how smashed she is and her ship frame (`whole`'s world matrix,
 * brought up to date here) for this frame. No allocation.
 */
export function updateBowCrush(
  u: BowCrushUniforms,
  smashed: number,
  whole: Object3D
): void {
  u.uCrushSmash.value = smashed;
  whole.updateWorldMatrix(true, false);
  u.uCrushWorld.value.copy(whole.matrixWorld);
  u.uCrushInv.value.copy(whole.matrixWorld).invert();
}

const vertexPars = /* glsl */ `
uniform float uCrushSmash;
uniform float uCrushBowX;
uniform float uCrushM;
uniform float uCrushPile;
uniform mat4 uCrushInv;
uniform mat4 uCrushWorld;
varying float vCrush;
varying vec3 vCrushP;
`;

/** Replaces three's `project_vertex` (its instancing and batching kept). */
const vertexProject = /* glsl */ `
vec4 crushP = vec4(transformed, 1.0);
#ifdef USE_BATCHING
  crushP = batchingMatrix * crushP;
#endif
#ifdef USE_INSTANCING
  crushP = instanceMatrix * crushP;
#endif
// Her ship frame (three's axes: x forward, y up from her keel, z to
// starboard), as built.
vec3 cs = (uCrushInv * (modelMatrix * crushP)).xyz;
vCrushP = cs;
float crushLen = uCrushM * uCrushSmash;
float x0 = uCrushBowX - crushLen - uCrushPile;
float inPile = step(x0, cs.x);
float k = clamp((cs.x - x0) / max(uCrushBowX - x0, 0.001), 0.0, 1.0);
float amp = k * inPile * clamp(crushLen / 4.0, 0.0, 1.0);
cs.x = mix(cs.x, x0 + k * uCrushPile, inPile);
// Fittings ahead of her stem (a bowsprit, a jackstaff, an anchor's
// crown): as built until the blow, folded back onto the crushed face
// with the smash.
cs.x += max(vCrushP.x - uCrushBowX, 0.0) * (1.0 - uCrushSmash);
// Crumpled plates: folded sideways and back, the top torn and sagging.
float f1 = sin(vCrushP.y * 0.9 + vCrushP.x * 1.7);
float f2 = sin(vCrushP.y * 2.3 - vCrushP.x * 0.9 + vCrushP.z * 1.3);
cs.z += (f1 * 0.9 + f2 * 0.5) * amp;
cs.x -= (0.5 + 0.5 * sin(vCrushP.y * 1.3 + vCrushP.z * 2.1)) * 0.9 * amp;
cs.y -= amp * (1.2 + 0.8 * sin(vCrushP.z * 1.7 + vCrushP.x * 2.9)) *
  clamp(vCrushP.y / 20.0, 0.0, 1.0);
vCrush = amp;
vec4 mvPosition = viewMatrix * (uCrushWorld * vec4(cs, 1.0));
gl_Position = projectionMatrix * mvPosition;
`;

const fragmentPars = /* glsl */ `
varying float vCrush;
varying vec3 vCrushP;
`;

/** After `color_fragment`: scraped, torn and streaked dark in the folds. */
const fragmentColor = /* glsl */ `
{
  float streak = 0.5 + 0.5 * sin(vCrushP.y * 3.1 + vCrushP.z * 5.3 + vCrushP.x * 0.7);
  float tear = step(0.8, fract(sin(dot(floor(vCrushP * vec3(1.3, 0.8, 1.3)), vec3(12.9898, 78.233, 37.719))) * 43758.5453));
  vec3 crushed = mix(diffuseColor.rgb * 0.85, vec3(0.06, 0.045, 0.035), clamp(streak * 0.5 + tear, 0.0, 1.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, crushed, clamp(vCrush * 1.4, 0.0, 1.0));
}
`;

/** After `normal_fragment_maps` (lit materials): faceted by its folds. */
const fragmentNormal = /* glsl */ `
if (vCrush > 0.001) {
  vec3 crushN = cross(dFdx(vViewPosition), dFdy(vViewPosition));
  crushN = crushN / max(length(crushN), 0.000001);
  normal = normalize(mix(normal, crushN, clamp(vCrush * 2.0, 0.0, 1.0)) + vec3(0.0, 0.00001, 0.0));
}
`;

/** Her GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const BOW_CRUSH_GLSL = {
  vertex: vertexPars + vertexProject,
  fragment: fragmentPars + fragmentColor + fragmentNormal,
} as const;

/** Whether `m` is already crushed (wrapped once). */
const WRAPPED = new WeakSet<Material>();

function wrap(m: Material, u: BowCrushUniforms): void {
  if (WRAPPED.has(m) || m.type === "ShaderMaterial") return;
  WRAPPED.add(m);
  const own = m.onBeforeCompile;
  const ownKey = m.customProgramCacheKey;
  const hasOwnKey = Object.prototype.hasOwnProperty.call(
    m,
    "customProgramCacheKey"
  );
  m.onBeforeCompile = (
    shader: WebGLProgramParametersWithUniforms,
    renderer
  ) => {
    own.call(m, shader, renderer);
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexPars}`)
      .replace("#include <project_vertex>", vertexProject);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${fragmentPars}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${fragmentColor}`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>\n${fragmentNormal}`
      );
  };
  m.customProgramCacheKey = () =>
    `${hasOwnKey ? ownKey.call(m) : `shipwreck-${m.type}`}-crush`;
  m.needsUpdate = true;
}

/**
 * Crushes every material of a built model (`root` and everything under
 * it) on `u`. Call once per built model, before it is first drawn.
 */
export function addBowCrush(root: Object3D, u: BowCrushUniforms): void {
  root.traverse((o) => {
    const mat = (o as { material?: Material | Material[] }).material;
    if (!mat) return;
    if (Array.isArray(mat)) for (const m of mat) wrap(m, u);
    else wrap(mat, u);
  });
}
