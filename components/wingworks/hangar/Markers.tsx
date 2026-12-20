"use client";

import { useMemo } from "react";
import { Quaternion, Vector3 } from "three";
import type { Markers as MarkerData } from "@/lib/wingworks/sim/verdict";
import { PALETTE } from "../look/palette";

interface MarkersProps {
  markers: MarkerData;
  /** Top of the plane (plane-local y): the lift arrow starts above it. */
  top: number;
}

const UP = new Vector3(0, 1, 0);

/** An arrow along +y from the origin, `length` long, drawn over the plane. */
function Arrow({
  length,
  colour,
  width = 0.07,
}: {
  length: number;
  colour: string;
  width?: number;
}) {
  const head = Math.min(0.42, length * 0.45);
  const shaft = Math.max(0.01, length - head);
  return (
    <group>
      <mesh position={[0, shaft / 2, 0]} renderOrder={12}>
        <cylinderGeometry args={[width, width, shaft, 12]} />
        <meshBasicMaterial
          color={colour}
          transparent
          opacity={0.8}
          depthTest={false}
        />
      </mesh>
      <mesh position={[0, shaft + head / 2, 0]} renderOrder={12}>
        <coneGeometry args={[width * 2.6, head, 18]} />
        <meshBasicMaterial
          color={colour}
          transparent
          opacity={0.85}
          depthTest={false}
        />
      </mesh>
    </group>
  );
}

/**
 * The balance ball, quartered orange and white like a test dummy's
 * marker, drawn through the plane so it is always seen.
 */
function BalanceBall() {
  const r = 0.22;
  return (
    <group renderOrder={14}>
      {[0, 1, 2, 3].map((q) => (
        <mesh key={q} renderOrder={14}>
          <sphereGeometry
            args={[r, 16, 8, (q * Math.PI) / 2, Math.PI / 2, 0, Math.PI / 2]}
          />
          <meshBasicMaterial
            color={q % 2 ? PALETTE.orange : "#ffffff"}
            depthTest={false}
          />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((q) => (
        <mesh key={`b${q}`} renderOrder={14}>
          <sphereGeometry
            args={[
              r,
              16,
              8,
              (q * Math.PI) / 2,
              Math.PI / 2,
              Math.PI / 2,
              Math.PI / 2,
            ]}
          />
          <meshBasicMaterial
            color={q % 2 ? "#ffffff" : PALETTE.orange}
            depthTest={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Why it flies, on the plane: the balance ball at the centre of mass, a
 * blue lift arrow at the centre of lift that grows with wing, and an orange
 * push arrow in front of each engine that grows with its thrust.
 */
export default function Markers({ markers, top }: MarkersProps) {
  const thrusts = useMemo(
    () =>
      markers.thrust.map((t) => {
        const dir = new Vector3(t.dir.x, t.dir.y, t.dir.z).normalize();
        const q = new Quaternion().setFromUnitVectors(UP, dir);
        // Start in front of the propeller disc.
        const from = new Vector3(t.at.x, t.at.y, t.at.z).addScaledVector(
          dir,
          0.45
        );
        return { q, from, length: Math.min(1.4, 0.5 + t.size * 1.8) };
      }),
    [markers.thrust]
  );
  const lift = Math.min(1, 0.35 + markers.liftSize * 0.25);
  return (
    <group>
      <group position={[markers.com.x, markers.com.y, markers.com.z]}>
        <BalanceBall />
      </group>
      {markers.col && (
        <group position={[markers.col.x, top + 0.2, markers.col.z]}>
          <Arrow length={lift} colour={PALETTE.blue} />
        </group>
      )}
      {thrusts.map((t, i) => (
        <group key={i} position={t.from} quaternion={t.q}>
          <Arrow length={t.length} colour={PALETTE.orange} />
        </group>
      ))}
    </group>
  );
}
