"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Object3D, type DirectionalLight, type Group } from "three";
import { HANGAR_POS } from "@/lib/wingworks/world/home";
import { PALETTE } from "../look/palette";
import GoldenSky from "../look/GoldenSky";
import { LIGHT, SKY, SUN } from "../look/goldenHour";
import World from "../look/World";
import type { HangarBridge } from "./bridge";
import HangarBuilding from "./HangarBuilding";
import { inShade } from "./shade";
import Sunlight from "./Sunlight";

/** The hangar's doors face home's runway: only home is drawn round it. */
const HANGAR_ISLANDS = ["home"] as const;

/** The turntable starts turning after this long untouched... */
const IDLE_MS = 9000;
/** ...and stops again after this long, so an idle hangar draws nothing. */
const SPIN_FOR_MS = 45000;
const SPIN_RATE = 0.12;
const TABLE_R = 5.4;
/**
 * The plane's resting turn on the turntable: its nose to the camera's
 * right and a little towards it (a front three-quarter view), with the
 * open doors behind it.
 */
export const REST_YAW = -Math.PI / 4;
const REST_ROT: [number, number, number] = [0, REST_YAW, 0];

interface HangarSceneProps {
  bridge: HangarBridge;
  /** The plane and everything drawn on it (plane-local, on the turntable). */
  children: ReactNode;
  /** Lift the plane so its lowest point rests on the turntable. */
  restHeight: number;
  /** Turntable to face forward again (Reset view). */
  resetKey: number;
  reducedMotion?: boolean;
}

/** The turntable: a low disc with a thin orange ring. */
function Turntable() {
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[TABLE_R, TABLE_R + 0.08, 0.1, 72]} />
        <meshStandardMaterial
          color="#4a525c"
          roughness={0.55}
          metalness={0.1}
          onBeforeCompile={inShade}
        />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.112, 0]}
        receiveShadow
      >
        <ringGeometry args={[TABLE_R - 0.3, TABLE_R - 0.24, 96]} />
        <meshStandardMaterial
          color={PALETTE.orange}
          roughness={0.5}
          onBeforeCompile={inShade}
        />
      </mesh>
    </group>
  );
}

/** Half the side of the sun's shadow box, m: the whole hangar floor. */
const SHADOW_HALF = 22;

/**
 * The hangar: the building, the flight's own island outside its open doors,
 * the sky, a low warm sun coming in through the doors (the building's
 * shadows, beams and dust), and the plane on a turntable that turns slowly
 * when nobody has touched anything for a while.
 */
export default function HangarScene({
  bridge,
  children,
  restHeight,
  resetKey,
  reducedMotion = false,
}: HangarSceneProps) {
  const table = useRef<Group>(null);
  const sun = useRef<DirectionalLight>(null);
  const sunTarget = useMemo(() => new Object3D(), []);
  const turn = useRef({ reset: resetKey, returning: false });

  // The canvas draws on demand: wake it when the turntable should start.
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      const idle = performance.now() - bridge.lastTouch;
      if (idle > IDLE_MS && idle < IDLE_MS + SPIN_FOR_MS) invalidate();
    }, 1000);
    return () => window.clearInterval(id);
  }, [bridge, invalidate, reducedMotion]);

  useFrame((_, delta) => {
    const t = turn.current;
    const g = table.current;
    if (!g) return;
    if (t.reset !== resetKey) {
      t.reset = resetKey;
      t.returning = true;
    }
    const idle = performance.now() - bridge.lastTouch;
    const spinning =
      !reducedMotion &&
      !bridge.holding &&
      idle > IDLE_MS &&
      idle < IDLE_MS + SPIN_FOR_MS;
    const dt = Math.min(delta, 0.1);
    if (spinning) {
      t.returning = false;
      // Eases in over the first two seconds.
      g.rotation.y += dt * SPIN_RATE * Math.min(1, (idle - IDLE_MS) / 2000);
      invalidate();
    } else if (t.returning) {
      // Reset view: turn back to facing forward.
      const goal =
        REST_YAW +
        Math.round((g.rotation.y - REST_YAW) / (2 * Math.PI)) * 2 * Math.PI;
      const diff = goal - g.rotation.y;
      if (Math.abs(diff) < 1e-3) {
        g.rotation.y = goal;
        t.returning = false;
      } else {
        g.rotation.y += diff * (1 - Math.exp(-6 * dt));
        invalidate();
      }
    }
  });

  return (
    <>
      <GoldenSky fogNear={70} fogFar={1300} />
      <hemisphereLight
        args={[LIGHT.skyFill, LIGHT.groundFill, LIGHT.fillIntensity]}
      />
      <directionalLight
        ref={sun}
        target={sunTarget}
        position={[SUN.x * 60, SUN.y * 60, SUN.z * 60]}
        color={LIGHT.sun}
        intensity={LIGHT.sunIntensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-SHADOW_HALF}
        shadow-camera-right={SHADOW_HALF}
        shadow-camera-top={SHADOW_HALF}
        shadow-camera-bottom={-SHADOW_HALF}
        shadow-camera-near={20}
        shadow-camera-far={110}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
        shadow-intensity={0.8}
      />
      <primitive object={sunTarget} />
      <Environment resolution={128} frames={1} environmentIntensity={0.8}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#fff6e8"
          position={[0, 12, 0]}
          rotation-x={Math.PI / 2}
          scale={[30, 26, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3}
          color={SKY.glow}
          position={[0, 4, -20]}
          scale={[30, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#f5f2ec"
          position={[20, 4, 0]}
          rotation-y={-Math.PI / 2}
          scale={[30, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#f5f2ec"
          position={[-20, 4, 0]}
          rotation-y={Math.PI / 2}
          scale={[30, 8, 1]}
        />
        {/* Sunlight bounced off the floor and the back wall, warm, so the
            plane's shaded side (the one you see) stays warm white. */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#ffe4c2"
          position={[0, 4, 20]}
          rotation-y={Math.PI}
          scale={[30, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#e8d6bc"
          position={[0, -2, 0]}
          rotation-x={-Math.PI / 2}
          scale={[40, 40, 1]}
        />
      </Environment>
      <HangarBuilding />
      <Sunlight />
      <World
        origin={HANGAR_POS}
        islands={HANGAR_ISLANDS}
        reducedMotion={reducedMotion}
      />
      <group ref={table} rotation={REST_ROT}>
        <Turntable />
        <group position={[0, 0.11 + restHeight, 0]}>{children}</group>
      </group>
    </>
  );
}
