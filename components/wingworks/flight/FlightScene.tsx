"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import {
  BackSide,
  Color,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Object3D,
  Shape,
  type DirectionalLight,
  type InstancedMesh,
} from "three";
import { HANGAR_POS, HOME } from "@/lib/wingworks/world/home";
import Landmarks from "../look/Landmarks";
import { PALETTE } from "../look/palette";
import Runways from "../look/Runways";
import Sky, { SUN_DIR } from "../look/Sky";
import { landGeometry, SEA_DEEP, shallowsGeometry } from "./terrain";
import type { Track } from "./track";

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

/** A deterministic 0..1 sequence for the clouds. */
function seq(i: number): number {
  const s = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
}

/** A few soft cumulus clouds: clumps of round puffs, flat underneath. */
function Clouds() {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => new IcosahedronGeometry(1, 1), []);
  const puffs = useMemo(() => {
    const out: { x: number; y: number; z: number; s: number; sy: number }[] =
      [];
    for (let c = 0; c < 16; c++) {
      const ang = c * 2.39996 + seq(c) * 0.6;
      const rad = 450 + seq(c + 40) * 1500;
      const cx = Math.cos(ang) * rad;
      const cz = Math.sin(ang) * rad;
      const cy = 300 + seq(c + 80) * 120;
      const big = 22 + seq(c + 120) * 26;
      const n = 5 + Math.floor(seq(c + 160) * 4);
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) - 0.5 : 0;
        const s =
          big *
          (0.55 + 0.45 * Math.cos(t * Math.PI)) *
          (0.8 + 0.4 * seq(c * 10 + i));
        out.push({
          x: cx + t * big * 3.2,
          y: cy + s * 0.25,
          z: cz + (seq(c * 7 + i) - 0.5) * big * 0.9,
          s,
          sy: s * 0.62,
        });
      }
    }
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    puffs.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.scale.set(p.s, p.sy, p.s * 0.85);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [puffs]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, puffs.length]}>
      <meshStandardMaterial
        color="#ffffff"
        emissive="#dfe9f2"
        emissiveIntensity={0.45}
        roughness={1}
      />
    </instancedMesh>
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
      uZenith: { value: new Color(PALETTE.zenith) },
      uHorizon: { value: new Color(PALETTE.horizon) },
      uSea: { value: new Color("#3f86ad") },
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
 * that melts the island into the sea, turquoise shallows, the runway and
 * hangar, landmarks and a few clouds. Only the plane casts a shadow: the
 * sun's small shadow box rides along with it.
 */
export default function FlightScene({ track }: FlightSceneProps) {
  const land = useMemo(() => landGeometry(HOME), []);
  const shallows = useMemo(() => shallowsGeometry(HOME), []);
  useEffect(
    () => () => {
      land.dispose();
      shallows.dispose();
    },
    [land, shallows]
  );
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
      c.x + SUN_DIR.x * 60,
      c.y + SUN_DIR.y * 60,
      c.z + SUN_DIR.z * 60
    );
  }, -1);

  return (
    <>
      <Sky fogNear={420} fogFar={3400} />
      <hemisphereLight args={["#d4e6f7", "#8f9a7a", 0.55]} />
      <directionalLight
        ref={sun}
        target={target}
        color={PALETTE.sun}
        intensity={2.5}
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
      />
      <primitive object={target} />
      <Environment resolution={64} frames={1} environmentIntensity={0.6}>
        <EnvSky />
        <Lightformer
          form="circle"
          intensity={2.2}
          color="#fff1d6"
          position={[SUN_DIR.x * 40, SUN_DIR.y * 40, SUN_DIR.z * 40]}
          scale={5}
          target={[0, 0, 0]}
        />
      </Environment>
      <mesh geometry={land} receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.95} />
      </mesh>
      <mesh geometry={shallows} position={[0, 0.02, 0]} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.42}
          envMapIntensity={0.8}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[9000, 64]} />
        <meshStandardMaterial
          color={SEA_DEEP}
          roughness={0.42}
          envMapIntensity={0.8}
        />
      </mesh>
      <Runways world={HOME} origin={ORIGIN} />
      <Apron />
      <Landmarks world={HOME} origin={ORIGIN} treeShadows={false} />
      <HangarShed />
      <Clouds />
    </>
  );
}
