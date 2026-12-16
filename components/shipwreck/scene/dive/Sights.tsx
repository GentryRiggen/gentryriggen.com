"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, Mesh } from "three";
import { createQuarryMaterial } from "../quarryMaterial";
import type { DiveRuntime, SceneRuntime } from "../runtime";
import { buildSights } from "./sightShapes";
import { useWarmProgram } from "./useWarmProgram";

/**
 * The place's other sights round her wreck (`DiveSite.sights`: the lake's
 * bus, car and helicopter, and buoy 9 on its line): built once when a dive
 * begins, one draw, hidden outside it. Still: nothing to change for
 * reduced motion.
 */
export default function Sights({ runtime }: { runtime: SceneRuntime }) {
  const mesh = useMemo(() => {
    const m = new Mesh(new BufferGeometry(), createQuarryMaterial());
    m.name = "dive-sights";
    m.visible = false;
    return m;
  }, []);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
    [mesh]
  );
  useWarmProgram(mesh);

  const builtFor = useRef<DiveRuntime | null>(null);
  useFrame(() => {
    const dive = runtime.dive;
    if (dive !== builtFor.current) {
      builtFor.current = dive;
      mesh.geometry.dispose();
      const c = dive?.lie.centre ?? [0, 0, 0];
      mesh.position.set(c[0], c[2], -c[1]);
      const geo = dive ? buildSights(dive.sights, [c[0], c[2], -c[1]]) : null;
      geo?.computeBoundingSphere();
      mesh.geometry = geo ?? new BufferGeometry();
      mesh.visible = geo !== null;
    }
  }, -0.7);

  return <primitive object={mesh} />;
}
