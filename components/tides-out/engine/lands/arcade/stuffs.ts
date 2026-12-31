import {
  BackSide,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  ShaderMaterial,
  SphereGeometry,
  type IUniform,
} from "three";
import { CABINETS, HUES } from "@/lib/tides-out/lands/arcade/place";
import type { Backdrop } from "../types";

/** Black glass, light in the cracks, and a sky with square stars in it. */

type Uniforms = Record<string, IUniform>;
/** A stuff with its colour and its own light worked out from where it is:
 *  `code` sets `c` and `lit`, from `vAt` and `vUpw`. */
export function lit(
  uniforms: Uniforms,
  declare: string,
  code: string,
  { rough = 0.4, vertex = "", hasColor = false } = {}
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    roughness: rough,
    vertexColors: hasColor,
  });
  m.customProgramCacheKey = () => `arcade${declare}${code}${vertex}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vAt;\nvarying vec3 vUpw;\nvarying vec3 vOwn;\nvarying vec3 vBig;"
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vec4 at0 = vec4(position, 1.0);
vUpw = normal;
vOwn = position;
vBig = vec3(1.0);
#ifdef USE_INSTANCING
at0 = instanceMatrix * at0;
vBig = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
#endif
vAt = (modelMatrix * at0).xyz;
${vertex}`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vAt;
varying vec3 vUpw;
varying vec3 vOwn;
varying vec3 vBig;
vec3 litC;
${declare}
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// A line every whole number, w wide, no thinner than the screen can show.
float lines(float x, float w) {
  float f = max(fwidth(x), 1e-5);
  float d = abs(fract(x - 0.5) - 0.5);
  float k = min(1.0, w / f);
  return (1.0 - smoothstep(w * 0.5, w * 0.5 + f * 1.2, d)) * mix(0.35, 1.0, k);
}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec3 c = diffuseColor.rgb;
  vec3 lit = vec3(0.0);
  ${code}
  diffuseColor.rgb = c;
  litC = lit;
}`
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += litC;"
      );
  };
  return m;
}

/** What tells the lights the time: one for all of them. */
export const CLOCK = { value: 0 };

/** The place's floor: a grid, a slow wave of light out of the middle, and a
 *  pool of colour in front of each cabinet. */
export const glassFloor = () =>
  lit(
    {
      uTime: CLOCK,
      uPool: {
        value: CABINETS.flatMap((c) => [
          c.x + Math.cos(c.yaw) * 17,
          c.z + Math.sin(c.yaw) * 17,
        ]),
      },
      uHue: { value: HUES.map((h) => new Color(h)) },
      uFree: FREE,
    },
    "uniform float uTime;\nuniform float uPool[12];\nuniform vec3 uHue[6];\nuniform float uFree;",
    /* glsl */ `
  vec2 p = vAt.xz;
  float far = length(p);
  vec2 cell = floor(p / 10.0);
  float tile = hash2(cell);
  c = vec3(0.008, 0.01, 0.028) + vec3(0.01, 0.012, 0.03) * step(0.5, tile);
  float g = max(lines(p.x / 10.0, 0.032), lines(p.y / 10.0, 0.032));
  float soft = max(lines(p.x / 10.0, 0.2), lines(p.y / 10.0, 0.2));
  vec3 near = mix(vec3(0.0, 0.5, 1.0), vec3(1.0, 0.1, 0.62), smoothstep(30.0, 150.0, far));
  float wave = exp(-pow((far - mod(uTime * 34.0, 300.0)) / 11.0, 2.0));
  vec3 hue = mix(near, 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + far * 0.012 - uTime * 0.5)), uFree);
  lit += hue * g * (0.75 + 1.5 * wave) + hue * soft * (0.035 + 0.2 * wave);
  // One square in forty lights up for a bit.
  float on = step(0.975, hash2(cell + floor(uTime * 0.7 + tile * 9.0)));
  lit += hue * on * 0.1;
  for (int i = 0; i < 6; i++) {
    float d = length(p - vec2(uPool[i * 2], uPool[i * 2 + 1]));
    lit += uHue[i] * 0.22 * exp(-d * d / 260.0);
  }
  float out2 = 1.0 - smoothstep(190.0, 255.0, far);
  lit *= out2;`,
    { rough: 0.26 }
  );
/** 1 once the old machine has been thumped. */
export const FREE = { value: 0 };

const color = (hex: number) => ({ value: new Color(hex) });
/** A level's own ground: `x0`, `z0` is its near corner. */
export const matStuff = (
  kind: "road" | "lawn" | "grid",
  hue: number,
  x0: number,
  z0: number
) =>
  lit(
    {
      uTime: CLOCK,
      uLine: color(hue),
      uFrom: { value: [x0, z0] },
    },
    "uniform float uTime;\nuniform vec3 uLine;\nuniform vec2 uFrom;",
    kind === "grid"
      ? /* glsl */ `
  vec2 p = (vAt.xz - uFrom) / 11.5;
  c = vec3(0.012, 0.014, 0.04) * (0.7 + 0.6 * mod(floor(p.x) + floor(p.y), 2.0));
  float g = max(lines(p.x, 0.02), lines(p.y, 0.02));
  lit += uLine * g * 0.34;`
      : kind === "road"
        ? /* glsl */ `
  vec2 p = vAt.xz - uFrom;
  float bit = hash2(floor(p / 1.4));
  c = vec3(0.02, 0.022, 0.05) * (0.8 + 0.7 * step(0.72, bit));
  float lane = p.x / 12.5;
  float dash = step(0.5, fract(p.y / 13.0));
  float inside = step(0.3, lane) * step(lane, floor(lane + 0.5) + 0.2);
  float line = lines(lane, 0.07);
  float isEdge = 1.0 - step(0.5, floor(lane + 0.5)) ;
  lit += uLine * line * mix(dash, 1.0, isEdge) * 0.75;`
        : /* glsl */ `
  vec2 p = floor((vAt.xz - uFrom) / 1.9);
  float bit = hash2(p);
  float big = hash2(floor(p / 4.0));
  c = mix(vec3(0.02, 0.2, 0.09), vec3(0.03, 0.32, 0.12), step(0.5, big));
  c *= 0.86 + 0.3 * step(0.7, bit);
  c = mix(c, vec3(0.9, 0.95, 1.0), step(0.988, bit));
  c = mix(c, vec3(1.0, 0.24, 0.5), step(0.994, bit));`,
    { rough: kind === "lawn" ? 0.8 : 0.32 }
  );

/** The sides of boxes: in courses, like bricks. */
export const boxStuff = () =>
  lit(
    { uTime: CLOCK },
    "uniform float uTime;",
    /* glsl */ `
  vec3 q = vAt / 2.875;
  vec2 p = vUpw.y > 0.5 ? q.xz : abs(vUpw.x) > 0.5 ? q.zy : q.xy;
  p.x += 0.5 * mod(floor(p.y), 2.0);
  float bit = hash2(floor(p));
  float gap = max(lines(p.x, 0.09), lines(p.y, 0.09));
  c *= (0.8 + 0.42 * bit) * (1.0 - 0.45 * gap);`,
    { hasColor: true, rough: 0.5 }
  );

/** The hills: every block with a line of light round it. */
export const hillStuff = () =>
  lit(
    { uTime: CLOCK, uFree: FREE },
    "uniform float uTime;\nuniform float uFree;",
    /* glsl */ `
  vec3 e = (0.5 - abs(vOwn)) * vBig;
  // The two of them that lie along the face.
  float a = min(max(e.x, e.y), min(max(e.y, e.z), max(e.x, e.z)));
  float w = max(0.24, fwidth(a) * 1.1);
  float rim = 1.0 - smoothstep(w * 0.6, w * 1.5, a);
  float up = clamp(vAt.y / 62.0, 0.0, 1.0);
  c = mix(vec3(0.02, 0.022, 0.075), vec3(0.075, 0.035, 0.17), up);
  if (vUpw.y > 0.5) c *= 1.7;
  vec3 hue = mix(vec3(0.0, 0.42, 1.0), vec3(1.0, 0.12, 0.6), up);
  hue = mix(hue, 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + up - uTime * 0.4)), uFree);
  lit += hue * rim * (vUpw.y > 0.5 ? 0.75 : 0.3);`,
    { rough: 0.5 }
  );

/** Black at the top and hot at the bottom; the sun is made of squares, and
 *  comes in slices. */
export function sky(): Backdrop {
  const root = new Group();
  const m = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uFree: FREE },
    vertexShader: `varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime;
uniform float uFree;
varying vec3 vP;
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vP);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.z, d.x);
  // Squares, all of it.
  float s = 0.0155;
  vec2 cell = floor(vec2(az, el) / s);
  vec2 q = (cell + 0.5) * s;
  float up = max(0.0, q.y);
  vec3 c = mix(vec3(0.2, 0.015, 0.2), vec3(0.03, 0.012, 0.1), smoothstep(0.0, 0.24, up));
  c = mix(c, vec3(0.006, 0.006, 0.026), smoothstep(0.16, 0.6, up));
  c += vec3(1.0, 0.2, 0.42) * 0.5 * exp(-up * 24.0);
  // Stars, and one or two that are bigger than they ought to be.
  vec2 fine = floor(vec2(az * cos(el), el) / 0.0052);
  float r = hash2(fine);
  float tw = 0.55 + 0.45 * sin(uTime * (1.0 + 3.0 * fract(r * 77.0)) + r * 900.0);
  c += vec3(0.85, 0.92, 1.0) * step(0.9962, r) * tw * smoothstep(0.12, 0.42, up);
  vec2 wide = floor(vec2(az, el) / 0.0125);
  float r2 = hash2(wide + 7.0);
  c += mix(vec3(0.2, 0.9, 1.0), vec3(1.0, 0.35, 0.75), step(0.5, fract(r2 * 91.0))) * step(0.9985, r2) * step(0.2, up);
  // The sun.
  vec2 o = q - vec2(0.0, 0.2);
  float far = length(o);
  float in1 = step(far, 0.21);
  float low = clamp((0.41 - q.y) / 0.42, 0.0, 1.0);
  float row = floor(low * 27.0);
  float cut = step(0.42, low) * step(mod(row, 4.0), floor((low - 0.36) * 4.6));
  vec3 hot = mix(vec3(1.7, 1.12, 0.2), vec3(1.55, 0.13, 0.55), smoothstep(0.1, 0.85, low));
  hot = mix(hot, 0.7 + 0.9 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + low - uTime * 0.4)), uFree * 0.8);
  c += vec3(1.0, 0.25, 0.5) * 0.16 * exp(-max(0.0, far - 0.21) * 11.0);
  c = mix(c, hot, in1 * (1.0 - cut));
  if (d.y < 0.0) c = mix(c, vec3(0.006, 0.006, 0.02), smoothstep(0.0, -0.09, d.y));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const dome = new Mesh(new SphereGeometry(2400, 32, 24), m);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  root.add(dome);
  return {
    root,
    update(t, eye) {
      m.uniforms.uTime.value = t;
      root.position.set(eye.x, 0, eye.z);
    },
    dispose() {
      dome.geometry.dispose();
      m.dispose();
    },
  };
}
