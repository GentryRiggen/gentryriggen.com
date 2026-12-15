"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SceneRuntime } from "./runtime";
import {
  LINE_POINTS,
  MAX_LINES,
  TUG_COUNT,
  createTowState,
  towStateInto,
  TOW_TIMES,
  type TowHull,
  type TowTimes,
} from "./towMotion";
import { buildTugGeometry } from "./tugModel";

/**
 * The tugs and their tow lines (`towMotion.ts`, spec R9): one instanced
 * tug (`tugModel.ts`; its lights glow at night), the lines as one
 * camera-facing ribbon mesh rebuilt each frame (a few hundred vertices),
 * and a foam patch at each tug's stern while it works (one instanced
 * quad). Three draws while the tugs are out, none before; the tugs are in
 * the sea's reflection, the lines and foam are not. Mounted at every tier.
 */

interface TugsProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  /** The story's tow (default the Carnival Triumph's). */
  times?: TowTimes;
}

/** Her ends for the lines (ship frame), from her data. */
export function towHullOf(spec: ShipSpec): TowHull {
  const xs = spec.stations.map((s) => s.x);
  const sternX = Math.min(...xs);
  const bowX = Math.max(...xs);
  return {
    bowX,
    sternX,
    half: spec.beam / 2,
    // Her mooring decks: a little under the top of her hull's side.
    bowZ: spec.depth - 1,
    sternZ: spec.depth - 1,
  };
}

const FOAM_VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  attribute float aFoam;
  varying vec2 vUv;
  varying float vFoam;
  void main() {
    vUv = uv;
    vFoam = aFoam;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const FOAM_FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform float uLight;
  varying vec2 vUv;
  varying float vFoam;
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
  void main() {
    // u: 0 at the stern, 1 far astern; v across. A churned wedge.
    float u = 1.0 - vUv.x;
    float across = abs(vUv.y - 0.5) * 2.0;
    float w = 0.25 + 0.75 * u;
    float body = 1.0 - smoothstep(w * 0.6, w, across);
    float n = noise(vec2(u * 14.0 - uTime * 1.3, vUv.y * 9.0)) * 0.6
      + noise(vec2(u * 31.0 - uTime * 2.1, vUv.y * 21.0)) * 0.4;
    float a = body * (1.0 - u) * (0.35 + 0.65 * n) * vFoam;
    if (a < 0.02) discard;
    gl_FragColor = vec4(vec3(0.86, 0.9, 0.92) * uLight, a * 0.8);
    #include <fog_fragment>
  }
`;

/** The ribbon's width: at least this (m), wider far off so it holds a pixel. */
const LINE_MIN_W = 0.6;
const LINE_W_PER_M = 0.0025;
/** The tow line's colour (a pale synthetic hawser, ours; sRGB). */
const LINE_COLOR = new Color(0xd9c9a0);

export default function Tugs({
  store,
  runtime,
  spec,
  times = TOW_TIMES,
}: TugsProps) {
  const reducedMotion = usePrefersReducedMotion();
  const hull = useMemo(() => towHullOf(spec), [spec]);
  const parts = useMemo(() => {
    const geo = buildTugGeometry();
    const uLights = { value: 0 };
    const mat = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLights = uLights;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute vec3 aGlow;\nvarying vec3 vGlow;"
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvGlow = aGlow;"
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vGlow;\nuniform float uLights;"
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * uLights;"
        );
    };
    mat.customProgramCacheKey = () => "shipwreck-tug";
    const tugs = new InstancedMesh(geo, mat, TUG_COUNT);
    tugs.name = "tugs";
    tugs.frustumCulled = false;
    tugs.count = 0;
    // The lines: two vertices a point, strips per line.
    const verts = MAX_LINES * LINE_POINTS * 2;
    const linePos = new BufferAttribute(new Float32Array(verts * 3), 3);
    linePos.setUsage(DynamicDrawUsage);
    const lineGeo = new BufferGeometry();
    lineGeo.setAttribute("position", linePos);
    const idx: number[] = [];
    for (let l = 0; l < MAX_LINES; l += 1)
      for (let i = 0; i < LINE_POINTS - 1; i += 1) {
        const a = (l * LINE_POINTS + i) * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    lineGeo.setIndex(idx);
    const lineMat = new MeshBasicMaterial({
      color: LINE_COLOR.clone(),
      side: DoubleSide,
    });
    const lines = new Mesh(lineGeo, lineMat);
    lines.name = "tow-lines";
    lines.frustumCulled = false;
    // Foam at each tug's stern.
    const plane = new PlaneGeometry(1, 1);
    // Flat on the sea, u along −x from the stern.
    plane.rotateX(-Math.PI / 2);
    plane.translate(-0.5, 0.05, 0);
    const foamAmt = new InstancedBufferAttribute(
      new Float32Array(TUG_COUNT),
      1
    );
    foamAmt.setUsage(DynamicDrawUsage);
    plane.setAttribute("aFoam", foamAmt);
    const foamMat = new ShaderMaterial({
      vertexShader: FOAM_VERTEX,
      fragmentShader: FOAM_FRAGMENT,
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms: UniformsUtils.merge([
        UniformsLib.fog,
        { uTime: { value: 0 }, uLight: { value: 1 } },
      ]),
    });
    const foam = new InstancedMesh(plane, foamMat, TUG_COUNT);
    foam.name = "tug-foam";
    foam.frustumCulled = false;
    foam.count = 0;
    foam.renderOrder = 1;
    return {
      geo,
      mat,
      uLights,
      tugs,
      lineGeo,
      linePos,
      lineMat,
      lines,
      plane,
      foamAmt,
      foamMat,
      foam,
      dummy: new Object3D(),
      state: createTowState(),
    };
  }, []);

  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.lines, parts.foam);
    return () => {
      for (const o of [parts.lines, parts.foam]) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      parts.geo.dispose();
      parts.mat.dispose();
      parts.tugs.dispose();
      parts.lineGeo.dispose();
      parts.lineMat.dispose();
      parts.plane.dispose();
      parts.foamMat.dispose();
      parts.foam.dispose();
    };
  }, [parts, runtime]);

  useFrame((state) => {
    const frame = runtime.frame;
    const her = frame?.bodies[0];
    const { tugs, foam, lines, dummy } = parts;
    if (!her || runtime.dive) {
      tugs.visible = false;
      foam.visible = false;
      lines.visible = false;
      return;
    }
    const t = store.getState().t;
    const s = towStateInto(t, her, hull, parts.state, times);
    const wall = reducedMotion ? 0 : state.clock.elapsedTime;
    const days = runtime.days;
    const night = days ? 1 - days.day : 1;
    parts.uLights.value = 0.15 + 0.85 * night;
    let n = 0;
    for (let i = 0; i < TUG_COUNT; i += 1) {
      const p = s.tugs[i];
      if (!p.shown) continue;
      // A gentle bob and roll on the swell.
      const bob = Math.sin(wall * 0.9 + i * 1.7) * 0.25;
      dummy.position.set(p.x, bob, p.z);
      dummy.rotation.set(
        Math.sin(wall * 0.7 + i) * 0.03,
        p.yaw,
        Math.sin(wall * 0.5 + i * 2) * 0.015,
        "YXZ"
      );
      dummy.updateMatrix();
      tugs.setMatrixAt(n, dummy.matrix);
      // The foam behind her stern (her wash: when moving or pushing).
      dummy.position.set(
        p.x - Math.cos(p.yaw) * 13,
        0,
        p.z + Math.sin(p.yaw) * 13
      );
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(40, 1, 12);
      dummy.updateMatrix();
      foam.setMatrixAt(n, dummy.matrix);
      dummy.scale.set(1, 1, 1);
      parts.foamAmt.setX(n, Math.min(1, p.speed / 4 + (p.pushing ? 0.6 : 0)));
      n += 1;
    }
    tugs.count = n;
    foam.count = n;
    tugs.visible = n > 0;
    foam.visible = n > 0;
    tugs.instanceMatrix.needsUpdate = true;
    foam.instanceMatrix.needsUpdate = true;
    parts.foamAmt.needsUpdate = true;
    parts.foamMat.uniforms.uTime.value = wall;
    const light = days ? days.white : 1;
    parts.foamMat.uniforms.uLight.value = light;
    // The lines: a ribbon facing the camera, at least a pixel or so wide.
    const cam = state.camera.position;
    const P = parts.linePos.array as Float32Array;
    let any = false;
    for (let l = 0; l < MAX_LINES; l += 1) {
      const pts = s.lines[l];
      const shown = s.lineShown[l];
      any = any || shown;
      for (let i = 0; i < LINE_POINTS; i += 1) {
        const o = (l * LINE_POINTS + i) * 6;
        if (!shown) {
          for (let k = 0; k < 6; k += 1) P[o + k] = 0;
          continue;
        }
        const j0 = Math.max(0, i - 1) * 3;
        const j1 = Math.min(LINE_POINTS - 1, i + 1) * 3;
        const tx = pts[j1] - pts[j0];
        const ty = pts[j1 + 1] - pts[j0 + 1];
        const tz = pts[j1 + 2] - pts[j0 + 2];
        const x = pts[i * 3];
        const y = pts[i * 3 + 1];
        const z = pts[i * 3 + 2];
        const ex = cam.x - x;
        const ey = cam.y - y;
        const ez = cam.z - z;
        // Side: tangent × to-eye.
        let sx = ty * ez - tz * ey;
        let sy = tz * ex - tx * ez;
        let sz = tx * ey - ty * ex;
        const sl = Math.hypot(sx, sy, sz) || 1;
        const w =
          Math.max(LINE_MIN_W, Math.hypot(ex, ey, ez) * LINE_W_PER_M) / 2;
        sx = (sx / sl) * w;
        sy = (sy / sl) * w;
        sz = (sz / sl) * w;
        P[o] = x - sx;
        P[o + 1] = y - sy;
        P[o + 2] = z - sz;
        P[o + 3] = x + sx;
        P[o + 4] = y + sy;
        P[o + 5] = z + sz;
      }
    }
    parts.linePos.needsUpdate = true;
    lines.visible = any;
    parts.lineMat.color.copy(LINE_COLOR).multiplyScalar(0.25 + 0.75 * light);
  }, -1.4);

  return (
    <>
      <primitive object={parts.tugs} />
      <primitive object={parts.lines} />
      <primitive object={parts.foam} />
    </>
  );
}
