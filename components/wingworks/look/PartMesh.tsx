"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Outlines } from "@react-three/drei";
import type { Group, Material } from "three";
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
  /** A balloon's fill now, 0..1 (read each frame; full without). */
  fill?: () => number;
  /** This plane's own exhaust glow (brightened with its throttle). */
  glowMaterial?: Material;
  /** The still pieces are drawn already, merged for the whole plane. */
  merged?: boolean;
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
  fill,
  glowMaterial,
  merged,
}: PartMeshProps) {
  const spinner = useRef<Group>(null);
  const counter = useRef<Group>(null);
  const balloon = useRef<Group>(null);
  const pieces = partPieces(part);
  const ghost = look === "fits" || look === "blocked";
  const blurred = spin >= BLUR_RPS;

  useFrame((_, delta) => {
    const b = balloon.current;
    if (b && fill) {
      // Empty, it hangs small and limp over its ring; full, round.
      const f = Math.min(Math.max(fill(), 0), 1);
      const e = f * f * (3 - 2 * f);
      b.scale.set(0.3 + 0.7 * e, 0.2 + 0.8 * e, 0.3 + 0.7 * e);
    }
    if (spin <= 0) return;
    const turn = Math.min(delta, 0.1) * spin * Math.PI * 2;
    if (spinner.current) spinner.current.rotation.x += turn;
    // The front propeller of a contra-rotating pair turns the other way.
    if (counter.current) counter.current.rotation.x -= turn;
  });

  const still = pieces.filter(
    (p) =>
      !p.spins &&
      !p.spinsBack &&
      !p.blur &&
      p.inflates === undefined &&
      (!merged || p.glow)
  );
  const inflating = pieces.filter((p) => p.inflates !== undefined);
  const pivot = inflating[0]?.inflates ?? 0;
  const paintOf = (p: (typeof pieces)[number]) =>
    p.glow && glowMaterial && !ghost
      ? glowMaterial
      : materialFor(p.paint, look);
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
          material={paintOf(p)}
          castShadow={cast}
          receiveShadow={cast}
        >
          {halo && <Halo />}
        </mesh>
      ))}
      {inflating.length > 0 && (
        <group position={[0, pivot, 0]}>
          <group ref={balloon}>
            <group position={[0, -pivot, 0]}>
              {inflating.map((p, i) => (
                <mesh
                  key={i}
                  geometry={p.geometry}
                  material={paintOf(p)}
                  castShadow={cast}
                  receiveShadow={cast}
                >
                  {halo && <Halo />}
                </mesh>
              ))}
            </group>
          </group>
        </group>
      )}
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
