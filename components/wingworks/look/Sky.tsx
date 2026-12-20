"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, Color, Vector3, type Mesh } from "three";
import { PALETTE } from "./palette";

/** Direction to the low afternoon sun (world, +x forward, +z right). */
export const SUN_DIR = new Vector3(0.2, 0.64, 0.74).normalize();

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w;
  }
`;

// A soft gradient from the haze at the horizon to deep blue overhead, warm
// around the sun, with a small bright sun disc.
const FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uHaze;
  uniform vec3 uSun;
  uniform vec3 uSunDir;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 sky = mix(uHorizon, uZenith, pow(h, 0.55));
    float toSun = max(dot(d, uSunDir), 0.0);
    sky = mix(sky, uHaze, pow(toSun, 6.0) * 0.55 * (1.0 - h * 0.6));
    sky += uSun * smoothstep(0.9993, 0.9997, toSun);
    sky += uSun * pow(toSun, 220.0) * 0.5;
    if (d.y < 0.0) sky = uHorizon;
    gl_FragColor = vec4(sky, 1.0);
    #include <colorspace_fragment>
  }
`;

interface SkyProps {
  /** Fog from the horizon colour: near and far, metres. */
  fogNear?: number;
  fogFar?: number;
}

/** The sky dome (follows the camera) and the distance haze. */
export default function Sky({ fogNear = 250, fogFar = 2600 }: SkyProps) {
  const dome = useRef<Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new Color(PALETTE.zenith) },
      uHorizon: { value: new Color(PALETTE.horizon) },
      uHaze: { value: new Color(PALETTE.sunHaze) },
      uSun: { value: new Color(PALETTE.sun) },
      uSunDir: { value: SUN_DIR.clone() },
    }),
    []
  );
  useFrame(({ camera }) => {
    dome.current?.position.copy(camera.position);
  });
  return (
    <>
      <fog attach="fog" args={[PALETTE.horizon, fogNear, fogFar]} />
      <mesh ref={dome} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[100, 32, 16]} />
        <shaderMaterial
          vertexShader={VERTEX}
          fragmentShader={FRAGMENT}
          uniforms={uniforms}
          side={BackSide}
          depthWrite={false}
          depthTest={false}
          fog={false}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
