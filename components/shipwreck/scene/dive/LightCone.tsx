"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  ConeGeometry,
  DoubleSide,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";
import type { SceneRuntime } from "../runtime";
import { DIVE_LAMP, DIVE_LAMP_COLOR, placeDiveLamp } from "./diveLight";
import { useWarmProgram } from "./useWarmProgram";

/**
 * The searchlight's beam in the water (spec R13): one faint additive cone
 * from the lamp along the look, brightest near the lamp, fading along its
 * length and into the fog, strongest in the dark (in sunlit water it all
 * but goes). Steady: no pulse, so nothing to change for reduced motion
 * (R29). One draw.
 */

/** Longest the drawn beam gets (m): past this the fog has it anyway. */
export const CONE_MAX_M = 30;
/** How strong the glow is at full lamp power in the black. */
const CONE_STRENGTH = 0.05;

export const CONE_GLSL = {
  vertex: /* glsl */ `
    varying float vAlong;
    varying float vFacing;
    void main() {
      // The unit cone: apex at the origin, opening along +z to z = 1.
      vAlong = position.z;
      vec4 world = modelMatrix * vec4(position, 1.0);
      vec3 n = normalize(mat3(modelMatrix) * normal);
      vec3 toCam = normalize(cameraPosition - world.xyz);
      vFacing = abs(dot(n, toCam));
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragment: /* glsl */ `
    uniform vec3 uColor;
    uniform float uStrength;
    uniform float uLength;
    uniform float uDensity;
    varying float vAlong;
    varying float vFacing;
    void main() {
      float along = clamp(vAlong, 0.0, 1.0);
      float fade = (1.0 - along) * (1.0 - along) * smoothstep(0.0, 0.06, along);
      float metres = along * uLength;
      float fog = exp(-metres * metres * uDensity * uDensity);
      // Seen edge on, the shell of light looks thicker.
      float edge = 0.35 + 0.65 * (1.0 - vFacing);
      gl_FragColor = vec4(uColor * uStrength * fade * fog * edge, 1.0);
    }
  `,
};

interface LightConeProps {
  runtime: SceneRuntime;
}

export default function LightCone({ runtime }: LightConeProps) {
  const cone = useMemo(() => {
    // Unit length, as wide as the lamp's cone; apex at the origin, open
    // end at z = 1 (lookAt points +z at the target).
    const geo = new ConeGeometry(Math.tan(DIVE_LAMP.angle), 1, 24, 1, true);
    geo.translate(0, -0.5, 0);
    geo.rotateX(-Math.PI / 2);
    const mat = new ShaderMaterial({
      vertexShader: CONE_GLSL.vertex,
      fragmentShader: CONE_GLSL.fragment,
      uniforms: {
        uColor: {
          value: new Vector3(
            ((DIVE_LAMP_COLOR >> 16) & 0xff) / 255,
            ((DIVE_LAMP_COLOR >> 8) & 0xff) / 255,
            (DIVE_LAMP_COLOR & 0xff) / 255
          ),
        },
        uStrength: { value: 0 },
        uLength: { value: CONE_MAX_M },
        uDensity: { value: 0.05 },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
    });
    const mesh = new Mesh(geo, mat);
    mesh.name = "dive-light-cone";
    mesh.frustumCulled = false;
    mesh.visible = false;
    return { geo, mat, mesh, aim: new Vector3() };
  }, []);
  useEffect(
    () => () => {
      cone.geo.dispose();
      cone.mat.dispose();
    },
    [cone]
  );
  useWarmProgram(cone.mesh);

  useFrame((state) => {
    const dive = runtime.dive;
    cone.mesh.visible = dive !== null;
    if (!dive) return;
    const cam = state.camera;
    const w = dive.water;
    const len = Math.min(CONE_MAX_M, w.lampRangeM, w.visibilityM * 1.5);
    const m = cone.mesh;
    // On the lamp, along its aim (as the environments hang it).
    placeDiveLamp(cam, m.position, cone.aim);
    m.lookAt(cone.aim);
    m.scale.setScalar(len);
    const u = cone.mat.uniforms;
    u.uLength.value = len;
    u.uDensity.value = w.density;
    // In sunlit water the beam hardly shows; in the black it does.
    u.uStrength.value = CONE_STRENGTH * w.lamp * (1 - 0.85 * w.sun);
  }, -0.7);

  return <primitive object={cone.mesh} />;
}
