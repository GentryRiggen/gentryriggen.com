import {
  AdditiveBlending,
  DoubleSide,
  Color,
  MeshStandardMaterial,
  ShaderMaterial,
  Vector3,
  Vector4,
  type IUniform,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";

/**
 * What every surface shares: the haze, which glows round the sun, and the
 * grain of things close to. One set of numbers for the whole game (there is
 * one engine), filled by whichever world is up.
 */
export const AIR = {
  /** Where the sun is, and its colour in the haze. */
  uAirSun: { value: new Vector3(0, 1, 0) } as IUniform<Vector3>,
  uAirHue: { value: new Color(1, 1, 1) } as IUniform<Color>,
  /** How much the haze round the sun takes its colour. */
  uAirHot: { value: 0 } as IUniform<number>,
  /** noise.ts's picture. */
  uGrain: { value: null } as IUniform<Texture | null>,
  uGrainOn: { value: 0 } as IUniform<number>,
  /** Where her car is, and how wide the hole to see her through is there. */
  uSee: { value: new Vector4(0, 0, 0, 0) } as IUniform<Vector4>,
  /** How much of the way to her it goes. */
  uSeeTo: { value: 0 } as IUniform<number>,
};

/**
 * Whatever comes between the eye and her car goes thin, so that she is never
 * lost behind a signpost; and so does whatever is right in the eye.
 */
export function seeThrough(s: WebGLProgramParametersWithUniforms): void {
  s.uniforms.uSee = AIR.uSee;
  s.uniforms.uSeeTo = AIR.uSeeTo;
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vHere;")
    .replace(
      "#include <project_vertex>",
      "#include <project_vertex>\nvHere = mvPosition.xyz;"
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <fog_pars_fragment>",
      `#include <fog_pars_fragment>
varying vec3 vHere;
uniform vec4 uSee;
uniform float uSeeTo;`
    )
    .replace(
      "#include <clipping_planes_fragment>",
      /* glsl */ `#include <clipping_planes_fragment>
if (uSee.w > 0.0) {
  vec3 her = (viewMatrix * vec4(uSee.xyz, 1.0)).xyz;
  vec3 here = vHere;
  float along = dot(here, her) / dot(her, her);
  float wide = length(here - her * along) / (uSee.w * (0.35 + 0.65 * along));
  float thin = (1.0 - smoothstep(0.62, 1.0, wide)) * (1.0 - smoothstep(uSeeTo - 0.09, uSeeTo, along)) * step(0.0, along);
  float dots = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  thin = max(thin * 0.95, 1.0 - smoothstep(8.0, 17.0, length(here)));
  if (thin > dots) discard;
}`
    );
}

/** The sky's own glow at the horizon (sky.ts has the same), so that hills far
 *  off melt into it. */
export const GLOW = /* glsl */ `
float airGlow(float s, float up) {
  return 0.4 * pow(s, 7.0) * exp(-up * 3.4) + 0.42 * pow(s, 42.0);
}`;

/** How much brighter than its own colour the haze round the sun is. */
export const SUN_GLOW = "1.4";

/** Haze with the sun in it, for any lit material (it needs vViewPosition). */
export function inAir(s: WebGLProgramParametersWithUniforms): void {
  s.uniforms.uAirSun = AIR.uAirSun;
  s.uniforms.uAirHue = AIR.uAirHue;
  s.uniforms.uAirHot = AIR.uAirHot;
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <fog_pars_fragment>",
      `#include <fog_pars_fragment>
uniform vec3 uAirSun;
uniform vec3 uAirHue;
uniform float uAirHot;${GLOW}`
    )
    .replace(
      "#include <fog_fragment>",
      /* glsl */ `#ifdef USE_FOG
{
  vec3 way = normalize(-vViewPosition);
  float s = max(dot(way, (viewMatrix * vec4(uAirSun, 0.0)).xyz), 0.0);
  float far = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uAirHue * ${SUN_GLOW}, airGlow(s, 0.0) * uAirHot), far);
}
#endif`
    );
}

/** Dents and scratches from one height, `h`, in view space. */
export const DENT = /* glsl */ `
vec3 dented(vec3 n, vec3 at, float h, float deep) {
  vec3 sx = dFdx(at), sy = dFdy(at);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 way = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * deep;
  return normalize(max(abs(det), 1e-6) * n - way);
}`;

/**
 * Makes a flat-coloured material a real one: grain and wear, a dark foot
 * where it stands, and metal where the model says so (`shine`, models/kit).
 */
export function worn(
  s: WebGLProgramParametersWithUniforms,
  /** How grainy; how much its foot darkens. */
  { grain, foot }: { grain: number; foot: number }
): void {
  s.uniforms.uGrain = AIR.uGrain;
  s.uniforms.uGrainOn = AIR.uGrainOn;
  s.vertexShader = s.vertexShader
    .replace(
      "#include <common>",
      `#include <common>
attribute float shine;
varying float vShine;
varying vec3 vWorn;
varying vec3 vWornN;`
    )
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
vShine = shine;
vWorn = position;
vWornN = normal;
#ifdef USE_INSTANCING
vWorn *= length(instanceMatrix[0].xyz);
#endif`
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
uniform sampler2D uGrain;
uniform float uGrainOn;
varying float vShine;
varying vec3 vWorn;
varying vec3 vWornN;
float gGrain;
float gSteel;${DENT}`
    )
    .replace(
      "#include <color_fragment>",
      /* glsl */ `#include <color_fragment>
{
  vec3 b = pow(abs(normalize(vWornN)), vec3(4.0));
  b /= b.x + b.y + b.z;
  vec4 g = texture2D(uGrain, vWorn.zy * 0.105) * b.x + texture2D(uGrain, vWorn.xz * 0.105) * b.y + texture2D(uGrain, vWorn.xy * 0.105) * b.z;
  g = mix(vec4(0.5), g, uGrainOn);
  gGrain = g.r * 0.62 + g.b * 0.38;
  gSteel = smoothstep(0.6, 0.9, vShine);
  diffuseColor.rgb *= 1.0 + ${grain.toFixed(2)} * (gGrain - 0.5) * (1.0 - 0.7 * gSteel);
  diffuseColor.rgb *= 1.0 - ${foot.toFixed(2)} * (1.0 - smoothstep(0.0, 1.5, vWorn.y)) * (1.0 - 0.85 * max(0.0, normalize(vWornN).y));
}`
    )
    .replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
roughnessFactor = clamp(mix(roughnessFactor, 0.2, gSteel) + (gGrain - 0.5) * 0.5, 0.05, 1.0);`
    )
    .replace(
      "#include <metalnessmap_fragment>",
      `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 1.0, gSteel);`
    )
    .replace(
      "#include <normal_fragment_maps>",
      `#include <normal_fragment_maps>
normal = dented(normal, -vViewPosition, gGrain, ${(grain * 0.2).toFixed(3)} * (1.0 - smoothstep(18.0, 80.0, length(vViewPosition))) * (1.0 - gSteel));`
    )
    .replace(
      "#include <lights_fragment_maps>",
      `#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
radiance *= 1.0 + 0.5 * gSteel;
#endif`
    );
}

/** Lamps: lit from inside, bright in the middle, with glass over them. */
export function lampMaterial(vertexColors: boolean): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors, roughness: 0.06 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * (0.1 + 1.15 * pow(clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 7.0));
diffuseColor.rgb *= 0.3;`
    );
    inAir(s);
  };
  return m;
}

/** The dark where things stand on the ground: one soft round each. */
export function shadeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
    vertexShader: `varying vec2 vU;
varying float vFar;
void main() {
  vU = uv * 2.0 - 1.0;
  vec4 e = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vFar = -e.z;
  gl_Position = projectionMatrix * e;
}`,
    fragmentShader: `varying vec2 vU;
varying float vFar;
void main() {
  float r = length(vU);
  float a = 0.62 * pow(1.0 - smoothstep(0.1, 1.0, r), 1.4) * (1.0 - smoothstep(160.0, 420.0, vFar));
  if (a < 0.004) discard;
  gl_FragColor = vec4(0.03, 0.022, 0.03, a);
}`,
  });
}

/** A tall soft column of light over something worth driving to. */
export function beamMaterial(color: Color): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: color }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vU;
varying vec3 vN2;
varying vec3 vE;
varying float vFade;
void main() {
  vU = uv;
  vec4 e = modelViewMatrix * vec4(position, 1.0);
  vN2 = normalMatrix * normal;
  vE = -e.xyz;
  // Standing in it, the whole screen would be its colour.
  vFade = smoothstep(16.0, 60.0, distance(cameraPosition.xz, modelMatrix[3].xz));
  gl_Position = projectionMatrix * e;
}`,
    fragmentShader: `uniform vec3 uColor;
uniform float uTime;
varying vec2 vU;
varying vec3 vN2;
varying vec3 vE;
varying float vFade;
void main() {
  float soft = pow(abs(dot(normalize(vN2), normalize(vE))), 1.6);
  float up = pow(1.0 - vU.y, 1.7);
  float run = 0.8 + 0.2 * sin(vU.y * 26.0 - uTime * 3.0);
  gl_FragColor = vec4(uColor * soft * up * run * 0.2 * vFade, 1.0);
  #include <colorspace_fragment>
}`,
  });
}
