"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  ConeGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import {
  RUSTICLES_MAX,
  rusticleCount,
  rusticleSpots,
  type RusticleSpot,
} from "@/lib/shipwreck/dive";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { DiveRuntime, SceneRuntime } from "../runtime";
import { useWarmProgram } from "./useWarmProgram";
import { DIVE_BUILD_FRAME, newBuildClock, stepBuild } from "./buildClock";

/**
 * Rusticles (spec R18): thin rust-orange icicles hanging straight down
 * from her downward-facing plating, only where her site says (the
 * Titanic's 114 years at 3,800 m; none in the Britannic's warm Aegean or
 * on a young wreck). One instanced draw; placed by `rusticleSpots` once
 * per dive, shared out between her parts by length; hidden outside a dive.
 */

/** The rusticles' rust (sRGB), a darker and a lighter one mixed per spike. */
const RUST_DARK = 0x6e3416;
const RUST_LIGHT = 0xc0642f;

/** Every rusticle of a dive, shared out between her parts by their length. */
export function diveRusticles(
  dive: DiveRuntime,
  spec: ShipSpec
): RusticleSpot[] {
  const total = rusticleCount(dive.site);
  if (total === 0) return [];
  const st = spec.stations;
  const lengths = dive.lie.parts.map((p) =>
    Math.max(
      0,
      Math.min(st[st.length - 1].x, p.toX) - Math.max(st[0].x, p.fromX)
    )
  );
  const sum = lengths.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return [];
  const out: RusticleSpot[] = [];
  dive.lie.parts.forEach((part, i) => {
    const n = Math.round((total * lengths[i]) / sum);
    for (const r of rusticleSpots(spec, part, n, 1913 + i * 101)) out.push(r);
  });
  return out.slice(0, RUSTICLES_MAX);
}

interface RusticlesProps {
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function Rusticles({ runtime, spec }: RusticlesProps) {
  const rust = useMemo(() => {
    // Unit cone hanging down: its base (radius 1) at the origin, its tip
    // one unit under it. Five sides, no cap: 5 triangles.
    const geo = new ConeGeometry(1, 1, 5, 1, true);
    geo.rotateX(Math.PI);
    geo.translate(0, -0.5, 0);
    const mat = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0,
    });
    const mesh = new InstancedMesh(geo, mat, RUSTICLES_MAX);
    mesh.name = "dive-rusticles";
    // The instance colours exist from the start, so the program compiled
    // while hidden is the one the dive draws with.
    mesh.instanceColor = new InstancedBufferAttribute(
      new Float32Array(RUSTICLES_MAX * 3),
      3
    );
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    return { geo, mat, mesh };
  }, []);
  useEffect(
    () => () => {
      rust.mesh.dispose();
      rust.geo.dispose();
      rust.mat.dispose();
    },
    [rust]
  );
  useWarmProgram(rust.mesh);

  const clock = useRef(newBuildClock());
  useFrame(() => {
    const dive = runtime.dive;
    const step = stepBuild(clock.current, dive);
    if (step === "clear") fill(rust.mesh, []);
    else if (dive && step === DIVE_BUILD_FRAME.rusticles)
      fill(rust.mesh, diveRusticles(dive, spec));
    rust.mesh.visible = dive !== null && rust.mesh.count > 0;
  }, -0.7);

  return <primitive object={rust.mesh} />;
}

const m4 = new Matrix4();
const pos = new Vector3();
const scale = new Vector3();
const turn = new Quaternion();
const dark = new Color();
const light = new Color();
const col = new Color();

/** Writes the spots into the instances (earth to three.js axes). */
function fill(mesh: InstancedMesh, spots: readonly RusticleSpot[]): void {
  dark.setHex(RUST_DARK);
  light.setHex(RUST_LIGHT);
  const n = Math.min(spots.length, RUSTICLES_MAX);
  for (let i = 0; i < n; i += 1) {
    const r = spots[i];
    // A little into her plating, so it grows out of it.
    pos.set(
      r.pos[0] - r.normal[0] * 0.05,
      r.pos[2] - r.normal[2] * 0.05,
      -(r.pos[1] - r.normal[1] * 0.05)
    );
    turn.setFromAxisAngle(scale.set(0, 1, 0), (i * 2.399) % (Math.PI * 2));
    scale.set(r.radius, r.length, r.radius);
    m4.compose(pos, turn, scale);
    mesh.setMatrixAt(i, m4);
    col.copy(dark).lerp(light, (i * 0.618) % 1);
    mesh.setColorAt(i, col);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
