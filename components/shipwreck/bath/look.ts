import { Color, type MeshStandardMaterial, type Object3D } from "three";
import type { Filament } from "@/lib/shipwreck/bath/filaments";

/**
 * Bath time's shaders: the water's colour and dancing light on everything
 * under it (`addWaterLook`), and the ship as a 3D print (`addPrintLook`:
 * filament colour, layer lines, infill on the flat tops). Both are added to
 * materials made for this screen only, so the rest of the game's shaders
 * are not touched.
 */

export interface WaterUniforms {
  uTime: { value: number };
  /** The water's height (cm). */
  uLevel: { value: number };
  /** 0 the lights off (glow in the dark) to 1. */
  uDay: { value: number };
}

export function createWaterUniforms(): WaterUniforms {
  return { uTime: { value: 0 }, uLevel: { value: 0 }, uDay: { value: 1 } };
}

const WATER_PARS = /* glsl */ `
uniform float uTime;
uniform float uLevel;
uniform float uDay;
varying vec3 vBath;
// Bright wobbly lines, as sunlight through ripples.
float bathCaustic(vec2 p) {
  vec2 q = p * 0.27;
  float t = uTime * 0.55;
  float a = 0.0;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    q += 0.55 * vec2(sin(q.y * 1.7 + t + f), cos(q.x * 1.5 - t * 0.8 + f * 1.3));
    a += abs(sin(q.x + f * 0.7) * cos(q.y - f * 0.4));
  }
  a = 1.0 - a / 3.0;
  a *= a;
  return a * a * a;
}`;

const WATER_LOOK = /* glsl */ `
{
  float under = uLevel - vBath.y;
  if (under > 0.0) {
    float light = 0.35 + 0.65 * uDay;
    float c = bathCaustic(vBath.xz + vBath.y * 0.35);
    outgoingLight *= 1.0 + (c * 1.5 - 0.12) * uDay * smoothstep(0.0, 2.0, under);
    // Water takes the red first, and glows a little of its own blue.
    outgoingLight *= exp(-under * vec3(0.036, 0.007, 0.005));
    float deep = 1.0 - exp(-under * 0.045);
    outgoingLight += vec3(0.0, 0.055, 0.075) * light * deep;
  }
}
#include <opaque_fragment>`;

type Compile = MeshStandardMaterial["onBeforeCompile"];

/** Runs `more` after the material's own `onBeforeCompile`. */
function extend(m: MeshStandardMaterial, key: string, more: Compile): void {
  const own = m.onBeforeCompile;
  const ownKey = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (shader, renderer) => {
    own.call(m, shader, renderer);
    more.call(m, shader, renderer);
  };
  m.customProgramCacheKey = () => `${ownKey}-${key}`;
}

/** Tints a material under the water and lets the light dance on it. */
export function addWaterLook(m: MeshStandardMaterial, u: WaterUniforms): void {
  extend(m, "bath", (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBath;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
{
  vec4 bathP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    bathP = instanceMatrix * bathP;
  #endif
  vBath = (modelMatrix * bathP).xyz;
}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>${WATER_PARS}`)
      .replace("#include <opaque_fragment>", WATER_LOOK);
  });
}

export interface PrintUniforms {
  /** 0 her own colours, 1 one colour, 2 rainbow. */
  uPrintMode: { value: number };
  uFilament: { value: Color };
  /** Silky shine (0..1) and glow in the dark (0..1). */
  uSilk: { value: number };
  uGlow: { value: number };
  /** Layers per metre of ship. */
  uLayers: { value: number };
  /** Her height for the rainbow (m). */
  uTall: { value: number };
}

/** Layers up a print as tall as it is long (real ones have more; these are
 *  thick enough to see). */
export const LAYERS_PER_LENGTH = 170;

export function createPrintUniforms(loa: number, tall: number): PrintUniforms {
  return {
    uPrintMode: { value: 0 },
    uFilament: { value: new Color(1, 1, 1) },
    uSilk: { value: 0 },
    uGlow: { value: 0 },
    uLayers: { value: LAYERS_PER_LENGTH / loa },
    uTall: { value: tall },
  };
}

export function setFilament(u: PrintUniforms, f: Filament): void {
  u.uPrintMode.value = f.look === "own" ? 0 : f.look === "rainbow" ? 2 : 1;
  if (f.color !== null) u.uFilament.value.setHex(f.color);
  u.uSilk.value = f.look === "silk" ? 1 : 0;
  u.uGlow.value = f.look === "glow" ? 1 : 0;
}

const PRINT_PARS = /* glsl */ `
uniform float uPrintMode;
uniform vec3 uFilament;
uniform float uSilk;
uniform float uGlow;
uniform float uLayers;
uniform float uTall;
varying vec3 vPrint;
varying vec3 vPrintUp;
vec3 printHue(float h) {
  vec3 c = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return mix(vec3(1.0), c, 0.86);
}
float printGroove = 0.0;`;

/** After the normal is known, before the lights: colour, grooves, sheen. */
const PRINT_LOOK = /* glsl */ `#include <normal_fragment_maps>
{
  vec3 up = normalize(vPrintUp);
  float flatTop = smoothstep(0.86, 0.97, abs(dot(normal, up)));
  // Her sides: one line per layer. Her flat tops: the nozzle's zigzag.
  float layer = vPrint.y * uLayers;
  float weave = (vPrint.x + vPrint.z) * uLayers * 0.36;
  float lw = fwidth(layer);
  float ww = fwidth(weave);
  float lf = 1.0 - smoothstep(0.25, 0.8, lw);
  float wf = 1.0 - smoothstep(0.25, 0.8, ww);
  float lp = fract(layer) - 0.5;
  float wp = fract(weave) - 0.5;
  float side = (1.0 - flatTop) * lf;
  float top = flatTop * wf;
  // Rounded beads of plastic: the normal swings over each one.
  normal = normalize(normal + up * lp * 1.15 * side);
  printGroove = side * smoothstep(0.3, 0.5, abs(lp)) + top * smoothstep(0.32, 0.5, abs(wp)) * 0.7;
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  if (uPrintMode < 0.5) {
    // Her own paint, as bright plastic: lifted and a little stronger.
    vec3 c = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.78));
    float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
    diffuseColor.rgb = clamp(mix(vec3(g), c, 1.45), 0.012, 1.0);
  } else {
    // One plastic: her paint only shades it a little, so she still reads.
    vec3 c = uPrintMode > 1.5
      ? printHue(clamp(vPrint.y / uTall, 0.0, 1.0) * 0.85)
      : uFilament;
    diffuseColor.rgb = c * (0.66 + 0.4 * smoothstep(0.0, 0.55, lum));
  }
  diffuseColor.rgb *= 1.0 - 0.42 * printGroove;
  roughnessFactor = mix(0.44, 0.24, uSilk);
  metalnessFactor = 0.55 * uSilk;
}`;

const PRINT_GLOW = /* glsl */ `#include <emissivemap_fragment>
totalEmissiveRadiance = uGlow * vec3(0.16, 1.0, 0.35) * (1.0 - uDay) * (0.85 - 0.5 * printGroove);`;

/** Turns a ship's material into 3D-printed plastic (with the water's look). */
export function addPrintLook(
  m: MeshStandardMaterial,
  print: PrintUniforms,
  water: WaterUniforms
): void {
  extend(m, "print", (shader) => {
    Object.assign(shader.uniforms, print);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vPrint;\nvarying vec3 vPrintUp;"
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vPrint = position;
#ifdef USE_INSTANCING
  vPrint = (instanceMatrix * vec4(position, 1.0)).xyz;
#endif
vPrintUp = normalMatrix * vec3(0.0, 1.0, 0.0);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>${PRINT_PARS}`)
      .replace("#include <normal_fragment_maps>", PRINT_LOOK)
      .replace("#include <emissivemap_fragment>", PRINT_GLOW);
  });
  addWaterLook(m, water);
}

/**
 * Prints a built ship: every solid material of hers in plastic, her wires
 * and rails (nothing a printer could make) hidden.
 */
export function printShip(
  root: Object3D,
  print: PrintUniforms,
  water: WaterUniforms
): void {
  const done = new Set<unknown>();
  root.traverse((o) => {
    const line = o as Object3D & { isLine?: boolean };
    if (line.isLine) {
      o.visible = false;
      o.userData.isUnprinted = true;
      return;
    }
    const mesh = o as Object3D & {
      isMesh?: boolean;
      material?: MeshStandardMaterial | MeshStandardMaterial[];
    };
    if (!mesh.isMesh || !mesh.material) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    for (const m of Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material]) {
      if (done.has(m) || !m.isMeshStandardMaterial) continue;
      done.add(m);
      addPrintLook(m, print, water);
      m.needsUpdate = true;
    }
  });
}
