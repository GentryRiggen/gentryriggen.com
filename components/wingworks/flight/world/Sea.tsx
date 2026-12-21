"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  type ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import type { World } from "@/lib/wingworks/world/world";
import { SKY, SUN } from "../../look/goldenHour";

/** Half the side of the square the depth picture covers, m. */
const REACH = 1200;
const TEXELS = 256;
/** Heights are stored from -RANGE/2 to +RANGE/2 m. */
const RANGE = 20;

/** The sea floor's height under every texel, packed in a byte. */
function depthTexture(world: World): DataTexture {
  const data = new Uint8Array(TEXELS * TEXELS * 4);
  for (let j = 0; j < TEXELS; j++) {
    for (let i = 0; i < TEXELS; i++) {
      const x = ((i + 0.5) / TEXELS) * 2 * REACH - REACH;
      const z = ((j + 0.5) / TEXELS) * 2 * REACH - REACH;
      const h = world.heightAt(x, z);
      const v = Math.round(Math.min(1, Math.max(0, h / RANGE + 0.5)) * 255);
      const k = (j * TEXELS + i) * 4;
      data[k] = v;
      data[k + 1] = v;
      data[k + 2] = v;
      data[k + 3] = 255;
    }
  }
  const t = new DataTexture(data, TEXELS, TEXELS, RGBAFormat);
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

const VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

// Colour by depth (turquoise shallows, a foam line that laps at the beach,
// deep blue offshore with broad soft patches), small flat wave facets that
// drift, the sky's haze at grazing angles and a warm sun glint.
const FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D uDepth;
  uniform float uReach;
  uniform float uRange;
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uMid;
  uniform vec3 uDeep;
  uniform vec3 uFar;
  uniform vec3 uFoam;
  uniform vec3 uSky;
  uniform vec3 uGlint;
  uniform vec3 uSunDir;
  varying vec3 vWorld;

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
               mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
               u.y);
  }
  // A corner of the wave lattice: its height bobs on its own phase.
  vec3 corner(vec2 c, float cell, float amp) {
    float ph = hash2(c) * 6.2831;
    float y = sin(uTime * 0.9 + ph) * amp
      + sin(dot(c, vec2(0.7, 0.45)) + uTime * 0.6) * amp * 0.6;
    return vec3(c.x * cell, y, c.y * cell);
  }

  void main() {
    vec2 uv = vWorld.xz / (2.0 * uReach) + 0.5;
    float h = -uRange * 0.5;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0)
      h = (texture2D(uDepth, uv).r - 0.5) * uRange;
    float depth = -h;

    vec3 toCam = cameraPosition - vWorld;
    float dist = length(toCam);
    vec3 V = toCam / dist;

    // Flat facets of a gently moving triangle lattice, calmer far away.
    float cell = 11.0;
    float amp = 0.3 * (1.0 - smoothstep(90.0, 650.0, dist));
    vec2 p = vWorld.xz / cell;
    vec2 i0 = floor(p);
    vec2 f = p - i0;
    vec3 a = corner(i0, cell, amp);
    vec3 c = corner(i0 + vec2(1.0), cell, amp);
    vec3 b = f.x > f.y
      ? corner(i0 + vec2(1.0, 0.0), cell, amp)
      : corner(i0 + vec2(0.0, 1.0), cell, amp);
    vec3 n = normalize(cross(c - a, b - a));
    if (n.y < 0.0) n = -n;

    // Depth colour, and broad lighter and darker patches out at sea.
    vec3 col = mix(uShallow, uMid, smoothstep(0.2, 3.2, depth));
    col = mix(col, uDeep, smoothstep(3.2, 7.5, depth));
    float blot = vnoise(vWorld.xz / 420.0) * 0.6 + vnoise(vWorld.xz / 130.0 + 7.0) * 0.4;
    col = mix(col, uFar, smoothstep(6.0, 8.0, depth) * (blot - 0.35) * 0.9);

    // Facet light: a touch brighter facing the sun.
    float lit = dot(n, uSunDir) - dot(vec3(0.0, 1.0, 0.0), uSunDir);
    col *= 1.0 + lit * 1.3;

    // Foam: a soft band where the beach meets the sea, lapping in and out.
    float wob = vnoise(vWorld.xz / 18.0 + uTime * 0.05);
    float lap = 0.5 + 0.5 * sin(depth * 9.0 - uTime * 1.3 + wob * 4.0);
    float foam = (1.0 - smoothstep(0.15, 1.1 + wob * 0.6, depth)) * (0.55 + 0.45 * lap);
    foam = max(foam, (1.0 - smoothstep(0.0, 0.25, depth)));
    col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.9);

    // The sky's haze at grazing angles.
    // (Mostly the calm surface's, so the facets don't flicker pale.)
    vec3 nf = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.25));
    float fres = pow(1.0 - max(dot(nf, V), 0.0), 4.0);
    col = mix(col, uSky, fres * 0.38);

    // A warm sun glint: a soft sheen and small sparkles on the facets.
    vec3 R = reflect(-V, n);
    float s = max(dot(R, uSunDir), 0.0);
    col += uGlint * (pow(s, 8.0) * 0.1 + pow(s, 500.0) * 0.4);

    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
    #include <colorspace_fragment>
  }
`;

interface SeaProps {
  world: World;
}

/** The sea, one big plane drawn by its own shader. */
export default function Sea({ world }: SeaProps) {
  const depth = useMemo(() => depthTexture(world), [world]);
  useEffect(() => () => depth.dispose(), [depth]);
  const uniforms = useMemo(() => {
    const u = UniformsUtils.merge([
      UniformsLib.fog,
      {
        uDepth: { value: null },
        uReach: { value: REACH },
        uRange: { value: RANGE },
        uTime: { value: 0 },
        uShallow: { value: new Color("#7fe0d4") },
        uMid: { value: new Color("#2fb3c9") },
        uDeep: { value: new Color("#1b86c9") },
        uFar: { value: new Color("#146cb8") },
        uFoam: { value: new Color("#f7fbf8") },
        uSky: { value: new Color(SKY.horizon) },
        uGlint: { value: new Color("#ffcf86") },
        uSunDir: { value: SUN.clone() },
      },
    ]);
    // Set after the merge, which would clone the texture.
    u.uDepth.value = depth;
    return u;
  }, [depth]);
  const material = useRef<ShaderMaterial>(null);
  useFrame((_, delta) => {
    const m = material.current;
    if (m) m.uniforms.uTime.value += Math.min(delta, 0.1);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[18000, 18000, 1, 1]} />
      <shaderMaterial
        ref={material}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        fog
        toneMapped={false}
      />
    </mesh>
  );
}
