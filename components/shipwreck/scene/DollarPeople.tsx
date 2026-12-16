"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { DynamicDrawUsage, InstancedBufferAttribute, Mesh } from "three";
import {
  boatPlace,
  createPerson,
  DOLLAR_PEOPLE,
  DRIVER_PLACE,
  motorboatAt,
  personAt,
  type DollarPeoplePlan,
  type MotorboatState,
  type PersonState,
} from "@/lib/shipwreck/leaky/people";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { useWarmProgram } from "./dive/useWarmProgram";
import { buildFigureGeometry, createFigureMaterial } from "./figureMesh";
import { hash, landRise, LEDGE_PEOPLE, shoreNear } from "./quarryLayout";
import type { SceneRuntime } from "./runtime";

/**
 * The people of the $1 Yacht's morning (her R5), tiny and faceless, in one
 * draw: the five aboard her in bright T-shirts (what they do is
 * `lib/shipwreck/leaky/people.ts`), the motorboat's driver and a few
 * onlookers on the ledge.
 */

interface DollarPeopleProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  plan: DollarPeoplePlan | null;
  reducedMotion: boolean;
}

type RGB = readonly [number, number, number];

/** The five's T-shirts (linear): yellow, red, blue, green, orange. */
const SHIRTS: readonly RGB[] = [
  [0.9, 0.62, 0.02],
  [0.75, 0.03, 0.03],
  [0.02, 0.16, 0.72],
  [0.05, 0.5, 0.1],
  [0.95, 0.24, 0.01],
];
/** The driver's, and the onlookers'. */
const OTHERS: readonly RGB[] = [
  [0.62, 0.64, 0.64],
  [0.12, 0.3, 0.45],
  [0.6, 0.6, 0.55],
  [0.5, 0.1, 0.16],
  [0.04, 0.04, 0.05],
  [0.28, 0.4, 0.2],
  [0.8, 0.55, 0.08],
];
const COUNT = DOLLAR_PEOPLE + 1 + LEDGE_PEOPLE.length;
/** The title shows them waving (no crane: the story has not begun). */
const PREVIEW_T = 60;

export default function DollarPeople({
  store,
  runtime,
  plan,
  reducedMotion,
}: DollarPeopleProps) {
  const parts = useMemo(() => {
    const uTime = { value: 0 };
    const geometry = buildFigureGeometry();
    const attribute = (size: number) => {
      const a = new InstancedBufferAttribute(
        new Float32Array(COUNT * size),
        size
      );
      a.setUsage(DynamicDrawUsage);
      return a;
    };
    const at = attribute(3);
    const pose = attribute(4);
    const body = attribute(4);
    const shirt = attribute(3);
    const tone = attribute(2);
    for (let i = 0; i < COUNT; i += 1) {
      const c = i < DOLLAR_PEOPLE ? SHIRTS[i] : OTHERS[i - DOLLAR_PEOPLE];
      shirt.setXYZ(i, c[0], c[1], c[2]);
      tone.setXY(i, hash(i, 101) * hash(i, 102), hash(i, 103));
    }
    LEDGE_PEOPLE.forEach((p, k) => {
      const i = DOLLAR_PEOPLE + 1 + k;
      const { point, inland } = shoreNear(p.x, p.z);
      at.setXYZ(i, p.x, point.top + landRise(inland), p.z);
      pose.setXYZW(i, 0, 0, p.wave, 0);
      body.setXYZW(i, Math.cos(p.yaw), Math.sin(p.yaw), 0, i * 1.9);
    });
    geometry.setAttribute("iAt", at);
    geometry.setAttribute("iPose", pose);
    geometry.setAttribute("iBody", body);
    geometry.setAttribute("iShirt", shirt);
    geometry.setAttribute("iTone", tone);
    geometry.instanceCount = COUNT;
    const material = createFigureMaterial(uTime);
    const mesh = new Mesh(geometry, material);
    mesh.name = "dollar-people";
    mesh.frustumCulled = false;
    return {
      uTime,
      geometry,
      material,
      mesh,
      at,
      pose,
      body,
      person: createPerson() as PersonState,
      boat: { x: 0, y: 0, yaw: 0, speed: 0 } as MotorboatState,
    };
  }, []);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts]
  );
  useWarmProgram(parts.mesh);

  useFrame((state) => {
    const pose = runtime.frame?.bodies[0];
    const shown = !runtime.dive && !!pose;
    parts.mesh.visible = shown;
    if (!shown || !pose) return;
    const s = store.getState();
    const t = s.preview ? PREVIEW_T : s.t;
    // Reduced motion: they are where the story puts them, arms still.
    parts.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
    const { at, pose: limbs, body, person } = parts;
    for (let i = 0; i < DOLLAR_PEOPLE; i += 1) {
      const p = personAt(plan, pose, i, t, person);
      at.setXYZ(i, p.x, p.z, -p.y);
      limbs.setXYZW(i, p.arms, p.tuck, p.wave, p.stride);
      body.setXYZW(i, Math.cos(p.yaw), Math.sin(p.yaw), p.lean, i * 2.1);
    }
    const boat = motorboatAt(plan, t, parts.boat);
    const d = boatPlace(boat, DRIVER_PLACE[0], DRIVER_PLACE[1]);
    const k = DOLLAR_PEOPLE;
    at.setXYZ(k, d[0], d[2], -d[1]);
    const isWaving = boat.speed < 0.2 && plan !== null && t > plan.allSafeT;
    limbs.setXYZW(k, 0, 0, isWaving ? 1 : 0, 0);
    body.setXYZW(k, Math.cos(boat.yaw), Math.sin(boat.yaw), 0, 5);
    at.needsUpdate = true;
    limbs.needsUpdate = true;
    body.needsUpdate = true;
  }, -1.4);

  return <primitive object={parts.mesh} />;
}
