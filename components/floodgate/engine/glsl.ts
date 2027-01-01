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
    /** The valley waking: from where, how far it has got, how strong. */
    uWave: v(new Vector4(0, 0, 0, 0)),
    uPx: v(new Vector2(1, 1)),
    /** How much a flood clouds all water on land, and where the sea lies. */
    uCloud: v(new Vector2(0, -999)),
    /** 0 all asleep under the dust, 1 all awake in golden light. */
    uDawn: v(0.6),
    /** The depths: from where they spread, how far they are, 1 on or 0 off. */
    uDepths: v(new Vector4(0, 0, 999, 0)),
    /** The lowest and the highest ground worth telling apart. */
    uSpan: v(new Vector3(-6, 2, 14)),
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
  // Clear water has hardly a colour of its own; only the deep has.
  calm(u.uShallow.value.set(look.shallow), 0.28);
  calm(u.uDeep.value.set(look.deep), 0.08);
  u.uBounce.value
    .set(look.earth)
    .lerp(new Color(look.dry), 0.5)
    .multiplyScalar(0.42);
  const pal = u.uPal.value;
  pal[0].copy(u.uEarth.value);
  pal[1].copy(sand);
  pal[2].copy(u.uRock.value);
  pal[3].set(0x665e5a);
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

uniform vec2 uCloud;
/** How brown the water is: its own silt, and what a flood brings. The two
    waters mix in wisps: looked up a little to all sides, and askew. */
float murkAt(vec2 p) {
  vec4 here = textureLod(tFoam, onMap(p), 0.0);
  if (here.a < 0.004) return 0.0;
  vec4 h = groundAt(p);
  // A stream that wears its bed a little stays clear enough to see it.
  float silt = smoothstep(0.02, 0.24, h.w / max(h.y, 0.06)) * smoothstep(0.02, 0.1, h.y);
  vec2 w = (textureLod(tNoise, p * 0.043 + uTime * 0.003, 1.0).rg - 0.5) * 7.0;
  vec2 q = p + w * 0.6;
  float r = 2.1;
  float g = here.g * 0.8;
  float n = 0.8;
  for (int i = 0; i < 4; i += 1) {
    vec2 o = vec2(float((i & 1) * 2 - 1), float((i >> 1) * 2 - 1)) * r + w * 0.25;
    vec4 t = textureLod(tFoam, onMap(q + o), 0.0);
    // Dry ground beside it says nothing about the water.
    float k = smoothstep(0.1, 0.6, t.a);
    g += t.g * k;
    n += k;
  }
  float cloud = uCloud.x * 0.42 * smoothstep(-0.2, 0.4, h.x - uCloud.y);
  return clamp(max(max(silt, cloud), smoothstep(0.0, 0.46, g / n)), 0.0, 1.0);
}

/** What is lost of each colour going down through the water. */
vec3 through(float depth, float murk) {
  vec3 clear = vec3(0.34, 0.1, 0.13) + (vec3(1.0) - uShallow) * vec3(0.16, 0.06, 0.06);
  vec3 mud = vec3(0.9, 1.5, 2.4);
  return exp(-depth * mix(clear, mud, murk) - depth * depth * 0.05);
}
vec3 murkColor() { return mix(uEarth, uSand, 0.42) * 0.62; }

/** Light bent into a net by the water over it. */
float caustic(vec2 p, float depth) {
  vec2 q = p * 0.13;
  vec2 bend = (texture2D(tNoise, p * 0.05 + uTime * 0.012).rg - 0.5) * 0.16;
  float a = texture2D(tNoise, q + bend + vec2(uTime * 0.024, uTime * 0.015)).a;
  float b = texture2D(tNoise, q * 1.31 - bend + vec2(-uTime * 0.019, uTime * 0.022) + 0.37).a;
  // Bright only where the two nets cross or run together.
  float net = min(a, b);
  net = net * net * 2.1 + a * b * 0.16;
  // Here more, there less, as the swells over it have it.
  float some = smoothstep(0.36, 0.62, texture2D(tNoise, p * 0.027 - uTime * 0.006).r);
  return net * (0.18 + 0.82 * some) * smoothstep(0.03, 0.5, depth) * exp(-depth * 0.4);
}

/**
 * Lava at a place: a dark skin that cracks as it is dragged along, bright
 * where it runs. "deep" is how thick it lies.
 */
vec3 lavaSkin(vec2 p, vec3 n0, float deep, vec3 light) {
  vec2 way = n0.xz / max(0.25, n0.y);
  float slope = length(way);
  float fast = clamp(slope * 1.9, 0.0, 1.0) * smoothstep(0.05, 0.6, deep);
  vec2 along = slope > 0.001 ? way / slope : vec2(1.0, 0.0);
  vec4 big = texture2D(tNoise, p * 0.021);
  // Each place lets its picture go at its own time: no beat to be seen.
  float t1 = fract(uTime * 0.09 + big.r * 2.0);
  float t2 = fract(t1 + 0.5);
  float k = abs(t1 * 2.0 - 1.0);
  vec2 run = along * (0.5 + 5.0 * fast);
  vec2 warp = (big.gr - 0.5) * 2.4;
  vec2 q1 = p + warp - run * (t1 - 0.5);
  vec2 q2 = p + warp - run * (t2 - 0.5) + 5.3;
  vec4 a = mix(texture2D(tNoise, q1 * 0.052), texture2D(tNoise, q2 * 0.052), k);
  vec4 b = mix(texture2D(tNoise, q1 * 0.17), texture2D(tNoise, q2 * 0.17), k);
  // Drawn out along the way it runs, so the bright parts are streams.
  float drag = 0.0;
  for (int i = 0; i < 4; i += 1) {
    vec2 o = along * (float(i) - 1.5) * 1.3;
    drag += mix(texture2D(tNoise, (q1 + o) * 0.085).g, texture2D(tNoise, (q2 + o) * 0.085).g, k) * 0.25;
  }
  drag = clamp((drag - 0.5) * 2.6 + 0.5, 0.0, 1.0);
  // Where the skin is torn open: most in the fast middle, shut at the rim.
  // Rafts of it ride along even there.
  float mid = smoothstep(0.05, 0.75, deep);
  float open1 = smoothstep(0.62 - 0.26 * fast, 0.8 - 0.14 * fast, drag * 0.65 + a.r * 0.35) * mid;
  // Cracks: none straight, some gone cold, wider near what is open.
  float crack = smoothstep(0.78 - 0.12 * fast, 1.0, a.a + (b.r - 0.5) * 0.3);
  float fine1 = smoothstep(0.86, 1.0, b.a) * 0.45;
  float live = smoothstep(0.42, 0.66, a.g * 0.65 + drag * 0.35 + 0.1 * fast);
  float beat = 0.86 + 0.14 * sin(uTime * 1.1 + a.g * 14.0 + p.x * 0.2);
  // Hottest in streaks; most of what is open is a deep orange.
  float vein = smoothstep(0.46, 0.72, b.g * 0.6 + drag * 0.4);
  float heat = max(open1 * (0.24 + 0.2 * b.r + 0.6 * vein * (0.35 + 0.65 * fast)), (crack * 0.8 + fine1) * live) * beat;
  heat *= smoothstep(0.02, 0.3, deep);
  // The skin: ropy, grey where it is oldest, warm from below.
  float ropes = b.r * 0.6 + 0.4 * sin(dot(p, along) * 2.6 + a.r * 22.0) * 0.5 + 0.2;
  vec3 skin = mix(vec3(0.035, 0.028, 0.028), vec3(0.11, 0.095, 0.09), clamp(ropes * a.r * 1.5, 0.0, 1.0)) * light;
  skin += vec3(0.24, 0.022, 0.002) * smoothstep(0.4, 0.75, drag) * mid * (0.3 + fast);
  vec3 hot = mix(vec3(0.34, 0.012, 0.0), vec3(1.05, 0.15, 0.004), smoothstep(0.08, 0.5, heat));
  hot = mix(hot, vec3(1.9, 0.74, 0.06), smoothstep(0.55, 1.05, heat));
  return mix(skin, hot, smoothstep(0.02, 0.32, heat));
}

/** The green wave as the valley wakes. */
float waking(vec2 p) {
  if (uWave.w < 0.01) return 0.0;
  float d = length(p - uWave.xy) - uWave.z;
  return uWave.w * hump((d + 3.0) / (d < -3.0 ? 9.0 : 2.0));
}
`;

/**
 * The valley as a model of its own heights, cut out of layers of card: dark is
 * low and pale is high (so it reads without the colours too), a line at every
 * layer and a heavier one at every fifth. Needs FIELD.
 */
export const DEPTHS = /* glsl */ `
uniform vec4 uDepths;
/** The lowest land, the height half of it lies under, the highest. */
uniform vec3 uSpan;
/** How much of a place is shown that way: it sweeps over the land. */
float depthsAt(vec2 p) {
  float in1 = smoothstep(uDepths.z, uDepths.z - 5.0, length(p - uDepths.xy));
  return mix(1.0 - in1, in1, uDepths.w);
}
vec3 highColor(float y) {
  float t = y < uSpan.y
    ? max(0.0, (y - uSpan.x) / (uSpan.y - uSpan.x)) * 2.5
    : 2.5 + min(1.0, (y - uSpan.y) / (uSpan.z - uSpan.y)) * 2.5;
  vec3 c = mix(vec3(0.028, 0.012, 0.06), vec3(0.125, 0.022, 0.13), clamp(t, 0.0, 1.0));
  c = mix(c, vec3(0.42, 0.05, 0.105), clamp(t - 1.0, 0.0, 1.0));
  c = mix(c, vec3(0.74, 0.165, 0.07), clamp(t - 2.0, 0.0, 1.0));
  c = mix(c, vec3(0.88, 0.45, 0.13), clamp(t - 3.0, 0.0, 1.0));
  return mix(c, vec3(0.94, 0.85, 0.6), clamp(t - 4.0, 0.0, 1.0));
}
/** One layer's colour, its edge, and its shadow on the layer below. */
vec3 layers(float y, float wide) {
  float id = floor(y);
  float into = y - id;
  // So close together that they would only be a grey: they go.
  float some = 1.0 - smoothstep(0.22, 0.55, wide);
  vec3 c = mix(highColor(y), highColor(id + 0.5), 0.8 * some);
  c *= 1.0 - 0.3 * smoothstep(0.55, 1.0, into) * some;
  float off = min(into, 1.0 - into) / max(wide, 1e-4);
  float line = (1.0 - smoothstep(0.5, 1.5, off)) * some;
  float five = y / 5.0;
  float off5 = abs(fract(five + 0.5) - 0.5) * 5.0 / max(wide, 1e-4);
  float line5 = (1.0 - smoothstep(1.0, 2.1, off5)) * (1.0 - smoothstep(0.8, 1.8, wide));
  return c * (1.0 - max(line * 0.5, line5 * 0.8));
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
/**
 * 0 at the line between two beds, 1 in a bed. A line thinner than a dot of the
 * screen would be a row of dots: it is drawn wider there, and fainter for it.
 */
float lipOf(float into, float low, float top, float dot1) {
  float w1 = max(low, dot1 * 1.6);
  float w2 = max(top, dot1 * 1.6);
  float line = 1.0 - smoothstep(0.0, w1, into) * smoothstep(1.0, 1.0 - w2, into);
  return 1.0 - line * (low + top) / (w1 + w2);
}
/** How far such a line may lean the light: not at all once it is that thin. */
float edgeOf(float dot1) {
  return smoothstep(0.1, 0.03, dot1);
}
/** A bank of earth too steep for turf: loam, clay and stones in crumbling
    beds, by height, so it reads as layers from any side. In a: how far it
    stands out. */
vec4 bankOf(vec3 p, vec3 n, vec4 big, vec4 mid, vec4 small, float tall) {
  float lie = p.y + 0.8 * sin(p.x * 0.06 + 0.4) + 0.6 * sin(p.z * 0.07 + p.x * 0.03) + (big.r - 0.5) * 2.4 + (mid.g - 0.5) * 1.1 + (small.r - 0.5) * 0.3;
  float bed = lie * 0.56;
  float into = fract(bed);
  float tone = fract(sin(floor(bed) * 12.9898) * 43758.5453);
  float tone2 = fract(tone * 7.31);
  vec3 clay = mix(uEarth, uSand, 0.5) * vec3(1.02, 0.92, 0.82);
  vec3 c = mix(uEarth * (0.98 + 0.4 * tone), clay * (0.74 + 0.24 * tone), smoothstep(0.42, 0.5, tone2));
  vec4 peb = pebbles(p, n);
  float stony = smoothstep(0.62, 0.7, tone) * smoothstep(0.08, 0.25, into) * smoothstep(1.0, 0.85, into) * peb.a;
  c = mix(c, mix(uRock, uSand, peb.b) * (0.5 + 0.5 * peb.r), stony * 0.85);
  // Each bed hangs a little over the next, and crumbles there.
  float lip = lipOf(into, 0.24, 0.07, tall * 0.56);
  c *= mix(0.6, 1.0, lip) * (0.86 + 0.3 * mid.r) * (0.88 + 0.26 * small.g);
  return vec4(c, (0.1 + 0.2 * tone) * lip * edgeOf(tall) + stony * peb.r * 0.07 + small.r * 0.05);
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
