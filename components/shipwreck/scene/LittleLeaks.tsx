"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from "three";
import { useStore } from "zustand";
import { dollarPeoplePlan } from "@/lib/shipwreck/leaky/people";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { storyIdOf, type ShipSpec } from "@/lib/shipwreck/ships/types";
import { useWarmProgram } from "./dive/useWarmProgram";
import { BubbleBuffer, LeakBubbles, type BubbleScene } from "./leakBubbles";
import type { SceneRuntime } from "./runtime";

/**
 * A small boat's bubbles, splashes and ripples (`leakBubbles.ts`), one
 * draw of little quads: foam and bubbles face the camera, a ring lies on
 * the water.
 */
export const BUBBLE_GLSL = {
  vertex: /* glsl */ `
  attribute vec4 aPlace;
  attribute vec2 aLook;
  varying vec2 vUv2;
  varying vec2 vLook;
  void main() {
    vUv2 = position.xy * 2.0;
    vLook = aLook;
    vec4 mv;
    if (aLook.x > 1.5) {
      mv = viewMatrix * vec4(aPlace.xyz + vec3(position.x, 0.0, position.y) * aPlace.w, 1.0);
    } else {
      mv = viewMatrix * vec4(aPlace.xyz, 1.0);
      mv.xy += position.xy * aPlace.w;
    }
    gl_Position = projectionMatrix * mv;
  }
`,
  fragment: /* glsl */ `
  varying vec2 vUv2;
  varying vec2 vLook;
  uniform float uLight;
  void main() {
    float r = dot(vUv2, vUv2);
    if (r > 1.0) discard;
    float a;
    vec3 c = vec3(0.82, 0.9, 0.92);
    if (vLook.x < 0.5) {
      a = (1.0 - r) * (1.0 - r * 0.4);
    } else if (vLook.x < 1.5) {
      // A round bubble: a bright rim, clear in the middle, a glint.
      float rim = smoothstep(0.35, 0.95, r) * (1.0 - smoothstep(0.93, 1.0, r));
      vec2 g = vUv2 - vec2(-0.36, 0.4);
      float glint = 1.0 - smoothstep(0.0, 0.07, dot(g, g));
      a = 0.22 + 0.7 * rim + 0.8 * glint;
      c = mix(vec3(0.6, 0.82, 0.84), vec3(1.0), max(rim * 0.8, glint));
    } else {
      // A ripple: a thin pale ring and a fainter one inside.
      float d = sqrt(max(r, 0.0));
      a = (1.0 - smoothstep(0.0, 0.07, abs(d - 0.9)))
        + 0.45 * (1.0 - smoothstep(0.0, 0.08, abs(d - 0.66)));
      a *= 0.75;
    }
    gl_FragColor = vec4(c * uLight, clamp(a, 0.0, 1.0) * vLook.y);
  }
`,
} as const;

/** The bubbles' light by day and by night. */
const DAY_LIGHT = 1;
const NIGHT_LIGHT = 0.22;

interface LittleLeaksProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  /** A daylit scene. */
  day: boolean;
}

export default function LittleLeaks({
  store,
  runtime,
  spec,
  day,
}: LittleLeaksProps) {
  const track = useStore(store, (s) => s.track);
  const done = useStore(store, (s) => s.done);
  const parts = useMemo(() => {
    const buffer = new BubbleBuffer();
    const geometry = new InstancedBufferGeometry();
    const quad = new BufferGeometry();
    quad.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([
          -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
        ]),
        3
      )
    );
    geometry.setAttribute("position", quad.attributes.position);
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const place = new InstancedBufferAttribute(buffer.place, 4);
    const look = new InstancedBufferAttribute(buffer.look, 2);
    place.setUsage(DynamicDrawUsage);
    look.setUsage(DynamicDrawUsage);
    geometry.setAttribute("aPlace", place);
    geometry.setAttribute("aLook", look);
    geometry.instanceCount = 0;
    const material = new ShaderMaterial({
      vertexShader: BUBBLE_GLSL.vertex,
      fragmentShader: BUBBLE_GLSL.fragment,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { uLight: { value: DAY_LIGHT } },
    });
    const mesh = new Mesh(geometry, material);
    mesh.name = "little-leaks";
    mesh.frustumCulled = false;
    mesh.renderOrder = 32;
    return {
      buffer,
      geometry,
      place,
      look,
      material,
      mesh,
      bubbles: new LeakBubbles(),
      scene: null as BubbleScene | null,
    };
  }, []);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts]
  );
  useEffect(() => {
    // The water's mirror leaves them out: they lie on it.
    const list = runtime.noMirror;
    list.push(parts.mesh);
    return () => {
      const i = list.indexOf(parts.mesh);
      if (i >= 0) list.splice(i, 1);
    };
  }, [runtime, parts]);
  useWarmProgram(parts.mesh);

  // Her own people and motorboat, in her own story.
  const people = useMemo(
    () =>
      storyIdOf(spec) === spec.id
        ? { plan: done ? dollarPeoplePlan(track, spec) : null }
        : null,
    [track, done, spec]
  );

  useFrame(() => {
    const s = store.getState();
    const pose = runtime.frame?.bodies[0];
    const hidden =
      !s.track ||
      s.track.frames.length === 0 ||
      !pose ||
      s.preview ||
      s.xray ||
      runtime.dive !== null ||
      runtime.walkInside ||
      runtime.shipGone;
    parts.mesh.visible = !hidden;
    if (hidden || !s.track || !pose) {
      parts.geometry.instanceCount = 0;
      return;
    }
    const scene = (parts.scene ??= {
      spec,
      track: s.track,
      pose,
      t: 0,
      seaY: runtime.seaY,
      people,
    });
    scene.spec = spec;
    scene.track = s.track;
    scene.pose = pose;
    scene.t = s.t;
    scene.seaY = runtime.seaY;
    scene.people = people;
    parts.bubbles.update(scene, parts.buffer);
    parts.geometry.instanceCount = parts.buffer.n;
    parts.place.needsUpdate = true;
    parts.look.needsUpdate = true;
    parts.material.uniforms.uLight.value = day ? DAY_LIGHT : NIGHT_LIGHT;
  }, -1.4);

  return <primitive object={parts.mesh} />;
}
