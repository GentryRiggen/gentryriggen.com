"use client";

import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
} from "three";
import { SKY, SUN } from "../../look/goldenHour";

/**
 * The beams: across (as a share of the way out, right of the line to the
 * sun), how far below level you look to see where it meets the sea
 * (degrees), width at the sea (as a share of the way out) and strength.
 */
const BEAMS: [number, number, number, number][] = [
  [-0.55, 6, 0.1, 0.7],
  [-0.3, 9, 0.06, 0.55],
  [-0.08, 5, 0.12, 0.85],
  [0.16, 11, 0.07, 0.6],
  [0.36, 7, 0.1, 0.75],
  [0.6, 10, 0.06, 0.5],
];

/** How far each beam reaches up toward the sun from the sea, metres. */
const LENGTH = 1500;

/** One quad per beam: (along 0 at the top .. 1 at the sea, side -1..1). */
function shaftGeometry(): BufferGeometry {
  const pos: number[] = [];
  const beam: number[] = [];
  const index: number[] = [];
  BEAMS.forEach((b, i) => {
    for (const [along, side] of [
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 1],
    ]) {
      pos.push(along, side, 0);
      beam.push(...b);
    }
    const k = i * 4;
    index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("aBeam", new Float32BufferAttribute(beam, 4));
  g.setIndex(index);
  return g;
}

// Each beam is a long quad lying along the sunlight, turned about its own
// axis to face the camera. The beams keep their place relative to the
// camera, out toward the sun, meeting the sea at the same angle below
// level however high you fly, so they are always there when you look that
// way, and like the sky they never come nearer.
const VERTEX = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uLength;
  attribute vec4 aBeam;
  varying vec2 vUv;
  varying float vStrength;
  varying vec3 vWorld;
  void main() {
    vec3 fwd = normalize(vec3(uSunDir.x, 0.0, uSunDir.z));
    vec3 right = vec3(-fwd.z, 0.0, fwd.x);
    float reach = clamp(max(cameraPosition.y, 30.0) / tan(radians(aBeam.y)), 300.0, 3000.0);
    vec3 foot = vec3(cameraPosition.x, 0.0, cameraPosition.z)
      + (fwd + right * aBeam.x) * reach;
    vec3 p = foot + uSunDir * uLength * (1.0 - position.x);
    vec3 axis = normalize(cross(uSunDir, cameraPosition - p));
    // Narrow where it leaves the cloud, widening toward the sea.
    p += axis * position.y * aBeam.z * reach * mix(0.5, 1.0, position.x);
    vUv = position.xy;
    vStrength = aBeam.w;
    vWorld = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

// Soft across, fading in below the cloud and out before the sea, and
// strongest near the sun: looking away from it there are none.
const FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec2 vUv;
  varying float vStrength;
  varying vec3 vWorld;
  void main() {
    float across = 1.0 - vUv.y * vUv.y;
    across *= across;
    float along = smoothstep(0.0, 0.35, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
    vec3 ray = normalize(vWorld - cameraPosition);
    float toward = smoothstep(0.65, 0.95, dot(ray, uSunDir));
    // How directly the camera itself looks toward the sun.
    vec3 look = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
    float facing = smoothstep(0.1, 0.75, dot(normalize(look.xz + 1e-4), normalize(uSunDir.xz)));
    float a = across * along * toward * facing * vStrength * uStrength;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

/**
 * Sun shafts: a few long soft beams falling from the sun's side of the sky
 * through the clouds onto the sea, as in the key art. One mesh, one draw,
 * added light; still, so reduced motion needs nothing.
 */
export default function SunShafts() {
  const geo = useMemo(() => shaftGeometry(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const uniforms = useMemo(
    () => ({
      uSunDir: { value: SUN.clone() },
      uLength: { value: LENGTH },
      uColor: { value: new Color(SKY.sun) },
      uStrength: { value: 0.18 },
    }),
    []
  );
  return (
    <mesh geometry={geo} frustumCulled={false} renderOrder={5}>
      <shaderMaterial
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        side={DoubleSide}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}
