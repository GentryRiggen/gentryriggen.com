"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Mesh, MeshStandardMaterial, Vector3 } from "three";
import { stageSpec, type PlaybackStore } from "@/lib/shipwreck/playback";
import { bergGeometry } from "./icebergMesh";
import type { SceneRuntime } from "./runtime";
import {
  BERG_HALF_BREADTH,
  BERG_HALF_LENGTH,
  icebergPlace,
} from "./icebergPlace";

/**
 * The iceberg: a tall, cloven berg (procedural, nothing downloaded), veined
 * with blue ice and lit by her windows as it slides by, scraped along the
 * starboard bow at 11:40 PM and drifting slowly astern, out of view by
 * about 12:30 AM.
 */

/** About 13,500 faces: fine enough for the bow scraping by. */
const DETAIL = 25;

const VERTEX = /* glsl */ `
  vBerg = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;

/** Blue veins, a clearer foot washed by the sea, and her light on it. */
const COLOUR = /* glsl */ `
  float seam = sin(vBerg.x * 0.21 + vBerg.y * 0.34 + sin(vBerg.z * 0.17) * 2.2);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.66, 0.86), smoothstep(0.72, 1.0, seam) * 0.7);
  float foot = 1.0 - smoothstep(0.0, 5.0, vBerg.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.62, 0.78), foot * 0.6);
`;
const GLOW = /* glsl */ `
  // Her windows light the side that faces her, most down by the water.
  vec3 toShip = vec3(clamp(vBerg.x, uShip.x - uShip.z, uShip.x + uShip.z), 16.0, uShip.y) - vBerg;
  float away = length(toShip);
  vec3 face = normalize(cross(dFdx(vBerg), dFdy(vBerg)));
  float lit = 0.12 + 0.88 * max(dot(face, toShip / max(away, 0.1)), 0.0);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.3) * lit
    * uLight * 0.5 / (1.0 + away * away * 0.0006);
  // Starlight in the ice itself: a cold edge, so its shape reads.
  float rim = pow(1.0 - abs(dot(face, normalize(cameraPosition - vBerg))), 2.0);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(0.05, 0.1, 0.16) * (0.35 + rim);
`;

export default function Iceberg({
  store,
  runtime,
}: {
  store: PlaybackStore;
  runtime: SceneRuntime;
}) {
  const berg = useMemo(() => {
    const g = bergGeometry(BERG_HALF_LENGTH, BERG_HALF_BREADTH, DETAIL);
    const uniforms = {
      /** Her middle on the sea (three x, z) and her half length. */
      uShip: { value: new Vector3() },
      uLight: { value: 0 },
    };
    const mat = new MeshStandardMaterial({
      color: 0xc9dbe6,
      roughness: 0.55,
      metalness: 0,
      flatShading: true,
    });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vBerg;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>${VERTEX}`);
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vBerg;\nuniform vec3 uShip;\nuniform float uLight;"
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>${COLOUR}`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>${GLOW}`
        );
    };
    const m = new Mesh(g, mat);
    // Its cut faces lie well inside the size it is given.
    m.scale.set(1.3, 1.5, 1.3);
    m.name = "iceberg";
    return { m, g, mat, uniforms };
  }, []);
  useEffect(
    () => () => {
      berg.g.dispose();
      berg.mat.dispose();
    },
    [berg]
  );

  useFrame(() => {
    const s = store.getState();
    const { t, openings } = s;
    // Off the starboard bow at the collision, then slipping astern.
    const spec = stageSpec(s);
    const { x, z } = icebergPlace(spec, t);
    const at = runtime.frame?.bodies[0];
    berg.uniforms.uShip.value.set(at?.x ?? 0, -(at?.y ?? 0), spec.loa / 2);
    berg.uniforms.uLight.value = runtime.lampPower;
    berg.m.position.set(x, 0, z);
    berg.m.rotation.y = 0.4 + t * 0.00004;
    // No holes (the title's calm ship before the collision): no iceberg yet.
    berg.m.visible = t < 3600 && openings.length > 0;
  }, -1.5);

  return <primitive object={berg.m} />;
}
