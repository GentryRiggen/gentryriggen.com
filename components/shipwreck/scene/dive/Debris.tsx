"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import {
  DEBRIS_MAX,
  TEAR_HEAP_PIECES,
  debrisSpots,
  tearHeap,
  type DebrisKind,
  type DebrisSpot,
} from "@/lib/shipwreck/dive";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { DiveRuntime, SceneRuntime } from "../runtime";
import { useWarmProgram } from "./useWarmProgram";
import { DIVE_BUILD_FRAME, newBuildClock, stepBuild } from "./buildClock";

/**
 * A broken wreck's debris (spec R19): the debris field between her parts
 * (plating, coal, small china, or her cargo: `debrisSpots`) and the heaps
 * of torn plating and fallen deck off each torn end (`tearHeap`). Two
 * instanced draws sharing one material (one program); none for a whole
 * wreck; placed once per dive, hidden outside one. The debris that is a
 * find (the Titanic's boilers) is the find's own marker, not drawn here.
 */

/** Each kind's colour (sRGB) before her silt settles on it. */
const KIND_COLOR: Record<DebrisKind, number> = {
  plate: 0x7a3a1c,
  coal: 0x1b1a19,
  china: 0xe6e1d6,
  cargo: 0x3b2c26,
};
const HEAP_MAX = TEAR_HEAP_PIECES * 2;
/** About one piece of debris every 2 m of the gap between her parts. */
const DEBRIS_PER_M = 0.45;

/** How many pieces the field between her parts holds. */
export function debrisCount(dive: DiveRuntime): number {
  const stern = dive.lie.parts.find((p) => p.pose.part === "stern");
  const bow = dive.lie.parts.find((p) => p.pose.part === "bow");
  if (!dive.lie.broken || !stern || !bow) return 0;
  const gap = Math.hypot(bow.pose.x - stern.pose.x, bow.pose.y - stern.pose.y);
  return Math.max(80, Math.min(DEBRIS_MAX, Math.round(gap * DEBRIS_PER_M)));
}

interface DebrisProps {
  runtime: SceneRuntime;
  spec: ShipSpec;
}

function instanced(
  geo: BoxGeometry,
  mat: MeshStandardMaterial,
  max: number,
  name: string
): InstancedMesh {
  const mesh = new InstancedMesh(geo, mat, max);
  mesh.name = name;
  // Colours from the start: the hidden mesh warms the dive's program.
  mesh.instanceColor = new InstancedBufferAttribute(
    new Float32Array(max * 3),
    3
  );
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}

export default function Debris({ runtime, spec }: DebrisProps) {
  const debris = useMemo(() => {
    const geo = new BoxGeometry(1, 1, 1);
    const mat = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.05,
    });
    const field = instanced(geo, mat, DEBRIS_MAX, "dive-debris");
    const heaps = instanced(geo, mat, HEAP_MAX, "dive-tear-heaps");
    return { geo, mat, field, heaps };
  }, []);
  useEffect(
    () => () => {
      debris.field.dispose();
      debris.heaps.dispose();
      debris.geo.dispose();
      debris.mat.dispose();
    },
    [debris]
  );
  useWarmProgram(debris.field);

  const clock = useRef(newBuildClock());
  useFrame(() => {
    const dive = runtime.dive;
    const step = stepBuild(clock.current, dive);
    if (step === "clear") {
      fill(debris.field, [], 0, 0);
      fill(debris.heaps, [], 0, 0);
    } else if (dive && step === DIVE_BUILD_FRAME.debris) {
      const silt = dive.site.sediment;
      const age = dive.site.age;
      fill(
        debris.field,
        debrisSpots(dive.lie, spec, debrisCount(dive), 1912),
        silt,
        age
      );
      fill(debris.heaps, tearHeap(dive.lie, spec, 1912), silt, age);
    }
    debris.field.visible = dive !== null && debris.field.count > 0;
    debris.heaps.visible = dive !== null && debris.heaps.count > 0;
  }, -0.7);

  return (
    <>
      <primitive object={debris.field} />
      <primitive object={debris.heaps} />
    </>
  );
}

const m4 = new Matrix4();
const pos = new Vector3();
const size = new Vector3();
const turn = new Quaternion();
const euler = new Euler();
const col = new Color();
const siltCol = new Color();

/**
 * Writes pieces into an instanced mesh: earth to three.js axes, resting
 * on the floor (half their thickness up), silted by her age.
 */
function fill(
  mesh: InstancedMesh,
  spots: readonly DebrisSpot[],
  silt: number,
  age: number
): void {
  siltCol.setHex(silt);
  const n = Math.min(spots.length, mesh.instanceMatrix.count);
  for (let i = 0; i < n; i += 1) {
    const d = spots[i];
    pos.set(d.pos[0], d.pos[2] + d.size[2] * 0.5, -d.pos[1]);
    // Yaw about three.js y (up); the tilts about its x and z.
    euler.set(d.roll, d.yaw, d.pitch, "YXZ");
    turn.setFromEuler(euler);
    size.set(d.size[0], d.size[2], d.size[1]);
    m4.compose(pos, turn, size);
    mesh.setMatrixAt(i, m4);
    col.setHex(KIND_COLOR[d.kind]);
    col.lerp(siltCol, Math.min(0.6, Math.max(0, age) * 0.45));
    mesh.setColorAt(i, col);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
