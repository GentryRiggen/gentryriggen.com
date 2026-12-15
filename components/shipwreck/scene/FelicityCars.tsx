"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from "three";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import {
  alarmLevel,
  FIRE_DECKS,
  fireState,
} from "@/lib/shipwreck/felicity/fireState";
import type { CarMake } from "@/lib/shipwreck/felicity/carsToasted";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { storyClockS } from "@/lib/shipwreck/ships/clockLapse";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { parkedCars, rand } from "./felicityLayout";
import type { SceneRuntime } from "./runtime";

/**
 * Every one of the Felicity Ace's 3,965 cars, seen through her sides in
 * the see-through view: bright and new, hazard lights flashing while
 * their alarms go, glowing as their deck heats, then slumped black lumps.
 * One instanced draw, only while X-ray is on. Little shapes of our own:
 * no badges.
 */

const PAINT: Record<CarMake, readonly number[]> = {
  audi: [0xf4f6f8, 0x8f9aa5, 0x2c3138, 0x1f3f7a, 0xb01e28],
  porsche: [0xd8232a, 0xf2c415, 0xe9ecef, 0x1d62b5, 0x9aa1a8],
  vw: [0xffffff, 0x3d7fc4, 0x59a36c, 0xb9bec4],
  bentley: [0x174a35, 0x571525, 0xc9c2ae],
  lamborghini: [0x9bea15, 0xff7a00, 0xffe000],
  other: [0xb7bcc2, 0x6a7078],
};

/** A car's size against the plain one: a low wedge to a tall wagon. */
const SIZE: Record<CarMake, readonly [number, number, number]> = {
  audi: [1, 1, 1],
  porsche: [0.96, 0.88, 0.98],
  vw: [0.92, 1.12, 0.96],
  bentley: [1.1, 1.06, 1.04],
  lamborghini: [1, 0.72, 1.06],
  other: [1, 1.05, 1],
};

const VERTEX = /* glsl */ `
  attribute float aPart;
  attribute vec3 iPos;
  attribute vec3 iColor;
  attribute vec3 iSize;
  attribute vec2 iInfo;
  uniform float uHeat[${FIRE_DECKS}];
  uniform float uBurnt[${FIRE_DECKS}];
  uniform float uAlarm;
  uniform float uTime;
  varying vec3 vCol;
  void main() {
    int d = int(iInfo.x + 0.5);
    float heat = uHeat[d];
    // This car goes when its deck's burning reaches its turn.
    float gone = smoothstep(0.0, 0.12, uBurnt[d] * 1.12 - iInfo.y);
    vec3 p = position * iSize;
    // It slumps: flatter, and spread a little.
    p.y *= mix(1.0, 0.42, gone);
    p.xz *= mix(1.0, 1.1, gone);
    vec4 w = modelMatrix * vec4(iPos + p, 1.0);
    gl_Position = projectionMatrix * viewMatrix * w;
    float shade = 0.62 + 0.38 * normal.y + 0.12 * normal.x;
    vec3 col = aPart < 0.5 ? iColor : vec3(0.08, 0.1, 0.13);
    vec3 cold = col * shade;
    float flick = 0.75 + 0.25 * sin(uTime * 9.0 + iInfo.y * 60.0);
    vec3 ember = vec3(1.0, 0.28, 0.04) * flick;
    vec3 coal = vec3(0.055, 0.045, 0.04) * shade + ember * heat * 0.22;
    // Hottest just as it goes.
    float going = gone * (1.0 - gone) * 4.0;
    vec3 c = mix(cold, coal, gone) + ember * (going * 1.5 + heat * (1.0 - gone) * 0.18);
    if (aPart > 1.5) {
      // Hazard lights, each car at its own beat.
      float beat = step(0.5, fract(uTime * (1.3 + iInfo.y) + iInfo.y * 7.0));
      float on = step(iInfo.y * 0.98, uAlarm) * step(0.01, heat) * beat;
      c = mix(c, vec3(2.6, 1.15, 0.1), on * (1.0 - gone));
    }
    vCol = c;
  }
`;
const FRAGMENT = /* glsl */ `
  varying vec3 vCol;
  void main() {
    gl_FragColor = vec4(vCol, 1.0);
  }
`;

/** One little car: a body, a glass cabin and four lights. Three axes,
 *  wheels on the deck, 4.4 × 1.45 × 1.85 m. */
function carGeometry(): InstancedBufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const part: number[] = [];
  type P = readonly [number, number, number];
  const quad = (a: P, b: P, c: P, d: P, n: P, k: number) => {
    for (const p of [a, b, c, a, c, d]) {
      pos.push(...p);
      nor.push(...n);
      part.push(k);
    }
  };
  // A block narrowing from its foot to its top.
  const block = (
    x0: number,
    x1: number,
    tx0: number,
    tx1: number,
    w: number,
    tw: number,
    y0: number,
    y1: number,
    k: number
  ) => {
    quad(
      [tx0, y1, tw],
      [tx1, y1, tw],
      [tx1, y1, -tw],
      [tx0, y1, -tw],
      [0, 1, 0],
      k
    );
    quad([x0, y0, w], [x1, y0, w], [tx1, y1, tw], [tx0, y1, tw], [0, 0, 1], k);
    quad(
      [x1, y0, -w],
      [x0, y0, -w],
      [tx0, y1, -tw],
      [tx1, y1, -tw],
      [0, 0, -1],
      k
    );
    quad(
      [x1, y0, w],
      [x1, y0, -w],
      [tx1, y1, -tw],
      [tx1, y1, tw],
      [1, 0, 0],
      k
    );
    quad(
      [x0, y0, -w],
      [x0, y0, w],
      [tx0, y1, tw],
      [tx0, y1, -tw],
      [-1, 0, 0],
      k
    );
  };
  block(-2.2, 2.2, -2.1, 1.9, 0.92, 0.88, 0.25, 0.85, 0);
  block(-1.7, 0.9, -1.2, 0.2, 0.85, 0.66, 0.85, 1.42, 1);
  for (const z of [-0.7, 0.7])
    for (const [x, n] of [
      [2.24, 1],
      [-2.24, -1],
    ] as const) {
      const a: P = [x, 0.5, z - 0.22 * n];
      const b: P = [x, 0.5, z + 0.22 * n];
      const c: P = [x, 0.78, z + 0.22 * n];
      const d: P = [x, 0.78, z - 0.22 * n];
      quad(b, a, d, c, [n, 0, 0], 2);
    }
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("aPart", new BufferAttribute(new Float32Array(part), 1));
  return g;
}

interface FelicityCarsProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function FelicityCars({
  store,
  runtime,
  spec,
}: FelicityCarsProps) {
  const reducedMotion = usePrefersReducedMotion();
  const parts = useMemo(() => {
    const cars = parkedCars(spec);
    const n = cars.length;
    const geo = carGeometry();
    const iPos = new Float32Array(n * 3);
    const iColor = new Float32Array(n * 3);
    const iSize = new Float32Array(n * 3);
    const iInfo = new Float32Array(n * 2);
    const c = new Color();
    cars.forEach((car, i) => {
      iPos.set([car.x, car.z, -car.y], i * 3);
      const tins = PAINT[car.make];
      c.setHex(tins[Math.floor(rand(i, 8) * tins.length)]);
      iColor.set([c.r, c.g, c.b], i * 3);
      iSize.set(SIZE[car.make], i * 3);
      iInfo.set([car.deck, car.order], i * 2);
    });
    geo.setAttribute("iPos", new InstancedBufferAttribute(iPos, 3));
    geo.setAttribute("iColor", new InstancedBufferAttribute(iColor, 3));
    geo.setAttribute("iSize", new InstancedBufferAttribute(iSize, 3));
    geo.setAttribute("iInfo", new InstancedBufferAttribute(iInfo, 2));
    geo.instanceCount = n;
    const mat = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uHeat: { value: new Array<number>(FIRE_DECKS).fill(0) },
        uBurnt: { value: new Array<number>(FIRE_DECKS).fill(0) },
        uAlarm: { value: 0 },
        uTime: { value: 0 },
      },
    });
    const mesh = new Mesh(geo, mat);
    mesh.name = "felicity-cars";
    mesh.frustumCulled = false;
    mesh.visible = false;
    return { geo, mat, mesh };
  }, [spec]);

  useEffect(() => {
    runtime.noMirror.push(parts.mesh);
    const list = runtime.noMirror;
    return () => {
      const i = list.indexOf(parts.mesh);
      if (i >= 0) list.splice(i, 1);
      parts.geo.dispose();
      parts.mat.dispose();
    };
  }, [parts, runtime]);

  useFrame((state) => {
    const s = store.getState();
    const body = runtime.frame?.bodies[0];
    parts.mesh.visible = s.xray && Boolean(body) && !runtime.dive;
    if (!parts.mesh.visible || !body) return;
    applyBodyPose(parts.mesh, body);
    const clock = storyClockS(spec, s.t);
    const fire = fireState(clock, spec);
    const u = parts.mat.uniforms;
    u.uHeat.value = fire.decks;
    u.uBurnt.value = fire.burnt;
    u.uAlarm.value = alarmLevel(clock, spec);
    u.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
  }, -1.5);

  return <primitive object={parts.mesh} />;
}
