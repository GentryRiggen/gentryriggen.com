"use client";

import { useMemo } from "react";
import { Quaternion, Vector3 } from "three";
import type { Markers as MarkerData } from "@/lib/wingworks/sim/verdict";
import { PALETTE } from "../look/palette";

interface MarkersProps {
  markers: MarkerData;
}

/** The lift arrow's length, m, for the wings' lift (a multiple of weight). */
export function liftLength(liftSize: number): number {
  return Math.min(1.9, Math.max(0.7, 0.6 + liftSize * 0.35));
}

/** The push arrow's length, m, for an engine's thrust (share of weight). */
export function thrustLength(size: number): number {
  return Math.min(1.4, 0.5 + size * 1.8);
}

/** How far in front of the engine's mount the push arrow starts, m. */
export const THRUST_GAP = 0.3;

/** A small dot where an arrow is rooted on the plane. */
function Root({ colour }: { colour: string }) {
  return (
    <mesh renderOrder={13}>
      <sphereGeometry args={[0.075, 14, 10]} />
      <meshBasicMaterial color={colour} depthTest={false} />
    </mesh>
  );
}

const UP = new Vector3(0, 1, 0);

/** An arrow along +y from the origin, `length` long, drawn over the plane. */
function Arrow({
  length,
  colour,
  width = 0.055,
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
          opacity={0.88}
          depthTest={false}
        />
      </mesh>
      <mesh position={[0, shaft + head / 2, 0]} renderOrder={12}>
        <coneGeometry args={[width * 2.6, head, 18]} />
        <meshBasicMaterial
          color={colour}
          transparent
          opacity={0.92}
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
  const r = 0.17;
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
 * Why it flies, drawn on the plane (through it, so nothing hides them):
 * the balance ball at the centre of mass, a blue lift arrow rising from
 * the centre of lift that grows with wing, and an orange push arrow from
 * each engine that grows with its thrust.
 */
export default function Markers({ markers }: MarkersProps) {
  const thrusts = useMemo(
    () =>
      markers.thrust.map((t) => {
        const dir = new Vector3(t.dir.x, t.dir.y, t.dir.z).normalize();
        const q = new Quaternion().setFromUnitVectors(UP, dir);
        // Rooted at the engine, just clear of its propeller.
        const from = new Vector3(t.at.x, t.at.y, t.at.z).addScaledVector(
          dir,
          THRUST_GAP
        );
        return { q, from, length: thrustLength(t.size) };
      }),
    [markers.thrust]
  );
  const lift = liftLength(markers.liftSize);
  return (
    <group>
      <group position={[markers.com.x, markers.com.y, markers.com.z]}>
        <BalanceBall />
      </group>
      {markers.col && (
        <group position={[markers.col.x, markers.col.y, markers.col.z]}>
          <Root colour={PALETTE.blue} />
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
