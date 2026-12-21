"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  type Mesh,
  type Sprite,
} from "three";
import { HAZE, SKY, SUN } from "./goldenHour";

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #ifndef SKY_ENV
    gl_Position.z = gl_Position.w;
    #endif
  }
`;

// Gold-peach at the horizon, pale teal-blue above it, soft blue overhead; the
// horizon warms toward the sun, a wide glow hugs it there, and a soft sun
// disc sits in a halo. SKY_ENV (what shiny things reflect) leaves out the
// disc and the tight halo and mirrors the horizon below.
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
    vec3 sky = mix(uHorizon, uUpper, smoothstep(0.0, 0.22, h));
    sky = mix(sky, uZenith, smoothstep(0.2, 0.85, h));
    // Gold to blue through a pale, luminous cream, never through grey.
    sky += vec3(1.0, 0.92, 0.8) * 0.16 * smoothstep(0.0, 0.08, h) *
      (1.0 - smoothstep(0.08, 0.26, h));
    // The horizon's band, warmer on the sun's side of the sky.
    vec2 across = d.xz / max(length(d.xz), 1e-4);
    float side = dot(across, normalize(uSunDir.xz)) * 0.5 + 0.5;
    float band = 1.0 - smoothstep(0.0, 0.14, h);
    sky = mix(sky, uGlow, band * (0.12 + 0.5 * pow(side, 3.0)));
    // A wide halo round the sun, paling to the sun's own colour.
    float toSun = max(dot(d, uSunDir), 0.0);
    sky = mix(sky, mix(uGlow, uSun, 0.55), pow(toSun, 8.0) * 0.6);
    sky = mix(sky, uSun, pow(toSun, 60.0) * 0.8);
    #ifndef SKY_ENV
    sky += uSun * pow(toSun, 900.0) * 0.6;
    sky = mix(sky, uSun * 1.2, smoothstep(0.99935, 0.99975, toSun));
    #endif
    if (d.y < 0.0) {
      #ifdef SKY_ENV
      sky = mix(uHorizon, uUpper * 0.6, min(-d.y * 3.0, 1.0));
      #else
      sky = uHorizon;
      #endif
    }
    gl_FragColor = vec4(sky, 1.0);
    #include <colorspace_fragment>
  }
`;

function skyUniforms() {
  return {
    uZenith: { value: new Color(SKY.zenith) },
    uUpper: { value: new Color(SKY.upper) },
    uHorizon: { value: new Color(SKY.horizon) },
    uGlow: { value: new Color(SKY.glow) },
    uSun: { value: new Color(SKY.sun) },
    uSunDir: { value: SUN.clone() },
  };
}

/** A soft round glow, bright in the middle and gone at the edge. */
function bloomTexture(): DataTexture {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n - 0.5;
      const y = (j + 0.5) / n - 0.5;
      const r = Math.min(1, Math.sqrt(x * x + y * y) * 2);
      const fall = Math.exp(-r * r * 9) * (1 - r) ** 2;
      const k = (j * n + i) * 4;
      data[k] = 255;
      data[k + 1] = 255;
      data[k + 2] = 255;
      data[k + 3] = Math.round(fall * 255);
    }
  }
  const t = new DataTexture(data, n, n, RGBAFormat);
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** How far out the bloom sits, as a share of the camera's far plane. */
const BLOOM_AT = 0.8;
/** The bloom's width, as a share of its distance (about 17 degrees). */
const BLOOM_SIZE = 0.3;

interface GoldenSkyProps {
  /** The haze: near and far, metres (HAZE's by default). */
  fogNear?: number;
  fogFar?: number;
}

/**
 * The golden-hour sky dome (it follows the camera), the bloom round the sun
 * (far out, so hills and walls hide it), and the distance haze.
 */
export default function GoldenSky({
  fogNear = HAZE.near,
  fogFar = HAZE.far,
}: GoldenSkyProps) {
  const dome = useRef<Mesh>(null);
  const bloom = useRef<Sprite>(null);
  const uniforms = useMemo(() => skyUniforms(), []);
  const glow = useMemo(() => bloomTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({ camera }) => {
    dome.current?.position.copy(camera.position);
    const b = bloom.current;
    if (!b) return;
    const far = "far" in camera ? camera.far : 1000;
    const at = far * BLOOM_AT;
    b.position.copy(camera.position).addScaledVector(SUN, at);
    b.scale.setScalar(at * BLOOM_SIZE);
  });
  return (
    <>
      <fog attach="fog" args={[HAZE.color, fogNear, fogFar]} />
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
      <sprite ref={bloom} renderOrder={10}>
        <spriteMaterial
          map={glow}
          color={SKY.sun}
          opacity={0.55}
          blending={AdditiveBlending}
          depthWrite={false}
          fog={false}
          toneMapped={false}
        />
      </sprite>
    </>
  );
}

/**
 * The sky as shiny things see it (for drei's Environment): the same
 * gradient and glow, no disc, the horizon carried on below.
 */
export function SkyReflection() {
  const uniforms = useMemo(() => skyUniforms(), []);
  return (
    <mesh>
      <sphereGeometry args={[50, 32, 16]} />
      <shaderMaterial
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        defines={{ SKY_ENV: "" }}
        side={BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
