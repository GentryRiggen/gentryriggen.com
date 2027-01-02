import {
  MeshStandardMaterial,
  type DataArrayTexture,
  type IUniform,
} from "three";
import { detailTexture } from "../../craft/detail";

/**
 * What everything made on the workbench (craft/mesh.ts) is made of, in
 * three.js's own kind of material: so the same teapot sits in any room's
 * lights, shadows and reflections. Felt, wood and brass are told from the
 * mesh, as in craft/stuff.ts.
 */

const VERT_TOP = /* glsl */ `
attribute vec4 stuff;
attribute vec3 print;
#ifdef HAS_SHADE
attribute float shade;
#endif
varying vec4 vStuff;
varying vec3 vPrint;
varying vec3 vOwn;
varying vec3 vOwnNormal;
varying vec3 vAt;
varying float vShade;
`;
const VERT = /* glsl */ `
#include <begin_vertex>
vStuff = stuff;
vPrint = print;
vOwn = position * uGrain;
vOwnNormal = normal;
vAt = (modelMatrix * vec4(position, 1.0)).xyz;
#ifdef HAS_SHADE
vShade = shade;
#else
vShade = 1.0;
#endif
`;

const FRAG_TOP = /* glsl */ `
precision highp sampler2DArray;
uniform mat3 normalMatrix;
uniform sampler2DArray uDetail;
#ifdef HAS_PRINTS
uniform sampler2DArray uPrints;
#endif
uniform float uOpen;
uniform float uGlow;
varying vec4 vStuff;
varying vec3 vPrint;
varying vec3 vOwn;
varying vec3 vOwnNormal;
varying vec3 vAt;
varying float vShade;
float scaleOf(float s) {
  if (s < 0.5) return 1.9;
  if (s < 1.5) return 0.8;
  if (s < 2.5) return 2.1;
  if (s < 3.5) return 2.6;
  if (s < 4.5) return 1.5;
  return 1.1;
}
vec3 gTx;
vec3 gTy;
vec3 gDetail;
`;

const COLOR = /* glsl */ `
#include <color_fragment>
{
  float is = floor(vStuff.x + 0.5);
  vec3 a = abs(vOwnNormal);
  vec2 uv;
  if (a.z >= a.x && a.z >= a.y) { uv = vOwn.xy; gTx = vec3(1.0, 0.0, 0.0); gTy = vec3(0.0, 1.0, 0.0); }
  else if (a.x >= a.y) { uv = vOwn.zy; gTx = vec3(0.0, 0.0, 1.0); gTy = vec3(0.0, 1.0, 0.0); }
  else { uv = vOwn.xz; gTx = vec3(1.0, 0.0, 0.0); gTy = vec3(0.0, 0.0, 1.0); }
  gDetail = texture(uDetail, vec3(uv * scaleOf(is), is)).rgb;
  #ifdef HAS_PRINTS
  if (vPrint.z > -0.5) diffuseColor.rgb *= texture(uPrints, vec3(vPrint.xy, floor(vPrint.z + 0.5))).rgb;
  #endif
  diffuseColor.rgb *= is < 1.5 ? 0.66 + gDetail.b * 0.55 : 0.72 + gDetail.b * 0.42;
}
`;

const NORMAL = /* glsl */ `
#include <normal_fragment_maps>
{
  float is = floor(vStuff.x + 0.5);
  vec2 slope = (gDetail.rg - 0.5) * (is < 0.5 ? 1.5 : 1.1);
  normal = normalize(normal + normalMatrix * (gTx * slope.x + gTy * slope.y));
}
`;

const SHADE = /* glsl */ `
#include <aomap_fragment>
{
  float open2 = vShade * uOpen;
  reflectedLight.indirectDiffuse *= open2;
  reflectedLight.indirectSpecular *= open2 * open2;
  reflectedLight.directDiffuse *= mix(0.55, 1.0, open2);
  // Light caught in the nap at the edges of felt and wool.
  float is = floor(vStuff.x + 0.5);
  if (is < 0.5 || (is > 1.5 && is < 2.5))
    reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2) * 0.8;
}
`;

let detail: DataArrayTexture | null = null;

export interface Made extends MeshStandardMaterial {
  userData: {
    uOpen: IUniform<number>;
    uGrain: IUniform<number>;
    uGlow: IUniform<number>;
  };
}

interface Ways {
  prints?: DataArrayTexture;
  /** The mesh says how much of the room's light gets to each part of it. */
  hasShade?: boolean;
}

export function makeStuff({ prints, hasShade }: Ways = {}): Made {
  detail ??= detailTexture();
  const mat = new MeshStandardMaterial({ vertexColors: true }) as Made;
  mat.defines = {
    ...mat.defines,
    ...(prints && { HAS_PRINTS: "" }),
    ...(hasShade && { HAS_SHADE: "" }),
  };
  mat.userData = {
    uOpen: { value: 1 },
    uGrain: { value: 1 },
    uGlow: { value: 1 },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mat.userData, {
      uDetail: { value: detail },
      ...(prints && { uPrints: { value: prints } }),
    });
    shader.vertexShader = (
      "uniform float uGrain;\n" +
      VERT_TOP +
      shader.vertexShader
    ).replace("#include <begin_vertex>", VERT);
    shader.fragmentShader = (FRAG_TOP + shader.fragmentShader)
      .replace("#include <color_fragment>", COLOR)
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = clamp(vStuff.y, 0.08, 1.0);"
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "float metalnessFactor = vStuff.z;"
      )
      .replace("#include <normal_fragment_maps>", NORMAL)
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance += vColor.rgb * vStuff.w * uGlow;"
      )
      .replace("#include <aomap_fragment>", SHADE);
  };
  mat.customProgramCacheKey = () =>
    `tattle-inside-${prints ? 1 : 0}${hasShade ? 1 : 0}`;
  return mat;
}
