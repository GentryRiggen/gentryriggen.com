"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { Debris } from "@/lib/wingworks/sim/flight";
import PartMesh from "../look/PartMesh";

interface DebrisMeshesProps {
  /** The flight's own debris list (moved by the sim each step). */
  debris: readonly Debris[];
  /** uid to whether the part is a left-side (mirrored) one, from the build. */
  mirrored: ReadonlyMap<string, boolean>;
  /** Bumped when pieces tear off. */
  version: number;
}

/**
 * Torn-off parts, each drawn where the sim has it. A left-side part is its
 * right-hand shape reflected (z -> -z) before its turn, as on the plane, so
 * a torn-off left wing still looks like a left wing.
 */
export default function DebrisMeshes({
  debris,
  mirrored,
  version,
}: DebrisMeshesProps) {
  const groups = useRef<(Group | null)[]>([]);
  useFrame(() => {
    debris.forEach((d, i) => {
      const g = groups.current[i];
      if (!g) return;
      g.position.set(d.pos.x, d.pos.y, d.pos.z);
      g.quaternion.set(d.rot.x, d.rot.y, d.rot.z, d.rot.w);
    });
  }, -1);
  // `debris` grows in place; `version` changing is what re-renders this.
  void version;
  return (
    <group>
      {debris.map((d, i) => (
        <group
          key={d.uid}
          ref={(g) => {
            groups.current[i] = g;
          }}
          position={[d.pos.x, d.pos.y, d.pos.z]}
          quaternion={[d.rot.x, d.rot.y, d.rot.z, d.rot.w]}
        >
          <group scale={[1, 1, mirrored.get(d.uid) ? -1 : 1]}>
            <PartMesh part={d.part} shadows />
          </group>
        </group>
      ))}
    </group>
  );
}
