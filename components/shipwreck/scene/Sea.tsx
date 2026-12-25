"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Color,
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { QualityTier } from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "./runtime";
import {
  dayLookOf,
  isDaylit,
  moonAt,
  sunDirection,
  sunDirectionInto,
  type LinearRGB,
  type SceneSettings,
} from "./settings";
import { WAKE_HALF_M } from "./wakeWidth";

/**
 * The sea on the night: flat calm, "like glass". One big quad with a
 * shader: fine ripple normals from procedural noise (nothing downloaded),
 * Fresnel, and at the high tier a planar reflection rendered from a mirrored
 * camera into a half-resolution target whose mip chain blurs it. Lower tiers
 * reflect the sky's gradient only. From below it is the surface seen from
 * under water. The X-ray mode fades it so the hull below the waterline shows.
 */

/** The snow's brightness over its albedo (ours, tuned on her screenshots:
 *  the sunlit floe reads white beside her paint). */
export const ICE_BRIGHT = 1.35;

/** How much more sky the sea shows once the eye is used to the dark. */
const DARK_EYES_SEA = 1.8;

const REFLECTION_SIZE: Record<QualityTier, number> = {
  high: 1024,
  medium: 0,
  low: 0,
};

const vertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vWorld;
  varying vec4 vReflect;
  uniform mat4 uTextureMatrix;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vReflect = uTextureMatrix * world;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

export const SEA_FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  varying vec3 vWorld;
  varying vec4 vReflect;
  uniform sampler2D uReflection;
  uniform float uHasReflection;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uFlash;
  uniform vec3 uDeep;
  uniform vec3 uSkyLow;
  uniform vec3 uSkyHigh;
  uniform vec3 uUnder;
  #ifndef DAY
  // Her lit windows on the water, worked out rather than mirrored (the
  // tiers with no reflection pass): her middle (x, z) and heading, her half
  // length and beam, the lit band's bottom and top (m over her keel), her
  // keel's height, her trim (tan, + by the head) and how lit she is.
  uniform vec4 uGlowAt;
  uniform vec4 uGlowSize;
  uniform vec3 uGlowPose;
  #endif
  #ifdef DAY
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uScatter;
  uniform vec4 uWake;
  uniform float uWakeAmt;
  uniform float uWakeLen;
  #ifdef DAYS
  // Days and nights: white water keeps this much of its day light.
  uniform float uFoamLight;
  #endif
  #ifdef WAKE_PATH
  uniform vec2 uPath[8];
  uniform float uPathN;
  #endif
  #ifdef DAY_RIPPLE
  #define RIPPLE DAY_RIPPLE
  #else
  #define RIPPLE 0.34
  #endif
  #else
  #ifdef NIGHT_RIPPLE
  #define RIPPLE NIGHT_RIPPLE
  #else
  #define RIPPLE 0.18
  #endif
  #endif
  #ifdef NARROW_WAKE
  // Her wake's half-width at the stern (m): a small boat's is narrow.
  uniform float uWakeHalf;
  #endif
  #ifdef MOON
  uniform vec3 uMoonDir;
  uniform float uMoonUp;
  // Seen from one of her sea-view rooms (runtime.walkSeaView, 0..1).
  uniform float uSeaView;
  #endif

  // Value noise and its gradient, for the ripples.
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  #ifdef LAKE
  // A sheltered lake (DaylightLook.lake): no swell, only the breeze's fine
  // ripples in patches, each size gone where it would be finer than a
  // pixel (x: the ripples' fade, y: the larger undulation's).
  float lakeHeight(vec2 p, vec2 keep) {
    float t = uTime;
    float gust = 0.35 + 0.9 * noise(p * 0.018 + vec2(t * 0.03, 0.0));
    float h = noise(p * vec2(0.35, 0.22) + vec2(t * 0.11, t * 0.05)) * 0.5 * keep.y;
    h += noise(p * vec2(1.25, 0.6) + vec2(-t * 0.34, t * 0.16)) * 0.3 * keep.x * gust;
    h += noise(p * vec2(2.7, 1.5) + vec2(t * 0.5, t * 0.3)) * 0.1 * keep.x * gust;
    return h;
  }
  #endif
  float height(vec2 p) {
    float t = uTime;
    float h = noise(p * 0.11 + vec2(t * 0.020, t * 0.013)) * 0.6;
    h += noise(p * 0.37 + vec2(-t * 0.041, t * 0.027)) * 0.25;
    h += noise(p * 1.30 + vec2(t * 0.09, -t * 0.07)) * 0.08;
    // The long, low swell.
    h += sin(p.x * 0.012 + p.y * 0.004 + t * 0.35) * 0.4;
    #ifdef CHOP_DIR
    // A ship's own wind chop (SceneSettings.chop): short waves running
    // downwind, broken up by the noise.
    float along = dot(p, CHOP_DIR);
    h += sin(along * 0.75 - t * 2.2 + noise(p * 0.05) * 6.0) * 0.18;
    h += sin(along * 1.6 + p.x * 0.3 - t * 3.1) * 0.06;
    #endif
    return h;
  }


  #ifdef ICE
  // The pack ice over the sea (the Endurance's story, SceneSettings.ice):
  // white floes to the horizon with the sea only in the leads. Drawn here,
  // in the sea's own pass, so the ice and the water share one surface (no
  // second plane to fight the sea's depth) and her waterline is the sea's.
  uniform vec4 uIceLead;
  uniform vec2 uIcePool;
  uniform vec4 uIceCrack;
  uniform vec3 uIceSun;
  uniform vec3 uIceSky;
  // The floes: cells about 70 m across; x the distance to the nearest seam
  // between two floes (m), y the floe's own random.
  vec2 iceFloes(vec2 p) {
    // Warped, so the floes' edges wander as broken ice does.
    p += vec2(noise(p * 0.02), noise(p * 0.02 + 5.3)) * 40.0
      + vec2(noise(p * 0.11 + 2.1), noise(p * 0.11 + 8.7)) * 6.0;
    vec2 q = p / 70.0;
    vec2 c = floor(q);
    float d1 = 9.0;
    float d2 = 9.0;
    float id = 0.0;
    for (int j = -1; j <= 1; j++)
      for (int i = -1; i <= 1; i++) {
        vec2 g = c + vec2(float(i), float(j));
        vec2 o = vec2(hash(g), hash(g + 17.3)) * 0.8 + 0.1;
        float d = length(q - g - o);
        if (d < d1) { d2 = d1; d1 = d; id = hash(g + 3.7); }
        else if (d < d2) d2 = d;
      }
    // Some seams frozen over (faint), some open and rafted (wider).
    float open = noise(p * 0.03 + 1.7);
    return vec2((d2 - d1) * 35.0 / (0.5 + 1.2 * open), id);
  }
  // How much of the surface at p is ice (1) rather than open water (0),
  // and (y) how close to a lead's edge it is (the wet rim, 0..1).
  vec2 iceCover(vec2 p) {
    float jag = (noise(p * 0.09) - 0.5) * 0.4 + (noise(p * 0.4) - 0.5) * 0.1;
    // The lead round her as the floe lets her go.
    vec2 lp = p - uIceLead.xy;
    float e = 9.0;
    if (uIceLead.z > 0.01 && uIceLead.w > 0.01)
      e = dot(lp / uIceLead.zw, lp / uIceLead.zw) + jag;
    float cover = smoothstep(0.97, 1.03, e);
    float rim = 1.0 - smoothstep(1.0, 1.35, e);
    // The penguins' crack: a narrow dark line.
    vec2 cp = p - uIceCrack.xy;
    float along = abs(dot(cp, uIceCrack.zw));
    float across = abs(dot(cp, vec2(-uIceCrack.w, uIceCrack.z)));
    float cw = 0.9 + 0.6 * noise(p * 0.4);
    float crack = (1.0 - smoothstep(cw - 0.15, cw + 0.15, across))
      * (1.0 - smoothstep(6.0, 8.0, along + 2.0 * noise(p * 0.2)));
    cover *= 1.0 - crack;
    // A few dark leads far off: long cracks of open water here and there.
    float far = smoothstep(260.0, 420.0, length(p));
    if (far > 0.0) {
      vec2 w = p + vec2(noise(p * 0.004) - 0.5, noise(p * 0.004 + 9.0) - 0.5) * 260.0;
      float band = abs(fract(dot(w, vec2(0.0042, 0.0019))) - 0.5) / 0.0046;
      float band2 = abs(fract(dot(w, vec2(-0.0011, 0.0037)) + 0.3) - 0.5) / 0.0039;
      float piece = smoothstep(0.55, 0.62, noise(p * 0.0016 + 4.0));
      float piece2 = smoothstep(0.6, 0.67, noise(p * 0.0017 + 11.0));
      float wide = 4.0 + 9.0 * noise(p * 0.01);
      float open = max(
        (1.0 - smoothstep(wide - 1.0, wide + 1.0, band)) * piece,
        (1.0 - smoothstep(wide * 0.8 - 1.0, wide * 0.8 + 1.0, band2)) * piece2
      );
      cover *= 1.0 - open * far;
    }
    return vec2(cover, rim);
  }
  // The ice's colour at p, lit by the sun and the sky (as three's Lambert
  // lights her: the light over pi).
  vec3 iceColour(vec2 p, float dist, float rim) {
    float near = 1.0 - smoothstep(150.0, 1800.0, dist);
    vec2 f = iceFloes(p);
    // Snow: white, each floe a shade apart, a drift's grain close to.
    vec3 snow = vec3(0.9, 0.93, 0.97) * (0.95 + 0.06 * f.y);
    float grain = noise(p * 0.6) * 0.6 + noise(p * 2.1) * 0.4;
    snow *= 0.96 + 0.05 * mix(0.5, grain, near);
    // The seams between floes: blue-grey, a little rafted.
    float seam = 1.0 - smoothstep(0.4, 1.6 + 1.5 * (1.0 - near), f.x);
    snow = mix(snow, vec3(0.5, 0.62, 0.75), seam * 0.75 * (0.4 + 0.6 * near));
    // The pool round her: new grey ice, thin and smooth.
    float jag = (noise(p * 0.07) - 0.5) * 0.35 + (noise(p * 0.3) - 0.5) * 0.06;
    float pool = 1.0 - smoothstep(0.8, 1.05, length((p - uIceLead.xy) / uIcePool) + jag);
    snow = mix(snow, vec3(0.42, 0.47, 0.52), pool * 0.85);
    // A wet, darker rim along the lead's edge.
    snow = mix(snow, vec3(0.5, 0.6, 0.68), rim * 0.6);
    // The snow's drifts in its normal (close to only).
    float e = 0.5;
    float h0 = noise(p * 0.25) + 0.35 * noise(p * 0.9);
    float hx = noise((p + vec2(e, 0.0)) * 0.25) + 0.35 * noise((p + vec2(e, 0.0)) * 0.9);
    float hz = noise((p + vec2(0.0, e)) * 0.25) + 0.35 * noise((p + vec2(0.0, e)) * 0.9);
    float k = 0.18 * (1.0 - smoothstep(40.0, 400.0, dist)) * (1.0 - pool);
    vec3 nI = normalize(vec3(-(hx - h0) / e * k, 1.0, -(hz - h0) / e * k));
    vec3 light = uIceSun * max(dot(nI, uSunDir), 0.0) + uIceSky;
    return snow * light * (ICE_BRIGHT / 3.14159265);
  }
  #endif

  void main() {
    vec3 toEye = cameraPosition - vWorld;
    float dist = length(toEye);
    vec3 v = toEye / dist;
    // Ripples fade with distance (the glassy look far off).
    float fine = clamp(1.0 - dist / 1600.0, 0.0, 1.0);
    vec2 p = vWorld.xz;
    #ifdef DAY_FLOW
    // A river's flow (DaylightLook.flowMs): the ripples drift toward -x.
    p.x += uTime * DAY_FLOW;
    #endif
    #ifdef LAKE
    float e = 0.22;
    vec2 keep = vec2(1.0 - smoothstep(30.0, 190.0, dist), 1.0 - smoothstep(150.0, 900.0, dist));
    float h0 = lakeHeight(p, keep);
    vec2 grad = vec2(lakeHeight(p + vec2(e, 0.0), keep) - h0, lakeHeight(p + vec2(0.0, e), keep) - h0) / e;
    #else
    float e = 0.6;
    float h0 = height(p);
    vec2 grad = vec2(height(p + vec2(e, 0.0)) - h0, height(p + vec2(0.0, e)) - h0) / e;
    #endif
    vec3 n = normalize(vec3(-grad.x * RIPPLE * fine, 1.0, -grad.y * RIPPLE * fine));

    if (!gl_FrontFacing) {
      // From under the water: the bright window overhead, dark beyond.
      float up = clamp(-v.y, 0.0, 1.0);
      vec3 c = mix(uUnder * 0.25, uUnder, pow(up, 3.0));
      #ifdef DAY
      // Snell's window: the bright sky overhead, the sun in it.
      #ifdef DAYS
      c += smoothstep(0.6, 0.72, up) * vec3(0.35, 0.5, 0.45) * uFoamLight * uFoamLight;
      #else
      c += smoothstep(0.6, 0.72, up) * vec3(0.35, 0.5, 0.45);
      #endif
      c += uSunColor * pow(max(dot(-v, normalize(uSunDir + vec3(0.0, 1.2, 0.0))), 0.0), 60.0) * 1.5;
      #endif
      #ifdef ICE
      // Under the floes the light is dim; bright only in the leads.
      c *= 1.0 - 0.75 * iceCover(vWorld.xz).x;
      #endif
      gl_FragColor = vec4(c, 1.0);
      #include <fog_fragment>
      return;
    }

    float cosT = clamp(dot(n, v), 0.0, 1.0);
    float fres = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
    vec3 r = reflect(-v, n);
    vec3 sky = mix(uSkyLow, uSkyHigh, pow(clamp(r.y, 0.0, 1.0), 0.45));
    vec3 refl = sky;
    if (uHasReflection > 0.5) {
      vec2 uv = vReflect.xy / vReflect.w + n.xz * 0.04 * fine;
      // Blur grows with distance and ripple slope (mip bias).
      float bias = clamp(log2(dist / 120.0), 0.0, 3.0);
      vec3 mirror = texture2D(uReflection, uv, bias).rgb;
      #ifdef SOFT_MIRROR
      // A ship's own night (the Concordia's harbour lights): four more
      // taps, stretched up and down the water as lights on a chop are,
      // so the small bright points do not show the mips' squares.
      vec2 so = vec2(0.0012, 0.0035) * (1.0 + bias);
      mirror = mirror * 0.28
        + texture2D(uReflection, uv + vec2(so.x, so.y), bias).rgb * 0.18
        + texture2D(uReflection, uv - vec2(so.x, so.y), bias).rgb * 0.18
        + texture2D(uReflection, uv + vec2(-so.x, so.y * 2.0), bias + 0.5).rgb * 0.18
        + texture2D(uReflection, uv + vec2(so.x, -so.y * 2.0), bias + 0.5).rgb * 0.18;
      #endif
      #ifdef DAY_MIRROR
      // A rougher sea (DaylightLook.mirror): the mirror image faint.
      refl = mix(sky, mirror + sky * 0.15, DAY_MIRROR);
      #else
      refl = mirror + sky * 0.15;
      #endif
    }
    #ifdef DAY
    // The sea in the sun: blue-green water lit from within, the sky's
    // reflection, the glitter of the sun on the ripples, and her wake.
    vec3 body = uDeep + uScatter * max(uSunDir.y, 0.0) * (0.7 + 0.3 * n.y);
    #ifdef DAY_FLOW
    // Silt streaks drawn out along the flow, drifting with it, fading far
    // off (where they would shimmer).
    float streak = noise(vec2(p.x * 0.012, vWorld.z * 0.09))
      + 0.5 * noise(vec2(p.x * 0.03 + 7.0, vWorld.z * 0.25));
    body *= 1.0 + (streak - 0.75) * 0.35 * fine;
    #endif
    #ifdef DAY_FLOW
    // Silty river water: its own colour holds further toward the horizon
    // (the sky's reflection weaker than over clear sea water).
    vec3 c = mix(body, refl, clamp(fres * 0.65 + 0.03, 0.0, 1.0));
    #else
    vec3 c = mix(body, refl, clamp(fres * 1.1 + 0.05, 0.0, 1.0));
    #endif
    float sd = max(dot(r, uSunDir), 0.0);
    c += uSunColor * (pow(sd, 700.0) * 30.0 + pow(sd, 50.0) * 0.35) * (0.35 + 0.65 * fine);
    float foam = 0.0;
    if (uWakeAmt > 0.0) {
      vec2 rel = vWorld.xz - uWake.xy;
      float s = -dot(rel, uWake.zw);
      float lat = abs(dot(rel, vec2(-uWake.w, uWake.z)));
      #ifdef WAKE_PATH
      // A turning ship: along her stern's path (nearest segment).
      if (uPathN > 1.5) {
        float acc = 0.0;
        float best = 1e9;
        s = -1.0;
        for (int k = 0; k < 7; k++) {
          if (float(k) >= uPathN - 1.0) break;
          vec2 a = uPath[k];
          vec2 ab = uPath[k + 1] - a;
          float l2 = max(dot(ab, ab), 1e-4);
          float u = clamp(dot(vWorld.xz - a, ab) / l2, 0.0, 1.0);
          float d = length(vWorld.xz - a - ab * u);
          if (d < best && (k > 0 || u > 0.0)) {
            best = d;
            s = acc + u * sqrt(l2);
          }
          acc += sqrt(l2);
        }
        lat = best;
      }
      #endif
      if (s > 0.0 && s < uWakeLen) {
        float u = s / max(uWakeLen, 1.0);
        float churn = noise(vWorld.xz * 0.3 + vec2(uTime * 0.21, 0.0)) * 0.6
          + noise(vWorld.xz * 1.1 - vec2(0.0, uTime * 0.37)) * 0.4;
        #ifdef NARROW_WAKE
        float w = uWakeHalf + s * 0.05;
        #else
        float w = 8.0 + s * 0.05;
        #endif
        foam += smoothstep(w, w * 0.15, lat) * (1.0 - u) * (0.3 + 0.7 * churn);
        // The Kelvin wave's arms, 19.5° each side.
        float arm = s * 0.354;
        foam += exp(-pow((lat - arm) / (1.2 + s * 0.012), 2.0)) * (1.0 - u) * 0.35 * churn;
      }
      foam *= uWakeAmt;
    }
    #ifdef WHITECAPS
    // Small whitecaps (a ship's own, DaylightLook.whitecaps): in cells of
    // 14 m a few break at any moment, each a ragged white crest across
    // the wind (it blows along x) that flares in a second, then spreads
    // downwind and thins over a few. Far off, where one would be a
    // flickering pixel, only their average whitening is left.
    // Past 700 m only the average is left: skip the per-cell work there.
    if (dist >= 700.0) {
      foam = max(foam, WHITECAPS * 1.2);
    } else {
      vec2 wp = vWorld.xz / 14.0;
      vec2 cell = floor(wp);
      vec2 f = fract(wp) - 0.5;
      float r1 = hash(cell + 17.0);
      float r2 = hash(cell + 41.0);
      float r3 = hash(cell + 73.0);
      float cyc = uTime / (7.0 + 5.0 * r2) + r1;
      float life = fract(cyc);
      // They break in groups, where the bigger waves of the sea are.
      float group = smoothstep(0.3, 0.8, noise(vWorld.xz / 140.0 + vec2(uTime * 0.02, 0.0)));
      float breaks = step(hash(cell + floor(cyc) * 1.7), WHITECAPS * 14.0 * group);
      vec2 o = (f - (vec2(r1, r2) - 0.5) * 0.4) / (0.5 + 0.7 * r3);
      o.x -= life * 0.3;
      float shape = length(o * vec2(5.0 - life * 2.5, 1.5));
      float tex = noise(vWorld.xz * 0.9 + r1 * 50.0) * 0.6
        + noise(vWorld.xz * 2.7 + r2 * 30.0) * 0.4;
      float flare = smoothstep(0.0, 0.05, life) * (1.0 - smoothstep(0.05, 0.6, life));
      float body = (1.0 - smoothstep(0.22, 0.6, shape + (tex - 0.5) * 0.55));
      float cap = breaks * body * flare * (0.45 + 0.55 * tex) * (0.6 + 0.4 * r3);
      float near = (1.0 - smoothstep(120.0, 700.0, dist));
      foam = max(foam, mix(WHITECAPS * 1.2, cap * 0.8, near));
    }
    #endif
    #ifdef DAYS
    c = mix(c, vec3(0.8, 0.86, 0.88) * uFoamLight, clamp(foam, 0.0, 0.8));
    #else
    c = mix(c, vec3(0.8, 0.86, 0.88), clamp(foam, 0.0, 0.8));
    #endif
    #ifdef ICE
    // The leads' water dark among the floes.
    c *= 0.55;
    vec2 cover = iceCover(vWorld.xz);
    if (cover.x > 0.0) c = mix(c, iceColour(vWorld.xz, dist, cover.y), cover.x);
    #endif
    #ifdef LAKE
    // Clear fresh water: looking down into it, what lies just under shows
    // through, green; toward the far shore only the mirror is left.
    float into = 1.0 - smoothstep(0.05, 0.6, v.y);
    gl_FragColor = vec4(c, uOpacity * clamp(mix(LAKE, 1.0, into) + fres + foam, 0.0, 1.0));
    #else
    gl_FragColor = vec4(c, uOpacity);
    #endif
    #else
    if (uHasReflection < 0.5 && uGlowPose.z > 0.0) {
      vec2 off = vWorld.xz - uGlowAt.xy;
      vec2 side = vec2(-uGlowAt.w, uGlowAt.z);
      float q = dot(off, side);
      float gap = max(abs(q) - uGlowSize.y, 0.0);
      float x0 = dot(off, uGlowAt.zw);
      // Where the mirrored look meets her side.
      float toward = -dot(r.xz, side) * sign(q);
      float ray = gap / max(toward, 0.02);
      float x = x0 + ray * dot(r.xz, uGlowAt.zw);
      float up = r.y * ray - uGlowPose.x + x * uGlowPose.y;
      float ends = 1.0 - smoothstep(uGlowSize.x * 0.82, uGlowSize.x, abs(x));
      float lit = step(0.02, toward) * ends
        * smoothstep(uGlowSize.z, uGlowSize.z + 2.0, up)
        * (1.0 - smoothstep(uGlowSize.w - 4.0, uGlowSize.w, up));
      // Rows of ports low down, the bright decks above them.
      float deck = floor(up / 2.7);
      lit *= 0.35 + 0.65 * smoothstep(uGlowSize.z + 6.0, uGlowSize.z + 13.0, up);
      lit *= 0.45 + 0.8 * noise(vec2(x * 0.45, deck * 7.3));
      refl += vec3(1.0, 0.56, 0.22) * lit * uGlowPose.z * 0.85;
      // And the glow of it all on the water close by.
      float near = exp(-gap * 0.03)
        * (1.0 - smoothstep(uGlowSize.x * 0.7, uGlowSize.x * 1.15, abs(x0)));
      refl += vec3(1.0, 0.5, 0.2) * near * uGlowPose.z * 0.05;
    }
    vec3 c = mix(uDeep, refl, clamp(fres * 1.15 + 0.08, 0.0, 1.0));
    c += uFlash * vec3(0.05, 0.055, 0.06) * fres;
    #ifdef MOON
    // The moon's path on the chop, toward the risen moon (east, away
    // from the island).
    float md = max(dot(r, uMoonDir), 0.0);
    c += vec3(0.85, 0.9, 1.0) * uMoonUp * (pow(md, 500.0) * 10.0 + pow(md, 40.0) * 0.05);
    // From her balcony and sea windows the night sea is lifted a little
    // (a dim blue-green, the sky's sheen and its ripples), so kids see the
    // water down there, not black.
    c += uSeaView * (vec3(0.011, 0.028, 0.038) * (0.8 + 0.4 * fine) + sky * 0.35);
    #endif
    gl_FragColor = vec4(c, uOpacity);
    #endif
    #include <fog_fragment>
  }
`;

interface SeaProps {
  runtime: SceneRuntime;
  quality: QualityTier;
  xray: boolean;
  /** The ship's scene: the afternoon's sea is sunlit, with her wake. */
  settings?: SceneSettings;
  /** Her wake's half-width at the stern (m; `wakeHalfM`). */
  wakeHalfM?: number;
  /** The ship on the stage: her size, for her lights on the water at night. */
  spec?: Pick<ShipSpec, "loa" | "beam" | "draught">;
}

export default function Sea({
  runtime,
  quality,
  xray,
  settings,
  wakeHalfM = WAKE_HALF_M,
  spec,
}: SeaProps) {
  // Days and nights (the Carnival Triumph): the sunlit sea's program, its
  // colours from `runtime.days` each frame (dark at night).
  const days = settings?.timeOfDay === "days";
  const day = settings ? isDaylit(settings) || days : false;
  // (A days scene's own sea: `SceneSettings.daysSea`, the Lexington's.)
  const ownSea = days ? settings?.daysSea : undefined;
  const ripple = settings?.daylight?.ripple ?? ownSea?.ripple;
  const whitecaps = settings?.daylight?.whitecaps ?? ownSea?.whitecaps;
  const mirrorAmt = settings?.daylight?.mirror ?? ownSea?.mirror;
  const flow = settings?.daylight?.flowMs;
  const lake = settings?.daylight?.lake;
  const narrowWake = wakeHalfM < WAKE_HALF_M;
  // Her turn for Kea: the morning's wake follows her stern's path.
  const curved = settings?.wakePath === true;
  // The pack ice (the Endurance's story): drawn in the sea's pass.
  const ice = days && settings?.ice === true;
  // A night with its own chop and moon (the Concordia's): defines only
  // for her, so the Titanic's sea program stays 1.0's.
  const chop = !day ? settings?.chop : undefined;
  const moon = !day ? settings?.moon : undefined;
  const heading = settings?.headingDeg ?? 90;
  // Under the pack ice (the Endurance's story) the sea shows only in the
  // leads: no mirror pass (it would draw the whole scene again for them).
  const size = ice ? 0 : REFLECTION_SIZE[quality];
  const { gl, scene, camera } = useThree();

  const target = useMemo(() => {
    if (size === 0) return null;
    const t = new WebGLRenderTarget(size, size, {
      type: HalfFloatType,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
      generateMipmaps: true,
      depthBuffer: true,
    });
    return t;
  }, [size]);
  useEffect(() => () => target?.dispose(), [target]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: SEA_FRAGMENT,
        side: DoubleSide,
        fog: true,
        // A ship's own ripple strength (`DaylightLook.ripple`) is a define:
        // the Lusitania's program stays 1.1's.
        defines: day
          ? {
              DAY: "",
              ...(ripple !== undefined
                ? { DAY_RIPPLE: ripple.toFixed(3) }
                : {}),
              ...(curved ? { WAKE_PATH: "" } : {}),
              ...(whitecaps !== undefined
                ? { WHITECAPS: whitecaps.toFixed(3) }
                : {}),
              ...(mirrorAmt !== undefined
                ? { DAY_MIRROR: mirrorAmt.toFixed(3) }
                : {}),
              ...(flow !== undefined ? { DAY_FLOW: flow.toFixed(3) } : {}),
              ...(lake !== undefined ? { LAKE: lake.toFixed(3) } : {}),
              ...(narrowWake ? { NARROW_WAKE: "" } : {}),
              ...(days ? { DAYS: "" } : {}),
              ...(ice ? { ICE: "", ICE_BRIGHT: ICE_BRIGHT.toFixed(3) } : {}),
            }
          : {
              ...(chop !== undefined
                ? {
                    NIGHT_RIPPLE: chop.toFixed(3),
                    // Downwind: the north-east wind blows toward 225°.
                    CHOP_DIR: `vec2(${Math.cos(((225 - heading) * Math.PI) / 180).toFixed(4)}, ${Math.sin(((225 - heading) * Math.PI) / 180).toFixed(4)})`,
                  }
                : {}),
              ...(moon ? { MOON: "", SOFT_MIRROR: "" } : {}),
            },
        uniforms: UniformsUtils.merge([
          UniformsLib.fog,
          {
            uReflection: { value: null },
            uHasReflection: { value: 0 },
            uTextureMatrix: { value: new Matrix4() },
            uTime: { value: 0 },
            uOpacity: { value: 1 },
            uFlash: { value: 0 },
            uDeep: { value: new Color(0x010307) },
            uSkyLow: {
              value: new Color().setRGB(
                0.014,
                0.0195,
                0.032,
                LinearSRGBColorSpace
              ),
            },
            uSkyHigh: {
              value: new Color().setRGB(
                0.0012,
                0.0019,
                0.0048,
                LinearSRGBColorSpace
              ),
            },
            uUnder: { value: new Color(0x1d5a70) },
            uSunDir: { value: new Vector3(0, 1, 0) },
            uSunColor: { value: new Color().setRGB(1, 0.93, 0.82) },
            uScatter: { value: new Color() },
            uWake: { value: new Vector4(0, 0, 1, 0) },
            uWakeAmt: { value: 0 },
            uWakeLen: { value: 0 },
            uWakeHalf: { value: WAKE_HALF_M },
            uPath: {
              value: Array.from({ length: 8 }, () => new Vector2()),
            },
            uPathN: { value: 0 },
            uGlowAt: { value: new Vector4(0, 0, 1, 0) },
            uGlowSize: { value: new Vector4(130, 14, 12, 30) },
            uGlowPose: { value: new Vector3() },
            uMoonDir: { value: new Vector3(0, -1, 0) },
            uMoonUp: { value: 0 },
            uSeaView: { value: 0 },
            uFoamLight: { value: 1 },
            uIceLead: { value: new Vector4() },
            uIcePool: { value: new Vector2(1, 1) },
            uIceCrack: { value: new Vector4(0, 0, 1, 0) },
            uIceSun: { value: new Color() },
            uIceSky: { value: new Color() },
          },
        ]),
      }),
    [
      day,
      days,
      ripple,
      curved,
      whitecaps,
      mirrorAmt,
      flow,
      lake,
      narrowWake,
      chop,
      moon,
      heading,
      ice,
    ]
  );
  // The afternoon's colours (linear): the haze at the horizon, the blue
  // overhead, the water and the light under it.
  useEffect(() => {
    if (!day || !settings) return;
    const u = material.uniforms;
    // (The afternoon's are 1.1's; the morning's a deeper Aegean blue; a
    // ship's own `daylight` over either.)
    const look = dayLookOf(settings);
    const own = settings.daylight;
    const lin = (c: Color, v: LinearRGB) =>
      c.setRGB(v[0], v[1], v[2], LinearSRGBColorSpace);
    lin(u.uDeep.value as Color, own?.seaDeep ?? look.seaDeep);
    lin(u.uScatter.value as Color, own?.seaScatter ?? look.seaScatter);
    (u.uSkyLow.value as Color).set(settings.fog);
    lin(u.uSkyHigh.value as Color, own?.zenith ?? look.zenith);
    lin(u.uUnder.value as Color, own?.seaUnder ?? look.seaUnder);
    (u.uSunColor.value as Color).setRGB(...look.skySun);
    const d = settings.sun
      ? sunDirection(settings.sun, settings.headingDeg ?? 90)
      : [0, 1, 0];
    (u.uSunDir.value as Vector3).set(d[0], d[1], d[2]).normalize();
  }, [day, settings, material]);
  // Fog on the water at night (the Empress's): the sea mirrors the fog,
  // low and high alike (uniforms only: the night's program is unchanged);
  // any other night, the clear sky's (1.0's, as the material starts).
  useEffect(() => {
    if (day) return;
    const u = material.uniforms;
    const low = u.uSkyLow.value as Color;
    const high = u.uSkyHigh.value as Color;
    if (settings?.mist) {
      low.set(settings.fog);
      high.set(settings.fog).multiplyScalar(0.8);
    } else {
      low.setRGB(0.014, 0.0195, 0.032, LinearSRGBColorSpace);
      high.setRGB(0.0012, 0.0019, 0.0048, LinearSRGBColorSpace);
    }
  }, [day, settings, material]);
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    material.uniforms.uReflection.value = target?.texture ?? null;
    material.uniforms.uHasReflection.value = target ? 1 : 0;
  }, [material, target]);

  useEffect(() => {
    material.uniforms.uWakeHalf.value = wakeHalfM;
  }, [material, wakeHalfM]);

  useEffect(() => {
    material.transparent = xray || lake !== undefined;
    material.depthWrite = !xray;
    material.uniforms.uOpacity.value = xray ? 0.28 : 1;
    material.needsUpdate = true;
  }, [material, xray, lake]);

  const geometry = useMemo(() => new PlaneGeometry(80000, 80000), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const mesh = useMemo(() => {
    const m = new Mesh(geometry, material);
    m.rotation.x = -Math.PI / 2;
    m.name = "sea";
    m.renderOrder = -1;
    return m;
  }, [geometry, material]);

  const moonArr = useMemo(() => [0, 0, 0] as [number, number, number], []);
  const mirror = useMemo(
    () => ({
      camera: new PerspectiveCamera(),
      plane: new Plane(),
      clip: new Vector4(),
      q: new Vector4(),
      normal: new Vector3(0, 1, 0),
      eye: new Vector3(),
      look: new Vector3(),
      tmp: new Vector3(),
      bias: new Matrix4().set(
        0.5,
        0,
        0,
        0.5,
        0,
        0.5,
        0,
        0.5,
        0,
        0,
        0.5,
        0.5,
        0,
        0,
        0,
        1
      ),
    }),
    []
  );

  // After the camera rig has moved the camera (priority -1), before the
  // composer renders (priority 1).
  useFrame((state) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uFlash.value = runtime.flash;
    const d = days ? runtime.days : null;
    if (d) {
      // Days and nights: the hour's water, sky and sun (or no sun).
      (u.uDeep.value as Color).setRGB(d.seaDeep[0], d.seaDeep[1], d.seaDeep[2]);
      (u.uScatter.value as Color).setRGB(
        d.seaScatter[0],
        d.seaScatter[1],
        d.seaScatter[2]
      );
      (u.uSkyLow.value as Color).setRGB(
        d.horizon[0],
        d.horizon[1],
        d.horizon[2]
      );
      (u.uSkyHigh.value as Color).setRGB(d.zenith[0], d.zenith[1], d.zenith[2]);
      (u.uUnder.value as Color).setRGB(d.under[0], d.under[1], d.under[2]);
      (u.uSunDir.value as Vector3).set(d.sunDir[0], d.sunDir[1], d.sunDir[2]);
      // The glitter fades as the sun goes down (none at night).
      const g = Math.min(1, Math.max(0, d.sun.elevationDeg + 1) / 3);
      (u.uSunColor.value as Color).setRGB(
        d.sunColor[0] * g,
        d.sunColor[1] * g,
        d.sunColor[2] * g
      );
      u.uFoamLight.value = d.white;
      const iceNow = ice ? runtime.ice : null;
      if (iceNow) {
        const [lx, lz, la, lb] = iceNow.lead;
        (u.uIceLead.value as Vector4).set(lx, lz, la, lb);
        (u.uIcePool.value as Vector2).set(iceNow.pool[0], iceNow.pool[1]);
        const [cx, cz, cc, cs] = iceNow.crack;
        (u.uIceCrack.value as Vector4).set(cx, cz, cc, cs);
        (u.uIceSun.value as Color).setRGB(
          d.sunColor[0] * d.sunIntensity,
          d.sunColor[1] * d.sunIntensity,
          d.sunColor[2] * d.sunIntensity
        );
        (u.uIceSky.value as Color).setRGB(
          d.skyColor[0] * d.skyIntensity,
          d.skyColor[1] * d.skyIntensity,
          d.skyColor[2] * d.skyIntensity
        );
      }
    }
    if (day) {
      const w = runtime.wake;
      (u.uWake.value as Vector4).set(w.x, w.z, w.dx, w.dz);
      u.uWakeAmt.value = w.amount;
      u.uWakeLen.value = w.length;
      if (curved) {
        const path = u.uPath.value as Vector2[];
        for (let k = 0; k < w.pathN && k < path.length; k += 1)
          path[k].set(w.path[k * 2], w.path[k * 2 + 1]);
        u.uPathN.value = w.pathN;
      }
    }
    if (!day && spec) {
      // Her stern half's pose once she breaks (its lights go out last).
      const bodies = runtime.frame?.bodies;
      const b = bodies?.find((p) => p.part === "stern") ?? bodies?.[0];
      const pose = u.uGlowPose.value as Vector3;
      if (b && !runtime.shipGone) {
        (u.uGlowAt.value as Vector4).set(
          b.x,
          -b.y,
          Math.cos(b.yaw),
          -Math.sin(b.yaw)
        );
        (u.uGlowSize.value as Vector4).set(
          spec.loa / 2,
          spec.beam / 2,
          spec.draught + 1.5,
          spec.draught + spec.beam * 0.7
        );
        pose.set(b.z, Math.tan(b.pitch), runtime.lampPower);
      } else pose.z = 0;
    }
    if (moon) {
      const f = runtime.frame;
      const m = moonAt(moon, moon.utcMs + (f ? f.realT : 0) * 1000);
      sunDirectionInto(m, heading, moonArr);
      (u.uMoonDir.value as Vector3).set(moonArr[0], moonArr[1], moonArr[2]);
      u.uSeaView.value = runtime.walkSeaView;
      u.uMoonUp.value =
        Math.min(1, Math.max(0, (m.elevationDeg + 0.5) / 3.5)) * m.lit;
    }
    if (!day && !settings?.mist) {
      const k = 1 + runtime.darkEyes * DARK_EYES_SEA;
      (u.uSkyLow.value as Color).setRGB(
        0.014 * k,
        0.0195 * k,
        0.032 * k,
        LinearSRGBColorSpace
      );
      (u.uSkyHigh.value as Color).setRGB(
        0.0012 * k,
        0.0019 * k,
        0.0048 * k,
        LinearSRGBColorSpace
      );
    }
    // The sea follows the camera so its edge never shows.
    mesh.position.set(camera.position.x, 0, camera.position.z);
    // Inside her the sea is a glimpse through a porthole: no mirror pass.
    // Nor while diving (R20: the sea is not drawn at all then).
    if (
      !target ||
      runtime.walkInside ||
      runtime.dive ||
      camera.position.y < 0.3
    )
      return;
    const cam = camera as PerspectiveCamera;
    const m = mirror;
    const v = m.camera;
    m.eye.copy(cam.position);
    m.eye.y = -m.eye.y;
    m.look.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position);
    m.look.y = -m.look.y;
    v.position.copy(m.eye);
    v.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    v.up.y = -v.up.y;
    v.lookAt(m.look);
    v.far = cam.far;
    v.updateMatrixWorld();
    v.projectionMatrix.copy(cam.projectionMatrix);
    u.uTextureMatrix.value
      .copy(m.bias)
      .multiply(v.projectionMatrix)
      .multiply(v.matrixWorldInverse);
    // Oblique near plane at the sea (Lengyel), so nothing under it reflects.
    m.plane.setFromNormalAndCoplanarPoint(m.normal, m.tmp.set(0, 0, 0));
    m.plane.applyMatrix4(v.matrixWorldInverse);
    m.clip.set(
      m.plane.normal.x,
      m.plane.normal.y,
      m.plane.normal.z,
      m.plane.constant
    );
    const pm = v.projectionMatrix.elements;
    m.q.set(
      (Math.sign(m.clip.x) + pm[8]) / pm[0],
      (Math.sign(m.clip.y) + pm[9]) / pm[5],
      -1,
      (1 + pm[10]) / pm[14]
    );
    m.clip.multiplyScalar(2 / m.clip.dot(m.q));
    pm[2] = m.clip.x;
    pm[6] = m.clip.y;
    pm[10] = m.clip.z + 1;
    pm[14] = m.clip.w;

    renderReflection(gl, scene, v, target, mesh, runtime);
  }, -0.5);

  return <primitive object={mesh} />;
}

/**
 * The sea's reflection: the scene drawn from the mirrored camera into
 * `target`, with the sea itself and what the reflection leaves out
 * (`runtime.unmirrored`) hidden for its render only. Everything is put
 * back even if the render throws: never a sea or a ship left hidden, or
 * the next frame drawn into the reflection. (Outside the component: the
 * React Compiler's lint skips a component with a try/finally.)
 */
function renderReflection(
  gl: WebGLRenderer,
  scene: Scene,
  mirror: PerspectiveCamera,
  target: WebGLRenderTarget,
  mesh: Mesh,
  runtime: SceneRuntime
): void {
  mesh.visible = false;
  const left = runtime.unmirrored;
  const leftShown = left?.visible ?? false;
  if (left) left.visible = false;
  // (Each extra one's visibility kept in a bit: at most 31 of them.)
  const more = runtime.noMirror;
  let shownBits = 0;
  for (let i = 0; i < more.length && i < 31; i += 1) {
    if (more[i].visible) shownBits |= 1 << i;
    more[i].visible = false;
  }
  runtime.reflecting = true;
  const prev = gl.getRenderTarget();
  try {
    gl.setRenderTarget(target);
    gl.clear();
    gl.render(scene, mirror);
  } finally {
    gl.setRenderTarget(prev);
    runtime.reflecting = false;
    if (left) left.visible = leftShown;
    for (let i = 0; i < more.length && i < 31; i += 1)
      more[i].visible = (shownBits & (1 << i)) !== 0;
    mesh.visible = true;
  }
}
