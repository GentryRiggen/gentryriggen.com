import { DoubleSide, MeshLambertMaterial } from "three";

/**
 * The quarry's one surface (land, crane, shed, buoys, motorboat): Lambert
 * with vertex colours, and a grain by `aMat` (`quarryMesh.ts`'s `MAT`) in
 * the quarry's own metres, so a bigger lake keeps the same rock: granite's
 * joints and streaks, sand with patches of grass, leaves with ragged
 * edges, the soft edge of a shadow. The grain fades where it would be
 * finer than a pixel.
 */
export const QUARRY_GLSL = {
  vertexPars: /* glsl */ `
attribute float aMat;
varying float vMat;
varying vec3 vQ;
`,
  vertex: /* glsl */ `
vMat = aMat;
vQ = position;
`,
  fragmentPars: /* glsl */ `
varying float vMat;
varying vec3 vQ;
float qHash(vec3 p) {
  p = fract(p * vec3(0.3183, 0.3679, 0.2706) + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float qNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(qHash(i), qHash(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(qHash(i + vec3(0.0, 1.0, 0.0)), qHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(qHash(i + vec3(0.0, 0.0, 1.0)), qHash(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(qHash(i + vec3(0.0, 1.0, 1.0)), qHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
// 1 where a grain of this many waves a metre is wider than a pixel or two.
float qFine(float px, float waves) {
  return 1.0 - smoothstep(0.25, 0.9, px * waves);
}
`,
  fragment: /* glsl */ `
float qPx = length(fwidth(vQ));
// Seen from above the water, the rock below fades into the lake's green.
if (vQ.y < 0.0 && cameraPosition.y > 0.0)
  diffuseColor.rgb = mix(vec3(0.004, 0.05, 0.045), diffuseColor.rgb, exp(vQ.y * 0.55));
if (vMat > 3.5) {
  // A shadow on the ledge: its edge broken up like leaves' shade.
  if (qNoise(vQ * 1.3) * 0.6 + qNoise(vQ * 3.7) * 0.4 < 0.36) discard;
} else if (vMat > 2.5) {
  // Leaves: whole treetops, clumps, then leaves, and a ragged edge.
  float crown = qNoise(vQ * 0.26);
  float clump = qNoise(vQ * 0.95);
  float leaf = mix(0.5, qNoise(vQ * 3.4), qFine(qPx, 3.4));
  float edge = abs(dot(normalize(vNormal), normalize(vViewPosition)));
  float keep = leaf * 0.6 + clump * 0.4;
  if (vMat < 3.15 && edge < 0.5 && keep > 0.28 + edge * 1.1) discard;
  diffuseColor.rgb *= 0.25 + 0.6 * crown + 0.8 * clump + 0.9 * (leaf - 0.5);
} else if (vMat > 1.5) {
  // The ledge's top: pale sand and rock, patches of thin grass.
  float patchy = qNoise(vec3(vQ.x * 0.16, 1.7, vQ.z * 0.16)) * 0.65
    + qNoise(vec3(vQ.x * 0.55, 4.1, vQ.z * 0.55)) * 0.35;
  float grain = mix(0.5, qNoise(vQ * 5.0), qFine(qPx, 5.0));
  float grass = smoothstep(0.46, 0.66, patchy + (grain - 0.5) * 0.2);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.22, 0.08), grass * 0.75);
  diffuseColor.rgb *= 0.8 + 0.4 * grain;
} else if (vMat > 0.5) {
  // Granite: blocks of it a shade apart, dark joints, stains run down.
  float across = vQ.x + vQ.z * 0.8;
  float run = qNoise(vec3(across * 0.9, vQ.y * 0.12, 3.0));
  float stain = qNoise(vec3(across * 0.35, vQ.y * 0.05, 9.0));
  float grain = mix(0.5, qNoise(vQ * 6.0), qFine(qPx, 6.0));
  float joint = abs(fract(across * 0.21 + 0.35 * qNoise(vQ * 0.4)) - 0.5);
  float line = (1.0 - smoothstep(0.0, 0.035, joint)) * qFine(qPx, 3.0);
  diffuseColor.rgb *= (0.68 + 0.3 * run + 0.34 * stain) * (0.86 + 0.28 * grain);
  diffuseColor.rgb *= 1.0 - 0.55 * line * step(0.0, vQ.y);
}
`,
} as const;

export function createQuarryMaterial(): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>${QUARRY_GLSL.vertexPars}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>${QUARRY_GLSL.vertex}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>${QUARRY_GLSL.fragmentPars}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>${QUARRY_GLSL.fragment}`
      );
  };
  mat.customProgramCacheKey = () => "shipwreck-quarry";
  return mat;
}
