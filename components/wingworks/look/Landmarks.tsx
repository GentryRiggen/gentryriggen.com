"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  Object3D,
  type InstancedMesh,
} from "three";
import type { Landmark, World } from "@/lib/wingworks/world/world";
import { hash } from "./hash";
import { PALETTE } from "./palette";

function Trees({
  trees,
  origin,
  shadows,
}: {
  trees: Landmark[];
  origin: { x: number; y: number; z: number };
  shadows: boolean;
}) {
  const crowns = useRef<InstancedMesh>(null);
  const trunks = useRef<InstancedMesh>(null);
  const crownGeo = useMemo(() => {
    const g = new IcosahedronGeometry(2.6, 0);
    g.scale(1, 1.35, 1);
    g.translate(0, 5.2, 0);
    return g;
  }, []);
  const trunkGeo = useMemo(() => {
    const g = new CylinderGeometry(0.28, 0.4, 3.2, 6);
    g.translate(0, 1.6, 0);
    return g;
  }, []);
  useEffect(
    () => () => {
      crownGeo.dispose();
      trunkGeo.dispose();
    },
    [crownGeo, trunkGeo]
  );
  useLayoutEffect(() => {
    const o = new Object3D();
    const tint = new Color();
    trees.forEach((t, i) => {
      o.position.set(
        t.pos.x - origin.x,
        t.pos.y - origin.y - 0.2,
        t.pos.z - origin.z
      );
      o.rotation.set(0, t.rot, 0);
      o.scale.setScalar(t.scale * 1.4);
      o.updateMatrix();
      crowns.current?.setMatrixAt(i, o.matrix);
      trunks.current?.setMatrixAt(i, o.matrix);
      const k = hash(t.pos.x, t.pos.z);
      tint.set(k > 0.6 ? "#5f9a4c" : k > 0.3 ? "#6fa857" : "#7fb35f");
      crowns.current?.setColorAt(i, tint);
    });
    for (const m of [crowns.current, trunks.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [trees, origin]);
  return (
    <>
      <instancedMesh
        ref={crowns}
        args={[crownGeo, undefined, trees.length]}
        castShadow={shadows}
      >
        <meshStandardMaterial flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[trunkGeo, undefined, trees.length]}>
        <meshStandardMaterial color="#8a6a4f" roughness={0.9} flatShading />
      </instancedMesh>
    </>
  );
}

function Rocks({
  rocks,
  origin,
}: {
  rocks: Landmark[];
  origin: { x: number; y: number; z: number };
}) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new DodecahedronGeometry(1.6, 0);
    g.scale(1.2, 0.7, 1);
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const o = new Object3D();
    rocks.forEach((r, i) => {
      o.position.set(
        r.pos.x - origin.x,
        r.pos.y - origin.y,
        r.pos.z - origin.z
      );
      o.rotation.set(0.2, r.rot, 0.1);
      o.scale.setScalar(r.scale);
      o.updateMatrix();
      ref.current?.setMatrixAt(i, o.matrix);
    });
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      ref.current.computeBoundingSphere();
    }
  }, [rocks, origin]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, rocks.length]}>
      <meshStandardMaterial color="#b3ada2" roughness={0.95} flatShading />
    </instancedMesh>
  );
}

function Lighthouse() {
  return (
    <group>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, 2.5 + k * 5, 0]}>
          <cylinderGeometry
            args={[2.6 - k * 0.3 - 0.3, 2.6 - k * 0.3, 5, 14]}
          />
          <meshStandardMaterial
            color={k % 2 ? PALETTE.orange : PALETTE.planeWhite}
            roughness={0.6}
          />
        </mesh>
      ))}
      <mesh position={[0, 21.2, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 2.4, 12]} />
        <meshStandardMaterial
          color="#fff6d8"
          emissive="#ffe9a8"
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh position={[0, 23.3, 0]}>
        <coneGeometry args={[1.9, 1.8, 12]} />
        <meshStandardMaterial color={PALETTE.charcoal} roughness={0.6} />
      </mesh>
    </group>
  );
}

function Windsock() {
  const sock = useMemo(() => {
    const g = new ConeGeometry(0.55, 2.6, 12, 1, true);
    g.rotateZ(Math.PI / 2);
    g.translate(1.3, 0, 0);
    return g;
  }, []);
  useEffect(() => () => sock.dispose(), [sock]);
  return (
    <group>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 6, 8]} />
        <meshStandardMaterial
          color={PALETTE.metal}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>
      <mesh geometry={sock} position={[0.1, 5.7, 0]} rotation={[0, 0.5, -0.12]}>
        <meshStandardMaterial color={PALETTE.orange} roughness={0.7} side={2} />
      </mesh>
    </group>
  );
}

function Tower() {
  return (
    <group>
      <mesh position={[0, 4.5, 0]} castShadow>
        <boxGeometry args={[4, 9, 4]} />
        <meshStandardMaterial color={PALETTE.wall} roughness={0.7} />
      </mesh>
      <mesh position={[0, 10.1, 0]}>
        <cylinderGeometry args={[3.2, 2.6, 2.2, 8]} />
        <meshStandardMaterial
          color={PALETTE.glass}
          roughness={0.1}
          metalness={0.5}
        />
      </mesh>
      <mesh position={[0, 11.5, 0]}>
        <cylinderGeometry args={[3.6, 3.6, 0.5, 8]} />
        <meshStandardMaterial color={PALETTE.planeWhite} roughness={0.6} />
      </mesh>
      <mesh position={[0, 12.4, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.6, 6]} />
        <meshStandardMaterial color={PALETTE.charcoal} />
      </mesh>
    </group>
  );
}

interface LandmarksProps {
  world: World;
  /** World point drawn at the scene's origin. */
  origin: { x: number; y: number; z: number };
  /** Trees cast shadows (the hangar); the flight keeps shadows for the plane. */
  treeShadows?: boolean;
}

/** The island's trees, rocks, lighthouse, windsock and tower. */
export default function Landmarks({
  world,
  origin,
  treeShadows = true,
}: LandmarksProps) {
  const trees = useMemo(
    () => world.landmarks.filter((l) => l.kind === "tree"),
    [world]
  );
  const rocks = useMemo(
    () => world.landmarks.filter((l) => l.kind === "rock"),
    [world]
  );
  const singles = useMemo(
    () =>
      world.landmarks.filter(
        (l) =>
          l.kind === "lighthouse" || l.kind === "windsock" || l.kind === "tower"
      ),
    [world]
  );
  return (
    <>
      <Trees trees={trees} origin={origin} shadows={treeShadows} />
      <Rocks rocks={rocks} origin={origin} />
      {singles.map((l) => (
        <group
          key={l.id}
          position={[
            l.pos.x - origin.x,
            l.pos.y - origin.y,
            l.pos.z - origin.z,
          ]}
          rotation={[0, l.rot, 0]}
          scale={l.scale}
        >
          {l.kind === "lighthouse" ? (
            <Lighthouse />
          ) : l.kind === "windsock" ? (
            <Windsock />
          ) : (
            <Tower />
          )}
        </group>
      ))}
    </>
  );
}
