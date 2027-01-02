import {
  BackSide,
  Color,
  CustomBlending,
  DataArrayTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  Matrix4,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  SrcAlphaFactor,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
  Vector4,
  ZeroFactor,
  type IUniform,
} from "three";
import type { House } from "@/lib/tattletale/types";
import { BACK, FRONT, STOREY, TALL } from "../engine/layout";
import { detailTexture } from "./detail";

/**
 * The one material everything is made of. It reads what each bit is (felt,
 * wood, brass...) from the mesh, and lights it with the lamps of the room it
 * is in: walls keep light in, as walls do, and corners are dark.
 */

export const LAMPS = 4;
/** Lanterns in the garden: where, and how bright. */
export const POOLS: readonly (readonly [number, number, number, number])[] = [
  [-1.5, 1.95, 1.9, 1.5],
  [19.75, 1.95, 1.5, 1.5],
  [4.75, -0.42, 3.05, 0.42],
  [13.9, -0.42, 2.95, 0.42],
  [8.5, -2.55, 9.2, 0.55],
  [1.9, -1.6, 6.1, 0.45],
];

const COMMON = /* glsl */ `
#define ROOMS ROOM_COUNT
#define LAMPS ${LAMPS}
#define POOLS ${POOLS.length}
`;

const VERT = /* glsl */ `
attribute vec4 stuff;
attribute vec3 print;
varying vec3 vWorld;
varying vec3 vOwn;
varying vec3 vOwnNormal;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec4 vStuff;
varying vec3 vPrint;
#ifdef SHELL
uniform float uShell;
uniform float uFuzz;
#endif
uniform float uWind;
uniform float uTwos;
uniform float uPile;
uniform mat4 uLitAt;
varying vec4 vLit;
#include <common>
#include <shadowmap_pars_vertex>
void main() {
  vTint = color;
  vStuff = stuff;
  vPrint = print;
  vOwn = position;
  vOwnNormal = normal;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #ifdef SHELL
  // Only felt and wool have a nap.
  float nap = stuff.x < 0.5 || abs(stuff.x - 2.0) < 0.5 ? 1.0 : 0.0;
  transformed += normal * uShell * uFuzz * nap;
  transformed.y -= uShell * uShell * uFuzz * 0.35 * nap;
  if (nap < 0.5) transformed = vec3(0.0);
  #endif
  // Out of doors: what bends in the wind, and what the snow lies on.
  if (print.z < -1.75) {
    float gust = uWind * (0.3 + 0.45 * sin(uTwos * 1.9 - position.x * 0.4) + 0.3 * sin(uTwos * 4.3 + position.x * 1.7));
    transformed.x += gust * print.x;
    transformed.y += uPile * print.y * max(0.0, normal.y);
  }
  #include <project_vertex>
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
  vWorld = worldPosition.xyz;
  vLit = uLitAt * worldPosition;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  #include <shadowmap_vertex>
}`;

const FRAG = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uDetail;
uniform sampler2DArray uPrints;
uniform vec4 uRooms[ROOMS];
uniform vec4 uLampAt[ROOMS * LAMPS];
uniform vec3 uLampColor[ROOMS * LAMPS];
uniform vec3 uBounce[ROOMS];
uniform vec3 uKeyDir;
uniform vec3 uKeyColor;
uniform vec3 uSky;
// The night: see engine/weather.ts.
uniform vec3 uOutSky;
uniform vec3 uOutKey;
uniform vec3 uHaze;
uniform float uFar;
uniform float uMist;
uniform float uWind;
uniform float uAcross;
uniform float uFlash;
uniform vec4 uPools[POOLS];
/** Where the saw went: x0, x1, y0, y1. */
uniform vec4 uCut;
uniform vec3 uMix;
uniform float uMixAmount;
uniform float uGlowUp;
uniform float uLift;
uniform float uOutline;
uniform float uSee;
uniform float uTwos;
uniform float uAurora;
// What the lamps don't reach, and the last picture: see engine/lamplight.ts.
uniform sampler2D uLit;
uniform float uLitOn;
/** Something is being moved: near enough is good enough. */
uniform float uQuick;
uniform vec2 uLitSize;
uniform sampler2D uMirror;
uniform float uMirrorOn;
uniform mat4 uLitAt;
uniform float uDeep;
/** Which way is nearer, in this picture and in the last one (engine/eye.ts). */
uniform vec4 uWay;
uniform vec4 uWayWas;
/** From inside a room, what stands before its front isn't there. */
uniform float uInside;
/** This is the front part of a room, that is only there from inside. */
uniform float uFore;
uniform float uAir;
/** The lantern Gran has at her waist: where, how bright, and in which room. */
uniform vec4 uHers;
uniform float uHersRoom;
varying vec4 vLit;
varying vec3 vWorld;
varying vec3 vOwn;
varying vec3 vOwnNormal;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec4 vStuff;
varying vec3 vPrint;
#ifdef SHELL
uniform float uShell;
#endif
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

/** Under a lamp shade it is bright, and beside it less so. */
float cone(vec3 from, vec3 way, float far, vec3 lamp) {
  vec3 p = from + way * clamp(dot(lamp - from, way), 0.0, far);
  float down = lamp.y - p.y;
  return smoothstep(-0.12, 0.35, down) * smoothstep(0.55 + down * 1.0, 0.15 + down * 0.45, abs(p.x - lamp.x));
}

float scaleOf(float s) {
  if (s < 0.5) return 1.9;
  if (s < 1.5) return 0.8;
  if (s < 2.5) return 2.1;
  if (s < 3.5) return 2.6;
  if (s < 4.5) return 1.5;
  return 1.1;
}

/** How near that was, in the last picture. */
float backOf(vec3 p) { return dot(p, uWayWas.xyz) + uWayWas.w; }

/** An arc tangent, near enough for air. */
float turned(float x) {
  float a = abs(x);
  float k = a > 1.0 ? 1.0 / a : a;
  float t = k * (1.0584 - 0.273 * k);
  return sign(x) * (a > 1.0 ? 1.5708 - t : t);
}

/** Lamplight hanging in the air, all along the line from your eye to here. */
float hang(vec3 from, vec3 way, float far, vec3 lamp) {
  vec3 to = lamp - from;
  float mid = dot(to, way);
  float off = sqrt(max(0.0, dot(to, to) - mid * mid) + 0.05);
  return (turned((far - mid) / off) + turned(mid / off)) / off;
}

/** What a shiny thing sees round it: warm room, dark corners, a bright pane. */
vec3 around(vec3 r, float rough, vec3 warm) {
  float up = r.y * 0.5 + 0.5;
  vec3 c = mix(warm * 0.18, warm * 0.75, smoothstep(0.1, 0.95, up));
  float pane = smoothstep(0.35 + rough * 0.5, 0.6, r.x * -0.6 + r.y * 0.7) * smoothstep(-0.2, 0.5, r.z);
  return c + (uKeyColor * 0.55 + warm * 0.5) * pane * (1.0 - rough * 0.7);
}

void main() {
  // Every other dot: see-through, with nothing to sort.
  if (uSee > 0.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard;
  if (uInside > 0.5 && uFore < 0.5 && vWorld.z > ${(FRONT - 0.09).toFixed(3)}) discard;
  vec3 N = normalize(vNormalW);
  #ifdef DOUBLE_SIDED
  if (!gl_FrontFacing) N = -N;
  #endif
  float is = floor(vStuff.x + 0.5);
  float rough = vStuff.y;
  float metal = vStuff.z;
  float glow = vStuff.w;

  // The grain follows whichever way the piece mostly faces.
  vec3 a = abs(vOwnNormal);
  vec2 uv;
  vec3 tx, ty;
  if (a.z >= a.x && a.z >= a.y) { uv = vOwn.xy; tx = vec3(1.0, 0.0, 0.0); ty = vec3(0.0, 1.0, 0.0); }
  else if (a.x >= a.y) { uv = vOwn.zy; tx = vec3(0.0, 0.0, 1.0); ty = vec3(0.0, 1.0, 0.0); }
  else { uv = vOwn.xz; tx = vec3(1.0, 0.0, 0.0); ty = vec3(0.0, 0.0, 1.0); }
  // Planks and posts: the grain runs the long way.
  if (is > 0.5 && is < 1.5 && vPrint.z > -1.5 && vPrint.z < -0.5 && vPrint.y > 1.5) uv = uv.yx;
  vec3 d = texture(uDetail, vec3(uv * scaleOf(is), is)).rgb;
  #ifdef SHELL
  float hair = texture(uDetail, vec3(uv * 3.1, 0.0)).b;
  if (hair < 0.28 + uShell * 0.62) discard;
  #endif
  vec2 slope = (d.rg - 0.5) * (is < 0.5 ? 1.5 : 1.15);
  N = normalize(N + (tx * slope.x + ty * slope.y) * (1.0 - glow));

  vec3 albedo = vTint;
  if (vPrint.z > -0.5) {
    vec4 p = texture(uPrints, vec3(vPrint.xy, floor(vPrint.z + 0.5)));
    albedo *= p.rgb;
  }
  albedo *= is < 1.5 ? 0.66 + d.b * 0.55 : 0.72 + d.b * 0.42;
  albedo = mix(albedo, uMix, uMixAmount);

  // Which room is this in? A wall belongs to the side it faces.
  vec3 here = vWorld + N * 0.06;
  float level = clamp(floor((here.y + 0.05) / ${STOREY.toFixed(3)}), 0.0, 2.0);
  int room = -1;
  for (int i = 0; i < ROOMS; i += 1) {
    vec4 r = uRooms[i];
    if (r.z == level && here.x > r.x && here.x < r.y) room = i;
  }
  float y = here.y - level * ${STOREY.toFixed(3)};
  bool isOut = vWorld.y < -0.02 || (room >= 0 && ((uFore < 0.5 && vWorld.z > ${(FRONT + 0.02).toFixed(3)}) || y > ${(TALL + 0.9).toFixed(3)}));

  // The dark that was felt out, and the last picture, are a picture old.
  vec4 seen = vec4(1.0);
  vec2 was = vLit.xy / vLit.w * 0.5 + 0.5;
  bool isSeen = was.x > 0.0 && was.x < 1.0 && was.y > 0.0 && was.y < 1.0;
  if (uLitOn > 0.0 && isSeen) {
    // It is half the size: of those round about, the ones as far back as this.
    vec4 sum = vec4(0.0);
    float all = 0.0;
    float mine = backOf(vWorld);
    for (int i = 0; i < 5; i += 1) {
      vec2 o = i == 0 ? vec2(0.0) : vec2(i < 3 ? 1.3 : -1.3, i == 1 || i == 3 ? 1.3 : -1.3);
      vec2 u = was + o / uLitSize;
      float w = 1.0 / (0.006 + abs(texture2D(uMirror, u).a - mine));
      sum += texture2D(uLit, u) * w;
      all += w;
      if (uQuick > 0.5) break;
    }
    seen = mix(seen, sum / all, uLitOn);
  }
  vec3 air = vec3(0.0);

  vec3 V = normalize(cameraPosition - vWorld);
  float nv = max(dot(N, V), 0.0);
  vec3 f0 = mix(vec3(0.045), albedo, metal);
  float al = max(rough * rough, 0.02);
  vec3 light = vec3(0.0);
  vec3 shine = vec3(0.0);
  vec3 warm = uSky * 0.6;
  // Faces and hands are wax: light sinks in, and a face is never in the dark.
  bool isSkin = is > 4.5 && abs(rough - 0.62) < 0.004;
  float soft = isSkin ? 0.6 : is < 0.5 || (is > 1.5 && is < 2.5) ? 0.38 : 0.12;
  float least = isSkin ? 0.55 : 0.1;

  if (room >= 0 && !isOut) {
    vec4 r = uRooms[room];
    // Corners, skirting and the dark under the ceiling.
    vec3 w = 1.0 - abs(N);
    float dx = min(here.x - r.x, r.y - here.x);
    float ao = mix(1.0, mix(0.52, 1.0, smoothstep(0.0, 0.55, dx)), w.x);
    ao *= mix(1.0, mix(0.5, 1.0, smoothstep(0.0, 0.42, y)), w.y);
    ao *= mix(1.0, mix(0.55, 1.0, smoothstep(0.0, 0.5, ${TALL.toFixed(2)} + r.w - y)), w.y);
    ao *= mix(1.0, mix(0.6, 1.0, smoothstep(0.0, 0.6, here.z - ${BACK.toFixed(2)})), w.z);
    ao *= isSkin ? 0.45 + 0.55 * seen.r : seen.r;
    vec3 bounce = uBounce[room] * (1.0 - 0.1 * uLitOn);
    light += bounce * ao * (0.75 + 0.25 * N.y * -1.0 + 0.25 * N.z);
    warm = bounce;
    // Where the line from your eye comes in at the front of the room.
    float past = max(0.0, (${FRONT.toFixed(2)} - vWorld.z) / max(0.05, V.z));
    past = min(past, distance(cameraPosition, vWorld));
    vec3 here2 = vWorld + V * past;
    for (int j = 0; j < LAMPS; j += 1) {
      int k = room * LAMPS + j;
      vec3 c = uLampColor[k];
      if (c.r + c.g + c.b < 0.001) continue;
      // What the shadows take, the lamps give back where they do reach.
      c *= 1.0 + 0.24 * uLitOn;
      // Some of it always gets round the back of things.
      if (j == 0) {
        if (uAir > 0.0) air += c * hang(here2, -V, past, uLampAt[k].xyz) * mix(0.35, 1.0, cone(here2, -V, past, uLampAt[k].xyz));
        c *= mix(least, 1.0, seen.g);
      } else if (j == 1) {
        if (uAir > 0.0) air += c * hang(here2, -V, past, uLampAt[k].xyz) * 0.5;
        c *= mix(least, 1.0, seen.b);
      }
      vec3 to = uLampAt[k].xyz - vWorld;
      float far2 = dot(to, to);
      vec3 L = to * inversesqrt(far2);
      float fall = 1.0 / (0.32 + far2 * uLampAt[k].w);
      float nl = clamp((dot(N, L) + soft) / (1.0 + soft), 0.0, 1.0);
      light += c * fall * nl * mix(1.0, ao, 0.65);
      // Cloth and felt let a little through from behind.
      if (soft > 0.3 || (is > 2.5 && is < 3.5)) light += c * fall * max(0.0, -dot(N, L)) * vec3(0.30, 0.17, 0.10);
      warm += c * fall * 0.35;
      vec3 H = normalize(L + V);
      float nh = max(dot(N, H), 0.0);
      float dd = nh * nh * (al * al - 1.0) + 1.0;
      shine += c * fall * nl * min(6.0, al * al / (3.1416 * dd * dd)) * 0.3;
    }
    if (uHers.w > 0.001 && abs(uHersRoom - float(room)) < 0.5) {
      vec3 to = uHers.xyz - vWorld;
      float far2 = dot(to, to);
      vec3 L = to * inversesqrt(far2);
      vec3 c = vec3(1.0, 0.57, 0.23) * uHers.w;
      float nl = clamp((dot(N, L) + soft) / (1.0 + soft), 0.0, 1.0);
      light += c * nl / (0.16 + far2 * 0.95) * mix(0.08, 1.0, seen.a);
      if (uAir > 0.0) air += c * hang(here2, -V, past, uHers.xyz) * 0.55;
      vec3 H = normalize(L + V);
      float nh = max(dot(N, H), 0.0);
      float dd = nh * nh * (al * al - 1.0) + 1.0;
      shine += c * nl / (0.2 + far2) * min(6.0, al * al / (3.1416 * dd * dd)) * 0.25 * seen.a;
    }
    if (isSkin) light += (bounce + vec3(0.10, 0.05, 0.02)) * (0.35 + 0.65 * nv) * 0.6;
    // A long way off, something lights up the sky.
    light += vec3(0.30, 0.33, 0.55) * uFlash * 0.11 * ao;
  }
  bool isNight = isOut || room < 0;
  // Where the saw went: the edge of every floor and wall, in the rooms' light.
  bool isCut = uFore < 0.5 && vWorld.z > ${(FRONT - 0.085).toFixed(3)} && vWorld.z < ${(FRONT + 0.05).toFixed(3)} && vWorld.y > uCut.z && vWorld.y < uCut.w && vWorld.x > uCut.x && vWorld.x < uCut.y;
  vec3 keyColor = uKeyColor;
  if (isCut) {
    vec3 by = room >= 0 ? uBounce[room] : vec3(0.3, 0.2, 0.12);
    light = (vec3(0.50, 0.34, 0.21) + by * 0.35) * (0.72 + 0.28 * N.y + 0.2 * N.z);
    warm = vec3(0.5, 0.34, 0.2);
    keyColor = vec3(0.34, 0.27, 0.21);
    isNight = false;
  } else if (isNight) {
    light += uOutSky * (0.56 + 0.44 * N.y) * mix(1.0, seen.r, 0.8);
    keyColor = uOutKey;
    warm = uOutSky;
    if (vWorld.z > ${(FRONT - 0.1).toFixed(2)}) {
      // Out of the open side of every room, over the snow.
      float off = vWorld.z - ${FRONT.toFixed(2)};
      float fade = exp(-off * 0.62);
      for (int i = 0; i < ROOMS; i += 1) {
        vec4 r = uRooms[i];
        if (r.z > 0.5) continue;
        float wide = 0.25 + off * 0.5;
        float in2 = smoothstep(r.x - wide, r.x + wide, vWorld.x) * smoothstep(r.y + wide, r.y - wide, vWorld.x);
        light += uBounce[i] * vec3(1.25, 1.0, 0.72) * in2 * fade * (0.45 + 0.75 * max(0.0, dot(N, normalize(vec3(0.0, 0.75, -0.66))))) * 1.5;
      }
    }
    // Round each lantern.
    for (int i = 0; i < POOLS; i += 1) {
      vec3 to = uPools[i].xyz - vWorld;
      float far2 = dot(to, to);
      float nl = clamp(dot(N, to * inversesqrt(far2)) * 0.7 + 0.3, 0.0, 1.0);
      light += vec3(1.0, 0.56, 0.24) * uPools[i].w * nl / (0.12 + far2 * (1.5 + uMist));
    }
  }

  // The key light of the set: cool, from the front, and it throws shadows.
  float lit = getShadowMask() * (isNight || isCut ? 1.0 : 0.3 + 0.7 * smoothstep(-1.3, 0.3, vWorld.z));
  float nl = clamp((dot(N, uKeyDir) + soft * 0.5) / (1.0 + soft * 0.5), 0.0, 1.0);
  light += keyColor * nl * lit;
  vec3 H = normalize(uKeyDir + V);
  float nh = max(dot(N, H), 0.0);
  float dd = nh * nh * (al * al - 1.0) + 1.0;
  shine += keyColor * nl * lit * min(6.0, al * al / (3.1416 * dd * dd)) * 0.28;

  float fres = pow(1.0 - nv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 env = around(R, rough, warm);
  // A floor with a shine on it has the room in it, upside down.
  if (uMirrorOn > 0.0 && room >= 0 && !isOut && N.y > 0.75 && rough < 0.7 && y < 0.3) {
    // Waxed, not wet: the grain hardly bends it.
    vec3 way = reflect(-V, normalize(mix(N, vNormalW, 0.72)));
    way = normalize(vec3(way.x, abs(way.y), way.z));
    float jump = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    float got = 0.0, before = 0.0, t = 0.0;
    float most = min(2.7, (vWorld.z - ${BACK.toFixed(2)}) / max(0.05, -way.z));
    for (int i = 0; i < 10; i += 1) {
      float k2 = (float(i) + 1.0) / 10.0;
      t = k2 * k2 * most;
      vec3 p = vWorld + way * t;
      vec4 q = uLitAt * vec4(p, 1.0);
      float in2 = texture2D(uMirror, q.xy / q.w * 0.5 + 0.5).a - backOf(p);
      if (in2 > 0.02 && in2 < 0.5 + t - before) { got = 1.0; break; }
      before = t;
    }
    if (got > 0.5 && uQuick < 0.5) {
      for (int i = 0; i < 3; i += 1) {
        float half2 = (before + t) * 0.5;
        vec3 p = vWorld + way * half2;
        vec4 q = uLitAt * vec4(p, 1.0);
        if (texture2D(uMirror, q.xy / q.w * 0.5 + 0.5).a - backOf(p) > 0.02) t = half2; else before = half2;
      }
    } else t = most;
    vec3 sum = vec3(0.0);
    float all = 0.0;
    // The farther away, the softer: and nothing that isn't there.
    for (int i = 0; i < 4; i += 1) {
      float a = (float(i) + jump) * 1.5708;
      vec3 p = vWorld + way * t + vec3(cos(a), sin(a), 0.0) * (0.006 + t * rough * 0.05);
      vec4 q = uLitAt * vec4(p, 1.0);
      vec2 u = q.xy / q.w * 0.5 + 0.5;
      vec4 s = texture2D(uMirror, u);
      float w = smoothstep(0.55, 0.25, abs(s.a - backOf(p))) * step(abs(u.x - 0.5), 0.5) * step(abs(u.y - 0.5), 0.5);
      sum += min(s.rgb, vec3(3.0)) * w;
      all += w;
    }
    // Behind something, where the picture can't say: much like what is by it.
    vec4 by = uLitAt * vec4(vWorld + way * most, 1.0);
    vec3 dim = min(texture2D(uMirror, by.xy / by.w * 0.5 + 0.5).rgb, vec3(3.0));
    env = mix(env, mix(0.25, 1.0, seen.r * seen.g) * mix(dim * 0.45, sum / max(all, 0.01), all * 0.25) * (1.15 + (0.7 - rough) * 4.0), uMirrorOn);
  }
  vec3 spec = f0 + (1.0 - f0) * fres * (1.0 - rough);
  vec3 c = albedo * light * (1.0 - metal) + shine * (metal > 0.5 ? f0 * 3.0 : vec3(1.0)) * (1.0 - step(0.95, rough)) + env * spec * (1.0 - step(0.9, rough));
  // Light caught in the nap at the edges of felt and wool.
  if (is < 0.5 || (is > 1.5 && is < 2.5))
    c += albedo * (light + warm * 0.4) * pow(1.0 - nv, 2.2) * 0.75;
  #ifdef SHELL
  c *= 0.9 + uShell * 0.35;
  #endif
  c += vTint * glow * uGlowUp;
  if (isNight && vStuff.w < 0.5) {
    // The moon is behind it all: a cold line along the top of everything.
    c += uOutKey * pow(1.0 - nv, 3.0) * max(0.0, N.y) * 0.5 * vTint;
    // Snow on the move, low over the ground.
    if (uWind > 0.15 && vWorld.z > ${(FRONT + 0.1).toFixed(2)} && vWorld.y < 0.1) {
      float run = texture(uDetail, vec3(vWorld.x * 0.045 - uAcross * 0.06, (vWorld.z + vWorld.y) * 0.42, 4.0)).b * texture(uDetail, vec3(vWorld.x * 0.02 - uAcross * 0.035, vWorld.z * 0.2, 4.0)).b;
      c += (uOutKey + uOutSky) * smoothstep(0.27, 0.44, run) * (uWind - 0.15) * 0.42;
    }
    // Far things fade, and mist lies in the hollows.
    float deep = max(0.0, -1.6 - vWorld.z);
    c = mix(c, uHaze, 1.0 - exp(-deep * uFar));
    if (uMist > 0.02 && vWorld.z > 0.0) {
      float lie = texture(uDetail, vec3(vWorld.x * 0.012 + uAcross * 0.004, vWorld.z * 0.035 + uTwos * 0.0016, 4.0)).b;
      c = mix(c, uHaze * 0.75, uMist * smoothstep(0.40, 0.62, lie) * 0.42 * smoothstep(1.3, 4.0, vWorld.z));
    }
  }
  if (isNight && vPrint.z < -1.75 && N.y > 0.35 && vTint.b > 0.55) {
    // Snow: a grain here and there is turned just so.
    vec2 g = vWorld.xz * 34.0;
    vec2 cell = floor(g);
    float s1 = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    float s2 = fract(s1 * 917.3);
    float turnd = sin(s2 * 40.0 + dot(V.xy, vec2(90.0, 50.0)) * (0.6 + s1) + uTwos * (0.5 + s2));
    float dotg = smoothstep(0.38, 0.05, length(fract(g) - 0.5 - (vec2(s2, fract(s2 * 31.0)) - 0.5) * 0.5));
    float near2 = smoothstep(0.004, 0.0009, max(length(dFdx(vWorld.xz)), length(dFdy(vWorld.xz)) * 0.25) * 0.1);
    c += (light * 1.5 + uOutKey) * step(0.90, s1) * dotg * pow(max(0.0, turnd), 9.0) * 1.6 * near2;
    // And it is as green as the sky is.
    if (uAurora > 0.01) {
      float wave = texture(uDetail, vec3(vWorld.x * 0.018 + uTwos * 0.006, uTwos * 0.004, 4.0)).b;
      c += vTint * mix(vec3(0.03, 0.30, 0.20), vec3(0.16, 0.08, 0.34), wave) * (0.35 + wave) * uAurora * N.y * 0.62;
    }
  }
  if (uAir > 0.0) {
    // Dust in it, going round and round.
    float dust = texture(uDetail, vec3(vWorld.xy * 0.16 + vec2(uTwos * 0.006, uTwos * -0.004), 4.0)).b;
    c += air * uAir * (0.72 + dust * 0.5);
  }
  c += uLift * (albedo * 0.5 + 0.06);
  c += uMix * uOutline * (pow(1.0 - nv, 1.6) + 0.07);
  // How far back it is goes along, for whoever wants to know.
  gl_FragColor = vec4(c, mix(1.0, dot(vWorld, uWay.xyz) + uWay.w, uDeep));
}`;

export interface LampLight {
  x: number;
  y: number;
  z: number;
  color: string;
  power: number;
  /** How quickly it falls off. */
  fall: number;
}

export interface Set3 {
  /** The uniforms every piece of stuff shares. */
  uniforms: Record<string, IUniform>;
  rooms: number;
}

/** What is the same for everything in a house: its rooms and its lamps. */
export function makeSet(
  house: House,
  prints: DataArrayTexture,
  weather: Readonly<Record<string, IUniform>>,
  cut: readonly [number, number, number, number] = [-0.34, 18.54, -0.24, 8.2],
  pools = POOLS
): Set3 {
  const n = house.rooms.length;
  return {
    rooms: n,
    uniforms: {
      ...weather,
      uLit: { value: null },
      uLitOn: { value: 0 },
      uQuick: { value: 0 },
      uLitSize: { value: new Vector2(4, 4) },
      uLitAt: { value: new Matrix4() },
      uMirror: { value: null },
      uMirrorOn: { value: 0 },
      uDeep: { value: 0 },
      uWay: { value: new Vector4(0, 0, 1, 0) },
      uWayWas: { value: new Vector4(0, 0, 1, 0) },
      uInside: { value: 0 },
      uAir: { value: 0 },
      uHers: { value: new Vector4(0, 0, 0, 0) },
      uHersRoom: { value: -1 },
      uPools: { value: pools.map((p) => new Vector4(...p)) },
      uCut: { value: new Vector4(...cut) },
      uDetail: { value: detailTexture() },
      uPrints: { value: prints },
      uRooms: {
        value: house.rooms.map((r) => new Vector4(r.x0, r.x1, r.f, 0)),
      },
      uLampAt: {
        value: Array.from({ length: n * LAMPS }, () => new Vector4(0, 0, 0, 1)),
      },
      uLampColor: {
        value: Array.from({ length: n * LAMPS }, () => new Color(0, 0, 0)),
      },
      uBounce: { value: house.rooms.map(() => new Color(0.02, 0.02, 0.03)) },
      uKeyDir: { value: new Vector3(-0.42, 0.62, 0.66).normalize() },
      uKeyColor: { value: new Color("#b4c3e2").multiplyScalar(0.62) },
      uSky: { value: new Color("#46607f").multiplyScalar(0.42) },
    },
  };
}

export interface Ways {
  isDouble?: boolean;
  /** See models/fourth.ts. */
  isFore?: boolean;
  /** 0 to 1: how far out this layer of fluff is. */
  shell?: number;
  fuzz?: number;
}

/** Laid over the picture: how far back what is under it is stays as it was. */
export const OVER = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;
/** The same, and only ever brighter. */
export const SHINE = { ...OVER, blendDst: OneFactor } as const;

/** A material for one thing: its own tint and glow, and the set's light. */
export function stuffOf(set: Set3, ways: Ways = {}): ShaderMaterial {
  const mat = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: COMMON.replace("ROOM_COUNT", String(set.rooms)) + FRAG,
    uniforms: UniformsUtils.merge([
      UniformsLib.lights,
      {
        uMix: { value: new Color("#ffcf70") },
        uMixAmount: { value: 0 },
        uLift: { value: 0 },
        uOutline: { value: 0 },
        uSee: { value: 0 },
        uFore: { value: ways.isFore ? 1 : 0 },
        /** A lamp of its own: on, or off. */
        uGlowUp: { value: 1 },
        uShell: { value: ways.shell ?? 0 },
        uFuzz: { value: ways.fuzz ?? 0.03 },
      },
    ]),
    lights: true,
    vertexColors: true,
    side: ways.isDouble ? DoubleSide : FrontSide,
    defines: ways.shell === undefined ? {} : { SHELL: "" },
  });
  Object.assign(mat.uniforms, set.uniforms);
  return mat;
}

/**
 * A line of light round something: its own shape again, a hair bigger and
 * inside out, so that only the edge of it shows.
 */
export function edgeOf(color: Color): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    ...OVER,
    uniforms: {
      uColor: { value: color },
      uWide: { value: 0.03 },
      uPower: { value: 0 },
    },
    // Set back a little, so that it never shows through the thing itself.
    vertexShader: `uniform float uWide; void main(){ vec4 at = modelViewMatrix * vec4(position + normalize(normal) * uWide, 1.0); gl_Position = projectionMatrix * at; vec4 back = projectionMatrix * vec4(at.xy, at.z - 0.3, 1.0); gl_Position.z = back.z / back.w * gl_Position.w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPower; void main(){ gl_FragColor = vec4(uColor * 1.15, uPower); }`,
  });
}

/** Drawings on canvases, as one texture with a layer each. */
export function printTexture(
  pages: readonly HTMLCanvasElement[]
): DataArrayTexture {
  const n = pages[0].width;
  const data = new Uint8Array(n * n * 4 * pages.length);
  pages.forEach((page, i) => {
    data.set(
      page.getContext("2d")!.getImageData(0, 0, n, n).data,
      i * n * n * 4
    );
  });
  const t = new DataArrayTexture(data, n, n, pages.length);
  t.colorSpace = "srgb";
  t.wrapS = 1000;
  t.wrapT = 1000;
  t.magFilter = LinearFilter;
  t.minFilter = 1008;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
