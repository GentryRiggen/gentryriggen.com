import {
  Color,
  Matrix4,
  Vector2,
  Vector3,
  Vector4,
  type IUniform,
} from "three";
import type { Look } from "@/lib/floodgate/types";
import { FLOOR, HALF, N } from "@/lib/floodgate/grid";

/** What every shader knows: the ground, the light, the time. */

export const MOST_GOALS = 6;

const PAL = 8;

export function makeShared() {
  const v = <T>(value: T): IUniform<T> => ({ value });
  return {
    uTime: v(0),
    /** 0 with reduced motion: nothing sways. */
    uLively: v(1),
    tH: v<unknown>(null),
    tFirst: v<unknown>(null),
    tM: v<unknown>(null),
    tF: v<unknown>(null),
    tRelief: v<unknown>(null),
    tFoam: v<unknown>(null),
    tNoise: v<unknown>(null),
    tRip: v<unknown>(null),
    tPebble: v<unknown>(null),
    tShade: v<unknown>(null),
    uShadeM: v(new Matrix4()),
    uSun: v(new Vector3(0.5, 0.6, 0.4)),
    uSunC: v(new Color()),
    uSkyA: v(new Color()),
    uBounce: v(new Color()),
    uSkyTop: v(new Color()),
    uSkyLow: v(new Color()),
    uShallow: v(new Color()),
    uDeep: v(new Color()),
    uGrass: v(new Color()),
    uDry: v(new Color()),
    uEarth: v(new Color()),
    uRock: v(new Color()),
    uSand: v(new Color()),
    uPal: v(Array.from({ length: PAL }, () => new Color())),
    /** The finger: where, how wide, how clearly it shows. */
    uRing: v(new Vector4(0, 0, 3, 0)),
    uRingC: v(new Color(1, 1, 1)),
    /** Places still thirsty: x, z, how wide, how much. */
    uGoals: v(
      Array.from({ length: MOST_GOALS }, () => new Vector4(0, 0, 1, 0))
    ),
    /** The valley waking: from where, how far it has got, how strong. */
    uWave: v(new Vector4(0, 0, 0, 0)),
    uPx: v(new Vector2(1, 1)),
  };
}
export type Shared = ReturnType<typeof makeShared>;

/** Paints everything in a valley's own colours. */
export function dress(u: Shared, look: Look): void {
  const flat = Math.cos(look.sunHigh);
  u.uSun.value.set(
    Math.cos(look.sunYaw) * flat,
    Math.sin(look.sunHigh),
    Math.sin(look.sunYaw) * flat
  );
  const sun = u.uSunC.value.set(look.sun);
  // Its colour, not its strength: that is the same in every valley. A lamp in
  // a studio is only a little yellow, or everything it lights turns to mustard.
  const top = Math.max(sun.r, sun.g, sun.b, 0.01);
  sun.multiplyScalar(1 / top).lerp(new Color(1, 0.93, 0.82), 0.45);
  sun.multiplyScalar(
    1.65 / Math.max(0.4, sun.r * 0.3 + sun.g * 0.6 + sun.b * 0.1)
  );
  u.uSkyTop.value.set(look.skyTop);
  u.uSkyLow.value.set(look.skyLow);
  const sky = u.uSkyA.value.set(look.skyTop).lerp(u.uSkyLow.value, 0.22);
  sky.multiplyScalar(
    0.5 / Math.max(0.2, sky.r * 0.3 + sky.g * 0.6 + sky.b * 0.1)
  );
  u.uEarth.value.set(look.earth);
  u.uRock.value.set(look.rock);
  u.uSand.value.set(look.sand);
  u.uGrass.value.set(look.grass);
  u.uDry.value.set(look.dry);
  // Screen colours are stronger than any meadow's.
  const calm = (c: Color, much: number) => {
    const grey = c.r * 0.25 + c.g * 0.65 + c.b * 0.1;
    c.lerp(new Color(grey * 1.08, grey, grey * 0.82), much);
  };
  calm(u.uGrass.value, 0.34);
  calm(u.uDry.value, 0.24);
  u.uDry.value.multiply(new Color(1.07, 0.96, 0.86));
  calm(u.uRock.value, 0.3);
  calm(u.uEarth.value, 0.26);
  // Pale sand in full sun would leave no room for its ripples.
  const { value: sand } = u.uSand;
  calm(sand, 0.1);
  for (const c of [sand, u.uDry.value]) {
    const pale = c.r * 0.25 + c.g * 0.65 + c.b * 0.1;
    c.multiplyScalar(Math.min(1, 0.33 / Math.max(0.05, pale)));
  }
  u.uShallow.value.set(look.shallow);
  u.uDeep.value.set(look.deep);
  u.uBounce.value
    .set(look.earth)
    .lerp(new Color(look.dry), 0.5)
    .multiplyScalar(0.42);
  const pal = u.uPal.value;
  pal[0].copy(u.uEarth.value);
  pal[1].copy(sand);
  pal[2].copy(u.uRock.value);
  pal[3].set(0x4a4643);
  pal[4].copy(u.uEarth.value).multiplyScalar(0.92);
  pal[5].set(0x9b978d);
  pal[6].copy(u.uDry.value);
  pal[7].set(0xa9583a).lerp(u.uRock.value, 0.4);
  calm(pal[7], 0.18);
}

const f = (n: number) => n.toFixed(2);

/** Reading the ground, for vertex and fragment shaders alike. */
export const FIELD = /* glsl */ `
uniform sampler2D tH;
uniform sampler2D tFirst;
uniform sampler2D tM;
uniform sampler2D tF;
uniform float uTime;
#define HALF ${f(HALF)}
#define FLOOR ${f(FLOOR)}
#define CELLS ${N}
vec4 cellH(ivec2 c) { return texelFetch(tH, clamp(c, ivec2(0), ivec2(CELLS - 1)), 0); }
vec2 onMap(vec2 p) { return p / (2.0 * HALF) + 0.5; }
/** Ground, water, lava, silt, smooth between the cells. */
vec4 groundAt(vec2 p) {
  vec2 g = clamp(onMap(p) * float(CELLS) - 0.5, 0.0, float(CELLS) - 1.001);
  ivec2 i = ivec2(floor(g));
  vec2 k = g - vec2(i);
  return mix(
    mix(texelFetch(tH, i, 0), texelFetch(tH, i + ivec2(1, 0), 0), k.x),
    mix(texelFetch(tH, i + ivec2(0, 1), 0), texelFetch(tH, i + ivec2(1, 1), 0), k.x),
    k.y);
}
vec2 flowAt(vec2 p) {
  // Squared, so slow water moves smoothly too.
  vec2 e = (texture2D(tF, onMap(p)).rg * 255.0 - 128.0) / 127.0;
  return sign(e) * e * e * 18.0;
}
vec2 flowOf(ivec2 c) {
  vec2 e = (texelFetch(tF, c, 0).rg * 255.0 - 128.0) / 127.0;
  return sign(e) * e * e * 18.0;
}
/** A soft bump round nothing. (pow of a negative number is not a number.) */
float hump(float x) { return exp(-x * x); }
/** A corner of the grid; the outermost ones reach the cut itself. */
vec2 cornerOf(ivec2 c) {
  vec2 p = (vec2(c) + 0.5) * (2.0 * HALF / float(CELLS)) - HALF;
  if (c.x == 0) p.x = -HALF;
  if (c.y == 0) p.y = -HALF;
  if (c.x == CELLS - 1) p.x = HALF;
  if (c.y == CELLS - 1) p.y = HALF;
  return p;
}
`;

/** Light, for fragment shaders. Needs FIELD. */
export const LIGHT = /* glsl */ `
uniform float uLively;
uniform sampler2D tRelief;
uniform sampler2D tFoam;
uniform sampler2D tNoise;
uniform sampler2D tRip;
uniform highp sampler2DShadow tShade;
uniform mat4 uShadeM;
uniform vec3 uSun;
uniform vec3 uSunC;
uniform vec3 uSkyA;
uniform vec3 uBounce;
uniform vec3 uSkyTop;
uniform vec3 uSkyLow;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uGrass;
uniform vec3 uDry;
uniform vec3 uEarth;
uniform vec3 uRock;
uniform vec3 uSand;
uniform vec3 uPal[8];
uniform vec4 uRing;
uniform vec3 uRingC;
uniform vec4 uGoals[${MOST_GOALS}];
uniform vec4 uWave;

/** The shadows of what stands on the ground. */
float shade(vec3 p) {
  vec3 s = (uShadeM * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0) return 1.0;
  s.z -= 0.0016;
  float o = 0.7 / 2048.0;
  return 0.25 * (
    texture(tShade, s + vec3(-o, -0.4 * o, 0.0)) + texture(tShade, s + vec3(0.4 * o, -o, 0.0)) +
    texture(tShade, s + vec3(o, 0.4 * o, 0.0)) + texture(tShade, s + vec3(-0.4 * o, o, 0.0)));
}
vec3 skyLight(vec3 n) { return mix(uBounce, uSkyA, n.y * 0.5 + 0.5); }

/** What a shiny thing sees: a soft sky, and the studio's long lamps. */
vec3 skySeen(vec3 r) {
  float up = max(r.y, 0.0);
  vec3 c = mix(uSkyLow, uSkyTop, smoothstep(0.0, 0.75, up)) * (0.55 + 0.5 * up);
  // A long soft lamp overhead: no edge to it, or it would lie on the sea
  // like a plate.
  vec2 s = r.xz / max(0.2, r.y);
  vec2 a = vec2(dot(s, vec2(0.8, 0.6)), dot(s, vec2(-0.6, 0.8)));
  return c + uSkyLow * 0.2 * hump((a.x + 0.9) * 0.8) * hump(a.y * 0.35);
}

/** How brown the water is: its own silt, and what a flood brings. */
float murkAt(vec2 p, float silt) { return clamp(max(silt, smoothstep(0.02, 0.5, texture2D(tFoam, onMap(p)).g)), 0.0, 1.0); }

/** What is lost of each colour going down through the water. */
vec3 through(float depth, float murk) {
  vec3 clear = (vec3(1.0) - uShallow * 0.92) * vec3(1.15, 0.22, 0.2) + vec3(0.12, 0.01, 0.015);
  vec3 mud = vec3(0.9, 1.5, 2.4);
  return exp(-depth * mix(clear, mud, murk) - depth * depth * 0.1);
}
vec3 murkColor() { return mix(uEarth, uSand, 0.42) * 0.62; }

/** Light bent into a net by the water over it. */
float caustic(vec2 p, float depth) {
  vec2 q = p * 0.16;
  float a = texture2D(tNoise, q + vec2(uTime * 0.021, uTime * 0.013)).a;
  float b = texture2D(tNoise, q * 1.27 - vec2(uTime * 0.017, uTime * -0.02) + 0.37).a;
  float net = min(a, b);
  float patch1 = texture2D(tNoise, p * 0.021 + uTime * 0.003).r;
  return net * net * 2.3 * smoothstep(0.3, 0.65, patch1) * smoothstep(0.03, 0.3, depth) * exp(-depth * 0.4);
}

/** The ring under the finger and round the thirsty places. */
vec3 rings(vec3 c, vec2 p) {
  for (int i = 0; i < ${MOST_GOALS}; i += 1) {
    vec4 g = uGoals[i];
    if (g.w < 0.01) continue;
    float d = length(p - g.xy);
    if (d > g.z * 1.8) continue;
    float edge = hump((d - g.z) / 0.22);
    // A slow ring runs in: bring it here.
    float t = fract(uTime * 0.28 * uLively + float(i) * 0.37);
    float run = hump((d - g.z * (1.75 - 0.75 * t)) / 0.3) * t * (1.0 - t) * 2.4;
    float dash = smoothstep(0.25, 0.4, abs(fract(atan(p.y - g.y, p.x - g.x) * 3.8197 + uTime * 0.05 * uLively) - 0.5));
    c = mix(c, vec3(0.42, 0.86, 1.0) * 1.25, clamp(edge * (0.35 + 0.65 * dash) + run * 0.45, 0.0, 1.0) * 0.72 * g.w);
  }
  if (uRing.w > 0.01) {
    float d = length(p - uRing.xy) / uRing.z;
    float w = fwidth(d) * 0.7;
    float line = 1.0 - smoothstep(0.035 + w, 0.06 + w * 2.0, abs(d - 1.0));
    float fill = (1.0 - smoothstep(0.0, 1.0, d)) * 0.12;
    c = mix(c, uRingC, clamp(line * 0.85 + fill, 0.0, 1.0) * uRing.w);
  }
  return c;
}
/** The green wave as the valley wakes. */
float waking(vec2 p) {
  if (uWave.w < 0.01) return 0.0;
  float d = length(p - uWave.xy) - uWave.z;
  return uWave.w * hump((d + 3.0) / (d < -3.0 ? 9.0 : 2.0));
}
`;

export const TAIL = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;

/**
 * The layers under the grass. The cut sides and every hole dug show the same
 * ones: `under` is how far below the first ground a place is.
 */
export const STRATA = /* glsl */ `
uniform sampler2D tPebble;
/** Round stones on whichever way a place faces: dome, shade, hue, is there. */
vec4 pebbles(vec3 p, vec3 n) {
  vec3 w = abs(n);
  vec2 q = w.y > 0.7 ? p.xz : w.x > w.z ? p.zy : p.xy;
  return texture2D(tPebble, q * 0.105);
}
vec3 strata(vec3 p, vec3 n, float under, vec4 big, vec4 small) {
  // Seen from the side: along, and up.
  float lie = p.y + 1.1 * sin(p.x * 0.045 + 0.6) + 0.9 * sin(p.z * 0.052 + p.x * 0.02) + (big.r - 0.5) * 1.6;
  vec3 humus = uEarth * 0.42;
  vec3 earth = uEarth * (0.72 + 0.5 * big.g);
  vec3 clay = mix(uEarth, uSand, 0.55) * vec3(1.02, 0.9, 0.8);
  vec3 c = mix(humus, earth, smoothstep(0.12, 0.55, under + (small.r - 0.5) * 0.4));
  // Roots and pebbles in the earth.
  vec4 peb = pebbles(p, n);
  float few = smoothstep(0.5, 0.62, big.r) * step(0.45, peb.g);
  c = mix(c, mix(uRock, uSand, peb.b) * (0.5 + 0.45 * peb.r), peb.a * few * 0.7 * smoothstep(0.3, 0.8, under));
  float u = under + (big.g - 0.5) * 1.3;
  c = mix(c, clay * (0.85 + 0.3 * small.r), smoothstep(2.2, 2.45, u));
  // A band of small round stones, loose in the clay.
  vec3 stone = mix(clay * 0.8, mix(uRock, uSand, peb.g) * (0.62 + 0.5 * peb.r), peb.a * 0.7);
  float gravel = smoothstep(3.5, 3.7, u) * (1.0 - smoothstep(4.9, 5.1, u));
  c = mix(c, stone, gravel);
  // Then rock, in beds: some hard and pale, some thin and dark.
  float bed = lie * 0.42;
  float id = floor(bed);
  float into = fract(bed);
  float tone = fract(sin(id * 12.9898) * 43758.5453);
  vec3 rock = uRock * (0.5 + 0.55 * tone) * mix(vec3(1.0), vec3(1.12, 0.96, 0.84), fract(tone * 7.3));
  rock *= 0.82 + 0.36 * big.b + 0.25 * (small.b - 0.5);
  // Fine lines within a bed, and a crack between two.
  rock *= 0.92 + 0.16 * sin(lie * 9.0 + big.r * 5.0) * step(0.45, tone);
  rock *= 0.62 + 0.38 * smoothstep(0.0, 0.07, into) * smoothstep(1.0, 0.95, into);
  rock *= 1.0 - 0.35 * smoothstep(0.86, 1.0, big.a) * (1.0 - tone);
  c = mix(c, rock, smoothstep(4.9, 5.15, u));
  // Darker and darker down.
  return c * mix(0.4, 1.0, smoothstep(FLOOR - 1.0, 2.0, p.y));
}
/** The noise, laid on whichever way a place faces. */
vec4 noiseOn(vec3 p, vec3 n, float k) {
  vec3 w = abs(n);
  w = w * w * w * w;
  w /= w.x + w.y + w.z;
  vec4 c = texture2D(tNoise, p.xz * k) * w.y;
  if (w.x > 0.02) c += texture2D(tNoise, p.zy * k + 0.31) * w.x;
  if (w.z > 0.02) c += texture2D(tNoise, p.xy * k + 0.67) * w.z;
  return c;
}
/** Leans the normal by a height worked out in the shader. */
vec3 bumped(vec3 n, vec3 p, float h, float much) {
  vec3 dx = dFdx(p);
  vec3 dy = dFdy(p);
  vec3 r1 = cross(dy, n);
  vec3 r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g * much);
}
`;
