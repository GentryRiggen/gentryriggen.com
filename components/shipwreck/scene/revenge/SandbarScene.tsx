"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector4,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { atSandbar, sandbarRun } from "@/lib/shipwreck/ships/sandbar";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import HideWhileDiving from "../HideWhileDiving";
import type { SceneRuntime } from "../runtime";
import {
  adventure,
  barMound,
  PORT_X,
  PORT_Y,
  STAR_X,
  STAR_Y,
  topsailLand,
  topsailTrees,
} from "./topsailMesh";

/**
 * Topsail Inlet round the Queen Anne's Revenge, or any ship in her evening
 * (README, "Blackbeard's evening"): the islands, the Adventure safe inside,
 * and the bar itself: under the sea the sim's own mound of sand, on it the
 * pale water and the lines of breakers a pilot looks for.
 */

interface SandbarSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  isLow: boolean;
  reducedMotion: boolean;
}

/** Where the Adventure lies (m, × her size): never in a gun's reach. */
export const ADVENTURE_AT = [265, 118] as const;

const VERTEX = /* glsl */ `
  varying vec2 vWorld;
  varying float vDist;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xz;
    vec4 mv = viewMatrix * w;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uWall;
  uniform float uChurn;
  uniform float uK;
  uniform vec4 uBar;
  uniform vec4 uPort;
  uniform vec2 uHer;
  varying vec2 vWorld;
  varying float vDist;

  // Cells wrapped every 256, so sin() never sees a big argument.
  float hash(vec2 p) {
    p = mod(p, 256.0);
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y);
  }
  // Inland of an island's rounded corner (m): minus, out at sea.
  float inland(vec2 p) {
    vec2 v = max(vec2(60.0) - p, 0.0);
    return (v.x > 0.0 && v.y > 0.0) ? 60.0 - length(v) : min(p.x, p.y);
  }

  void main() {
    // Her frame: x along her way in, y to port.
    vec2 p = vec2(vWorld.x, -vWorld.y) / max(uK, 0.001);
    vec2 b = (vec2(vWorld.x, -vWorld.y) - uBar.xy) / max(uBar.z, 0.001);
    // The bar runs across the inlet: longer than it is wide.
    float r = length(vec2(b.x, b.y * 0.42));
    float ragged = noise(p * 0.09) * 0.36 + noise(p * 0.3) * 0.12;
    float shoal = 1.0 - smoothstep(0.35, 1.3, r + ragged - 0.2);
    // Breakers rolling in over it, one behind the other.
    float lines = p.x * 0.23 - uWall * 0.62 + 2.6 * noise(p * vec2(0.05, 0.12));
    float crest = pow(max(0.5 + 0.5 * sin(lines), 0.0), 7.0);
    float lace = noise(p * vec2(1.3, 0.9) + vec2(-uWall * 0.7, 3.0))
      * 0.6 + noise(p * 3.1 + vec2(-uWall, 9.0)) * 0.4;
    float foam = shoal * smoothstep(0.42, 0.75, crest * (0.55 + lace));
    foam += shoal * 0.35 * smoothstep(0.62, 0.8, lace);
    // Round her bow, sand and sea churned up as she strikes.
    float her = length((vec2(vWorld.x, -vWorld.y) - uHer) / max(uK, 0.001));
    float churn = uChurn * (1.0 - smoothstep(5.0, 21.0, her + lace * 9.0));
    foam = max(foam, churn * smoothstep(0.3, 0.7, lace));
    // The islands' beaches: pale shallows and a lazy wash.
    float port = inland(vec2(p.x - uPort.x, p.y - uPort.y));
    float star = inland(vec2(p.x - uPort.z, uPort.w - p.y));
    float d = max(port, star) + 9.0 * (noise(p * 0.03) - 0.5);
    float wash = sin(d * 0.34 + uWall * 0.55 + 3.0 * noise(p * 0.02));
    float beach = smoothstep(-70.0, -4.0, d) * (1.0 - smoothstep(10.0, 24.0, d));
    foam = max(foam, smoothstep(-26.0, -4.0, d) * (1.0 - smoothstep(6.0, 14.0, d))
      * smoothstep(0.55, 0.95, wash + lace * 0.5));
    float pale = max(max(shoal * 0.62, beach * 0.5), churn * 0.8);
    vec3 sand = mix(vec3(0.20, 0.33, 0.25), vec3(0.42, 0.36, 0.22),
      clamp(churn + shoal * 0.35, 0.0, 1.0));
    vec3 c = mix(sand, vec3(0.94, 0.86, 0.74), clamp(foam, 0.0, 1.0));
    float a = max(pale, clamp(foam, 0.0, 1.0) * 0.9);
    a *= exp(-pow(max(vDist, 0.0) * 0.00055, 2.0));
    if (a < 0.01) discard;
    gl_FragColor = vec4(c, a);
  }
`;

/** Her GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const SANDBAR_GLSL = { vertex: VERTEX, fragment: FRAGMENT } as const;

export default function SandbarScene({
  store,
  runtime,
  spec,
  isLow,
  reducedMotion,
}: SandbarSceneProps) {
  const choice = useStore(store, (s) => s.barRun);
  const s = spec.sandbar!;
  const k = s.lbpM / 26.5;
  const run = useMemo(() => atSandbar(s, choice ?? {}), [s, choice]);

  const land = useMemo(() => {
    const group = new Group();
    group.name = "topsail-land";
    const ground = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    for (const g of topsailLand(k, isLow)) {
      const m = new Mesh(g, ground);
      m.receiveShadow = false;
      group.add(m);
    }
    const t = topsailTrees(k, isLow);
    const leaf = new MeshLambertMaterial({ vertexColors: true });
    const trees = new InstancedMesh(t.geometry, leaf, t.places.length);
    t.places.forEach((m, i) => trees.setMatrixAt(i, m));
    trees.frustumCulled = false;
    trees.name = "topsail-trees";
    group.add(trees);
    const cloth = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      side: DoubleSide,
    });
    const sloop = new Mesh(adventure(), cloth);
    sloop.name = "adventure";
    sloop.position.set(ADVENTURE_AT[0] * k, 0, -ADVENTURE_AT[1] * k);
    sloop.rotation.y = 0.5;
    group.add(sloop);
    return { group, sloop, trees, materials: [ground, leaf, cloth] };
  }, [k, isLow]);
  useEffect(
    () => () => {
      land.group.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      land.trees.dispose();
      for (const m of land.materials) m.dispose();
    },
    [land]
  );

  const water = useMemo(() => {
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uWall: { value: 0 },
        uChurn: { value: 0 },
        uK: { value: k },
        uBar: { value: new Vector4() },
        uPort: { value: new Vector4(PORT_X, PORT_Y, STAR_X, STAR_Y) },
        uHer: { value: new Vector2() },
      },
    });
    const plane = new PlaneGeometry(2600 * k, 2600 * k);
    plane.rotateX(-Math.PI / 2);
    const mesh = new Mesh(plane, material);
    mesh.name = "sandbar-water";
    mesh.position.set(700 * k, 0.05, 0);
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    return { mesh, material };
  }, [k]);
  useEffect(() => {
    const list = runtime.noMirror;
    list.push(water.mesh);
    return () => {
      for (const o of [water.mesh]) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      water.mesh.geometry.dispose();
      water.material.dispose();
    };
  }, [runtime, water]);
  useEffect(() => {
    (water.material.uniforms.uBar.value as Vector4).set(
      run.bar.x,
      run.bar.y,
      run.bar.radiusM,
      0
    );
  }, [water, run]);

  const mound = useMemo(() => {
    const chosen = sandbarRun(spec, [], choice ?? {}).spec;
    const m = new Mesh(
      barMound(chosen, run.bar),
      new MeshStandardMaterial({ vertexColors: true, roughness: 1 })
    );
    m.name = "sandbar";
    return m;
  }, [spec, choice, run]);
  useEffect(
    () => () => {
      mound.geometry.dispose();
      (mound.material as MeshStandardMaterial).dispose();
    },
    [mound]
  );

  useFrame((state) => {
    const st = store.getState();
    const now = reducedMotion ? 0 : state.clock.elapsedTime;
    const u = water.material.uniforms;
    u.uWall.value = now;
    water.mesh.visible = !st.xray;
    const t = st.t;
    u.uChurn.value =
      run.strikes && t >= 0 ? Math.min(1, t / 2.5) * Math.exp(-t / 160) : 0;
    const body = runtime.frame?.bodies[0];
    if (body) {
      const ahead = s.lbpM * 0.42;
      (u.uHer.value as Vector2).set(
        body.x + Math.cos(body.yaw) * ahead,
        body.y + Math.sin(body.yaw) * ahead
      );
    }
    land.sloop.position.y = 0.12 * Math.sin(now * 0.8);
    land.sloop.rotation.z = 0.025 * Math.sin(now * 0.7);
    land.sloop.rotation.x = 0.05 + 0.02 * Math.sin(now * 0.55);
  }, -0.4);

  return (
    <>
      <HideWhileDiving runtime={runtime} name="dive-hides-topsail">
        <primitive object={land.group} />
        <primitive object={water.mesh} />
      </HideWhileDiving>
      <primitive object={mound} />
    </>
  );
}
