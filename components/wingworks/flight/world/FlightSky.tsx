"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, Color, type Mesh } from "three";
import { FLIGHT_SUN, FOG, FOG_FAR, FOG_NEAR, SKY } from "./look";

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w;
  }
`;

// Deep blue overhead, a softer blue lower down, a pale warm band at the
// horizon, a wide warm glow on the sun's side and a small soft sun.
const FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uUpper;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uSun;
  uniform vec3 uSunDir;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 sky = mix(uHorizon, uUpper, smoothstep(0.0, 0.22, pow(h, 0.8)));
    sky = mix(sky, uZenith, smoothstep(0.18, 0.95, h));
    float toSun = max(dot(d, uSunDir), 0.0);
    // The glow hugs the horizon and swells towards the sun.
    float glow = pow(toSun, 4.0) * (1.0 - smoothstep(0.0, 0.5, h));
    glow += pow(toSun, 18.0) * 0.5;
    sky += uGlow * clamp(glow, 0.0, 1.0) * 0.22;
    sky = mix(sky, uGlow, clamp(glow, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.12, h)) * 0.35);
    sky += uSun * smoothstep(0.9990, 0.9996, toSun) * 0.8;
    sky += uSun * pow(toSun, 300.0) * 0.4;
    if (d.y < 0.0) sky = uHorizon;
    gl_FragColor = vec4(sky, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The flying screen's sky dome (it follows the camera) and its haze. */
export default function FlightSky() {
  const dome = useRef<Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new Color(SKY.zenith) },
      uUpper: { value: new Color(SKY.upper) },
      uHorizon: { value: new Color(SKY.horizon) },
      uGlow: { value: new Color(SKY.glow) },
      uSun: { value: new Color(SKY.sun) },
      uSunDir: { value: FLIGHT_SUN.clone() },
    }),
    []
  );
  useFrame(({ camera }) => {
    dome.current?.position.copy(camera.position);
  });
  return (
    <>
      <fog attach="fog" args={[FOG, FOG_NEAR, FOG_FAR]} />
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
