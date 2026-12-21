"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Outlines } from "@react-three/drei";
import type { Group } from "three";
import type { PartId } from "@/lib/wingworks/parts/types";
import { blurMaterial, materialFor, type Look } from "./materials";
import { PALETTE } from "./palette";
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
 * A calm blue line round a selected part (drawing-buffer pixels), pushed
 * back in depth so the seams between its own pieces stay clean.
 */
function Halo() {
  return (
    <Outlines
      thickness={8}
      color={PALETTE.select}
      polygonOffset
      polygonOffsetFactor={8}
    />
  );
}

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
  const counter = useRef<Group>(null);
  const pieces = partPieces(part);
  const ghost = look === "fits" || look === "blocked";
  const blurred = spin >= BLUR_RPS;

  useFrame((_, delta) => {
    if (spin <= 0) return;
    const turn = Math.min(delta, 0.1) * spin * Math.PI * 2;
    if (spinner.current) spinner.current.rotation.x += turn;
    // The front propeller of a contra-rotating pair turns the other way.
    if (counter.current) counter.current.rotation.x -= turn;
  });

  const still = pieces.filter((p) => !p.spins && !p.spinsBack && !p.blur);
  const turning = pieces.filter((p) => p.spins);
  const turningBack = pieces.filter((p) => p.spinsBack);
  const disc = pieces.find((p) => p.blur);
  const cast = shadows && !ghost;
  const halo = look === "selected";
  return (
    <group>
      {still.map((p, i) => (
        <mesh
          key={i}
          geometry={p.geometry}
          material={materialFor(p.paint, look)}
          castShadow={cast}
          receiveShadow={cast}
        >
          {halo && <Halo />}
        </mesh>
      ))}
      {[
        { ref: spinner, list: turning },
        { ref: counter, list: turningBack },
      ].map(
        ({ ref, list }, g) =>
          list.length > 0 && (
            <group key={g} ref={ref}>
              {list.map((p, i) => (
                <mesh
                  key={i}
                  geometry={p.geometry}
                  material={materialFor(p.paint, look)}
                  castShadow={cast}
                  receiveShadow={cast}
                  visible={!blurred || p.paint === "white"}
                >
                  {halo && <Halo />}
                </mesh>
              ))}
            </group>
          )
      )}
      {disc && blurred && !ghost && (
        <mesh geometry={disc.geometry} material={blurMaterial()} />
      )}
    </group>
  );
}
