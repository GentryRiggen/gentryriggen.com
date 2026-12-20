"use client";

import { useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { ResolvedPart } from "@/lib/wingworks/build/layout";
import type { Bounds } from "./bounds";

let blob: CanvasTexture | null = null;

/** A soft round shadow, made once. */
function blobTexture(): CanvasTexture | null {
  if (blob || typeof document === "undefined") return blob;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(40,34,26,1)");
  grad.addColorStop(0.45, "rgba(40,34,26,0.55)");
  grad.addColorStop(1, "rgba(40,34,26,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  blob = new CanvasTexture(c);
  blob.colorSpace = SRGBColorSpace;
  return blob;
}

interface GroundShadowProps {
  parts: readonly ResolvedPart[];
  bounds: Bounds;
  /** Height of the ground below the plane's origin (plane-local y). */
  groundY: number;
}

/**
 * The soft shadow right under a plane (the sun's shadow falls further off):
 * a wide faint one under the whole plane and a dark one where each wheel
 * (or the lowest part) touches the ground, so it sits, not floats.
 */
export default function GroundShadow({
  parts,
  bounds,
  groundY,
}: GroundShadowProps) {
  const map = useMemo(() => blobTexture(), []);
  const contacts = useMemo(() => {
    const low = parts.filter((p) => p.def.wheel);
    const pts = (low.length > 0 ? low : parts).map((p) => ({
      x: p.pos.x,
      z: p.pos.z,
      s: p.def.wheel ? 1.3 : 1.6,
    }));
    return pts;
  }, [parts]);
  const w = bounds.max.x - bounds.min.x;
  const d = bounds.max.z - bounds.min.z;
  const cx = (bounds.min.x + bounds.max.x) / 2;
  const cz = (bounds.min.z + bounds.max.z) / 2;
  if (!map) return null;
  return (
    <group position={[0, groundY + 0.006, 0]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx, 0, cz]}
        renderOrder={1}
      >
        <planeGeometry args={[w * 1.15, d * 1.05]} />
        <meshBasicMaterial
          map={map}
          transparent
          opacity={0.2}
          depthWrite={false}
        />
      </mesh>
      {contacts.map((c, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[c.x, 0.002, c.z]}
          renderOrder={2}
        >
          <planeGeometry args={[c.s, c.s * 1.25]} />
          <meshBasicMaterial
            map={map}
            transparent
            opacity={0.55}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
