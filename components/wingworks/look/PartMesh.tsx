"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { PartId } from "@/lib/wingworks/parts/types";
import { blurMaterial, materialFor, type Look } from "./materials";
import { partPieces } from "./partShapes";

interface PartMeshProps {
  part: PartId;
  look?: Look;
  /** Propeller turns a second (0 = still); fast spins show the blur disc. */
  spin?: number;
  shadows?: boolean;
}

/** Above this many turns a second the blades read as a blurred disc. */
const BLUR_RPS = 6;

/**
 * One part, drawn from its shared low-poly pieces in the part's own frame.
 * The caller places it (and mirrors a left-side twin).
 */
export default function PartMesh({
  part,
  look = "normal",
  spin = 0,
  shadows = true,
}: PartMeshProps) {
  const spinner = useRef<Group>(null);
  const pieces = partPieces(part);
  const ghost = look === "fits" || look === "blocked";
  const blurred = spin >= BLUR_RPS;

  useFrame((_, delta) => {
    if (spinner.current && spin > 0) {
      spinner.current.rotation.x += Math.min(delta, 0.1) * spin * Math.PI * 2;
    }
  });

  const still = pieces.filter((p) => !p.spins && !p.blur);
  const turning = pieces.filter((p) => p.spins);
  const disc = pieces.find((p) => p.blur);
  const cast = shadows && !ghost;
  return (
    <group>
      {still.map((p, i) => (
        <mesh
          key={i}
          geometry={p.geometry}
          material={materialFor(p.paint, look)}
          castShadow={cast}
          receiveShadow={cast}
        />
      ))}
      {turning.length > 0 && (
        <group ref={spinner}>
          {turning.map((p, i) => (
            <mesh
              key={i}
              geometry={p.geometry}
              material={materialFor(p.paint, look)}
              castShadow={cast}
              receiveShadow={cast}
              visible={!blurred || p.paint === "white"}
            />
          ))}
        </group>
      )}
      {disc && blurred && !ghost && (
        <mesh geometry={disc.geometry} material={blurMaterial()} />
      )}
    </group>
  );
}
