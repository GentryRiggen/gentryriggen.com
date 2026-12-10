"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Vector3,
} from "three";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import { buildHull } from "@/lib/shipwreck/sim/geometry";
import {
  MAX_DAMAGE,
  MAX_PIECES,
  anyOverSea,
  hullDamageOf,
  shownDamageCount,
  type DamageKind,
  type DamagePiece,
  type HullDamage as Damage,
} from "./hullDamageMarks";
import type { SceneRuntime } from "./runtime";

/**
 * The holes a giant's run opened, drawn on her side (`hullDamageMarks.ts`):
 * every mark's pieces in ONE instanced mesh (a ragged disc stretched to
 * each piece: a scraped rim and a dark core, two instances a piece), a
 * child of her whole model's group so it follows her pose, shown from
 * each opening's time on (the instances are in time order: a draw count).
 * Mounted only for the giants (`showsHullDamage`); hidden in the X-ray
 * (its red openings say it there), once she breaks, and from over the sea
 * while every shown mark is under it (`anyOverSea`). One draw while
 * shown; the sea's reflection leaves it out (`runtime.unmirrored`).
 */

/** Corners round the ragged disc. */
const RIM_CORNERS = 18;

/** Rim (scraped or scorched plating) and core colours per kind. */
const LOOK: Record<
  DamageKind,
  { rim: number; core: number; coreW: number; coreH: number }
> = {
  // Paint scraped off down to rust, a thin black slit along it.
  scrape: { rim: 0x6e4a34, core: 0x0a0807, coreW: 0.92, coreH: 0.38 },
  // Scorched plating round a black hole.
  hole: { rim: 0x2e2622, core: 0x050505, coreW: 0.62, coreH: 0.62 },
  // Crumpled grey steel, a black tear up the middle.
  dent: { rim: 0x3f3b38, core: 0x060606, coreW: 0.45, coreH: 0.85 },
};

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** A unit ragged disc (radius about 0.5) in the xy plane, facing +z. */
export function raggedDisc(): BufferGeometry {
  const pos = new Float32Array((RIM_CORNERS + 1) * 3);
  const nor = new Float32Array((RIM_CORNERS + 1) * 3);
  const idx: number[] = [];
  for (let k = 0; k < RIM_CORNERS; k += 1) {
    const a = (k / RIM_CORNERS) * Math.PI * 2;
    const r = 0.5 * (0.72 + 0.28 * hash(k, 7));
    pos[(k + 1) * 3] = Math.cos(a) * r;
    pos[(k + 1) * 3 + 1] = Math.sin(a) * r;
    idx.push(0, k + 1, ((k + 1) % RIM_CORNERS) + 1);
  }
  for (let k = 0; k <= RIM_CORNERS; k += 1) nor[k * 3 + 2] = 1;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/**
 * A piece's matrix in her model's frame (three axes: x, z, −y of the ship
 * frame): its plane on her plating (her side's turn and flare), its size,
 * and `out` metres off it along its normal.
 */
export function pieceMatrix(
  p: DamagePiece,
  side: "port" | "starboard",
  width: number,
  height: number,
  out: number,
  m: Matrix4,
  v: { x: Vector3; y: Vector3; z: Vector3 }
): Matrix4 {
  const sign = side === "port" ? 1 : -1;
  // Ship frame: the outward normal and the up-her-side tangent.
  const nx = -sign * p.dydx;
  const ny = sign;
  const nz = -p.slope;
  // In three axes (x, z, −y).
  v.z.set(nx, nz, -ny).normalize();
  v.y.set(0, 1, -sign * p.slope);
  v.y.addScaledVector(v.z, -v.y.dot(v.z)).normalize();
  v.x.crossVectors(v.y, v.z);
  m.makeBasis(v.x, v.y, v.z);
  m.scale(v.x.set(width, height, 1));
  m.setPosition(p.x + v.z.x * out, p.z + v.z.y * out, -p.y + v.z.z * out);
  return m;
}

interface HullDamageProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function HullDamage({ store, runtime, spec }: HullDamageProps) {
  const hull = useMemo(() => buildHull(spec), [spec]);
  const parts = useMemo(() => {
    const geometry = raggedDisc();
    const material = new MeshStandardMaterial({
      roughness: 0.95,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new InstancedMesh(geometry, material, MAX_PIECES * 2);
    mesh.name = "hull-damage";
    mesh.count = 0;
    mesh.visible = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    // Set before the first draw (`setColorAt` makes it on first use).
    mesh.setColorAt(0, new Color(0));
    return {
      mesh,
      geometry,
      material,
      m: new Matrix4(),
      v: { x: new Vector3(), y: new Vector3(), z: new Vector3() },
      c: new Color(),
      /** Instances drawn once the first k marks are shown. */
      ends: new Int32Array(MAX_DAMAGE + 1),
      damage: [] as Damage[],
      openings: null as readonly Opening[] | null,
    };
  }, []);
  // The sea's reflection leaves the marks out (a draw saved: they are at
  // and under her waterline, where the mirror barely shows them).
  useEffect(() => {
    runtime.unmirrored = parts.mesh;
    return () => {
      if (runtime.unmirrored === parts.mesh) runtime.unmirrored = null;
    };
  }, [runtime, parts]);
  useEffect(
    () => () => {
      parts.mesh.removeFromParent();
      parts.geometry.dispose();
      parts.material.dispose();
      parts.mesh.dispose();
    },
    [parts]
  );

  /** Lays a run's marks into the instances (once a run). */
  const build = (openings: readonly Opening[]) => {
    const { mesh, m, v, c, ends } = parts;
    const damage = hullDamageOf(spec, openings, hull);
    let i = 0;
    ends[0] = 0;
    damage.forEach((d, k) => {
      const look = LOOK[d.kind];
      for (const p of d.pieces) {
        if (i + 2 > MAX_PIECES * 2) break;
        // A scrape's pieces overlap a little so the seam has no gaps.
        const w = d.kind === "scrape" ? p.lengthM * 1.15 : p.lengthM;
        mesh.setMatrixAt(i, pieceMatrix(p, d.side, w, p.heightM, 0, m, v));
        mesh.setColorAt(i, c.setHex(look.rim));
        i += 1;
        mesh.setMatrixAt(
          i,
          pieceMatrix(
            p,
            d.side,
            w * look.coreW,
            p.heightM * look.coreH,
            0.04,
            m,
            v
          )
        );
        mesh.setColorAt(i, c.setHex(look.core));
        i += 1;
      }
      ends[k + 1] = i;
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // (Over every instance: the draw count below only ever shows fewer.)
    mesh.count = i;
    mesh.computeBoundingSphere();
    parts.damage = damage;
  };

  useFrame(() => {
    const s = store.getState();
    const { mesh } = parts;
    const whole = runtime.whole;
    if (s.openings !== parts.openings) {
      parts.openings = s.openings;
      build(s.openings);
    }
    if (whole && mesh.parent !== whole.whole) whole.whole.add(mesh);
    const shown = s.track ? shownDamageCount(parts.damage, s.t) : 0;
    mesh.count = parts.ends[shown];
    // From over the sea, marks all under it are not seen: no draw then.
    const pose = runtime.frame?.bodies[0];
    const seen =
      runtime.underwater ||
      (pose !== undefined && anyOverSea(parts.damage, shown, pose));
    mesh.visible = mesh.count > 0 && seen && !s.xray && whole !== null;
  });

  return null;
}
