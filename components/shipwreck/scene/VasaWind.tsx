"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { shipToThree } from "./cameraMath";
import type { SceneRuntime } from "./runtime";
import {
  gustDarkness,
  gustFrontMs,
  SALUTE_PORT,
  SALUTE_PUFF_S,
  SALUTE_T,
  upwindDir,
} from "./vasaMoments";

/**
 * The Vasa's wind on the scene (README "The Vasa's afternoon"): the
 * breeze's cat's-paws drifting over the calm harbour, and each gust as a
 * dark, ruffled patch of water sweeping down the wind onto her starboard
 * side, timed from the same gusts the sim heels her with (`vasaMoments.ts`),
 * so the patch reaches her as her heel begins. And the salute: a puff of
 * white smoke from her foremost starboard gunport as she gets under way.
 * Two draws, nothing allocated per frame. Read off shown time, so a seek
 * shows the right moment.
 */

interface VasaWindProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

/** The most gusts drawn. */
const GUST_SLOTS = 3;
/** The water patch's size (m), kept centred on her. */
const PATCH_M = 2600;

const WATER_VERTEX = /* glsl */ `
  varying vec2 vWorld;
  varying float vDist;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xz;
    vec4 mv = viewMatrix * w;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform float uT;
  uniform float uWall;
  uniform vec2 uHer;
  uniform vec2 uUp;
  uniform vec4 uG[${GUST_SLOTS}];
  uniform vec2 uGs[${GUST_SLOTS}];
  uniform float uN;
  uniform float uBreeze;
  varying vec2 vWorld;
  varying float vDist;

  // Cells wrapped every 256, so sin() never sees a big argument (a huge
  // one is NaN on some GPUs: a black screen through the bloom).
  float hash(vec2 p) {
    p = mod(p, 256.0);
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y);
  }
  float share(vec4 g, float t) {
    float u = t - g.x;
    return smoothstep(0.0, max(g.y, 0.01), u)
      * (1.0 - smoothstep(g.y + g.z, g.y + g.z + max(g.w, 0.01), u));
  }

  void main() {
    vec2 r = vWorld - uHer;
    vec2 side = vec2(-uUp.y, uUp.x);
    float up = dot(r, uUp);
    float across = dot(r, side);
    // The water's own texture drifting down the wind.
    vec2 drift = uUp * uWall * 3.0;
    vec2 q = vec2(dot(vWorld + drift, side), dot(vWorld + drift, uUp));
    float fine = noise(q * vec2(0.9, 0.45)) * 0.6 + noise(q * vec2(2.3, 1.1)) * 0.4;
    // The gusts: each front comes down the wind at its own speed, so the
    // water here feels now what she feels up / speed seconds later.
    float g = 0.0;
    for (int i = 0; i < ${GUST_SLOTS}; i++) {
      if (float(i) < uN) {
        g = max(g, share(uG[i], uT + up / max(uGs[i].x, 1.0)) * uGs[i].y);
      }
    }
    // A ragged band a few hundred metres across.
    float edge = noise(vWorld * 0.006 + 3.7) * 160.0;
    g *= 1.0 - smoothstep(170.0, 360.0, abs(across) + edge);
    // The breeze's cat's-paws: patches drifting down the wind.
    float paws = smoothstep(0.62, 0.86, noise(q * 0.012 + 11.3)) * uBreeze;
    float dark = max(g, paws * 0.3) * (0.4 + 0.6 * fine);
    float fade = exp(-pow(max(vDist, 0.0) * 0.0006, 2.0));
    gl_FragColor = vec4(0.008, 0.022, 0.035, dark * 0.82 * fade);
  }
`;

const PUFF_VERTEX = /* glsl */ `
  attribute vec3 aSeed;
  uniform vec3 uOrigin;
  uniform vec3 uOut;
  uniform vec3 uDown;
  uniform float uAge;
  uniform float uLife;
  uniform float uScale;
  varying float vAlpha;
  varying float vFlash;
  void main() {
    float age = uAge - aSeed.z * 0.5;
    float live = step(0.0, age) * step(age, uLife);
    float a = clamp(age, 0.0, uLife);
    // Out of the gunport fast, then drifting down the wind and rising.
    float out1 = 7.0 * (1.0 - exp(-a * 2.5)) * (0.6 + 0.6 * aSeed.x);
    vec3 spread = vec3(aSeed.x - 0.5, aSeed.y - 0.3, aSeed.z - 0.5)
      * (1.5 + a * 0.5);
    vec3 p = uOrigin + uOut * out1 + uDown * a * 1.3
      + vec3(0.0, a * 0.3, 0.0) + spread;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = 2.0 + a * 0.9;
    gl_PointSize = live * clamp(size * uScale / max(-mv.z, 1.0), 0.0, 400.0);
    float life = clamp(1.0 - a / max(uLife, 0.01), 0.0, 1.0);
    vAlpha = live * life * life * 0.8;
    vFlash = live * (1.0 - smoothstep(0.0, 0.25, a));
  }
`;

const PUFF_FRAGMENT = /* glsl */ `
  uniform float uLight;
  varying float vAlpha;
  varying float vFlash;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = dot(p, p) * 4.0;
    if (r > 1.0) discard;
    vec3 smoke = vec3(0.9, 0.88, 0.84) * uLight;
    vec3 c = mix(smoke, vec3(4.0, 2.2, 0.8), vFlash);
    gl_FragColor = vec4(c, vAlpha * (1.0 - r));
  }
`;

/** Her GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const VASA_WIND_GLSL = {
  waterVertex: WATER_VERTEX,
  waterFragment: WATER_FRAGMENT,
  puffVertex: PUFF_VERTEX,
  puffFragment: PUFF_FRAGMENT,
} as const;

/** Puffs in the salute's smoke. */
const PUFFS = 18;

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export default function VasaWind({ store, runtime, spec }: VasaWindProps) {
  const track = useStore(store, (s) => s.track);
  const windRun = useStore(store, (s) => s.windRun);
  const xray = useStore(store, (s) => s.xray);
  const wind = spec.heel?.wind ?? null;
  const parts = useMemo(() => {
    const water = new ShaderMaterial({
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uT: { value: 0 },
        uWall: { value: 0 },
        uHer: { value: new Vector2() },
        uUp: { value: new Vector2(0, 1) },
        uG: {
          value: Array.from({ length: GUST_SLOTS }, () => new Vector4()),
        },
        uGs: {
          value: Array.from({ length: GUST_SLOTS }, () => new Vector2(1, 0)),
        },
        uN: { value: 0 },
        uBreeze: { value: 1 },
      },
    });
    const plane = new PlaneGeometry(PATCH_M, PATCH_M, 1, 1);
    plane.rotateX(-Math.PI / 2);
    const sea = new Mesh(plane, water);
    sea.name = "vasa-gust-water";
    sea.position.y = 0.04;
    sea.renderOrder = 1;
    sea.frustumCulled = false;

    const seeds = new Float32Array(PUFFS * 3);
    for (let i = 0; i < PUFFS; i += 1) {
      seeds[i * 3] = hash(i, 1);
      seeds[i * 3 + 1] = hash(i, 2);
      seeds[i * 3 + 2] = hash(i, 3);
    }
    const geo = new BufferGeometry();
    geo.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(PUFFS * 3), 3)
    );
    geo.setAttribute("aSeed", new BufferAttribute(seeds, 3));
    const smoke = new ShaderMaterial({
      vertexShader: PUFF_VERTEX,
      fragmentShader: PUFF_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uOrigin: { value: new Vector3() },
        uOut: { value: new Vector3(0, 0, 1) },
        uDown: { value: new Vector3(0, 0, -1) },
        uAge: { value: -1 },
        uLife: { value: SALUTE_PUFF_S },
        uScale: { value: 600 },
        uLight: { value: 1 },
      },
    });
    const puff = new Points(geo, smoke);
    puff.name = "vasa-salute";
    puff.frustumCulled = false;
    return { water, sea, smoke, puff };
  }, []);
  useEffect(
    () => () => {
      parts.sea.geometry.dispose();
      parts.water.dispose();
      parts.puff.geometry.dispose();
      parts.smoke.dispose();
    },
    [parts]
  );
  // The sea's reflection leaves both out (the patch lies on the water; the
  // puff would only double).
  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.sea, parts.puff);
    return () => {
      for (const o of [parts.sea, parts.puff]) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
    };
  }, [runtime, parts]);

  // The gusts' timing and darkness (none when "No gusts").
  useEffect(() => {
    const u = parts.water.uniforms;
    const gusts = wind && windRun?.gusts !== false ? (wind.gusts ?? []) : [];
    const dark = wind ? gustDarkness(wind) : [];
    const n = Math.min(GUST_SLOTS, gusts.length);
    for (let i = 0; i < n; i += 1) {
      const g = gusts[i];
      (u.uG.value as Vector4[])[i].set(g.t, g.riseS, g.holdS, g.fallS);
      (u.uGs.value as Vector2[])[i].set(gustFrontMs(g), dark[i]);
    }
    u.uN.value = n;
    if (wind) {
      const [ux, uz] = upwindDir(wind);
      (u.uUp.value as Vector2).set(ux, uz);
    }
  }, [parts, wind, windRun]);

  // Where the salute was fired: her foremost starboard gunport, with her
  // run back along her heading to the moment (as the ship rig poses her).
  const salute = useMemo(() => {
    if (!track || track.frames.length === 0) return null;
    const b0 = track.frames[0].bodies[0];
    const d = (spec.headway?.startMs ?? 0) * SALUTE_T;
    const pose = {
      ...b0,
      x: b0.x + Math.cos(b0.yaw) * d,
      y: b0.y + Math.sin(b0.yaw) * d,
    };
    const at = shipToThree(pose, SALUTE_PORT);
    const beyond = shipToThree(pose, [
      SALUTE_PORT[0],
      SALUTE_PORT[1] - 10,
      SALUTE_PORT[2],
    ]);
    const out = new Vector3(
      beyond[0] - at[0],
      beyond[1] - at[1],
      beyond[2] - at[2]
    ).normalize();
    return { at: new Vector3(...at), out };
  }, [track, spec]);

  useFrame((state) => {
    const s = store.getState();
    const shown = !runtime.dive;
    const t = s.t;
    const u = parts.water.uniforms;
    u.uT.value = t;
    u.uWall.value = state.clock.elapsedTime;
    const body = runtime.frame?.bodies[0];
    if (body) {
      (u.uHer.value as Vector2).set(body.x, -body.y);
      parts.sea.position.x = body.x;
      parts.sea.position.z = -body.y;
    }
    parts.sea.visible = shown && !xray;
    // The salute's smoke.
    const age = t - SALUTE_T;
    const su = parts.smoke.uniforms;
    parts.puff.visible =
      shown && salute !== null && age >= 0 && age <= SALUTE_PUFF_S + 1;
    if (salute) {
      (su.uOrigin.value as Vector3).copy(salute.at);
      (su.uOut.value as Vector3).copy(salute.out);
    }
    if (wind) {
      const [ux, uz] = upwindDir(wind);
      (su.uDown.value as Vector3).set(-ux, 0, -uz);
    }
    su.uAge.value = age;
    const h = state.size.height * state.viewport.dpr;
    const fov = "fov" in state.camera ? (state.camera.fov as number) : 42;
    su.uScale.value = h / (2 * Math.tan((fov * Math.PI) / 360));
  }, -1.3);

  return (
    <>
      <primitive object={parts.sea} />
      <primitive object={parts.puff} />
    </>
  );
}
