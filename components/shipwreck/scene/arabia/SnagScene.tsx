"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { ARABIA_BURST } from "@/components/shipwreck/model/arabiaRecipe";
import { atSnag, treeScale, trunkAt } from "@/lib/shipwreck/ships/snag";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import HideWhileDiving from "../HideWhileDiving";
import type { SceneRuntime } from "../runtime";
import { foliage, treeAtlas, treeCards, woodStrip } from "./foliage";
import { hash } from "./noise";
import { plantTrees, riverBanks, snagTree, woodEdges } from "./riverMesh";

/**
 * The Missouri round the Arabia, or any ship in her evening (README, "The
 * Arabia's evening"): the wooded banks, the hidden tree itself (where the
 * sim's `trunkAt` has it, so what a child sees is what sinks her), the
 * ripple that gives it away, and the water churned up round her bow.
 */

interface SnagSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  isLow: boolean;
  reducedMotion: boolean;
}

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
  uniform vec2 uTip;
  uniform vec2 uHer;
  varying vec2 vWorld;
  varying float vDist;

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

  void main() {
    vec2 at = vec2(vWorld.x, -vWorld.y);
    // Downstream of the tree (the river runs toward -x): a long vee.
    vec2 p = (at - uTip) / max(uK, 0.001);
    float down = -p.x;
    float lace = noise(p * vec2(1.1, 2.4) + vec2(uWall * 1.3, 0.0)) * 0.6
      + noise(p * 4.1 + vec2(uWall * 2.1, 5.0)) * 0.4;
    float arm = abs(abs(p.y) - 0.35 - down * 0.24);
    float vee = (1.0 - smoothstep(0.05, 0.55, arm)) * smoothstep(-0.6, 0.6, down)
      * (1.0 - smoothstep(5.0, 17.0, down));
    float boil = 1.0 - smoothstep(0.2, 1.7, length(p * vec2(0.7, 1.0)));
    float foam = max(vee * 0.75, boil) * smoothstep(0.32, 0.72, lace);
    // Round her bow, mud and river churned up as the tree goes in.
    float her = length((at - uHer) / max(uK, 0.001));
    float churn = uChurn * (1.0 - smoothstep(3.0, 14.0, her + lace * 6.0));
    foam = max(foam, churn * smoothstep(0.32, 0.7, lace));
    vec3 mud = vec3(0.30, 0.20, 0.10);
    vec3 c = mix(mud, vec3(0.86, 0.76, 0.6), clamp(foam, 0.0, 1.0));
    float a = max(clamp(foam, 0.0, 1.0) * 0.9, churn * 0.55);
    a *= exp(-pow(max(vDist, 0.0) * 0.002, 2.0));
    if (a < 0.01) discard;
    gl_FragColor = vec4(c, a);
  }
`;

/** Its GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const SNAG_GLSL = { vertex: VERTEX, fragment: FRAGMENT } as const;

const X = new Vector3(1, 0, 0);

export default function SnagScene({
  store,
  runtime,
  spec,
  isLow,
  reducedMotion,
}: SnagSceneProps) {
  const choice = useStore(store, (s) => s.snagRun);
  const s = spec.snag!;
  const k = s.lbpM / 50.5;
  const run = useMemo(() => atSnag(s, choice ?? {}), [s, choice]);
  const isHers = spec.id === "arabia";

  const land = useMemo(() => {
    const group = new Group();
    group.name = "missouri-banks";
    const ground = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    for (const g of riverBanks(k, isLow)) group.add(new Mesh(g, ground));
    const atlas = treeAtlas();
    const strip = woodStrip();
    const leaf = foliage(atlas);
    const edge = foliage(strip);
    for (const g of woodEdges(k, isLow)) group.add(new Mesh(g, edge));
    const planted = plantTrees(k, isLow);
    const tint = new Color();
    const stand = (kind: number, places: Matrix4[], name: string) => {
      const m = new InstancedMesh(treeCards(kind), leaf, places.length);
      places.forEach((p, i) => {
        m.setMatrixAt(i, p);
        const g = 0.82 + 0.34 * hash(i, 51 + kind);
        m.setColorAt(i, tint.setRGB(g * 1.04, g, g * 0.94));
      });
      m.frustumCulled = false;
      m.name = name;
      group.add(m);
      return m;
    };
    const trees = [
      ...planted.trees.map((p, i) => stand(i, p, `missouri-trees-${i}`)),
      stand(3, planted.bushes, "missouri-bushes"),
    ];
    return {
      group,
      trees,
      materials: [ground, leaf, edge],
      textures: [atlas, strip],
    };
  }, [k, isLow]);
  useEffect(
    () => () => {
      land.group.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      for (const t of land.trees) t.dispose();
      for (const m of land.materials) m.dispose();
      for (const t of land.textures) t.dispose();
    },
    [land]
  );

  const tree = useMemo(() => {
    const m = new Mesh(
      snagTree(),
      new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.82,
        side: DoubleSide,
      })
    );
    m.name = "snag";
    m.castShadow = true;
    m.receiveShadow = true;
    m.scale.setScalar(treeScale(s));
    return m;
  }, [s]);
  useEffect(
    () => () => {
      tree.geometry.dispose();
      (tree.material as MeshStandardMaterial).dispose();
    },
    [tree]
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
        uTip: { value: new Vector2() },
        uHer: { value: new Vector2() },
      },
    });
    const plane = new PlaneGeometry(90 * k, 70 * k);
    plane.rotateX(-Math.PI / 2);
    const mesh = new Mesh(plane, material);
    mesh.name = "snag-water";
    mesh.position.set(18 * k, 0.05, 0);
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    return { mesh, material };
  }, [k]);
  useEffect(() => {
    const list = runtime.noMirror;
    list.push(water.mesh);
    return () => {
      const i = list.indexOf(water.mesh);
      if (i >= 0) list.splice(i, 1);
      water.mesh.geometry.dispose();
      water.material.dispose();
    };
  }, [runtime, water]);

  const scratch = useMemo(
    () => ({ foot: new Vector3(), tip: new Vector3(), q: new Quaternion() }),
    []
  );

  useFrame((state) => {
    const st = store.getState();
    const t = st.t;
    const now = reducedMotion ? 0 : state.clock.elapsedTime;
    const pose = trunkAt(s, choice ?? {}, t, isHers ? ARABIA_BURST : null);
    const { foot, tip, q } = scratch;
    foot.set(pose.foot[0], pose.foot[2], -pose.foot[1]);
    tip.set(pose.tip[0], pose.tip[2], -pose.tip[1]);
    const whole = runtime.whole;
    if (pose.frame === "ship" && whole) {
      whole.whole.updateWorldMatrix(true, false);
      whole.whole.localToWorld(foot);
      whole.whole.localToWorld(tip);
    }
    tree.position.copy(tip);
    foot.sub(tip).normalize();
    tree.quaternion.copy(q.setFromUnitVectors(X, foot));

    const u = water.material.uniforms;
    u.uWall.value = now;
    water.mesh.visible = !st.xray;
    (u.uTip.value as Vector2).set(
      run.holed && t > 0 ? 1e5 : run.tip.x,
      run.tip.y
    );
    u.uChurn.value =
      run.holed && t >= 0 ? Math.min(1, t / 1.2) * Math.exp(-t / 45) : 0;
    const body = runtime.frame?.bodies[0];
    if (body)
      (u.uHer.value as Vector2).set(
        body.x + Math.cos(body.yaw) * s.hitXM,
        body.y + Math.sin(body.yaw) * s.hitXM + run.tip.y
      );
  }, -0.35);

  return (
    <>
      <HideWhileDiving runtime={runtime} name="dive-hides-missouri">
        <primitive object={land.group} />
        <primitive object={water.mesh} />
      </HideWhileDiving>
      <primitive object={tree} />
    </>
  );
}
