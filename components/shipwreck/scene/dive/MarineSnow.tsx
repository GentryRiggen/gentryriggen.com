"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
import type { SceneRuntime } from "../runtime";
import { DIVE_LAMP, DIVE_LAMP_COLOR, placeDiveLamp } from "./diveLight";
import { useWarmProgram } from "./useWarmProgram";

/**
 * Marine snow (spec R15): a few hundred specks of drifting stuff round
 * the sub, sinking slowly and swaying, lit by the searchlight's beam (and
 * a little by what daylight is left), fading into the fog. The strongest
 * "you are deep" cue and nearly free: one `Points` draw, every speck
 * placed in the vertex shader (a box round the camera that wraps as it
 * moves), nothing written per frame but a few uniforms. Reduced motion
 * (R29): the specks still drift (the water moving, not the camera) but
 * never twinkle.
 */

/** How many specks (spec: ≤ 600). */
export const SNOW_COUNT = 520;
/** The box round the camera they wrap in (m, each side). */
export const SNOW_BOX_M = 18;

export const SNOW_GLSL = {
  vertex: /* glsl */ `
    attribute float aSeed;
    uniform vec3 uCam;
    uniform vec3 uLampPos;
    uniform vec3 uLampDir;
    uniform float uTime;
    uniform float uBox;
    uniform float uCosOuter;
    uniform float uCosInner;
    uniform float uRange;
    uniform float uLamp;
    uniform float uAmbient;
    uniform float uDensity;
    uniform float uTwinkle;
    uniform float uScale;
    varying float vBright;
    void main() {
      // Sinking slowly, swaying a little, each its own way.
      vec3 drift = vec3(
        sin(uTime * 0.13 + aSeed * 6.2831) * 0.35,
        -uTime * (0.02 + 0.03 * aSeed),
        cos(uTime * 0.11 + aSeed * 12.566) * 0.35
      );
      vec3 rel = mod(position + drift - uCam + uBox * 0.5, uBox) - uBox * 0.5;
      vec3 p = uCam + rel;
      vec3 toP = p - uLampPos;
      float d = length(toP);
      float cosA = dot(toP, uLampDir) / max(d, 0.001);
      float beam = smoothstep(uCosOuter, uCosInner, cosA)
        * (1.0 - smoothstep(0.0, uRange, d))
        / max(1.0 + 0.08 * d * d, 1.0);
      float near = length(rel);
      float fog = exp(-near * near * uDensity * uDensity);
      // Too close to the window: gone (no big blobs on the glass).
      float glass = smoothstep(0.6, 1.4, near);
      float twinkle = 1.0 - uTwinkle * 0.3 * (0.5 + 0.5 * sin(uTime * 2.3 + aSeed * 50.0));
      vBright = (beam * uLamp * 2.2 + uAmbient * 0.35) * fog * glass * twinkle;
      vec4 mv = viewMatrix * vec4(p, 1.0);
      gl_PointSize = clamp((0.035 + 0.03 * aSeed) * uScale / max(-mv.z, 0.1), 1.0, 5.0);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment: /* glsl */ `
    uniform vec3 uColor;
    varying float vBright;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float r = 1.0 - smoothstep(0.15, 0.5, length(c));
      gl_FragColor = vec4(uColor * vBright * r, 1.0);
    }
  `,
};

interface MarineSnowProps {
  runtime: SceneRuntime;
  /** The player asked for less motion: no twinkle (R29). */
  reducedMotion: boolean;
}

export default function MarineSnow({
  runtime,
  reducedMotion,
}: MarineSnowProps) {
  const snow = useMemo(() => {
    const geo = new BufferGeometry();
    const pos = new Float32Array(SNOW_COUNT * 3);
    const seed = new Float32Array(SNOW_COUNT);
    // Seeded, so every dive's snow is the same.
    let a = 4137;
    const rnd = () => {
      a = (a * 1664525 + 1013904223) >>> 0;
      return a / 4294967296;
    };
    for (let i = 0; i < SNOW_COUNT; i += 1) {
      pos[i * 3] = rnd() * SNOW_BOX_M;
      pos[i * 3 + 1] = rnd() * SNOW_BOX_M;
      pos[i * 3 + 2] = rnd() * SNOW_BOX_M;
      seed[i] = rnd();
    }
    geo.setAttribute("position", new BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new BufferAttribute(seed, 1));
    const mat = new ShaderMaterial({
      vertexShader: SNOW_GLSL.vertex,
      fragmentShader: SNOW_GLSL.fragment,
      uniforms: {
        uCam: { value: new Vector3() },
        uLampPos: { value: new Vector3() },
        uLampDir: { value: new Vector3(0, 0, -1) },
        uTime: { value: 0 },
        uBox: { value: SNOW_BOX_M },
        uCosOuter: { value: Math.cos(DIVE_LAMP.angle * 1.1) },
        uCosInner: {
          value: Math.cos(DIVE_LAMP.angle * (1 - DIVE_LAMP.penumbra * 0.8)),
        },
        uRange: { value: 12 },
        uLamp: { value: 0 },
        uAmbient: { value: 0 },
        uDensity: { value: 0.05 },
        uTwinkle: { value: 1 },
        uScale: { value: 800 },
        uColor: { value: new Vector3() },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const c = new Vector3(
      ((DIVE_LAMP_COLOR >> 16) & 0xff) / 255,
      ((DIVE_LAMP_COLOR >> 8) & 0xff) / 255,
      (DIVE_LAMP_COLOR & 0xff) / 255
    );
    (mat.uniforms.uColor.value as Vector3).copy(c);
    const points = new Points(geo, mat);
    points.name = "dive-marine-snow";
    // Placed in the shader round the camera: never culled.
    points.frustumCulled = false;
    points.visible = false;
    return { geo, mat, points };
  }, []);
  useEffect(
    () => () => {
      snow.geo.dispose();
      snow.mat.dispose();
    },
    [snow]
  );
  useWarmProgram(snow.points);

  useFrame((state) => {
    const dive = runtime.dive;
    snow.points.visible = dive !== null;
    if (!dive) return;
    const u = snow.mat.uniforms;
    const cam = state.camera;
    (u.uCam.value as Vector3).copy(cam.position);
    const lampPos = u.uLampPos.value as Vector3;
    // The lamp as the environments hang it, and which way it points.
    const dir = u.uLampDir.value as Vector3;
    placeDiveLamp(cam, lampPos, dir);
    dir.sub(lampPos).normalize();
    u.uTime.value = state.clock.elapsedTime;
    const w = dive.water;
    u.uLamp.value = w.lamp;
    u.uAmbient.value = w.ambient;
    u.uDensity.value = w.density;
    u.uRange.value = Math.min(w.lampRangeM, SNOW_BOX_M * 0.5);
    u.uTwinkle.value = reducedMotion ? 0 : 1;
    // Pixels per metre at 1 m: the drawing buffer's height over the view.
    const fov = (cam as { fov?: number }).fov ?? 60;
    u.uScale.value =
      (state.size.height * state.viewport.dpr) /
      (2 * Math.tan((fov * Math.PI) / 360));
  }, -0.7);

  return <primitive object={snow.points} />;
}
