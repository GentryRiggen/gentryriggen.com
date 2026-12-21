"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { ExtrudeGeometry, Object3D, Shape, type DirectionalLight } from "three";
import { HANGAR_POS, HOME } from "@/lib/wingworks/world/home";
import GoldenSky, { SkyReflection } from "../look/GoldenSky";
import { LIGHT, SKY, SUN } from "../look/goldenHour";
import { PALETTE } from "../look/palette";
import Runways from "../look/Runways";
import { landGeometry } from "./terrain";
import type { Track } from "./track";
import Buildings from "./world/Buildings";
import Clouds from "./world/Clouds";
import Forest from "./world/Forest";
import Sea from "./world/Sea";
import SunShafts from "./world/SunShafts";

const ORIGIN = { x: 0, y: 0, z: 0 };

/** The hangar from outside: walls, an arched roof, open doors. */
function HangarShed() {
  const roof = useMemo(() => {
    const halfW = 20;
    const wall = 8;
    const rise = 5;
    const r = (halfW * halfW + rise * rise) / (2 * rise);
    const cy = wall + rise - r;
    const s = new Shape();
    s.moveTo(-halfW - 0.4, wall);
    for (let i = 0; i <= 24; i++) {
      const x = -halfW - 0.4 + ((2 * halfW + 0.8) * i) / 24;
      s.lineTo(x, cy + Math.sqrt(Math.max(r * r - x * x, 0)));
    }
    s.lineTo(halfW + 0.4, wall);
    const g = new ExtrudeGeometry(s, { depth: 33, bevelEnabled: false });
    g.translate(0, 0, -16.5);
    return g;
  }, []);
  useEffect(() => () => roof.dispose(), [roof]);
  return (
    <group position={[HANGAR_POS.x, HANGAR_POS.y, HANGAR_POS.z]}>
      <mesh position={[0, 4, 0]}>
        <boxGeometry args={[40, 8, 32]} />
        <meshStandardMaterial color={PALETTE.wall} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[40.2, 1.2, 32.2]} />
        <meshStandardMaterial color={PALETTE.wallLow} roughness={0.8} />
      </mesh>
      <mesh geometry={roof}>
        <meshStandardMaterial color="#d3dae2" roughness={0.6} />
      </mesh>
      {/* The open doorway onto the runway, and the blue sign above it. */}
      <mesh position={[0, 3.7, -16.05]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[30, 7.4]} />
        <meshStandardMaterial color="#59616c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 8.6, -16.2]}>
        <boxGeometry args={[14, 1.4, 0.3]} />
        <meshStandardMaterial color={PALETTE.blue} roughness={0.5} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 17.6, 3.8, -16.6]}>
          <boxGeometry args={[4.8, 7.6, 1]} />
          <meshStandardMaterial color="#dfe3e8" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

/** The apron in front of the hangar and the taxiway to the runway. */
function Apron() {
  return (
    <group position={[HANGAR_POS.x, HANGAR_POS.y + 0.04, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 26]} receiveShadow>
        <planeGeometry args={[48, 22]} />
        <meshStandardMaterial color="#7a8088" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 22]}>
        <planeGeometry args={[0.5, 16]} />
        <meshStandardMaterial color="#f0c341" roughness={0.8} />
      </mesh>
    </group>
  );
}

interface FlightSceneProps {
  track: Track;
  /** The sea's waves and glitter hold still. */
  reducedMotion?: boolean;
}

/**
 * The home island from the air at golden hour: a low warm sun, a gold
 * horizon whose haze melts the island into the sea, turquoise shallows,
 * woods, farms, a hamlet, the lighthouse, the runway and hangar, and clouds
 * all round. Only the plane casts a shadow: the sun's small shadow box rides
 * along with it.
 */
export default function FlightScene({
  track,
  reducedMotion = false,
}: FlightSceneProps) {
  const land = useMemo(() => landGeometry(HOME), []);
  useEffect(() => () => land.dispose(), [land]);
  const sun = useRef<DirectionalLight>(null);
  const target = useMemo(() => new Object3D(), []);
  const box = Math.max(6, track.size * 1.7 + 2);

  useFrame(() => {
    const l = sun.current;
    if (!l) return;
    const c = track.com;
    target.position.copy(c);
    target.updateMatrixWorld();
    l.position.set(c.x + SUN.x * 60, c.y + SUN.y * 60, c.z + SUN.z * 60);
  }, -1);

  return (
    <>
      <GoldenSky />
      <hemisphereLight
        args={[LIGHT.skyFill, LIGHT.groundFill, LIGHT.fillIntensity]}
      />
      <directionalLight
        ref={sun}
        target={target}
        color={LIGHT.sun}
        intensity={LIGHT.sunIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-box}
        shadow-camera-right={box}
        shadow-camera-top={box}
        shadow-camera-bottom={-box}
        shadow-camera-near={1}
        shadow-camera-far={900}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
        shadow-radius={4}
        shadow-intensity={0.75}
      />
      <primitive object={target} />
      <Environment resolution={64} frames={1} environmentIntensity={0.6}>
        <SkyReflection />
        {/* The sun's side glows gold, so white paint warms toward it... */}
        <Lightformer
          form="rect"
          intensity={2.4}
          color={SKY.glow}
          position={[SUN.x * 40, 6, SUN.z * 40]}
          scale={[70, 18, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={3}
          color={SKY.sun}
          position={[SUN.x * 40, SUN.y * 40, SUN.z * 40]}
          scale={6}
          target={[0, 0, 0]}
        />
        {/* ...and the sky overhead is lit warm, so tops read warm white. */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color={SKY.horizon}
          position={[0, 30, 0]}
          rotation-x={Math.PI / 2}
          scale={[60, 60, 1]}
        />
      </Environment>
      <mesh geometry={land} receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.95} />
      </mesh>
      <Sea world={HOME} reducedMotion={reducedMotion} />
      <Runways world={HOME} origin={ORIGIN} />
      <Apron />
      <HangarShed />
      <Forest world={HOME} />
      <Buildings world={HOME} />
      <Clouds />
      <SunShafts />
    </>
  );
}
