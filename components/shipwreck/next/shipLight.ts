import {
  LineBasicMaterial,
  Matrix4,
  Mesh,
  type LineSegments,
  type Material,
  type Object3D,
} from "three";
import { LIGHT_GLSL, type SharedUniforms } from "./shared";

/**
 * Lights the ship with her own lamps. Four rows of deck lamps are worked
 * out per pixel in the ship's own frame (no three.js lights: 140 lamps at
 * the cost of eight), so the promenades, the boats in their davits, the
 * people and the feet of the funnels are lit as they were, and it all goes
 * dark together. Below the sea the water takes the light away.
 */

const LAMPS_GLSL = /* glsl */ `
uniform mat4 uPartInv;
varying vec3 vNW;
float sheerOf(float x) {
  float u = x >= -10.0 ? (x + 10.0) / 139.54 : (-10.0 - x) / 119.54;
  return (x >= -10.0 ? 3.4 : 1.2) * u * u;
}
// One lamp: how much falls on a face (n zero: a wire or a small thing).
float lamp(vec3 l, vec3 p, vec3 n, float reach) {
  vec3 d = l - p;
  float r2 = dot(d, d);
  float facing = dot(n, n) < 0.5 ? 0.6 : max(0.0, dot(n, d) / sqrt(r2 + 1e-3));
  float cut = max(0.0, 1.0 - r2 / (reach * reach));
  return facing * cut * cut / (0.7 + r2 * 0.22);
}
// The nearest two lamps of a row running fore and aft at (y, z).
float row(vec3 p, vec3 n, float y, float z, float x0, float x1, float gap, float reach) {
  float k = p.x / gap;
  float i = floor(k);
  float sum = 0.0;
  for (int j = 0; j < 2; j++) {
    float x = (i + float(j)) * gap;
    if (x < x0 || x > x1) continue;
    float s = sheerOf(x);
    // A bulb here and there is out.
    float on = step(0.07, fract(sin(x * 12.99 + z * 7.1) * 4375.85));
    sum += on * lamp(vec3(x, y + s, z), p, n, reach);
  }
  return sum;
}
vec3 deckLamps(vec3 w, vec3 nw) {
  vec3 p = (uPartInv * vec4(w, 1.0)).xyz;
  vec3 n = mat3(uPartInv) * nw;
  float side = p.z < 0.0 ? -1.0 : 1.0;
  float e = 0.0;
  if (p.y > 15.0) {
    e += 1.25 * row(p, n, 30.7, side * 7.3, -79.0, 71.0, 8.0, 15.0);
    e += 1.0 * row(p, n, 27.7, side * 11.9, -80.0, 70.0, 5.0, 9.0);
    e += 1.0 * row(p, n, 24.6, side * 7.0, 76.0, 92.0, 7.0, 13.0);
    e += 1.0 * row(p, n, 24.6, side * 7.0, -107.0, -91.0, 7.0, 13.0);
    e += 0.9 * row(p, n, 27.4, side * 5.5, -134.0, -107.0, 9.0, 15.0);
    e += 0.45 * row(p, n, 27.2, side * 4.0, 94.0, 122.0, 13.0, 14.0);
  }
  // What the decks throw up at the funnels and masts.
  float up = smoothstep(29.0, 32.0, p.y) * exp(-max(0.0, p.y - 31.0) * 0.105);
  e += up * 0.34 * step(-90.0, p.x) * step(p.x, 78.0);
  // Her own windows' light coming back off the sea and the haze.
  float wall = smoothstep(18.5, 23.0, p.y) * (1.0 - smoothstep(29.0, 40.0, p.y));
  e += wall * 0.115 + 0.016;
  return LAMP * uPower * e * 1.9;
}
vec3 allLight(vec3 w, vec3 n) {
  vec3 e = deckLamps(w, n);
  float sky = dot(n, n) < 0.5 ? 0.7 : 0.55 + 0.45 * n.y;
  e += uNight * 2.4 * sky;
  // Starlight from behind her: a thin cold edge, so her shape reads dark.
  vec3 v = normalize(cameraPosition - w);
  float rim = dot(n, n) < 0.5 ? 0.2 : pow(clamp(1.0 - abs(dot(n, v)), 0.0, 1.0), 3.0);
  e += uNight * rim * 5.0;
  vec3 fd = normalize(uFlashPos - w);
  e += flashLight(w) * (dot(n, n) < 0.5 ? 0.5 : 0.18 + 0.82 * max(0.0, dot(n, fd)));
  vec3 td = uTear.xyz - w;
  e += tearLight(w) * (0.25 + 0.75 * max(0.0, dot(n, normalize(td))));
  // The submersible's lamps, from the eye.
  float cd = distance(cameraPosition, w);
  e += vec3(0.8, 0.95, 1.0) * uSub * max(0.12, dot(n, v)) * exp(-cd * 0.0085);
  return e;
}
`;

const VERTEX = /* glsl */ `
{
  vec4 nw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  nw = instanceMatrix * nw;
  #endif
  vNW = (modelMatrix * nw).xyz;
}
`;

export interface PartUniforms {
  uPartInv: { value: Matrix4 };
}

/**
 * Adds the night's light to a material, after its own shader changes.
 * `part` is the frame its lamps are in (one per half after the break).
 */
export function lightByShip(
  m: Material,
  shared: SharedUniforms,
  part: PartUniforms,
  key: string
): void {
  const own = m.onBeforeCompile;
  const ownKey = m.customProgramCacheKey.bind(m);
  const isLine = m instanceof LineBasicMaterial;
  m.onBeforeCompile = (shader, renderer) => {
    own.call(m, shader, renderer);
    const have = shader.uniforms.uPower;
    Object.assign(shader.uniforms, shared, part);
    // The panes' own switch keeps its name; ours is the same power.
    if (have) shader.uniforms.uPower = have;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vNW;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>${VERTEX}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>${LIGHT_GLSL}${LAMPS_GLSL}`
      )
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (uMirror > 0.5 && vNW.y < -0.02) discard;"
      )
      .replace(
        "#include <opaque_fragment>",
        isLine
          ? `outgoingLight = diffuseColor.rgb * allLight(vNW, vec3(0.0)) * 0.55;
             #include <opaque_fragment>
             gl_FragColor.rgb = throughSea(gl_FragColor.rgb, vNW);`
          : `{
             vec3 nwN = inverseTransformDirection(normal, viewMatrix);
             // Wet, dark and shining just over the water.
             float wet = smoothstep(2.6, 0.0, vNW.y) * step(0.0, vNW.y);
             vec3 alb = diffuseColor.rgb * (1.0 - 0.45 * wet);
             outgoingLight += alb * allLight(vNW, nwN);
             }
             #include <opaque_fragment>
             gl_FragColor.rgb = throughSea(gl_FragColor.rgb, vNW);`
      );
  };
  m.customProgramCacheKey = () => `${ownKey()}-next-${key}`;
}

/**
 * Relights everything under `root`: each material is copied for this part
 * (its shader changes with it), so the two halves can carry their own frame.
 */
export function relight(
  root: Object3D,
  shared: SharedUniforms,
  part: PartUniforms,
  copies: Map<Material, Material> = new Map()
): Map<Material, Material> {
  root.traverse((o) => {
    const mesh = o as Mesh | LineSegments;
    const m = mesh.material;
    if (!m || Array.isArray(m)) return;
    let c = copies.get(m);
    if (!c) {
      c = m.clone();
      c.onBeforeCompile = m.onBeforeCompile;
      c.customProgramCacheKey = m.customProgramCacheKey;
      lightByShip(c, shared, part, c.type);
      copies.set(m, c);
    }
    mesh.material = c;
    // She is always the subject, and the halves move far: never culled.
    mesh.frustumCulled = false;
  });
  return copies;
}
