"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import {
  BackSide,
  Color,
  ExtrudeGeometry,
  Object3D,
  Shape,
  type DirectionalLight,
} from "three";
import { HANGAR_POS, HOME } from "@/lib/wingworks/world/home";
import { PALETTE } from "../look/palette";
import Runways from "../look/Runways";
import { landGeometry } from "./terrain";
import type { Track } from "./track";
import Buildings from "./world/Buildings";
import Clouds from "./world/Clouds";
import FlightSky from "./world/FlightSky";
import Forest from "./world/Forest";
import { FLIGHT_SUN, SKY, SUNLIGHT } from "./world/look";
import Sea from "./world/Sea";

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

const ENV_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const ENV_FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSea;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    vec3 c = d.y >= 0.0
      ? mix(uHorizon, uZenith, pow(d.y, 0.55))
      : mix(uHorizon, uSea, pow(min(-d.y * 4.0, 1.0), 0.6));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/**
 * What shiny things reflect: the sky's gradient above and the sea below,
 * so the white paint and the water pick up the day's colours.
 */
function EnvSky() {
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new Color(SKY.zenith) },
      uHorizon: { value: new Color(SKY.horizon) },
      uSea: { value: new Color("#2a8fc0") },
    }),
    []
  );
  return (
    <mesh>
      <sphereGeometry args={[50, 32, 16]} />
      <shaderMaterial
        vertexShader={ENV_VERTEX}
        fragmentShader={ENV_FRAGMENT}
        uniforms={uniforms}
        side={BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

interface FlightSceneProps {
  track: Track;
}

/**
 * The home island from the air: a big soft sky with a low warm sun, haze
 * that melts the island into the sea, turquoise shallows, woods, farms, a
 * hamlet, the lighthouse, the runway and hangar, and clouds all round. Only the plane casts a shadow: the
 * sun's small shadow box rides along with it.
 */
export default function FlightScene({ track }: FlightSceneProps) {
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
    l.position.set(
      c.x + FLIGHT_SUN.x * 60,
      c.y + FLIGHT_SUN.y * 60,
      c.z + FLIGHT_SUN.z * 60
    );
  }, -1);

  return (
    <>
      <FlightSky />
      <hemisphereLight args={["#e4eefa", "#b0b48e", 0.85]} />
      <directionalLight
        ref={sun}
        target={target}
        color={SUNLIGHT}
        intensity={2.7}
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
        <EnvSky />
        {/* A bright warm-white sky overhead, so white paint reads white. */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#fff8ee"
          position={[0, 30, 0]}
          rotation-x={Math.PI / 2}
          scale={[60, 60, 1]}
        />
        <Lightformer
          form="circle"
          intensity={2.2}
          color="#fff1d6"
          position={[FLIGHT_SUN.x * 40, FLIGHT_SUN.y * 40, FLIGHT_SUN.z * 40]}
          scale={5}
          target={[0, 0, 0]}
        />
      </Environment>
      <mesh geometry={land} receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.95} />
      </mesh>
      <Sea world={HOME} />
      <Runways world={HOME} origin={ORIGIN} />
      <Apron />
      <HangarShed />
      <Forest world={HOME} />
      <Buildings world={HOME} />
      <Clouds />
    </>
  );
}
