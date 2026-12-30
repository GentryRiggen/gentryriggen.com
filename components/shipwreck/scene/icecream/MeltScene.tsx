"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from "three";
import { useStore } from "zustand";
import { Painter } from "@/components/shipwreck/bath/paint";
import { createHullSurface } from "@/components/shipwreck/model/hullSurface";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { ICECREAM_COLOURS } from "@/lib/shipwreck/ships/icecream";
import { meltAt, meltTime } from "@/lib/shipwreck/ships/melt";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { hash } from "../arabia/noise";
import HideWhileDiving from "../HideWhileDiving";
import type { SceneRuntime } from "../runtime";

/**
 * The hot day round the Ice Cream Ship, or any ship in it (README, "The
 * Ice Cream Ship's day"): little cones bobbing on the lagoon, the puddles
 * of melted ice cream spreading round her, and, in a What if, the giant
 * umbrella over her or the chocolate she is dipped in.
 */

interface MeltSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  isLow: boolean;
  reducedMotion: boolean;
}

const VERTEX = /* glsl */ `
  varying vec2 vAt;
  varying float vDist;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vAt = position.xz;
    vec4 mv = viewMatrix * w;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uMelt;
  uniform float uSplat;
  uniform float uWall;
  uniform vec2 uSize;
  varying vec2 vAt;
  varying float vDist;

  float blob(vec2 p, vec2 c, float r, float seed) {
    vec2 d = p - c;
    float a = atan(d.y, abs(d.x) < 1e-5 ? 1e-5 : d.x);
    float edge = 1.0 + 0.16 * sin(a * 3.0 + seed) + 0.11 * sin(a * 7.0 + seed * 2.3)
      + 0.05 * sin(a * 13.0 - seed + uWall * 0.5);
    return r * edge - length(d);
  }
  void over(inout vec4 c, float d, vec3 tint) {
    // A thick edge, and a paler middle.
    float k = smoothstep(0.0, 0.35, d);
    vec3 shade = tint * (0.86 + 0.14 * smoothstep(0.0, 1.6, d));
    c = mix(c, vec4(shade, 1.0), k);
  }

  void main() {
    // Metres on a 40 m ship.
    vec2 p = vAt / max(uSize, vec2(0.001));
    p += 0.35 * vec2(sin(p.y * 0.45 + uWall * 0.4), sin(p.x * 0.4 - uWall * 0.35));
    float m = uMelt;
    vec4 c = vec4(0.0);
    over(c, blob(p, vec2(-12.5, 5.5), 15.0 * m, 1.0), vec3(1.0, 0.56, 0.72));
    over(c, blob(p, vec2(-9.0, -7.5), 12.0 * m, 4.0), vec3(1.0, 0.72, 0.84));
    over(c, blob(p, vec2(1.5, 8.5), 15.5 * m, 2.0), vec3(0.42, 0.24, 0.13));
    over(c, blob(p, vec2(2.0, -8.5), 13.5 * m, 5.0), vec3(0.47, 0.28, 0.16));
    over(c, blob(p, vec2(13.0, -6.0), 10.0 * m, 6.0), vec3(1.0, 0.95, 0.84));
    over(c, blob(p, vec2(12.0, 14.5), 10.5 * uSplat + 3.5 * m * uSplat, 3.0), vec3(0.55, 0.9, 0.73));
    float a = c.a * 0.96 * exp(-pow(max(vDist, 0.0) * 0.0009, 2.0));
    if (a < 0.02) discard;
    gl_FragColor = vec4(pow(max(c.rgb, vec3(0.0)), vec3(2.2)) * 0.86, a);
    #include <colorspace_fragment>
  }
`;

/** Its GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const MELT_GLSL = { vertex: VERTEX, fragment: FRAGMENT } as const;

/** The hull in a coat of chocolate up to a wavy, dripping edge. */
function chocolateCoat(spec: ShipSpec, k: number): BufferGeometry {
  const hull = createHullSurface(spec);
  const NX = 150;
  const NZ = 12;
  /** Where her hull starts and ends at height z: she is raked, and there is
   *  nothing to dip beyond it. */
  const endAt = (z: number, inside: number, beyond: number) => {
    let lo = inside;
    let hi = beyond;
    for (let i = 0; i < 24; i += 1) {
      const m = (lo + hi) / 2;
      if (hull.halfBreadth(m, z) > 0.03) lo = m;
      else hi = m;
    }
    return lo;
  };
  const pos: number[] = [];
  const idx: number[] = [];
  for (const s of [1, -1]) {
    const from = pos.length / 3;
    for (let i = 0; i <= NX; i += 1) {
      const u = i / NX;
      const sheer = spec.sheerZ(hull.xMin + (hull.xMax - hull.xMin) * u);
      const edge =
        sheer *
        (0.47 +
          0.035 * Math.sin(u * 61) +
          0.025 * Math.sin(u * 23 + s) +
          0.02 * Math.sin(u * 131));
      for (let j = 0; j <= NZ; j += 1) {
        const z = (edge * j) / NZ;
        const at = Math.max(z, 0.05);
        const x0 = endAt(at, 0, hull.xMin);
        const x = x0 + (endAt(at, 0, hull.xMax) - x0) * u;
        const b = i === 0 || i === NX ? 0 : hull.halfBreadth(x, at);
        const fat = (j === NZ ? -0.05 : 0.24) * k;
        const x1 = x + (i === NX ? fat : i === 0 ? -fat : 0);
        pos.push(
          x1,
          z - (j === 0 ? 0.1 * k : 0),
          -s * (i === 0 || i === NX ? 0 : b + fat)
        );
      }
    }
    for (let i = 0; i < NX; i += 1)
      for (let j = 0; j < NZ; j += 1) {
        const a = from + i * (NZ + 1) + j;
        const b = a + NZ + 1;
        if (s > 0) idx.push(a, a + 1, b, b, a + 1, b + 1);
        else idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A striped umbrella `r` m across the brim, its pole's foot at the origin. */
function giantUmbrella(r: number, pole: number): BufferGeometry {
  const p = new Painter();
  const GORES = 16;
  for (let i = 0; i < GORES; i += 1) {
    const g = new SphereGeometry(
      1,
      4,
      8,
      (i / GORES) * Math.PI * 2,
      (Math.PI * 2) / GORES,
      0,
      Math.PI / 2.35
    );
    p.add(
      g,
      i % 2 ? 0xffffff : 0xff4d7d,
      [0, pole - r * 0.5, 0],
      [r, r * 0.52, r]
    );
  }
  p.add(new CylinderGeometry(r * 0.014, r * 0.014, pole, 12), 0xf4efe4, [
    0,
    pole / 2,
    0,
  ]);
  p.add(new SphereGeometry(r * 0.04, 14, 10), 0xffd83d, [
    0,
    pole + r * 0.03,
    0,
  ]);
  return p.geometry();
}

/** A little cone with one scoop, afloat. */
function littleCone(flavour: number): BufferGeometry {
  return new Painter()
    .add(
      new ConeGeometry(0.62, 1.9, 12),
      ICECREAM_COLOURS.waffle,
      [0, -0.55, 0],
      [1, 1, 1],
      [Math.PI, 0, 0]
    )
    .add(
      new CylinderGeometry(0.68, 0.64, 0.24, 12),
      ICECREAM_COLOURS.ridge,
      [0, 0.42, 0]
    )
    .add(new SphereGeometry(0.72, 16, 12), flavour, [0, 0.86, 0])
    .geometry();
}

const FLAVOURS = [0xff8fb4, 0x7fdcb0, 0x6b3d22, 0xfff0cf];
const EACH = 5;

export default function MeltScene({
  store,
  runtime,
  spec,
  isLow,
  reducedMotion,
}: MeltSceneProps) {
  const choice = useStore(store, (s) => s.snagRun);
  const k = spec.lbp / 40;
  const isHers = spec.id === "icecream";
  const hasUmbrella = choice?.steerClear === true;
  const hasChocolate = choice?.doorsClosed === true;

  const parts = useMemo(() => {
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMelt: { value: 0 },
        uSplat: { value: 0 },
        uWall: { value: 0 },
        uSize: { value: new Vector2(1, 1) },
      },
    });
    // Longer than a liner is wide: her length and her beam apart.
    const across = Math.max(spec.beam / 14, k * 0.45);
    material.uniforms.uSize.value.set(k, across);
    const plane = new PlaneGeometry(90 * k, 84 * across);
    plane.rotateX(-Math.PI / 2);
    const puddle = new Mesh(plane, material);
    puddle.name = "melt-puddles";
    puddle.renderOrder = 1;
    puddle.frustumCulled = false;
    const paint = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.6,
    });
    const cones = FLAVOURS.map((f, i) => {
      const m = new InstancedMesh(littleCone(f), paint, EACH);
      m.name = `little-cones-${i}`;
      m.frustumCulled = false;
      m.castShadow = !isLow;
      return m;
    });
    return { material, puddle, paint, cones, across };
  }, [k, spec, isLow]);
  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.puddle);
    return () => {
      const i = list.indexOf(parts.puddle);
      if (i >= 0) list.splice(i, 1);
      parts.puddle.geometry.dispose();
      parts.material.dispose();
      for (const m of parts.cones) {
        m.geometry.dispose();
        m.dispose();
      }
      parts.paint.dispose();
    };
  }, [runtime, parts]);

  // On her: the umbrella and the chocolate go wherever she goes.
  const extras = useMemo(() => {
    const group = new Group();
    group.name = "melt-extras";
    const materials: MeshStandardMaterial[] = [];
    if (hasUmbrella) {
      const cloth = new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.7,
        side: DoubleSide,
      });
      const top = spec.superstructure.reduce(
        (a, b) => Math.max(a, b.topZ),
        spec.depth
      );
      const stacks = spec.funnels.reduce((a, f) => Math.max(a, f.topZ), top);
      const r = spec.loa * 0.62;
      const foot = isHers ? 14 : top;
      const m = new Mesh(
        giantUmbrella(r, (stacks - foot) * 1.1 + r * 0.55 + (isHers ? 5 : 0)),
        cloth
      );
      m.position.set(isHers ? 0.4 : 0, foot, isHers ? 2.4 : 0);
      m.castShadow = true;
      m.receiveShadow = true;
      m.name = "giant-umbrella";
      group.add(m);
      materials.push(cloth);
    }
    if (hasChocolate) {
      const choc = new MeshStandardMaterial({
        color: 0x4a2614,
        roughness: 0.28,
        side: DoubleSide,
      });
      const m = new Mesh(
        chocolateCoat(spec, Math.min(2, Math.max(1, k * 0.5))),
        choc
      );
      m.castShadow = true;
      m.receiveShadow = true;
      m.name = "chocolate-coat";
      group.add(m);
      materials.push(choc);
    }
    return { group, materials };
  }, [hasUmbrella, hasChocolate, spec, isHers, k]);
  useEffect(
    () => () => {
      extras.group.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      for (const m of extras.materials) m.dispose();
    },
    [extras]
  );

  const scratch = useMemo(
    () => ({
      p: new Vector3(),
      q: new Quaternion(),
      s: new Vector3(),
      m: new Matrix4(),
      e: new Euler(),
    }),
    []
  );

  useFrame((state) => {
    const s = store.getState();
    const now = reducedMotion ? 0 : state.clock.elapsedTime;
    const body = runtime.frame?.bodies[0];
    const pick = choice ?? {};
    const u = parts.material.uniforms;
    const melt = meltAt(s.t, pick);
    const slide = meltTime("slide", pick);
    u.uMelt.value = Math.sqrt(melt) * 0.98;
    u.uSplat.value =
      isHers && slide !== null
        ? Math.min(1, Math.max(0, (s.t - slide - 11) / 26)) ** 0.5
        : 0;
    u.uWall.value = now;
    parts.puddle.visible = melt > 0 && !s.xray;
    const whole = runtime.whole;
    if (body) {
      parts.puddle.position.set(body.x, 0.07, -body.y);
      parts.puddle.rotation.y = body.yaw;
    }
    extras.group.visible = !!whole && !!body;
    if (whole) {
      whole.whole.updateWorldMatrix(true, false);
      whole.whole.matrixWorld.decompose(
        extras.group.position,
        extras.group.quaternion,
        extras.group.scale
      );
    }

    // The little cones, bobbing about wherever they please.
    parts.cones.forEach((mesh, c) => {
      for (let i = 0; i < mesh.count; i += 1) {
        const id = c * 50 + i;
        const a = hash(id, 1) * Math.PI * 2;
        const r = 27 + 34 * hash(id, 2);
        const size = 0.8 + 0.6 * hash(id, 3);
        scratch.p.set(
          (r * 1.2 + (k - 1) * 22) * Math.cos(a) +
            Math.sin(now * 0.07 + id) * 2,
          0.05 + 0.13 * Math.sin(now * 1.4 + id),
          (r + (parts.across - 1) * 9) * Math.sin(a)
        );
        scratch.q.setFromEuler(
          scratch.e.set(
            0.25 * Math.sin(now * 1.1 + id),
            a,
            0.35 * Math.sin(now * 0.9 + id * 2)
          )
        );
        mesh.setMatrixAt(
          i,
          scratch.m.compose(scratch.p, scratch.q, scratch.s.setScalar(size))
        );
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, -0.29);

  return (
    <HideWhileDiving runtime={runtime} name="dive-hides-melt">
      <primitive object={parts.puddle} />
      {parts.cones.map((m) => (
        <primitive key={m.name} object={m} />
      ))}
      <primitive object={extras.group} />
    </HideWhileDiving>
  );
}
