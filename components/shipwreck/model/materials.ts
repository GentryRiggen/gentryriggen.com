import {
  Color,
  DoubleSide,
  Vector3,
  LineBasicMaterial,
  MeshStandardMaterial,
  Vector2,
  type Material,
  type Texture,
} from "three";
import { COLORS } from "./buildShip";
import { BOAT_OPEN_GLSL } from "./partGeometry";
import type { DazzleFrame, ShipTextures } from "./textures";
import type { HullBand, HullSweep } from "./titanicRecipe";

/**
 * The model's materials. Few on purpose (every one is at least a draw
 * call): the hull (paint zones drawn in the shader), the painted steel and
 * wood (vertex colours), the planked decks, bronze, the name boards, the
 * lit panes and the lines.
 */

/** Uniforms shared by every lit pane, so the scene drives them all at once. */
export interface LightUniforms {
  /** 0..1, the ship's electric power (the sim's `power`). */
  uPower: { value: number };
  /** 0..1 per deck (spec.decks order: Boat, A, B, C, D, E, F, G, …). */
  uDeckPower: { value: number[] };
  /** Seconds, for flicker. */
  uTime: { value: number };
  /** 0..1: how hard the lights flicker. */
  uFlicker: { value: number };
  /** Brightness of a lit pane (HDR, so it blooms). */
  uIntensity: { value: number };
  /**
   * 0..1, her emergency lights: the panes marked `emergency` (the
   * Concordia's) stay lit at this level whatever `uPower` is (default 0:
   * off; the scene sets her blackout's level). No other ship marks any.
   */
  uEmergency: { value: number };
  /**
   * 0..1, how old her wreck looks (spec R18): 0 everywhere outside the
   * dive (the default), so nothing else changes; the dive sets her site's
   * age. Rust and dark streaks on her plating, silt on the faces that
   * point up (in earth space, so it follows how she lies) and her lit
   * panes off. A uniform, so entering the dive recompiles nothing.
   */
  uWreck: { value: number };
  /** The silt's colour (linear; the dive sets her site's sediment). */
  uWreckSilt: { value: Color };
  /**
   * Encrusting growth in patches over her (linear colour) and how much
   * (0..1): the dive sets them from her site's growth kind (none for a
   * bare wreck). Rusticles are the scene's own mesh.
   */
  uWreckGrowth: { value: Color };
  uWreckGrowthAmount: { value: number };
  /**
   * Where the aged look's noise is measured from (three.js world, the
   * dive sets the wreck's middle), so it stays fine-grained 76 km out.
   */
  uWreckOrigin: { value: Vector3 };
}

/** Room for every ship's decks (the Concordia lists 18). */
export const DECK_SLOTS = 20;

export function createLightUniforms(): LightUniforms {
  return {
    uPower: { value: 1 },
    uDeckPower: { value: new Array(DECK_SLOTS).fill(1) },
    uTime: { value: 0 },
    uFlicker: { value: 0 },
    uIntensity: { value: 5 },
    uEmergency: { value: 0 },
    uWreck: { value: 0 },
    uWreckSilt: { value: new Color(0x6e5c49) },
    uWreckGrowth: { value: new Color(0x9c9070) },
    uWreckGrowthAmount: { value: 0 },
    uWreckOrigin: { value: new Vector3() },
  };
}

/**
 * The aged wreck's GLSL (spec R18): declarations after `#include
 * <common>`, the look after `#include <normal_fragment_maps>` (where the
 * colour, roughness and the shaded normal are known and the lights not
 * yet run): rust, dark streaks, encrusting growth and silt. Everything
 * is inside `if (uWreck > 0.0)`: outside the dive
 * (uWreck 0) the material's output is exactly as before. World position
 * and normal come from the view's (no new varyings).
 */
export const WRECK_GLSL = {
  pars: /* glsl */ `
uniform float uWreck;
uniform vec3 uWreckSilt;
uniform vec3 uWreckGrowth;
uniform float uWreckGrowthAmount;
uniform vec3 uWreckOrigin;
float wreckHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wreckNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(wreckHash(i), wreckHash(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(wreckHash(i + vec3(0.0, 1.0, 0.0)), wreckHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(wreckHash(i + vec3(0.0, 0.0, 1.0)), wreckHash(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(wreckHash(i + vec3(0.0, 1.0, 1.0)), wreckHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}`,
  look: /* glsl */ `
if (uWreck > 0.0) {
  // World, measured from the wreck's middle (three.js axes: y up).
  vec3 wp = (vec4(-vViewPosition, 0.0) * viewMatrix).xyz + (cameraPosition - uWreckOrigin);
  vec3 wn = inverseTransformDirection(normal, viewMatrix);
  float n1 = wreckNoise(wp * 0.45);
  float n2 = wreckNoise(wp * vec3(2.4, 0.3, 2.4));
  float n3 = wreckNoise(wp * 1.9 + 7.0);
  // Rust comes with the years: none on a young wreck, patches, then most of her.
  float rustAge = smoothstep(0.15, 0.9, uWreck);
  float rust = rustAge * smoothstep(0.3, 0.7, n1 + 0.3 * rustAge);
  vec3 rustCol = mix(vec3(0.1, 0.032, 0.011), vec3(0.33, 0.11, 0.034), n3);
  diffuseColor.rgb = mix(diffuseColor.rgb, rustCol, rust * 0.9);
  // Dark streaks running down her sides.
  float streak = rustAge * smoothstep(0.62, 0.92, n2) * (1.0 - abs(wn.y));
  diffuseColor.rgb *= 1.0 - 0.5 * streak;
  // Encrusting growth in patches (her site's kind; none on a bare wreck).
  float n4 = wreckNoise(wp * 0.8 + 13.0);
  float growth = uWreckGrowthAmount * smoothstep(0.5, 0.78, n4);
  diffuseColor.rgb = mix(diffuseColor.rgb, uWreckGrowth * (0.75 + 0.5 * n3), growth);
  // Silt in drifts on the faces that point up, however she lies: never
  // all of her, so a pale floor's silt does not wash her out.
  float drift = wreckNoise(wp * 0.3 + 29.0);
  float up = smoothstep(0.3, 0.85, wn.y) * smoothstep(0.35, 0.7, drift);
  float silt = up * clamp(uWreck * 0.85, 0.0, 0.7);
  diffuseColor.rgb = mix(diffuseColor.rgb, uWreckSilt, silt);
  roughnessFactor = mix(roughnessFactor, 0.95, clamp(max(rust, silt), 0.0, 1.0));
}`,
};

/**
 * Adds the aged wreck (`WRECK_GLSL`) to a lit material, after whatever its
 * own `onBeforeCompile` does, on the shared `light` uniforms. Its program
 * key gains "-wreck" (the old key kept), so it compiles once, with the
 * ship, never on the way into a dive.
 */
export function addWreckLook(
  m: MeshStandardMaterial,
  light: LightUniforms,
  key: string
): void {
  const own = m.onBeforeCompile;
  const ownKey = m.customProgramCacheKey;
  const hasOwnKey = Object.prototype.hasOwnProperty.call(
    m,
    "customProgramCacheKey"
  );
  m.onBeforeCompile = (shader, renderer) => {
    own.call(m, shader, renderer);
    Object.assign(shader.uniforms, {
      uWreck: light.uWreck,
      uWreckSilt: light.uWreckSilt,
      uWreckGrowth: light.uWreckGrowth,
      uWreckGrowthAmount: light.uWreckGrowthAmount,
      uWreckOrigin: light.uWreckOrigin,
    });
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>${WRECK_GLSL.pars}`)
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>${WRECK_GLSL.look}`
      );
  };
  m.customProgramCacheKey = () => `${hasOwnKey ? ownKey.call(m) : key}-wreck`;
}

export interface ShipMaterials {
  hull: MeshStandardMaterial;
  paint: MeshStandardMaterial;
  deck: MeshStandardMaterial;
  bronze: MeshStandardMaterial;
  decal: MeshStandardMaterial;
  pane: MeshStandardMaterial;
  lines: LineBasicMaterial;
  /** Dazzle-painted walls, when the hull paint has dazzle. */
  dazzle?: MeshStandardMaterial;
  light: LightUniforms;
  /**
   * Repaints the hull (a livery: its colours, lines and relief, and the
   * dazzle on or off when the materials were made with one). Uniforms
   * only: no shader is recompiled.
   */
  setHullPaint(paint: HullPaint): void;
  dispose(): void;
}

function linear(hex: number): Color {
  return new Color().setHex(hex);
}

/**
 * Hull paint by height, so the lines are crisp at any mesh density: red
 * antifouling below the load waterline, a white boot-top, black topsides,
 * the gilt line under the sheer. Inside faces (seen through the break) are
 * dark rust. With `dazzle`, the topsides are the dazzle texture instead.
 */
export interface HullPaint {
  /** The paint line (top of the red antifouling) above the keel, m. */
  loadWaterline: number;
  /** Height of the white boot-top above it, m. */
  bootTop: number;
  /** The line just under the sheer, or null (sRGB hex). */
  sheerLine: number | null;
  /**
   * Topsides and bottom colours (default the liners' black over red
   * antifouling) and the plating's relief (default 1).
   */
  topsides?: number;
  bottom?: number;
  relief?: number;
  /** The boot-top's colour (default white). */
  boot?: number;
  /**
   * Dazzle over the topsides (the Carpathia's): `texture` from
   * `acquireDazzleTexture`, mapped by `frame` (port half over starboard).
   */
  dazzle?: { texture: Texture; frame: DazzleFrame };
  /**
   * With `dazzle`: whether it shows (default true). A ship with a dazzle
   * livery and a plain one is built with the dazzle and switches it.
   */
  dazzleOn?: boolean;
  /**
   * A hospital ship's band and crosses (`HullBand`), with the sheer's
   * height amidships (the band follows the sheer from there).
   */
  band?: HullBand & { sheer0: number };
  /**
   * The boot-top rising into a wave at her bow (the Icon of the Seas's
   * own paint, `HullSweep`): built into the shader when her default paint
   * has it, switched off by a paint without it.
   */
  sweep?: HullSweep;
  /**
   * Planking (the Vasa's, `ShipPaint.hull.strakes`): strakes this wide
   * (m) following the sheer, built into the shader when her default paint
   * has it. Missing: none.
   */
  strakes?: number;
}

/**
 * The sweep's rule (the hull shader, with a sweep): from `uSweep.x` (its
 * after end) forward, the boot-top's upper edge rises by `uSweep.z` times
 * the square of how far forward it is (`uSweep.y` is 1 / its length, so
 * no division here), in `uSweepColor` (aft of `uSweep.x` the boot-top
 * keeps its own colour); over it a line `uSweep.w` wide at
 * the stem (as wide as it is far forward), half its width above, in
 * `uSweepLine`. `uSweep.z` 0: off. No pow or sqrt (1.8.2's lesson).
 */
export const HULL_SWEEP_GLSL = `
  {
    float sx = clamp((vShip.x - uSweep.x) * uSweep.y, 0.0, 1.0);
    float on = step(0.001, uSweep.z) * step(uSweep.x, vShip.x);
    float top = uLoadWL + uBootTop + uSweep.z * sx * sx;
    float wave = on * smoothstep(uLoadWL - aa, uLoadWL + aa, z) *
      (1.0 - smoothstep(top - aa, top + aa, z));
    float lw = uSweep.w * sx;
    float lo = top + 0.5 * lw;
    float crest = on * step(0.001, lw) *
      smoothstep(lo - aa, lo + aa, z) *
      (1.0 - smoothstep(lo + lw - aa, lo + lw + aa, z));
    paint = mix(paint, uSweepColor, wave);
    paint = mix(paint, uSweepLine, crest);
  }`;

/**
 * The GLSL that reads the dazzle at a point in the ship (three.js axes:
 * x forward, y up, z to starboard): the port half of the texture for the
 * port side, the starboard half for the other.
 */
const DAZZLE_GLSL = `
uniform sampler2D uDazzle;
uniform vec3 uDazzleFrame;
uniform float uDazzleOn;
vec3 dazzleAt(vec3 p) {
  float u = (p.x - uDazzleFrame.x) / uDazzleFrame.y;
  float v = clamp(p.y / uDazzleFrame.z, 0.01, 0.99) * 0.5;
  // Port (ship y > 0) is three.js z < 0: the texture's upper half.
  v += p.z < 0.0 ? 0.5 : 0.0;
  // The texture holds sRGB bytes (raw): decode them to linear here.
  vec3 c = texture2D(uDazzle, vec2(u, v)).rgb;
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}`;

function dazzleUniforms(
  d: NonNullable<HullPaint["dazzle"]>,
  on: { value: number }
) {
  return {
    uDazzle: { value: d.texture },
    uDazzleFrame: {
      value: new Vector3(d.frame.x0, d.frame.length, d.frame.height),
    },
    uDazzleOn: on,
  };
}

/** Room for the band's crosses in the shader. */
const MAX_CROSSES = 4;

/** The Titanic's. */
export const TITANIC_HULL_PAINT: HullPaint = {
  loadWaterline: 10.54,
  bootTop: 0.2,
  sheerLine: 0xc9a03a,
};

/** The hull shader's paint uniforms' values for `paint`. */
function hullValues(paint: HullPaint) {
  const topsides = paint.topsides ?? 0x121315;
  return {
    uLoadWL: paint.loadWaterline,
    uBootTop: paint.bootTop,
    uRed: linear(paint.bottom ?? 0x6a2419),
    // No boot-top: its line is the topsides' colour, not a white hairline.
    uBoot: linear(paint.bootTop > 0 ? (paint.boot ?? 0xd8d4c8) : topsides),
    uBlack: linear(topsides),
    // No sheer line: paint it the topsides' colour.
    uGold: linear(paint.sheerLine ?? topsides),
  };
}

/** The sweep's uniforms' values (`HULL_SWEEP_GLSL`): all 0 for none. */
function sweepValues(sweep: HullSweep | undefined) {
  return {
    uSweep: sweep
      ? [
          sweep.fromX,
          1 / Math.max(1, sweep.toX - sweep.fromX),
          sweep.rise,
          sweep.line?.width ?? 0,
        ]
      : [0, 0, 0, 0],
    uSweepColor: linear(sweep?.color ?? 0),
    uSweepLine: linear(sweep?.line?.color ?? 0),
  };
}

function hullMaterial(
  tex: ShipTextures,
  rivets: boolean,
  paint: HullPaint,
  dazzleOn: { value: number }
): { m: MeshStandardMaterial; set(paint: HullPaint): void } {
  const m = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.05,
    side: DoubleSide,
    map: tex.weathering,
    normalMap: rivets ? tex.plateNormal : null,
    normalScale: new Vector2(
      0.55 * (paint.relief ?? 1),
      0.55 * (paint.relief ?? 1)
    ),
  });
  // The weathering spans the whole hull (uv1); the plates tile (uv).
  tex.weathering.channel = 1;
  tex.plateNormal.channel = 0;
  const v = hullValues(paint);
  const uniforms = {
    uLoadWL: { value: v.uLoadWL },
    uBootTop: { value: v.uBootTop },
    uRed: { value: v.uRed },
    uBoot: { value: v.uBoot },
    uBlack: { value: v.uBlack },
    uGold: { value: v.uGold },
    ...(paint.dazzle ? dazzleUniforms(paint.dazzle, dazzleOn) : {}),
  };
  const dazzled = paint.dazzle !== undefined;
  const swept = paint.sweep !== undefined;
  const sw = sweepValues(paint.sweep);
  const sweepUniforms = swept
    ? {
        uSweep: { value: sw.uSweep },
        uSweepColor: { value: sw.uSweepColor },
        uSweepLine: { value: sw.uSweepLine },
      }
    : null;
  const straked = paint.strakes !== undefined;
  const strakeUniforms = straked
    ? { uStrake: { value: paint.strakes ?? 0.4 } }
    : null;
  // Each strake a little lighter or darker than the next (a hash of its
  // number), a dark seam between; faded out where the strakes are finer
  // than the pixels, so far off she is plain wood.
  const strakeGlsl = straked
    ? `
  {
    float pq = (vSheer - z) / uStrake;
    float w = fwidth(pq);
    float fade = 1.0 - smoothstep(0.15, 0.45, w);
    float d = 0.5 - abs(fract(pq) - 0.5);
    float seam = 1.0 - smoothstep(0.05, 0.05 + w + 1e-4, d);
    float tone = fract(sin(floor(pq) * 12.9898) * 43758.5453);
    paint *= mix(1.0, (0.9 + 0.16 * tone) * (1.0 - 0.45 * seam), fade);
  }`
    : "";
  const band = paint.band;
  const bandUniforms = band && {
    uGreen: { value: linear(band.color) },
    uCrossRed: { value: linear(band.crossColor) },
    // Middle amidships, sheer amidships, how much of it, half height.
    uBand: {
      value: [band.z, band.sheer0, band.follow, band.height / 2],
    },
    // Half size, half arm, half gap, count.
    uCross: {
      value: [
        band.crossSize / 2,
        band.crossArm / 2,
        band.gap / 2,
        Math.min(MAX_CROSSES, band.crosses.length),
      ],
    },
    uCrossX: {
      value: Array.from(
        { length: MAX_CROSSES },
        (_, i) => band.crosses[i] ?? 1e6
      ),
    },
  };
  // The same rule as `bandPaintAt` (britannicRecipe.ts), antialiased.
  const bandGlsl = band
    ? `
  {
    float zc = uBand.x + uBand.z * (vSheer - uBand.y);
    float dz = abs(z - zc);
    float ax = fwidth(vShip.x) * 0.75 + 1e-4;
    float onCross = 0.0;
    float inGap = 0.0;
    for (int i = 0; i < ${MAX_CROSSES}; i++) {
      if (float(i) >= uCross.w) break;
      float dx = abs(vShip.x - uCrossX[i]);
      float upright = (1.0 - smoothstep(uCross.y - ax, uCross.y + ax, dx)) *
        (1.0 - smoothstep(uCross.x - aa, uCross.x + aa, dz));
      float bar = (1.0 - smoothstep(uCross.y - aa, uCross.y + aa, dz)) *
        (1.0 - smoothstep(uCross.x - ax, uCross.x + ax, dx));
      onCross = max(onCross, max(upright, bar));
      inGap = max(inGap, 1.0 - smoothstep(uCross.z - ax, uCross.z + ax, dx));
    }
    float green = (1.0 - smoothstep(uBand.w - aa, uBand.w + aa, dz)) *
      (1.0 - inGap);
    paint = mix(paint, uGreen, green);
    paint = mix(paint, uCrossRed, onCross);
  }`
    : "";
  m.onBeforeCompile = (shader) => {
    Object.assign(
      shader.uniforms,
      uniforms,
      bandUniforms ?? {},
      sweepUniforms ?? {},
      strakeUniforms ?? {}
    );
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aSheer;\nvarying vec3 vShip;\nvarying float vSheer;"
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvShip = position;\nvSheer = aSheer;"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uLoadWL;
uniform float uBootTop;
uniform vec3 uRed;
uniform vec3 uBoot;
uniform vec3 uBlack;
uniform vec3 uGold;${straked ? "\nuniform float uStrake;" : ""}${
          band
            ? `
uniform vec3 uGreen;
uniform vec3 uCrossRed;
uniform vec4 uBand;
uniform vec4 uCross;
uniform float uCrossX[${MAX_CROSSES}];`
            : ""
        }${
          swept
            ? `
uniform vec4 uSweep;
uniform vec3 uSweepColor;
uniform vec3 uSweepLine;`
            : ""
        }
varying vec3 vShip;
varying float vSheer;
float hullGlossy = 0.0;${dazzled ? DAZZLE_GLSL : ""}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  float z = vShip.y;
  float aa = fwidth(z) * 0.75 + 1e-4;
  vec3 paint = ${dazzled ? "mix(uBlack, dazzleAt(vShip), uDazzleOn)" : "uBlack"};
  hullGlossy = 1.0;
  float red = 1.0 - smoothstep(uLoadWL - aa, uLoadWL + aa, z);
  float boot = smoothstep(uLoadWL - aa, uLoadWL + aa, z) *
    (1.0 - smoothstep(uLoadWL + uBootTop - aa, uLoadWL + uBootTop + aa, z));
  float gold = smoothstep(vSheer - 0.25 - aa, vSheer - 0.25 + aa, z) *
    (1.0 - smoothstep(vSheer - 0.1 - aa, vSheer - 0.1 + aa, z));
  paint = mix(paint, uRed, red);
  paint = mix(paint, uBoot, boot);${swept ? HULL_SWEEP_GLSL : ""}
  paint = mix(paint, uGold, gold);${bandGlsl}${strakeGlsl}
  hullGlossy = 1.0 - red;
  if (!gl_FrontFacing) { paint = vec3(0.012, 0.009, 0.007); hullGlossy = 0.0; }
  diffuseColor.rgb *= paint;
}`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = mix(0.85, ${straked ? "0.74" : "0.48"}, hullGlossy);`
      );
  };
  m.customProgramCacheKey = () =>
    `shipwreck-hull-${rivets ? 1 : 0}${dazzled ? "-dazzle" : ""}${band ? "-band" : ""}${swept ? "-sweep" : ""}${straked ? "-strakes" : ""}`;
  // The shader reads these objects every frame (tests read them too).
  m.userData.hullUniforms = {
    ...uniforms,
    ...bandUniforms,
    ...sweepUniforms,
    ...strakeUniforms,
  };
  return {
    m,
    set(next) {
      const n = hullValues(next);
      uniforms.uLoadWL.value = n.uLoadWL;
      uniforms.uBootTop.value = n.uBootTop;
      uniforms.uRed.value.copy(n.uRed);
      uniforms.uBoot.value.copy(n.uBoot);
      uniforms.uBlack.value.copy(n.uBlack);
      uniforms.uGold.value.copy(n.uGold);
      const r = 0.55 * (next.relief ?? 1);
      m.normalScale.set(r, r);
      dazzleOn.value = next.dazzle && next.dazzleOn !== false ? 1 : 0;
      if (bandUniforms) setBand(bandUniforms, next.band);
      if (strakeUniforms && next.strakes !== undefined)
        strakeUniforms.uStrake.value = next.strakes;
      if (sweepUniforms) {
        const v = sweepValues(next.sweep);
        sweepUniforms.uSweep.value = v.uSweep;
        sweepUniforms.uSweepColor.value.copy(v.uSweepColor);
        sweepUniforms.uSweepLine.value.copy(v.uSweepLine);
      }
    },
  };
}

/**
 * Painted steel in dazzle (the houses' walls): the vertex colour (white,
 * or a shade inside a promenade) times the dazzle at the point, so the
 * shapes run on from the hull across the houses unbroken.
 */
function dazzleMaterial(
  d: NonNullable<HullPaint["dazzle"]>,
  on: { value: number }
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0,
  });
  const uniforms = dazzleUniforms(d, on);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vShip;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvShip = position;"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vShip;${DAZZLE_GLSL}`
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), dazzleAt(vShip), uDazzleOn);"
      );
  };
  m.customProgramCacheKey = () => "shipwreck-dazzle";
  return m;
}

/**
 * Where a coloured pane (`LightSpot.tint`) trades its warm bulb for its own
 * colour, by `uPower`: none at or under the first (the scene's day trickle,
 * `DAY_LIGHTS`, so her day look is unchanged), all from the second.
 */
export const PANE_TINT_POWER = [0.05, 0.15] as const;

/**
 * Glass panes lit from inside: dark glass by day; at night each pane glows
 * a warm 2,500–3,000 K, a little different pane to pane, some left dark,
 * dimming with `uPower` and each deck's `uDeckPower`, flickering together
 * by circuit when `uFlicker` rises. A tinted pane (`aTint.a` 1: the
 * AquaDome's) glows its own colour at night instead; every other pane's
 * `aTint` is white and 0, so its colour is exactly the warm bulb's.
 */
function paneMaterial(light: LightUniforms): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.18,
    metalness: 0.45,
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute float aDeck;
attribute float aSeed;
attribute float aGlass;
attribute float aEmergency;
attribute vec4 aTint;
uniform float uPower;
uniform float uEmergency;
uniform float uWreck;
uniform float uDeckPower[${DECK_SLOTS}];
uniform float uTime;
uniform float uFlicker;
varying float vLight;
varying vec3 vWarm;
float paneHash(float n) { return fract(sin(n) * 43758.5453123); }`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
{
  int d = int(aDeck + 0.5);
  float deckPower = uDeckPower[d];
  float on = step(0.12, fract(aSeed * 7.13 + 0.11));
  // Circuits (a deck's run of cabins) flicker together.
  float circuit = aDeck * 17.0 + floor(aSeed * 4.0);
  float tick = floor(uTime * 11.0);
  float dip = step(0.55, paneHash(circuit * 3.1 + tick * 0.73));
  float flick = 1.0 - uFlicker * dip * (0.6 + 0.4 * paneHash(tick + circuit));
  vLight = aGlass * uPower * deckPower * on * flick * (0.7 + 0.6 * fract(aSeed * 13.7));
  // Her emergency lights: on whatever the power, at their own dim level.
  vLight = max(vLight, aGlass * aEmergency * uEmergency * deckPower * 0.55);
  // Her wreck (the dive): every pane dark.
  if (uWreck > 0.0) vLight = 0.0;
  vec3 warm = mix(vec3(1.0, 0.36, 0.09), vec3(1.0, 0.52, 0.2), fract(aSeed * 3.71));
  // Her coloured night lights: the warm bulb by day, her colour at night.
  float tinted = aTint.a * smoothstep(${PANE_TINT_POWER[0].toFixed(2)}, ${PANE_TINT_POWER[1].toFixed(2)}, uPower);
  vWarm = mix(warm, aTint.rgb, tinted);
}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uIntensity;\nvarying float vLight;\nvarying vec3 vWarm;"
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
totalEmissiveRadiance += vWarm * vLight * uIntensity;
diffuseColor.rgb = mix(diffuseColor.rgb, vWarm * 0.4, clamp(vLight, 0.0, 1.0));`
      );
  };
  m.customProgramCacheKey = () => "shipwreck-pane";
  return m;
}

export function createShipMaterials(
  tex: ShipTextures,
  options: {
    rivets: boolean;
    hull?: HullPaint;
    /** Painted letters (not gilt): the name boards are not metallic. */
    paintedNames?: boolean;
  }
): ShipMaterials {
  const light = createLightUniforms();
  // The dazzle's switch, shared by the hull and the dazzle walls.
  const dazzleOn = {
    value: options.hull?.dazzle && options.hull.dazzleOn !== false ? 1 : 0,
  };
  const hullPaint = hullMaterial(
    tex,
    options.rivets,
    options.hull ?? TITANIC_HULL_PAINT,
    dazzleOn
  );
  const hull = hullPaint.m;
  const paint = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0,
  });
  // Her lifeboats' lids open for the people in them (`BoatControls.open`).
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>${BOAT_OPEN_GLSL.pars}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>${BOAT_OPEN_GLSL.position}`
      )
      .replace(
        "#include <color_vertex>",
        `#include <color_vertex>${BOAT_OPEN_GLSL.color}`
      );
  };
  const deck = new MeshStandardMaterial({
    vertexColors: true,
    map: tex.planks,
    roughness: 0.88,
    metalness: 0,
  });
  const bronze = new MeshStandardMaterial({
    color: COLORS.brass,
    metalness: 0.9,
    roughness: 0.32,
    side: DoubleSide,
  });
  const decal = new MeshStandardMaterial({
    map: tex.names,
    transparent: true,
    alphaTest: 0.35,
    roughness: options.paintedNames ? 0.7 : 0.4,
    metalness: options.paintedNames ? 0.05 : 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    depthWrite: false,
  });
  const pane = paneMaterial(light);
  // Her wreck's age on everything painted, planked and glazed (R18).
  addWreckLook(hull, light, "shipwreck-hull");
  addWreckLook(paint, light, "shipwreck-paint");
  addWreckLook(deck, light, "shipwreck-deck");
  addWreckLook(pane, light, "shipwreck-pane");
  const lines = new LineBasicMaterial({ vertexColors: true });
  const all: Material[] = [hull, paint, deck, bronze, decal, pane, lines];
  const dazzle = options.hull?.dazzle
    ? dazzleMaterial(options.hull.dazzle, dazzleOn)
    : undefined;
  if (dazzle) {
    addWreckLook(dazzle, light, "shipwreck-dazzle");
    all.push(dazzle);
  }
  return {
    hull,
    paint,
    deck,
    bronze,
    decal,
    pane,
    lines,
    ...(dazzle ? { dazzle } : {}),
    light,
    setHullPaint: hullPaint.set,
    dispose() {
      for (const m of all) m.dispose();
    },
  };
}

/**
 * A hospital ship's band and crosses onto a hull built with one (`band`
 * missing: taken off, as a liner). The same rules as `hullMaterial`.
 */
function setBand(
  u: {
    uGreen: { value: Color };
    uCrossRed: { value: Color };
    uBand: { value: number[] };
    uCross: { value: number[] };
    uCrossX: { value: number[] };
  },
  band: HullPaint["band"]
): void {
  if (!band) {
    // No band: none of it is ever nearer than a negative half height, and
    // no crosses.
    u.uBand.value = [0, 0, 0, -1];
    u.uCross.value = [0, 0, 0, 0];
    return;
  }
  u.uGreen.value.copy(linear(band.color));
  u.uCrossRed.value.copy(linear(band.crossColor));
  u.uBand.value = [band.z, band.sheer0, band.follow, band.height / 2];
  u.uCross.value = [
    band.crossSize / 2,
    band.crossArm / 2,
    band.gap / 2,
    Math.min(MAX_CROSSES, band.crosses.length),
  ];
  u.uCrossX.value = Array.from(
    { length: MAX_CROSSES },
    (_, i) => band.crosses[i] ?? 1e6
  );
}
