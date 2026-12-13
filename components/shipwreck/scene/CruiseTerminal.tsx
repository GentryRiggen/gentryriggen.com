"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  NearestFilter,
  RepeatWrapping,
  SRGBColorSpace,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "./runtime";
import {
  buildTerminalGeometry,
  waterGlowsOf,
  type TerminalOptions,
} from "./terminalModel";

/**
 * A cruise terminal at a ship's berth (`terminalModel.ts`): the quay,
 * the terminal, the garage, the people waving and, for Mobile, the city
 * and its tower. One lit mesh (its windows and lamps glow at night from
 * a small window texture, `uLights`) and, at night, the lights' glow on
 * the water in front of it (one additive draw). Shown from `fromT` (shown
 * s). Placed by its quay face: `x`, `y` (earth) and `yawDeg` the berth's
 * heading; the land is on the berth's starboard side.
 */

export interface TerminalPlace {
  /** Earth position of the quay face's middle (m) and its heading (deg). */
  x: number;
  y: number;
  yawDeg: number;
}

interface CruiseTerminalProps extends TerminalOptions {
  store: PlaybackStore;
  runtime: SceneRuntime;
  place: TerminalPlace;
  /** Shown from this shown second. */
  fromT: number;
}

export function windowTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const n = 32;
  const c = document.createElement("canvas");
  c.width = n * 4;
  c.height = n * 4;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = "#000000";
  g.fillRect(0, 0, c.width, c.height);
  let a = 2013;
  const rnd = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  // Each 4×4 cell a window: lit warm, lit cool, or dark (a few).
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1) {
      const r = rnd();
      const k = 0.55 + 0.45 * rnd();
      g.fillStyle =
        r < 0.3
          ? "#0b0b0b"
          : r < 0.8
            ? `rgb(${Math.round(255 * k)},${Math.round(210 * k)},${Math.round(140 * k)})`
            : `rgb(${Math.round(210 * k)},${Math.round(225 * k)},${Math.round(255 * k)})`;
      g.fillRect(i * 4 + 1, j * 4 + 1, 3, 2);
    }
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = NearestFilter;
  t.colorSpace = SRGBColorSpace;
  return t;
}

const GLOW_VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  attribute vec2 aUv;
  attribute float aK;
  varying vec2 vUv;
  varying float vK;
  void main() {
    vUv = aUv;
    vK = aK;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const GLOW_FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform float uLights;
  varying vec2 vUv;
  varying float vK;
  void main() {
    float across = abs(vUv.x - 0.5) * 2.0;
    float shimmer = 0.6 + 0.4 * sin(vUv.y * 60.0 - uTime * 2.0 + vUv.x * 9.0)
      * sin(vUv.y * 23.0 + uTime * 1.3);
    float a = exp(-across * across * 5.0) * (1.0 - vUv.y) * shimmer * vK * uLights;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * a, 1.0);
    #ifdef USE_FOG
    // Additive: fades into the haze (not toward its colour).
    float f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    gl_FragColor.rgb *= 1.0 - f;
    #endif
  }
`;

export default function CruiseTerminal({
  store,
  runtime,
  place,
  fromT,
  city,
}: CruiseTerminalProps) {
  const reducedMotion = usePrefersReducedMotion();
  const parts = useMemo(() => {
    const group = new Group();
    group.name = city ? "mobile-terminal" : "cruise-terminal";
    const geo = buildTerminalGeometry({ city });
    const win = windowTexture();
    const uLights = { value: 0 };
    const uTime = { value: 0 };
    const uWin = { value: win };
    const mat = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLights = uLights;
      shader.uniforms.uTime = uTime;
      shader.uniforms.uWin = uWin;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
attribute vec3 aGlow;
attribute float aWin;
attribute float aWave;
uniform float uTime;
varying vec3 vGlow;
varying float vWin;
varying vec2 vWinUv;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
vGlow = aGlow;
vWin = aWin;
vWinUv = uv;
if (aWave > 0.0) transformed.x += sin(uTime * 7.0 + aWave * 20.0) * 0.28;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform float uLights;
uniform sampler2D uWin;
varying vec3 vGlow;
varying float vWin;
varying vec2 vWinUv;`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
vec3 winC = texture2D(uWin, vWinUv / 32.0).rgb;
totalEmissiveRadiance += vGlow * mix(vec3(1.0), winC * 1.6, vWin) * uLights;`
        );
    };
    mat.customProgramCacheKey = () => "shipwreck-terminal";
    const mesh = new Mesh(geo, mat);
    mesh.name = "terminal";
    mesh.frustumCulled = false;
    // The lights' glow on the water.
    const glows = waterGlowsOf({ city });
    const pos: number[] = [];
    const uv: number[] = [];
    const k: number[] = [];
    const idx: number[] = [];
    glows.forEach(([x, len, kk], i) => {
      const w = 3.2;
      const o = i * 4;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        pos.push(x + (u - 0.5) * w * (1 + v * 2), 0.08, -2 - v * len);
        uv.push(u, v);
        k.push(kk);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const glowGeo = new BufferGeometry();
    glowGeo.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(pos), 3)
    );
    glowGeo.setAttribute("aUv", new BufferAttribute(new Float32Array(uv), 2));
    glowGeo.setAttribute("aK", new BufferAttribute(new Float32Array(k), 1));
    glowGeo.setIndex(idx);
    const glowMat = new ShaderMaterial({
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      fog: true,
      uniforms: UniformsUtils.merge([
        UniformsLib.fog,
        { uTime: { value: 0 }, uLights: { value: 0 } },
      ]),
    });
    const glow = new Mesh(glowGeo, glowMat);
    glow.name = "terminal-water-glow";
    glow.frustumCulled = false;
    glow.renderOrder = 1;
    group.add(mesh, glow);
    return {
      group,
      geo,
      mat,
      win,
      uLights,
      uTime,
      mesh,
      glow,
      glowGeo,
      glowMat,
    };
  }, [city]);

  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.glow);
    return () => {
      const i = list.indexOf(parts.glow);
      if (i >= 0) list.splice(i, 1);
      parts.geo.dispose();
      parts.mat.dispose();
      parts.win?.dispose();
      parts.glowGeo.dispose();
      parts.glowMat.dispose();
    };
  }, [parts, runtime]);

  useEffect(() => {
    // Earth to three: (x, z, −y); its x along the berth, its z inland
    // (the berth's starboard side).
    const h = (place.yawDeg * Math.PI) / 180;
    parts.group.position.set(place.x, 0, -place.y);
    parts.group.rotation.set(0, h, 0);
  }, [parts, place]);

  useFrame((state) => {
    const t = store.getState().t;
    const shown = t >= fromT && !runtime.dive;
    parts.group.visible = shown;
    if (!shown) return;
    const days = runtime.days;
    const night = days ? 1 - days.day : 1;
    parts.uLights.value = 0.08 + 0.92 * night;
    const wall = reducedMotion ? 0 : state.clock.elapsedTime;
    parts.uTime.value = wall;
    parts.glowMat.uniforms.uTime.value = wall;
    parts.glowMat.uniforms.uLights.value = night;
    parts.glow.visible = night > 0.05;
  }, -1.4);

  return <primitive object={parts.group} />;
}
